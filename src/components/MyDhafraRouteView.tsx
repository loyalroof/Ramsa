import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Bookmark,
  BookmarkCheck,
  Check,
  ExternalLink,
  Globe,
  MapPin,
  MessageCircle,
  Navigation,
  PhoneCall,
  Plus,
  ShieldCheck,
  Trash2,
} from 'lucide-react';
import {
  AL_DHAFRA_TOWN_AR,
  BUSINESS_CATEGORY_AR,
  CRAFT_LIST,
  REGIONAL_DESTINATIONS,
} from '../data/heritageData';
import { UI_COPY, type Lang } from '../i18n/translations';
import type { CraftId, FamilyBusiness } from '../types';
import {
  extractWebsiteUrl,
  extractWhatsappDigits,
  hasArabicScript,
  normalizeWebsiteUrl,
  parseContactChannelsFromLegacyContact,
  translateOrTransliterateText,
} from '../utils/bilingualText';
import { isNetworkOffline, useOnlineStatus } from '../hooks/useOnlineStatus';
import { renderTextWithLtrPhones } from '../utils/formatPhoneBidi';
import { AlSilaSouqArtwork, DatePalmAccent, SaduTrimDivider } from './SaduTrimDivider';

interface MyDhafraRouteViewProps {
  lang: Lang;
  savedCraftIds: CraftId[];
  savedRouteIds: string[];
  verifiedBusinesses?: FamilyBusiness[];
  savedBusinessIds?: string[];
  onToggleSaveCraft: (craftId: CraftId, nextSaved: boolean) => void;
  onToggleSaveBusiness?: (businessId: string, nextSaved: boolean) => void;
  onOpenCraft: (craftId: CraftId) => void;
  onToggleRoute: (destinationId: string, nextSaved: boolean) => void;
  onPlayClick: () => void;
  onBackToVisitor: () => void;
}

