import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Bookmark,
  BookmarkCheck,
  CheckCircle2,
  ChevronDown,
  Handshake,
  HelpCircle,
  Loader2,
  Mail,
  Pause,
  Play,
  RotateCcw,
  Send,
  Volume2,
  XCircle,
} from 'lucide-react';
import { CRAFT_HERITAGE_ENRICHMENT, CRAFT_LIST } from '../data/heritageData';
import { UI_COPY, type Lang } from '../i18n/translations';
import type { CraftId, CraftStory, FamilyBusiness, PrivacyConsentMetadata } from '../types';
import { useCraftNarration } from '../hooks/useCraftNarration';
import { isNetworkOffline, useOnlineStatus } from '../hooks/useOnlineStatus';
import { createYouthHelpRequestInFirestore } from '../utils/firestoreDashboard';
import { sanitizeYouthRequesterName, validateStructuredYouthText } from '../utils/youthModeration';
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
  onSignupSubmit,
}) => {
  const copy = UI_COPY[lang];
  const isAr = lang === 'ar';
  const isOnline = useOnlineStatus();
  const BackIcon = isAr ? ArrowRight : ArrowLeft;
  const gameSectionRef = useRef<HTMLDivElement | null>(null);
  const narration = useCraftNarration({ craft, lang, isMuted });

  const title = isAr ? craft.arabicTitle : craft.title;
  const secondaryTitle = isAr ? craft.title : craft.arabicTitle;
  const shortCraftLabel = isAr ? craft.shortLabelAr : craft.shortLabel;
  const zone = isAr ? craft.festivalZoneAr : craft.festivalZone;
  const origin = isAr ? craft.oasisOriginAr : craft.oasisOrigin;
  const makerName = isAr ? craft.makerNameAr : craft.makerName;
  const makerRole = isAr ? craft.makerFamilyRoleAr : craft.makerFamilyRole;
  const lineage = isAr ? craft.generationLineageAr : craft.generationLineage;
  const materials = isAr ? craft.materialsAr : craft.materials;
  const paragraphs = isAr ? craft.storyParagraphsAr : craft.storyParagraphs;
  const quote = isAr ? craft.heritageQuoteAr : craft.heritageQuote;
  const enrichment = CRAFT_HERITAGE_ENRICHMENT[craft.id];

  // Lightweight heritage quiz state (resets per craft)
  const [quizIndex, setQuizIndex] = useState(0);
  const [selectedAnswers, setSelectedAnswers] = useState<Record<string, string>>({});
  const [quizCompleted, setQuizCompleted] = useState(false);

  // Ask a Ramsa Youth Ambassador state (resets per craft)
  const [askOpen, setAskOpen] = useState(false);
  const [askVisitorName, setAskVisitorName] = useState('');
  const [askQuestionText, setAskQuestionText] = useState('');
  const [askSubmitting, setAskSubmitting] = useState(false);
  const [askError, setAskError] = useState<string | null>(null);
  const [askSuccess, setAskSuccess] = useState<string | null>(null);

  useEffect(() => {
    setQuizIndex(0);
    setSelectedAnswers({});
    setQuizCompleted(false);
    setAskOpen(false);
    setAskQuestionText('');
    setAskError(null);
    setAskSuccess(null);
  }, [craft.id]);

  const quizQuestions = enrichment.quiz;
  const currentQuizQ = quizQuestions[quizIndex] ?? quizQuestions[0];
  const currentSelectedId = currentQuizQ ? selectedAnswers[currentQuizQ.id] : undefined;
  const quizCorrectCount = quizQuestions.reduce(
    (sum, q) => sum + (selectedAnswers[q.id] === q.correctOptionId ? 1 : 0),
    0
  );

  const handleSelectQuizOption = (questionId: string, optionId: string) => {
    if (selectedAnswers[questionId]) return;
    onPlayClick();
    setSelectedAnswers((prev) => ({ ...prev, [questionId]: optionId }));
  };

  const handleAdvanceQuiz = () => {
    onPlayClick();
    if (quizIndex + 1 < quizQuestions.length) {
      setQuizIndex((prev) => prev + 1);
    } else {
      setQuizCompleted(true);
    }
  };

  const handleResetQuiz = () => {
    onPlayClick();
    setQuizIndex(0);
    setSelectedAnswers({});
    setQuizCompleted(false);
  };

  const handleSubmitCraftQuestion = async (e: React.FormEvent) => {
    e.preventDefault();
    onPlayClick();
    setAskError(null);
    setAskSuccess(null);

    if (isNetworkOffline() || !isOnline) {
      setAskError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال لإرسال سؤالك إلى سفراء شباب رمسة.'
          : 'You are currently offline. Please reconnect to send a question to Youth Ambassadors.'
      );
      return;
    }

    const validation = validateStructuredYouthText(askQuestionText, 190);
    if (!validation.ok) {
      setAskError(isAr ? validation.reasonAr : validation.reasonEn);
      return;
    }

    const safeName = sanitizeYouthRequesterName(
      askVisitorName,
      isAr ? 'زائر رمسة' : 'Ramsa Visitor'
    );
    const taggedQuestion = `${shortCraftLabel}: ${validation.cleanText}`.slice(0, 240);

    setAskSubmitting(true);
    try {
      const createdId = await createYouthHelpRequestInFirestore({
        category: 'craft-info',
        questionText: taggedQuestion,
        requesterName: safeName,
        language: lang,
      });

      if (!createdId) {
        setAskError(
          isAr
            ? 'تعذر إرسال السؤال حاليًا. يرجى المحاولة مرة أخرى.'
            : 'Unable to submit your question right now. Please try again.'
        );
        return;
      }

      setAskQuestionText('');
      setAskVisitorName('');
      setAskSuccess(
        isAr
          ? `تم إرسال سؤالك عن ${shortCraftLabel} للمراجعة الإشرافية، وسيظهر لسفراء شباب رمسة فور اعتماده!`
          : `Your question about ${shortCraftLabel} has been submitted for moderator review and will appear to Youth Ambassadors once approved!`
      );
    } finally {
      setAskSubmitting(false);
    }
  };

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
            <span className="text-xs font-semibold uppercase tracking-[0.14em] leading-relaxed text-[#9C6631] dark:text-[#D4A36A]">
              {scanMethod === 'camera'
                ? lang === 'ar'
                  ? 'جناح الحرف التقليدية'
                  : 'TRADITIONAL CRAFTS PAVILION'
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

              {/* Enriched Cultural Context & Key Heritage Terms */}
              <div className="pt-4 border-t border-[#E6E2DC] dark:border-[#24313F] space-y-3.5">
                <div className="flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                  <h2 className="text-xs sm:text-sm font-bold uppercase tracking-[0.12em] text-[#9C6631] dark:text-[#D4A36A]">
                    {isAr ? enrichment.contextTitleAr : enrichment.contextTitleEn}
                  </h2>
                </div>
                <p className="text-xs sm:text-sm leading-relaxed text-[#57534E] dark:text-[#EDEAE4]/85">
                  {isAr ? enrichment.culturalContextAr : enrichment.culturalContextEn}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {enrichment.keyTerms.map((term, idx) => (
                    <div
                      key={idx}
                      className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] px-3.5 py-2.5 space-y-0.5"
                    >
                      <p className="text-xs font-bold text-[#7A1C24] dark:text-[#D4A36A]">
                        {isAr ? term.termAr : term.termEn}
                      </p>
                      <p className="text-[11px] sm:text-xs leading-snug text-[#57534E] dark:text-[#9BA8B5]">
                        {isAr ? term.meaningAr : term.meaningEn}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
          <SaduTrimDivider compact />
        </article>
      </ScrollReveal>

      {/* Lightweight Heritage Knowledge Check + Ask a Ramsa Youth Ambassador (Before Mini-Game) */}
      <ScrollReveal delayMs={70}>
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Short Heritage Quiz / Challenge */}
          {currentQuizQ && (
            <section
              aria-label={isAr ? 'اختبر معرفتك التراثية' : 'Heritage Knowledge Check'}
              className="lg:col-span-7 rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5 sm:p-6 space-y-4"
            >
              <div className="flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <HelpCircle className="w-4 h-4 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                  <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#7A1C24] dark:text-[#E2858D] truncate">
                    {isAr ? 'تحدي المعرفة التراثية' : 'Quick Heritage Check'}
                  </h2>
                </div>
                <span className="px-2.5 py-1 rounded-full bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-[11px] font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A] shrink-0">
                  {quizCompleted
                    ? `${quizCorrectCount}/${quizQuestions.length}`
                    : `${quizIndex + 1}/${quizQuestions.length}`}
                </span>
              </div>

              {quizCompleted ? (
                <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#1E4632]/30 dark:border-[#7CD4A6]/35 p-4 space-y-3">
                  <div className="flex items-center gap-2 text-sm font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                    <CheckCircle2 className="w-4 h-4 shrink-0" />
                    <span>
                      {isAr
                        ? `أحسنت! نتيجتك ${quizCorrectCount} من ${quizQuestions.length} في معرفة ${shortCraftLabel}.`
                        : `Well done! You scored ${quizCorrectCount}/${quizQuestions.length} on ${shortCraftLabel}.`}
                    </span>
                  </div>
                  <p className="text-xs text-[#57534E] dark:text-[#9BA8B5]">
                    {isAr
                      ? 'أنت جاهز الآن لتجربة الورشة التفاعلية المصغّرة بالأسفل وكسب وسام الحرفة!'
                      : 'You are ready for the interactive craft workshop below to earn this heritage badge.'}
                  </p>
                  <button
                    type="button"
                    onClick={handleResetQuiz}
                    className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] inline-flex items-center gap-1.5 ramsa-btn-tactile cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'إعادة التحدي' : 'Retake Quick Check'}</span>
                  </button>
                </div>
              ) : (
                <div className="space-y-3">
                  <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] leading-snug">
                    {isAr ? currentQuizQ.questionAr : currentQuizQ.questionEn}
                  </p>
                  <div className="space-y-2">
                    {currentQuizQ.options.map((opt) => {
                      const isPicked = currentSelectedId === opt.id;
                      const isCorrect = opt.id === currentQuizQ.correctOptionId;
                      const hasAnswered = Boolean(currentSelectedId);
                      let btnStyle =
                        'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A]';
                      if (hasAnswered && isCorrect) {
                        btnStyle =
                          'bg-[#1E4632]/12 dark:bg-[#7CD4A6]/15 border-[#1E4632] dark:border-[#7CD4A6] text-[#1E4632] dark:text-[#7CD4A6] font-semibold';
                      } else if (hasAnswered && isPicked && !isCorrect) {
                        btnStyle =
                          'bg-[#7A1C24]/10 dark:bg-[#e56b55]/15 border-[#7A1C24] dark:border-[#e56b55] text-[#7A1C24] dark:text-[#e56b55]';
                      }

                      return (
                        <button
                          key={opt.id}
                          type="button"
                          disabled={hasAnswered}
                          onClick={() => handleSelectQuizOption(currentQuizQ.id, opt.id)}
                          className={`w-full min-h-[42px] px-3.5 py-2.5 rounded-xl border text-start text-xs sm:text-sm flex items-center justify-between gap-2 transition-colors ${btnStyle} ${
                            hasAnswered ? 'cursor-default' : 'cursor-pointer'
                          }`}
                        >
                          <span>{isAr ? opt.labelAr : opt.labelEn}</span>
                          {hasAnswered && isCorrect && (
                            <CheckCircle2 className="w-4 h-4 shrink-0" />
                          )}
                          {hasAnswered && isPicked && !isCorrect && (
                            <XCircle className="w-4 h-4 shrink-0" />
                          )}
                        </button>
                      );
                    })}
                  </div>

                  {currentSelectedId && (
                    <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                        {isAr ? currentQuizQ.explanationAr : currentQuizQ.explanationEn}
                      </p>
                      <button
                        type="button"
                        onClick={handleAdvanceQuiz}
                        className="shrink-0 min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold hover:opacity-95 ramsa-btn-tactile cursor-pointer"
                      >
                        {quizIndex + 1 < quizQuestions.length
                          ? isAr
                            ? 'السؤال التالي'
                            : 'Next Question'
                          : isAr
                            ? 'عرض النتيجة'
                            : 'See Result'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>
          )}

          {/* Ask a Ramsa Youth Ambassador Tied to This Craft */}
          <section
            aria-label={isAr ? 'اسأل سفير شباب رمسة' : 'Ask a Ramsa Youth Ambassador'}
            className="lg:col-span-5 rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5 sm:p-6 space-y-4"
          >
            <div className="space-y-1.5">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                {isAr ? 'توجيه شباب الظفرة' : 'YOUTH AMBASSADOR Q&A'}
              </p>
              <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
                {isAr ? 'هل لديك سؤال عن هذه الحرفة؟' : 'Curious about this craft?'}
              </h2>
              <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                {isAr
                  ? `أرسل استفسارًا حول ${shortCraftLabel} ليراجعه المشرف ويجيب عليه سفراء شباب رمسة.`
                  : `Send a question about ${shortCraftLabel} for moderator review—our Ramsa Youth Ambassadors will answer in the community Q&A.`}
              </p>
            </div>

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setAskOpen((prev) => !prev);
              }}
              aria-expanded={askOpen}
              className="w-full min-h-[44px] px-4 py-2.5 rounded-xl bg-[#7A1C24] dark:bg-[#e56b55] text-white dark:text-[#fffaf5] text-xs sm:text-sm font-semibold inline-flex items-center justify-between gap-2 hover:opacity-95 ramsa-btn-tactile cursor-pointer"
            >
              <span className="inline-flex items-center gap-2 min-w-0">
                <Handshake className="w-4 h-4 shrink-0" />
                <span className="truncate">
                  {isAr ? 'اسأل سفير شباب رمسة' : 'Ask a Ramsa Youth Ambassador'}
                </span>
              </span>
              <ChevronDown
                className={`w-4 h-4 shrink-0 transition-transform duration-200 ${
                  askOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {askOpen && (
              <form onSubmit={handleSubmitCraftQuestion} className="space-y-3 pt-1">
                <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                  <span>{isAr ? 'الموضوع:' : 'Topic:'}</span>
                  <span>{shortCraftLabel}</span>
                </div>

                <div>
                  <label htmlFor={`craft-ask-name-${craft.id}`} className="sr-only">
                    {isAr ? 'اسمك الأول (اختياري)' : 'First name (optional)'}
                  </label>
                  <input
                    id={`craft-ask-name-${craft.id}`}
                    type="text"
                    maxLength={32}
                    value={askVisitorName}
                    onChange={(e) => setAskVisitorName(e.target.value)}
                    placeholder={isAr ? 'اسمك الأول (اختياري)' : 'First name (optional)'}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-xs sm:text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#7A1C24]"
                  />
                </div>

                <div>
                  <label htmlFor={`craft-ask-q-${craft.id}`} className="sr-only">
                    {isAr ? `سؤالك عن ${shortCraftLabel}` : `Your question about ${shortCraftLabel}`}
                  </label>
                  <textarea
                    id={`craft-ask-q-${craft.id}`}
                    rows={3}
                    maxLength={190}
                    value={askQuestionText}
                    onChange={(e) => setAskQuestionText(e.target.value)}
                    placeholder={
                      isAr
                        ? `اكتب سؤالك عن ${shortCraftLabel} (بدون روابط أو أرقام هواتف)...`
                        : `Ask about ${shortCraftLabel} tools, history, or where to see it at the Souq...`
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-xs sm:text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#7A1C24] resize-none"
                    required
                  />
                </div>

                <button
                  type="submit"
                  disabled={askSubmitting}
                  className="w-full min-h-[42px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-55 ramsa-btn-tactile cursor-pointer"
                >
                  {askSubmitting ? (
                    <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  ) : (
                    <Send className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>{isAr ? 'إرسال للمراجعة' : 'Submit Question'}</span>
                </button>

                {askError && (
                  <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#7F1D1D] rounded-xl px-3 py-2">
                    {askError}
                  </p>
                )}

                {askSuccess && (
                  <p className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/12 border border-[#1E4632]/30 rounded-xl px-3 py-2 flex items-start gap-1.5">
                    <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{askSuccess}</span>
                  </p>
                )}
              </form>
            )}
          </section>
        </div>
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
        onSignupSubmit={onSignupSubmit}
      />
    </div>
  );
};
