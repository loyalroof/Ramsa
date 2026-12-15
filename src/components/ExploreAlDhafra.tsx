import React, { useCallback, useMemo, useRef, useState } from 'react';
import {
  BookmarkCheck,
  ChevronDown,
  ChevronUp,
  Clock,
  Compass,
  ExternalLink,
  Globe,
  Landmark,
  Map as MapIcon,
  MapPin,
  Navigation,
  Store,
  Tent,
  Trash2,
  Trees,
  Waves,
  X,
} from 'lucide-react';
import { REGIONAL_DESTINATIONS } from '../data/heritageData';
import { UI_COPY, type Lang } from '../i18n/translations';
import type { DestinationCategory } from '../types';
import { AlSilaSouqArtwork } from './SaduTrimDivider';
import { ScrollReveal } from './ScrollReveal';

interface ExploreAlDhafraProps {
  lang: Lang;
  savedRouteIds: string[];
  onToggleRoute: (destinationId: string, nextSaved: boolean) => void;
  onPlayClick: () => void;
  onOpenRouteTab?: () => void;
  onOpenSouqTab?: () => void;
}

type MapViewMode = 'trail' | 'google';
type CategoryFilter = 'all' | DestinationCategory;

const CATEGORY_OPTIONS: {
  id: CategoryFilter;
  labelEn: string;
  labelAr: string;
  icon: React.ComponentType<{ className?: string }>;
}[] = [
  { id: 'all', labelEn: 'All', labelAr: 'الكل', icon: Compass },
  { id: 'forts-heritage', labelEn: 'Forts & Heritage', labelAr: 'الحصون والتراث', icon: Landmark },
  { id: 'oases-farms', labelEn: 'Oases & Farms', labelAr: 'الواحات والمزارع', icon: Trees },
  { id: 'coastal-islands', labelEn: 'Coastal & Islands', labelAr: 'السواحل والجزر', icon: Waves },
  { id: 'desert-camping', labelEn: 'Desert Camping', labelAr: 'التخييم الصحراوي', icon: Tent },
];

function getCategoryIcon(category: DestinationCategory) {
  switch (category) {
    case 'forts-heritage':
      return Landmark;
    case 'oases-farms':
      return Trees;
    case 'coastal-islands':
      return Waves;
    case 'desert-camping':
      return Tent;
  }
}

