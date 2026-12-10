import type { Lang } from '../../i18n/translations';
import type { CraftId, CraftStory } from '../../types';

export interface CraftGameProps {
  craft: CraftStory;
  lang: Lang;
  onLoomTap: (stepIndex: number) => void;
  onPlayClick: () => void;
  onBadgeEarned: (craftId: CraftId) => void;
}

/**
 * Converts client pointer coordinates into SVG viewBox coordinates accurately
 * across responsive CSS scaling and touch/mouse inputs.
 */
export function clientToSvgPoint(
  svg: SVGSVGElement | null,
  clientX: number,
  clientY: number,
  vbWidth: number,
  vbHeight: number
): { x: number; y: number } {
  if (!svg) return { x: 0, y: 0 };
  try {
    const ctm = svg.getScreenCTM();
    if (ctm) {
      const pt = svg.createSVGPoint();
      pt.x = clientX;
      pt.y = clientY;
      const mapped = pt.matrixTransform(ctm.inverse());
      return {
        x: Math.max(0, Math.min(vbWidth, mapped.x)),
        y: Math.max(0, Math.min(vbHeight, mapped.y)),
      };
    }
  } catch {
    // Fallback to bounding rect calculation
  }
  const rect = svg.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return { x: 0, y: 0 };
  return {
    x: Math.max(0, Math.min(vbWidth, ((clientX - rect.left) / rect.width) * vbWidth)),
    y: Math.max(0, Math.min(vbHeight, ((clientY - rect.top) / rect.height) * vbHeight)),
  };
}

export function pointDistance(a: { x: number; y: number }, b: { x: number; y: number }): number {
  return Math.hypot(a.x - b.x, a.y - b.y);
}
