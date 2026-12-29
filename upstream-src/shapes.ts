import type { ShapeKind, TargetSlot, TrayPiece } from './types';

function traceRoundedRect(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  r: number
): void {
  const hw = w / 2;
  const hh = h / 2;
  const rad = Math.min(r, hw, hh);
  ctx.beginPath();
  ctx.moveTo(-hw + rad, -hh);
  ctx.lineTo(hw - rad, -hh);
  ctx.quadraticCurveTo(hw, -hh, hw, -hh + rad);
  ctx.lineTo(hw, hh - rad);
  ctx.quadraticCurveTo(hw, hh, hw - rad, hh);
  ctx.lineTo(-hw + rad, hh);
  ctx.quadraticCurveTo(-hw, hh, -hw, hh - rad);
  ctx.lineTo(-hw, -hh + rad);
  ctx.quadraticCurveTo(-hw, -hh, -hw + rad, -hh);
  ctx.closePath();
}

function traceRoundedTriangle(ctx: CanvasRenderingContext2D, size: number): void {
  const r = size * 0.50;
  const topY = -r * 0.96;
  const botY = r * 0.78;
  const halfBase = r * 1.02;
  const pts: Array<[number, number]> = [
    [0, topY],
    [halfBase, botY],
    [-halfBase, botY],
  ];
  const corner = size * 0.14;

  ctx.beginPath();
  for (let i = 0; i < 3; i++) {
    const prev = pts[(i + 2) % 3];
    const curr = pts[i];
    const next = pts[(i + 1) % 3];

    const v1x = prev[0] - curr[0];
    const v1y = prev[1] - curr[1];
    const len1 = Math.hypot(v1x, v1y);
    const v2x = next[0] - curr[0];
    const v2y = next[1] - curr[1];
    const len2 = Math.hypot(v2x, v2y);

    const p1x = curr[0] + (v1x / len1) * corner;
    const p1y = curr[1] + (v1y / len1) * corner;
    const p2x = curr[0] + (v2x / len2) * corner;
    const p2y = curr[1] + (v2y / len2) * corner;

    if (i === 0) {
      ctx.moveTo(p1x, p1y);
    } else {
      ctx.lineTo(p1x, p1y);
    }
    ctx.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  ctx.closePath();
}

function traceBelimbing(ctx: CanvasRenderingContext2D, size: number): void {
  // Chunky, plump 5-lobed tropical starfruit cross-section with soft rounded ridges
  const outerR = size * 0.50;
  const innerR = size * 0.27;
  const lobes = 5;
  const totalPts = lobes * 2;
  const pts: Array<[number, number]> = [];

  for (let i = 0; i < totalPts; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / lobes - Math.PI / 2;
    pts.push([Math.cos(angle) * r, Math.sin(angle) * r]);
  }

  ctx.beginPath();
  for (let i = 0; i < totalPts; i++) {
    const prev = pts[(i + totalPts - 1) % totalPts];
    const curr = pts[i];
    const next = pts[(i + 1) % totalPts];

    // Smoothly round both the plump outer fruit lobes and the soft inner valleys
    const t = i % 2 === 0 ? 0.34 : 0.28;
    const p1x = curr[0] + (prev[0] - curr[0]) * t;
    const p1y = curr[1] + (prev[1] - curr[1]) * t;
    const p2x = curr[0] + (next[0] - curr[0]) * t;
    const p2y = curr[1] + (next[1] - curr[1]) * t;

    if (i === 0) {
      ctx.moveTo(p1x, p1y);
    } else {
      ctx.lineTo(p1x, p1y);
    }
    ctx.quadraticCurveTo(curr[0], curr[1], p2x, p2y);
  }
  ctx.closePath();
}

function traceMatahari(ctx: CanvasRenderingContext2D, size: number): void {
  // Chunky, toddler-friendly tiny sun with 8 soft rounded scalloped rays
  const rays = 8;
  const outerR = size * 0.50;
  const innerR = size * 0.34;
  const step = (Math.PI * 2) / rays;

  ctx.beginPath();
  for (let i = 0; i < rays; i++) {
    const aStart = i * step - Math.PI / 2;
    const aMid = aStart + step * 0.5;
    const aEnd = aStart + step;

    const sx = Math.cos(aStart) * innerR;
    const sy = Math.sin(aStart) * innerR;
    const cx = Math.cos(aMid) * (outerR * 1.12);
    const cy = Math.sin(aMid) * (outerR * 1.12);
    const ex = Math.cos(aEnd) * innerR;
    const ey = Math.sin(aEnd) * innerR;

    if (i === 0) {
      ctx.moveTo(sx, sy);
    }
    ctx.quadraticCurveTo(cx, cy, ex, ey);
  }
  ctx.closePath();
}

export function traceShapePath(
  ctx: CanvasRenderingContext2D,
  kind: ShapeKind,
  size: number
): void {
  switch (kind) {
    case 'lingkaran': {
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.45, 0, Math.PI * 2);
      ctx.closePath();
      break;
    }
    case 'persegi': {
      const s = size * 0.84;
      traceRoundedRect(ctx, s, s, size * 0.14);
      break;
    }
    case 'segitiga': {
      traceRoundedTriangle(ctx, size);
      break;
    }
    case 'persegi_panjang': {
      traceRoundedRect(ctx, size * 1.14, size * 0.66, size * 0.13);
      break;
    }
    case 'oval': {
      ctx.beginPath();
      ctx.ellipse(0, 0, size * 0.56, size * 0.36, 0, 0, Math.PI * 2);
      ctx.closePath();
      break;
    }
    case 'belimbing': {
      traceBelimbing(ctx, size);
      break;
    }
    case 'matahari': {
      traceMatahari(ctx, size);
      break;
    }
  }
}

