import type { Lang } from '../i18n/translations';
import type { CraftId } from '../types';

export interface PostcardRenderParams {
  lang: Lang;
  isNightMode: boolean;
  craftId: CraftId;
  craftTitle: string;
  craftSubtitle: string;
  oasisOrigin?: string;
  proverbText: string;
  recipientName: string;
  senderName: string;
  dedicationNote: string;
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function wrapTextLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number,
  maxLines: number
): string[] {
  const cleaned = text.replace(/\s+/g, ' ').trim();
  if (!cleaned) return [];
  const words = cleaned.split(' ');
  const lines: string[] = [];
  let current = '';

  for (const word of words) {
    const candidate = current ? `${current} ${word}` : word;
    if (ctx.measureText(candidate).width <= maxWidth) {
      current = candidate;
    } else {
      if (current) {
        lines.push(current);
        current = word;
      } else {
        lines.push(word);
        current = '';
      }
      if (lines.length >= maxLines) {
        break;
      }
    }
  }

  if (current && lines.length < maxLines) {
    lines.push(current);
  }

  if (lines.length === maxLines && words.length > 0) {
    let last = lines[maxLines - 1];
    while (ctx.measureText(`${last}…`).width > maxWidth && last.length > 4) {
      last = last.slice(0, -1).trimEnd();
    }
    const consumedWordCount = lines.join(' ').split(' ').length;
    if (consumedWordCount < words.length && !last.endsWith('…')) {
      lines[maxLines - 1] = `${last}…`;
    }
  }

  return lines;
}

/**
 * Subtle airmail-inspired Al Dhafra hairline stripe (crimson, alabaster, palm-green)
 * along the very top & bottom edge of the cardstock — distinct from the 12/12 certificate's Sadu bands.
 */
function drawAirmailHeritageTrim(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  isNightMode: boolean
) {
  const segW = 36;
  const gapW = 14;
  const crimson = isNightMode ? '#A33640' : '#7A1C24';
  const palm = isNightMode ? '#2E7D58' : '#1E4632';
  const bronze = isNightMode ? '#D4A36A' : '#9C6631';

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  let idx = 0;
  for (let tx = x - 20; tx < x + width + 20; tx += segW + gapW) {
    ctx.fillStyle = idx % 3 === 0 ? crimson : idx % 3 === 1 ? palm : bronze;
    ctx.beginPath();
    ctx.moveTo(tx + 8, y);
    ctx.lineTo(tx + segW + 8, y);
    ctx.lineTo(tx + segW, y + height);
    ctx.lineTo(tx, y + height);
    ctx.closePath();
    ctx.fill();
    idx += 1;
  }
  ctx.restore();
}

/**
 * Classic L-shaped postal corner mount accent.
 */
function drawCornerBracket(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  dx: number,
  dy: number,
  size: number,
  color: string
) {
  ctx.save();
  ctx.strokeStyle = color;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(x + dx * size, y);
  ctx.lineTo(x, y);
  ctx.lineTo(x, y + dy * size);
  ctx.stroke();
  ctx.restore();
}

/**
 * Strictly non-living-being craft & geometric medallion rendered cleanly onto canvas.
 * Zero depictions of humans, animals, or birds.
 */
