import React, { useEffect, useRef, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flag,
  Heart,
  Loader2,
  MapPin,
  MessageSquareHeart,
  Mic,
  MicOff,
  Send,
  ShieldCheck,
  Sparkles,
  Square,
  X,
} from 'lucide-react';
import { AL_DHAFRA_TOWN_AR } from '../data/heritageData';
import { UI_COPY, type Lang } from '../i18n/translations';
import {
  RAMSA_PRIVACY_POLICY_VERSION,
  type CraftId,
  type HeritageMemory,
  type MemoryCraftTag,
} from '../types';
import {
  createApprovedMemoryInFirestore,
  incrementMemoryHeartInFirestore,
  reportMemoryInFirestore,
  subscribeToApprovedMemories,
} from '../utils/firestoreDashboard';
import {
  loadHeartedMemoryIds,
  loadReportedMemoryIds,
  markMemoryHearted,
  markMemoryReported,
} from '../utils/localProgress';
import { PrivacyConsentCheckbox } from './PrivacyConsentCheckbox';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import { CraftBadgeArtwork, DatePalmAccent, SaduTrimDivider } from './SaduTrimDivider';
import { ScrollReveal } from './ScrollReveal';
import { isNetworkOffline, useOnlineStatus } from '../hooks/useOnlineStatus';

interface MemoryLaneSectionProps {
  lang: Lang;
  onPlayClick: () => void;
  onPlayConfirm: () => void;
  onBackToVisitor: () => void;
}

const STARTER_PROMPTS = [
  {
    id: 'grandparent-craft',
    en: 'A craft my grandmother or grandfather used to make...',
    ar: 'حرفة كان يصنعها جدي أو جدتي...',
  },
  {
    id: 'souq-memory',
    en: 'My favorite memory visiting a traditional souq in Al Dhafra...',
    ar: 'أجمل ذكرى لي عند زيارة سوق شعبي في الظفرة...',
  },
  {
    id: 'ramsa-word',
    en: "A traditional saying or 'Ramsa' word I never want forgotten...",
    ar: 'مثل شعبي أو كلمة من رمستنا لا أريد لها أن تُنسى...',
  },
] as const;

const CRAFT_TAG_TO_BADGE: Record<MemoryCraftTag, CraftId> = {
  'Al-Sadu': 'al-sadu',
  Khoos: 'khoos',
  'Arabic Coffee': 'dallah',
  'Liwa Dates': 'liwa-dates',
  Tallie: 'tallie',
  'Al-Mandoos': 'al-mandoos',
  'Bukhoor & Mabkhara': 'bukhoor',
  'General Heritage': 'al-sadu',
};

const CRAFT_TAG_LABELS: Record<MemoryCraftTag, { en: string; ar: string }> = {
  'Al-Sadu': { en: 'Al-Sadu Weaving', ar: 'نسيج السدو' },
  Khoos: { en: 'Khoos Palm Craft', ar: 'سف الخوص' },
  'Arabic Coffee': { en: 'Arabic Coffee & Dallah', ar: 'القهوة والدلة' },
  'Liwa Dates': { en: 'Liwa Dates & Harvest', ar: 'تمور ليوا والمقيظ' },
  Tallie: { en: 'Tallie Embroidery', ar: 'تطريز التلي' },
  'Al-Mandoos': { en: 'Al-Mandoos Chest', ar: 'المندوس التراثي' },
  'Bukhoor & Mabkhara': { en: 'Bukhoor & Mabkhara', ar: 'البخور والمبخرة' },
  'General Heritage': { en: 'Al Dhafra Heritage', ar: 'تراث الظفرة' },
};

const UAE_EMIRATES = [
  { en: 'Abu Dhabi (Al Dhafra Region)', ar: 'أبوظبي (منطقة الظفرة)' },
  { en: 'Abu Dhabi', ar: 'أبوظبي' },
  { en: 'Dubai', ar: 'دبي' },
  { en: 'Sharjah', ar: 'الشارقة' },
  { en: 'Ajman', ar: 'عجمان' },
  { en: 'Umm Al Quwain', ar: 'أم القيوين' },
  { en: 'Ras Al Khaimah', ar: 'رأس الخيمة' },
  { en: 'Fujairah', ar: 'الفجيرة' },
] as const;

const UAE_EMIRATE_AR: Record<string, string> = Object.fromEntries(
  UAE_EMIRATES.map((item) => [item.en, item.ar])
);

type DictationLang = 'ar-AE' | 'en-US';

interface SpeechRecognitionAlternativeLike {
  transcript: string;
}

interface SpeechRecognitionResultLike {
  readonly isFinal: boolean;
  readonly length: number;
  [index: number]: SpeechRecognitionAlternativeLike;
}

interface SpeechRecognitionResultListLike {
  readonly length: number;
  [index: number]: SpeechRecognitionResultLike;
}

interface SpeechRecognitionEventLike {
  readonly resultIndex: number;
  readonly results: SpeechRecognitionResultListLike;
}

interface SpeechRecognitionErrorEventLike {
  readonly error?: string;
}

