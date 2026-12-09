import type { CraftCursorId } from '../types';

export interface CraftCursorOption {
  id: CraftCursorId;
  titleEn: string;
  titleAr: string;
  subtitleEn: string;
  subtitleAr: string;
  hotspotX: number;
  hotspotY: number;
  svgMarkup: string;
}

/**
 * Minimalist custom SVG cursors & emblems (32x32).
 * Strictly geometric & craft-object silhouettes — zero depictions of living beings.
 * All custom craft cursors share a clean top-left pointer tip or spout at (3, 3) for crisp clicking accuracy.
 */
export const CRAFT_CURSOR_OPTIONS: CraftCursorOption[] = [
  {
    id: 'default',
    titleEn: 'Default Pointer',
    titleAr: 'المؤشر الافتراضي',
    subtitleEn: 'Standard system pointer',
    subtitleAr: 'مؤشر النظام القياسي',
    hotspotX: 4,
    hotspotY: 3,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="28" height="28" viewBox="0 0 32 32" fill="none">
      <path d="M6 4L24 15.5L15 17.5L11.5 26L6 4Z" fill="#FAF9F6" stroke="#1C1917" stroke-width="2" stroke-linejoin="round"/>
    </svg>`,
  },
  {
    id: 'dallah',
    titleEn: 'Emirati Dallah',
    titleAr: 'الدلة الإماراتية',
    subtitleEn: 'Brass Majlis coffee pot pointer',
    subtitleAr: 'مؤشر الدلة النحاسية التراثية',
    hotspotX: 3,
    hotspotY: 4,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
      <path d="M3 4L10 9.5" stroke="#FAF9F6" stroke-width="4.2" stroke-linecap="round"/>
      <path d="M3 4L10 9.5C12.5 11.5 14 14 14 17.5V27.5H23.5V19C27.5 19 29 14.5 26.5 12C25 10.5 23 11 22 12L18.5 6.5L15 11.5C12.2 10.2 8.2 7.2 3 4Z" fill="#FAF9F6" stroke="#FAF9F6" stroke-width="2.5" stroke-linejoin="round"/>
      <path d="M15 12L18.5 6.5L22 12H15Z" fill="#9C6631" stroke="#1C1917" stroke-width="1.2" stroke-linejoin="round"/>
      <path d="M13.5 27H23.5L22 18.5C23.5 16 22.2 12.2 18.5 12.2C14.8 12.2 13.5 16 15 18.5L13.5 27Z" fill="#D4A36A" stroke="#1C1917" stroke-width="1.3" stroke-linejoin="round"/>
      <path d="M14.2 15.8C9.8 14.8 6.5 9.8 3.2 4.4C5.8 7.6 9.5 10.8 14.2 12.8" stroke="#9C6631" stroke-width="2.2" stroke-linecap="round"/>
      <circle cx="3.2" cy="4.4" r="1.4" fill="#7A1C24" stroke="#FAF9F6" stroke-width="0.9"/>
      <path d="M22.2 14.2C26.5 14.2 27.5 21.5 22.5 23.2" stroke="#9C6631" stroke-width="2" stroke-linecap="round"/>
    </svg>`,
  },
  {
    id: 'al-sadu',
    titleEn: 'Al-Sadu Geometric Diamond',
    titleAr: 'معيّن السدو الهندسي',
    subtitleEn: 'Strictly geometric loom shajarah motif',
    subtitleAr: 'نقش الشجرة الهندسي الخالص',
    hotspotX: 3,
    hotspotY: 3,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
      <path d="M3 3L11.5 6.2L6.2 11.5L3 3Z" fill="#7A1C24" stroke="#FAF9F6" stroke-width="1.6" stroke-linejoin="round"/>
      <polygon points="17,6 28,17 17,28 6,17" fill="#7A1C24" stroke="#FAF9F6" stroke-width="2" stroke-linejoin="round"/>
      <polygon points="17,10.5 23.5,17 17,23.5 10.5,17" fill="#FAF9F6" stroke="#1C1917" stroke-width="1.2"/>
      <polygon points="17,13.5 20.5,17 17,20.5 13.5,17" fill="#A64B2A"/>
      <circle cx="17" cy="17" r="1.6" fill="#1C1917"/>
    </svg>`,
  },
  {
    id: 'khoos',
    titleEn: 'Khoos Palm Basket',
    titleAr: 'سلة الخوص التراثية',
    subtitleEn: 'Braided Liwa palm-frond sarood pointer',
    subtitleAr: 'مؤشر الخوص والسرود الليواوي',
    hotspotX: 3,
    hotspotY: 3,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
      <path d="M3 3L11 6.2L6.2 11L3 3Z" fill="#1E4632" stroke="#FAF9F6" stroke-width="1.6" stroke-linejoin="round"/>
      <circle cx="18" cy="18" r="10.5" fill="#1E4632" stroke="#FAF9F6" stroke-width="2"/>
      <circle cx="18" cy="18" r="7.5" fill="none" stroke="#EDEAE4" stroke-width="2" stroke-dasharray="3.2 1.8"/>
      <circle cx="18" cy="18" r="4.5" fill="none" stroke="#7A1C24" stroke-width="2" stroke-dasharray="2.5 1.5"/>
      <circle cx="18" cy="18" r="2" fill="#D4A36A"/>
    </svg>`,
  },
  {
    id: 'mabkhara',
    titleEn: 'Emirati Mabkhara',
    titleAr: 'المبخرة الإماراتية',
    subtitleEn: 'Traditional clay incense burner pointer',
    subtitleAr: 'مؤشر المبخرة التراثية المزخرفة',
    hotspotX: 3,
    hotspotY: 3,
    svgMarkup: `<svg xmlns="http://www.w3.org/2000/svg" width="32" height="32" viewBox="0 0 32 32" fill="none">
      <path d="M3 3L10.5 6L6 10.5L3 3Z" fill="#A64B2A" stroke="#FAF9F6" stroke-width="1.6" stroke-linejoin="round"/>
      <path d="M16 12C14.8 10 17.2 8.2 16 6.2M20.5 12C19.5 10.2 21.5 8.8 20.5 7.2" stroke="#FAF9F6" stroke-width="2.4" stroke-linecap="round"/>
      <path d="M16 12C14.8 10 17.2 8.2 16 6.2M20.5 12C19.5 10.2 21.5 8.8 20.5 7.2" stroke="#D4A36A" stroke-width="1.3" stroke-linecap="round"/>
      <path d="M9.5 15H26.5L23.5 21H12.5L9.5 15Z" fill="#A64B2A" stroke="#FAF9F6" stroke-width="1.8" stroke-linejoin="round"/>
      <path d="M14.5 21L12.2 28.5H23.8L21.5 21H14.5Z" fill="#9C6631" stroke="#FAF9F6" stroke-width="1.8" stroke-linejoin="round"/>
      <polygon points="18,16.4 19.8,18 18,19.6 16.2,18" fill="#FAF9F6"/>
    </svg>`,
  },
];