function drawCraftMedallion(
  ctx: CanvasRenderingContext2D,
  craftId: CraftId,
  cx: number,
  cy: number,
  radius: number,
  isNightMode: boolean
) {
  ctx.save();
  ctx.translate(cx, cy);
  const s = radius / 40;
  ctx.scale(s, s);

  const bgColors: Record<CraftId, string> = {
    'al-sadu': isNightMode ? '#A33640' : '#7A1C24',
    khoos: isNightMode ? '#266346' : '#1E4632',
    'liwa-dates': isNightMode ? '#7D4E22' : '#9C6631',
    kharas: isNightMode ? '#873C20' : '#A64B2A',
    dallah: isNightMode ? '#131B24' : '#1C1917',
    tallie: isNightMode ? '#8F2933' : '#7A1C24',
    bukhoor: isNightMode ? '#1A3D2C' : '#1E4632',
    'al-burqa': isNightMode ? '#1B2742' : '#243252',
    'al-qirba': isNightMode ? '#5E2F15' : '#7A3E1D',
    falconry: isNightMode ? '#8F2933' : '#7A1C24',
    mukhallat: isNightMode ? '#7D4E22' : '#9C6631',
    'al-mandoos': isNightMode ? '#131B24' : '#1C1917',
  };

  ctx.beginPath();
  ctx.arc(0, 0, 37, 0, Math.PI * 2);
  ctx.fillStyle = bgColors[craftId];
  ctx.fill();
  ctx.lineWidth = 2.4;
  ctx.strokeStyle = '#D4A36A';
  ctx.stroke();

  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 30, 0, Math.PI * 2);
  ctx.setLineDash([3, 3]);
  ctx.lineWidth = 1.1;
  ctx.strokeStyle = '#F4F1EA';
  ctx.stroke();
  ctx.restore();

  const diamond = (r: number, fill: string, stroke?: string) => {
    ctx.beginPath();
    ctx.moveTo(0, -r);
    ctx.lineTo(r, 0);
    ctx.lineTo(0, r);
    ctx.lineTo(-r, 0);
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
    if (stroke) {
      ctx.strokeStyle = stroke;
      ctx.lineWidth = 1.4;
      ctx.stroke();
    }
  };

  switch (craftId) {
    case 'al-sadu': {
      diamond(25, '#1C1917', '#F4F1EA');
      diamond(16, '#D4A36A');
      diamond(8, '#F4F1EA');
      break;
    }
    case 'khoos': {
      [
        { r: 24, w: 4.5, c: '#EDEAE4', d: [6, 3] },
        { r: 16, w: 4, c: '#7A1C24', d: [5, 2.5] },
      ].forEach((ring) => {
        ctx.save();
        ctx.beginPath();
        ctx.arc(0, 0, ring.r, 0, Math.PI * 2);
        ctx.setLineDash(ring.d);
        ctx.lineWidth = ring.w;
        ctx.strokeStyle = ring.c;
        ctx.stroke();
        ctx.restore();
      });
      ctx.beginPath();
      ctx.arc(0, 0, 9.5, 0, Math.PI * 2);
      ctx.fillStyle = '#D8CDB8';
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = '#9C6631';
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 3.8, 0, Math.PI * 2);
      ctx.fillStyle = '#1E4632';
      ctx.fill();
      break;
    }
    case 'liwa-dates': {
      const drawDate = (x: number, y: number, rx: number, ry: number, rot: number, fill: string) => {
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.beginPath();
        ctx.ellipse(0, 0, rx, ry, 0, 0, Math.PI * 2);
        ctx.fillStyle = fill;
        ctx.fill();
        ctx.lineWidth = 1.2;
        ctx.strokeStyle = '#F4F1EA';
        ctx.stroke();
        ctx.restore();
      };
      drawDate(-10, 3, 6.5, 11.5, -0.32, '#D49A5A');
      drawDate(10, 3, 6.5, 11.5, 0.32, '#5A1F24');
      drawDate(0, -1, 7.5, 13, 0, '#B56A2B');
      ctx.beginPath();
      ctx.moveTo(0, -15);
      ctx.quadraticCurveTo(-8, -22, -14, -18);
      ctx.moveTo(0, -15);
      ctx.quadraticCurveTo(8, -22, 14, -18);
      ctx.strokeStyle = '#1E4632';
      ctx.lineWidth = 2.4;
      ctx.lineCap = 'round';
      ctx.stroke();
      break;
    }
    case 'kharas': {
      ctx.beginPath();
      ctx.moveTo(-11, -15);
      ctx.lineTo(11, -15);
      ctx.lineTo(8, -9);
      ctx.quadraticCurveTo(16, -2, 6, 21);
      ctx.lineTo(-6, 21);
      ctx.quadraticCurveTo(-16, -2, -8, -9);
      ctx.closePath();
      ctx.fillStyle = '#D99B66';
      ctx.fill();
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.5;
      ctx.stroke();
      drawRoundedRectPath(ctx, -12, -18, 24, 4.5, 2);
      ctx.fillStyle = '#7A1C24';
      ctx.fill();
      ctx.strokeStyle = '#F4F1EA';
      ctx.lineWidth = 1;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.quadraticCurveTo(5, 4, 0, 10);
      ctx.quadraticCurveTo(-5, 4, 0, -3);
      ctx.fillStyle = '#5A1F24';
      ctx.fill();
      break;
    }
    case 'dallah': {
      ctx.beginPath();
      ctx.moveTo(-8, 18);
      ctx.lineTo(8, 18);
      ctx.lineTo(6, 3);
      ctx.quadraticCurveTo(9, -2, 0, -9);
      ctx.quadraticCurveTo(-9, -2, -6, 3);
      ctx.closePath();
      ctx.fillStyle = '#D4A36A';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-5, -9);
      ctx.lineTo(0, -20);
      ctx.lineTo(5, -9);
      ctx.closePath();
      ctx.fillStyle = '#9C6631';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-7, 1);
      ctx.quadraticCurveTo(-18, -3, -22, -13);
      ctx.strokeStyle = '#D4A36A';
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(6, -4);
      ctx.quadraticCurveTo(16, -3, 14, 11);
      ctx.lineTo(6, 13);
      ctx.strokeStyle = '#D4A36A';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(-16, 14, 4.5, 0, Math.PI * 2);
      ctx.fillStyle = '#EDEAE4';
      ctx.fill();
      break;
    }
    case 'tallie': {
      ctx.strokeStyle = '#EDEAE4';
      ctx.lineWidth = 3.8;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(-17, -11);
      ctx.lineTo(17, 11);
      ctx.moveTo(17, -11);
      ctx.lineTo(-17, 11);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -18);
      ctx.lineTo(18, 0);
      ctx.lineTo(0, 18);
      ctx.lineTo(-18, 0);
      ctx.closePath();
      ctx.strokeStyle = '#D4A36A';
      ctx.lineWidth = 2.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, 0, 5.5, 0, Math.PI * 2);
      ctx.fillStyle = '#1C1917';
      ctx.fill();
      ctx.strokeStyle = '#EDEAE4';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      break;
    }
    case 'bukhoor': {
      ctx.beginPath();
      ctx.moveTo(-14, -1);
      ctx.lineTo(14, -1);
      ctx.lineTo(9, 8);
      ctx.lineTo(-9, 8);
      ctx.closePath();
      ctx.fillStyle = '#C87654';
      ctx.fill();
      ctx.strokeStyle = '#EDEAE4';
      ctx.lineWidth = 1.2;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-5, 8);
      ctx.lineTo(-8, 20);
      ctx.lineTo(8, 20);
      ctx.lineTo(5, 8);
      ctx.closePath();
      ctx.fillStyle = '#9C6631';
      ctx.fill();
      ctx.stroke();
      [-6, 0, 6].forEach((ox, idx) => {
        ctx.beginPath();
        ctx.moveTo(ox, -6);
        ctx.bezierCurveTo(ox - 3, -12, ox + 3, -15, ox, -21);
        ctx.strokeStyle = idx === 1 ? '#D4A36A' : '#EDEAE4';
        ctx.lineWidth = 2;
        ctx.lineCap = 'round';
        ctx.stroke();
      });
      break;
    }
    case 'al-burqa': {
      ctx.beginPath();
      ctx.moveTo(-22, -8);
      ctx.lineTo(-2, -15);
      ctx.lineTo(2, -15);
      ctx.lineTo(22, -8);
      ctx.lineTo(19, 12);
      ctx.lineTo(1, 10);
      ctx.lineTo(-1, 10);
      ctx.lineTo(-19, 12);
      ctx.closePath();
      ctx.fillStyle = '#172036';
      ctx.fill();
      ctx.strokeStyle = '#9C6631';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      [-11, 11].forEach((ex) => {
        ctx.beginPath();
        ctx.ellipse(ex, -4, 6.5, 3.6, 0, 0, Math.PI * 2);
        ctx.fillStyle = '#EDEAE4';
        ctx.fill();
      });
      drawRoundedRectPath(ctx, -2, -18, 4, 34, 2);
      ctx.fillStyle = '#9C6631';
      ctx.fill();
      ctx.strokeStyle = '#EDEAE4';
      ctx.lineWidth = 1;
      ctx.stroke();
      break;
    }
    case 'al-qirba': {
      ctx.beginPath();
      ctx.moveTo(-16, -6);
      ctx.quadraticCurveTo(-21, 10, -6, 17);
      ctx.quadraticCurveTo(15, 19, 17, -1);
      ctx.lineTo(22, -11);
      ctx.lineTo(15, -15);
      ctx.lineTo(8, -8);
      ctx.quadraticCurveTo(-5, -13, -16, -6);
      ctx.closePath();
      ctx.fillStyle = '#A65E32';
      ctx.fill();
      ctx.strokeStyle = '#EDEAE4';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, -3);
      ctx.quadraticCurveTo(5, 3, 0, 9);
      ctx.quadraticCurveTo(-5, 3, 0, -3);
      ctx.fillStyle = '#8BA7B5';
      ctx.fill();
      ctx.stroke();
      break;
    }
    case 'falconry': {
      ctx.beginPath();
      ctx.moveTo(0, -23);
      ctx.lineTo(-3, -15);
      ctx.lineTo(3, -15);
      ctx.closePath();
      ctx.fillStyle = '#D4A36A';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-15, 10);
      ctx.quadraticCurveTo(-14, -14, 0, -14);
      ctx.quadraticCurveTo(14, -14, 15, 10);
      ctx.closePath();
      ctx.fillStyle = '#6E3B23';
      ctx.fill();
      ctx.strokeStyle = '#EDEAE4';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      drawRoundedRectPath(ctx, -17, 10, 34, 5, 2.5);
      ctx.fillStyle = '#9C6631';
      ctx.fill();
      ctx.strokeStyle = '#EDEAE4';
      ctx.lineWidth = 1;
      ctx.stroke();
      break;
    }
    case 'mukhallat': {
      drawRoundedRectPath(ctx, -5, -23, 10, 8, 2);
      ctx.fillStyle = '#EDEAE4';
      ctx.fill();
      drawRoundedRectPath(ctx, -7, -15, 14, 5, 1.5);
      ctx.fillStyle = '#D4A36A';
      ctx.fill();
      ctx.beginPath();
      ctx.moveTo(-14, -5);
      ctx.lineTo(-7, -10);
      ctx.lineTo(7, -10);
      ctx.lineTo(14, -5);
      ctx.lineTo(14, 18);
      ctx.quadraticCurveTo(14, 22, 9, 22);
      ctx.lineTo(-9, 22);
      ctx.quadraticCurveTo(-14, 22, -14, 18);
      ctx.closePath();
      ctx.fillStyle = '#EDEAE4';
      ctx.fill();
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1.4;
      ctx.stroke();
      drawRoundedRectPath(ctx, -11, 2, 22, 16, 2);
      ctx.fillStyle = '#9C4A1A';
      ctx.fill();
      diamond(5, '#7A1C24');
      break;
    }
    case 'al-mandoos': {
      drawRoundedRectPath(ctx, -21, -12, 42, 30, 2.5);
      ctx.fillStyle = '#6E3B23';
      ctx.fill();
      ctx.strokeStyle = '#D4A36A';
      ctx.lineWidth = 1.6;
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-21, -4);
      ctx.lineTo(21, -4);
      ctx.moveTo(-10, -12);
      ctx.lineTo(-10, 18);
      ctx.moveTo(10, -12);
      ctx.lineTo(10, 18);
      ctx.strokeStyle = '#D4A36A';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.beginPath();
      ctx.arc(0, -1, 4, 0, Math.PI * 2);
      ctx.fillStyle = '#D4A36A';
      ctx.fill();
      ctx.strokeStyle = '#1C1917';
      ctx.lineWidth = 1;
      ctx.stroke();
      break;
    }
  }

  ctx.restore();
}

