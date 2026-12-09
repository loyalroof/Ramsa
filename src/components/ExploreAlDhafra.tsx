import React, { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import {
  BookmarkCheck,
  ChevronLeft,
  ChevronRight,
  Compass,
  ExternalLink,
  Globe,
  Map as MapIcon,
  MapPin,
  Navigation,
  Store,
  Trash2,
  X,
} from 'lucide-react';
import { REGIONAL_DESTINATIONS } from '../data/heritageData';
import { UI_COPY, type Lang } from '../i18n/translations';
import { AlSilaSouqArtwork, DatePalmAccent } from './SaduTrimDivider';
import { ScrollReveal } from './ScrollReveal';

interface ExploreAlDhafraProps {
  lang: Lang;
  savedRouteIds: string[];
  onToggleRoute: (destinationId: string, nextSaved: boolean) => void;
  onPlayClick: () => void;
  onOpenRouteTab?: () => void;
  onOpenSouqTab?: () => void;
  onRouteVisitClick?: (destinationId?: string) => void;
}

type MapViewMode = 'trail' | 'google';

const TOTAL_DESTINATIONS = REGIONAL_DESTINATIONS.length;
const MIDDLE_OFFSET = TOTAL_DESTINATIONS; // Copy index 1 starts at virtual index 7
const LOOP_SLIDES = [0, 1, 2].flatMap((copyIdx) =>
  REGIONAL_DESTINATIONS.map((dest, destIdx) => ({
    dest,
    destIdx,
    copyIdx,
    virtualIdx: copyIdx * TOTAL_DESTINATIONS + destIdx,
  }))
);

function getPlaceMapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function getPlaceEmbedUrl(query: string, lang: Lang): string {
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}&hl=${lang === 'ar' ? 'ar' : 'en'}&z=11&output=embed`;
}

function getMultiStopRouteUrl(queries: string[]): string {
  if (queries.length === 0) return 'https://www.google.com/maps';
  const origin = encodeURIComponent('Traditional Souq, Mezairaa, Al Dhafra, UAE');
  const destination = encodeURIComponent(queries[queries.length - 1]);
  const waypoints = queries.slice(0, -1).map((q) => encodeURIComponent(q)).join('|');
  return waypoints
    ? `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}&waypoints=${waypoints}`
    : `https://www.google.com/maps/dir/?api=1&origin=${origin}&destination=${destination}`;
}