function getPlaceMapsUrl(query: string): string {
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query)}`;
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

interface DynamicRouteMakerTranslation {
  businessName: string;
  familyOwner: string;
  offerings: string;
  town: string;
}

function buildRouteMakerCacheKey(biz: FamilyBusiness, lang: Lang): string {
  return `${biz.id}:${lang}:${biz.businessName}|${biz.familyOwner}|${biz.offerings}|${biz.town}`;
}

export const MyDhafraRouteView: React.FC<MyDhafraRouteViewProps> = ({
  lang,
  savedCraftIds,
  savedRouteIds,
  verifiedBusinesses = [],
  savedBusinessIds = [],
  onToggleSaveCraft,
  onToggleSaveBusiness,
  onOpenCraft,
  onToggleRoute,
  onPlayClick,
  onBackToVisitor,
}) => {
  const copy = UI_COPY[lang];
  const isOnline = useOnlineStatus();
  const savedCraftsSectionRef = useRef<HTMLElement | null>(null);
  const addMoreCraftsRef = useRef<HTMLDivElement | null>(null);
  const savedRoutesSectionRef = useRef<HTMLElement | null>(null);
  const addMoreRoutesRef = useRef<HTMLDivElement | null>(null);
  const savedMakersSectionRef = useRef<HTMLElement | null>(null);
  const [copiedBizId, setCopiedBizId] = useState<string | null>(null);
  const [dynamicTranslations, setDynamicTranslations] = useState<
    Record<string, DynamicRouteMakerTranslation>
  >({});
  const attemptedTranslationKeysRef = useRef<Set<string>>(new Set());
  const inFlightTranslationKeysRef = useRef<Set<string>>(new Set());

  const savedCrafts = CRAFT_LIST.filter((c) => savedCraftIds.includes(c.id));
  const unsavedCrafts = CRAFT_LIST.filter((c) => !savedCraftIds.includes(c.id));
  const savedDestinations = REGIONAL_DESTINATIONS.filter((d) => savedRouteIds.includes(d.id));
  const unsavedDestinations = REGIONAL_DESTINATIONS.filter((d) => !savedRouteIds.includes(d.id));
  const savedBusinesses = verifiedBusinesses.filter(
    (biz) =>
      biz.verified !== false &&
      biz.verificationStatus === 'verified' &&
      savedBusinessIds.includes(biz.id)
  );
  const fullRouteUrl = getMultiStopRouteUrl(savedDestinations.map((d) => d.mapsQuery));

  useEffect(() => {
    if (!isOnline || isNetworkOffline() || savedBusinesses.length === 0) return;
    const itemsToTranslate: Array<{
      id: string;
      cacheKey: string;
      businessName: string;
      familyOwner: string;
      offerings: string;
      town: string;
      products: string[];
    }> = [];

    for (const biz of savedBusinesses) {
      const cacheKey = buildRouteMakerCacheKey(biz, lang);
      if (
        dynamicTranslations[cacheKey] ||
        attemptedTranslationKeysRef.current.has(cacheKey) ||
        inFlightTranslationKeysRef.current.has(cacheKey)
      ) {
        continue;
      }

      if (lang === 'ar') {
        const hasArName = Boolean(biz.arabicName?.trim() || hasArabicScript(biz.businessName));
        const hasArOwner =
          !biz.familyOwner.trim() ||
          Boolean(biz.familyOwnerAr?.trim() || hasArabicScript(biz.familyOwner));
        const hasArOfferings = Boolean(biz.offeringsAr?.trim() || hasArabicScript(biz.offerings));
        const hasArTown = Boolean(AL_DHAFRA_TOWN_AR[biz.town] || hasArabicScript(biz.town));

        if (!hasArName || !hasArOwner || !hasArOfferings || !hasArTown) {
          itemsToTranslate.push({
            id: biz.id,
            cacheKey,
            businessName: biz.businessName,
            familyOwner: biz.familyOwner,
            offerings: biz.offerings,
            town: biz.town,
            products: [],
          });
        }
      } else {
        const hasEnName = Boolean(biz.businessNameEn?.trim() || !hasArabicScript(biz.businessName));
        const hasEnOwner =
          !biz.familyOwner.trim() ||
          Boolean(biz.familyOwnerEn?.trim() || !hasArabicScript(biz.familyOwner));
        const hasEnOfferings = Boolean(biz.offeringsEn?.trim() || !hasArabicScript(biz.offerings));
        const hasEnTown = Boolean(AL_DHAFRA_TOWN_AR[biz.town] || !hasArabicScript(biz.town));

        if (!hasEnName || !hasEnOwner || !hasEnOfferings || !hasEnTown) {
          itemsToTranslate.push({
            id: biz.id,
            cacheKey,
            businessName: biz.businessName,
            familyOwner: biz.familyOwner,
            offerings: biz.offerings,
            town: biz.town,
            products: [],
          });
        }
      }
    }

    if (itemsToTranslate.length === 0) return;

    const controller = new AbortController();
    const requestKeys = itemsToTranslate.map((item) => item.cacheKey);
    requestKeys.forEach((key) => inFlightTranslationKeysRef.current.add(key));

    const runTranslation = async () => {
      try {
        const res = await fetch('/api/translate-makers', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          signal: controller.signal,
          body: JSON.stringify({
            targetLang: lang,
            items: itemsToTranslate.map((item) => ({
              id: item.id,
              businessName: item.businessName,
              familyOwner: item.familyOwner,
              offerings: item.offerings,
              town: item.town,
              products: item.products,
            })),
          }),
        });

        if (!res.ok) {
          requestKeys.forEach((key) => attemptedTranslationKeysRef.current.add(key));
          return;
        }

        const data = (await res.json().catch(() => null)) as {
          translations?: Record<string, DynamicRouteMakerTranslation>;
          fallback?: boolean;
        } | null;

        if (data?.translations && Object.keys(data.translations).length > 0) {
          setDynamicTranslations((prev) => {
            const next = { ...prev };
            for (const item of itemsToTranslate) {
              const translated = data.translations?.[item.id];
              if (translated) {
                next[item.cacheKey] = translated;
                attemptedTranslationKeysRef.current.add(item.cacheKey);
              }
            }
            return next;
          });
        }

        if (data?.fallback) {
          requestKeys.forEach((key) => attemptedTranslationKeysRef.current.add(key));
        }
      } catch (err) {
        if ((err as { name?: string })?.name !== 'AbortError') {
          requestKeys.forEach((key) => attemptedTranslationKeysRef.current.add(key));
        }
      } finally {
        requestKeys.forEach((key) => inFlightTranslationKeysRef.current.delete(key));
      }
    };

    void runTranslation();

    return () => {
      controller.abort();
      requestKeys.forEach((key) => inFlightTranslationKeysRef.current.delete(key));
    };
  }, [lang, savedBusinesses, dynamicTranslations, isOnline]);

  const togglePreservingScroll = (
    anchorEl: HTMLElement | null,
    clickedBtn: HTMLButtonElement,
    action: () => void
  ) => {
    clickedBtn.blur();
    const scrollYBefore = window.scrollY;
    const anchorTopBefore = anchorEl ? anchorEl.getBoundingClientRect().top : null;
    action();
    requestAnimationFrame(() => {
      if (anchorEl && anchorEl.isConnected && anchorTopBefore !== null) {
        const anchorTopAfter = anchorEl.getBoundingClientRect().top;
        const delta = anchorTopAfter - anchorTopBefore;
        if (Math.abs(delta) > 1) {
          window.scrollTo({ top: Math.max(0, scrollYBefore + delta), behavior: 'auto' });
          return;
        }
      }
      window.scrollTo({ top: scrollYBefore, behavior: 'auto' });
    });
  };

  return (
    <div className="space-y-8">
      {/* Header Summary Card: Two-in-One Saved Crafts + Saved Dhafra Routes */}
      <section className="animate-hero-enter relative rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden">
        <DatePalmAccent className="hidden sm:block absolute top-1 right-2 w-32 h-32 opacity-45" flip />

        <div className="relative p-5 sm:p-8 flex flex-col gap-5">
          <div className="space-y-2 max-w-3xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A]">
              {lang === 'ar'
                ? 'مقتنياتي ومساري في الظفرة · مزدوج'
                : 'AL DHAFRA KEEPSAKES & JOURNEYS'}
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
              {copy.mySavedTitle}
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
              {copy.mySavedDesc}
            </p>
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-1 text-xs font-semibold">
              <span className="text-[#7A1C24] dark:text-[#E2858D] tabular-nums">
                {lang === 'ar'
                  ? `${savedCrafts.length} حرف محفوظة`
                  : `${savedCrafts.length} saved ${savedCrafts.length === 1 ? 'craft' : 'crafts'}`}
              </span>
              <span aria-hidden="true" className="text-[#57534E] dark:text-[#9BA8B5]">·</span>
              <span className="text-[#1E4632] dark:text-[#7CD4A6] tabular-nums">
                {savedDestinations.length}{' '}
                {savedDestinations.length === 1 ? copy.stopsSavedSingle : copy.stopsSavedPlural}
              </span>
              {savedBusinesses.length > 0 && (
                <>
                  <span aria-hidden="true" className="text-[#57534E] dark:text-[#9BA8B5]">·</span>
                  <span className="text-[#9C6631] dark:text-[#D4A36A] tabular-nums">
                    {lang === 'ar'
                      ? `${savedBusinesses.length} مشاريع محفوظة من السوق`
                      : `${savedBusinesses.length} saved ${savedBusinesses.length === 1 ? 'maker' : 'makers'}`}
                  </span>
                </>
              )}
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2 border-t border-[#E6E2DC] dark:border-[#24313F]">
            {savedDestinations.length > 0 && (
              <a
                href={fullRouteUrl}
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  onPlayClick();
                }}
                className="ramsa-btn-tactile min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 flex-1 sm:flex-initial"
              >
                <Navigation className="w-4 h-4 shrink-0" />
                <span>{copy.openFullRouteMaps}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0" />
              </a>
            )}
            <button
              type="button"
              onClick={onBackToVisitor}
              className="ramsa-btn-tactile min-h-[46px] px-4 py-2.5 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:bg-[#FAF9F6] dark:hover:bg-[#0B1117] flex-1 sm:flex-initial"
            >
              {copy.backVisitorBtn}
            </button>
          </div>
        </div>
        <SaduTrimDivider compact />
      </section>

      {/* SECTION 1: MY SAVED EMIRATI CRAFTS */}
      <section ref={savedCraftsSectionRef} aria-label={copy.savedCraftsTitle} className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
            {copy.savedCraftsTitle}
          </h2>
          <span className="text-xs font-semibold tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
            {savedCrafts.length} / {CRAFT_LIST.length}
          </span>
        </div>

        {savedCrafts.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-6 sm:p-8 text-center space-y-3">
            <Bookmark className="w-8 h-8 mx-auto text-[#9C6631] dark:text-[#D4A36A]" />
            <p className="text-base font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
              {copy.savedCraftsEmpty}
            </p>
            <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] max-w-md mx-auto">
              {lang === 'ar'
                ? 'اضغط على «احفظ الحرفة» في أي كنز تراثي لتحتفظ بقصته ولعبته ومعلومات موروثه هنا.'
                : 'Tap "Save Craft" on any Emirati treasure to keep its story, maker audio, and interactive game right here.'}
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedCrafts.map((craft) => {
              const title = lang === 'ar' ? craft.arabicTitle : craft.title;
              const origin = lang === 'ar' ? craft.oasisOriginAr : craft.oasisOrigin;
              const tradition = lang === 'ar' ? craft.makerNameAr : craft.makerName;

              return (
                <article
                  key={craft.id}
                  className="ramsa-card-tactile h-full rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#7A1C24]/30 dark:border-[#E2858D]/35 overflow-hidden grid grid-cols-1 sm:grid-cols-12"
                >
                  <div className="sm:col-span-4 aspect-[4/3] sm:aspect-auto bg-[#EFECE6] dark:bg-[#0F161D]">
                    <img
                      src={craft.imageUrl}
                      alt={title}
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  </div>
                  <div className="sm:col-span-8 p-4 sm:p-5 flex flex-col justify-between gap-3">
                    <div className="space-y-1.5">
                      <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                        <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>{origin}</span>
                      </div>
                      <h3 className="font-amiri text-xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
                        {title}
                      </h3>
                      <p className="text-xs text-[#57534E] dark:text-[#9BA8B5]">{tradition}</p>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 pt-2.5 border-t border-[#E6E2DC] dark:border-[#24313F]">
                      <button
                        type="button"
                        onClick={() => {
                          onPlayClick();
                          onOpenCraft(craft.id);
                        }}
                        className="ramsa-btn-tactile min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95"
                      >
                        <span>{copy.openCraftStoryBtn}</span>
                        <ArrowUpRight className="w-3.5 h-3.5 shrink-0" />
                      </button>

                      <button
                        type="button"
                        onClick={(e) =>
                          togglePreservingScroll(
                            savedCraftsSectionRef.current,
                            e.currentTarget,
                            () => onToggleSaveCraft(craft.id, false)
                          )
                        }
                        className="ramsa-btn-tactile min-h-[40px] px-3 py-1.5 rounded-xl border border-[#7A1C24]/30 dark:border-[#E2858D]/40 text-xs font-semibold text-[#7A1C24] dark:text-[#E2858D] hover:bg-[#7A1C24]/5 inline-flex items-center gap-1"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{copy.removeCraftBtn}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {unsavedCrafts.length > 0 && (
          <div ref={addMoreCraftsRef} className="pt-1 space-y-2.5">
            <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
              {lang === 'ar' ? 'احفظ حرفًا أخرى من السوق التراثي' : 'Save More Traditional Souq Crafts'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {unsavedCrafts.map((craft) => (
                <div
                  key={craft.id}
                  className="ramsa-card-tactile rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3 flex items-center justify-between gap-3"
                >
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      onOpenCraft(craft.id);
                    }}
                    className="flex items-center gap-2.5 text-start min-w-0 flex-1"
                  >
                    <img
                      src={craft.imageUrl}
                      alt={lang === 'ar' ? craft.shortLabelAr : craft.shortLabel}
                      referrerPolicy="no-referrer"
                      className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[#E6E2DC] dark:border-[#24313F]"
                    />
                    <span
                      className={
                        lang === 'ar'
                          ? 'font-readex-craft font-normal text-sm text-[#1C1917] dark:text-[#EDEAE4] leading-relaxed py-0.5 truncate'
                          : 'font-serif font-medium text-sm text-[#1C1917] dark:text-[#EDEAE4] truncate'
                      }
                    >
                      {lang === 'ar' ? craft.shortLabelAr : craft.shortLabel}
                    </span>
                  </button>

                  <button
                    type="button"
                    onClick={(e) =>
                      togglePreservingScroll(
                        addMoreCraftsRef.current,
                        e.currentTarget,
                        () => onToggleSaveCraft(craft.id, true)
                      )
                    }
                    className="ramsa-btn-tactile min-h-[36px] px-3 py-1.5 rounded-lg bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] hover:border-[#1E4632] inline-flex items-center gap-1 shrink-0"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'حفظ' : 'Save'}</span>
                  </button>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* SECTION 2: MY SAVED DHAFRA ROUTES */}
      <section
        ref={savedRoutesSectionRef}
        aria-label={copy.myRouteLabel}
        className="space-y-4 pt-2 border-t border-[#E6E2DC] dark:border-[#24313F]"
      >
        <div className="flex items-center justify-between gap-2 pt-2">
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
            {copy.myRouteLabel}
          </h2>
          <span className="text-xs font-semibold tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
            {savedDestinations.length} / {REGIONAL_DESTINATIONS.length}
          </span>
        </div>

        {savedDestinations.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-6 sm:p-8 text-center space-y-3">
            <MapPin className="w-8 h-8 mx-auto text-[#9C6631] dark:text-[#D4A36A]" />
            <p className="text-base font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'لم تتم إضافة أي وجهة إلى مسارك بعد' : 'Your Dhafra Route has no stops yet'}
            </p>
            <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] max-w-md mx-auto">
              {lang === 'ar'
                ? 'اختر من وجهات الظفرة أدناه لحفظها وبناء مسارك المتكامل عبر خرائط جوجل.'
                : 'Add any of the Al Dhafra family destinations below to build and launch your custom Google Maps itinerary.'}
            </p>
          </div>
        ) : (
          <div className="space-y-4">
            {savedDestinations.map((stop, idx) => {
              const title = lang === 'ar' ? stop.arabicTitle : stop.title;
              return (
                <article
                  key={stop.id}
                  className="ramsa-card-tactile rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#1E4632]/35 dark:border-[#266346]/55 overflow-hidden grid grid-cols-1 md:grid-cols-12"
                >
                  <div className="md:col-span-4 aspect-[16/9] md:aspect-auto bg-[#EFECE6] dark:bg-[#0F161D]">
                    {stop.imageUrl ? (
                      <img
                        src={stop.imageUrl}
                        alt={title}
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      <AlSilaSouqArtwork />
                    )}
                  </div>

                  <div className="md:col-span-8 p-5 flex flex-col justify-between gap-4">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs font-semibold">
                        <span className="text-[#1E4632] dark:text-[#7CD4A6] inline-flex items-center gap-1">
                          <BookmarkCheck className="w-3.5 h-3.5" />
                          {lang === 'ar' ? `المحطة ${idx + 1}` : `Stop ${idx + 1}`}
                        </span>
                        <span aria-hidden="true" className="text-[#57534E] dark:text-[#9BA8B5]">·</span>
                        <span className="text-[#9C6631] dark:text-[#D4A36A] tabular-nums">
                          {lang === 'ar' ? stop.distanceFromLiwaAr : stop.distanceFromLiwa}
                        </span>
                        <span aria-hidden="true" className="text-[#57534E] dark:text-[#9BA8B5]">·</span>
                        <span className="text-[#57534E] dark:text-[#9BA8B5] tabular-nums">
                          {lang === 'ar' ? stop.driveDurationAr : stop.driveDuration}
                        </span>
                      </div>

                      <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
                        {title}
                      </h3>
                      <p className="text-sm text-[#1C1917] dark:text-[#EDEAE4]/90 leading-relaxed">
                        {lang === 'ar' ? stop.descriptionAr : stop.description}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center gap-3 pt-3 border-t border-[#E6E2DC] dark:border-[#24313F]">
                      <a
                        href={getPlaceMapsUrl(stop.mapsQuery)}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          onPlayClick();
                        }}
                        className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95"
                      >
                        <MapPin className="w-4 h-4 shrink-0" />
                        <span>{copy.openInMaps}</span>
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                      </a>

                      <button
                        type="button"
                        onClick={(e) =>
                          togglePreservingScroll(
                            savedRoutesSectionRef.current,
                            e.currentTarget,
                            () => onToggleRoute(stop.id, false)
                          )
                        }
                        className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl border border-[#7A1C24]/30 dark:border-[#E2858D]/40 text-xs sm:text-sm font-semibold text-[#7A1C24] dark:text-[#E2858D] hover:bg-[#7A1C24]/5 inline-flex items-center gap-1.5"
                      >
                        <Trash2 className="w-4 h-4 shrink-0" />
                        <span>{copy.removeStop}</span>
                      </button>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}

        {/* Add More Regional Destinations */}
        {unsavedDestinations.length > 0 && (
          <div ref={addMoreRoutesRef} className="pt-2 space-y-3">
            <h3 className="font-editorial text-lg font-bold text-[#7A1C24] dark:text-[#E2858D]">
              {lang === 'ar' ? 'أضف وجهات أخرى في الظفرة' : 'Add More Al Dhafra Destinations'}
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              {unsavedDestinations.map((dest) => {
                const title = lang === 'ar' ? dest.arabicTitle : dest.title;
                return (
                  <article
                    key={dest.id}
                    className="ramsa-card-tactile h-full rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5 flex flex-col justify-between gap-4"
                  >
                    <div className="space-y-1.5">
                      <p className="text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] tabular-nums">
                        {lang === 'ar' ? dest.distanceFromLiwaAr : dest.distanceFromLiwa} ·{' '}
                        {lang === 'ar' ? dest.driveDurationAr : dest.driveDuration}
                      </p>
                      <h4 className="font-editorial text-lg font-bold text-[#7A1C24] dark:text-[#E2858D]">
                        {title}
                      </h4>
                      <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                        {lang === 'ar' ? dest.familyHighlightAr : dest.familyHighlight}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={(e) =>
                        togglePreservingScroll(
                          addMoreRoutesRef.current,
                          e.currentTarget,
                          () => onToggleRoute(dest.id, true)
                        )
                      }
                      className="ramsa-btn-tactile min-h-[44px] w-full px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95"
                    >
                      <Plus className="w-4 h-4 shrink-0" />
                      <span>{copy.saveToRoute}</span>
                    </button>
                  </article>
                );
              })}
            </div>
          </div>
        )}
      </section>
      {/* SECTION 3: MY SAVED AL DHAFRA SOUQ MAKERS (shown when businesses are saved) */}
      {savedBusinesses.length > 0 && (
        <section
          ref={savedMakersSectionRef}
          aria-label={lang === 'ar' ? 'المحفوظات من سوق الظفرة' : 'My Saved Al Dhafra Souq Makers'}
          className="space-y-4 pt-2 border-t border-[#E6E2DC] dark:border-[#24313F]"
        >
          <div className="flex items-center justify-between gap-2 pt-2">
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
              {lang === 'ar' ? 'المحفوظات من سوق الظفرة' : 'My Saved Al Dhafra Souq Makers'}
            </h2>
            <span className="text-xs font-semibold tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
              {savedBusinesses.length}
            </span>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {savedBusinesses.map((biz) => {
              const dyn = dynamicTranslations[buildRouteMakerCacheKey(biz, lang)];
              const displayName =
                lang === 'ar'
                  ? biz.arabicName?.trim() ||
                    (hasArabicScript(biz.businessName)
                      ? biz.businessName
                      : dyn?.businessName ||
                        translateOrTransliterateText(biz.businessNameEn || biz.businessName, 'ar'))
                  : biz.businessNameEn?.trim() ||
                    (!hasArabicScript(biz.businessName)
                      ? biz.businessName
                      : dyn?.businessName ||
                        translateOrTransliterateText(biz.businessName || biz.arabicName || '', 'en'));
              const rawOwner =
                lang === 'ar' ? biz.familyOwnerAr || biz.familyOwner : biz.familyOwnerEn || biz.familyOwner;
              const displayOwner = rawOwner.trim()
                ? lang === 'ar'
                  ? biz.familyOwnerAr?.trim() ||
                    (hasArabicScript(rawOwner)
                      ? rawOwner
                      : dyn?.familyOwner || translateOrTransliterateText(rawOwner, 'ar'))
                  : biz.familyOwnerEn?.trim() ||
                    (!hasArabicScript(rawOwner)
                      ? rawOwner
                      : dyn?.familyOwner || translateOrTransliterateText(rawOwner, 'en'))
                : '';
              const displayOfferings =
                lang === 'ar'
                  ? biz.offeringsAr?.trim() ||
                    (hasArabicScript(biz.offerings)
                      ? biz.offerings
                      : dyn?.offerings ||
                        translateOrTransliterateText(biz.offeringsEn || biz.offerings, 'ar'))
                  : biz.offeringsEn?.trim() ||
                    (!hasArabicScript(biz.offerings)
                      ? biz.offerings
                      : dyn?.offerings ||
                        translateOrTransliterateText(biz.offerings || biz.offeringsAr || '', 'en'));
              const displayTown =
                lang === 'ar'
                  ? AL_DHAFRA_TOWN_AR[biz.town] ||
                    (hasArabicScript(biz.town)
                      ? biz.town
                      : dyn?.town || translateOrTransliterateText(biz.town, 'ar'))
                  : AL_DHAFRA_TOWN_AR[biz.town]
                    ? biz.town
                    : !hasArabicScript(biz.town)
                      ? biz.town
                      : dyn?.town || translateOrTransliterateText(biz.town, 'en');
              const displayCategory =
                lang === 'ar' ? BUSINESS_CATEGORY_AR[biz.category] || biz.category : biz.category;

              const hasExplicitChannels = Boolean(
                biz.contactChannels &&
                  (biz.contactChannels.phone ||
                    biz.contactChannels.whatsapp ||
                    biz.contactChannels.website)
              );
              const parsedLegacy = hasExplicitChannels
                ? null
                : parseContactChannelsFromLegacyContact(biz.contact);
              const phoneDisplay = hasExplicitChannels
                ? biz.contactChannels?.phone?.trim() || ''
                : parsedLegacy?.phone ||
                  (!parsedLegacy?.whatsapp && !parsedLegacy?.website ? biz.contact : '');
              const whatsappRaw = hasExplicitChannels
                ? biz.contactChannels?.whatsapp?.trim() || ''
                : parsedLegacy?.whatsapp || '';
              const whatsappDigits = extractWhatsappDigits(whatsappRaw);
              const websiteRaw = hasExplicitChannels
                ? biz.contactChannels?.website?.trim() || ''
                : parsedLegacy?.website || extractWebsiteUrl(biz.contact) || '';
              const websiteUrl = normalizeWebsiteUrl(websiteRaw);

              return (
                <article
                  key={biz.id}
                  className="ramsa-card-tactile h-full rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#9C6631]/35 dark:border-[#D4A36A]/40 p-5 flex flex-col justify-between gap-3"
                >
                  <div className="space-y-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#57534E] dark:text-[#9BA8B5]">
                      <span className="font-semibold text-[#9C6631] dark:text-[#D4A36A]">
                        {displayCategory}
                      </span>
                      <span aria-hidden="true">·</span>
                      <span className="inline-flex items-center gap-1">
                        <MapPin className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                        <span>{displayTown}</span>
                      </span>
                    </div>

                    <h3
                      dir="auto"
                      className="font-editorial text-xl font-bold text-[#7A1C24] dark:text-[#E2858D] leading-relaxed"
                    >
                      {displayName}
                    </h3>
                    {displayOwner && (
                      <p
                        dir="auto"
                        className="text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] leading-relaxed"
                      >
                        {displayOwner}
                      </p>
                    )}
                    <p
                      dir="auto"
                      className="text-sm text-[#57534E] dark:text-[#9BA8B5] leading-relaxed"
                    >
                      {displayOfferings}
                    </p>
                    <p className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {lang === 'ar' ? 'صانع ومشروع معتمد في الظفرة' : 'Verified Al Dhafra Maker'}
                      </span>
                    </p>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2 pt-3 border-t border-[#E6E2DC] dark:border-[#24313F]">
                    <div className="flex flex-wrap items-center gap-2">
                      {phoneDisplay && (
                        <button
                          type="button"
                          onClick={() => {
                            onPlayClick();
                            setCopiedBizId(biz.id);
                            navigator.clipboard?.writeText(phoneDisplay).catch(() => {});
                            window.setTimeout(() => {
                              setCopiedBizId((curr) => (curr === biz.id ? null : curr));
                            }, 2200);
                          }}
                          className="ramsa-btn-tactile min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] inline-flex items-center gap-1.5 hover:border-[#9C6631] cursor-pointer"
                        >
                          <PhoneCall className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                          <span>{renderTextWithLtrPhones(phoneDisplay)}</span>
                          {copiedBizId === biz.id && (
                            <span className="inline-flex items-center gap-0.5 text-[11px] text-[#1E4632] dark:text-[#7CD4A6]">
                              <Check className="w-3 h-3 shrink-0" />
                              {lang === 'ar' ? 'تم النسخ' : 'Copied!'}
                            </span>
                          )}
                        </button>
                      )}

                      {whatsappDigits && (
                        <a
                          href={`https://wa.me/${whatsappDigits}`}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={onPlayClick}
                          className="ramsa-btn-tactile min-h-[40px] px-3 py-1.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
                        </a>
                      )}

                      {websiteUrl && (
                        <a
                          href={websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={onPlayClick}
                          className="ramsa-btn-tactile min-h-[40px] px-3 py-1.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] inline-flex items-center gap-1.5 hover:border-[#9C6631]"
                        >
                          <Globe className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                          <span>{lang === 'ar' ? 'الموقع' : 'Website'}</span>
                          <ExternalLink className="w-3 h-3 shrink-0 opacity-70" />
                        </a>
                      )}
                    </div>

                    {onToggleSaveBusiness && (
                      <button
                        type="button"
                        onClick={(e) =>
                          togglePreservingScroll(
                            savedMakersSectionRef.current,
                            e.currentTarget,
                            () => onToggleSaveBusiness(biz.id, false)
                          )
                        }
                        className="ramsa-btn-tactile min-h-[40px] px-3 py-1.5 rounded-xl border border-[#7A1C24]/30 dark:border-[#E2858D]/40 text-xs font-semibold text-[#7A1C24] dark:text-[#E2858D] hover:bg-[#7A1C24]/5 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{copy.removeCraftBtn}</span>
                      </button>
                    )}
                  </div>
                </article>
              );
            })}
          </div>
        </section>
      )}
    </div>
  );
};