function drawPerforatedStamp(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  craftId: CraftId,
  isNightMode: boolean,
  lang: Lang
) {
  const stampBg = isNightMode ? '#1A2430' : '#FFFFFF';
  const paperCutoutBg = isNightMode ? '#141C24' : '#FBF6EC';
  const borderCol = isNightMode ? '#D4A36A' : '#9C6631';
  const labelCol = isNightMode ? '#EDEAE4' : '#1C1917';

  ctx.save();
  ctx.translate(x + w / 2, y + h / 2);
  ctx.rotate(0.025);
  ctx.translate(-(x + w / 2), -(y + h / 2));

  // Stamp body
  ctx.fillStyle = stampBg;
  ctx.fillRect(x, y, w, h);

  // Perforated notches carved along all 4 edges
  const notchR = 5.5;
  const step = 16;
  ctx.fillStyle = paperCutoutBg;
  for (let sx = x + 10; sx <= x + w - 10; sx += step) {
    ctx.beginPath();
    ctx.arc(sx, y, notchR, 0, Math.PI * 2);
    ctx.arc(sx, y + h, notchR, 0, Math.PI * 2);
    ctx.fill();
  }
  for (let sy = y + 12; sy <= y + h - 12; sy += step) {
    ctx.beginPath();
    ctx.arc(x, sy, notchR, 0, Math.PI * 2);
    ctx.arc(x + w, sy, notchR, 0, Math.PI * 2);
    ctx.fill();
  }

  // Inner double border frame
  ctx.strokeStyle = borderCol;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 12, y + 12, w - 24, h - 24);

  // Stamp craft emblem (strictly non-living craft/geometric icon)
  drawCraftMedallion(ctx, craftId, x + w / 2, y + h / 2 - 14, 42, isNightMode);

  // Stamp Label
  ctx.textAlign = 'center';
  ctx.fillStyle = labelCol;
  ctx.font = '700 13px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText(
    lang === 'ar' ? 'الظفرة · الإمارات' : 'AL DHAFRA · UAE',
    x + w / 2,
    y + h - 28
  );

  ctx.restore();
}

