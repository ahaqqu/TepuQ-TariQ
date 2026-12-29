import type { BoardTheme, Rect } from './types';

function drawRoundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number
): void {
  const r = Math.min(radius, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

interface ThemePalette {
  outerFill: string;
  outerStroke: string;
  innerTop: string;
  innerBottom: string;
  badgeFill: string;
  badgeStroke: string;
  badgeText: string;
}

const THEME_PALETTES: Record<BoardTheme, ThemePalette> = {
  classic: {
    outerFill: '#F7C97E',
    outerStroke: '#D99B4E',
    innerTop: '#FFFDF5',
    innerBottom: '#FFFDF5',
    badgeFill: '#F7C97E',
    badgeStroke: '#D99B4E',
    badgeText: '#5C3D1E',
  },
  burung: {
    outerFill: '#78C77B',
    outerStroke: '#4D9A52',
    innerTop: '#F0FAFF',
    innerBottom: '#FFFDF4',
    badgeFill: '#52B788',
    badgeStroke: '#FFFFFF',
    badgeText: '#FFFFFF',
  },
  kupu_kupu: {
    outerFill: '#F69A9A',
    outerStroke: '#D66A6A',
    innerTop: '#FFF6F8',
    innerBottom: '#FFFDF3',
    badgeFill: '#F06595',
    badgeStroke: '#FFFFFF',
    badgeText: '#FFFFFF',
  },
  penyu: {
    outerFill: '#5AC6BF',
    outerStroke: '#319690',
    innerTop: '#ECFBFA',
    innerBottom: '#FFFDF4',
    badgeFill: '#2EC4B6',
    badgeStroke: '#FFFFFF',
    badgeText: '#FFFFFF',
  },
};

function drawTropicalLeaf(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  len: number,
  angle: number,
  fill: string
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(angle);
  ctx.beginPath();
  ctx.moveTo(0, 0);
  ctx.quadraticCurveTo(len * 0.5, -len * 0.34, len, 0);
  ctx.quadraticCurveTo(len * 0.5, len * 0.34, 0, 0);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.restore();
}

function drawPastelCloud(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  scale: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(scale, scale);
  ctx.fillStyle = 'rgba(255, 255, 255, 0.85)';
  ctx.beginPath();
  ctx.arc(-18, 4, 14, 0, Math.PI * 2);
  ctx.arc(0, -4, 19, 0, Math.PI * 2);
  ctx.arc(20, 4, 15, 0, Math.PI * 2);
  ctx.arc(2, 8, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function drawKambojaFlower(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  r: number,
  petalColor: string,
  centerColor: string,
  rotation: number
): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.rotate(rotation);
  ctx.fillStyle = petalColor;
  for (let i = 0; i < 5; i++) {
    ctx.save();
    ctx.rotate((i * Math.PI * 2) / 5);
    ctx.beginPath();
    ctx.ellipse(0, -r * 0.55, r * 0.36, r * 0.55, 0.18, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
  ctx.beginPath();
  ctx.arc(0, 0, r * 0.28, 0, Math.PI * 2);
  ctx.fillStyle = centerColor;
  ctx.fill();
  ctx.restore();
}

function drawBurungMascot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  time: number
): void {
  const bob = Math.sin(time * 3.0) * 2.5;
  const wingFlap = Math.sin(time * 5.2) * 0.18;

  ctx.save();
  ctx.translate(x, y + bob);

  // Tail feathers
  ctx.fillStyle = '#38A3A5';
  ctx.beginPath();
  ctx.ellipse(-s * 0.42, s * 0.08, s * 0.24, s * 0.12, -0.35, 0, Math.PI * 2);
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = '#226F70';
  ctx.stroke();

  // Cute round tropical bird body
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.42, s * 0.36, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#4EA8DE';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#276F9E';
  ctx.stroke();

  // Warm sunny belly patch
  ctx.beginPath();
  ctx.ellipse(s * 0.08, s * 0.09, s * 0.24, s * 0.20, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#FFE28A';
  ctx.fill();

  // Little crest tuft on head
  ctx.fillStyle = '#FF6B6B';
  ctx.beginPath();
  ctx.ellipse(-s * 0.04, -s * 0.38, s * 0.12, s * 0.08, -0.45, 0, Math.PI * 2);
  ctx.ellipse(s * 0.07, -s * 0.36, s * 0.10, s * 0.07, -0.15, 0, Math.PI * 2);
  ctx.fill();

  // Fluttering wing
  ctx.save();
  ctx.translate(-s * 0.08, s * 0.02);
  ctx.rotate(-0.2 + wingFlap);
  ctx.beginPath();
  ctx.ellipse(-s * 0.06, 0, s * 0.23, s * 0.14, 0.2, 0, Math.PI * 2);
  ctx.fillStyle = '#368BC1';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#215B82';
  ctx.stroke();
  ctx.restore();

  // Cute golden beak
  ctx.beginPath();
  ctx.moveTo(s * 0.34, -s * 0.06);
  ctx.lineTo(s * 0.54, 0);
  ctx.lineTo(s * 0.34, s * 0.08);
  ctx.closePath();
  ctx.fillStyle = '#FFA32B';
  ctx.fill();
  ctx.lineWidth = 2.2;
  ctx.strokeStyle = '#B85C0B';
  ctx.stroke();

  // Big friendly eye + shine
  ctx.fillStyle = '#3B2818';
  ctx.beginPath();
  ctx.arc(s * 0.16, -s * 0.10, s * 0.075, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(s * 0.14, -s * 0.125, s * 0.028, 0, Math.PI * 2);
  ctx.fill();

  // Rosy cheek
  ctx.fillStyle = 'rgba(255, 107, 107, 0.45)';
  ctx.beginPath();
  ctx.arc(s * 0.22, s * 0.01, s * 0.055, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawKupuMascot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  time: number
): void {
  const bob = Math.sin(time * 3.4) * 3;
  const wingScaleX = 0.84 + 0.16 * Math.sin(time * 6.5);

  ctx.save();
  ctx.translate(x, y + bob);
  ctx.rotate(-0.12);

  // Left & Right wings (symmetrical, gently fluttering)
  for (const side of [-1, 1]) {
    ctx.save();
    ctx.scale(side * wingScaleX, 1);

    // Upper wing
    ctx.beginPath();
    ctx.ellipse(s * 0.28, -s * 0.12, s * 0.28, s * 0.22, -0.3, 0, Math.PI * 2);
    ctx.fillStyle = '#FF8FAB';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#C94070';
    ctx.stroke();

    // Upper wing sunny spot
    ctx.beginPath();
    ctx.arc(s * 0.32, -s * 0.14, s * 0.09, 0, Math.PI * 2);
    ctx.fillStyle = '#FFE28A';
    ctx.fill();

    // Lower wing
    ctx.beginPath();
    ctx.ellipse(s * 0.22, s * 0.16, s * 0.21, s * 0.17, 0.35, 0, Math.PI * 2);
    ctx.fillStyle = '#FFC947';
    ctx.fill();
    ctx.lineWidth = 2.6;
    ctx.strokeStyle = '#C97E10';
    ctx.stroke();

    // Lower wing coral dot
    ctx.beginPath();
    ctx.arc(s * 0.24, s * 0.17, s * 0.06, 0, Math.PI * 2);
    ctx.fillStyle = '#FF6B6B';
    ctx.fill();

    ctx.restore();
  }

  // Cute round antennae
  ctx.strokeStyle = '#5C3D1E';
  ctx.lineWidth = 2.4;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(-s * 0.04, -s * 0.22);
  ctx.quadraticCurveTo(-s * 0.14, -s * 0.42, -s * 0.20, -s * 0.38);
  ctx.moveTo(s * 0.04, -s * 0.22);
  ctx.quadraticCurveTo(s * 0.14, -s * 0.42, s * 0.20, -s * 0.38);
  ctx.stroke();

  ctx.fillStyle = '#FFD166';
  ctx.beginPath();
  ctx.arc(-s * 0.20, -s * 0.38, s * 0.045, 0, Math.PI * 2);
  ctx.arc(s * 0.20, -s * 0.38, s * 0.045, 0, Math.PI * 2);
  ctx.fill();

  // Body & smiling head
  ctx.beginPath();
  ctx.ellipse(0, s * 0.06, s * 0.11, s * 0.24, 0, 0, Math.PI * 2);
  ctx.fillStyle = '#7F5539';
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#4A321F';
  ctx.stroke();

  ctx.beginPath();
  ctx.arc(0, -s * 0.18, s * 0.14, 0, Math.PI * 2);
  ctx.fillStyle = '#9C6644';
  ctx.fill();
  ctx.stroke();

  // Eyes
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(-s * 0.05, -s * 0.20, s * 0.032, 0, Math.PI * 2);
  ctx.arc(s * 0.05, -s * 0.20, s * 0.032, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

function drawPenyuMascot(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  s: number,
  time: number
): void {
  const bob = Math.sin(time * 2.6) * 2.5;
  const flipperWiggle = Math.sin(time * 4.2) * 0.14;

  ctx.save();
  ctx.translate(x, y + bob);

  // Flippers
  ctx.fillStyle = '#52C488';
  ctx.strokeStyle = '#257A4E';
  ctx.lineWidth = 2.4;

  // Back flippers
  ctx.beginPath();
  ctx.ellipse(-s * 0.34, s * 0.22, s * 0.14, s * 0.08, -0.5, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();

  // Front flippers (gently paddling)
  ctx.save();
  ctx.translate(s * 0.14, s * 0.22);
  ctx.rotate(0.25 + flipperWiggle);
  ctx.beginPath();
  ctx.ellipse(0, 0, s * 0.22, s * 0.10, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.restore();

  // Cute turtle head peeking right
  ctx.beginPath();
  ctx.arc(s * 0.36, -s * 0.04, s * 0.18, 0, Math.PI * 2);
  ctx.fillStyle = '#6AD49B';
  ctx.fill();
  ctx.lineWidth = 2.6;
  ctx.strokeStyle = '#257A4E';
  ctx.stroke();

  // Eye & happy smile
  ctx.fillStyle = '#3B2818';
  ctx.beginPath();
  ctx.arc(s * 0.42, -s * 0.08, s * 0.042, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#FFFFFF';
  ctx.beginPath();
  ctx.arc(s * 0.41, -s * 0.095, s * 0.016, 0, Math.PI * 2);
  ctx.fill();

  ctx.strokeStyle = '#257A4E';
  ctx.lineWidth = 2;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.arc(s * 0.40, -s * 0.01, s * 0.07, 0.15 * Math.PI, 0.8 * Math.PI);
  ctx.stroke();

  // Domed turtle shell
  ctx.beginPath();
  ctx.ellipse(-s * 0.04, 0, s * 0.38, s * 0.28, 0, Math.PI, Math.PI * 2);
  ctx.quadraticCurveTo(s * 0.34, s * 0.16, -s * 0.04, s * 0.16);
  ctx.quadraticCurveTo(-s * 0.42, s * 0.16, -s * 0.42, 0);
  ctx.closePath();
  ctx.fillStyle = '#2EC4B6';
  ctx.fill();
  ctx.lineWidth = 3;
  ctx.strokeStyle = '#18756C';
  ctx.stroke();

  // Cute geometric shell spots
  ctx.fillStyle = '#9BF6EE';
  ctx.beginPath();
  ctx.ellipse(-s * 0.04, -s * 0.08, s * 0.12, s * 0.09, 0, 0, Math.PI * 2);
  ctx.ellipse(-s * 0.24, -s * 0.02, s * 0.08, s * 0.06, -0.2, 0, Math.PI * 2);
  ctx.ellipse(s * 0.16, -s * 0.02, s * 0.08, s * 0.06, 0.2, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();
}

export function drawThemedBoard(
  ctx: CanvasRenderingContext2D,
  boardRect: Rect,
  theme: BoardTheme,
  themeLabel: string | undefined,
  time: number
): void {
  const pal = THEME_PALETTES[theme] || THEME_PALETTES.classic;

  ctx.save();

  // 1. Board drop shadow
  drawRoundRect(ctx, boardRect.x, boardRect.y + 8, boardRect.w, boardRect.h, 28);
  ctx.fillStyle = 'rgba(130, 88, 42, 0.22)';
  ctx.fill();

  // 2. Outer themed wooden frame
  drawRoundRect(ctx, boardRect.x, boardRect.y, boardRect.w, boardRect.h, 28);
  ctx.fillStyle = pal.outerFill;
  ctx.fill();
  ctx.lineWidth = 5;
  ctx.strokeStyle = pal.outerStroke;
  ctx.stroke();

  // 3. Inner cream/pastel puzzle surface
  const ix = boardRect.x + 12;
  const iy = boardRect.y + 12;
  const iw = boardRect.w - 24;
  const ih = boardRect.h - 24;

  drawRoundRect(ctx, ix, iy, iw, ih, 20);
  const grad = ctx.createLinearGradient(ix, iy, ix, iy + ih);
  grad.addColorStop(0, pal.innerTop);
  grad.addColorStop(1, pal.innerBottom);
  ctx.fillStyle = grad;
  ctx.fill();

  // 4. Soft pastel animal-themed backdrop details clipped inside the inner puzzle surface
  if (theme !== 'classic') {
    ctx.save();
    drawRoundRect(ctx, ix, iy, iw, ih, 20);
    ctx.clip();

    if (theme === 'burung') {
      // Soft clouds in upper corners
      drawPastelCloud(ctx, ix + iw * 0.16, iy + ih * 0.16, 0.85);
      drawPastelCloud(ctx, ix + iw * 0.84, iy + ih * 0.18, 0.95);

      // Gentle leafy tropical twigs in bottom corners
      drawTropicalLeaf(ctx, ix + 14, iy + ih - 12, 46, -0.55, 'rgba(120, 199, 123, 0.34)');
      drawTropicalLeaf(ctx, ix + 34, iy + ih - 8, 38, -0.25, 'rgba(82, 196, 136, 0.30)');
      drawTropicalLeaf(ctx, ix + iw - 14, iy + ih - 12, 46, Math.PI + 0.55, 'rgba(120, 199, 123, 0.34)');
      drawTropicalLeaf(ctx, ix + iw - 34, iy + ih - 8, 38, Math.PI + 0.25, 'rgba(82, 196, 136, 0.30)');
    } else if (theme === 'kupu_kupu') {
      // Soft pastel frangipani / hibiscus blossoms in corners
      drawKambojaFlower(ctx, ix + 34, iy + ih - 32, 24, 'rgba(255, 179, 198, 0.48)', 'rgba(255, 209, 102, 0.65)', 0.2);
      drawKambojaFlower(ctx, ix + iw - 34, iy + 34, 22, 'rgba(255, 201, 113, 0.42)', 'rgba(255, 143, 171, 0.60)', -0.3);
      drawKambojaFlower(ctx, ix + iw - 38, iy + ih - 30, 26, 'rgba(255, 179, 198, 0.45)', 'rgba(255, 209, 102, 0.65)', 0.6);

      // Delicate dotted flight swirl in top-right
      ctx.strokeStyle = 'rgba(240, 101, 149, 0.26)';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 8]);
      ctx.beginPath();
      ctx.moveTo(ix + iw * 0.72, iy + 26);
      ctx.quadraticCurveTo(ix + iw * 0.80, iy + 56, ix + iw * 0.90, iy + 38);
      ctx.stroke();
      ctx.setLineDash([]);
    } else if (theme === 'penyu') {
      // Soft coastal aqua wave band along the bottom
      ctx.fillStyle = 'rgba(90, 198, 191, 0.16)';
      ctx.beginPath();
      ctx.moveTo(ix, iy + ih);
      ctx.lineTo(ix, iy + ih - 32);
      for (let wx = 0; wx <= iw + 40; wx += 48) {
        const wy = iy + ih - 28 + Math.sin((wx / 48) * Math.PI + time * 1.4) * 5;
        ctx.lineTo(ix + wx, wy);
      }
      ctx.lineTo(ix + iw, iy + ih);
      ctx.closePath();
      ctx.fill();

      // Gentle rising sea bubbles in left & right edges
      const bubbles = [
        { bx: ix + 28, by: iy + ih * 0.34, r: 8 },
        { bx: ix + 44, by: iy + ih * 0.24, r: 5 },
        { bx: ix + iw - 30, by: iy + ih * 0.30, r: 9 },
        { bx: ix + iw - 46, by: iy + ih * 0.20, r: 5.5 },
      ];
      ctx.strokeStyle = 'rgba(46, 196, 182, 0.32)';
      ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
      ctx.lineWidth = 2;
      for (let i = 0; i < bubbles.length; i++) {
        const b = bubbles[i];
        const floatY = Math.sin(time * 2.2 + i * 1.4) * 4;
        ctx.beginPath();
        ctx.arc(b.bx, b.by + floatY, b.r, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
      }
    }

    ctx.restore();
  }

  // 5. Perched animal mascot & themed label pill on the top border of animal boards
  if (theme !== 'classic') {
    const mascotScale = Math.min(62, Math.max(40, boardRect.h * 0.17));
    const mx = boardRect.x + 52;
    const my = boardRect.y + 8;

    if (theme === 'burung') {
      drawBurungMascot(ctx, mx, my, mascotScale, time);
    } else if (theme === 'kupu_kupu') {
      drawKupuMascot(ctx, mx, my, mascotScale, time);
    } else if (theme === 'penyu') {
      drawPenyuMascot(ctx, mx + 6, my + 2, mascotScale, time);
    }

    if (themeLabel) {
      const fontSize = Math.min(18, Math.max(14, boardRect.w * 0.025));
      ctx.font = `400 ${fontSize}px 'LilitaOne', sans-serif`;
      const tw = ctx.measureText(themeLabel).width;
      const pw = tw + 28;
      const ph = fontSize + 12;
      const px = boardRect.x + boardRect.w / 2 - pw / 2;
      const py = boardRect.y - ph * 0.42;

      drawRoundRect(ctx, px, py, pw, ph, ph / 2);
      ctx.fillStyle = pal.badgeFill;
      ctx.fill();
      ctx.lineWidth = 3;
      ctx.strokeStyle = pal.badgeStroke;
      ctx.stroke();

      ctx.fillStyle = pal.badgeText;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(themeLabel, px + pw / 2, py + ph / 2 + 1);
    }
  }

  ctx.restore();
}