interface SpeechRecognitionInstanceLike {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onresult: ((event: SpeechRecognitionEventLike) => void) | null;
  onerror: ((event: SpeechRecognitionErrorEventLike) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

type SpeechRecognitionCtorLike = new () => SpeechRecognitionInstanceLike;

function getSpeechRecognitionCtor(): SpeechRecognitionCtorLike | null {
  if (typeof window === 'undefined') return null;
  const win = window as unknown as {
    SpeechRecognition?: SpeechRecognitionCtorLike;
    webkitSpeechRecognition?: SpeechRecognitionCtorLike;
  };
  return win.SpeechRecognition || win.webkitSpeechRecognition || null;
}

function joinTranscriptParts(base: string, spoken: string): string {
  const cleanSpoken = spoken.trim();
  if (!cleanSpoken) return base.slice(0, 900);
  if (!base.trim()) return cleanSpoken.slice(0, 900);
  const separator = /\s$/.test(base) ? '' : ' ';
  return `${base}${separator}${cleanSpoken}`.slice(0, 900);
}

function formatMemoryDate(iso: string, lang: Lang): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) {
    return lang === 'ar' ? 'حديثًا' : 'Recently';
  }
  return date.toLocaleDateString(lang === 'ar' ? 'ar-AE' : 'en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

export const MemoryLaneSection: React.FC<MemoryLaneSectionProps> = ({
  lang,
  onPlayClick,
  onPlayConfirm,
  onBackToVisitor,
}) => {
  const copy = UI_COPY[lang];
  const isOnline = useOnlineStatus();
  const [liveMemories, setLiveMemories] = useState<HeritageMemory[] | null>(null);
  const [authorName, setAuthorName] = useState('');
  const [town, setTown] = useState<string>(UAE_EMIRATES[0].en);
  const [memoryText, setMemoryText] = useState('');
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [moderationWarning, setModerationWarning] = useState<string | null>(null);
  const [publishNotice, setPublishNotice] = useState<string | null>(null);

  const [speechSupported] = useState<boolean>(() => Boolean(getSpeechRecognitionCtor()));
  const [dictationLang, setDictationLang] = useState<DictationLang>(() =>
    lang === 'ar' ? 'ar-AE' : 'en-US'
  );
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [dictationNotice, setDictationNotice] = useState<string | null>(null);

  const [heartedIds, setHeartedIds] = useState<string[]>(() => loadHeartedMemoryIds());
  const [reportedIds, setReportedIds] = useState<string[]>(() => loadReportedMemoryIds());
  const [liveHeartPendingIds, setLiveHeartPendingIds] = useState<Record<string, boolean>>({});
  const [confirmReportId, setConfirmReportId] = useState<string | null>(null);
  const [reportingId, setReportingId] = useState<string | null>(null);
  const [reportFeedbackById, setReportFeedbackById] = useState<Record<string, string>>({});

  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const recognitionRef = useRef<SpeechRecognitionInstanceLike | null>(null);
  const dictationBaseTextRef = useRef('');
  const finalTranscriptRef = useRef('');
  const memoryTextRef = useRef(memoryText);
  memoryTextRef.current = memoryText;

  useEffect(() => {
    if (!isOnline || isNetworkOffline()) return;
    const unsubscribe = subscribeToApprovedMemories((items) => {
      setLiveMemories(items);
    });
    return () => {
      unsubscribe();
    };
  }, [isOnline]);

  useEffect(() => {
    if (!isListening) {
      setDictationLang(lang === 'ar' ? 'ar-AE' : 'en-US');
    }
  }, [lang, isListening]);

  useEffect(() => {
    return () => {
      try {
        recognitionRef.current?.abort();
      } catch {
        // Ignore cleanup error
      }
      recognitionRef.current = null;
    };
  }, []);

  const stopDictation = () => {
    const active = recognitionRef.current;
    recognitionRef.current = null;
    setIsListening(false);
    setInterimText('');
    if (active) {
      try {
        active.stop();
      } catch {
        // Ignore stop error if already ended
      }
    }
  };

  const startDictation = (overrideLang?: DictationLang) => {
    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) return;

    onPlayClick();
    setDictationNotice(null);
    setModerationWarning(null);
    setPublishNotice(null);

    if (recognitionRef.current) {
      try {
        recognitionRef.current.abort();
      } catch {
        // Ignore abort error
      }
      recognitionRef.current = null;
    }

    const activeDictationLang = overrideLang || dictationLang;

    try {
      const recognition = new Ctor();
      recognition.lang = activeDictationLang;
      recognition.continuous = true;
      recognition.interimResults = true;

      dictationBaseTextRef.current = memoryTextRef.current;
      finalTranscriptRef.current = '';
      setInterimText('');
      setIsListening(true);

      recognition.onresult = (event) => {
        let finalized = '';
        let interim = '';
        for (let i = 0; i < event.results.length; i += 1) {
          const result = event.results[i];
          const transcript = result?.[0]?.transcript || '';
          if (result.isFinal) {
            finalized += `${transcript} `;
          } else {
            interim += transcript;
          }
        }
        finalTranscriptRef.current = finalized.trim();
        const combinedSpoken = `${finalTranscriptRef.current} ${interim.trim()}`.trim();
        setInterimText(interim.trim());
        setMemoryText(joinTranscriptParts(dictationBaseTextRef.current, combinedSpoken));
      };

      recognition.onerror = (event) => {
        const code = event?.error || '';
        if (code === 'not-allowed' || code === 'service-not-allowed') {
          setDictationNotice(
            lang === 'ar'
              ? 'يرجى السماح بالوصول إلى الميكروفون في المتصفح لاستخدام الإملاء الصوتي.'
              : 'Please allow microphone access in your browser settings to use voice dictation.'
          );
        } else if (code && code !== 'aborted' && code !== 'no-speech') {
          setDictationNotice(
            lang === 'ar'
              ? 'تعذر إتمام الإملاء الصوتي الآن. يمكنك المتابعة بالكتابة مباشرة.'
              : 'Voice dictation paused unexpectedly. You can continue typing your memory directly.'
          );
        }
        setIsListening(false);
        setInterimText('');
        recognitionRef.current = null;
      };

      recognition.onend = () => {
        setIsListening(false);
        setInterimText('');
        if (finalTranscriptRef.current) {
          setMemoryText(
            joinTranscriptParts(dictationBaseTextRef.current, finalTranscriptRef.current)
          );
        }
        recognitionRef.current = null;
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch {
      setIsListening(false);
      setInterimText('');
      recognitionRef.current = null;
      setDictationNotice(
        lang === 'ar'
          ? 'الإملاء الصوتي غير متاح داخل هذا المتصفح أو الإطار.'
          : 'Voice dictation is not available in this browser or preview window.'
      );
    }
  };

  const handleToggleDictation = () => {
    if (isListening) {
      onPlayClick();
      stopDictation();
    } else {
      startDictation();
    }
  };

  const handleSelectDictationLang = (nextLang: DictationLang) => {
    onPlayClick();
    setDictationLang(nextLang);
    if (isListening) {
      stopDictation();
      window.setTimeout(() => {
        startDictation(nextLang);
      }, 120);
    }
  };

  const isLoadingFeed = liveMemories === null;
  const displayedMemories: HeritageMemory[] = (liveMemories || []).filter(
    (m) => m.approved && m.reports < 3
  );

  const handleApplyStarterPrompt = (promptText: string) => {
    if (isListening) stopDictation();
    onPlayClick();
    setModerationWarning(null);
    setPublishNotice(null);

    setMemoryText((prev) => {
      const trimmed = prev.trim();
      const isExistingStarter = STARTER_PROMPTS.some(
        (p) => p.en === trimmed || p.ar === trimmed
      );
      if (!trimmed || isExistingStarter) {
        return `${promptText} `;
      }
      return `${prev.trimEnd()}\n${promptText} `;
    });

    window.setTimeout(() => {
      const el = textareaRef.current;
      if (el) {
        el.focus();
        const len = el.value.length;
        el.setSelectionRange(len, len);
      }
    }, 20);
  };

  const handleSubmitMemory = async (e: React.FormEvent) => {
    e.preventDefault();
    if (isSubmitting) return;
    if (isListening) stopDictation();

    onPlayClick();
    setModerationWarning(null);
    setPublishNotice(null);

    const trimmedText = memoryText.trim();
    if (trimmedText.length < 8) {
      setModerationWarning(
        lang === 'ar'
          ? 'يرجى كتابة ذكرى تراثية أو مثل شعبي بجملة واضحة قبل الإرسال.'
          : 'Please write a short sentence sharing your heritage memory or traditional saying before submitting.'
      );
      return;
    }

    if (!privacyAgreed) {
      setModerationWarning(
        lang === 'ar'
          ? 'يرجى قراءة سياسة الخصوصية والموافقة عليها قبل الإرسال.'
          : 'Please read and agree to Ramsa’s Privacy Policy before submitting.'
      );
      return;
    }

    if (isNetworkOffline() || !isOnline) {
      setModerationWarning(
        lang === 'ar'
          ? 'أنت غير متصل بالإنترنت حاليًا. مسودتك ما زالت محفوظة أدناه — يرجى الاتصال بالإنترنت لإرسال الذكرى.'
          : 'You are currently offline. Your draft remains safe below — please reconnect to publish your memory.'
      );
      return;
    }

    setIsSubmitting(true);
    try {
      const res = await fetch('/api/moderate-memory', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          authorName: authorName.trim(),
          text: trimmedText,
          uiLang: lang,
        }),
      });

      const data = (await res.json().catch(() => null)) as {
        approved?: boolean;
        language?: 'ar' | 'en';
        craftTag?: MemoryCraftTag;
        rewriteHint?: string;
      } | null;

      // Fail-closed: only persist to Firestore when explicit boolean approved === true is returned
      if (!res.ok || !data || data.approved !== true) {
        setModerationWarning(
          data?.rewriteHint?.trim() ||
            (lang === 'ar'
              ? 'تعذر نشر هذه المشاركة وفق إرشادات الاحترام والخصوصية. مسودتك محفوظة—يرجى استخدام الاسم الأول أو الكنية فقط دون بيانات شخصية أو ألفاظ غير مناسبة.'
              : 'Your draft could not be published under our respect and privacy guidelines. Your text is preserved below—please use only a first name or respectful nickname and omit personal details or inappropriate content.')
        );
        return;
      }

      const defaultAuthor =
        lang === 'ar' ? 'زائر أو من كبار السن' : 'Anonymous Elder / Visitor';

      const createdId = await createApprovedMemoryInFirestore({
        authorName: authorName.trim() || defaultAuthor,
        town,
        craftTag: data.craftTag || 'General Heritage',
        language: data.language === 'ar' ? 'ar' : 'en',
        text: trimmedText,
        privacyConsent: true,
        privacyPolicyVersion: RAMSA_PRIVACY_POLICY_VERSION,
        consentTimestamp: new Date().toISOString(),
        consentLanguage: lang,
      });

      if (!createdId) {
        setModerationWarning(
          lang === 'ar'
            ? 'تمت الموافقة على مشاركتك، لكن تعذر الاتصال بقاعدة البيانات الآن. مسودتك محفوظة، يرجى المحاولة مرة أخرى.'
            : 'Your memory passed the heritage safety check, but we could not reach the community archive right now. Please keep your draft and try again.'
        );
        return;
      }

      onPlayConfirm();
      setMemoryText('');
      setPrivacyAgreed(false);
      setModerationWarning(null);
      setPublishNotice(
        lang === 'ar'
          ? 'تم حفظ ذكراك بنجاح وإضافتها إلى ممر الذكريات التراثي.'
          : 'Your heritage memory has been respectfully preserved on Memory Lane.'
      );
    } catch {
      // Fail closed on network failure — keep draft intact
      setModerationWarning(
        lang === 'ar'
          ? 'تعذر إجراء فحص السلامة الذكي الآن، ولم يتم نشر المشاركة. مسودتك ما زالت محفوظة في المربع أدناه.'
          : 'Unable to reach our heritage safety gatekeeper right now, so nothing was saved. Your draft remains safe below—please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleHeartMemory = async (memory: HeritageMemory) => {
    if (heartedIds.includes(memory.id) || liveHeartPendingIds[memory.id]) return;

    onPlayConfirm();
    const updated = markMemoryHearted(memory.id);
    setHeartedIds(updated);

    if (isNetworkOffline() || !isOnline) {
      return;
    }

    setLiveHeartPendingIds((prev) => ({ ...prev, [memory.id]: true }));
    await incrementMemoryHeartInFirestore(memory.id);
    setLiveHeartPendingIds((prev) => {
      const next = { ...prev };
      delete next[memory.id];
      return next;
    });
  };

  const handleConfirmReport = async (memory: HeritageMemory) => {
    if (reportedIds.includes(memory.id) || reportingId === memory.id) return;

    onPlayClick();
    if (isNetworkOffline() || !isOnline) {
      setConfirmReportId(null);
      setReportFeedbackById((prev) => ({
        ...prev,
        [memory.id]:
          lang === 'ar'
            ? 'أنت غير متصل بالإنترنت — يلزم الاتصال لإرسال البلاغ.'
            : 'Offline — please reconnect to submit a report.',
      }));
      return;
    }
    setReportingId(memory.id);

    const updatedReports = markMemoryReported(memory.id);
    setReportedIds(updatedReports);
    setConfirmReportId(null);

    const result = await reportMemoryInFirestore(memory.id);
    setReportingId(null);

    if (result.ok) {
      setReportFeedbackById((prev) => ({
        ...prev,
        [memory.id]: result.hidden
          ? lang === 'ar'
            ? 'تمت إزالة الذكرى تلقائيًا لمراجعتها.'
            : 'Memory hidden for community review.'
          : lang === 'ar'
            ? 'شكرًا لمساهمتك في الحفاظ على ممر الذكريات.'
            : 'Reported — thank you for keeping Memory Lane respectful.',
      }));
    }
  };

  return (
    <div id="memory-lane-section" className="space-y-8">
      {/* Dedicated Page Header Summary Card (matching My Badges & Ramsa Insights) */}
      <section className="animate-hero-enter relative rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden">
        <DatePalmAccent className="hidden sm:block absolute top-1 right-2 w-32 h-32 opacity-45" flip />

        <div className="relative p-5 sm:p-8 flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
              <MessageSquareHeart className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'أرشيف المجتمع التراثي · ممر الذكريات'
                  : 'AL DHAFRA LIVING ARCHIVE · MEMORY LANE'}
              </span>
            </p>
            <h1
              id="memory-lane-heading"
              className="font-editorial text-3xl sm:text-4xl font-bold text-[#7A1C24] dark:text-[#E2858D]"
            >
              {lang === 'ar'
                ? 'ممر الذكريات — احفظ حكاية أو كلمة من رمستنا'
                : 'Memory Lane'}
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
              {lang === 'ar'
                ? 'شارك ذكرى طيبة عن حرفة الأجداد، أو سوق الظفرة الشعبي، أو مثلٍ إماراتي أصيل لا تريد له أن يُنسى. تُراجع كل مشاركة آليًا للحفاظ على فضاء عائلي محترم يليق بكبار السن والأطفال.'
                : 'Preserve a family story about an ancestral craft, a traditional Al Dhafra souq visit, or an Emirati Ramsa saying worth passing down. Every entry passes an AI privacy & respect check.'}
            </p>
            <p className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] pt-1 inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'مراجعة ذكية لسلامة المحتوى والخصوصية'
                  : 'AI-Verified Family-Safe & Privacy Protected'}
              </span>
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <div className="px-4 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] flex items-center gap-2">
              <MessageSquareHeart className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A]" />
              <span className="text-sm font-bold tabular-nums text-[#1C1917] dark:text-[#EDEAE4]">
                {displayedMemories.length}
              </span>
              <span className="text-xs text-[#57534E] dark:text-[#9BA8B5]">
                {lang === 'ar' ? 'ذكريات موثقة' : 'Preserved'}
              </span>
            </div>

            <button
              type="button"
              onClick={onBackToVisitor}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold hover:opacity-95 cursor-pointer"
            >
              {copy.backVisitorBtn}
            </button>
          </div>
        </div>
        <SaduTrimDivider compact />
      </section>

      {/* Submission Card */}
      <section
        aria-labelledby="memory-lane-form-heading"
        className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5 sm:p-7 space-y-5"
      >
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'أضف مشاركتك التراثية' : 'SHARE A HERITAGE MEMORY'}
          </p>
          <h2
            id="memory-lane-form-heading"
            className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-0.5"
          >
            {lang === 'ar'
              ? 'اكتب حكاية عن حرفة أو كلمة من رمستنا'
              : 'Preserve a Family Story or Ramsa Saying'}
          </h2>
        </div>

        <form
          onSubmit={handleSubmitMemory}
          className="rounded-2xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-6 space-y-4"
        >
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div className="space-y-1.5">
              <label
                htmlFor="memory-lane-author"
                className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
              >
                {lang === 'ar'
                  ? 'الاسم الأول أو الكنية فقط — دون الاسم الكامل (اختياري)'
                  : 'First Name or Respectful Nickname — No Full Names (Optional)'}
              </label>
              <input
                id="memory-lane-author"
                type="text"
                maxLength={50}
                value={authorName}
                onChange={(e) => {
                  setAuthorName(e.target.value);
                  if (moderationWarning) setModerationWarning(null);
                }}
                placeholder={
                  lang === 'ar' ? 'مثال: أم راشد أو سالم' : 'e.g., Umm Rashid or Salem'
                }
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-sm text-[#1C1917] dark:text-[#EDEAE4] placeholder:text-[#57534E]/60 dark:placeholder:text-[#9BA8B5]/60 focus:outline-2 focus:outline-[#1E4632]"
              />
            </div>

            <div className="space-y-1.5">
              <label
                htmlFor="memory-lane-town"
                className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
              >
                {lang === 'ar' ? 'الإمارة' : 'Emirate'}
              </label>
              <select
                id="memory-lane-town"
                value={town}
                onChange={(e) => setTown(e.target.value)}
                className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-2 focus:outline-[#1E4632]"
              >
                {UAE_EMIRATES.map((emirate) => (
                  <option key={emirate.en} value={emirate.en}>
                    {lang === 'ar' ? emirate.ar : emirate.en}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* 3 Tappable Bilingual Starter Prompt Chips */}
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>
                {lang === 'ar'
                  ? 'بدايات مقترحة — اضغط لتبدأ ذكراك:'
                  : 'Starter prompts — tap to begin your memory:'}
              </span>
            </p>
            <div className="flex flex-wrap gap-2">
              {STARTER_PROMPTS.map((prompt) => {
                const label = lang === 'ar' ? prompt.ar : prompt.en;
                return (
                  <button
                    key={prompt.id}
                    type="button"
                    onClick={() => handleApplyStarterPrompt(label)}
                    className="ramsa-btn-tactile text-start px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#9C6631] dark:hover:border-[#D4A36A] text-xs font-medium text-[#1C1917] dark:text-[#EDEAE4] transition-colors cursor-pointer"
                  >
                    {label}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Memory Textarea + Bilingual Speech-to-Text Dictation Bar */}
          <div className="space-y-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="memory-lane-text"
                className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
              >
                {lang === 'ar' ? 'ذكراك التراثية أو كلمتك الشعبية' : 'Your Heritage Memory or Saying'}
              </label>
              <span className="text-[11px] tabular-nums text-[#57534E] dark:text-[#9BA8B5]">
                {memoryText.length} / 900
              </span>
            </div>

            <div className="rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] focus-within:outline-2 focus-within:outline-[#1E4632] overflow-hidden">
              <textarea
                id="memory-lane-text"
                ref={textareaRef}
                dir="auto"
                rows={4}
                maxLength={900}
                value={memoryText}
                onChange={(e) => {
                  if (isListening) stopDictation();
                  setMemoryText(e.target.value);
                  if (moderationWarning) setModerationWarning(null);
                  if (publishNotice) setPublishNotice(null);
                }}
                placeholder={
                  lang === 'ar'
                    ? 'اكتب هنا أو اضغط على الميكروفون للتحدث بذكرى عائلية عن التراث الإماراتي، دون وضع أرقام هواتف أو حسابات تواصل أو أسماء كاملة...'
                    : 'Type or tap the mic to dictate a warm memory about Emirati crafts, heritage, or traditional Ramsa words—without full names, phone numbers, or personal details...'
                }
                className="w-full px-3.5 py-2.5 bg-transparent text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4] placeholder:text-[#57534E]/60 dark:placeholder:text-[#9BA8B5]/60 focus:outline-none resize-y"
              />

              {/* Compact Dictation Toolbar Inside Textarea Container */}
              <div className="px-3 py-2 border-t border-[#E6E2DC]/80 dark:border-[#24313F] bg-[#FAF9F6]/70 dark:bg-[#0B1117]/60 flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-[11px] text-[#57534E] dark:text-[#9BA8B5] min-w-0">
                  {isListening ? (
                    <span className="inline-flex items-center gap-1.5 font-semibold text-[#7A1C24] dark:text-[#E2858D]">
                      <span className="w-2 h-2 rounded-full bg-[#7A1C24] dark:bg-[#E2858D] animate-pulse shrink-0" />
                      <span>
                        {dictationLang === 'ar-AE'
                          ? lang === 'ar'
                            ? 'جارٍ الاستماع باللهجة/العربية...'
                            : 'Listening in Arabic (ar-AE)...'
                          : lang === 'ar'
                            ? 'جارٍ الاستماع بالإنجليزية...'
                            : 'Listening in English (en-US)...'}
                      </span>
                      {interimText && (
                        <span dir="auto" className="font-normal opacity-80 truncate max-w-[180px] sm:max-w-[260px]">
                          “{interimText}”
                        </span>
                      )}
                    </span>
                  ) : (
                    <span>
                      {speechSupported
                        ? lang === 'ar'
                          ? 'يمكنك التحدث بالميكروفون بالعربية أو الإنجليزية ثم تعديل النص قبل النشر'
                          : 'Speak hands-free in Arabic or English, then edit before sharing'
                        : lang === 'ar'
                          ? 'الإملاء الصوتي يتطلب متصفحًا داعمًا للميكروفون'
                          : 'Voice dictation unavailable in this browser/preview'}
                    </span>
                  )}
                </div>

                <div className="flex items-center gap-1.5 shrink-0">
                  {speechSupported ? (
                    <>
                      <div
                        role="group"
                        aria-label={lang === 'ar' ? 'لغة الإملاء الصوتي' : 'Voice dictation language'}
                        className="inline-flex rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] p-0.5"
                      >
                        <button
                          type="button"
                          onClick={() => handleSelectDictationLang('ar-AE')}
                          aria-pressed={dictationLang === 'ar-AE'}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                            dictationLang === 'ar-AE'
                              ? 'bg-[#1E4632] dark:bg-[#266346] text-white'
                              : 'text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4]'
                          }`}
                        >
                          عربي
                        </button>
                        <button
                          type="button"
                          onClick={() => handleSelectDictationLang('en-US')}
                          aria-pressed={dictationLang === 'en-US'}
                          className={`px-2 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                            dictationLang === 'en-US'
                              ? 'bg-[#1E4632] dark:bg-[#266346] text-white'
                              : 'text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4]'
                          }`}
                        >
                          EN
                        </button>
                      </div>

                      <button
                        type="button"
                        onClick={handleToggleDictation}
                        aria-pressed={isListening}
                        aria-label={
                          isListening
                            ? lang === 'ar'
                              ? 'إيقاف الإملاء الصوتي'
                              : 'Stop voice dictation'
                            : lang === 'ar'
                              ? 'بدء الإملاء الصوتي بالميكروفون'
                              : 'Start voice dictation'
                        }
                        className={`ramsa-btn-tactile min-h-[34px] px-3 py-1 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                          isListening
                            ? 'bg-[#7A1C24] dark:bg-[#A33640] text-white animate-pulse'
                            : 'border border-[#9C6631]/45 dark:border-[#D4A36A]/45 bg-[#FFFFFF] dark:bg-[#131B24] text-[#7A1C24] dark:text-[#E2858D] hover:border-[#7A1C24] dark:hover:border-[#E2858D]'
                        }`}
                      >
                        {isListening ? (
                          <>
                            <Square className="w-3 h-3 fill-current shrink-0" />
                            <span>{lang === 'ar' ? 'إيقاف' : 'Stop'}</span>
                          </>
                        ) : (
                          <>
                            <Mic className="w-3.5 h-3.5 shrink-0" />
                            <span>{lang === 'ar' ? 'تحدث الآن' : 'Dictate'}</span>
                          </>
                        )}
                      </button>
                    </>
                  ) : (
                    <button
                      type="button"
                      disabled
                      title={
                        lang === 'ar'
                          ? 'الإملاء الصوتي غير مدعوم في هذا المتصفح أو الإطار'
                          : 'Voice dictation is not supported in this browser or iframe preview'
                      }
                      className="min-h-[32px] px-2.5 py-1 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF]/60 dark:bg-[#131B24]/60 text-[11px] font-medium text-[#57534E]/70 dark:text-[#9BA8B5]/70 inline-flex items-center gap-1.5 cursor-not-allowed"
                    >
                      <MicOff className="w-3.5 h-3.5 shrink-0" />
                      <span>{lang === 'ar' ? 'الإملاء غير مدعوم' : 'Mic Unsupported'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>

            {dictationNotice && (
              <p className="text-xs text-[#9C6631] dark:text-[#D4A36A] font-medium">
                {dictationNotice}
              </p>
            )}
          </div>

          {/* Inline Moderation Warning (Fail-Closed, preserves user draft & name) */}
          {moderationWarning && (
            <div
              role="alert"
              className="rounded-xl border border-[#7A1C24]/40 dark:border-[#E2858D]/45 bg-[#7A1C24]/8 dark:bg-[#E2858D]/10 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#7A1C24] dark:text-[#F2A7AE]"
            >
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">{moderationWarning}</p>
            </div>
          )}

          {/* Publish Confirmation Banner */}
          {publishNotice && (
            <div
              role="status"
              className="rounded-xl border border-[#1E4632]/40 dark:border-[#7CD4A6]/45 bg-[#1E4632]/10 dark:bg-[#266346]/25 px-4 py-3 flex items-start gap-2.5 text-xs sm:text-sm text-[#1E4632] dark:text-[#7CD4A6]"
            >
              <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="leading-relaxed font-medium">{publishNotice}</p>
            </div>
          )}

          <PrivacyConsentCheckbox
            id="memory-lane-privacy-consent"
            lang={lang}
            checked={privacyAgreed}
            onChange={(checked) => {
              onPlayClick();
              setPrivacyAgreed(checked);
              if (checked) setModerationWarning(null);
            }}
            onOpenPolicy={() => {
              onPlayClick();
              setPrivacyModalOpen(true);
            }}
          />

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pt-1">
            <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
              {lang === 'ar'
                ? 'يُراجع الذكاء الاصطناعي الاسم والذكرى معًا لضمان عدم نشر أسماء كاملة أو أرقام هواتف أو أي محتوى غير لائق.'
                : 'AI checks both your name/nickname and memory text to protect privacy and ensure family-safe respect.'}
            </p>

            <button
              type="submit"
              disabled={isSubmitting || !privacyAgreed}
              className="ramsa-btn-tactile min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed shrink-0 cursor-pointer"
            >
              {isSubmitting ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'جارٍ مراجعة الاسم والذكرى...'
                      : 'Reviewing Heritage Guidelines...'}
                  </span>
                </>
              ) : (
                <>
                  <Send className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar' ? 'انشر في ممر الذكريات' : 'Preserve on Memory Lane'}
                  </span>
                </>
              )}
            </button>
          </div>
        </form>
      </section>

      <PrivacyPolicyModal
        isOpen={privacyModalOpen}
        lang={lang}
        onClose={() => setPrivacyModalOpen(false)}
        onPlayClick={onPlayClick}
      />

      {/* Live Firestore Community Memories Feed (Zero fake/seeded cards) */}
      <section
        aria-label={lang === 'ar' ? 'ذكريات من أهل الظفرة وزوّارها' : 'Community Heritage Memories'}
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
            {lang === 'ar' ? 'ذكريات من أهل الظفرة وزوّارها' : 'Community Heritage Memories'}
          </h2>
          {!isLoadingFeed && displayedMemories.length > 0 && (
            <span className="text-xs font-medium text-[#57534E] dark:text-[#9BA8B5] tabular-nums">
              {lang === 'ar'
                ? `${displayedMemories.length} ذكرى موثّقة`
                : `${displayedMemories.length} ${
                    displayedMemories.length === 1 ? 'memory' : 'memories'
                  } preserved`}
            </span>
          )}
        </div>

        {isLoadingFeed ? (
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-8 flex items-center justify-center gap-3 text-sm text-[#57534E] dark:text-[#9BA8B5]">
            <Loader2 className="w-4 h-4 animate-spin text-[#9C6631] dark:text-[#D4A36A]" />
            <span>
              {lang === 'ar' ? 'جارٍ تحميل ذكريات المجتمع...' : 'Loading community memories...'}
            </span>
          </div>
        ) : displayedMemories.length === 0 ? (
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden">
            <SaduTrimDivider compact animate={false} />
            <div className="p-8 sm:p-10 text-center space-y-2.5 max-w-xl mx-auto">
              <div className="w-12 h-12 rounded-2xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] mx-auto flex items-center justify-center">
                <MessageSquareHeart className="w-6 h-6 text-[#9C6631] dark:text-[#D4A36A]" />
              </div>
              <h3 className="font-editorial text-xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
                {lang === 'ar'
                  ? 'لا توجد ذكريات منشورة بعد'
                  : 'No Preserved Memories Yet'}
              </h3>
              <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                {lang === 'ar'
                  ? 'كن أول من يضيف ذكرى حقيقية عن حرفة إماراتية أو سوق الظفرة أو كلمة أصيلة من رمستنا باستخدام النموذج أعلاه.'
                  : 'Be the first visitor to preserve an authentic Al Dhafra craft memory, souq story, or traditional Ramsa saying using the form above.'}
              </p>
            </div>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {displayedMemories.map((memory, idx) => {
              const badgeCraftId = CRAFT_TAG_TO_BADGE[memory.craftTag] || 'al-sadu';
              const tagLabel = CRAFT_TAG_LABELS[memory.craftTag]?.[lang] || memory.craftTag;
              const townDisplay =
                lang === 'ar'
                  ? UAE_EMIRATE_AR[memory.town] || AL_DHAFRA_TOWN_AR[memory.town] || memory.town
                  : memory.town;

              const isHearted = heartedIds.includes(memory.id);
              const isReported = reportedIds.includes(memory.id);
              const showConfirmPopover = confirmReportId === memory.id;
              const reportFeedback = reportFeedbackById[memory.id];

              return (
                <ScrollReveal key={memory.id} delayMs={(idx % 6) * 55} className="h-full">
                  <article className="ramsa-card-tactile h-full rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden flex flex-col justify-between">
                    <div>
                      <SaduTrimDivider compact animate={false} />
                      <div className="p-5 space-y-4">
                        {/* Top Meta Row: Craft Emblem + Category + Town Stamp */}
                        <div className="flex items-start gap-3">
                          <div className="shrink-0">
                            <CraftBadgeArtwork craftId={badgeCraftId} size={46} />
                          </div>

                          <div className="min-w-0 flex-1 space-y-1">
                            <div className="flex flex-wrap items-center gap-1.5 text-[11px] font-semibold">
                              <span className="px-2 py-0.5 rounded-md bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-[#7A1C24] dark:text-[#E2858D] truncate">
                                {tagLabel}
                              </span>
                            </div>

                            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-[#57534E] dark:text-[#9BA8B5]">
                              <span className="inline-flex items-center gap-1 font-medium text-[#1E4632] dark:text-[#7CD4A6]">
                                <MapPin className="w-3 h-3 shrink-0" />
                                <span>{townDisplay}</span>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{formatMemoryDate(memory.createdAt, lang)}</span>
                            </div>
                          </div>
                        </div>

                        {/* Memory Body with Auto RTL/LTR Direction */}
                        <blockquote
                          dir="auto"
                          className="text-sm sm:text-[15px] leading-relaxed text-[#1C1917] dark:text-[#EDEAE4] font-normal whitespace-pre-line"
                        >
                          “{memory.text}”
                        </blockquote>
                      </div>
                    </div>

                    {/* Footer Attribution + Actions (Preserve Heart & Working Report Flag) */}
                    <div className="px-5 pb-4 pt-3 border-t border-[#E6E2DC] dark:border-[#24313F] space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <p
                          dir="auto"
                          className="text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] truncate"
                        >
                          — {memory.authorName}
                        </p>

                        <div className="flex items-center gap-2 shrink-0">
                          {/* Heart / Preserve Button */}
                          <button
                            type="button"
                            onClick={() => handleHeartMemory(memory)}
                            disabled={isHearted}
                            aria-pressed={isHearted}
                            aria-label={
                              lang === 'ar' ? 'أعتز بهذه الذكرى' : 'Preserve / Cherish this memory'
                            }
                            className={`ramsa-btn-tactile min-h-[34px] px-2.5 py-1 rounded-lg border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-default ${
                              isHearted
                                ? 'bg-[#7A1C24] dark:bg-[#A33640] text-white border-[#7A1C24] dark:border-[#A33640]'
                                : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#7A1C24] dark:hover:border-[#E2858D]'
                            }`}
                          >
                            <Heart
                              className={`w-3.5 h-3.5 shrink-0 ${isHearted ? 'fill-current' : ''}`}
                            />
                            <span className="tabular-nums">{memory.hearts}</span>
                          </button>

                          {/* Community Report Flag Button */}
                          <button
                            type="button"
                            onClick={() => {
                              if (isReported) return;
                              onPlayClick();
                              setConfirmReportId((prev) =>
                                prev === memory.id ? null : memory.id
                              );
                            }}
                            disabled={isReported || reportingId === memory.id}
                            aria-label={
                              lang === 'ar' ? 'إبلاغ عن محتوى غير مناسب' : 'Report inappropriate memory'
                            }
                            title={lang === 'ar' ? 'إبلاغ عن محتوى غير مناسب' : 'Report'}
                            className={`min-h-[34px] px-2 py-1 rounded-lg border text-xs font-medium inline-flex items-center gap-1 transition-colors cursor-pointer disabled:opacity-60 disabled:cursor-default ${
                              isReported
                                ? 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5]'
                                : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5] hover:text-[#7A1C24] dark:hover:text-[#E2858D] hover:border-[#7A1C24]/50'
                            }`}
                          >
                            <Flag className="w-3.5 h-3.5 shrink-0" />
                            <span className="sr-only sm:not-sr-only text-[11px]">
                              {isReported
                                ? lang === 'ar'
                                  ? 'تم الإبلاغ'
                                  : 'Reported'
                                : lang === 'ar'
                                  ? 'إبلاغ'
                                  : 'Report'}
                            </span>
                          </button>
                        </div>
                      </div>

                      {/* Inline Two-Step Report Confirmation Popover (No window.confirm) */}
                      {showConfirmPopover && !isReported && (
                        <div className="rounded-xl border border-[#7A1C24]/35 dark:border-[#E2858D]/40 bg-[#FAF9F6] dark:bg-[#0B1117] p-2.5 flex flex-wrap items-center justify-between gap-2 text-xs">
                          <span className="font-medium text-[#7A1C24] dark:text-[#E2858D]">
                            {lang === 'ar'
                              ? 'هل تريد الإبلاغ عن هذه الذكرى كغير مناسبة؟'
                              : 'Report inappropriate memory?'}
                          </span>
                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => handleConfirmReport(memory)}
                              disabled={reportingId === memory.id}
                              className="px-2.5 py-1 rounded-lg bg-[#7A1C24] dark:bg-[#A33640] text-white font-semibold hover:opacity-95 cursor-pointer"
                            >
                              {reportingId === memory.id
                                ? lang === 'ar'
                                  ? 'جارٍ...'
                                  : 'Sending...'
                                : lang === 'ar'
                                  ? 'نعم، أبلغ'
                                  : 'Confirm'}
                            </button>
                            <button
                              type="button"
                              onClick={() => setConfirmReportId(null)}
                              aria-label={lang === 'ar' ? 'إلغاء' : 'Cancel'}
                              className="p-1 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4] cursor-pointer"
                            >
                              <X className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>
                      )}

                      {reportFeedback && (
                        <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                          {reportFeedback}
                        </p>
                      )}
                    </div>
                  </article>
                </ScrollReveal>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