function drawCircularPostmark(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  stampEdgeX: number,
  isAr: boolean,
  isNightMode: boolean
) {
  const inkColor = isNightMode ? 'rgba(212,163,106,0.68)' : 'rgba(122,28,36,0.58)';
  ctx.save();
  ctx.strokeStyle = inkColor;
  ctx.fillStyle = inkColor;

  // Wavy cancellation lines overlapping stamp edge
  const dir = isAr ? -1 : 1;
  ctx.lineWidth = 2;
  for (let row = -1; row <= 1; row += 1) {
    const ly = cy + row * 18;
    ctx.beginPath();
    const startX = cx + dir * 48;
    const endX = stampEdgeX + dir * 48;
    const steps = 6;
    for (let i = 0; i <= steps; i += 1) {
      const t = i / steps;
      const px = startX + (endX - startX) * t;
      const py = ly + (i % 2 === 0 ? -5 : 5);
      if (i === 0) ctx.moveTo(px, py);
      else ctx.quadraticCurveTo(px - dir * 10, ly + (i % 2 === 0 ? 5 : -5), px, py);
    }
    ctx.stroke();
  }

  // Tilted double-ring circular cancellation stamp
  ctx.translate(cx, cy);
  ctx.rotate(isAr ? 0.14 : -0.14);

  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.arc(0, 0, 58, 0, Math.PI * 2);
  ctx.stroke();

  ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.arc(0, 0, 41, 0, Math.PI * 2);
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.font = '700 10.5px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('AL DHAFRA SOUQ', 0, -44);
  ctx.fillText('HERITAGE MAIL', 0, 52);

  ctx.font = '700 13px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText(isAr ? 'ليوا · بريد' : 'LIWA · RAMSA', 0, -3);
  ctx.font = '600 11px "Plus Jakarta Sans", sans-serif';
  ctx.fillText('8 / 12', 0, 15);

  ctx.restore();
}