export const ExploreAlDhafra: React.FC<ExploreAlDhafraProps> = ({
  lang,
  savedRouteIds,
  onToggleRoute,
  onPlayClick,
  onOpenRouteTab,
  onOpenSouqTab,
  onRouteVisitClick,
}) => {
  const copy = UI_COPY[lang];
  const [routeDrawerOpen, setRouteDrawerOpen] = useState(false);
  const [mapMode, setMapMode] = useState<MapViewMode>('trail');
  // Start centered on copy 1, Destination #1 (virtual index 7 -> #7 peeks left, #2 peeks right)
  const [activeRawIndex, setActiveRawIndex] = useState(MIDDLE_OFFSET);

  const carouselTrackRef = useRef<HTMLDivElement | null>(null);
  const cardRefs = useRef<(HTMLDivElement | null)[]>([]);
  const scrollRafRef = useRef<number | null>(null);
  const settleTimerRef = useRef<number | null>(null);
  const programmaticTimerRef = useRef<number | null>(null);
  const teleportCleanupRafRef = useRef<number | null>(null);
  const teleportCleanupRaf2Ref = useRef<number | null>(null);
  const isProgrammaticScrollRef = useRef(false);
  const activeRawRef = useRef(MIDDLE_OFFSET);
  activeRawRef.current = activeRawIndex;

  const activeDestIdx =
    ((activeRawIndex % TOTAL_DESTINATIONS) + TOTAL_DESTINATIONS) % TOTAL_DESTINATIONS;
  const activeDest = REGIONAL_DESTINATIONS[activeDestIdx] ?? REGIONAL_DESTINATIONS[0];
  const savedDestinations = REGIONAL_DESTINATIONS.filter((d) => savedRouteIds.includes(d.id));
  const fullRouteUrl = getMultiStopRouteUrl(savedDestinations.map((d) => d.mapsQuery));

  useEffect(() => {
    return () => {
      if (scrollRafRef.current !== null) cancelAnimationFrame(scrollRafRef.current);
      if (teleportCleanupRafRef.current !== null) {
        cancelAnimationFrame(teleportCleanupRafRef.current);
      }
      if (teleportCleanupRaf2Ref.current !== null) {
        cancelAnimationFrame(teleportCleanupRaf2Ref.current);
      }
      if (settleTimerRef.current !== null) window.clearTimeout(settleTimerRef.current);
      if (programmaticTimerRef.current !== null) window.clearTimeout(programmaticTimerRef.current);
    };
  }, []);

  const alignVirtualIndexInstant = useCallback((vIdx: number) => {
    const track = carouselTrackRef.current;
    const card = cardRefs.current[vIdx];
    if (!track || !card) return;

    track.setAttribute('data-teleporting', 'true');
    track.style.scrollSnapType = 'none';

    const trackRect = track.getBoundingClientRect();
    const cardRect = card.getBoundingClientRect();
    const deltaX =
      cardRect.left + cardRect.width / 2 - (trackRect.left + trackRect.width / 2);

    if (Math.abs(deltaX) > 0.5) {
      const targetScrollLeft = track.scrollLeft + deltaX;
      track.scrollTo({ left: targetScrollLeft, behavior: 'auto' });
    }

    activeRawRef.current = vIdx;
    setActiveRawIndex(vIdx);

    if (teleportCleanupRafRef.current !== null) {
      cancelAnimationFrame(teleportCleanupRafRef.current);
    }
    if (teleportCleanupRaf2Ref.current !== null) {
      cancelAnimationFrame(teleportCleanupRaf2Ref.current);
    }
    teleportCleanupRafRef.current = requestAnimationFrame(() => {
      teleportCleanupRafRef.current = null;
      teleportCleanupRaf2Ref.current = requestAnimationFrame(() => {
        teleportCleanupRaf2Ref.current = null;
        if (carouselTrackRef.current) {
          carouselTrackRef.current.style.scrollSnapType = '';
          carouselTrackRef.current.removeAttribute('data-teleporting');
        }
      });
    });
  }, []);

  // Center #1 (virtual index 7) before first paint and keep centered if LTR/RTL toggles
  useLayoutEffect(() => {
    const targetMiddle =
      ((activeRawRef.current % TOTAL_DESTINATIONS) + TOTAL_DESTINATIONS) % TOTAL_DESTINATIONS +
      MIDDLE_OFFSET;
    alignVirtualIndexInstant(targetMiddle);
  }, [lang, alignVirtualIndexInstant]);

  const finishProgrammaticScroll = useCallback(() => {
    if (programmaticTimerRef.current !== null) {
      window.clearTimeout(programmaticTimerRef.current);
      programmaticTimerRef.current = null;
    }
    isProgrammaticScrollRef.current = false;

    const track = carouselTrackRef.current;
    if (!track) return;

    const currentVIdx = activeRawRef.current;
    const canonicalMiddle =
      (((currentVIdx % TOTAL_DESTINATIONS) + TOTAL_DESTINATIONS) % TOTAL_DESTINATIONS) +
      MIDDLE_OFFSET;

    if (currentVIdx < MIDDLE_OFFSET || currentVIdx >= MIDDLE_OFFSET * 2) {
      alignVirtualIndexInstant(canonicalMiddle);
    } else {
      track.style.scrollSnapType = '';
    }
  }, [alignVirtualIndexInstant]);

  const scheduleSettleCheck = useCallback(() => {
    if (settleTimerRef.current !== null) {
      window.clearTimeout(settleTimerRef.current);
    }
    settleTimerRef.current = window.setTimeout(() => {
      settleTimerRef.current = null;
      if (isProgrammaticScrollRef.current) return;
      const track = carouselTrackRef.current;
      if (!track) return;

      const trackRect = track.getBoundingClientRect();
      const trackCenter = trackRect.left + trackRect.width / 2;

      let closestVIdx = activeRawRef.current;
      let closestDist = Infinity;

      cardRefs.current.forEach((cardEl, idx) => {
        if (!cardEl) return;
        const rect = cardEl.getBoundingClientRect();
        const cardCenter = rect.left + rect.width / 2;
        const dist = Math.abs(cardCenter - trackCenter);
        if (dist < closestDist) {
          closestDist = dist;
          closestVIdx = idx;
        }
      });

      const canonicalMiddle =
        (((closestVIdx % TOTAL_DESTINATIONS) + TOTAL_DESTINATIONS) % TOTAL_DESTINATIONS) +
        MIDDLE_OFFSET;

      if (closestVIdx < MIDDLE_OFFSET || closestVIdx >= MIDDLE_OFFSET * 2) {
        alignVirtualIndexInstant(canonicalMiddle);
      } else if (closestVIdx !== activeRawRef.current) {
        activeRawRef.current = closestVIdx;
        setActiveRawIndex(closestVIdx);
      }
    }, 180);
  }, [alignVirtualIndexInstant]);

  const smoothScrollToVirtualIndex = useCallback(
    (targetVIdx: number, playTone = true) => {
      if (playTone) {
        onPlayClick();
      }
      const track = carouselTrackRef.current;
      const card = cardRefs.current[targetVIdx];
      if (!track || !card) return;

      if (settleTimerRef.current !== null) {
        window.clearTimeout(settleTimerRef.current);
        settleTimerRef.current = null;
      }
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
        programmaticTimerRef.current = null;
      }

      const trackRect = track.getBoundingClientRect();
      const cardRect = card.getBoundingClientRect();
      const deltaX =
        cardRect.left + cardRect.width / 2 - (trackRect.left + trackRect.width / 2);
      const targetScrollLeft = track.scrollLeft + deltaX;

      activeRawRef.current = targetVIdx;
      setActiveRawIndex(targetVIdx);

      if (Math.abs(deltaX) < 1) {
        finishProgrammaticScroll();
        return;
      }

      isProgrammaticScrollRef.current = true;
      track.style.scrollSnapType = 'none';
      track.scrollTo({
        left: targetScrollLeft,
        behavior: 'smooth',
      });

      programmaticTimerRef.current = window.setTimeout(() => {
        finishProgrammaticScroll();
      }, 480);
    },
    [onPlayClick, finishProgrammaticScroll]
  );

  // Shortest-path smooth rotation from any active slide to any destination (0..6)
  const scrollToDestination = useCallback(
    (destIdx: number, playTone = true) => {
      const normalizedDest =
        ((destIdx % TOTAL_DESTINATIONS) + TOTAL_DESTINATIONS) % TOTAL_DESTINATIONS;
      let currentRaw = activeRawRef.current;

      // Safety keep within comfortable buffer before animating
      if (currentRaw <= 2 || currentRaw >= LOOP_SLIDES.length - 3) {
        currentRaw =
          (((currentRaw % TOTAL_DESTINATIONS) + TOTAL_DESTINATIONS) % TOTAL_DESTINATIONS) +
          MIDDLE_OFFSET;
        alignVirtualIndexInstant(currentRaw);
      }

      const candidates = [
        normalizedDest,
        normalizedDest + TOTAL_DESTINATIONS,
        normalizedDest + TOTAL_DESTINATIONS * 2,
      ];
      let bestTarget = candidates[1];
      let bestDist = Infinity;

      for (const candidate of candidates) {
        const d = Math.abs(candidate - currentRaw);
        if (d < bestDist) {
          bestDist = d;
          bestTarget = candidate;
        }
      }

      smoothScrollToVirtualIndex(bestTarget, playTone);
    },
    [alignVirtualIndexInstant, smoothScrollToVirtualIndex]
  );

  const handleStep = useCallback(
    (stepDelta: -1 | 1) => {
      let currentRaw = activeRawRef.current;
      if (currentRaw <= 2 || currentRaw >= LOOP_SLIDES.length - 3) {
        currentRaw =
          (((currentRaw % TOTAL_DESTINATIONS) + TOTAL_DESTINATIONS) % TOTAL_DESTINATIONS) +
          MIDDLE_OFFSET;
        alignVirtualIndexInstant(currentRaw);
      }
      smoothScrollToVirtualIndex(currentRaw + stepDelta, true);
    },
    [alignVirtualIndexInstant, smoothScrollToVirtualIndex]
  );

  const handleTrackScroll = () => {
    const track = carouselTrackRef.current;
    if (!track || track.getAttribute('data-teleporting') === 'true') return;

    if (isProgrammaticScrollRef.current) {
      if (programmaticTimerRef.current !== null) {
        window.clearTimeout(programmaticTimerRef.current);
      }
      programmaticTimerRef.current = window.setTimeout(() => {
        finishProgrammaticScroll();
      }, 150);
      return;
    }

    if (scrollRafRef.current !== null) {
      cancelAnimationFrame(scrollRafRef.current);
    }
    scrollRafRef.current = requestAnimationFrame(() => {
      scrollRafRef.current = null;
      const activeTrack = carouselTrackRef.current;
      if (
        !activeTrack ||
        activeTrack.getAttribute('data-teleporting') === 'true' ||
        isProgrammaticScrollRef.current
      ) {
        return;
      }

      const trackRect = activeTrack.getBoundingClientRect();
      const trackCenter = trackRect.left + trackRect.width / 2;

      let closestVIdx = activeRawRef.current;
      let closestDist = Infinity;

      cardRefs.current.forEach((cardEl, idx) => {
        if (!cardEl) return;
        const rect = cardEl.getBoundingClientRect();
        const cardCenter = rect.left + rect.width / 2;
        const dist = Math.abs(cardCenter - trackCenter);
        if (dist < closestDist) {
          closestDist = dist;
          closestVIdx = idx;
        }
      });

      if (closestVIdx !== activeRawRef.current) {
        activeRawRef.current = closestVIdx;
        setActiveRawIndex(closestVIdx);
      }
    });

    scheduleSettleCheck();
  };

  return (
    <section
      id="explore-dhafra-section"
      aria-labelledby="explore-dhafra-heading"
      className="relative space-y-6"
    >
      <ScrollReveal>
        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A]">
              {copy.exploreOverline}
            </p>
            <h2
              id="explore-dhafra-heading"
              className="font-editorial text-2xl sm:text-3xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1"
            >
              {copy.exploreTitle}
            </h2>
            <p className="text-sm sm:text-base text-[#57534E] dark:text-[#9BA8B5] mt-1 max-w-2xl">
              {copy.exploreDesc}
            </p>
          </div>

          <button
            type="button"
            onClick={() => {
              onPlayClick();
              if (onOpenRouteTab) {
                onOpenRouteTab();
              } else {
                setRouteDrawerOpen(true);
              }
            }}
            className="ramsa-btn-tactile min-h-[46px] px-4 py-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#9C6631]/40 dark:border-[#D4A36A]/50 text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] inline-flex items-center justify-center gap-2 hover:border-[#7A1C24] dark:hover:border-[#E2858D] shrink-0 cursor-pointer"
          >
            <MapPin className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
            <span>{copy.viewSavedRouteBtn}</span>
            <span className="tabular-nums font-bold text-[#7A1C24] dark:text-[#E2858D]">
              ({savedDestinations.length})
            </span>
          </button>
        </div>
      </ScrollReveal>

      {/* INTERACTIVE AL DHAFRA TRAIL MAP PANEL */}
      <ScrollReveal delayMs={40}>
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden shadow-sm">
          {/* Map Header & View Switcher */}
          <div className="px-4 sm:px-6 py-3.5 border-b border-[#E6E2DC] dark:border-[#24313F] flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-[#FAF9F6]/70 dark:bg-[#0B1117]/60">
            <div className="flex items-center gap-2.5 min-w-0">
              <div className="w-8 h-8 rounded-lg bg-[#7A1C24]/10 dark:bg-[#E2858D]/15 text-[#7A1C24] dark:text-[#E2858D] flex items-center justify-center shrink-0">
                <Compass className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                  {lang === 'ar'
                    ? `المحطة ${activeDestIdx + 1} من ${TOTAL_DESTINATIONS}`
                    : `Stop ${activeDestIdx + 1} of ${TOTAL_DESTINATIONS}`}
                </p>
                <p className="text-sm font-bold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                  {lang === 'ar' ? activeDest.arabicTitle : activeDest.title}
                </p>
              </div>
            </div>

            {/* View Switcher Tabs */}
            <div
              role="tablist"
              aria-label={lang === 'ar' ? 'تبديل عرض الخريطة' : 'Map view switcher'}
              className="inline-flex p-1 rounded-xl bg-[#EFECE6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] shrink-0 self-start sm:self-auto"
            >
              <button
                type="button"
                role="tab"
                aria-selected={mapMode === 'trail'}
                onClick={() => {
                  onPlayClick();
                  setMapMode('trail');
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  mapMode === 'trail'
                    ? 'bg-[#FFFFFF] dark:bg-[#131B24] text-[#7A1C24] dark:text-[#E2858D] shadow-sm border border-[#E6E2DC]/80 dark:border-[#24313F]'
                    : 'text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4]'
                }`}
              >
                <MapIcon className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'ar' ? 'خريطة المسار التراثي' : 'Heritage Trail Map'}</span>
              </button>

              <button
                type="button"
                role="tab"
                aria-selected={mapMode === 'google'}
                onClick={() => {
                  onPlayClick();
                  setMapMode('google');
                }}
                className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                  mapMode === 'google'
                    ? 'bg-[#FFFFFF] dark:bg-[#131B24] text-[#1E4632] dark:text-[#7CD4A6] shadow-sm border border-[#E6E2DC]/80 dark:border-[#24313F]'
                    : 'text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4]'
                }`}
              >
                <Globe className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'ar' ? 'خريطة جوجل المباشرة' : 'Live Google Map'}</span>
              </button>
            </div>
          </div>

          {/* Map Viewport */}
          {mapMode === 'trail' ? (
            <div className="relative w-full bg-gradient-to-b from-[#F4EFE4] via-[#F2EBDC] to-[#E9DFC9] dark:from-[#0E1721] dark:via-[#111D29] dark:to-[#16222E]">
              <svg
                viewBox="0 0 800 380"
                className="w-full h-auto block select-none"
                role="img"
                aria-label={
                  lang === 'ar'
                    ? 'خريطة تفاعلية لمسار تراث الظفرة تضم ٧ وجهات عائلية'
                    : 'Interactive Al Dhafra Heritage Trail Map with 7 family-friendly destinations'
                }
              >
                <defs>
                  <linearGradient id="dhafra-land-light" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#F4EFE4" />
                    <stop offset="55%" stopColor="#F2EBDC" />
                    <stop offset="100%" stopColor="#E9DFC9" />
                  </linearGradient>
                  <linearGradient id="dhafra-land-dark" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0E1721" />
                    <stop offset="55%" stopColor="#111D29" />
                    <stop offset="100%" stopColor="#16222E" />
                  </linearGradient>
                  <linearGradient id="dhafra-sea-light" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#89CAD6" />
                    <stop offset="58%" stopColor="#A9DCE4" />
                    <stop offset="100%" stopColor="#CBEAF0" />
                  </linearGradient>
                  <linearGradient id="dhafra-sea-dark" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="0%" stopColor="#0D3446" />
                    <stop offset="58%" stopColor="#13485E" />
                    <stop offset="100%" stopColor="#1B5D75" />
                  </linearGradient>
                </defs>

                {/* Full-Bleed Al Dhafra Landmass Base */}
                <rect
                  x="0"
                  y="0"
                  width="800"
                  height="380"
                  fill="url(#dhafra-land-light)"
                  className="dark:hidden"
                />
                <rect
                  x="0"
                  y="0"
                  width="800"
                  height="380"
                  fill="url(#dhafra-land-dark)"
                  className="hidden dark:block"
                />

                {/* Arabian Gulf Water Area (North & Northwest) */}
                <path
                  d="M0,0 L800,0 L800,66 C735,62 675,78 615,82 C555,86 520,76 475,88 C425,100 375,134 315,152 C245,172 170,185 85,172 C45,165 18,158 0,152 Z"
                  fill="url(#dhafra-sea-light)"
                  className="dark:hidden"
                />
                <path
                  d="M0,0 L800,0 L800,66 C735,62 675,78 615,82 C555,86 520,76 475,88 C425,100 375,134 315,152 C245,172 170,185 85,172 C45,165 18,158 0,152 Z"
                  fill="url(#dhafra-sea-dark)"
                  className="hidden dark:block"
                />

                {/* Soft Coastal Surf Rim & Crisp Shoreline */}
                <path
                  d="M0,152 C18,158 45,165 85,172 C170,185 245,172 315,152 C375,134 425,100 475,88 C520,76 555,86 615,82 C675,78 735,62 800,66"
                  fill="none"
                  className="stroke-[#F5F9FA] dark:stroke-[#236D86]/65"
                  strokeWidth="5"
                  strokeLinecap="round"
                />
                <path
                  d="M0,152 C18,158 45,165 85,172 C170,185 245,172 315,152 C375,134 425,100 475,88 C520,76 555,86 615,82 C675,78 735,62 800,66"
                  fill="none"
                  className="stroke-[#4C8F9E] dark:stroke-[#4EA4BD]"
                  strokeWidth="2"
                  strokeLinecap="round"
                />

                {/* Subtle Calm Gulf Wave Ripples */}
                <path
                  d="M55,44 Q80,38 105,44 M295,62 Q320,56 345,62 T395,62 M585,36 Q610,30 635,36 T685,36 M695,52 Q720,46 745,52"
                  fill="none"
                  className="stroke-[#FFFFFF]/55 dark:stroke-[#79C7DA]/30"
                  strokeWidth="1.6"
                  strokeLinecap="round"
                />

                {/* Dalma Island Landmass (with subtle shallow-water halo) */}
                <path
                  d="M128,54 C135,42 162,40 171,52 C178,63 166,76 149,75 C132,74 123,64 128,54 Z"
                  className="fill-none stroke-[#E6F7FA]/80 dark:stroke-[#3A8AA3]/45"
                  strokeWidth="5"
                />
                <path
                  d="M128,54 C135,42 162,40 171,52 C178,63 166,76 149,75 C132,74 123,64 128,54 Z"
                  className="fill-[#EFE3CB] dark:fill-[#243647] stroke-[#9C6631]/65 dark:stroke-[#D4A36A]/60"
                  strokeWidth="1.6"
                />

                {/* Sir Bani Yas Island Landmass (with subtle shallow-water halo) */}
                <path
                  d="M210,108 C222,90 256,88 268,104 C276,118 264,136 240,136 C218,136 202,122 210,108 Z"
                  className="fill-none stroke-[#E6F7FA]/80 dark:stroke-[#3A8AA3]/45"
                  strokeWidth="5"
                />
                <path
                  d="M210,108 C222,90 256,88 268,104 C276,118 264,136 240,136 C218,136 202,122 210,108 Z"
                  className="fill-[#E5E3CA] dark:fill-[#1F343D] stroke-[#1E4632]/55 dark:stroke-[#7CD4A6]/55"
                  strokeWidth="1.6"
                />

                {/* Sweeping Desert Dune Ridges (Full-Bleed Edge to Edge) */}
                <path
                  d="M0,256 Q165,220 310,275 T600,255 T800,282 L800,380 L0,380 Z"
                  className="fill-[#E5D4B7]/65 dark:fill-[#172431]/70"
                />
                <path
                  d="M0,318 Q185,282 370,330 T660,315 T800,338"
                  fill="none"
                  className="stroke-[#9C6631]/25 dark:stroke-[#D4A36A]/20"
                  strokeWidth="1.75"
                />
                <path
                  d="M0,235 Q130,205 260,242 T520,222 T800,238"
                  fill="none"
                  className="stroke-[#9C6631]/20 dark:stroke-[#D4A36A]/15"
                  strokeWidth="1.4"
                />

                {/* Liwa Crescent Oasis Green Arc */}
                <path
                  d="M325,244 Q420,266 515,238"
                  fill="none"
                  className="stroke-[#1E4632]/25 dark:stroke-[#7CD4A6]/20"
                  strokeWidth="12"
                  strokeLinecap="round"
                />

                {/* Terrain Labels */}
                <text
                  x="380"
                  y="32"
                  textAnchor="middle"
                  style={{ fontSize: 'clamp(8.5px, 1.15vw, 10.5px)' }}
                  className={`map-label-inter fill-[#1D5564] dark:fill-[#8FD2E0] ${
                    lang === 'ar' ? 'tracking-normal' : 'tracking-[0.16em] uppercase'
                  }`}
                >
                  {lang === 'ar' ? 'الخليج العربي' : 'ARABIAN GULF'}
                </text>
                <text
                  x="685"
                  y="355"
                  textAnchor="middle"
                  style={{ fontSize: 'clamp(8px, 1.1vw, 10px)' }}
                  className={`map-label-inter fill-[#9C6631]/85 dark:fill-[#D4A36A]/75 ${
                    lang === 'ar' ? 'tracking-normal' : 'tracking-[0.14em] uppercase'
                  }`}
                >
                  {lang === 'ar' ? 'صحراء الربع الخالي' : 'EMPTY QUARTER DUNES'}
                </text>

                {/* Dotted Heritage Trail: Sequential 1 -> 2 -> 3 -> 4 -> 5 -> 6 -> 7 */}
                {/* 1 (Al Dhafra Fort) -> 2 (Madinat Zayed) -> 3 (Liwa Oasis) -> 4 (Moreeb Dune) */}
                <path
                  d="M655,130 Q602,158 540,178 Q476,208 420,252 Q438,292 465,326"
                  fill="none"
                  className="stroke-[#7A1C24]/50 dark:stroke-[#E2858D]/50"
                  strokeWidth="2.5"
                  strokeDasharray="6 6"
                  strokeLinecap="round"
                />
                {/* 4 (Moreeb Dune) sweeping north past Liwa -> 5 (Al Mugheirah Bay) */}
                <path
                  d="M465,326 C280,315 295,145 475,92"
                  fill="none"
                  className="stroke-[#9C6631]/55 dark:stroke-[#D4A36A]/50"
                  strokeWidth="2.25"
                  strokeDasharray="5 5"
                  strokeLinecap="round"
                />
                {/* 5 (Al Mugheirah Bay) -> 6 (Sir Bani Yas) -> 7 (Dalma Island) */}
                <path
                  d="M475,92 Q358,125 240,112 Q195,92 150,58"
                  fill="none"
                  className="stroke-[#1D6A7B]/65 dark:stroke-[#79C7DA]/55"
                  strokeWidth="2"
                  strokeDasharray="4 6"
                  strokeLinecap="round"
                />

                {/* 7 Clickable Destination Pins */}
                {REGIONAL_DESTINATIONS.map((dest, idx) => {
                  const x = dest.mapX ?? 120 + idx * 90;
                  const y = dest.mapY ?? 180;
                  const isActive = idx === activeDestIdx;
                  const isSaved = savedRouteIds.includes(dest.id);
                  const shortName =
                    lang === 'ar'
                      ? dest.arabicTitle.split(' ').slice(0, 3).join(' ')
                      : dest.title.split('&')[0].trim();
                  const isWaterLabel =
                    dest.mapRegionType === 'coast' || dest.mapRegionType === 'island';
                  const nameWords = shortName.split(' ');
                  const splitAt =
                    lang !== 'ar' && shortName.length > 20 && nameWords.length >= 4
                      ? Math.ceil(nameWords.length / 2)
                      : 0;
                  const labelLine1 = splitAt > 0 ? nameWords.slice(0, splitAt).join(' ') : shortName;
                  const labelLine2 = splitAt > 0 ? nameWords.slice(splitAt).join(' ') : '';

                  // Per-pin label offsets tuned to avoid pin borders, island outlines, coastlines, and dashed route lines
                  const labelPlacement: { dx: number; dy: number; anchor: 'middle' } = (() => {
                    switch (dest.id) {
                      case 'dalma-island':
                        return { dx: 0, dy: labelLine2 ? -36 : -27, anchor: 'middle' };
                      case 'sir-bani-yas':
                        return { dx: -10, dy: 35, anchor: 'middle' };
                      case 'al-mirfa':
                        return { dx: 4, dy: -26, anchor: 'middle' };
                      case 'al-dhafra-fort':
                        return { dx: 8, dy: 26, anchor: 'middle' };
                      case 'madinat-zayed-souq':
                        return { dx: 16, dy: 26, anchor: 'middle' };
                      case 'liwa-date-farms':
                        return { dx: -12, dy: 25, anchor: 'middle' };
                      case 'moreeb-dune':
                      default:
                        return { dx: 0, dy: 25, anchor: 'middle' };
                    }
                  })();

                  return (
                    <g
                      key={dest.id}
                      transform={`translate(${x}, ${y})`}
                      onClick={() => scrollToDestination(idx)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          e.preventDefault();
                          scrollToDestination(idx);
                        }
                      }}
                      role="button"
                      tabIndex={0}
                      aria-label={`${idx + 1}. ${lang === 'ar' ? dest.arabicTitle : dest.title}`}
                      className="cursor-pointer group focus:outline-none"
                    >
                      <circle r="24" fill="transparent" />

                      {isActive && (
                        <>
                          <circle
                            r="23"
                            className="fill-[#7A1C24]/18 dark:fill-[#E2858D]/22 animate-ping"
                            style={{ animationDuration: '2.2s' }}
                          />
                          <circle
                            r="20"
                            className="fill-[#7A1C24]/15 dark:fill-[#E2858D]/20 stroke-[#7A1C24]/45 dark:stroke-[#E2858D]/55"
                            strokeWidth="1.5"
                          />
                        </>
                      )}

                      <circle
                        r={isActive ? 14.5 : 13}
                        className={`transition-all duration-200 ${
                          isActive
                            ? 'fill-[#7A1C24] dark:fill-[#E2858D] stroke-white dark:stroke-[#0B1117]'
                            : isSaved
                              ? 'fill-[#1E4632] dark:fill-[#266346] stroke-white dark:stroke-[#0B1117]'
                              : 'fill-[#FFFFFF] dark:fill-[#131B24] stroke-[#9C6631] dark:stroke-[#D4A36A] group-hover:stroke-[#7A1C24] dark:group-hover:stroke-[#E2858D]'
                        }`}
                        strokeWidth={isActive ? 2.5 : 2}
                      />

                      <text
                        x="0"
                        y="0"
                        dy="0.36em"
                        textAnchor="middle"
                        style={{
                          direction: 'ltr',
                          fontFamily: "'Plus Jakarta Sans', system-ui, -apple-system, sans-serif",
                          fontSize: isActive ? '13px' : '12px',
                          fontWeight: 800,
                        }}
                        className={`pointer-events-none select-none tabular-nums ${
                          isActive
                            ? 'fill-white dark:fill-[#0B1117]'
                            : isSaved
                              ? 'fill-white'
                              : 'fill-[#1C1917] dark:fill-[#EDEAE4]'
                        }`}
                      >
                        {idx + 1}
                      </text>

                      {isSaved && (
                        <circle
                          cx={isActive ? 11.5 : 10}
                          cy={isActive ? -11.5 : -10}
                          r="4.5"
                          className="fill-[#1E4632] dark:fill-[#7CD4A6] stroke-white dark:stroke-[#0B1117]"
                          strokeWidth="1.5"
                        />
                      )}

                      <g
                        transform={`translate(${labelPlacement.dx}, ${labelPlacement.dy})`}
                        className="pointer-events-none"
                      >
                        <text
                          textAnchor={labelPlacement.anchor}
                          style={{
                            fontSize: 'clamp(8.5px, 1.1vw, 10px)',
                            fontWeight: lang === 'ar' ? 500 : 600,
                            letterSpacing: lang === 'ar' ? '0em' : '0.01em',
                          }}
                          className={`map-label-inter ${
                            isActive
                              ? 'fill-[#7A1C24] dark:fill-[#d89b48]'
                              : isWaterLabel
                                ? 'fill-[#152f3b] dark:fill-[#f5efe6]'
                                : 'fill-[#1f1915] dark:fill-[#f5efe6]'
                          }`}
                        >
                          <tspan x="0" dy="0">
                            {labelLine1}
                          </tspan>
                          {labelLine2 && (
                            <tspan x="0" dy="1.15em">
                              {labelLine2}
                            </tspan>
                          )}
                        </text>
                      </g>
                    </g>
                  );
                })}
              </svg>

              {/* Map Quick-Jump Chips & Saved Badge */}
              <div className="px-4 py-3 border-t border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF]/90 dark:bg-[#131B24]/95 flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {REGIONAL_DESTINATIONS.map((dest, idx) => {
                    const isActive = idx === activeDestIdx;
                    const isSaved = savedRouteIds.includes(dest.id);
                    return (
                      <button
                        key={dest.id}
                        type="button"
                        onClick={() => scrollToDestination(idx)}
                        className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1.5 transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#7A1C24] dark:bg-[#A33640] text-white shadow-sm'
                            : isSaved
                              ? 'bg-[#1E4632]/12 dark:bg-[#266346]/30 text-[#1E4632] dark:text-[#7CD4A6] border border-[#1E4632]/30 dark:border-[#7CD4A6]/35'
                              : 'bg-[#FAF9F6] dark:bg-[#0B1117] text-[#57534E] dark:text-[#9BA8B5] border border-[#E6E2DC] dark:border-[#24313F] hover:border-[#9C6631]'
                        }`}
                      >
                        <span className="tabular-nums font-bold">{idx + 1}.</span>
                        <span className="max-w-[130px] sm:max-w-[165px] truncate">
                          {lang === 'ar'
                            ? dest.arabicTitle.split(' ').slice(0, 3).join(' ')
                            : dest.title.split('&')[0].trim()}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {savedRouteIds.includes(activeDest.id) && (
                  <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                    <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'ar' ? 'محفوظ في مسارك' : 'In My Saved'}</span>
                  </span>
                )}
              </div>
            </div>
          ) : (
            <div className="relative">
              <div className="w-full h-[270px] sm:h-[330px] md:h-[360px] bg-[#EFECE6] dark:bg-[#0F161D]">
                <iframe
                  key={activeDest.id}
                  title={lang === 'ar' ? activeDest.arabicTitle : activeDest.title}
                  src={getPlaceEmbedUrl(activeDest.mapsQuery, lang)}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full border-0"
                  allowFullScreen
                />
              </div>
              <div className="px-4 py-2.5 border-t border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] flex flex-wrap items-center justify-between gap-2">
                <div className="flex flex-wrap items-center gap-1.5">
                  {REGIONAL_DESTINATIONS.map((dest, idx) => {
                    const isActive = idx === activeDestIdx;
                    return (
                      <button
                        key={dest.id}
                        type="button"
                        onClick={() => scrollToDestination(idx)}
                        className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-semibold inline-flex items-center gap-1 transition-all cursor-pointer ${
                          isActive
                            ? 'bg-[#1E4632] dark:bg-[#266346] text-white'
                            : 'bg-[#FAF9F6] dark:bg-[#0B1117] text-[#57534E] dark:text-[#9BA8B5] border border-[#E6E2DC] dark:border-[#24313F] hover:border-[#1E4632]'
                        }`}
                      >
                        <span className="tabular-nums font-bold">{idx + 1}.</span>
                        <span className="max-w-[120px] truncate">
                          {lang === 'ar'
                            ? dest.arabicTitle.split(' ').slice(0, 2).join(' ')
                            : dest.title.split('&')[0].trim()}
                        </span>
                      </button>
                    );
                  })}
                </div>
                <a
                  href={getPlaceMapsUrl(activeDest.mapsQuery)}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    onPlayClick();
                    onRouteVisitClick?.(activeDest.id);
                  }}
                  className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] hover:underline inline-flex items-center gap-1"
                >
                  <span>{copy.openInMaps}</span>
                  <ExternalLink className="w-3 h-3 shrink-0" />
                </a>
              </div>
            </div>
          )}
        </div>
      </ScrollReveal>

      {/* TRUE INFINITE-LOOP 7-DESTINATION CENTER-FOCUS CAROUSEL */}
      <div className="relative">
        {/* Continuous Wrap-Around Desktop Navigation Arrows */}
        <button
          type="button"
          onClick={() => handleStep(lang === 'ar' ? 1 : -1)}
          aria-label={lang === 'ar' ? 'الوجهة التالية' : 'Previous destination'}
          className="hidden md:flex absolute left-2 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#FFFFFF]/95 dark:bg-[#131B24]/95 border border-[#E6E2DC] dark:border-[#24313F] shadow-lg items-center justify-center text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#7A1C24] dark:hover:border-[#E2858D] transition-all cursor-pointer"
        >
          <ChevronLeft className="w-5 h-5" />
        </button>

        <button
          type="button"
          onClick={() => handleStep(lang === 'ar' ? -1 : 1)}
          aria-label={lang === 'ar' ? 'الوجهة السابقة' : 'Next destination'}
          className="hidden md:flex absolute right-2 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-[#FFFFFF]/95 dark:bg-[#131B24]/95 border border-[#E6E2DC] dark:border-[#24313F] shadow-lg items-center justify-center text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#7A1C24] dark:hover:border-[#E2858D] transition-all cursor-pointer"
        >
          <ChevronRight className="w-5 h-5" />
        </button>

        {/* Horizontal 3x-Cloned Scroll-Snap Track for Seamless Infinite Loop */}
        <div
          ref={carouselTrackRef}
          onScroll={handleTrackScroll}
          className="flex items-stretch gap-3 sm:gap-5 overflow-x-auto overflow-y-clip touch-pan-x overscroll-x-contain snap-x snap-mandatory py-4 [scrollbar-width:none] [-ms-overflow-style:none] [&::-webkit-scrollbar]:hidden [&[data-teleporting='true']_*]:!transition-none"
          role="region"
          aria-roledescription="carousel"
          aria-label={
            lang === 'ar'
              ? 'معرض دوار لا نهائي لوجهات الظفرة السبع'
              : 'Infinite carousel of seven Al Dhafra heritage destinations'
          }
        >
          {LOOP_SLIDES.map(({ dest, destIdx, virtualIdx }) => {
            const isSaved = savedRouteIds.includes(dest.id);
            const isCentered = virtualIdx === activeRawIndex;
            const title = lang === 'ar' ? dest.arabicTitle : dest.title;
            const secondaryTitle = lang === 'ar' ? dest.title : dest.arabicTitle;

            return (
              <div
                key={`slide-${virtualIdx}-${dest.id}`}
                ref={(el) => {
                  cardRefs.current[virtualIdx] = el;
                }}
                onClick={() => {
                  if (!isCentered) {
                    smoothScrollToVirtualIndex(virtualIdx, true);
                  }
                }}
                className={`w-[78%] sm:w-[68%] md:w-[54%] lg:w-[48%] shrink-0 snap-center ${
                  isCentered ? 'z-10' : 'cursor-pointer'
                }`}
              >
                <div
                  className={`h-full transition-[transform,opacity] duration-300 ease-out will-change-transform ${
                    isCentered
                      ? 'scale-100 opacity-100'
                      : 'scale-[0.9] opacity-70 hover:opacity-90'
                  }`}
                >
                  <article
                    className={`h-full flex flex-col rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border overflow-hidden transition-colors duration-300 ${
                      isCentered
                        ? 'border-[#7A1C24]/55 dark:border-[#E2858D]/65 shadow-xl'
                        : 'border-[#E6E2DC] dark:border-[#24313F] shadow-sm'
                    }`}
                  >
                  {/* 16:9 Real Destination Photograph */}
                  <div className="relative aspect-[16/9] w-full bg-[#EFECE6] dark:bg-[#0F161D] overflow-hidden">
                    {dest.imageUrl ? (
                      <img
                        src={dest.imageUrl}
                        alt={title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <AlSilaSouqArtwork />
                    )}

                    {/* Stop Number Badge */}
                    <div className="absolute top-3 start-3 px-2.5 py-1 rounded-lg bg-[#0B1117]/80 backdrop-blur-sm text-white text-xs font-bold tabular-nums">
                      #{destIdx + 1} · {lang === 'ar' ? dest.driveDurationAr : dest.driveDuration}
                    </div>

                    {isSaved && (
                      <div className="absolute top-3 end-3 px-2.5 py-1 rounded-lg bg-[#1E4632]/90 backdrop-blur-sm text-white text-[11px] font-semibold inline-flex items-center gap-1">
                        <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'ar' ? 'محفوظ' : 'Saved'}</span>
                      </div>
                    )}
                  </div>

                  {/* Card Body */}
                  <div className="flex-1 p-5 flex flex-col justify-between gap-4 relative">
                    <DatePalmAccent className="absolute bottom-16 right-1 w-20 h-20 opacity-20" flip />

                    <div className="relative space-y-2.5">
                      <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#57534E] dark:text-[#9BA8B5]">
                        <span>{lang === 'ar' ? dest.regionTagAr : dest.regionTag}</span>
                        <span aria-hidden="true">·</span>
                        <span className="tabular-nums text-[#9C6631] dark:text-[#D4A36A] font-semibold">
                          {lang === 'ar' ? dest.distanceFromLiwaAr : dest.distanceFromLiwa}
                        </span>
                      </div>

                      <div>
                        <h3 className="font-editorial text-xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
                          {title}
                        </h3>
                        <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] mt-0.5">
                          {secondaryTitle}
                        </p>
                      </div>

                      <p className="text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]/90">
                        {lang === 'ar' ? dest.descriptionAr : dest.description}
                      </p>

                      <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] pt-2 border-t border-[#E6E2DC] dark:border-[#24313F]">
                        <span className="font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
                          {lang === 'ar' ? 'تجربة العائلة: ' : 'Family experience: '}
                        </span>
                        {lang === 'ar' ? dest.familyHighlightAr : dest.familyHighlight}
                      </p>
                    </div>

                    {/* Card Actions */}
                    <div
                      className="relative space-y-2"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <button
                        type="button"
                        onClick={(e) => {
                          const scrollYBefore = window.scrollY;
                          const cardRectTop = e.currentTarget.getBoundingClientRect().top;
                          const btn = e.currentTarget;
                          onToggleRoute(dest.id, !isSaved);
                          requestAnimationFrame(() => {
                            const cardRectTopAfter = btn.getBoundingClientRect().top;
                            const delta = cardRectTopAfter - cardRectTop;
                            if (Math.abs(delta) > 1) {
                              window.scrollTo({ top: scrollYBefore + delta, behavior: 'auto' });
                            }
                          });
                        }}
                        aria-pressed={isSaved}
                        className={`ramsa-btn-tactile min-h-[46px] w-full px-4 py-2.5 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors text-center leading-snug cursor-pointer ${
                          isSaved
                            ? 'bg-[#FAF9F6] dark:bg-[#0B1117] text-[#1E4632] dark:text-[#7CD4A6] border-[#1E4632] dark:border-[#266346]'
                            : 'bg-[#1E4632] dark:bg-[#266346] text-white border-transparent hover:opacity-95'
                        }`}
                      >
                        {isSaved ? (
                          <>
                            <BookmarkCheck className="w-4 h-4 shrink-0" />
                            <span>{copy.savedToRoute}</span>
                          </>
                        ) : (
                          <>
                            <Navigation className="w-4 h-4 shrink-0" />
                            <span>{copy.saveToRoute}</span>
                          </>
                        )}
                      </button>

                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        <a
                          href={getPlaceMapsUrl(dest.mapsQuery)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={() => {
                            onPlayClick();
                            onRouteVisitClick?.(dest.id);
                          }}
                          className="ramsa-btn-tactile min-h-[40px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A] inline-flex items-center justify-center gap-1.5"
                        >
                          <MapPin className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                          <span className="truncate">{copy.openInMaps}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>

                        <button
                          type="button"
                          onClick={() => {
                            onPlayClick();
                            onOpenSouqTab?.();
                          }}
                          className="ramsa-btn-tactile min-h-[40px] px-3 py-2 rounded-xl border border-[#9C6631]/35 dark:border-[#D4A36A]/45 bg-[#FAF9F6] dark:bg-[#0B1117] text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:border-[#7A1C24] dark:hover:border-[#E2858D] inline-flex items-center justify-center gap-1.5 cursor-pointer"
                        >
                          <Store className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">
                            {lang === 'ar' ? 'تصفح الأسر المنتجة' : 'View Local Makers'}
                          </span>
                        </button>
                      </div>
                    </div>
                  </div>
                  </article>
                </div>
              </div>
            );
          })}
        </div>

        {/* Clean Pagination Dots + Active Count Indicator (e.g., 1 / 7) */}
        <div className="flex items-center justify-center gap-3 mt-1">
          <div className="flex items-center justify-center gap-2">
            {REGIONAL_DESTINATIONS.map((dest, idx) => {
              const isActive = idx === activeDestIdx;
              return (
                <button
                  key={dest.id}
                  type="button"
                  onClick={() => scrollToDestination(idx)}
                  aria-label={`${idx + 1}. ${lang === 'ar' ? dest.arabicTitle : dest.title}`}
                  aria-current={isActive ? 'true' : undefined}
                  className={`h-2 rounded-full transition-all duration-300 cursor-pointer ${
                    isActive
                      ? 'w-7 bg-[#7A1C24] dark:bg-[#E2858D]'
                      : 'w-2 bg-[#E6E2DC] dark:bg-[#24313F] hover:bg-[#9C6631]'
                  }`}
                />
              );
            })}
          </div>
          <span className="text-xs font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A] px-2 py-0.5 rounded-md bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F]">
            {activeDestIdx + 1} / {TOTAL_DESTINATIONS}
          </span>
        </div>
      </div>

      {/* Inline Saved Route Summary Panel */}
      {savedDestinations.length > 0 && (
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#1E4632]/35 dark:border-[#266346]/55 p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#1E4632] dark:text-[#7CD4A6]">
                {copy.myRouteLabel} · {savedDestinations.length}{' '}
                {savedDestinations.length === 1 ? copy.stopsSavedSingle : copy.stopsSavedPlural}
              </p>
              <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] mt-0.5">
                {copy.startingPoint}
              </p>
            </div>

            <a
              href={fullRouteUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => {
                onPlayClick();
                onRouteVisitClick?.('full-route');
              }}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 shrink-0"
            >
              <Navigation className="w-4 h-4 shrink-0" />
              <span>{copy.openFullRouteMaps}</span>
              <ExternalLink className="w-3.5 h-3.5 shrink-0" />
            </a>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
            {savedDestinations.map((stop, idx) => (
              <div
                key={stop.id}
                className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-3.5 flex flex-col justify-between gap-2.5"
              >
                <div>
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9C6631] dark:text-[#D4A36A] tabular-nums">
                    {lang === 'ar' ? `محطة ${idx + 1}` : `Stop ${idx + 1}`} ·{' '}
                    {lang === 'ar' ? stop.driveDurationAr : stop.driveDuration}
                  </p>
                  <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] mt-0.5">
                    {lang === 'ar' ? stop.arabicTitle : stop.title}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#E6E2DC] dark:border-[#24313F]">
                  <a
                    href={getPlaceMapsUrl(stop.mapsQuery)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      onPlayClick();
                      onRouteVisitClick?.(stop.id);
                    }}
                    className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] hover:underline inline-flex items-center gap-1"
                  >
                    <span>{copy.openInMaps}</span>
                    <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.currentTarget.blur();
                      const scrollYBefore = window.scrollY;
                      onToggleRoute(stop.id, false);
                      requestAnimationFrame(() => {
                        window.scrollTo({ top: scrollYBefore, behavior: 'auto' });
                      });
                    }}
                    className="text-xs font-medium text-[#7A1C24] dark:text-[#E2858D] hover:underline inline-flex items-center gap-1 cursor-pointer"
                  >
                    <Trash2 className="w-3 h-3" />
                    <span>{copy.removeStop}</span>
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Dedicated Saved Routes Drawer Modal */}
      {routeDrawerOpen && (
        <div
          className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#0B1117]/80 backdrop-blur-sm p-0 sm:p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="saved-route-drawer-title"
        >
          <div className="w-full sm:max-w-lg max-h-[88dvh] flex flex-col rounded-t-3xl sm:rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden shadow-2xl">
            <div className="shrink-0 flex items-center justify-between px-5 py-4 border-b border-[#E6E2DC] dark:border-[#24313F]">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                  GOOGLE MAPS ITINERARY
                </p>
                <h3
                  id="saved-route-drawer-title"
                  className="font-editorial text-xl font-bold text-[#7A1C24] dark:text-[#E2858D]"
                >
                  {copy.savedRouteDrawerTitle}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  setRouteDrawerOpen(false);
                }}
                className="min-h-[44px] min-w-[44px] flex items-center justify-center rounded-xl text-[#57534E] dark:text-[#9BA8B5] hover:bg-[#FAF9F6] dark:hover:bg-[#0B1117]"
                aria-label="Close saved routes"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <div className="overflow-y-auto p-5 space-y-4">
              {savedDestinations.length === 0 ? (
                <p className="text-sm leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                  {copy.savedRouteEmpty}
                </p>
              ) : (
                <>
                  <p className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                    {copy.startingPoint}
                  </p>
                  <div className="space-y-3">
                    {savedDestinations.map((stop, idx) => (
                      <div
                        key={stop.id}
                        className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-2"
                      >
                        <div className="flex items-start justify-between gap-2">
                          <div>
                            <p className="text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] tabular-nums">
                              {lang === 'ar' ? `المحطة ${idx + 1}` : `Stop ${idx + 1}`} ·{' '}
                              {lang === 'ar' ? stop.distanceFromLiwaAr : stop.distanceFromLiwa}
                            </p>
                            <h4 className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                              {lang === 'ar' ? stop.arabicTitle : stop.title}
                            </h4>
                          </div>
                          <button
                            type="button"
                            onClick={() => onToggleRoute(stop.id, false)}
                            className="min-h-[36px] px-2.5 rounded-lg text-xs font-semibold text-[#7A1C24] dark:text-[#E2858D] hover:bg-[#7A1C24]/10"
                          >
                            {copy.removeStop}
                          </button>
                        </div>

                        <a
                          href={getPlaceMapsUrl(stop.mapsQuery)}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={onPlayClick}
                          className="min-h-[42px] w-full px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] inline-flex items-center justify-center gap-2"
                        >
                          <MapPin className="w-3.5 h-3.5 shrink-0" />
                          <span>{copy.openInMaps}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      </div>
                    ))}
                  </div>

                  <a
                    href={fullRouteUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onPlayClick}
                    className="min-h-[48px] w-full px-4 py-3 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center justify-center gap-2"
                  >
                    <Navigation className="w-4 h-4 shrink-0" />
                    <span>{copy.openFullRouteMaps}</span>
                    <ExternalLink className="w-4 h-4 shrink-0" />
                  </a>
                </>
              )}
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
