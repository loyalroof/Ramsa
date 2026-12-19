import type { Lang } from '../i18n/translations';
import { normalizeCertificateDisplayName } from './localProgress';

export interface CertificateRenderParams {
  lang: Lang;
  isNightMode: boolean;
  displayName: string;
  formattedDate: string;
  savedRouteCount: number;
  craftLabels: string[];
  mode?: 'cultural' | 'volunteering';
  volunteeringHours?: number;
  ambassadorId?: string;
  referenceId?: string;
}

function wrapCenteredLines(
  ctx: CanvasRenderingContext2D,
  text: string,
  maxWidth: number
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
    }
  }

  if (current) {
    lines.push(current);
  }

  return lines;
}

/**
 * Draws horizontal woven geometric Al-Sadu border band matching SaduTrimDivider.
 * Strictly geometric diamonds and stepped bands — zero depictions of living beings.
 */
function drawHorizontalSaduBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  isNightMode: boolean
) {
  const tileW = 56;
  const tileH = height;
  const scaleY = tileH / 20;
  const scaleX = tileW / 40;

  const ground = isNightMode ? '#8F2933' : '#7A1C24';
  const ivory = isNightMode ? '#EDEAE4' : '#F4F1EA';
  const charcoal = '#1C1917';
  const terracotta = isNightMode ? '#D4A36A' : '#A64B2A';

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  ctx.fillStyle = ground;
  ctx.fillRect(x, y, width, height);

  ctx.fillStyle = ivory;
  ctx.fillRect(x, y + 2 * scaleY, width, 2 * scaleY);
  ctx.fillRect(x, y + 16 * scaleY, width, 2 * scaleY);

  const poly = (pts: Array<[number, number]>, fill: string) => {
    ctx.beginPath();
    pts.forEach(([px, py], idx) => {
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  for (let tx = x; tx < x + width + tileW; tx += tileW) {
    poly(
      [
        [tx, y + 10 * scaleY],
        [tx + 10 * scaleX, y + 4 * scaleY],
        [tx + 20 * scaleX, y + 10 * scaleY],
        [tx + 10 * scaleX, y + 16 * scaleY],
      ],
      charcoal
    );
    poly(
      [
        [tx + 10 * scaleX, y + 7 * scaleY],
        [tx + 15 * scaleX, y + 10 * scaleY],
        [tx + 10 * scaleX, y + 13 * scaleY],
        [tx + 5 * scaleX, y + 10 * scaleY],
      ],
      ivory
    );
    poly(
      [
        [tx + 20 * scaleX, y + 10 * scaleY],
        [tx + 30 * scaleX, y + 4 * scaleY],
        [tx + 40 * scaleX, y + 10 * scaleY],
        [tx + 30 * scaleX, y + 16 * scaleY],
      ],
      terracotta
    );
    poly(
      [
        [tx + 30 * scaleX, y + 7 * scaleY],
        [tx + 35 * scaleX, y + 10 * scaleY],
        [tx + 30 * scaleX, y + 13 * scaleY],
        [tx + 25 * scaleX, y + 10 * scaleY],
      ],
      charcoal
    );
  }

  ctx.restore();
}

/**
 * Draws vertical woven geometric Al-Sadu border band matching SaduVerticalBorder.
 */
function drawVerticalSaduBand(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  isNightMode: boolean
) {
  const tileH = 56;
  const scaleX = width / 24;
  const scaleY = tileH / 48;

  const ground = isNightMode ? '#8F2933' : '#7A1C24';
  const ivory = isNightMode ? '#EDEAE4' : '#F4F1EA';
  const charcoal = '#1C1917';
  const terracotta = isNightMode ? '#D4A36A' : '#A64B2A';

  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, width, height);
  ctx.clip();

  ctx.fillStyle = ground;
  ctx.fillRect(x, y, width, height);

  ctx.fillStyle = ivory;
  ctx.fillRect(x + 2.5 * scaleX, y, 2 * scaleX, height);
  ctx.fillRect(x + 19.5 * scaleX, y, 2 * scaleX, height);

  const poly = (pts: Array<[number, number]>, fill: string) => {
    ctx.beginPath();
    pts.forEach(([px, py], idx) => {
      if (idx === 0) ctx.moveTo(px, py);
      else ctx.lineTo(px, py);
    });
    ctx.closePath();
    ctx.fillStyle = fill;
    ctx.fill();
  };

  for (let ty = y; ty < y + height + tileH; ty += tileH) {
    poly(
      [
        [x + 12 * scaleX, ty],
        [x + 18 * scaleX, ty + 12 * scaleY],
        [x + 12 * scaleX, ty + 24 * scaleY],
        [x + 6 * scaleX, ty + 12 * scaleY],
      ],
      charcoal
    );
    poly(
      [
        [x + 12 * scaleX, ty + 6 * scaleY],
        [x + 15 * scaleX, ty + 12 * scaleY],
        [x + 12 * scaleX, ty + 18 * scaleY],
        [x + 9 * scaleX, ty + 12 * scaleY],
      ],
      ivory
    );
    poly(
      [
        [x + 12 * scaleX, ty + 24 * scaleY],
        [x + 18 * scaleX, ty + 36 * scaleY],
        [x + 12 * scaleX, ty + 48 * scaleY],
        [x + 6 * scaleX, ty + 36 * scaleY],
      ],
      terracotta
    );
    poly(
      [
        [x + 12 * scaleX, ty + 30 * scaleY],
        [x + 15 * scaleX, ty + 36 * scaleY],
        [x + 12 * scaleX, ty + 42 * scaleY],
        [x + 9 * scaleX, ty + 36 * scaleY],
      ],
      charcoal
    );
  }

  ctx.restore();
}

/**
 * Draws the pure geometric octagonal Al-Sadu 12/12 seal emblem matching SaduGeometricSeal.
 */
function drawSaduGeometricSeal(
  ctx: CanvasRenderingContext2D,
  cx: number,
  cy: number,
  size: number,
  isNightMode: boolean,
  label = '12/12'
) {
  ctx.save();
  ctx.translate(cx, cy);
  const scale = size / 120;
  ctx.scale(scale, scale);

  const outerBg = isNightMode ? '#0B1117' : '#FAF9F6';
  const outerStroke = isNightMode ? '#D4A36A' : '#7A1C24';
  const bronzeStroke = isNightMode ? '#D4A36A' : '#9C6631';
  const crimsonStroke = isNightMode ? '#E2858D' : '#7A1C24';
  const greenStroke = isNightMode ? '#7CD4A6' : '#1E4632';
  const medallionBg = isNightMode ? '#A33640' : '#7A1C24';
  const medallionStroke = isNightMode ? '#D4A36A' : '#F4F1EA';

  // Outer circle
  ctx.beginPath();
  ctx.arc(0, 0, 54, 0, Math.PI * 2);
  ctx.fillStyle = outerBg;
  ctx.fill();
  ctx.lineWidth = 2.5;
  ctx.strokeStyle = outerStroke;
  ctx.stroke();

  // Inner dashed ring
  ctx.save();
  ctx.beginPath();
  ctx.arc(0, 0, 47, 0, Math.PI * 2);
  ctx.setLineDash([4, 3]);
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = bronzeStroke;
  ctx.stroke();
  ctx.restore();

  // Straight square
  ctx.strokeStyle = crimsonStroke;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-34, -34, 68, 68);

  // 45-deg rotated square
  ctx.save();
  ctx.rotate(Math.PI / 4);
  ctx.strokeStyle = greenStroke;
  ctx.lineWidth = 1.8;
  ctx.strokeRect(-34, -34, 68, 68);
  ctx.restore();

  // Geometric diamond
  ctx.beginPath();
  ctx.moveTo(0, -40);
  ctx.lineTo(36, 0);
  ctx.lineTo(0, 40);
  ctx.lineTo(-36, 0);
  ctx.closePath();
  ctx.fillStyle = isNightMode ? 'rgba(212,163,106,0.15)' : 'rgba(122,28,36,0.1)';
  ctx.fill();
  ctx.lineWidth = 1.2;
  ctx.strokeStyle = bronzeStroke;
  ctx.stroke();

  // Center medallion label
  ctx.beginPath();
  ctx.arc(0, 0, 24, 0, Math.PI * 2);
  ctx.fillStyle = medallionBg;
  ctx.fill();
  ctx.lineWidth = 1.5;
  ctx.strokeStyle = medallionStroke;
  ctx.stroke();

  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillStyle = '#FAF9F6';
  ctx.font = '700 14px "Playfair Display", Georgia, serif';
  ctx.fillText(label, 0, 1);

  ctx.restore();
}

function drawCalligraphicSignature(
  ctx: CanvasRenderingContext2D,
  centerX: number,
  topY: number,
  width: number,
  strokeColor: string,
  strokes: Array<{ d: string; lineWidth: number; opacity?: number }>
) {
  const scale = width / 220;
  ctx.save();
  ctx.translate(centerX - width / 2, topY);
  ctx.scale(scale, scale);
  ctx.lineCap = 'round';
  ctx.lineJoin = 'round';
  ctx.strokeStyle = strokeColor;

  for (const s of strokes) {
    ctx.save();
    ctx.globalAlpha = s.opacity ?? 1;
    ctx.lineWidth = s.lineWidth;
    ctx.stroke(new Path2D(s.d));
    ctx.restore();
  }
  ctx.restore();
}

const LAYAL_SIGNATURE_STROKES = [
  {
    d: 'M28 11 C22 22, 16 36, 15 43 C14 48, 22 46, 36 39 C44 35, 50 28, 53 26 C50 32, 47 39, 51 40 C55 41, 61 33, 66 28 C64 34, 62 41, 65 44 C67 46, 71 39, 76 30 C77 36, 80 39, 86 35 C92 31, 99 20, 102 12 C99 22, 95 34, 98 38 C101 41, 107 35, 112 31',
    lineWidth: 2.1,
  },
  {
    d: 'M124 14 C122 23, 120 33, 119 41 M136 18 C131 23, 125 27, 121 29 C126 30, 130 35, 135 39 C139 35, 145 26, 149 17 C146 25, 144 34, 144 39 C149 32, 157 25, 162 27 C165 28, 160 34, 154 35 C161 36, 166 39, 161 42 C156 45, 146 42, 152 38 C159 34, 174 32, 188 30',
    lineWidth: 1.85,
  },
  {
    d: 'M22 48 C68 44, 126 42, 196 39',
    lineWidth: 1.2,
    opacity: 0.65,
  },
];

const ABDULLAH_SIGNATURE_STROKES = [
  {
    d: 'M20 43 C27 28, 35 15, 42 10 C45 19, 46 31, 47 41 M24 31 C34 28, 46 27, 56 26',
    lineWidth: 2.1,
  },
  {
    d: 'M58 14 C56 24, 54 35, 57 39 C60 42, 65 37, 68 31 C65 37, 67 41, 72 39 C77 37, 83 28, 86 15 C84 25, 82 35, 85 38 C89 41, 95 33, 100 14 C98 24, 96 34, 99 38 C103 41, 108 35, 113 31 C116 28, 119 35, 124 36 C128 36, 134 28, 138 14 C136 25, 135 34, 137 39',
    lineWidth: 1.9,
  },
  {
    d: 'M148 18 C146 26, 145 34, 145 40 M159 20 C154 25, 149 28, 146 30 C151 31, 155 36, 161 38 C168 39, 179 34, 194 29',
    lineWidth: 1.8,
  },
  {
    d: 'M34 46 C86 43, 142 42, 200 37',
    lineWidth: 1.2,
    opacity: 0.65,
  },
];

export async function renderCulturalCertificateCanvas(
  params: CertificateRenderParams
): Promise<{ dataUrl: string; blob: Blob | null }> {
  const {
    lang,
    isNightMode,
    displayName,
    formattedDate,
    savedRouteCount,
    craftLabels,
    mode = 'cultural',
    volunteeringHours = 10,
    ambassadorId,
    referenceId,
  } = params;
  const isAr = lang === 'ar';
  const isVolunteering = mode === 'volunteering';
  const normalizedDisplayName = normalizeCertificateDisplayName(
    displayName,
    isVolunteering
      ? isAr
        ? 'سفير تراث الظفرة'
        : 'Al Dhafra Youth Ambassador'
      : isAr
        ? 'مستكشف تراث الظفرة'
        : 'Al Dhafra Cultural Explorer'
  );

  if (typeof document !== 'undefined' && document.fonts?.ready) {
    try {
      await document.fonts.ready;
    } catch {
      // Proceed cleanly if font readiness promise rejects
    }
  }

  const width = 1600;
  const height = 1160;
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D context unavailable');
  }

  const sheetBg = isNightMode ? '#0E161E' : '#FAF9F6';
  const cardSurface = isNightMode ? '#131B24' : '#FFFFFF';
  const primaryText = isNightMode ? '#EDEAE4' : '#1C1917';
  const mutedText = isNightMode ? '#9BA8B5' : '#57534E';
  const crimson = isNightMode ? '#E2858D' : '#7A1C24';
  const bronze = isNightMode ? '#D4A36A' : '#9C6631';
  const palmGreen = isNightMode ? '#7CD4A6' : '#1E4632';
  const hairline = isNightMode ? '#24313F' : '#E6E2DC';
  const frameBorder = isNightMode ? 'rgba(212,163,106,0.42)' : 'rgba(156,102,49,0.42)';
  const diamondStroke = isNightMode ? 'rgba(212,163,106,0.62)' : 'rgba(122,28,36,0.52)';

  // Outer Sheet Surface
  ctx.fillStyle = sheetBg;
  ctx.fillRect(0, 0, width, height);

  // Top & Bottom Woven Al-Sadu Geometric Borders
  const bandH = 28;
  const bandW = 28;
  drawHorizontalSaduBand(ctx, 0, 0, width, bandH, isNightMode);
  drawHorizontalSaduBand(ctx, 0, height - bandH, width, bandH, isNightMode);

  // Left & Right Vertical Woven Al-Sadu Borders
  drawVerticalSaduBand(ctx, 0, bandH, bandW, height - bandH * 2, isNightMode);
  drawVerticalSaduBand(ctx, width - bandW, bandH, bandW, height - bandH * 2, isNightMode);

  // Inner Parchment Card & Border
  const padX = bandW + 46;
  const padY = bandH + 42;
  const innerW = width - padX * 2;
  const innerH = height - padY * 2;

  ctx.fillStyle = cardSurface;
  ctx.fillRect(padX, padY, innerW, innerH);
  ctx.strokeStyle = frameBorder;
  ctx.lineWidth = 1.6;
  ctx.strokeRect(padX, padY, innerW, innerH);

  // Four 45-deg Geometric Corner Diamond Ornaments
  const drawDiamondOrnament = (cx: number, cy: number) => {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(Math.PI / 4);
    ctx.strokeStyle = diamondStroke;
    ctx.lineWidth = 1.5;
    ctx.strokeRect(-7, -7, 14, 14);
    ctx.restore();
  };
  drawDiamondOrnament(padX + 22, padY + 22);
  drawDiamondOrnament(padX + innerW - 22, padY + 22);
  drawDiamondOrnament(padX + 22, padY + innerH - 22);
  drawDiamondOrnament(padX + innerW - 22, padY + innerH - 22);

  try {
    ctx.direction = isAr ? 'rtl' : 'ltr';
  } catch {
    // Ignore unsupported canvas direction
  }

  const centerX = width / 2;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'alphabetic';

  // Certificate Header
  ctx.fillStyle = bronze;
  ctx.font = '600 16px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText(
    isVolunteering
      ? isAr
        ? 'رمسة · برنامج سفراء الشباب والتطوع التراثي'
        : 'RAMSA · YOUTH AMBASSADOR VOLUNTEERING PROGRAM'
      : isAr
        ? 'رمسة · الاستكشاف الثقافي والتراثي في الظفرة'
        : 'RAMSA · AL DHAFRA HERITAGE & SOUQ PLATFORM',
    centerX,
    padY + 64
  );

  ctx.fillStyle = crimson;
  ctx.font = isAr
    ? '700 46px "Amiri", Georgia, serif'
    : '700 44px "Playfair Display", Georgia, serif';
  ctx.fillText(
    isVolunteering
      ? isAr
        ? 'شهادة التطوع التراثي المعتمدة'
        : 'Certificate of Verified Heritage Volunteering'
      : isAr
        ? 'شهادة الاستكشاف الثقافي والتراثي'
        : 'Certificate of Cultural & Heritage Exploration',
    centerX,
    padY + 124,
    innerW - 120
  );

  ctx.strokeStyle = frameBorder;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(centerX - 90, padY + 150);
  ctx.lineTo(centerX + 90, padY + 150);
  ctx.stroke();

  // Recipient Section
  ctx.fillStyle = mutedText;
  ctx.font = '600 17px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText(
    isVolunteering
      ? isAr
        ? 'تُمنح هذه الشهادة تقديرًا لإسهامات التطوع التراثي إلى'
        : 'PRESENTED IN RECOGNITION OF VOLUNTEERING SERVICE TO'
      : isAr
        ? 'تُمنح هذه الشهادة تقديرًا لـ'
        : 'PRESENTED IN RECOGNITION OF CULTURAL EXPLORATION TO',
    centerX,
    padY + 202
  );

  ctx.fillStyle = primaryText;
  ctx.font = isAr
    ? '700 50px "Amiri", Georgia, serif'
    : '700 48px "Playfair Display", Georgia, serif';
  ctx.fillText(normalizedDisplayName, centerX, padY + 266, innerW - 160);

  // Subtle underline under recipient name
  ctx.strokeStyle = hairline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(centerX - 340, padY + 286);
  ctx.lineTo(centerX + 340, padY + 286);
  ctx.stroke();

  // Recognition paragraph
  const recognitionCopy = isVolunteering
    ? isAr
      ? `تقديرًا لإتمام ${volunteeringHours} ساعة تطوع معتمدة ضمن برنامج سفراء شباب رمسة، والمشاركة الفاعلة في صون التراث الحي لمنطقة الظفرة ودعم السوق التراثي الإماراتي ومجتمع الأسر المنتجة.`
      : `for completing ${volunteeringHours} verified volunteering ${
          volunteeringHours === 1 ? 'hour' : 'hours'
        } as a Ramsa Youth Ambassador, actively preserving Al Dhafra’s living heritage and supporting the Traditional UAE Souq community and local family businesses.`
    : isAr
      ? 'لإتمام جميع الورش الحرفية التفاعلية الاثنتي عشرة بنجاح، واستكشاف مسارات منطقة الظفرة والتراث الحي المتوارث في السوق التراثي الإماراتي ومجتمع الأسر المنتجة.'
      : 'for completing all twelve interactive Traditional UAE Souq craft workshops and exploring Al Dhafra’s living heritage, regional cultural routes, and community craft traditions.';

  ctx.fillStyle = isNightMode ? 'rgba(237,234,228,0.9)' : 'rgba(28,25,23,0.9)';
  ctx.font = isAr
    ? '400 22px "Noto Sans Arabic", "Plus Jakarta Sans", sans-serif'
    : '400 21px "Plus Jakarta Sans", sans-serif';
  const recLines = wrapCenteredLines(ctx, recognitionCopy, innerW - 220);
  recLines.slice(0, 3).forEach((line, idx) => {
    ctx.fillText(line, centerX, padY + 332 + idx * 32);
  });

  // 3-Column Metadata Strip
  const metaTopY = padY + 432;
  const metaBotY = metaTopY + 96;
  const contentLeft = padX + 56;
  const contentW = innerW - 112;

  ctx.strokeStyle = hairline;
  ctx.lineWidth = 1.5;
  ctx.beginPath();
  ctx.moveTo(contentLeft, metaTopY);
  ctx.lineTo(contentLeft + contentW, metaTopY);
  ctx.moveTo(contentLeft, metaBotY);
  ctx.lineTo(contentLeft + contentW, metaBotY);
  ctx.stroke();

  const discoveryText =
    savedRouteCount > 0
      ? isAr
        ? `${savedRouteCount} محطات مسار في الظفرة`
        : `${savedRouteCount} Al Dhafra ${savedRouteCount === 1 ? 'Route Stop' : 'Route Stops'}`
      : isAr
        ? 'مزيرعة · واحة ليوا · الظفرة'
        : 'Mezaira’a · Liwa · Al Dhafra';

  const shortRef = referenceId ? referenceId.slice(0, 8).toUpperCase() : '';
  const ambassadorMetaValue = ambassadorId
    ? shortRef
      ? `${ambassadorId} · ${shortRef}`
      : ambassadorId
    : shortRef || (isAr ? 'الظفرة · رمسة' : 'Al Dhafra · Ramsa');

  const metaCols = isVolunteering
    ? [
        {
          label: isAr ? 'تاريخ الإصدار' : 'ISSUE DATE',
          value: formattedDate,
          color: primaryText,
          bold: false,
        },
        {
          label: isAr ? 'ساعات التطوع المعتمدة' : 'VOLUNTEERING HOURS',
          value: isAr
            ? `${volunteeringHours} ساعة تطوع معتمدة`
            : `${volunteeringHours} Verified ${volunteeringHours === 1 ? 'Hour' : 'Hours'}`,
          color: palmGreen,
          bold: true,
        },
        {
          label: isAr ? 'رقم السفير / المرجع' : 'AMBASSADOR / REF',
          value: ambassadorMetaValue,
          color: bronze,
          bold: false,
        },
      ]
    : [
        {
          label: isAr ? 'تاريخ الإتمام' : 'COMPLETION DATE',
          value: formattedDate,
          color: primaryText,
          bold: false,
        },
        {
          label: isAr ? 'حالة الأوسمة' : 'MILESTONE COMPLETION',
          value: isAr ? '١٢ / ١٢ أوسمة مكتملة' : '12 / 12 Milestones Completed',
          color: palmGreen,
          bold: true,
        },
        {
          label: isAr ? 'نطاق الاستكشاف' : 'REGIONAL DISCOVERY',
          value: discoveryText,
          color: bronze,
          bold: false,
        },
      ];

  const orderedMeta = isAr ? [...metaCols].reverse() : metaCols;
  const colW = contentW / 3;
  orderedMeta.forEach((col, i) => {
    const colCx = contentLeft + colW * (i + 0.5);
    ctx.fillStyle = mutedText;
    ctx.font = '600 14px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
    ctx.fillText(col.label, colCx, metaTopY + 34, colW - 24);

    ctx.fillStyle = col.color;
    ctx.font = `${col.bold ? 700 : 600} 19px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif`;
    ctx.fillText(col.value, colCx, metaTopY + 68, colW - 24);
  });

  // Explored / Supported Al Dhafra Heritage Highlights (12 Crafts Grid: 4 cols x 3 rows)
  const craftsHeaderY = metaBotY + 40;
  ctx.fillStyle = mutedText;
  ctx.font = '600 15px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText(
    isVolunteering
      ? isAr
        ? 'الحرف والتقاليد التراثية التي دعمها السفير (١٢ حرفة)'
        : 'SUPPORTED AL DHAFRA HERITAGE HIGHLIGHTS (12 CRAFTS)'
      : isAr
        ? 'الحرف والتقاليد التراثية المستكشفة (١٢ حرفة)'
        : 'EXPLORED AL DHAFRA HERITAGE HIGHLIGHTS (12 CRAFTS)',
    centerX,
    craftsHeaderY
  );

  const gridTopY = craftsHeaderY + 38;
  const gridCols = 4;
  const colGap = 24;
  const cellW = (contentW - colGap * (gridCols - 1)) / gridCols;
  const rowGap = 44;

  ctx.font = '700 17px "Amiri", "Noto Sans Arabic", "Plus Jakarta Sans", serif';
  craftLabels.slice(0, 12).forEach((label, idx) => {
    const row = Math.floor(idx / gridCols);
    const rawCol = idx % gridCols;
    const col = isAr ? gridCols - 1 - rawCol : rawCol;
    const cellLeft = contentLeft + col * (cellW + colGap);
    const cellCenter = cellLeft + cellW / 2;
    const baselineY = gridTopY + row * rowGap;

    ctx.fillStyle = isNightMode ? 'rgba(237,234,228,0.88)' : 'rgba(28,25,23,0.88)';
    ctx.fillText(label, cellCenter, baselineY, cellW - 8);

    ctx.strokeStyle = isNightMode ? 'rgba(36,49,63,0.75)' : 'rgba(230,226,220,0.85)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cellLeft, baselineY + 12);
    ctx.lineTo(cellLeft + cellW, baselineY + 12);
    ctx.stroke();
  });

  // Attestation Footer: Layal Signature | Central 12/12 Seal | Abdullah Signature
  const footerTopY = padY + innerH - 182;
  const startColCx = isAr ? contentLeft + contentW * 0.81 : contentLeft + contentW * 0.19;
  const endColCx = isAr ? contentLeft + contentW * 0.19 : contentLeft + contentW * 0.81;

  // Layal Khalid Bin Suror (Start Column)
  drawCalligraphicSignature(
    ctx,
    startColCx,
    footerTopY + 8,
    240,
    primaryText,
    LAYAL_SIGNATURE_STROKES
  );
  ctx.strokeStyle = frameBorder;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(startColCx - 135, footerTopY + 80);
  ctx.lineTo(startColCx + 135, footerTopY + 80);
  ctx.stroke();

  ctx.fillStyle = crimson;
  ctx.font = '700 22px "Amiri", "Playfair Display", Georgia, serif';
  ctx.fillText(
    isAr ? 'ليال خالد بن سرور' : 'Layal Khalid Bin Suror',
    startColCx,
    footerTopY + 112
  );
  ctx.fillStyle = mutedText;
  ctx.font = '500 15px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText(
    isAr ? 'مؤسِّسة منصة رمسة' : 'Founder, Ramsa Platform',
    startColCx,
    footerTopY + 140
  );

  // Central Geometric Al-Sadu Seal
  drawSaduGeometricSeal(
    ctx,
    centerX,
    footerTopY + 84,
    132,
    isNightMode,
    isVolunteering ? `${volunteeringHours}h` : '12/12'
  );

  // Abdullah Khaled Binsuror (End Column)
  drawCalligraphicSignature(
    ctx,
    endColCx,
    footerTopY + 8,
    240,
    primaryText,
    ABDULLAH_SIGNATURE_STROKES
  );
  ctx.strokeStyle = frameBorder;
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(endColCx - 135, footerTopY + 80);
  ctx.lineTo(endColCx + 135, footerTopY + 80);
  ctx.stroke();

  ctx.fillStyle = palmGreen;
  ctx.font = '700 22px "Amiri", "Playfair Display", Georgia, serif';
  ctx.fillText(
    isAr ? 'عبدالله خالد بن سرور' : 'Abdullah Khaled Binsuror',
    endColCx,
    footerTopY + 112
  );
  ctx.fillStyle = mutedText;
  ctx.font = '500 15px "Plus Jakarta Sans", "Noto Sans Arabic", sans-serif';
  ctx.fillText(
    isAr ? 'الشريك المؤسس لمنصة رمسة' : 'Co-Founder, Ramsa Platform',
    endColCx,
    footerTopY + 140
  );

  const dataUrl = canvas.toDataURL('image/png');
  const blob = await new Promise<Blob | null>((resolve) => {
    canvas.toBlob((b) => resolve(b), 'image/png');
  });

  return { dataUrl, blob };
}
