import React, { useRef } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookmarkCheck,
  Loader2,
  Mail,
  Pause,
  Play,
  RotateCcw,
  Volume2,
} from 'lucide-react';
import { CRAFT_LIST } from '../data/heritageData';
import { UI_COPY, type Lang } from '../i18n/translations';
import type { CraftId, CraftStory, FamilyBusiness, PrivacyConsentMetadata } from '../types';
import { useCraftNarration } from '../hooks/useCraftNarration';
import { CraftMiniGames } from './CraftMiniGames';
import { CraftStoryPlayer } from './CraftStoryPlayer';
import { DatePalmAccent, SaduTrimDivider } from './SaduTrimDivider';
import { KeepRamsaGoingForm } from './KeepRamsaGoingForm';
import { ScrollReveal } from './ScrollReveal';

interface CraftDetailPageProps {
  craft: CraftStory;
  lang: Lang;
  isMuted: boolean;
  isSavedCraft: boolean;
  canOpenPostcardStudio?: boolean;
  scanMethod: 'camera' | 'simulation';
  observedDetails?: string;
  verifiedMakers?: FamilyBusiness[];
  onBack: () => void;
  onSelectCraft: (craftId: CraftId) => void;
  onToggleSaveCraft: (craftId: CraftId, nextSaved: boolean) => void;
  onOpenPostcardStudio?: (craftId: CraftId) => void;
  onLoomTap: (stepIndex: number) => void;
  onPlayClick: () => void;
  onBadgeEarned: (craftId: CraftId) => void;
  onMakerContactClick?: (maker: FamilyBusiness) => void;
  onWhatsappExternalOpen?: (maker: FamilyBusiness) => void;
  onSignupSubmit: (
    payload: {
      name: string;
      contact: string;
      interests: string[];
      sourceCraft?: string;
    } & PrivacyConsentMetadata
  ) => Promise<void>;
}

function formatAudioTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSec = Math.floor(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const CraftDetailPage: React.FC<CraftDetailPageProps> = ({
  craft,
  lang,
  isMuted,
  isSavedCraft,
  canOpenPostcardStudio = false,
  scanMethod,
  observedDetails,
  verifiedMakers = [],
  onBack,
  onSelectCraft,
  onToggleSaveCraft,
  onOpenPostcardStudio,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
  onMakerContactClick,
  onWhatsappExternalOpen,
  onSignupSubmit,
}) => {
  const copy = UI_COPY[lang];
  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;
  const gameSectionRef = useRef<HTMLDivElement | null>(null);
  const narration = useCraftNarration({ craft, lang, isMuted });

  const title = lang === 'ar' ? craft.arabicTitle : craft.title;
  const secondaryTitle = lang === 'ar' ? craft.title : craft.arabicTitle;
  const zone = lang === 'ar' ? craft.festivalZoneAr : craft.festivalZone;
  const origin = lang === 'ar' ? craft.oasisOriginAr : craft.oasisOrigin;
  const makerName = lang === 'ar' ? craft.makerNameAr : craft.makerName;
  const makerRole = lang === 'ar' ? craft.makerFamilyRoleAr : craft.makerFamilyRole;
  const lineage = lang === 'ar' ? craft.generationLineageAr : craft.generationLineage;
  const materials = lang === 'ar' ? craft.materialsAr : craft.materials;
  const paragraphs = lang === 'ar' ? craft.storyParagraphsAr : craft.storyParagraphs;
  const quote = lang === 'ar' ? craft.heritageQuoteAr : craft.heritageQuote;

  return (
    <div className="space-y-8">
      {/* Custom Craft Page Header Bar + Back, Save Craft & Treasure Switcher */}
      <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-5 space-y-4 animate-hero-enter">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              onBack();
            }}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#7A1C24] dark:hover:border-[#E2858D] inline-flex items-center gap-2 ramsa-btn-tactile"
          >
            <BackIcon className="w-4 h-4 shrink-0" />
            <span>{copy.backToFestival}</span>
          </button>

          <div className="flex flex-wrap items-center gap-2.5">
            <span className="text-xs font-semibold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
              {scanMethod === 'camera'
                ? lang === 'ar'
                  ? 'تعرّف ذكي بالكاميرا'
                  : 'GEMINI VISION MATCH'
                : zone}
            </span>

            <button
              type="button"
              onClick={() => onToggleSaveCraft(craft.id, !isSavedCraft)}
              aria-pressed={isSavedCraft}
              className={`min-h-[42px] px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 ramsa-btn-tactile ${
                isSavedCraft
                  ? 'bg-[#1E4632] dark:bg-[#266346] text-white'
                  : 'bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#1E4632] dark:hover:border-[#7CD4A6]'
              }`}
            >
              {isSavedCraft ? (
                <>
                  <BookmarkCheck className="w-4 h-4 shrink-0" />
                  <span>{copy.savedCraftBtn}</span>
                </>
              ) : (
                <>
                  <Bookmark className="w-4 h-4 shrink-0" />
                  <span>{copy.saveCraftBtn}</span>
                </>
              )}
            </button>

            {canOpenPostcardStudio && onOpenPostcardStudio && (
              <button
                type="button"
                onClick={() => onOpenPostcardStudio(craft.id)}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#9C6631]/50 dark:border-[#D4A36A]/55 bg-[#FAF9F6] dark:bg-[#0B1117] text-xs sm:text-sm font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:border-[#7A1C24] dark:hover:border-[#E2858D] inline-flex items-center gap-1.5 ramsa-btn-tactile cursor-pointer"
              >
                <Mail className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'بطاقة للعائلة' : 'Family Postcard'}</span>
              </button>
            )}
          </div>
        </div>

        {/* Switch quickly between all 12 custom treasure pages */}
        <div className="space-y-2">
          <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
            {copy.switchTreasure}
          </p>
          <div className="flex flex-wrap gap-2">
            {CRAFT_LIST.map((item) => {
              const active = item.id === craft.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    onSelectCraft(item.id);
                  }}
                  className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-xs font-semibold font-amiri ramsa-btn-tactile ${
                    active
                      ? 'bg-[#7A1C24] dark:bg-[#A33640] text-white border-[#7A1C24] dark:border-[#A33640]'
                      : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4]'
                  }`}
                >
                  {lang === 'ar' ? item.shortLabelAr : item.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Subtle clickable "Scroll to Play" prompt directly after "Explore another souq treasure" */}
      <div className="flex items-center gap-3 sm:gap-4 px-2 py-0.5" role="navigation" aria-label={copy.scrollToPlay}>
        <span className="h-px flex-1 bg-gradient-to-r from-transparent via-[#E6E2DC] to-[#E6E2DC] dark:via-[#24313F] dark:to-[#24313F]" aria-hidden="true" />
        <button
          type="button"
          onClick={() => {
            onPlayClick();
            gameSectionRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
          }}
          className="group inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] hover:border-[#9C6631] dark:hover:border-[#D4A36A] text-xs sm:text-sm font-semibold tracking-wide text-[#7A1C24] dark:text-[#D4A36A] ramsa-btn-tactile cursor-pointer shadow-2xs"
        >
          <span>{copy.scrollToPlay}</span>
          <ArrowDown className="w-3.5 h-3.5 shrink-0 text-[#9C6631] dark:text-[#D4A36A] animate-scroll-hint" />
        </button>
        <span className="h-px flex-1 bg-gradient-to-l from-transparent via-[#E6E2DC] to-[#E6E2DC] dark:via-[#24313F] dark:to-[#24313F]" aria-hidden="true" />
      </div>

      {/* Custom Editorial Craft Story Card + Interactive Video/Voice Narration */}
      <ScrollReveal delayMs={60}>
        <article className="relative rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            <div className="lg:col-span-5 relative bg-[#14191F] min-h-[280px]">
              <CraftStoryPlayer
                craft={craft}
                lang={lang}
                narration={narration}
                onPlayClick={onPlayClick}
              />
            </div>

          <div className="lg:col-span-7 relative p-5 sm:p-8 flex flex-col justify-between gap-5">
            <DatePalmAccent className="hidden sm:block absolute bottom-2 right-2 w-28 h-28 opacity-40" />

            <div className="relative space-y-4">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                <span>{zone}</span>
                <span aria-hidden="true">·</span>
                <span>{origin}</span>
              </div>

              <div>
                {lang === 'ar' ? (
                  <>
                    <h1 className="font-readex-craft text-3xl sm:text-4xl font-normal text-[#7A1C24] dark:text-[#E2858D]">
                      {title}
                    </h1>
                    <p className="font-readex-craft text-sm font-normal text-[#57534E] dark:text-[#9BA8B5] mt-1">
                      {secondaryTitle}
                    </p>
                  </>
                ) : (
                  <>
                    <h1 className="font-serif text-3xl sm:text-4xl font-medium text-[#7A1C24] dark:text-[#E2858D]">
                      {title}
                    </h1>
                    <p className="font-readex-craft text-sm font-bold text-[#57534E] dark:text-[#9BA8B5] mt-1">
                      {secondaryTitle}
                    </p>
                  </>
                )}
              </div>

              {observedDetails && (
                <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] px-4 py-3 text-sm text-[#1C1917] dark:text-[#EDEAE4]">
                  <span className="font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                    {lang === 'ar' ? 'تفاصيل الصورة: ' : 'Observed in your photo: '}
                  </span>
                  {observedDetails}
                </div>
              )}

              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-2 border-t border-[#E6E2DC] dark:border-[#24313F] text-xs">
                <div>
                  <dt className="uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5]">
                    {lang === 'ar' ? 'الموروث الحرفي' : 'Heritage Tradition'}
                  </dt>
                  <dd className="font-semibold text-sm text-[#1C1917] dark:text-[#EDEAE4] mt-0.5">
                    {makerName}
                  </dd>
                  <dd className="text-[#57534E] dark:text-[#9BA8B5]">{makerRole}</dd>
                </div>
                <div>
                  <dt className="uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5]">
                    {lang === 'ar' ? 'الإرث والمواد' : 'Lineage & Materials'}
                  </dt>
                  <dd className="font-semibold text-sm text-[#1C1917] dark:text-[#EDEAE4] mt-0.5">
                    {lineage}
                  </dd>
                  <dd className="text-[#57534E] dark:text-[#9BA8B5]">{materials}</dd>
                </div>
              </dl>

              {/* Sleek Custom MP3 Audio Player: Listen to the Maker's Story */}
              <ScrollReveal delayMs={120}>
                <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-3.5 sm:p-4 space-y-2.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 min-w-0">
                      <Volume2 className="w-4 h-4 text-[#7A1C24] dark:text-[#D4A36A] shrink-0" />
                      <span className="text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                        {copy.listenStoryBtn}
                      </span>
                    </div>
                    <span
                      dir="ltr"
                      className="text-xs font-medium tabular-nums text-[#57534E] dark:text-[#9BA8B5] shrink-0"
                    >
                      {formatAudioTime(narration.currentTime)} / {formatAudioTime(narration.duration)}
                    </span>
                  </div>

                  <div className="flex items-center gap-3">
                    <button
                      type="button"
                      onClick={() => {
                        onPlayClick();
                        void narration.togglePlayPause();
                      }}
                      aria-label={
                        narration.isPlaying ? copy.pauseStoryBtn : copy.listenStoryBtn
                      }
                      aria-pressed={narration.isPlaying}
                      className="h-10 w-10 rounded-full bg-[#7A1C24] hover:bg-[#8E232D] dark:bg-[#A33640] dark:hover:bg-[#B8414C] text-white inline-flex items-center justify-center shrink-0 ramsa-btn-tactile shadow-xs"
                    >
                      {narration.isLoading ? (
                        <Loader2 className="w-4 h-4 animate-spin" />
                      ) : narration.isPlaying ? (
                        <Pause className="w-4 h-4" />
                      ) : (
                        <Play className="w-4 h-4 ms-0.5" />
                      )}
                    </button>

                  <div dir="ltr" className="relative flex-1 h-6 flex items-center">
                    <div className="w-full h-1.5 rounded-full bg-[#E6E2DC] dark:bg-[#24313F] overflow-hidden">
                      <div
                        className="h-full rounded-full bg-[#7A1C24] dark:bg-[#D4A36A] transition-[width] duration-150"
                        style={{ width: `${narration.progressPct}%` }}
                      />
                    </div>
                    <input
                      type="range"
                      min={0}
                      max={narration.duration > 0 ? narration.duration : 100}
                      step={0.1}
                      value={narration.duration > 0 ? narration.currentTime : 0}
                      disabled={narration.duration <= 0}
                      onChange={(e) => {
                        const val = Number(e.target.value);
                        if (Number.isFinite(val)) {
                          narration.seekToTime(val);
                        }
                      }}
                      aria-label={
                        lang === 'ar' ? 'شريط التقدم الصوتي' : 'Maker story audio progress'
                      }
                      className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
                    />
                  </div>

                  {(narration.isPlaying || narration.currentTime > 0) && (
                    <button
                      type="button"
                      onClick={() => {
                        onPlayClick();
                        void narration.restart();
                      }}
                      aria-label={lang === 'ar' ? 'إعادة التشغيل' : 'Replay maker story'}
                      className="h-9 w-9 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-[#57534E] dark:text-[#9BA8B5] hover:border-[#7A1C24] dark:hover:border-[#D4A36A] hover:text-[#1C1917] dark:hover:text-[#EDEAE4] inline-flex items-center justify-center shrink-0 transition-colors"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>

                  {narration.audioError && (
                    <p className="text-[11px] text-[#7A1C24] dark:text-[#E2858D]">
                      {narration.audioError}
                    </p>
                  )}
                </div>
              </ScrollReveal>

              <div className="space-y-2 text-sm sm:text-base leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]/90 max-w-prose">
                {paragraphs.map((paragraph, index) => (
                  <p
                    key={index}
                    className={`rounded-xl -mx-3.5 px-3.5 py-2 border-s-2 transition-colors ${
                      narration.activeStoryScene === index
                        ? 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#7A1C24] dark:border-[#D4A36A]'
                        : 'border-transparent'
                    }`}
                  >
                    {paragraph}
                  </p>
                ))}
              </div>

              <blockquote
                className={`pt-3 border-t border-[#E6E2DC] dark:border-[#24313F] font-editorial italic text-base sm:text-lg text-[#7A1C24] dark:text-[#E2858D] rounded-xl -mx-3.5 px-3.5 py-2.5 transition-colors ${
                  narration.activeStoryScene === 2
                    ? 'bg-[#FAF9F6] dark:bg-[#0B1117]'
                    : ''
                }`}
              >
                “{quote}”
              </blockquote>
            </div>
          </div>
        </div>
          <SaduTrimDivider compact />
        </article>
      </ScrollReveal>

      {/* Dedicated Craft-Specific Interactive Mini-Game */}
      <div ref={gameSectionRef} className="scroll-mt-20">
        <ScrollReveal delayMs={80}>
          <CraftMiniGames
            craft={craft}
            lang={lang}
            onLoomTap={onLoomTap}
            onPlayClick={onPlayClick}
            onBadgeEarned={onBadgeEarned}
          />
        </ScrollReveal>
      </div>

      {/* Keep the Ramsa Going: 1-Tap WhatsApp Re-Order + Seasonal Alerts right below the mini-game */}
      <KeepRamsaGoingForm
        lang={lang}
        activeCraft={craft}
        activeCraftTitle={craft.title}
        verifiedMakers={verifiedMakers}
        onPlayClick={onPlayClick}
        onMakerContactClick={onMakerContactClick}
        onWhatsappExternalOpen={onWhatsappExternalOpen}
        onSignupSubmit={onSignupSubmit}
      />
    </div>
  );
};