export function drawSilhouetteHole(
  ctx: CanvasRenderingContext2D,
  slot: TargetSlot,
  time: number,
  isHintTarget: boolean
): void {
  ctx.save();
  ctx.translate(slot.x, slot.y);

  // Outer golden pulse halo when matching piece is close or idle helper is active
  const pulseStrength = Math.max(
    slot.nearGlow,
    isHintTarget ? 0.55 + 0.45 * Math.sin(time * 4.5) : 0
  );
  if (!slot.filled && pulseStrength > 0.02) {
    ctx.save();
    const glowScale = 1.07 + pulseStrength * 0.06;
    ctx.scale(glowScale, glowScale);
    traceShapePath(ctx, slot.kind, slot.size);
    ctx.fillStyle = `rgba(255, 214, 70, ${0.28 * pulseStrength})`;
    ctx.fill();
    ctx.lineWidth = 6;
    ctx.strokeStyle = `rgba(255, 192, 32, ${0.85 * pulseStrength})`;
    ctx.stroke();
    ctx.restore();
  }

  // Recessed cutout hole base
  traceShapePath(ctx, slot.kind, slot.size);
  if (slot.silhouetteMode === 'color-tinted') {
    ctx.fillStyle = '#EFE3C8';
    ctx.fill();
    ctx.fillStyle = slot.color.tint;
    ctx.fill();
  } else {
    ctx.fillStyle = '#E6D8BC';
    ctx.fill();
  }

  // Soft inner shadow along top edge to look like a real wooden puzzle recess
  ctx.save();
  ctx.clip();
  ctx.translate(0, 6);
  traceShapePath(ctx, slot.kind, slot.size);
  ctx.lineWidth = 10;
  ctx.strokeStyle = 'rgba(120, 86, 48, 0.18)';
  ctx.stroke();
  ctx.restore();

  // Crisp subtle dashed guide outline
  traceShapePath(ctx, slot.kind, slot.size);
  ctx.lineWidth = 3.5;
  ctx.setLineDash([10, 7]);
  ctx.strokeStyle =
    slot.silhouetteMode === 'color-tinted'
      ? slot.color.dark
      : 'rgba(148, 114, 74, 0.55)';
  ctx.stroke();
  ctx.setLineDash([]);

  ctx.restore();
}

