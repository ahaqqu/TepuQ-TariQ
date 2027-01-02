#!/usr/bin/env bash
# One-command release: bump version, apply it everywhere, verify, commit, tag, push.
# The tag push is what triggers the GitHub Actions store builds.
#
# Usage: npm run release -- 1.0.2
set -euo pipefail
cd "$(dirname "$0")/.."

if [ $# -ne 1 ]; then
  echo "usage: scripts/release.sh <version>   e.g. scripts/release.sh 1.0.2" >&2
  exit 1
fi

VERSION="$1"
if ! [[ "$VERSION" =~ ^[0-9]+\.[0-9]+\.[0-9]+$ ]]; then
  echo "error: version must be X.Y.Z (got: $VERSION)" >&2
  exit 1
fi
TAG="v$VERSION"

# 1. Working tree must be clean so the release commit contains only release changes.
if [ -n "$(git status --porcelain)" ]; then
  echo "error: working tree is not clean — commit or stash first:" >&2
  git status --short >&2
  exit 1
fi

# 2. New version must be strictly greater than the current one; versionCode auto-increments.
CURRENT=$(node -p "require('./game.config.json').version")
CURRENT_CODE=$(node -p "require('./game.config.json').versionCode")
if [ "$VERSION" = "$CURRENT" ]; then
  echo "error: $VERSION is already the current version" >&2
  exit 1
fi
if [ "$(printf '%s\n%s\n' "$CURRENT" "$VERSION" | sort -V | head -1)" != "$CURRENT" ]; then
  echo "error: $VERSION is not greater than the current version $CURRENT" >&2
  exit 1
fi
NEXT_CODE=$((CURRENT_CODE + 1))

# 3. Tag must be unused and local main must not be behind origin.
if git rev-parse -q --verify "refs/tags/$TAG" >/dev/null; then
  echo "error: tag $TAG already exists — pick the next version" >&2
  exit 1
fi
git fetch --quiet origin main
BEHIND=$(git rev-list --count "main..origin/main")
if [ "$BEHIND" -ne 0 ]; then
  echo "error: local main is $BEHIND commit(s) behind origin/main — git pull first" >&2
  exit 1
fi

# 3b. Play release notes must exist — CI uploads them automatically with the build.
for f in store-assets/whatsnew/whatsnew-id store-assets/whatsnew/whatsnew-en-US; do
  [ -s "$f" ] || { echo "error: $f is missing or empty — write the release notes for this version first" >&2; exit 1; }
done

echo "==> releasing v$VERSION (versionCode $CURRENT_CODE -> $NEXT_CODE)"

# 4. Bump game.config.json and apply the values to the native projects.
node -e '
  const fs = require("fs");
  const p = "game.config.json";
  const cfg = JSON.parse(fs.readFileSync(p, "utf8"));
  cfg.version = process.argv[1];
  cfg.versionCode = Number(process.argv[2]);
  fs.writeFileSync(p, JSON.stringify(cfg, null, 2) + "\n");
' "$VERSION" "$NEXT_CODE"
node scripts/apply-config.mjs

# 5. Verify every native file actually picked up the new values before committing.
fail=0
grep -q "versionCode $NEXT_CODE" android/app/build.gradle \
  || { echo "error: android/app/build.gradle missing versionCode $NEXT_CODE" >&2; fail=1; }
grep -q "versionName \"$VERSION\"" android/app/build.gradle \
  || { echo "error: android/app/build.gradle missing versionName \"$VERSION\"" >&2; fail=1; }
grep -q "CURRENT_PROJECT_VERSION = $NEXT_CODE;" ios/App/App.xcodeproj/project.pbxproj \
  || { echo "error: project.pbxproj missing CURRENT_PROJECT_VERSION = $NEXT_CODE" >&2; fail=1; }
grep -q "MARKETING_VERSION = $VERSION;" ios/App/App.xcodeproj/project.pbxproj \
  || { echo "error: project.pbxproj missing MARKETING_VERSION = $VERSION" >&2; fail=1; }
if [ "$fail" -ne 0 ]; then
  git checkout -- game.config.json android ios
  echo "error: applied config did not verify — release aborted, changes reverted" >&2
  exit 1
fi

# 6. Commit, tag, push — pushing the tag starts the Android & iOS builds.
git add game.config.json android ios
git commit -m "chore: release v$VERSION (versionCode $NEXT_CODE)"
git tag "$TAG"
git push origin main
git push origin "$TAG"

echo ""
echo "✅ v$VERSION released (versionCode $NEXT_CODE). GitHub Actions is building the store artifacts:"
echo "   gh run watch \$(gh run list --workflow=android-release.yml --limit 1 --json databaseId -q '.[0].databaseId')"