function getPlaceMapsUrl(query: string, lat?: number, lng?: number): string {
  if (typeof lat === 'number' && typeof lng === 'number') {
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}&center=${lat},${lng}`;
  }
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
}

function getPlaceEmbedUrl(query: string, lang: Lang, lat?: number, lng?: number): string {
  const llParam = typeof lat === 'number' && typeof lng === 'number' ? `&ll=${lat},${lng}` : '';
  return `https://www.google.com/maps?q=${encodeURIComponent(query)}${llParam}&hl=${lang === 'ar' ? 'ar' : 'en'}&z=11&output=embed`;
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

function formatCoords(lat?: number, lng?: number): string | null {
  if (typeof lat !== 'number' || typeof lng !== 'number') return null;
  return `${lat.toFixed(2)}° N, ${lng.toFixed(2)}° E`;
}

export const ExploreAlDhafra: React.FC<ExploreAlDhafraProps> = ({
  lang,
  savedRouteIds,
  onToggleRoute,
  onPlayClick,
  onOpenRouteTab,
  onOpenSouqTab,
}) => {
  const copy = UI_COPY[lang];
  const [routeDrawerOpen, setRouteDrawerOpen] = useState(false);
  const [mapMode, setMapMode] = useState<MapViewMode>('trail');
  const [selectedCategory, setSelectedCategory] = useState<CategoryFilter>('all');
  const [activeDestId, setActiveDestId] = useState<string>(
    REGIONAL_DESTINATIONS[0]?.id ?? 'al-dhafra-fort'
  );
  const [expandedDestId, setExpandedDestId] = useState<string | null>(null);

  const cardRefs = useRef<Record<string, HTMLElement | null>>({});

  const filteredDestinations = useMemo(() => {
    if (selectedCategory === 'all') return REGIONAL_DESTINATIONS;
    return REGIONAL_DESTINATIONS.filter((d) => d.category === selectedCategory);
  }, [selectedCategory]);

  const activeDestIdx = useMemo(() => {
    const idx = REGIONAL_DESTINATIONS.findIndex((d) => d.id === activeDestId);
    return idx >= 0 ? idx : 0;
  }, [activeDestId]);

  const activeDest = REGIONAL_DESTINATIONS[activeDestIdx] ?? REGIONAL_DESTINATIONS[0];
  const savedDestinations = REGIONAL_DESTINATIONS.filter((d) => savedRouteIds.includes(d.id));
  const fullRouteUrl = getMultiStopRouteUrl(savedDestinations.map((d) => d.mapsQuery));
  const isActiveSaved = savedRouteIds.includes(activeDest.id);
  const activeCoordsLabel = formatCoords(activeDest.lat, activeDest.lng);

  const handleCategoryChange = useCallback(
    (nextCat: CategoryFilter) => {
      onPlayClick();
      setSelectedCategory(nextCat);
      const matching =
        nextCat === 'all'
          ? REGIONAL_DESTINATIONS
          : REGIONAL_DESTINATIONS.filter((d) => d.category === nextCat);
      if (matching.length > 0 && !matching.some((d) => d.id === activeDestId)) {
        setActiveDestId(matching[0].id);
        setExpandedDestId(null);
      }
    },
    [activeDestId, onPlayClick]
  );

  const selectDestination = useCallback(
    (destId: string, scrollCardIntoList = false) => {
      onPlayClick();
      const target = REGIONAL_DESTINATIONS.find((d) => d.id === destId);
      if (target && selectedCategory !== 'all' && target.category !== selectedCategory) {
        setSelectedCategory('all');
      }
      setActiveDestId(destId);

      if (scrollCardIntoList) {
        window.requestAnimationFrame(() => {
          const cardEl = cardRefs.current[destId];
          if (cardEl) {
            cardEl.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
          }
        });
      }
    },
    [onPlayClick, selectedCategory]
  );

  return (
    <section
      id="explore-al-dhafra"
      aria-labelledby="explore-dhafra-heading"
      className="relative space-y-5 scroll-mt-24"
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
            className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#9C6631]/40 dark:border-[#D4A36A]/50 text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] inline-flex items-center justify-center gap-2 hover:border-[#7A1C24] dark:hover:border-[#E2858D] shrink-0 cursor-pointer whitespace-nowrap"
          >
            <MapPin className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
            <span>{copy.viewSavedRouteBtn}</span>
            <span className="tabular-nums font-bold text-[#7A1C24] dark:text-[#E2858D]">
              ({savedDestinations.length})
            </span>
          </button>
        </div>
      </ScrollReveal>

      {/* CATEGORY FILTER BAR */}
      <div
        role="group"
        aria-label={lang === 'ar' ? 'تصفية وجهات الظفرة حسب الفئة' : 'Filter Al Dhafra destinations by category'}
        className="flex flex-wrap items-center gap-2"
      >
        {CATEGORY_OPTIONS.map((cat) => {
          const Icon = cat.icon;
          const isSelected = selectedCategory === cat.id;
          const count =
            cat.id === 'all'
              ? REGIONAL_DESTINATIONS.length
              : REGIONAL_DESTINATIONS.filter((d) => d.category === cat.id).length;

          return (
            <button
              key={cat.id}
              type="button"
              aria-pressed={isSelected}
              onClick={() => handleCategoryChange(cat.id)}
              className={`ramsa-btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl border text-xs sm:text-sm font-semibold leading-relaxed inline-flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap ${
                isSelected
                  ? 'bg-[#7A1C24] dark:bg-[#e56b55] text-white dark:text-[#fffaf5] border-transparent shadow-sm'
                  : 'bg-[#FFFFFF] dark:bg-[#131B24] text-[#57534E] dark:text-[#9BA8B5] border-[#E6E2DC] dark:border-[#24313F] hover:border-[#9C6631] dark:hover:border-[#D4A36A] hover:text-[#1C1917] dark:hover:text-[#EDEAE4]'
              }`}
            >
              <Icon className="w-3.5 h-3.5 shrink-0" />
              <span className="leading-relaxed">{lang === 'ar' ? cat.labelAr : cat.labelEn}</span>
              <span
                className={`tabular-nums text-[11px] font-bold ${
                  isSelected ? 'text-white/85' : 'text-[#9C6631] dark:text-[#D4A36A]'
                }`}
              >
                ({count})
              </span>
            </button>
          );
        })}
      </div>

      {/* TWO-COLUMN SPLIT LAYOUT: Compact Left Destinations Panel (5 cols) + Wider Sticky Right Map Panel (7 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 lg:gap-6 items-start">
        {/* LEFT COLUMN: Compact Rounded-Rectangle Destination Cards */}
        <div className="lg:col-span-5 min-w-0 space-y-2.5 order-2 lg:order-1">
          <div className="flex items-center justify-between gap-2 px-0.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
              {lang === 'ar'
                ? `${filteredDestinations.length} وجهات في الظفرة`
                : `${filteredDestinations.length} Al Dhafra Stops`}
            </p>
            <span className="text-xs font-bold tabular-nums text-[#7A1C24] dark:text-[#E2858D] whitespace-nowrap">
              #{activeDestIdx + 1} / {REGIONAL_DESTINATIONS.length}
            </span>
          </div>

          <div
            role="list"
            aria-label={
              lang === 'ar'
                ? 'قائمة وجهات منطقة الظفرة التراثية'
                : 'Al Dhafra heritage destinations list'
            }
            className="space-y-2.5 lg:max-h-[680px] lg:overflow-y-auto lg:pr-1.5 rtl:lg:pr-0 rtl:lg:pl-1.5 lg:pb-1 [scrollbar-width:thin] [scrollbar-color:#9C6631_transparent]"
          >
            {filteredDestinations.map((dest) => {
              const globalIdx = REGIONAL_DESTINATIONS.findIndex((d) => d.id === dest.id);
              const isSelected = dest.id === activeDest.id;
              const isExpanded = expandedDestId === dest.id;
              const isSaved = savedRouteIds.includes(dest.id);
              const primaryTitle = lang === 'ar' ? dest.arabicTitle : dest.title;
              const secondaryTitle = lang === 'ar' ? dest.title : dest.arabicTitle;
              const coordsLabel = formatCoords(dest.lat, dest.lng);
              const CategoryIcon = getCategoryIcon(dest.category);

              return (
                <article
                  key={dest.id}
                  ref={(el) => {
                    cardRefs.current[dest.id] = el;
                  }}
                  role="listitem"
                  tabIndex={0}
                  aria-current={isSelected ? 'true' : undefined}
                  onClick={() => selectDestination(dest.id, false)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      selectDestination(dest.id, false);
                    }
                  }}
                  className={`rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border transition-all duration-200 cursor-pointer overflow-hidden focus-visible:outline-2 focus-visible:outline-[#7A1C24] dark:focus-visible:outline-[#e56b55] ${
                    isSelected
                      ? 'border-[#7A1C24] dark:border-[#E2858D] shadow-md ring-1 ring-[#7A1C24]/20 dark:ring-[#E2858D]/25'
                      : 'border-[#E6E2DC] dark:border-[#24313F] shadow-2xs hover:border-[#9C6631] dark:hover:border-[#D4A36A]'
                  }`}
                >
                  {/* Compact Summary Row */}
                  <div className="p-3.5 sm:p-4 flex items-center justify-between gap-3 min-w-0">
                    <div className="flex items-start gap-3 min-w-0 flex-1">
                      <div
                        className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 transition-colors ${
                          isSelected
                            ? 'bg-[#7A1C24] dark:bg-[#e56b55] text-white'
                            : 'bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-[#9C6631] dark:text-[#D4A36A]'
                        }`}
                      >
                        <CategoryIcon className="w-4 h-4 shrink-0" />
                      </div>

                      <div className="min-w-0 flex-1 space-y-1">
                        <div className="flex items-baseline gap-1.5 min-w-0">
                          <span className="text-[11px] font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A] shrink-0">
                            #{globalIdx + 1}
                          </span>
                          <h3 className="font-editorial text-sm sm:text-[15px] font-bold text-[#7A1C24] dark:text-[#E2858D] leading-relaxed break-words">
                            {primaryTitle}
                          </h3>
                        </div>

                        <p
                          lang={lang === 'ar' ? 'en' : 'ar'}
                          dir={lang === 'ar' ? 'ltr' : 'rtl'}
                          className={`text-xs text-[#57534E] dark:text-[#9BA8B5] leading-relaxed break-words ${
                            lang === 'ar' ? 'text-right' : 'text-left font-arabic'
                          }`}
                        >
                          {secondaryTitle}
                        </p>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 pt-0.5 text-xs font-medium text-[#57534E] dark:text-[#9BA8B5]">
                          <span className="inline-flex items-center gap-1 tabular-nums text-[#1E4632] dark:text-[#7CD4A6] font-semibold leading-relaxed">
                            <Clock className="w-3.5 h-3.5 shrink-0" />
                            <span>{lang === 'ar' ? dest.driveDurationAr : dest.driveDuration}</span>
                          </span>
                          {isSaved && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-0.5 text-[#1E4632] dark:text-[#7CD4A6] font-semibold leading-relaxed">
                                <BookmarkCheck className="w-3 h-3 shrink-0" />
                                <span>{lang === 'ar' ? 'محفوظ' : 'Saved'}</span>
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      aria-expanded={isExpanded}
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayClick();
                        setActiveDestId(dest.id);
                        setExpandedDestId((curr) => (curr === dest.id ? null : dest.id));
                      }}
                      className={`ramsa-btn-tactile min-h-[36px] px-3 py-1.5 rounded-xl border text-xs font-semibold leading-relaxed inline-flex items-center gap-1 shrink-0 cursor-pointer whitespace-nowrap ${
                        isExpanded
                          ? 'bg-[#7A1C24] dark:bg-[#e56b55] text-white border-transparent'
                          : 'bg-[#FAF9F6] dark:bg-[#0B1117] text-[#1C1917] dark:text-[#EDEAE4] border-[#E6E2DC] dark:border-[#24313F] hover:border-[#7A1C24] dark:hover:border-[#E2858D]'
                      }`}
                    >
                      <span>
                        {isExpanded
                          ? lang === 'ar'
                            ? 'إخفاء'
                            : 'Show Less'
                          : lang === 'ar'
                            ? 'اعرف المزيد'
                            : 'Learn More'}
                      </span>
                      {isExpanded ? (
                        <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                      ) : (
                        <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                      )}
                    </button>
                  </div>

                  {/* Smoothly Expanded Details & Actions */}
                  <div
                    className={`grid transition-[grid-template-rows,opacity] duration-300 ease-out ${
                      isExpanded ? 'grid-rows-[1fr] opacity-100' : 'grid-rows-[0fr] opacity-0'
                    }`}
                  >
                    <div className="overflow-hidden">
                      <div
                        className="px-3.5 pb-4 pt-1 border-t border-[#E6E2DC] dark:border-[#24313F] space-y-3"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {/* 16:9 Destination Photograph */}
                        <div className="relative aspect-[16/9] w-full rounded-xl bg-[#EFECE6] dark:bg-[#0F161D] overflow-hidden mt-2">
                          {dest.imageUrl ? (
                            <img
                              src={dest.imageUrl}
                              alt={primaryTitle}
                              referrerPolicy="no-referrer"
                              loading="lazy"
                              className="w-full h-full object-cover"
                            />
                          ) : (
                            <AlSilaSouqArtwork />
                          )}
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] font-medium text-[#57534E] dark:text-[#9BA8B5]">
                          <span>{lang === 'ar' ? dest.regionTagAr : dest.regionTag}</span>
                          <span aria-hidden="true">·</span>
                          <span className="tabular-nums text-[#9C6631] dark:text-[#D4A36A] font-semibold">
                            {lang === 'ar' ? dest.distanceFromLiwaAr : dest.distanceFromLiwa}
                          </span>
                          {coordsLabel && (
                            <>
                              <span aria-hidden="true">·</span>
                              <span dir="ltr" className="tabular-nums">
                                {coordsLabel}
                              </span>
                            </>
                          )}
                        </div>

                        <p className="text-xs sm:text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]/90">
                          {lang === 'ar' ? dest.descriptionAr : dest.description}
                        </p>

                        <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] pt-2 border-t border-[#E6E2DC] dark:border-[#24313F]">
                          <span className="font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
                            {lang === 'ar' ? 'تجربة العائلة: ' : 'Family experience: '}
                          </span>
                          {lang === 'ar' ? dest.familyHighlightAr : dest.familyHighlight}
                        </p>

                        {/* Action Buttons */}
                        <div className="space-y-2 pt-1">
                          <button
                            type="button"
                            onClick={(e) => {
                              const scrollYBefore = window.scrollY;
                              const btn = e.currentTarget;
                              const rectTopBefore = btn.getBoundingClientRect().top;
                              setActiveDestId(dest.id);
                              onToggleRoute(dest.id, !isSaved);
                              requestAnimationFrame(() => {
                                const rectTopAfter = btn.getBoundingClientRect().top;
                                const delta = rectTopAfter - rectTopBefore;
                                if (Math.abs(delta) > 1) {
                                  window.scrollTo({ top: scrollYBefore + delta, behavior: 'auto' });
                                }
                              });
                            }}
                            aria-pressed={isSaved}
                            className={`ramsa-btn-tactile min-h-[42px] w-full px-3.5 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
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
                              href={getPlaceMapsUrl(dest.mapsQuery, dest.lat, dest.lng)}
                              target="_blank"
                              rel="noopener noreferrer"
                              onClick={() => {
                                onPlayClick();
                                setActiveDestId(dest.id);
                              }}
                              className="ramsa-btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-xs font-semibold leading-relaxed text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                            >
                              <MapPin className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                              <span>{copy.openInMaps}</span>
                              <ExternalLink className="w-3 h-3 shrink-0" />
                            </a>

                            <button
                              type="button"
                              onClick={() => {
                                onPlayClick();
                                onOpenSouqTab?.();
                              }}
                              className="ramsa-btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl border border-[#9C6631]/35 dark:border-[#D4A36A]/45 bg-[#FAF9F6] dark:bg-[#0B1117] text-xs font-semibold leading-relaxed text-[#9C6631] dark:text-[#D4A36A] hover:border-[#7A1C24] dark:hover:border-[#E2858D] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                            >
                              <Store className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {lang === 'ar' ? 'تصفح الأسر المنتجة' : 'View Local Makers'}
                              </span>
                            </button>
                          </div>
                        </div>
                      </div>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        </div>

        {/* RIGHT COLUMN: Wider Sticky Interactive Map Panel (7 cols) */}
        <div className="lg:col-span-7 min-w-0 lg:sticky lg:top-24 order-1 lg:order-2">
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden shadow-sm">
            {/* Map Header & View Switcher */}
            <div className="px-4 sm:px-5 py-3.5 border-b border-[#E6E2DC] dark:border-[#24313F] flex flex-wrap items-center justify-between gap-3 min-w-0 bg-[#FAF9F6]/75 dark:bg-[#0B1117]/65">
              <div className="flex items-center gap-2.5 min-w-0 flex-1 basis-[240px]">
                <div className="w-8 h-8 rounded-lg bg-[#7A1C24]/10 dark:bg-[#E2858D]/15 text-[#7A1C24] dark:text-[#E2858D] flex items-center justify-center shrink-0">
                  <Compass className="w-4 h-4" />
                </div>
                <div className="min-w-0 flex-1 space-y-0.5">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9C6631] dark:text-[#D4A36A] tabular-nums flex flex-wrap items-center gap-x-1.5 gap-y-0.5 leading-relaxed">
                    <span className="whitespace-nowrap">
                      {lang === 'ar'
                        ? `المحطة ${activeDestIdx + 1} من ${REGIONAL_DESTINATIONS.length}`
                        : `Stop ${activeDestIdx + 1} of ${REGIONAL_DESTINATIONS.length}`}
                    </span>
                    {activeCoordsLabel && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span dir="ltr" className="whitespace-nowrap">
                          {activeCoordsLabel}
                        </span>
                      </>
                    )}
                  </p>
                  <p className="text-sm font-bold text-[#1C1917] dark:text-[#EDEAE4] leading-relaxed break-words">
                    {lang === 'ar' ? activeDest.arabicTitle : activeDest.title}
                  </p>
                </div>
              </div>

              {/* View Switcher Tabs */}
              <div
                role="tablist"
                aria-label={lang === 'ar' ? 'تبديل عرض الخريطة' : 'Map view switcher'}
                className="inline-flex w-full sm:w-auto p-1 rounded-xl bg-[#EFECE6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] shrink-0"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={mapMode === 'trail'}
                  onClick={() => {
                    onPlayClick();
                    setMapMode('trail');
                  }}
                  className={`flex-1 sm:flex-initial min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold leading-relaxed inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    mapMode === 'trail'
                      ? 'bg-[#FFFFFF] dark:bg-[#131B24] text-[#7A1C24] dark:text-[#E2858D] shadow-sm border border-[#E6E2DC]/80 dark:border-[#24313F]'
                      : 'text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4]'
                  }`}
                >
                  <MapIcon className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">
                    {lang === 'ar' ? 'خريطة المسار التراثي' : 'Heritage Trail Map'}
                  </span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={mapMode === 'google'}
                  onClick={() => {
                    onPlayClick();
                    setMapMode('google');
                  }}
                  className={`flex-1 sm:flex-initial min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold leading-relaxed inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    mapMode === 'google'
                      ? 'bg-[#FFFFFF] dark:bg-[#131B24] text-[#1E4632] dark:text-[#7CD4A6] shadow-sm border border-[#E6E2DC]/80 dark:border-[#24313F]'
                      : 'text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4]'
                  }`}
                >
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span className="whitespace-nowrap">
                    {lang === 'ar' ? 'خريطة جوجل المباشرة' : 'Live Google Map'}
                  </span>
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
                      ? `خريطة تفاعلية لمسار تراث الظفرة تضم ${REGIONAL_DESTINATIONS.length} وجهات عائلية`
                      : `Interactive Al Dhafra Heritage Trail Map with ${REGIONAL_DESTINATIONS.length} family-friendly destinations`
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

                  {/* Dalma Island Landmass */}
                  <path
                    d="M124,54 C131,42 158,40 167,52 C174,63 162,76 145,75 C128,74 119,64 124,54 Z"
                    className="fill-none stroke-[#E6F7FA]/80 dark:stroke-[#3A8AA3]/45"
                    strokeWidth="5"
                  />
                  <path
                    d="M124,54 C131,42 158,40 167,52 C174,63 162,76 145,75 C128,74 119,64 124,54 Z"
                    className="fill-[#EFE3CB] dark:fill-[#243647] stroke-[#9C6631]/65 dark:stroke-[#D4A36A]/60"
                    strokeWidth="1.6"
                  />

                  {/* Sir Bani Yas Island Landmass */}
                  <path
                    d="M208,110 C220,92 254,90 266,106 C274,120 262,138 238,138 C216,138 200,124 208,110 Z"
                    className="fill-none stroke-[#E6F7FA]/80 dark:stroke-[#3A8AA3]/45"
                    strokeWidth="5"
                  />
                  <path
                    d="M208,110 C220,92 254,90 266,106 C274,120 262,138 238,138 C216,138 200,124 208,110 Z"
                    className="fill-[#E5E3CA] dark:fill-[#1F343D] stroke-[#1E4632]/55 dark:stroke-[#7CD4A6]/55"
                    strokeWidth="1.6"
                  />

                  {/* Marawah Island Biosphere Landmass */}
                  <path
                    d="M336,102 C345,90 378,89 388,101 C394,111 380,121 360,120 C342,119 330,111 336,102 Z"
                    className="fill-none stroke-[#E6F7FA]/80 dark:stroke-[#3A8AA3]/45"
                    strokeWidth="5"
                  />
                  <path
                    d="M336,102 C345,90 378,89 388,101 C394,111 380,121 360,120 C342,119 330,111 336,102 Z"
                    className="fill-[#E5E3CA] dark:fill-[#1F343D] stroke-[#1E4632]/55 dark:stroke-[#7CD4A6]/55"
                    strokeWidth="1.5"
                  />

                  {/* Sweeping Desert Dune Ridges */}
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

                  {/* Baynunah / Ghayathi Oasis & Liwa Crescent Oasis Green Arcs */}
                  <path
                    d="M204,224 Q245,212 288,228"
                    fill="none"
                    className="stroke-[#1E4632]/20 dark:stroke-[#7CD4A6]/18"
                    strokeWidth="10"
                    strokeLinecap="round"
                  />
                  <path
                    d="M335,244 Q425,264 515,238"
                    fill="none"
                    className="stroke-[#1E4632]/25 dark:stroke-[#7CD4A6]/20"
                    strokeWidth="12"
                    strokeLinecap="round"
                  />

                  {/* Terrain Labels */}
                  <text
                    x="415"
                    y="28"
                    textAnchor="middle"
                    style={{ fontSize: 'clamp(8.5px, 1.15vw, 10.5px)' }}
                    className={`map-label-inter fill-[#1D5564] dark:fill-[#8FD2E0] ${
                      lang === 'ar' ? 'tracking-normal' : 'tracking-[0.16em] uppercase'
                    }`}
                  >
                    {lang === 'ar' ? 'الخليج العربي' : 'ARABIAN GULF'}
                  </text>
                  <text
                    x="140"
                    y="358"
                    textAnchor="middle"
                    style={{ fontSize: 'clamp(8px, 1.1vw, 10px)' }}
                    className={`map-label-inter fill-[#9C6631]/85 dark:fill-[#D4A36A]/75 ${
                      lang === 'ar' ? 'tracking-normal' : 'tracking-[0.14em] uppercase'
                    }`}
                  >
                    {lang === 'ar' ? 'صحراء الربع الخالي' : 'EMPTY QUARTER DUNES'}
                  </text>

                  {/* Dotted Heritage & Desert Camping Trails */}
                  <path
                    d="M675,128 Q622,155 565,174 Q495,205 425,248 Q372,276 328,298 Q396,330 465,332 Q552,326 635,298"
                    fill="none"
                    className="stroke-[#7A1C24]/45 dark:stroke-[#E2858D]/45"
                    strokeWidth="2.3"
                    strokeDasharray="6 6"
                    strokeLinecap="round"
                  />
                  <path
                    d="M565,174 Q585,200 595,228 Q615,262 635,298"
                    fill="none"
                    className="stroke-[#9C6631]/45 dark:stroke-[#D4A36A]/45"
                    strokeWidth="1.9"
                    strokeDasharray="5 5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M425,248 Q335,238 245,224 Q160,202 76,168"
                    fill="none"
                    className="stroke-[#9C6631]/50 dark:stroke-[#D4A36A]/45"
                    strokeWidth="2.1"
                    strokeDasharray="5 5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M245,224 Q355,152 485,88"
                    fill="none"
                    className="stroke-[#9C6631]/40 dark:stroke-[#D4A36A]/40"
                    strokeWidth="1.8"
                    strokeDasharray="5 5"
                    strokeLinecap="round"
                  />
                  <path
                    d="M485,88 Q425,102 362,102 Q300,115 238,114 Q190,90 146,58"
                    fill="none"
                    className="stroke-[#1D6A7B]/65 dark:stroke-[#79C7DA]/55"
                    strokeWidth="2"
                    strokeDasharray="4 6"
                    strokeLinecap="round"
                  />

                  {/* Clickable Destination Pins */}
                  {REGIONAL_DESTINATIONS.map((dest, idx) => {
                    const x = dest.mapX ?? 120 + idx * 50;
                    const y = dest.mapY ?? 180;
                    const isActive = dest.id === activeDest.id;
                    const isSaved = savedRouteIds.includes(dest.id);
                    const matchesFilter =
                      selectedCategory === 'all' || dest.category === selectedCategory;
                    const shortName =
                      lang === 'ar'
                        ? dest.arabicTitle.split(' ').slice(0, 3).join(' ')
                        : dest.title.split('&')[0].replace('Family Dunes', 'Dunes').trim();
                    const isWaterLabel =
                      dest.mapRegionType === 'coast' || dest.mapRegionType === 'island';
                    const nameWords = shortName.split(' ');
                    const splitAt =
                      lang !== 'ar' && shortName.length > 17 && nameWords.length >= 3
                        ? Math.ceil(nameWords.length / 2)
                        : 0;
                    const labelLine1 =
                      splitAt > 0 ? nameWords.slice(0, splitAt).join(' ') : shortName;
                    const labelLine2 =
                      splitAt > 0 ? nameWords.slice(splitAt).join(' ') : '';

                    const labelPlacement: { dx: number; dy: number; anchor: 'middle' | 'start' | 'end' } = (() => {
                      switch (dest.id) {
                        case 'dalma-island':
                          return { dx: 0, dy: labelLine2 ? -35 : -25, anchor: 'middle' };
                        case 'sir-bani-yas':
                          return { dx: -4, dy: 34, anchor: 'middle' };
                        case 'marawah-island':
                          return { dx: 0, dy: labelLine2 ? -35 : -25, anchor: 'middle' };
                        case 'al-mirfa':
                          return { dx: 10, dy: -24, anchor: 'middle' };
                        case 'al-sila-coast':
                          return { dx: 6, dy: 26, anchor: 'start' };
                        case 'baynunah-ghayathi':
                          return { dx: -4, dy: -24, anchor: 'middle' };
                        case 'al-dhafra-fort':
                          return { dx: -6, dy: 25, anchor: 'middle' };
                        case 'madinat-zayed-souq':
                          return { dx: 0, dy: labelLine2 ? -34 : -24, anchor: 'middle' };
                        case 'al-dhafra-stargazing-camp':
                          return { dx: 10, dy: 24, anchor: 'start' };
                        case 'liwa-date-farms':
                          return { dx: -10, dy: -25, anchor: 'middle' };
                        case 'liwa-crescent-camp':
                          return { dx: -14, dy: 25, anchor: 'middle' };
                        case 'qasr-al-sarab':
                          return { dx: 6, dy: 25, anchor: 'middle' };
                        case 'moreeb-dune':
                        default:
                          return { dx: 0, dy: 25, anchor: 'middle' };
                      }
                    })();

                    return (
                      <g
                        key={dest.id}
                        transform={`translate(${x}, ${y})`}
                        onClick={() => selectDestination(dest.id, true)}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            selectDestination(dest.id, true);
                          }
                        }}
                        role="button"
                        tabIndex={0}
                        aria-label={`${idx + 1}. ${lang === 'ar' ? dest.arabicTitle : dest.title}`}
                        className={`cursor-pointer group focus:outline-none transition-opacity duration-200 ${
                          matchesFilter ? 'opacity-100' : 'opacity-30 hover:opacity-75'
                        }`}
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
                          r={isActive ? 14 : 11.5}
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
                            fontSize: isActive ? '12px' : '10.5px',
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
                            cx={isActive ? 11 : 9}
                            cy={isActive ? -11 : -9}
                            r="4"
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
                              fontSize: 'clamp(7.5px, 0.98vw, 9px)',
                              fontWeight: lang === 'ar' ? 500 : isActive ? 700 : 600,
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
                              <tspan x="0" dy="1.12em">
                                {labelLine2}
                              </tspan>
                            )}
                          </text>
                        </g>
                      </g>
                    );
                  })}
                </svg>
              </div>
            ) : (
              <div className="w-full h-[320px] sm:h-[360px] md:h-[390px] bg-[#EFECE6] dark:bg-[#0F161D]">
                <iframe
                  key={activeDest.id}
                  title={lang === 'ar' ? activeDest.arabicTitle : activeDest.title}
                  src={getPlaceEmbedUrl(activeDest.mapsQuery, lang, activeDest.lat, activeDest.lng)}
                  loading="lazy"
                  referrerPolicy="no-referrer-when-downgrade"
                  className="w-full h-full border-0"
                  allowFullScreen
                />
              </div>
            )}

            {/* Quick-Jump Destination Chips + Active Stop Summary */}
            <div className="px-4 py-3 border-t border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF]/95 dark:bg-[#131B24]/95 space-y-3">
              <div className="flex flex-wrap items-center gap-1.5">
                {filteredDestinations.map((dest) => {
                  const globalIdx = REGIONAL_DESTINATIONS.findIndex((d) => d.id === dest.id);
                  const isActive = dest.id === activeDest.id;
                  const isSaved = savedRouteIds.includes(dest.id);
                  return (
                    <button
                      key={dest.id}
                      type="button"
                      onClick={() => selectDestination(dest.id, true)}
                      className={`min-h-[30px] px-2.5 py-1 rounded-lg text-[11px] font-semibold leading-relaxed inline-flex items-center gap-1 transition-all cursor-pointer ${
                        isActive
                          ? mapMode === 'google'
                            ? 'bg-[#1E4632] dark:bg-[#266346] text-white shadow-sm'
                            : 'bg-[#7A1C24] dark:bg-[#A33640] text-white shadow-sm'
                          : isSaved
                            ? 'bg-[#1E4632]/12 dark:bg-[#266346]/30 text-[#1E4632] dark:text-[#7CD4A6] border border-[#1E4632]/30 dark:border-[#7CD4A6]/35'
                            : 'bg-[#FAF9F6] dark:bg-[#0B1117] text-[#57534E] dark:text-[#9BA8B5] border border-[#E6E2DC] dark:border-[#24313F] hover:border-[#9C6631]'
                      }`}
                    >
                      <span className="tabular-nums font-bold">{globalIdx + 1}.</span>
                      <span className="whitespace-nowrap leading-relaxed">
                        {lang === 'ar'
                          ? dest.arabicTitle.split(' ').slice(0, 2).join(' ')
                          : dest.title.split('&')[0].trim()}
                      </span>
                    </button>
                  );
                })}
              </div>

              {/* Active Stop Quick Summary & Actions Inside Sticky Map Panel */}
              <div className="pt-2.5 border-t border-[#E6E2DC] dark:border-[#24313F] flex flex-col gap-2.5">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0 flex-1 space-y-0.5">
                    <p className="text-[11px] font-semibold text-[#9C6631] dark:text-[#D4A36A] tabular-nums leading-relaxed">
                      {lang === 'ar' ? activeDest.distanceFromLiwaAr : activeDest.distanceFromLiwa} ·{' '}
                      {lang === 'ar' ? activeDest.driveDurationAr : activeDest.driveDuration}
                    </p>
                    <p className="text-sm font-bold text-[#1C1917] dark:text-[#EDEAE4] leading-relaxed break-words">
                      {lang === 'ar' ? activeDest.arabicTitle : activeDest.title}
                    </p>
                  </div>

                  {isActiveSaved && (
                    <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6] shrink-0">
                      <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>{lang === 'ar' ? 'في مسارك' : 'Saved'}</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      onToggleRoute(activeDest.id, !isActiveSaved);
                    }}
                    aria-pressed={isActiveSaved}
                    className={`ramsa-btn-tactile min-h-[38px] flex-1 px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap ${
                      isActiveSaved
                        ? 'bg-[#FAF9F6] dark:bg-[#0B1117] text-[#1E4632] dark:text-[#7CD4A6] border-[#1E4632] dark:border-[#266346]'
                        : 'bg-[#1E4632] dark:bg-[#266346] text-white border-transparent hover:opacity-95'
                    }`}
                  >
                    {isActiveSaved ? (
                      <>
                        <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>{copy.savedToRoute}</span>
                      </>
                    ) : (
                      <>
                        <Navigation className="w-3.5 h-3.5 shrink-0" />
                        <span>{copy.saveToRoute}</span>
                      </>
                    )}
                  </button>

                  <a
                    href={getPlaceMapsUrl(activeDest.mapsQuery, activeDest.lat, activeDest.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={onPlayClick}
                    className="ramsa-btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A] inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
                  >
                    <MapPin className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                    <span>{copy.openInMaps}</span>
                    <ExternalLink className="w-3 h-3 shrink-0" />
                  </a>

                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      onOpenSouqTab?.();
                    }}
                    className="ramsa-btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl border border-[#9C6631]/35 dark:border-[#D4A36A]/45 bg-[#FAF9F6] dark:bg-[#0B1117] text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:border-[#7A1C24] dark:hover:border-[#E2858D] inline-flex items-center justify-center gap-1.5 cursor-pointer whitespace-nowrap"
                  >
                    <Store className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'ar' ? 'الأسر المنتجة' : 'View Local Makers'}</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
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
                  <p className="text-[11px] font-semibold uppercase tracking-wider text-[#9C6631] dark:text-[#D4A36A] tabular-nums leading-relaxed">
                    {lang === 'ar' ? `محطة ${idx + 1}` : `Stop ${idx + 1}`} ·{' '}
                    {lang === 'ar' ? stop.driveDurationAr : stop.driveDuration}
                  </p>
                  <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] mt-0.5 leading-relaxed">
                    {lang === 'ar' ? stop.arabicTitle : stop.title}
                  </p>
                </div>

                <div className="flex items-center justify-between gap-2 pt-1.5 border-t border-[#E6E2DC] dark:border-[#24313F]">
                  <a
                    href={getPlaceMapsUrl(stop.mapsQuery, stop.lat, stop.lng)}
                    target="_blank"
                    rel="noopener noreferrer"
                    onClick={() => {
                      onPlayClick();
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
                          href={getPlaceMapsUrl(stop.mapsQuery, stop.lat, stop.lng)}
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