export function drawChunkyPiece(
  ctx: CanvasRenderingContext2D,
  piece: TrayPiece,
  time: number,
  isHintPiece: boolean
): void {
  ctx.save();
  ctx.translate(piece.x, piece.y);

  // Subtle wobble rotation on mismatch
  let rot = piece.rotation;
  if (piece.wobbleT > 0) {
    rot += Math.sin(piece.wobbleT * 28) * 0.16 * (piece.wobbleT / 0.5);
  }

  // Squash-and-stretch bounce when snapped into place
  let sx = piece.scale;
  let sy = piece.scale;
  if (piece.snapBounceT > 0) {
    const t = piece.snapBounceT;
    const bounce = Math.sin(t * Math.PI * 3) * 0.14 * t;
    sx *= 1 + bounce;
    sy *= 1 - bounce * 0.85;
  }

  // Gentle idle hint pulse
  if (isHintPiece && piece.state === 'tray') {
    const p = 1 + 0.06 * Math.sin(time * 5.2);
    sx *= p;
    sy *= p;
  }

  ctx.rotate(rot);
  ctx.scale(sx, sy);

  // Hint halo under piece
  if (isHintPiece && piece.state === 'tray') {
    ctx.save();
    ctx.scale(1.12, 1.12);
    traceShapePath(ctx, piece.kind, piece.size);
    ctx.fillStyle = `rgba(255, 214, 70, ${0.28 + 0.18 * Math.sin(time * 5.2)})`;
    ctx.fill();
    ctx.restore();
  }

  // Soft drop shadow (elevated when dragging)
  const isLifted = piece.state === 'dragging';
  ctx.save();
  ctx.translate(0, isLifted ? 14 : 6);
  traceShapePath(ctx, piece.kind, piece.size);
  ctx.fillStyle = isLifted
    ? 'rgba(84, 58, 30, 0.24)'
    : 'rgba(84, 58, 30, 0.16)';
  ctx.fill();
  ctx.restore();

  // Chunky wooden-block 3D extrusion base (when not flush-placed)
  const extrudeY = piece.state === 'placed' ? 3 : 7;
  ctx.save();
  ctx.translate(0, extrudeY);
  traceShapePath(ctx, piece.kind, piece.size);
  ctx.fillStyle = piece.color.dark;
  ctx.fill();
  ctx.lineWidth = 4;
  ctx.strokeStyle = piece.color.stroke;
  ctx.stroke();
  ctx.restore();

  // Main bright surface
  traceShapePath(ctx, piece.kind, piece.size);
  ctx.fillStyle = piece.color.fill;
  ctx.fill();

  // Shape-specific surface accents (tropical starfruit flesh & warm tiny sun core)
  if (piece.kind === 'belimbing') {
    ctx.save();
    ctx.clip();
    // Fresh lime-green tropical starfruit skin rim along outer lobes
    traceShapePath(ctx, 'belimbing', piece.size);
    ctx.lineWidth = Math.max(7, piece.size * 0.085);
    ctx.strokeStyle = 'rgba(138, 198, 52, 0.52)';
    ctx.stroke();

    // Soft bright golden-yellow inner starfruit core & tiny seed dots
    ctx.save();
    ctx.scale(0.60, 0.60);
    traceBelimbing(ctx, piece.size);
    ctx.fillStyle = 'rgba(255, 249, 176, 0.55)';
    ctx.fill();
    ctx.restore();

    if (piece.state === 'tray' || piece.state === 'returning') {
      ctx.fillStyle = 'rgba(148, 118, 22, 0.45)';
      for (let i = 0; i < 5; i++) {
        const a = (i * Math.PI * 2) / 5 - Math.PI / 2;
        const sx = Math.cos(a) * piece.size * 0.14;
        const sy = Math.sin(a) * piece.size * 0.14;
        ctx.beginPath();
        ctx.ellipse(sx, sy, piece.size * 0.024, piece.size * 0.042, a + Math.PI / 2, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  } else if (piece.kind === 'matahari') {
    ctx.save();
    ctx.clip();
    // Warm sunlit inner golden core disc
    ctx.beginPath();
    ctx.arc(0, 0, piece.size * 0.27, 0, Math.PI * 2);
    ctx.fillStyle = '#FFD452';
    ctx.fill();
    ctx.lineWidth = Math.max(2.5, piece.size * 0.028);
    ctx.strokeStyle = 'rgba(222, 116, 16, 0.38)';
    ctx.stroke();
    ctx.restore();
  }

  // Top-left soft glossy highlight clipped inside shape
  ctx.save();
  ctx.clip();
  ctx.beginPath();
  ctx.ellipse(
    -piece.size * 0.14,
    -piece.size * 0.24,
    piece.size * 0.34,
    piece.size * 0.16,
    -0.25,
    0,
    Math.PI * 2
  );
  ctx.fillStyle = piece.color.light;
  ctx.globalAlpha = 0.55;
  ctx.fill();
  ctx.restore();

  // Crisp warm rounded border
  traceShapePath(ctx, piece.kind, piece.size);
  ctx.lineWidth = 4;
  ctx.strokeStyle = piece.color.stroke;
  ctx.stroke();

  // Cute friendly eyes & smile on placed or freshly grabbed pieces!
  if (piece.state === 'placed' || piece.state === 'dragging') {
    const faceOffsetY = piece.kind === 'segitiga' ? piece.size * 0.12 : 0;
    const eyeSpread =
      piece.kind === 'belimbing' || piece.kind === 'matahari'
        ? piece.size * 0.11
        : piece.size * 0.13;
    const eyeR = Math.max(3.5, piece.size * 0.040);

    ctx.fillStyle = '#3B2818';
    // Left eye
    ctx.beginPath();
    ctx.arc(-eyeSpread, faceOffsetY - eyeR * 0.9, eyeR, 0, Math.PI * 2);
    ctx.fill();
    // Right eye
    ctx.beginPath();
    ctx.arc(eyeSpread, faceOffsetY - eyeR * 0.9, eyeR, 0, Math.PI * 2);
    ctx.fill();

    // Eye shine dots
    ctx.fillStyle = '#FFFFFF';
    ctx.beginPath();
    ctx.arc(-eyeSpread - eyeR * 0.28, faceOffsetY - eyeR * 1.15, eyeR * 0.35, 0, Math.PI * 2);
    ctx.arc(eyeSpread - eyeR * 0.28, faceOffsetY - eyeR * 1.15, eyeR * 0.35, 0, Math.PI * 2);
    ctx.fill();

    // Happy smile
    ctx.strokeStyle = '#3B2818';
    ctx.lineWidth = Math.max(2.5, piece.size * 0.028);
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(0, faceOffsetY + eyeR * 0.3, eyeSpread * 0.62, 0.18 * Math.PI, 0.82 * Math.PI);
    ctx.stroke();

    // Rosy cheeks
    ctx.fillStyle = 'rgba(255, 255, 255, 0.35)';
    ctx.beginPath();
    ctx.arc(-eyeSpread * 1.5, faceOffsetY + eyeR * 0.4, eyeR * 0.85, 0, Math.PI * 2);
    ctx.arc(eyeSpread * 1.5, faceOffsetY + eyeR * 0.4, eyeR * 0.85, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

export function drawStar(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  outerR: number,
  innerR: number,
  rotation = 0
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.beginPath();
  for (let i = 0; i < 10; i++) {
    const r = i % 2 === 0 ? outerR : innerR;
    const angle = (i * Math.PI) / 5 - Math.PI / 2;
    const px = Math.cos(angle) * r;
    const py = Math.sin(angle) * r;
    if (i === 0) ctx.moveTo(px, py);
    else ctx.lineTo(px, py);
  }
  ctx.closePath();
  ctx.restore();
}