export function getCraftCursorOption(id: CraftCursorId): CraftCursorOption {
  return CRAFT_CURSOR_OPTIONS.find((item) => item.id === id) || CRAFT_CURSOR_OPTIONS[0];
}

export function buildCursorDataUri(svgMarkup: string): string {
  const compact = svgMarkup.replace(/\s+/g, ' ').trim();
  return `data:image/svg+xml;utf8,${encodeURIComponent(compact)}`;
}

export function buildCursorStyleCss(cursorId: CraftCursorId): string {
  if (cursorId === 'default') return '';
  const option = getCraftCursorOption(cursorId);
  const uri = buildCursorDataUri(option.svgMarkup);
  const hx = option.hotspotX;
  const hy = option.hotspotY;

  return `
@media (hover: hover) and (pointer: fine) {
  html[data-craft-cursor="${cursorId}"],
  html[data-craft-cursor="${cursorId}"] body,
  html[data-craft-cursor="${cursorId}"] * {
    cursor: url("${uri}") ${hx} ${hy}, auto !important;
  }
  html[data-craft-cursor="${cursorId}"] a,
  html[data-craft-cursor="${cursorId}"] button,
  html[data-craft-cursor="${cursorId}"] [role="button"],
  html[data-craft-cursor="${cursorId}"] select,
  html[data-craft-cursor="${cursorId}"] label[for],
  html[data-craft-cursor="${cursorId}"] input[type="checkbox"],
  html[data-craft-cursor="${cursorId}"] input[type="radio"],
  html[data-craft-cursor="${cursorId}"] input[type="range"] {
    cursor: url("${uri}") ${hx} ${hy}, pointer !important;
  }
  html[data-craft-cursor="${cursorId}"] input[type="text"],
  html[data-craft-cursor="${cursorId}"] input[type="search"],
  html[data-craft-cursor="${cursorId}"] input[type="email"],
  html[data-craft-cursor="${cursorId}"] input[type="tel"],
  html[data-craft-cursor="${cursorId}"] textarea {
    cursor: text !important;
  }
}
`;
}