export async function renderFamilyPostcardCanvas(
  params: PostcardRenderParams
): Promise<{ dataUrl: string; blob: Blob | null }> {
  const {
    lang,
    isNightMode,
    craftId,
    craftTitle,
    proverbText,
    recipientName,
    senderName,
    dedicationNote,
  } = params;

  // Classic 3:2 landscape postal postcard dimensions
  const width = 1500;
  const height = 1000;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const isAr = lang === 'ar';
  const cardstockBg = isNightMode ? '#141C24' : '#FBF6EC';
  const innerLine = isNightMode ? 'rgba(212,163,106,0.34)' : 'rgba(156,102,49,0.34)';
  const ruleLine = isNightMode ? 'rgba(212,163,106,0.26)' : 'rgba(156,102,49,0.28)';
  const primaryText = isNightMode ? '#EDEAE4' : '#1C1917';
  const mutedText = isNightMode ? '#9BA8B5' : '#57534E';
  const crimsonAccent = isNightMode ? '#E2858D' : '#7A1C24';
  const bronzeAccent = isNightMode ? '#D4A36A' : '#9C6631';
  const greenAccent = isNightMode ? '#7CD4A6' : '#1E4632';
  const proverbBg = isNightMode ? '#0D141C' : '#F3EBDC';

  // Warm Cardstock Surface
  ctx.fillStyle = cardstockBg;
  ctx.fillRect(0, 0, width, height);

  // Subtle vintage paper texture flecks
  ctx.fillStyle = isNightMode ? 'rgba(237,234,228,0.02)' : 'rgba(156,102,49,0.03)';
  for (let i = 0; i < 240; i += 1) {
    const px = ((i * 197) % (width - 40)) + 20;
    const py = ((i * 313) % (height - 40)) + 20;
    ctx.fillRect(px, py, 2, 2);
  }

  // Subtle Airmail-Heritage Top & Bottom Edge Trim
  drawAirmailHeritageTrim(ctx, 24, 14, width - 48, 7, isNightMode);
  drawAirmailHeritageTrim(ctx, 24, height - 21, width - 48, 7, isNightMode);

  // Subtle perforated/dashed vintage border
  ctx.save();
  ctx.strokeStyle = isNightMode ? 'rgba(212,163,106,0.28)' : 'rgba(156,102,49,0.3)';
  ctx.lineWidth = 1.5;
  ctx.setLineDash([7, 7]);
  ctx.strokeRect(30, 32, width - 60, height - 64);
  ctx.restore();

  // Classic Corner Brackets
  drawCornerBracket(ctx, 48, 50, 1, 1, 22, bronzeAccent);
  drawCornerBracket(ctx, width - 48, 50, -1, 1, 22, bronzeAccent);
  drawCornerBracket(ctx, 48, height - 50, 1, -1, 22, bronzeAccent);
  drawCornerBracket(ctx, width - 48, height - 50, -1, -1, 22, bronzeAccent);

  try {
    ctx.direction = isAr ? 'rtl' : 'ltr';
  } catch {
    // Ignore unsupported canvas direction
  }

  // Top Center POSTCARD · بطاقة بريدية label
  const centerX = width / 2;
  ctx.textAlign = 'center';
  ctx.fillStyle = bronzeAccent;
  ctx.font = '700 20px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText('POSTCARD  ·  بطاقة بريدية', centerX, 82);

  // Vertical Center Divider Line
  ctx.strokeStyle = innerLine;
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(centerX, 112);
  ctx.lineTo(centerX, height - 68);
  ctx.stroke();

  // Compute Left/Right Column Coordinates (flipped gracefully for RTL Arabic vs LTR English)
  const colPad = 72;
  const halfWidth = centerX - colPad - 46;
  const noteColX = isAr ? width - colPad : colPad;
  const stampColStartX = isAr ? colPad : centerX + 46;
  const stampColEndX = isAr ? centerX - 46 : width - colPad;

  // =========================================================================
  // CORRESPONDENCE HALF (Left in LTR, Right in RTL)
  // =========================================================================
  ctx.textAlign = isAr ? 'right' : 'left';

  // Craft Header (clean craft title only, without specific town/oasis subtitle)
  ctx.fillStyle = crimsonAccent;
  ctx.font = isAr
    ? '700 35px "Amiri", Georgia, serif'
    : '700 32px "Playfair Display", Georgia, serif';
  ctx.fillText(craftTitle, noteColX, 174, halfWidth);

  // Highlighted Emirati Heritage Proverb Strip
  const quoteBoxX = isAr ? centerX + 46 : colPad;
  const quoteBoxW = halfWidth;
  const quoteBoxY = 208;
  const quoteBoxH = 216;

  drawRoundedRectPath(ctx, quoteBoxX, quoteBoxY, quoteBoxW, quoteBoxH, 12);
  ctx.fillStyle = proverbBg;
  ctx.fill();
  ctx.strokeStyle = ruleLine;
  ctx.lineWidth = 1.5;
  ctx.stroke();

  // Accent bar on start side of proverb box
  ctx.fillStyle = crimsonAccent;
  ctx.fillRect(isAr ? quoteBoxX + quoteBoxW - 5 : quoteBoxX, quoteBoxY + 14, 5, quoteBoxH - 28);

  const proverbTextX = isAr ? quoteBoxX + quoteBoxW - 28 : quoteBoxX + 28;
  ctx.fillStyle = bronzeAccent;
  ctx.font = '700 14px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText(
    isAr ? 'حكمة وموروث إماراتي' : 'EMIRATI HERITAGE PROVERB',
    proverbTextX,
    quoteBoxY + 38
  );

  ctx.fillStyle = primaryText;
  ctx.font = isAr
    ? '700 26px "Amiri", Georgia, serif'
    : 'italic 700 24px "Playfair Display", Georgia, serif';
  const proverbLines = wrapTextLines(ctx, `“${proverbText}”`, quoteBoxW - 52, 3);
  proverbLines.forEach((line, idx) => {
    ctx.fillText(line, proverbTextX, quoteBoxY + 86 + idx * 40);
  });

  // Personal Message Auto-Fitted & Baseline-Aligned Across Ruled Stationery Lines
  const noteAreaTop = 468;
  const notePresets = [
    { maxLines: 5, lineGap: 78, fontSize: 23 },
    { maxLines: 6, lineGap: 66, fontSize: 20 },
    { maxLines: 7, lineGap: 56, fontSize: 18 },
    { maxLines: 8, lineGap: 49, fontSize: 16.5 },
  ];

  const measureFullWrap = (text: string, fontSize: number, maxW: number): string[] => {
    ctx.font = `500 ${fontSize}px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif`;
    const words = text.replace(/\s+/g, ' ').trim().split(' ').filter(Boolean);
    const lines: string[] = [];
    let current = '';
    for (const word of words) {
      const candidate = current ? `${current} ${word}` : word;
      if (ctx.measureText(candidate).width <= maxW) {
        current = candidate;
      } else {
        if (current) lines.push(current);
        current = word;
      }
    }
    if (current) lines.push(current);
    return lines;
  };

  let chosenPreset = notePresets[notePresets.length - 1];
  let fittedNoteLines: string[] = [];

  for (const preset of notePresets) {
    const wrapped = measureFullWrap(dedicationNote, preset.fontSize, halfWidth - 10);
    if (wrapped.length <= preset.maxLines) {
      chosenPreset = preset;
      fittedNoteLines = wrapped;
      break;
    }
  }

  if (fittedNoteLines.length === 0) {
    ctx.font = `500 ${chosenPreset.fontSize}px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif`;
    fittedNoteLines = wrapTextLines(ctx, dedicationNote, halfWidth - 10, chosenPreset.maxLines);
  }

  const lineStartX = isAr ? centerX + 46 : colPad;
  const lineEndX = lineStartX + halfWidth;

  ctx.strokeStyle = ruleLine;
  ctx.lineWidth = 1.5;
  for (let i = 0; i < chosenPreset.maxLines; i += 1) {
    const ruleY = noteAreaTop + (i + 1) * chosenPreset.lineGap;
    ctx.beginPath();
    ctx.moveTo(lineStartX, ruleY);
    ctx.lineTo(lineEndX, ruleY);
    ctx.stroke();
  }

  ctx.fillStyle = primaryText;
  ctx.font = `500 ${chosenPreset.fontSize}px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif`;
  fittedNoteLines.forEach((line, idx) => {
    const ruleY = noteAreaTop + (idx + 1) * chosenPreset.lineGap;
    ctx.fillText(line, noteColX, ruleY - 12);
  });

  // =========================================================================
  // STAMP, POSTMARK & RULED ADDRESS HALF (Right in LTR, Left in RTL)
  // =========================================================================
  const stampW = 190;
  const stampH = 220;
  const stampX = isAr ? stampColStartX + 10 : stampColEndX - stampW - 10;
  const stampY = 148;

  drawPerforatedStamp(ctx, stampX, stampY, stampW, stampH, craftId, isNightMode, lang);

  // Vintage Circular Ink Postmark overlapping stamp edge
  const postmarkCx = isAr ? stampX + stampW + 68 : stampX - 68;
  const postmarkCy = stampY + 96;
  const stampOverlapX = isAr ? stampX + stampW - 22 : stampX + 22;
  drawCircularPostmark(ctx, postmarkCx, postmarkCy, stampOverlapX, isAr, isNightMode);

  // Ruled Address Lines (TO / FROM + SOUQ PATHFINDER · 8/12)
  const addrStartX = stampColStartX;
  const addrEndX = stampColEndX;
  const addrW = addrEndX - addrStartX;
  const addrBaseY = 528;
  const addrGap = 86;

  // Line 1: TO
  const toY = addrBaseY;
  ctx.strokeStyle = innerLine;
  ctx.lineWidth = 1.8;
  ctx.beginPath();
  ctx.moveTo(addrStartX, toY + 38);
  ctx.lineTo(addrEndX, toY + 38);
  ctx.stroke();

  const addrTextX = isAr ? addrEndX : addrStartX;
  ctx.textAlign = isAr ? 'right' : 'left';
  ctx.fillStyle = mutedText;
  ctx.font = '700 15px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText(isAr ? 'إلى:' : 'TO:', addrTextX, toY - 6);

  ctx.fillStyle = crimsonAccent;
  ctx.font = isAr
    ? '700 30px "Amiri", Georgia, serif'
    : '700 28px "Playfair Display", Georgia, serif';
  ctx.fillText(recipientName, addrTextX, toY + 28, addrW);

  // Line 2: FROM
  const fromY = addrBaseY + addrGap;
  ctx.beginPath();
  ctx.moveTo(addrStartX, fromY + 38);
  ctx.lineTo(addrEndX, fromY + 38);
  ctx.stroke();

  ctx.fillStyle = mutedText;
  ctx.font = '700 15px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText(isAr ? 'من:' : 'FROM:', addrTextX, fromY - 6);

  ctx.fillStyle = greenAccent;
  ctx.font = isAr
    ? '700 30px "Amiri", Georgia, serif'
    : '700 28px "Playfair Display", Georgia, serif';
  ctx.fillText(senderName, addrTextX, fromY + 28, addrW);

  // Line 3: Ruled Postal Line + SOUQ PATHFINDER · 8/12 Seal
  const sealY = addrBaseY + addrGap * 2;
  ctx.beginPath();
  ctx.moveTo(addrStartX, sealY + 38);
  ctx.lineTo(addrEndX, sealY + 38);
  ctx.stroke();

  // Official Pathfinder Seal badge on ruled line
  const badgeW = 290;
  const badgeH = 44;
  const badgeX = isAr ? addrStartX : addrEndX - badgeW;
  drawRoundedRectPath(ctx, badgeX, sealY + 14, badgeW, badgeH, 8);
  ctx.fillStyle = proverbBg;
  ctx.fill();
  ctx.strokeStyle = bronzeAccent;
  ctx.lineWidth = 1.6;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.fillStyle = bronzeAccent;
  ctx.font = '700 14px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText(
    isAr ? 'وسام رائد السوق · ٨ / ١٢' : 'SOUQ PATHFINDER · 8 / 12',
    badgeX + badgeW / 2,
    sealY + 41
  );

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/png');
  });

  return { dataUrl, blob };
}
