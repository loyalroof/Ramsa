import React, { useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  Check,
  CheckCircle2,
  Compass,
  Copy,
  Flag,
  Handshake,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MessageSquare,
  Send,
  Share2,
  ShieldCheck,
  Store,
  Trophy,
  Unlock,
  UserPlus,
  XCircle,
} from 'lucide-react';
import { CRAFT_LIST, CRAFT_STORIES, PALM_LORE, REGIONAL_DESTINATIONS } from '../data/heritageData';
import type { Lang } from '../i18n/translations';
import type {
  CraftId,
  YouthAmbassador,
  YouthHelpRequest,
  YouthHeritageIconId,
  YouthRequestCategory,
  YouthSchoolLevel,
  YouthSubmission,
  YouthSubmissionType,
} from '../types';
import {
  MAX_WEEKLY_YOUTH_SUBMISSIONS,
  claimYouthTaskInFirestore,
  createYouthAmbassadorInFirestore,
  flagYouthRequestInFirestore,
  loginYouthAmbassadorInFirestore,
  moderateYouthRequestInFirestore,
  moderateYouthSubmissionInFirestore,
  normalizeYouthAmbassadorId,
  submitYouthContributionInFirestore,
  subscribeToYouthHelpRequests,
  subscribeToYouthLeaderboard,
  subscribeToYouthSubmissions,
} from '../utils/firestoreDashboard';
import {
  clearYouthAmbassadorSession,
  loadYouthAmbassadorSession,
  saveYouthAmbassadorSession,
} from '../utils/localProgress';
import { validateStructuredYouthText } from '../utils/youthModeration';
import { ScrollReveal } from './ScrollReveal';
import { DatePalmAccent, SaduTrimDivider } from './SaduTrimDivider';

interface RamsaYouthSectionProps {
  lang: Lang;
  savedCraftIds: CraftId[];
  onOpenSouq: () => void;
  onPlayClick: () => void;
  onPlayConfirm: () => void;
  onBackToVisitor: () => void;
}

const HERITAGE_ICON_OPTIONS: {
  id: YouthHeritageIconId;
  en: string;
  ar: string;
}[] = [
  { id: 'sadu-star', en: 'Octagonal Sadu Star', ar: 'نجمة السدو المثمنة' },
  { id: 'brass-dallah', en: 'Brass Dallah', ar: 'الدلة النحاسية' },
  { id: 'palm-frond', en: 'Palm Frond', ar: 'سعف النخيل' },
  { id: 'desert-dune', en: 'Desert Dune', ar: 'كثيب ليوا الذهبي' },
  { id: 'heritage-lantern', en: 'Heritage Lantern', ar: 'الفانوس التراثي' },
  { id: 'woven-loom', en: 'Woven Loom', ar: 'نول السدو' },
];

const SCHOOL_LEVEL_OPTIONS: {
  id: YouthSchoolLevel;
  en: string;
  ar: string;
}[] = [
  { id: 'middle-school', en: 'Middle School', ar: 'المرحلة الإعدادية' },
  { id: 'high-school', en: 'High School', ar: 'المرحلة الثانوية' },
  { id: 'university', en: 'University', ar: 'المرحلة الجامعية' },
  { id: 'community-youth', en: 'Youth Volunteer', ar: 'شباب المجتمع' },
];

const YOUTH_REQUEST_CATEGORIES: {
  id: YouthRequestCategory;
  en: string;
  ar: string;
}[] = [
  { id: 'craft-info', en: 'Craft Info', ar: 'معلومات الحرف' },
  { id: 'souq-navigation', en: 'Souq Navigation', ar: 'التنقل في السوق' },
  { id: 'maker-story', en: 'Maker Story', ar: 'قصص الصنّاع' },
  { id: 'general-guide', en: 'General Guide', ar: 'إرشاد عام' },
];

function getRequestCategoryLabel(category: YouthRequestCategory | undefined, isAr: boolean): string {
  const match = YOUTH_REQUEST_CATEGORIES.find((c) => c.id === category);
  if (!match) return isAr ? 'إرشاد عام' : 'General Guide';
  return isAr ? match.ar : match.en;
}

function getSchoolLevelLabel(level: YouthSchoolLevel, isAr: boolean): string {
  const match = SCHOOL_LEVEL_OPTIONS.find((opt) => opt.id === level);
  if (!match) return isAr ? 'سفير شاب' : 'Youth Ambassador';
  return isAr ? match.ar : match.en;
}

function getCurrentDayKey(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getCurrentWeekKey(): string {
  const now = new Date();
  const utc = new Date(Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()));
  const dayNum = utc.getUTCDay() || 7;
  utc.setUTCDate(utc.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(utc.getUTCFullYear(), 0, 1));
  const weekNo = Math.ceil((((utc.getTime() - yearStart.getTime()) / 86400000) + 1) / 7);
  return `${utc.getUTCFullYear()}-W${String(weekNo).padStart(2, '0')}`;
}

function getCurrentMonthLabel(isAr: boolean): string {
  try {
    return new Intl.DateTimeFormat(isAr ? 'ar-AE' : 'en-AE', {
      month: 'long',
      year: 'numeric',
    }).format(new Date());
  } catch {
    return isAr ? 'هذا الشهر' : 'This Month';
  }
}

function getAmbassadorTierBadge(coins: number, isAr: boolean): { title: string; toneClass: string } {
  if (coins >= 600) {
    return {
      title: isAr ? 'عميد سفراء الظفرة' : 'Al Dhafra Master Ambassador',
      toneClass:
        'bg-[#6e262c]/12 text-[#6e262c] border-[#6e262c]/30 dark:bg-[#E2858D]/15 dark:text-[#F4A6AD] dark:border-[#E2858D]/35',
    };
  }
  if (coins >= 300) {
    return {
      title: isAr ? 'حارس التراث الحي' : 'Liwa Heritage Steward',
      toneClass:
        'bg-[#9C6631]/14 text-[#855220] border-[#9C6631]/30 dark:bg-[#D4A36A]/15 dark:text-[#E8BA84] dark:border-[#D4A36A]/35',
    };
  }
  if (coins >= 100) {
    return {
      title: isAr ? 'نسّاج السدو الواعد' : 'Sadu Loom Explorer',
      toneClass:
        'bg-[#1E4632]/12 text-[#1E4632] border-[#1E4632]/25 dark:bg-[#7CD4A6]/14 dark:text-[#7CD4A6] dark:border-[#7CD4A6]/30',
    };
  }
  return {
    title: isAr ? 'سفير الواحة الناشئ' : 'Oasis Initiate',
    toneClass:
      'bg-[#FAF9F6] text-[#57534E] border-[#E6E2DC] dark:bg-[#1C2632] dark:text-[#CBD5E1] dark:border-[#2C3A4A]',
  };
}

/**
 * Octagonal Sadu Medallion Coin Icon matching Ramsa's official octagonal Sadu logo.
 * Purely geometric — zero living creatures.
 */
export const RamsaCoinEmblem: React.FC<{ className?: string }> = ({ className = 'w-6 h-6' }) => (
  <svg
    viewBox="0 0 64 64"
    fill="none"
    aria-hidden="true"
    className={`shrink-0 ${className}`}
  >
    {/* Outer Charcoal Octagon */}
    <polygon
      points="20,4 44,4 60,20 60,44 44,60 20,60 4,44 4,20"
      fill="#1C1917"
    />
    {/* Terracotta Ring Octagon */}
    <polygon
      points="21.5,7.5 42.5,7.5 56.5,21.5 56.5,42.5 42.5,56.5 21.5,56.5 7.5,42.5 7.5,21.5"
      fill="#A64B2A"
    />
    {/* Warm Ochre Medallion Face */}
    <polygon
      points="23,11 41,11 53,23 53,41 41,53 23,53 11,41 11,23"
      fill="#D4A36A"
    />
    {/* Alabaster Geometric Core */}
    <polygon
      points="25,15.5 39,15.5 48.5,25 48.5,39 39,48.5 25,48.5 15.5,39 15.5,25"
      fill="#F4F1EA"
    />
    {/* Central Sadu Crimson Diamond */}
    <polygon points="32,19 45,32 32,45 19,32" fill="#7A1C24" />
    {/* Inner Ochre Diamond */}
    <polygon points="32,25 39,32 32,39 25,32" fill="#D4A36A" />
    {/* Core Charcoal Dot-Diamond */}
    <polygon points="32,29 35,32 32,35 29,32" fill="#1C1917" />
  </svg>
);

/**
 * Strictly non-living heritage motif icons for Youth Ambassadors.
 * Zero humans, animals, or living beings.
 */
export const YouthHeritageIcon: React.FC<{
  iconId: YouthHeritageIconId;
  className?: string;
}> = ({ iconId, className = 'w-6 h-6' }) => {
  switch (iconId) {
    case 'sadu-star':
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <polygon
            points="16,4 32,4 44,16 44,32 32,44 16,44 4,32 4,16"
            fill="#7A1C24"
            fillOpacity="0.14"
            stroke="#7A1C24"
            strokeWidth="2.2"
          />
          <polygon points="24,9 39,24 24,39 9,24" stroke="#9C6631" strokeWidth="2.2" fill="#F4F1EA" />
          <polygon points="24,15 33,24 24,33 15,24" fill="#7A1C24" />
          <polygon points="24,20 28,24 24,28 20,24" fill="#D4A36A" />
        </svg>
      );
    case 'brass-dallah':
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path
            d="M17 14C17 11.5 20 9.5 24 9.5C28 9.5 31 11.5 31 14L29 20H19L17 14Z"
            fill="#D4A36A"
            stroke="#9C6631"
            strokeWidth="2"
          />
          <path d="M24 6V9.5" stroke="#9C6631" strokeWidth="2.2" strokeLinecap="round" />
          <path
            d="M19 20C15 24 14 31 17.5 36.5H30.5C34 31 33 24 29 20H19Z"
            fill="#D4A36A"
            stroke="#7A1C24"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M17 24C12 22 9.5 18.5 7 16C10.5 16.5 14 19 17.5 21.5"
            stroke="#9C6631"
            strokeWidth="2.2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path
            d="M31 22C36 22 38.5 26 36.5 31.5C35 35 32.5 35.5 30.5 35.5"
            stroke="#9C6631"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
          <path d="M15.5 40H32.5" stroke="#7A1C24" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case 'palm-frond':
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <path
            d="M24 41V16"
            stroke="#1E4632"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <path
            d="M24 16C18 11 11 10 7 13C11 15.5 17 18 24 19"
            fill="#1E4632"
            fillOpacity="0.2"
            stroke="#1E4632"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M24 16C30 11 37 10 41 13C37 15.5 31 18 24 19"
            fill="#1E4632"
            fillOpacity="0.2"
            stroke="#1E4632"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path
            d="M24 23C17 19 10 19 7 23C12 24.5 17.5 26 24 26"
            stroke="#1E4632"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M24 23C31 19 38 19 41 23C36 24.5 30.5 26 24 26"
            stroke="#1E4632"
            strokeWidth="2"
            strokeLinecap="round"
          />
          <path
            d="M24 16C22 10 22 6 24 4C26 6 26 10 24 16Z"
            fill="#7CD4A6"
            stroke="#1E4632"
            strokeWidth="1.8"
          />
        </svg>
      );
    case 'desert-dune':
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <circle cx="34" cy="14" r="5" fill="#D4A36A" stroke="#9C6631" strokeWidth="1.8" />
          <path
            d="M5 35C11 25 18 21 25 25C31 28.5 36 22 43 26V39H5V35Z"
            fill="#A64B2A"
            fillOpacity="0.22"
            stroke="#A64B2A"
            strokeWidth="2.2"
            strokeLinejoin="round"
          />
          <path
            d="M5 39C14 31 23 30 31 35C35 37.5 39 36 43 34"
            stroke="#7A1C24"
            strokeWidth="2"
            strokeLinecap="round"
          />
        </svg>
      );
    case 'heritage-lantern':
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <circle cx="24" cy="7" r="2.5" stroke="#9C6631" strokeWidth="2" />
          <path
            d="M17 14L24 9.5L31 14H17Z"
            fill="#9C6631"
            fillOpacity="0.25"
            stroke="#9C6631"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <rect
            x="16"
            y="14"
            width="16"
            height="20"
            rx="2"
            fill="#D4A36A"
            fillOpacity="0.24"
            stroke="#7A1C24"
            strokeWidth="2"
          />
          <polygon points="24,18 28,24 24,30 20,24" fill="#D4A36A" stroke="#9C6631" strokeWidth="1.6" />
          <path d="M13 34H35L32 39H16L13 34Z" fill="#7A1C24" fillOpacity="0.16" stroke="#7A1C24" strokeWidth="2" strokeLinejoin="round" />
        </svg>
      );
    case 'woven-loom':
      return (
        <svg viewBox="0 0 48 48" fill="none" aria-hidden="true" className={className}>
          <rect x="8" y="8" width="32" height="32" rx="3" stroke="#7A1C24" strokeWidth="2.2" fill="#F4F1EA" />
          <path d="M14 8V40M20 8V40M28 8V40M34 8V40" stroke="#9C6631" strokeWidth="1.6" />
          <rect x="8" y="15" width="32" height="4" fill="#7A1C24" />
          <rect x="8" y="23" width="32" height="4" fill="#1C1917" />
          <rect x="8" y="31" width="32" height="4" fill="#A64B2A" />
        </svg>
      );
  }
};

export const RamsaYouthSection: React.FC<RamsaYouthSectionProps> = ({
  lang,
  savedCraftIds,
  onOpenSouq,
  onPlayClick,
  onPlayConfirm,
  onBackToVisitor,
}) => {
  const isAr = lang === 'ar';
  const [leaderboard, setLeaderboard] = useState<YouthAmbassador[]>([]);
  const [leaderboardLoaded, setLeaderboardLoaded] = useState(false);

  const [currentAmbassador, setCurrentAmbassador] = useState<YouthAmbassador | null>(null);
  const [sessionRestoring, setSessionRestoring] = useState(true);
  const [authMode, setAuthMode] = useState<'create' | 'login'>('create');

  // Create form state
  const [displayName, setDisplayName] = useState('');
  const [emailInput, setEmailInput] = useState('');
  const [schoolLevel, setSchoolLevel] = useState<YouthSchoolLevel>('high-school');
  const [pinInput, setPinInput] = useState('');
  const [selectedIcon, setSelectedIcon] = useState<YouthHeritageIconId>('sadu-star');
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Login form state
  const [loginIdInput, setLoginIdInput] = useState('');
  const [loginPinInput, setLoginPinInput] = useState('');

  // Copy feedback
  const [copiedId, setCopiedId] = useState(false);
  const [copiedTip, setCopiedTip] = useState(false);

  // Guided task interaction states
  const [checkedDiscoveryCrafts, setCheckedDiscoveryCrafts] = useState<CraftId[]>(() =>
    savedCraftIds.slice(0, 3)
  );
  const [selectedVerifyAnswer, setSelectedVerifyAnswer] = useState<string | null>(null);
  const [verifyFeedback, setVerifyFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [selectedTipIndex, setSelectedTipIndex] = useState<number>(0);
  const [hasCopiedTipForTask, setHasCopiedTipForTask] = useState(false);
  const [claimingCycleKey, setClaimingCycleKey] = useState<string | null>(null);
  const [taskBannerMessage, setTaskBannerMessage] = useState<string | null>(null);

  // Souq help requests & 100-coin guided heritage submission states
  const [youthRequests, setYouthRequests] = useState<YouthHelpRequest[]>([]);
  const [youthSubmissions, setYouthSubmissions] = useState<YouthSubmission[]>([]);
  const [submissionMode, setSubmissionMode] = useState<YouthSubmissionType>('request-response');
  const [selectedRequestId, setSelectedRequestId] = useState<string>('');
  const [selectedCraftId, setSelectedCraftId] = useState<CraftId>(CRAFT_LIST[0]?.id ?? 'al-sadu');
  const [contributionText, setContributionText] = useState('');
  const [submittingContribution, setSubmittingContribution] = useState(false);
  const [contributionError, setContributionError] = useState<string | null>(null);
  const [contributionSuccess, setContributionSuccess] = useState<string | null>(null);
  const [flaggingRequestId, setFlaggingRequestId] = useState<string | null>(null);

  // Passcode-protected Moderator Queue states
  const [moderatorPasscode, setModeratorPasscode] = useState('');
  const [verifyingModerator, setVerifyingModerator] = useState(false);
  const [moderatorUnlocked, setModeratorUnlocked] = useState(false);
  const [moderatorError, setModeratorError] = useState<string | null>(null);
  const [moderatingItemId, setModeratingItemId] = useState<string | null>(null);
  const [moderatorActionMessage, setModeratorActionMessage] = useState<string | null>(null);

  const weekKey = getCurrentWeekKey();
  const dayKey = getCurrentDayKey();
  const discoveryCycleKey = `weekly_discovery_${weekKey}`;
  const verifyCycleKey = `weekly_verify_${weekKey}`;
  const tipCycleKey = `daily_tip_${dayKey}`;

  // Sync saved crafts into discovery checklist up to 3
  useEffect(() => {
    if (savedCraftIds.length === 0) return;
    setCheckedDiscoveryCrafts((prev) => {
      const merged = Array.from(new Set([...prev, ...savedCraftIds])).slice(0, 3);
      return merged;
    });
  }, [savedCraftIds]);

  // Real-time leaderboard, Souq help requests, and submissions listeners
  useEffect(() => {
    const unsubLeaderboard = subscribeToYouthLeaderboard((items) => {
      setLeaderboard(items);
      setLeaderboardLoaded(true);
    });
    const unsubRequests = subscribeToYouthHelpRequests((items) => {
      setYouthRequests(items);
    });
    const unsubSubmissions = subscribeToYouthSubmissions((items) => {
      setYouthSubmissions(items);
    });
    return () => {
      unsubLeaderboard();
      unsubRequests();
      unsubSubmissions();
    };
  }, []);

  // Auto-restore saved Ambassador session from localStorage
  useEffect(() => {
    let active = true;
    const saved = loadYouthAmbassadorSession();
    if (!saved) {
      setSessionRestoring(false);
      return;
    }

    loginYouthAmbassadorInFirestore(saved.ambassadorId, saved.pin)
      .then((res) => {
        if (!active) return;
        if (res.ok) {
          setCurrentAmbassador(res.ambassador);
        } else if (res.reason === 'not-found' || res.reason === 'invalid-pin') {
          clearYouthAmbassadorSession();
        }
      })
      .finally(() => {
        if (active) setSessionRestoring(false);
      });

    return () => {
      active = false;
    };
  }, []);

  // Keep signed-in ambassador synced with real-time leaderboard snapshot
  const liveSignedInAmbassador = useMemo(() => {
    if (!currentAmbassador) return null;
    const fromFeed = leaderboard.find(
      (item) => item.ambassadorId === currentAmbassador.ambassadorId
    );
    if (!fromFeed) return currentAmbassador;
    const base = fromFeed.coins >= currentAmbassador.coins ? fromFeed : currentAmbassador;
    const feedWeekly = fromFeed.weeklySubmissions?.[weekKey] ?? 0;
    const localWeekly = currentAmbassador.weeklySubmissions?.[weekKey] ?? 0;
    if (feedWeekly === localWeekly) return base;
    return {
      ...base,
      weeklySubmissions: {
        ...(base.weeklySubmissions || {}),
        [weekKey]: Math.max(feedWeekly, localWeekly),
      },
    };
  }, [currentAmbassador, leaderboard, weekKey]);

  const currentRank = useMemo(() => {
    if (!liveSignedInAmbassador) return null;
    const idx = leaderboard.findIndex(
      (item) => item.ambassadorId === liveSignedInAmbassador.ambassadorId
    );
    return idx >= 0 ? idx + 1 : null;
  }, [leaderboard, liveSignedInAmbassador]);

  const topAmbassador = leaderboard.length > 0 ? leaderboard[0] : null;
  const monthLabel = getCurrentMonthLabel(isAr);

  // Weekly guided verification prompt derived from CRAFT_STORIES (rotates smoothly by week)
  const verificationPrompt = useMemo(() => {
    const prompts = [
      {
        craft: CRAFT_STORIES['al-sadu'],
        questionEn: `According to Ramsa's Souq catalog, where do Al-Sadu ground-loom weavers gather natural dye and wool materials in ${CRAFT_STORIES['al-sadu'].oasisOrigin}?`,
        questionAr: `وفقاً لدليل سوق رمسة في ${CRAFT_STORIES['al-sadu'].oasisOriginAr}، ما هي المواد الطبيعية الأساسية في نسيج السدو؟`,
        options: [
          {
            id: 'correct',
            en: 'Hand-spun desert sheep wool, camel hair, pomegranate rind & henna dyes',
            ar: 'صوف الغنم المغزول يدوياً، وبر الإبل، وأصباغ الرمان والحناء الطبيعية',
          },
          {
            id: 'opt-b',
            en: 'Synthetic neon nylon fibers imported from coastal shipyards',
            ar: 'خيوط نايلون صناعية مستوردة من ورش السفن',
          },
          {
            id: 'opt-c',
            en: 'Pressed date palm bark glazed with sea salt',
            ar: 'لحاء النخيل المضغوط المطلي بملح البحر',
          },
        ],
      },
      {
        craft: CRAFT_STORIES.khoos,
        questionEn:
          'When assisting Souq visitors with Khoos palm-frond weaving, which part of the Liwa palm is braided into continuous safeefah strips?',
        questionAr:
          'عند إرشاد زوار السوق حول حرفة سف الخوص في ليوا، أي جزء من النخلة يُضفر لصنع السفيفة؟',
        options: [
          {
            id: 'correct',
            en: 'Tender central heart fronds (khous), soaked until supple',
            ar: 'سعف قلب النخلة الطري (الخوص) بعد نقعه بالماء حتى يلين',
          },
          {
            id: 'opt-b',
            en: 'Dried palm trunk timber carved with copper chisels',
            ar: 'جذوع النخيل الجافة المنحوتة بأزاميل النحاس',
          },
          {
            id: 'opt-c',
            en: 'Pressed desert clay mixed with crushed oyster shells',
            ar: 'طين الصحراء الممزوج بأصداف البحر المطحونة',
          },
        ],
      },
    ];
    const weekNumber = Number(weekKey.split('-W')[1] || '1');
    return prompts[weekNumber % prompts.length];
  }, [weekKey]);

  const curatedShareTips = useMemo(() => {
    const palmTip = PALM_LORE[0];
    const secondPalmTip = PALM_LORE[1];
    const fortDest = REGIONAL_DESTINATIONS[0];
    const souqDest = REGIONAL_DESTINATIONS[1];
    return [
      {
        id: 'tip-tadbeer',
        titleEn: palmTip.titleEn,
        titleAr: palmTip.titleAr,
        textEn: `${palmTip.titleEn}: ${palmTip.bodyEn} — Shared via Ramsa Youth (Al Dhafra)`,
        textAr: `${palmTip.titleAr}: ${palmTip.bodyAr} — عبر شباب رمسة (الظفرة)`,
      },
      {
        id: 'tip-arish',
        titleEn: secondPalmTip.titleEn,
        titleAr: secondPalmTip.titleAr,
        textEn: `${secondPalmTip.titleEn}: ${secondPalmTip.bodyEn} — Shared via Ramsa Youth (Al Dhafra)`,
        textAr: `${secondPalmTip.titleAr}: ${secondPalmTip.bodyAr} — عبر شباب رمسة (الظفرة)`,
      },
      {
        id: 'tip-souq',
        titleEn: souqDest.title,
        titleAr: souqDest.arabicTitle,
        textEn: `Route Tip — ${souqDest.title} (${souqDest.driveDuration}): ${souqDest.familyHighlight}. Explore Al Dhafra with Ramsa!`,
        textAr: `نصيحة مسار — ${souqDest.arabicTitle} (${souqDest.driveDurationAr}): ${souqDest.familyHighlightAr}. اكتشف الظفرة مع رمسة!`,
      },
      {
        id: 'tip-fort',
        titleEn: fortDest.title,
        titleAr: fortDest.arabicTitle,
        textEn: `Route Tip — ${fortDest.title} (${fortDest.distanceFromLiwa}): ${fortDest.familyHighlight}. Explore Al Dhafra with Ramsa!`,
        textAr: `نصيحة مسار — ${fortDest.arabicTitle} (${fortDest.distanceFromLiwaAr}): ${fortDest.familyHighlightAr}. اكتشف الظفرة مع رمسة!`,
      },
    ];
  }, []);

  const activeShareTip = curatedShareTips[selectedTipIndex] ?? curatedShareTips[0];

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    onPlayClick();
    setAuthError(null);

    const trimmedName = displayName.trim();
    const cleanedEmail = emailInput.trim().toLowerCase();
    const cleanedPin = pinInput.trim();
    if (trimmedName.length < 2) {
      setAuthError(
        isAr
          ? 'يرجى كتابة اسم العرض أو اللقب (حرفين على الأقل).'
          : 'Please enter a display name or nickname (at least 2 characters).'
      );
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanedEmail)) {
      setAuthError(
        isAr
          ? 'يرجى إدخال بريد إلكتروني صحيح (يبقى خاصاً ولا يُنشر).'
          : 'Please enter a valid email address (kept private, never shown publicly).'
      );
      return;
    }
    if (!/^\d{4}$/.test(cleanedPin)) {
      setAuthError(
        isAr
          ? 'يرجى إدخال رمز سري مكوّن من ٤ أرقام بالضبط.'
          : 'Please enter a 4-digit numeric PIN.'
      );
      return;
    }

    setSubmittingAuth(true);
    try {
      const result = await createYouthAmbassadorInFirestore({
        displayName: trimmedName,
        email: cleanedEmail,
        schoolLevel,
        pin: cleanedPin,
        heritageIcon: selectedIcon,
      });

      if (!result.ok) {
        setAuthError(
          result.reason === 'invalid'
            ? isAr
              ? 'يرجى التحقق من الاسم والبريد الإلكتروني والرمز السري.'
              : 'Please verify your name, email address, and 4-digit PIN.'
            : isAr
              ? 'تعذر إنشاء الملف حالياً. تأكد من الاتصال بالإنترنت وحاول مجدداً.'
              : 'Unable to create your Ambassador profile right now. Please check your connection and try again.'
        );
        return;
      }

      saveYouthAmbassadorSession({
        ambassadorId: result.ambassador.ambassadorId,
        pin: cleanedPin,
      });
      setCurrentAmbassador(result.ambassador);
      setDisplayName('');
      setEmailInput('');
      setPinInput('');
      onPlayConfirm();
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleLoginProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    onPlayClick();
    setAuthError(null);

    const normalizedId = normalizeYouthAmbassadorId(loginIdInput);
    const cleanedPin = loginPinInput.trim();

    if (!/^RY-\d{4}$/.test(normalizedId)) {
      setAuthError(
        isAr
          ? 'يرجى إدخال معرف السفير بصيغة RY-1234.'
          : 'Please enter a valid Ambassador ID (e.g. RY-4821).'
      );
      return;
    }
    if (!/^\d{4}$/.test(cleanedPin)) {
      setAuthError(
        isAr
          ? 'يرجى إدخال الرمز السري المكوّن من ٤ أرقام.'
          : 'Please enter your 4-digit numeric PIN.'
      );
      return;
    }

    setSubmittingAuth(true);
    try {
      const result = await loginYouthAmbassadorInFirestore(normalizedId, cleanedPin);
      if (!result.ok) {
        if (result.reason === 'not-found') {
          setAuthError(
            isAr
              ? `لم يتم العثور على سفير بالمعرف ${normalizedId}.`
              : `No Ambassador profile found with ID ${normalizedId}.`
          );
        } else if (result.reason === 'invalid-pin') {
          setAuthError(
            isAr
              ? 'الرمز السري غير صحيح. حاول مرة أخرى.'
              : 'Incorrect 4-digit PIN. Please try again.'
          );
        } else {
          setAuthError(
            isAr
              ? 'تعذر تسجيل الدخول حالياً. حاول مجدداً.'
              : 'Unable to sign in right now. Please try again.'
          );
        }
        return;
      }

      saveYouthAmbassadorSession({
        ambassadorId: result.ambassador.ambassadorId,
        pin: cleanedPin,
      });
      setCurrentAmbassador(result.ambassador);
      setLoginIdInput('');
      setLoginPinInput('');
      onPlayConfirm();
    } finally {
      setSubmittingAuth(false);
    }
  };

  const handleSignOut = () => {
    onPlayClick();
    clearYouthAmbassadorSession();
    setCurrentAmbassador(null);
    setAuthError(null);
    setTaskBannerMessage(null);
  };

  const handleCopyAmbassadorId = async () => {
    if (!liveSignedInAmbassador) return;
    onPlayClick();
    try {
      await navigator.clipboard?.writeText(liveSignedInAmbassador.ambassadorId);
      setCopiedId(true);
      window.setTimeout(() => setCopiedId(false), 2000);
    } catch {
      setCopiedId(false);
    }
  };

  const handleToggleDiscoveryCraft = (craftId: CraftId) => {
    onPlayClick();
    setCheckedDiscoveryCrafts((prev) => {
      if (prev.includes(craftId)) {
        return prev.filter((id) => id !== craftId);
      }
      if (prev.length >= 3) {
        return [...prev.slice(1), craftId];
      }
      return [...prev, craftId];
    });
  };

  const handleSelectVerifyOption = (optionId: string) => {
    onPlayClick();
    setSelectedVerifyAnswer(optionId);
    if (optionId === 'correct') {
      setVerifyFeedback('correct');
      onPlayConfirm();
    } else {
      setVerifyFeedback('wrong');
    }
  };

  const handleCopyVerifiedTip = async () => {
    onPlayClick();
    const shareText = isAr ? activeShareTip.textAr : activeShareTip.textEn;
    try {
      await navigator.clipboard?.writeText(shareText);
    } catch {
      // Allow fallback acknowledgement when clipboard API is restricted
    }
    setCopiedTip(true);
    setHasCopiedTipForTask(true);
    window.setTimeout(() => setCopiedTip(false), 2000);
  };

  const handleClaimTask = async (cycleKey: string, coinReward: number, label: string) => {
    if (!liveSignedInAmbassador || claimingCycleKey) return;
    onPlayClick();
    setTaskBannerMessage(null);
    setClaimingCycleKey(cycleKey);

    try {
      const res = await claimYouthTaskInFirestore({
        ambassadorId: liveSignedInAmbassador.ambassadorId,
        cycleKey,
        coinReward,
      });

      if (!res.ok) {
        if (res.reason === 'already-claimed') {
          setTaskBannerMessage(
            isAr
              ? 'تم احتساب نقاط هذا التحدي بالفعل لهذه الدورة.'
              : 'You have already claimed Ramsa Coins for this cycle.'
          );
        } else {
          setTaskBannerMessage(
            isAr
              ? 'تعذر حفظ النقاط في قاعدة البيانات الآن. حاول مجدداً.'
              : 'Unable to record Ramsa Coins right now. Please try again.'
          );
        }
        return;
      }

      setCurrentAmbassador(res.ambassador);
      onPlayConfirm();
      setTaskBannerMessage(
        isAr
          ? `تمت إضافة +${coinReward} عملة رمسة إلى رصيدك (${label}).`
          : `+${coinReward} Ramsa Coins added for "${label}"!`
      );
    } finally {
      setClaimingCycleKey(null);
    }
  };

  const claimedCycles = liveSignedInAmbassador?.claimedTaskCycles ?? {};
  const isDiscoveryClaimed = Boolean(claimedCycles[discoveryCycleKey]);
  const isVerifyClaimed = Boolean(claimedCycles[verifyCycleKey]);

  const isTipPendingToday = useMemo(() => {
    if (!liveSignedInAmbassador) return false;
    return youthSubmissions.some(
      (s) =>
        s.ambassadorId === liveSignedInAmbassador.ambassadorId &&
        s.cycleKey === tipCycleKey &&
        (s.status === 'pending_review' || s.status === 'pending' || s.status === 'flagged')
    );
  }, [liveSignedInAmbassador, youthSubmissions, tipCycleKey]);

  const isTipClaimed = useMemo(() => {
    if (claimedCycles[tipCycleKey]) return true;
    if (!liveSignedInAmbassador) return false;
    return youthSubmissions.some(
      (s) =>
        s.ambassadorId === liveSignedInAmbassador.ambassadorId &&
        s.cycleKey === tipCycleKey &&
        s.status === 'approved'
    );
  }, [claimedCycles, tipCycleKey, liveSignedInAmbassador, youthSubmissions]);

  const weeklySubmissionCount =
    liveSignedInAmbassador?.weeklySubmissions?.[weekKey] ?? 0;
  const remainingWeeklySubmissions = Math.max(
    0,
    MAX_WEEKLY_YOUTH_SUBMISSIONS - weeklySubmissionCount
  );
  const weeklyLimitReached = weeklySubmissionCount >= MAX_WEEKLY_YOUTH_SUBMISSIONS;

  const activeVisitorRequests = useMemo(
    () => youthRequests.filter((req) => req.status === 'open' || req.status === 'answered'),
    [youthRequests]
  );

  // Auto-select first open/active request if none selected or if selected request disappeared
  useEffect(() => {
    if (activeVisitorRequests.length === 0) {
      if (selectedRequestId) setSelectedRequestId('');
      return;
    }
    const stillExists = activeVisitorRequests.some((r) => r.id === selectedRequestId);
    if (!stillExists) {
      setSelectedRequestId(activeVisitorRequests[0].id);
    }
  }, [activeVisitorRequests, selectedRequestId]);

  const selectedVisitorRequest = useMemo(
    () => activeVisitorRequests.find((r) => r.id === selectedRequestId) ?? null,
    [activeVisitorRequests, selectedRequestId]
  );

  const myRecentSubmissions = useMemo(() => {
    if (!liveSignedInAmbassador) return [];
    return youthSubmissions
      .filter((s) => s.ambassadorId === liveSignedInAmbassador.ambassadorId)
      .slice(0, 5);
  }, [liveSignedInAmbassador, youthSubmissions]);

  const pendingOrFlaggedSubmissions = useMemo(
    () =>
      youthSubmissions.filter(
        (s) =>
          s.status === 'pending_review' ||
          s.status === 'pending' ||
          s.status === 'flagged' ||
          s.flagsCount > 0
      ),
    [youthSubmissions]
  );

  const pendingOrFlaggedRequests = useMemo(
    () =>
      youthRequests.filter(
        (r) => r.status === 'pending_review' || r.status === 'flagged' || r.flagsCount > 0
      ),
    [youthRequests]
  );

  const handleFlagVisitorRequest = async (requestId: string) => {
    onPlayClick();
    setFlaggingRequestId(requestId);
    try {
      const ok = await flagYouthRequestInFirestore(requestId);
      if (ok) {
        setYouthRequests((prev) =>
          prev.map((item) =>
            item.id === requestId
              ? { ...item, status: 'flagged', flagsCount: item.flagsCount + 1 }
              : item
          )
        );
      }
    } finally {
      setFlaggingRequestId(null);
    }
  };

  const handleSubmitGuidedContribution = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveSignedInAmbassador || submittingContribution) return;
    onPlayClick();
    setContributionError(null);
    setContributionSuccess(null);

    if (weeklyLimitReached) {
      setContributionError(
        isAr
          ? `وصلت للحد الأسبوعي (${MAX_WEEKLY_YOUTH_SUBMISSIONS} مشاركات في الأسبوع). يمكنك الإرسال مجدداً الأسبوع القادم.`
          : `You have reached this week's limit (${MAX_WEEKLY_YOUTH_SUBMISSIONS} submissions/week). Check back next week!`
      );
      return;
    }

    if (submissionMode === 'request-response' && !selectedVisitorRequest) {
      setContributionError(
        isAr
          ? 'يرجى اختيار استفسار زائر من القائمة أو التبديل إلى إضافة معلومة تراثية.'
          : 'Please select a Souq visitor question or switch to a Guided Craft Note.'
      );
      return;
    }

    const validation = validateStructuredYouthText(contributionText, 240);
    if (!validation.ok) {
      setContributionError(isAr ? validation.reasonAr : validation.reasonEn);
      return;
    }

    setSubmittingContribution(true);
    try {
      const res = await submitYouthContributionInFirestore({
        ambassadorId: liveSignedInAmbassador.ambassadorId,
        submissionType: submissionMode,
        ...(submissionMode === 'request-response' && selectedVisitorRequest
          ? {
              requestId: selectedVisitorRequest.id,
              requestCategory: selectedVisitorRequest.category,
              requestExcerpt: selectedVisitorRequest.questionText,
            }
          : { craftId: selectedCraftId }),
        responseText: validation.cleanText,
        weekKey,
        coinReward: 100,
      });

      if (!res.ok) {
        if (res.reason === 'weekly-limit-reached') {
          setContributionError(
            isAr
              ? `وصلت للحد الأسبوعي (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} لهذا الأسبوع).`
              : `Weekly cap reached (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} submissions for ${weekKey}).`
          );
        } else {
          setContributionError(
            isAr
              ? 'تعذر إرسال المشاركة الآن. يرجى المحاولة مجدداً.'
              : 'Unable to submit your heritage contribution right now. Please try again.'
          );
        }
        return;
      }

      setCurrentAmbassador(res.ambassador);
      setContributionText('');
      onPlayConfirm();
      setContributionSuccess(
        isAr
          ? 'تم إرسال مشاركتك للمراجعة! ستُضاف +100 عملة رمسة فور اعتماد المشرف.'
          : 'Submitted for Moderator review! +100 Ramsa Coins will be awarded once approved.'
      );
    } finally {
      setSubmittingContribution(false);
    }
  };

  const handleUnlockModeratorQueue = async (e: React.FormEvent) => {
    e.preventDefault();
    onPlayClick();
    setModeratorError(null);
    setModeratorActionMessage(null);

    const cleaned = moderatorPasscode.trim();
    if (!cleaned) {
      setModeratorError(
        isAr ? 'يرجى إدخال رمز المشرف.' : 'Please enter the moderator passcode.'
      );
      return;
    }

    setVerifyingModerator(true);
    try {
      const resp = await fetch('/api/youth-moderator/verify', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ passcode: cleaned }),
      });
      const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
      if (!resp.ok || !data.ok) {
        setModeratorError(
          isAr
            ? 'رمز المشرف غير صحيح.'
            : data.error || 'Incorrect moderator passcode.'
        );
        return;
      }

      setModeratorUnlocked(true);
      setModeratorPasscode('');
      onPlayConfirm();
    } catch {
      setModeratorError(
        isAr
          ? 'تعذر التحقق من الرمز حالياً.'
          : 'Unable to verify moderator passcode right now.'
      );
    } finally {
      setVerifyingModerator(false);
    }
  };

  const handleModerateSubmission = async (
    submissionId: string,
    action: 'approve' | 'reject' | 'dismiss-flag'
  ) => {
    onPlayClick();
    setModeratingItemId(submissionId);
    setModeratorActionMessage(null);
    try {
      const res = await moderateYouthSubmissionInFirestore({ submissionId, action });
      if (res.ok) {
        onPlayConfirm();
        if (action === 'approve') {
          setModeratorActionMessage(
            isAr
              ? `تم اعتماد المشاركة${res.coinsAwardedNow > 0 ? ` وإضافة +${res.coinsAwardedNow} عملة رمسة للسفير` : ''}.`
              : `Approved submission${res.coinsAwardedNow > 0 ? ` and awarded +${res.coinsAwardedNow} Ramsa Coins` : ''}.`
          );
        } else if (action === 'reject') {
          setModeratorActionMessage(
            isAr ? 'تم رفض المشاركة.' : 'Submission rejected.'
          );
        } else {
          setModeratorActionMessage(
            isAr ? 'تمت إزالة البلاغ عن المشاركة.' : 'Submission flag dismissed.'
          );
        }
      }
    } finally {
      setModeratingItemId(null);
    }
  };

  const handleSubmitVerifiedTipForModeration = async () => {
    if (
      !liveSignedInAmbassador ||
      claimingCycleKey ||
      isTipClaimed ||
      isTipPendingToday
    ) {
      return;
    }
    onPlayClick();
    setTaskBannerMessage(null);

    if (weeklyLimitReached) {
      setTaskBannerMessage(
        isAr
          ? `وصلت للحد الأسبوعي (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS}) لهذا الأسبوع (${weekKey}).`
          : `Weekly limit reached (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} submissions for ${weekKey}).`
      );
      return;
    }

    setClaimingCycleKey(tipCycleKey);
    try {
      const tipText = isAr ? activeShareTip.textAr : activeShareTip.textEn;
      const res = await submitYouthContributionInFirestore({
        ambassadorId: liveSignedInAmbassador.ambassadorId,
        submissionType: 'verified-tip',
        cycleKey: tipCycleKey,
        responseText: tipText,
        weekKey,
        coinReward: 50,
      });

      if (!res.ok) {
        if (res.reason === 'weekly-limit-reached') {
          setTaskBannerMessage(
            isAr
              ? `وصلت للحد الأسبوعي (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} مشاركات في الأسبوع).`
              : `Weekly cap reached (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} submissions/week).`
          );
        } else {
          setTaskBannerMessage(
            isAr
              ? 'تعذر إرسال المعلومة للمراجعة الآن. حاول مجدداً.'
              : 'Unable to submit this verified tip for review right now. Please try again.'
          );
        }
        return;
      }

      setCurrentAmbassador(res.ambassador);
      onPlayConfirm();
      setTaskBannerMessage(
        isAr
          ? 'تم إرسال المعلومة الموثقة إلى قائمة المراجعة الإشرافية! ستُضاف +50 عملة رمسة فور اعتماد المشرف.'
          : 'Submitted to the Moderator Queue! +50 Ramsa Coins will be awarded upon moderator approval.'
      );
    } finally {
      setClaimingCycleKey(null);
    }
  };

  const handleModerateRequest = async (
    requestId: string,
    action: 'approve' | 'dismiss-flag' | 'reject'
  ) => {
    onPlayClick();
    setModeratingItemId(requestId);
    setModeratorActionMessage(null);
    try {
      const ok = await moderateYouthRequestInFirestore({ requestId, action });
      if (ok) {
        onPlayConfirm();
        setModeratorActionMessage(
          action === 'approve'
            ? isAr
              ? 'تم اعتماد سؤال الزائر ونشره لسفراء شباب رمسة.'
              : 'Visitor question approved and published.'
            : action === 'dismiss-flag'
              ? isAr
                ? 'تمت إزالة البلاغ وإعادة عرض السؤال في السوق.'
                : 'Flag dismissed and visitor question restored.'
              : isAr
                ? 'تم رفض السؤال وإخفاؤه.'
                : 'Visitor question rejected and hidden.'
        );
      }
    } finally {
      setModeratingItemId(null);
    }
  };

  return (
    <section
      aria-label={isAr ? 'شباب رمسة' : 'Ramsa Youth'}
      className="max-w-5xl mx-auto px-4 sm:px-6 pt-5 pb-12 space-y-6"
    >
      {/* Top Header Banner */}
      <ScrollReveal>
        <div className="relative overflow-hidden rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm">
          <div className="relative p-5 sm:p-7">
            <DatePalmAccent className="hidden sm:block absolute top-3 end-4 w-16 h-16 opacity-60 pointer-events-none" />

            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#6e262c]/10 dark:bg-[#E2858D]/15 text-[#6e262c] dark:text-[#F4A6AD] text-[11px] font-bold uppercase tracking-[0.14em]">
                    <Handshake className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'شباب رمسة · الظفرة' : 'RAMSA YOUTH · شباب رمسة'}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#1E4632]/10 dark:bg-[#7CD4A6]/12 text-[#1E4632] dark:text-[#7CD4A6] text-[11px] font-semibold">
                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                    <span>
                      {isAr
                        ? `${leaderboard.length} سفير مسجل`
                        : `${leaderboard.length} Registered ${leaderboard.length === 1 ? 'Ambassador' : 'Ambassadors'}`}
                    </span>
                  </span>
                </div>

                <h1
                  className={
                    isAr
                      ? 'font-arabic text-xl sm:text-[1.65rem] font-bold text-[#6e262c] dark:text-[#F4A6AD] leading-tight'
                      : 'font-serif text-2xl sm:text-3xl font-bold text-[#6e262c] dark:text-[#F4A6AD] leading-tight'
                  }
                >
                  {isAr ? (
                    'شباب رمسة — سفراء تراث الظفرة'
                  ) : (
                    <>
                      <span>Ramsa Youth</span>
                      <span aria-hidden="true" className="mx-2 opacity-60">
                        ·
                      </span>
                      <span
                        lang="ar"
                        className="font-arabic text-[0.76em] font-semibold inline-block align-baseline"
                        style={{ fontFamily: "'Readex Pro', sans-serif" }}
                      >
                        شباب رمسة
                      </span>
                    </>
                  )}
                </h1>

                <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#CBD5E1] max-w-2xl leading-relaxed">
                  {isAr
                    ? 'انضم إلى سفراء تراث الظفرة الشباب، وأنجز مهام السوق الأسبوعية الموجهة لكسب عملات رمسة التراثية والتقدم في لوحة شرف الشهر.'
                    : 'Create your Al Dhafra Youth Ambassador pass, complete guided heritage challenges without open posting, collect octagonal Ramsa Coins, and climb the live monthly leaderboard.'}
                </p>
              </div>

              <button
                type="button"
                onClick={onBackToVisitor}
                className="ramsa-btn-tactile self-start sm:self-center shrink-0 min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] hover:border-[#6e262c] dark:hover:border-[#E2858D] text-xs font-semibold text-[#1C1917] dark:text-[#F4F1EA] inline-flex items-center gap-2 transition-colors cursor-pointer"
              >
                {isAr ? (
                  <ArrowRight className="w-4 h-4 shrink-0" />
                ) : (
                  <ArrowLeft className="w-4 h-4 shrink-0" />
                )}
                <span>{isAr ? 'العودة لتجربة الزائر' : 'Back to Visitor View'}</span>
              </button>
            </div>
          </div>

          <SaduTrimDivider compact animate={false} />
        </div>
      </ScrollReveal>

      {/* Ambassador Onboarding OR Signed-In Ambassador Card */}
      <ScrollReveal>
        {sessionRestoring ? (
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-6 sm:p-8 flex items-center justify-center gap-3 text-sm text-[#57534E] dark:text-[#CBD5E1]">
            <Loader2 className="w-5 h-5 animate-spin text-[#6e262c] dark:text-[#E2858D]" />
            <span>{isAr ? 'جاري استعادة ملف السفير...' : 'Restoring your Ambassador pass...'}</span>
          </div>
        ) : !liveSignedInAmbassador ? (
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm overflow-hidden">
            {/* Mode Switch Header */}
            <div className="p-4 sm:p-6 border-b border-[#E6E2DC] dark:border-[#24313F] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 bg-[#FAF9F6] dark:bg-[#0F1720]">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                  {isAr ? 'جواز سفير رمسة' : 'AMBASSADOR PASS · PROFILE & CROSS-DEVICE SIGN-IN'}
                </p>
                <h2 className="font-serif text-lg sm:text-xl font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                  {authMode === 'create'
                    ? isAr
                      ? 'أنشئ ملف سفير شباب رمسة'
                      : 'Create Your Youth Ambassador Profile'
                    : isAr
                      ? 'سجّل الدخول بمعرف السفير والرمز السري'
                      : 'Sign In with Ambassador ID & 4-Digit PIN'}
                </h2>
              </div>

              <div className="inline-flex rounded-xl p-1 bg-[#EAE5DD] dark:bg-[#1C2632] self-start sm:self-center shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    setAuthMode('create');
                    setAuthError(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    authMode === 'create'
                      ? 'bg-[#6e262c] text-white shadow-xs'
                      : 'text-[#57534E] dark:text-[#CBD5E1] hover:text-[#1C1917] dark:hover:text-white'
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'ملف جديد' : 'Create Profile'}</span>
                </button>
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    setAuthMode('login');
                    setAuthError(null);
                  }}
                  className={`px-3 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-[#6e262c] text-white shadow-xs'
                      : 'text-[#57534E] dark:text-[#CBD5E1] hover:text-[#1C1917] dark:hover:text-white'
                  }`}
                >
                  <LogIn className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'تسجيل الدخول' : 'Log In'}</span>
                </button>
              </div>
            </div>

            {authMode === 'create' ? (
              <form onSubmit={handleCreateProfile} className="p-4 sm:p-6 space-y-5">
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  <div className="min-w-0">
                    <label
                      htmlFor="youth-display-name"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                    >
                      {isAr ? 'اسم العرض / اللقب' : 'Display Name / Nickname'}
                    </label>
                    <input
                      id="youth-display-name"
                      type="text"
                      maxLength={40}
                      value={displayName}
                      onChange={(e) => setDisplayName(e.target.value)}
                      placeholder={isAr ? 'مثال: زايد من ليوا' : 'e.g., Zayed from Liwa'}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] text-sm text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#6e262c] dark:focus:border-[#E2858D]"
                      required
                    />
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="youth-email-create"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                    >
                      <span className="inline-flex items-center gap-1">
                        <Mail className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                        <span>{isAr ? 'البريد الإلكتروني (خاص)' : 'Email (Private)'}</span>
                      </span>
                    </label>
                    <input
                      id="youth-email-create"
                      type="email"
                      dir="ltr"
                      maxLength={120}
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      placeholder="ambassador@example.com"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] text-sm text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#6e262c] dark:focus:border-[#E2858D]"
                      required
                    />
                    <p className="mt-1 text-[10px] text-[#57534E] dark:text-[#9BA8B5]">
                      {isAr ? 'محفوظ في قاعدة البيانات ولا يظهر في لوحة الشرف.' : 'Saved securely; never displayed on leaderboard.'}
                    </p>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="youth-school-level"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                    >
                      {isAr ? 'المرحلة الدراسية / الفئة' : 'Age / School Level'}
                    </label>
                    <select
                      id="youth-school-level"
                      value={schoolLevel}
                      onChange={(e) => setSchoolLevel(e.target.value as YouthSchoolLevel)}
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] text-sm text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#6e262c] dark:focus:border-[#E2858D]"
                    >
                      {SCHOOL_LEVEL_OPTIONS.map((opt) => (
                        <option key={opt.id} value={opt.id}>
                          {isAr ? opt.ar : opt.en}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="min-w-0">
                    <label
                      htmlFor="youth-pin-create"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                    >
                      {isAr ? 'رمز سري (٤ أرقام للدخول من أي جهاز)' : '4-Digit PIN (Cross-Device Login)'}
                    </label>
                    <input
                      id="youth-pin-create"
                      type="password"
                      inputMode="numeric"
                      pattern="\d{4}"
                      maxLength={4}
                      value={pinInput}
                      onChange={(e) => setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] text-sm tracking-[0.3em] text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#6e262c] dark:focus:border-[#E2858D]"
                      required
                    />
                  </div>
                </div>

                {/* Non-living heritage icon picker */}
                <div className="space-y-2">
                  <p className="text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
                    {isAr
                      ? 'اختر رمزك التراثي (نقوش وأدوات تراثية بدون كائنات حية)'
                      : 'Choose Your Non-Living Heritage Emblem'}
                  </p>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
                    {HERITAGE_ICON_OPTIONS.map((iconOpt) => {
                      const active = selectedIcon === iconOpt.id;
                      return (
                        <button
                          key={iconOpt.id}
                          type="button"
                          onClick={() => {
                            onPlayClick();
                            setSelectedIcon(iconOpt.id);
                          }}
                          className={`p-3 rounded-xl border text-center flex flex-col items-center justify-center gap-2 transition-all cursor-pointer ${
                            active
                              ? 'border-[#6e262c] dark:border-[#E2858D] bg-[#6e262c]/8 dark:bg-[#E2858D]/15 ring-1 ring-[#6e262c]/30'
                              : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0E151D] hover:border-[#9C6631]'
                          }`}
                        >
                          <YouthHeritageIcon iconId={iconOpt.id} className="w-8 h-8" />
                          <span className="text-[11px] font-semibold leading-tight text-[#1C1917] dark:text-[#EDEAE4] break-words">
                            {isAr ? iconOpt.ar : iconOpt.en}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {authError && (
                  <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#7F1D1D] rounded-xl px-3 py-2">
                    {authError}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3 pt-1">
                  <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                    {isAr
                      ? 'سيتم إنشاء معرف سفير فريد (مثل RY-4821) لتتمكن من الدخول به من أي جهاز.'
                      : 'You will receive a unique Ambassador ID (e.g. RY-4821) to sign in from any phone or laptop.'}
                  </p>
                  <button
                    type="submit"
                    disabled={submittingAuth}
                    className="ramsa-btn-tactile shrink-0 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#6e262c] hover:bg-[#5c1e24] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {submittingAuth ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <UserPlus className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {submittingAuth
                        ? isAr
                          ? 'جاري إنشاء الملف...'
                          : 'Creating Pass...'
                        : isAr
                          ? 'إنشاء ملف السفير'
                          : 'Create Ambassador Profile'}
                    </span>
                  </button>
                </div>
              </form>
            ) : (
              <form onSubmit={handleLoginProfile} className="p-4 sm:p-6 space-y-4">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div className="min-w-0">
                    <label
                      htmlFor="youth-login-id"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                    >
                      {isAr ? 'معرف السفير (مثال: RY-4821)' : 'Ambassador ID (e.g., RY-4821)'}
                    </label>
                    <input
                      id="youth-login-id"
                      type="text"
                      dir="ltr"
                      value={loginIdInput}
                      onChange={(e) => setLoginIdInput(e.target.value.toUpperCase())}
                      placeholder="RY-4821"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] text-sm font-mono uppercase text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#6e262c] dark:focus:border-[#E2858D]"
                      required
                    />
                  </div>
                  <div className="min-w-0">
                    <label
                      htmlFor="youth-login-pin"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                    >
                      {isAr ? 'الرمز السري (٤ أرقام)' : '4-Digit PIN'}
                    </label>
                    <input
                      id="youth-login-pin"
                      type="password"
                      inputMode="numeric"
                      pattern="\d{4}"
                      maxLength={4}
                      value={loginPinInput}
                      onChange={(e) => setLoginPinInput(e.target.value.replace(/\D/g, '').slice(0, 4))}
                      placeholder="••••"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] text-sm tracking-[0.3em] text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#6e262c] dark:focus:border-[#E2858D]"
                      required
                    />
                  </div>
                </div>

                {authError && (
                  <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#7F1D1D] rounded-xl px-3 py-2">
                    {authError}
                  </p>
                )}

                <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                  <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] inline-flex items-center gap-1.5">
                    <KeyRound className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                    <span>
                      {isAr
                        ? 'يُحفظ دخولك محلياً على هذا الجهاز تلقائياً.'
                        : 'Your pass stays cached on this device so you remain signed in.'}
                    </span>
                  </p>
                  <button
                    type="submit"
                    disabled={submittingAuth}
                    className="ramsa-btn-tactile shrink-0 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {submittingAuth ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <LogIn className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {submittingAuth
                        ? isAr
                          ? 'جاري الدخول...'
                          : 'Signing In...'
                        : isAr
                          ? 'تسجيل الدخول'
                          : 'Sign In to Pass'}
                    </span>
                  </button>
                </div>
              </form>
            )}
          </div>
        ) : (
          /* Signed-In Ambassador Card */
          (() => {
            const tier = getAmbassadorTierBadge(liveSignedInAmbassador.coins, isAr);
            return (
              <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm overflow-hidden">
                <div className="p-5 sm:p-6 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-5">
                  {/* Left: Icon + Identity */}
                  <div className="flex items-start sm:items-center gap-4 min-w-0">
                    <div className="w-16 h-16 sm:w-20 sm:h-20 rounded-2xl bg-[#FAF9F6] dark:bg-[#0E151D] border-2 border-[#D4A36A]/55 flex items-center justify-center shrink-0 shadow-xs">
                      <YouthHeritageIcon
                        iconId={liveSignedInAmbassador.heritageIcon}
                        className="w-11 h-11 sm:w-12 sm:h-12"
                      />
                    </div>

                    <div className="min-w-0 space-y-1.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${tier.toneClass}`}
                        >
                          <Award className="w-3 h-3 shrink-0" />
                          <span>
                            {currentRank ? `#${currentRank} · ` : ''}
                            {tier.title}
                          </span>
                        </span>
                      </div>

                      <h2 className="font-serif text-xl sm:text-2xl font-bold text-[#1C1917] dark:text-[#F4F1EA] break-words">
                        {liveSignedInAmbassador.displayName}
                      </h2>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#CBD5E1]">
                        <span className="font-medium">
                          {getSchoolLevelLabel(liveSignedInAmbassador.schoolLevel, isAr)}
                        </span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={handleCopyAmbassadorId}
                          dir="ltr"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#2C3A4A] hover:border-[#9C6631] font-mono text-xs font-bold text-[#6e262c] dark:text-[#F4A6AD] transition-colors cursor-pointer"
                          title={isAr ? 'انسخ معرف السفير للدخول من جهاز آخر' : 'Copy Ambassador ID'}
                        >
                          <span>{liveSignedInAmbassador.ambassadorId}</span>
                          {copiedId ? (
                            <Check className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 opacity-75" />
                          )}
                        </button>
                        {copiedId && (
                          <span className="text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                            {isAr ? 'تم النسخ!' : 'Copied ID!'}
                          </span>
                        )}
                      </div>
                    </div>
                  </div>

                  {/* Right: Ramsa Coin Balance + Sign Out */}
                  <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#E6E2DC] dark:border-[#24313F]">
                    <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#D4A36A]/45">
                      <RamsaCoinEmblem className="w-9 h-9 sm:w-10 sm:h-10" />
                      <div>
                        <p className="text-[10px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                          {isAr ? 'رصيد عملات رمسة' : 'RAMSA COINS'}
                        </p>
                        <div className="flex items-baseline gap-2">
                          <span className="font-serif text-2xl font-bold tabular-nums text-[#6e262c] dark:text-[#F4A6AD]">
                            {liveSignedInAmbassador.coins.toLocaleString()}
                          </span>
                          <span className="text-[11px] font-semibold text-[#57534E] dark:text-[#9BA8B5]">
                            {isAr
                              ? `(${liveSignedInAmbassador.tasksCompleted} مهمة)`
                              : `(${liveSignedInAmbassador.tasksCompleted} tasks)`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleSignOut}
                      className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-transparent hover:bg-[#FAF9F6] dark:hover:bg-[#1C2632] text-xs font-semibold text-[#57534E] dark:text-[#CBD5E1] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                    >
                      <LogOut className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAr ? 'تبديل الحساب' : 'Sign Out'}</span>
                    </button>
                  </div>
                </div>
                <SaduTrimDivider compact animate={false} />
              </div>
            );
          })()
        )}
      </ScrollReveal>

      {/* Main 2-Column Workspace: Guided Tasks Checklist + Live Monthly Leaderboard */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Guided Weekly & Ongoing Tasks Checklist (No Open Unmoderated Posting) */}
        <ScrollReveal className="lg:col-span-7 space-y-4">
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                  {isAr ? 'مهام وتحديات السفراء الموجهة' : 'GUIDED HERITAGE MISSIONS · NO FREE-TEXT POSTING'}
                </p>
                <h2 className="font-serif text-xl font-bold text-[#6e262c] dark:text-[#F4A6AD]">
                  {isAr ? 'المهام الأسبوعية واليومية' : 'Weekly & Daily Ambassador Tasks'}
                </h2>
              </div>
              {!liveSignedInAmbassador && (
                <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#2C3A4A] text-[#57534E] dark:text-[#9BA8B5]">
                  {isAr ? 'أنشئ ملفاً للمطالبة بالعملات' : 'Sign in above to claim coins'}
                </span>
              )}
            </div>

            {taskBannerMessage && (
              <div className="rounded-xl bg-[#1E4632]/10 dark:bg-[#7CD4A6]/14 border border-[#1E4632]/30 dark:border-[#7CD4A6]/35 px-3.5 py-2.5 text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{taskBannerMessage}</span>
              </div>
            )}

            {/* Task 1: Weekly Challenge (+150 Coins) */}
            <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#6e262c]/12 text-[#6e262c] dark:bg-[#E2858D]/15 dark:text-[#F4A6AD] text-[10px] font-bold uppercase tracking-wider">
                      {isAr ? 'تحدي أسبوعي' : 'Weekly Challenge'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9C6631] dark:text-[#D4A36A]">
                      <RamsaCoinEmblem className="w-4 h-4" />
                      <span>+150 {isAr ? 'عملة رمسة' : 'Coins'}</span>
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                    {isAr
                      ? 'تسجيل استكشاف حرف وصنّاع الظفرة (٣ حرف)'
                      : 'Al Dhafra Craft & Maker Discovery Check-in'}
                  </h3>
                  <p className="text-xs text-[#57534E] dark:text-[#CBD5E1]">
                    {isAr
                      ? 'استكشف أو حدّد ٣ حرف تقليدية في سوق الظفرة لهذا الأسبوع لتوثيق زيارتك.'
                      : 'Explore or check off 3 Emirati traditional crafts in Al Dhafra Souq for this week.'}
                  </p>
                </div>

                {isDiscoveryClaimed && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1E4632]/14 dark:bg-[#7CD4A6]/18 text-[#1E4632] dark:text-[#7CD4A6] text-[11px] font-bold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'مكتمل هذا الأسبوع' : 'Claimed This Week'}</span>
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
                {CRAFT_LIST.slice(0, 6).map((craft) => {
                  const checked = checkedDiscoveryCrafts.includes(craft.id);
                  return (
                    <button
                      key={craft.id}
                      type="button"
                      disabled={isDiscoveryClaimed}
                      onClick={() => handleToggleDiscoveryCraft(craft.id)}
                      className={`px-2.5 py-2 rounded-lg border text-start text-[11px] font-semibold flex items-center gap-1.5 transition-colors cursor-pointer disabled:opacity-65 disabled:cursor-default ${
                        checked
                          ? 'border-[#1E4632] dark:border-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/15 text-[#1E4632] dark:text-[#7CD4A6]'
                          : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-[#57534E] dark:text-[#CBD5E1]'
                      }`}
                    >
                      <CheckCircle2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          checked ? 'opacity-100' : 'opacity-30'
                        }`}
                      />
                      <span className="truncate">{isAr ? craft.shortLabelAr : craft.shortLabel}</span>
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    onOpenSouq();
                  }}
                  className="text-xs font-semibold text-[#6e262c] dark:text-[#F4A6AD] hover:underline inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Store className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'تصفح سوق الظفرة الكامل' : 'Open Al Dhafra Souq'}</span>
                </button>

                <button
                  type="button"
                  disabled={
                    !liveSignedInAmbassador ||
                    isDiscoveryClaimed ||
                    checkedDiscoveryCrafts.length < 3 ||
                    claimingCycleKey !== null
                  }
                  onClick={() =>
                    handleClaimTask(
                      discoveryCycleKey,
                      150,
                      isAr ? 'استكشاف ٣ حرف في الظفرة' : 'Craft Discovery Check-in'
                    )
                  }
                  className="ramsa-btn-tactile min-h-[38px] px-4 py-1.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  {claimingCycleKey === discoveryCycleKey ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <RamsaCoinEmblem className="w-4 h-4" />
                  )}
                  <span>
                    {isDiscoveryClaimed
                      ? isAr
                        ? 'تم الاستلام'
                        : 'Completed'
                      : isAr
                        ? `استلم +150 (${checkedDiscoveryCrafts.length}/3)`
                        : `Claim +150 (${checkedDiscoveryCrafts.length}/3)`}
                  </span>
                </button>
              </div>
            </div>

            {/* Task 2: Weekly Challenge (+200 Coins) */}
            <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#6e262c]/12 text-[#6e262c] dark:bg-[#E2858D]/15 dark:text-[#F4A6AD] text-[10px] font-bold uppercase tracking-wider">
                      {isAr ? 'تحدي أسبوعي' : 'Weekly Challenge'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9C6631] dark:text-[#D4A36A]">
                      <RamsaCoinEmblem className="w-4 h-4" />
                      <span>+200 {isAr ? 'عملة رمسة' : 'Coins'}</span>
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                    {isAr
                      ? 'التحقق من تفاصيل الحرف لمساعدة زوار السوق'
                      : 'Verify & Assist with Souq Craft Details'}
                  </h3>
                  <p className="text-xs text-[#57534E] dark:text-[#CBD5E1]">
                    {isAr ? verificationPrompt.questionAr : verificationPrompt.questionEn}
                  </p>
                </div>

                {isVerifyClaimed && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1E4632]/14 dark:bg-[#7CD4A6]/18 text-[#1E4632] dark:text-[#7CD4A6] text-[11px] font-bold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'مكتمل هذا الأسبوع' : 'Claimed This Week'}</span>
                  </span>
                )}
              </div>

              <div className="space-y-2">
                {verificationPrompt.options.map((opt) => {
                  const chosen = selectedVerifyAnswer === opt.id;
                  const isCorrectChosen = chosen && opt.id === 'correct';
                  const isWrongChosen = chosen && opt.id !== 'correct';
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      disabled={isVerifyClaimed}
                      onClick={() => handleSelectVerifyOption(opt.id)}
                      className={`w-full px-3 py-2 rounded-lg border text-start text-xs font-medium transition-colors cursor-pointer disabled:opacity-65 disabled:cursor-default ${
                        isCorrectChosen
                          ? 'border-[#1E4632] dark:border-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/15 text-[#1E4632] dark:text-[#7CD4A6] font-semibold'
                          : isWrongChosen
                            ? 'border-[#B91C1C] bg-[#FEF2F2] dark:bg-[#450A0A]/40 text-[#B91C1C] dark:text-[#FCA5A5]'
                            : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631]'
                      }`}
                    >
                      {isAr ? opt.ar : opt.en}
                    </button>
                  );
                })}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <span className="text-[11px] font-medium text-[#57534E] dark:text-[#9BA8B5]">
                  {verifyFeedback === 'correct'
                    ? isAr
                      ? 'إجابة موثقة وصحيحة!'
                      : 'Verified from Ramsa heritage catalog!'
                    : verifyFeedback === 'wrong'
                      ? isAr
                        ? 'تحقق من بطاقة الحرفة واختر الإجابة الدقيقة.'
                        : 'Try again — match the authentic oasis materials.'
                      : isAr
                        ? 'اختر المعلومة الدقيقة لإتمام التحقق.'
                        : 'Select the verified craft detail to unlock reward.'}
                </span>

                <button
                  type="button"
                  disabled={
                    !liveSignedInAmbassador ||
                    isVerifyClaimed ||
                    verifyFeedback !== 'correct' ||
                    claimingCycleKey !== null
                  }
                  onClick={() =>
                    handleClaimTask(
                      verifyCycleKey,
                      200,
                      isAr ? 'التحقق من تفاصيل الحرفة' : 'Souq Craft Verification'
                    )
                  }
                  className="ramsa-btn-tactile min-h-[38px] px-4 py-1.5 rounded-xl bg-[#6e262c] hover:bg-[#5c1e24] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  {claimingCycleKey === verifyCycleKey ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <RamsaCoinEmblem className="w-4 h-4" />
                  )}
                  <span>
                    {isVerifyClaimed
                      ? isAr
                        ? 'تم الاستلام'
                        : 'Completed'
                      : isAr
                        ? 'استلم +200'
                        : 'Claim +200'}
                  </span>
                </button>
              </div>
            </div>

            {/* Task 3: Daily / Ongoing Task (+50 Coins upon Moderator Review) */}
            <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="px-2 py-0.5 rounded-full bg-[#9C6631]/14 text-[#855220] dark:bg-[#D4A36A]/18 dark:text-[#E8BA84] text-[10px] font-bold uppercase tracking-wider">
                      {isAr ? 'مهمة يومية · مراجعة إشرافية' : 'Daily Task · Moderator Review'}
                    </span>
                    <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9C6631] dark:text-[#D4A36A]">
                      <RamsaCoinEmblem className="w-4 h-4" />
                      <span>
                        +50 {isAr ? 'عملة رمسة بعد الاعتماد' : 'Coins upon approval'}
                      </span>
                    </span>
                  </div>
                  <h3 className="text-sm sm:text-base font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                    {isAr
                      ? 'مشاركة معلومة موثقة عن مسار الظفرة أو النخيل'
                      : 'Share a Verified Souq Route Tip or Heritage Fact'}
                  </h3>
                </div>

                {isTipClaimed ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1E4632]/14 dark:bg-[#7CD4A6]/18 text-[#1E4632] dark:text-[#7CD4A6] text-[11px] font-bold shrink-0">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'معتمد اليوم' : 'Approved Today'}</span>
                  </span>
                ) : isTipPendingToday ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#9C6631]/14 dark:bg-[#D4A36A]/18 text-[#855220] dark:text-[#E8BA84] text-[11px] font-bold shrink-0">
                    <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                    <span>{isAr ? 'قيد المراجعة' : 'Pending Review'}</span>
                  </span>
                ) : null}
              </div>

              <div className="flex flex-wrap gap-1.5">
                {curatedShareTips.map((tip, idx) => (
                  <button
                    key={tip.id}
                    type="button"
                    disabled={isTipClaimed || isTipPendingToday}
                    onClick={() => {
                      onPlayClick();
                      setSelectedTipIndex(idx);
                    }}
                    className={`px-2.5 py-1 rounded-lg border text-[11px] font-semibold transition-colors cursor-pointer disabled:opacity-60 ${
                      selectedTipIndex === idx
                        ? 'border-[#9C6631] dark:border-[#D4A36A] bg-[#9C6631]/12 text-[#855220] dark:text-[#E8BA84]'
                        : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-[#57534E] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {isAr ? tip.titleAr : tip.titleEn}
                  </button>
                ))}
              </div>

              <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3 text-xs text-[#57534E] dark:text-[#CBD5E1] leading-relaxed">
                {isAr ? activeShareTip.textAr : activeShareTip.textEn}
              </div>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  disabled={isTipClaimed || isTipPendingToday}
                  onClick={handleCopyVerifiedTip}
                  className="min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#9C6631] text-xs font-semibold text-[#1C1917] dark:text-[#F4F1EA] inline-flex items-center gap-1.5 cursor-pointer disabled:opacity-50"
                >
                  {copiedTip ? (
                    <Check className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6]" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A]" />
                  )}
                  <span>
                    {copiedTip
                      ? isAr
                        ? 'تم نسخ المعلومة!'
                        : 'Tip Copied!'
                      : isAr
                        ? 'انسخ المعلومة الموثقة'
                        : 'Copy Verified Tip'}
                  </span>
                </button>

                <button
                  type="button"
                  disabled={
                    !liveSignedInAmbassador ||
                    isTipClaimed ||
                    isTipPendingToday ||
                    !hasCopiedTipForTask ||
                    weeklyLimitReached ||
                    claimingCycleKey !== null
                  }
                  onClick={handleSubmitVerifiedTipForModeration}
                  className="ramsa-btn-tactile min-h-[38px] px-4 py-1.5 rounded-xl bg-[#9C6631] hover:bg-[#855220] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  {claimingCycleKey === tipCycleKey ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <RamsaCoinEmblem className="w-4 h-4" />
                  )}
                  <span>
                    {isTipClaimed
                      ? isAr
                        ? 'تم الاعتماد اليوم'
                        : 'Approved Today'
                      : isTipPendingToday
                        ? isAr
                          ? 'بانتظار مراجعة المشرف'
                          : 'Pending Moderator Review'
                        : weeklyLimitReached
                          ? isAr
                            ? `اكتمل الحد (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS})`
                            : `Weekly Cap (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS})`
                          : isAr
                            ? 'إرسال للمراجعة (+50)'
                            : 'Submit Tip (+50)'}
                  </span>
                </button>
              </div>
            </div>
          </div>

          {/* Incoming Souq Help Requests & 100-Coin Guided Heritage Submissions (3/Week Cap) */}
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm p-5 sm:p-6 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                  {isAr
                    ? 'إرشاد زوار السوق · ٣ مشاركات أسبوعياً'
                    : 'SOUQ HELP REQUESTS & GUIDED HERITAGE GUIDE'}
                </p>
                <h2 className="font-serif text-xl font-bold text-[#6e262c] dark:text-[#F4A6AD]">
                  {isAr
                    ? 'أجب عن أسئلة الزوار أو أضف معلومة تراثية (+100 عملة)'
                    : 'Answer Souq Questions & Submit Heritage Guides (+100 Coins)'}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#D4A36A]/50 text-xs font-bold text-[#6e262c] dark:text-[#F4A6AD]">
                  <RamsaCoinEmblem className="w-4 h-4" />
                  <span>
                    {liveSignedInAmbassador
                      ? isAr
                        ? `${weeklySubmissionCount}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} هذا الأسبوع (${weekKey})`
                        : `${weeklySubmissionCount}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} this week`
                      : isAr
                        ? `الحد: ${MAX_WEEKLY_YOUTH_SUBMISSIONS}/أسبوع`
                        : `Cap: ${MAX_WEEKLY_YOUTH_SUBMISSIONS}/week`}
                  </span>
                </span>
              </div>
            </div>

            {/* Incoming Souq Visitor Help Requests */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <p className="text-xs font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                  {isAr
                    ? `استفسارات زوار السوق الواردة (${activeVisitorRequests.length})`
                    : `Incoming Souq Visitor Requests (${activeVisitorRequests.length})`}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    onOpenSouq();
                  }}
                  className="text-[11px] font-semibold text-[#6e262c] dark:text-[#F4A6AD] hover:underline cursor-pointer"
                >
                  {isAr ? 'فتح السوق' : 'View in Souq'}
                </button>
              </div>

              {activeVisitorRequests.length === 0 ? (
                <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-dashed border-[#E6E2DC] dark:border-[#24313F] p-4 text-xs text-[#57534E] dark:text-[#9BA8B5]">
                  {isAr
                    ? 'لا توجد أسئلة زوار مفتوحة حالياً. يمكنك إرسال معلومة تراثية موجهة أدناه.'
                    : 'No incoming Souq visitor questions right now. You can still submit a Guided Craft Heritage Note below!'}
                </div>
              ) : (
                <div className="space-y-2.5 max-h-[300px] overflow-y-auto pe-1">
                  {activeVisitorRequests.map((req) => {
                    const isSelected =
                      submissionMode === 'request-response' && selectedRequestId === req.id;
                    return (
                      <div
                        key={req.id}
                        className={`rounded-xl border p-3.5 space-y-2 transition-colors ${
                          isSelected
                            ? 'border-[#6e262c] dark:border-[#E2858D] bg-[#6e262c]/5 dark:bg-[#E2858D]/10'
                            : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0E151D]'
                        }`}
                      >
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex flex-wrap items-center gap-1.5">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#9C6631]/14 text-[#855220] dark:bg-[#D4A36A]/18 dark:text-[#E8BA84] text-[10px] font-bold">
                              <MessageSquare className="w-3 h-3 shrink-0" />
                              <span>{getRequestCategoryLabel(req.category, isAr)}</span>
                            </span>
                            {req.approvedResponseCount > 0 && (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#1E4632]/12 dark:bg-[#7CD4A6]/15 text-[#1E4632] dark:text-[#7CD4A6] text-[10px] font-bold">
                                <CheckCircle2 className="w-3 h-3 shrink-0" />
                                <span>
                                  {isAr
                                    ? `${req.approvedResponseCount} إجابة موثقة`
                                    : `${req.approvedResponseCount} guided ${req.approvedResponseCount === 1 ? 'reply' : 'replies'}`}
                                </span>
                              </span>
                            )}
                          </div>

                          <div className="flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => {
                                onPlayClick();
                                setSubmissionMode('request-response');
                                setSelectedRequestId(req.id);
                                setContributionError(null);
                              }}
                              className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-[#6e262c] text-white'
                                  : 'bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#2C3A4A] text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#6e262c]'
                              }`}
                            >
                              {isSelected
                                ? isAr
                                  ? 'محدد للإجابة'
                                  : 'Selected'
                                : isAr
                                  ? 'أجب (+100)'
                                  : 'Answer (+100)'}
                            </button>

                            <button
                              type="button"
                              disabled={flaggingRequestId === req.id}
                              onClick={() => handleFlagVisitorRequest(req.id)}
                              title={isAr ? 'إبلاغ عن هذا السؤال للمشرف' : 'Flag / Report request for review'}
                              className="inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FFFFFF] dark:bg-[#131B24] text-[11px] font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:border-[#B91C1C] hover:text-[#B91C1C] transition-colors cursor-pointer disabled:opacity-50"
                            >
                              <Flag className="w-3 h-3 shrink-0" />
                              <span>{isAr ? 'إبلاغ' : 'Flag'}</span>
                            </button>
                          </div>
                        </div>

                        <p className="text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#F4F1EA] break-words">
                          {req.questionText}
                        </p>
                        <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                          {isAr ? `من: ${req.requesterName}` : `Asked by ${req.requesterName}`}
                        </p>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {/* 100-Coin Guided Heritage Submission Form */}
            <form
              onSubmit={handleSubmitGuidedContribution}
              className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3.5"
            >
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="inline-flex rounded-xl p-1 bg-[#EAE5DD] dark:bg-[#1C2632]">
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setSubmissionMode('request-response');
                      setContributionError(null);
                    }}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      submissionMode === 'request-response'
                        ? 'bg-[#6e262c] text-white'
                        : 'text-[#57534E] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {isAr ? 'إجابة على استفسار زائر' : 'Reply to Souq Request'}
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setSubmissionMode('heritage-contribution');
                      setContributionError(null);
                    }}
                    className={`px-3 py-1 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer ${
                      submissionMode === 'heritage-contribution'
                        ? 'bg-[#6e262c] text-white'
                        : 'text-[#57534E] dark:text-[#CBD5E1]'
                    }`}
                  >
                    {isAr ? 'معلومة حرفة تراثية' : 'Guided Craft Note'}
                  </button>
                </div>

                <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9C6631] dark:text-[#D4A36A]">
                  <RamsaCoinEmblem className="w-4 h-4" />
                  <span>
                    {isAr
                      ? '+100 عملة عند موافقة المشرف'
                      : '+100 Coins upon Moderator approval'}
                  </span>
                </span>
              </div>

              {submissionMode === 'request-response' ? (
                selectedVisitorRequest ? (
                  <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] px-3 py-2 text-xs">
                    <span className="font-bold text-[#9C6631] dark:text-[#D4A36A]">
                      {isAr ? 'السؤال المحدد: ' : 'Replying to: '}
                    </span>
                    <span className="text-[#1C1917] dark:text-[#EDEAE4]">
                      {selectedVisitorRequest.questionText}
                    </span>
                  </div>
                ) : (
                  <p className="text-xs text-[#57534E] dark:text-[#9BA8B5]">
                    {isAr
                      ? 'لا يوجد استفسار محدد. اختر استفساراً من الأعلى أو انتقل إلى "معلومة حرفة تراثية".'
                      : 'No visitor request selected. Pick a question above or switch to "Guided Craft Note".'}
                  </p>
                )
              ) : (
                <div className="space-y-1.5">
                  <label
                    htmlFor="youth-guided-craft-select"
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
                  >
                    {isAr ? 'اختر الحرفة الإماراتية:' : 'Select Emirati Heritage Craft:'}
                  </label>
                  <select
                    id="youth-guided-craft-select"
                    value={selectedCraftId}
                    onChange={(e) => setSelectedCraftId(e.target.value as CraftId)}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FFFFFF] dark:bg-[#131B24] text-xs sm:text-sm text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#6e262c]"
                  >
                    {CRAFT_LIST.map((craft) => (
                      <option key={craft.id} value={craft.id}>
                        {isAr ? craft.shortLabelAr : craft.shortLabel}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="youth-guided-response-text"
                    className="font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
                  >
                    {isAr
                      ? 'اكتب إرشاداً موثقاً ومناسباً للعائلات (بدون روابط أو أرقام هواتف):'
                      : 'Write a family-friendly heritage note (no links, emails, or phone numbers):'}
                  </label>
                  <span className="text-[11px] tabular-nums text-[#57534E] dark:text-[#9BA8B5]">
                    {contributionText.length}/240
                  </span>
                </div>
                <textarea
                  id="youth-guided-response-text"
                  rows={3}
                  maxLength={240}
                  disabled={!liveSignedInAmbassador || weeklyLimitReached || submittingContribution}
                  value={contributionText}
                  onChange={(e) => setContributionText(e.target.value)}
                  placeholder={
                    isAr
                      ? 'مثال: يمكنك مشاهدة نسج السدو الأصيل في جناح الحرفيات بسوق الظفرة والتعرف على صبغ الصوف بالحناء.'
                      : 'e.g., Visit the Liwa artisan stalls in Al Dhafra Souq to see hand-spun Al-Sadu weaving dyed with natural henna.'
                  }
                  className="w-full px-3 py-2.5 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FFFFFF] dark:bg-[#131B24] text-xs sm:text-sm text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#6e262c] disabled:opacity-60"
                />
              </div>

              {contributionError && (
                <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#7F1D1D] rounded-xl px-3 py-2">
                  {contributionError}
                </p>
              )}

              {contributionSuccess && (
                <p className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/14 border border-[#1E4632]/30 rounded-xl px-3 py-2 flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{contributionSuccess}</span>
                </p>
              )}

              <div className="flex flex-wrap items-center justify-between gap-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {!liveSignedInAmbassador
                    ? isAr
                      ? 'سجّل الدخول أو أنشئ ملف سفير أعلاه لإرسال المشاركات.'
                      : 'Sign in above to submit guided contributions.'
                    : weeklyLimitReached
                      ? isAr
                        ? `تم استنفاد الحد الأسبوعي (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS}) لهذا الأسبوع (${weekKey}).`
                        : `Weekly limit reached (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS}) for ${weekKey}.`
                      : isAr
                        ? `متبقي لك ${remainingWeeklySubmissions} من ${MAX_WEEKLY_YOUTH_SUBMISSIONS} مشاركات هذا الأسبوع.`
                        : `${remainingWeeklySubmissions} of ${MAX_WEEKLY_YOUTH_SUBMISSIONS} weekly submissions remaining (${weekKey}).`}
                </p>

                <button
                  type="submit"
                  disabled={
                    !liveSignedInAmbassador ||
                    weeklyLimitReached ||
                    submittingContribution ||
                    (submissionMode === 'request-response' && !selectedVisitorRequest)
                  }
                  className="ramsa-btn-tactile min-h-[40px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                >
                  {submittingContribution ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                  ) : (
                    <Send className="w-3.5 h-3.5 shrink-0" />
                  )}
                  <span>
                    {isAr ? 'إرسال للمراجعة (+100)' : 'Submit for Review (+100)'}
                  </span>
                </button>
              </div>
            </form>

            {/* Ambassador's Own Recent Submissions Status */}
            {liveSignedInAmbassador && myRecentSubmissions.length > 0 && (
              <div className="space-y-2 pt-2 border-t border-[#E6E2DC] dark:border-[#24313F]">
                <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#57534E] dark:text-[#9BA8B5]">
                  {isAr ? 'حالة مشاركاتك الأخيرة' : 'YOUR RECENT SUBMISSIONS'}
                </p>
                <div className="space-y-1.5">
                  {myRecentSubmissions.map((sub) => (
                    <div
                      key={sub.id}
                      className="rounded-lg bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] px-3 py-2 flex items-center justify-between gap-2 text-xs"
                    >
                      <p className="text-[#1C1917] dark:text-[#EDEAE4] truncate">
                        {sub.responseText}
                      </p>
                      <span
                        className={`shrink-0 px-2 py-0.5 rounded-full text-[10px] font-bold ${
                          sub.status === 'approved'
                            ? 'bg-[#1E4632]/14 text-[#1E4632] dark:bg-[#7CD4A6]/18 dark:text-[#7CD4A6]'
                            : sub.status === 'rejected' || sub.status === 'flagged'
                              ? 'bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#450A0A]/50 dark:text-[#FCA5A5]'
                              : 'bg-[#9C6631]/14 text-[#855220] dark:bg-[#D4A36A]/18 dark:text-[#E8BA84]'
                        }`}
                      >
                        {sub.status === 'approved'
                          ? isAr
                            ? `معتمد (+${sub.coinReward})`
                            : `Approved (+${sub.coinReward})`
                          : sub.status === 'rejected'
                            ? isAr
                              ? 'مرفوض'
                              : 'Rejected'
                            : sub.status === 'flagged'
                              ? isAr
                                ? 'مُبلّغ عنه'
                                : 'Flagged'
                              : isAr
                                ? 'قيد المراجعة'
                                : 'Pending Review'}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}
          </div>
        </ScrollReveal>

        {/* Live Monthly Leaderboard & #1 Spotlight */}
        <ScrollReveal className="lg:col-span-5 space-y-4">
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[#E6E2DC] dark:border-[#24313F]">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                    {isAr ? `لوحة شرف ${monthLabel}` : `LIVE LEADERBOARD · ${monthLabel}`}
                  </p>
                  <h2 className="font-serif text-xl font-bold text-[#6e262c] dark:text-[#F4A6AD]">
                    {isAr ? 'ترتيب سفراء شباب رمسة' : 'Monthly Youth Leaderboard'}
                  </h2>
                </div>
                <Trophy className="w-6 h-6 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {!leaderboardLoaded ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#57534E] dark:text-[#9BA8B5]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#6e262c] dark:text-[#E2858D]" />
                  <span>{isAr ? 'جاري تحميل الترتيب المباشر...' : 'Loading live leaderboard...'}</span>
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-dashed border-[#D4A36A]/55 p-6 text-center space-y-2">
                  <div className="flex justify-center">
                    <RamsaCoinEmblem className="w-11 h-11" />
                  </div>
                  <h3 className="font-serif text-base font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                    {isAr ? 'كن أول سفير لشباب رمسة!' : 'Be the First Ramsa Youth Ambassador!'}
                  </h3>
                  <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                    {isAr
                      ? 'لا توجد ملفات سفراء مسجلة بعد لهذا الشهر. أنشئ ملفك الآن وابدأ بجمع عملات رمسة التراثية.'
                      : 'No Ambassador profiles exist yet. Create your profile above and claim your first mission to lead this month’s spotlight.'}
                  </p>
                </div>
              ) : (
                <>
                  {/* #1 Ambassador of the Month Spotlight Card */}
                  {topAmbassador && (
                    <div className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#FAF9F6] via-[#F7EFE4] to-[#EFE2CE] dark:from-[#1B1713] dark:via-[#241B14] dark:to-[#191511] border border-[#D4A36A]/65 p-4 space-y-3 shadow-xs">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#6e262c] text-white text-[10px] font-bold uppercase tracking-wider">
                          <Trophy className="w-3 h-3 shrink-0" />
                          <span>
                            {isAr ? '#١ سفير الشهر في الظفرة' : '#1 Ambassador of the Month'}
                          </span>
                        </span>
                        <span className="text-[11px] font-mono font-bold text-[#9C6631] dark:text-[#D4A36A]">
                          {topAmbassador.ambassadorId}
                        </span>
                      </div>

                      <div className="flex items-center justify-between gap-3">
                        <div className="flex items-center gap-3 min-w-0">
                          <div className="w-12 h-12 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#D4A36A]/60 flex items-center justify-center shrink-0">
                            <YouthHeritageIcon
                              iconId={topAmbassador.heritageIcon}
                              className="w-8 h-8"
                            />
                          </div>
                          <div className="min-w-0">
                            <p className="font-serif text-base font-bold text-[#1C1917] dark:text-[#F4F1EA] truncate">
                              {topAmbassador.displayName}
                            </p>
                            <p className="text-[11px] font-medium text-[#57534E] dark:text-[#CBD5E1] truncate">
                              {getSchoolLevelLabel(topAmbassador.schoolLevel, isAr)}
                            </p>
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFFFF]/90 dark:bg-[#131B24]/90 border border-[#D4A36A]/50 shrink-0">
                          <RamsaCoinEmblem className="w-5 h-5" />
                          <span className="font-serif text-lg font-bold tabular-nums text-[#6e262c] dark:text-[#F4A6AD]">
                            {topAmbassador.coins.toLocaleString()}
                          </span>
                        </div>
                      </div>
                    </div>
                  )}

                  {/* Full Ranked Leaderboard List */}
                  <ul className="space-y-2">
                    {leaderboard.map((entry, idx) => {
                      const isSelf =
                        liveSignedInAmbassador?.ambassadorId === entry.ambassadorId;
                      return (
                        <li
                          key={entry.ambassadorId}
                          className={`rounded-xl border px-3 py-2.5 flex items-center justify-between gap-2.5 ${
                            isSelf
                              ? 'border-[#6e262c] dark:border-[#E2858D] bg-[#6e262c]/6 dark:bg-[#E2858D]/10'
                              : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0E151D]'
                          }`}
                        >
                          <div className="flex items-center gap-2.5 min-w-0">
                            <span
                              className={`w-6 h-6 rounded-full flex items-center justify-center text-[11px] font-bold tabular-nums shrink-0 ${
                                idx === 0
                                  ? 'bg-[#D4A36A] text-[#1C1917]'
                                  : idx === 1
                                    ? 'bg-[#CBD5E1] text-[#1C1917]'
                                    : idx === 2
                                      ? 'bg-[#A64B2A] text-white'
                                      : 'bg-[#EAE5DD] dark:bg-[#1C2632] text-[#57534E] dark:text-[#CBD5E1]'
                              }`}
                            >
                              {idx + 1}
                            </span>

                            <div className="w-8 h-8 rounded-lg bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#2C3A4A] flex items-center justify-center shrink-0">
                              <YouthHeritageIcon
                                iconId={entry.heritageIcon}
                                className="w-5 h-5"
                              />
                            </div>

                            <div className="min-w-0">
                              <p className="text-xs sm:text-sm font-bold text-[#1C1917] dark:text-[#F4F1EA] truncate">
                                {entry.displayName}
                                {isSelf && (
                                  <span className="ms-1.5 text-[10px] font-semibold text-[#6e262c] dark:text-[#F4A6AD]">
                                    ({isAr ? 'أنت' : 'You'})
                                  </span>
                                )}
                              </p>
                              <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] truncate">
                                {getSchoolLevelLabel(entry.schoolLevel, isAr)} ·{' '}
                                {isAr
                                  ? `${entry.tasksCompleted} مهمة`
                                  : `${entry.tasksCompleted} tasks`}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-1.5 shrink-0">
                            <RamsaCoinEmblem className="w-4 h-4" />
                            <span className="text-xs sm:text-sm font-bold tabular-nums text-[#6e262c] dark:text-[#F4A6AD]">
                              {entry.coins.toLocaleString()}
                            </span>
                          </div>
                        </li>
                      );
                    })}
                  </ul>
                </>
              )}
            </div>

            <SaduTrimDivider compact animate={false} />
          </div>

          <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 flex items-start gap-2.5 text-xs text-[#57534E] dark:text-[#CBD5E1]">
            <Compass className="w-4 h-4 text-[#1E4632] dark:text-[#7CD4A6] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {isAr
                ? 'جميع أنشطة شباب رمسة منظمة وآمنة ومرتبطة مباشرة بكتالوج التراث الإماراتي الموثق في الظفرة.'
                : 'All Ramsa Youth missions are structured, guided heritage activities verified against Al Dhafra’s official craft catalog.'}
            </p>
          </div>
        </ScrollReveal>
      </div>

      {/* Passcode-Protected Ramsa Moderator Queue */}
      <ScrollReveal>
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm overflow-hidden">
          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-[#FAF9F6] dark:bg-[#0F1720] border-b border-[#E6E2DC] dark:border-[#24313F]">
            <div className="min-w-0 space-y-1">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
                {moderatorUnlocked ? (
                  <Unlock className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6]" />
                ) : (
                  <Lock className="w-3.5 h-3.5" />
                )}
                <span>
                  {isAr ? 'بوابة إشراف شباب رمسة' : 'RAMSA MODERATOR QUEUE'}
                </span>
              </p>
              <h2 className="font-serif text-lg sm:text-xl font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                {isAr
                  ? 'مراجعة مشاركات السفراء واستفسارات الزوار'
                  : 'Review Youth Submissions & Visitor Help Requests'}
              </h2>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <span className="px-2.5 py-1 rounded-full bg-[#6e262c]/10 dark:bg-[#E2858D]/15 text-[#6e262c] dark:text-[#F4A6AD] text-[11px] font-bold">
                {isAr
                  ? `${pendingOrFlaggedSubmissions.length + pendingOrFlaggedRequests.length} بانتظار المراجعة`
                  : `${pendingOrFlaggedSubmissions.length + pendingOrFlaggedRequests.length} items in queue`}
              </span>
              {moderatorUnlocked && (
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    setModeratorUnlocked(false);
                    setModeratorActionMessage(null);
                  }}
                  className="px-3 py-1.5 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#57534E] dark:text-[#CBD5E1] hover:border-[#6e262c] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <Lock className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'قفل البوابة' : 'Lock Queue'}</span>
                </button>
              )}
            </div>
          </div>

          {!moderatorUnlocked ? (
            <form
              onSubmit={handleUnlockModeratorQueue}
              className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-end gap-3"
            >
              <div className="flex-1 min-w-0">
                <label
                  htmlFor="youth-moderator-passcode"
                  className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                >
                  {isAr
                    ? 'أدخل رمز المشرف لفتح قائمة المراجعة والاعتماد:'
                    : 'Enter Ramsa Moderator Passcode to Approve, Reject, or Dismiss Flags:'}
                </label>
                <input
                  id="youth-moderator-passcode"
                  type="password"
                  value={moderatorPasscode}
                  onChange={(e) => setModeratorPasscode(e.target.value)}
                  placeholder={isAr ? 'رمز المشرف...' : 'Enter moderator passcode'}
                  className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] text-sm text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#6e262c]"
                  required
                />
                {moderatorError && (
                  <p className="mt-2 text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5]">
                    {moderatorError}
                  </p>
                )}
              </div>

              <button
                type="submit"
                disabled={verifyingModerator}
                className="ramsa-btn-tactile shrink-0 min-h-[42px] px-5 py-2 rounded-xl bg-[#6e262c] hover:bg-[#5c1e24] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer"
              >
                {verifyingModerator ? (
                  <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                ) : (
                  <Unlock className="w-4 h-4 shrink-0" />
                )}
                <span>{isAr ? 'فتح قائمة الإشراف' : 'Unlock Moderator Queue'}</span>
              </button>
            </form>
          ) : (
            <div className="p-5 sm:p-6 space-y-5">
              {moderatorActionMessage && (
                <div className="rounded-xl bg-[#1E4632]/10 dark:bg-[#7CD4A6]/14 border border-[#1E4632]/30 px-3.5 py-2.5 text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{moderatorActionMessage}</span>
                </div>
              )}

              {/* Pending & Flagged Youth Submissions */}
              <div className="space-y-2.5">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#6e262c] dark:text-[#F4A6AD]">
                  {isAr
                    ? `مشاركات السفراء بانتظار المراجعة (${pendingOrFlaggedSubmissions.length})`
                    : `Pending & Flagged Youth Submissions (${pendingOrFlaggedSubmissions.length})`}
                </h3>

                {pendingOrFlaggedSubmissions.length === 0 ? (
                  <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4">
                    {isAr
                      ? 'لا توجد مشاركات بانتظار المراجعة حالياً.'
                      : 'All Youth submissions have been reviewed.'}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {pendingOrFlaggedSubmissions.map((sub) => {
                      const busy = moderatingItemId === sub.id;
                      const isFlagged = sub.status === 'flagged' || sub.flagsCount > 0;
                      return (
                        <div
                          key={sub.id}
                          className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-2.5"
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 text-xs">
                              <span className="font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                                {sub.ambassadorName}
                              </span>
                              <span className="font-mono text-[11px] text-[#9C6631] dark:text-[#D4A36A]">
                                {sub.ambassadorId}
                              </span>
                              <span className="px-2 py-0.5 rounded-full bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#2C3A4A] text-[10px] font-semibold text-[#57534E] dark:text-[#CBD5E1]">
                                {sub.submissionType === 'request-response'
                                  ? isAr
                                    ? 'إجابة زائر'
                                    : 'Visitor Reply'
                                  : sub.submissionType === 'verified-tip'
                                    ? isAr
                                      ? 'معلومة موثقة'
                                      : 'Verified Tip'
                                    : isAr
                                      ? `بطاقة حرفة${sub.craftId ? ` · ${sub.craftId}` : ''}`
                                      : `Craft Guide${sub.craftId ? ` · ${sub.craftId}` : ''}`}
                              </span>
                              {isFlagged && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#450A0A]/60 dark:text-[#FCA5A5] text-[10px] font-bold">
                                  <AlertTriangle className="w-3 h-3 shrink-0" />
                                  <span>
                                    {isAr
                                      ? `مُبلّغ عنه (${sub.flagsCount})`
                                      : `Flagged (${sub.flagsCount})`}
                                  </span>
                                </span>
                              )}
                            </div>

                            <span className="text-[11px] font-mono text-[#57534E] dark:text-[#9BA8B5]">
                              {sub.weekKey} · +{sub.coinReward}
                            </span>
                          </div>

                          {sub.requestExcerpt && (
                            <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] rounded-lg px-2.5 py-1.5">
                              {isAr ? 'رداً على: ' : 'Re: '}
                              {sub.requestExcerpt}
                            </p>
                          )}

                          <p className="text-xs sm:text-sm text-[#1C1917] dark:text-[#F4F1EA] break-words">
                            {sub.responseText}
                          </p>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleModerateSubmission(sub.id, 'approve')}
                              className="px-3 py-1.5 rounded-lg bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                            >
                              <Check className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {isAr
                                  ? `اعتماد (+${sub.coinReward})`
                                  : `Approve (+${sub.coinReward})`}
                              </span>
                            </button>

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleModerateSubmission(sub.id, 'reject')}
                              className="px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>{isAr ? 'رفض' : 'Reject'}</span>
                            </button>

                            {isFlagged && (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleModerateSubmission(sub.id, 'dismiss-flag')}
                                className="px-3 py-1.5 rounded-lg border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                              >
                                <Flag className="w-3.5 h-3.5 shrink-0" />
                                <span>{isAr ? 'تجاهل البلاغ' : 'Dismiss Flag'}</span>
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              {/* Pending & Flagged Visitor Help Requests */}
              <div className="space-y-2.5 pt-3 border-t border-[#E6E2DC] dark:border-[#24313F]">
                <h3 className="text-xs font-bold uppercase tracking-[0.12em] text-[#9C6631] dark:text-[#D4A36A]">
                  {isAr
                    ? `استفسارات الزوار الواردة والمُبلّغ عنها (${pendingOrFlaggedRequests.length})`
                    : `Pending & Flagged Visitor Help Requests (${pendingOrFlaggedRequests.length})`}
                </h3>

                {pendingOrFlaggedRequests.length === 0 ? (
                  <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4">
                    {isAr
                      ? 'لا توجد استفسارات زوار بانتظار المراجعة أو مُبلّغ عنها حالياً.'
                      : 'No pending or flagged visitor questions right now.'}
                  </p>
                ) : (
                  <div className="space-y-2.5">
                    {pendingOrFlaggedRequests.map((req) => {
                      const busy = moderatingItemId === req.id;
                      const isFlagged = req.status === 'flagged' || req.flagsCount > 0;
                      return (
                        <div
                          key={req.id}
                          className={`rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border p-4 space-y-2 ${
                            isFlagged
                              ? 'border-[#FECACA] dark:border-[#7F1D1D]'
                              : 'border-[#E6E2DC] dark:border-[#24313F]'
                          }`}
                        >
                          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                            <span className="font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                              {req.requesterName} · {getRequestCategoryLabel(req.category, isAr)}
                            </span>
                            {isFlagged ? (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#450A0A]/60 dark:text-[#FCA5A5] text-[10px] font-bold">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>
                                  {isAr ? `${req.flagsCount} بلاغ` : `${req.flagsCount} flags`}
                                </span>
                              </span>
                            ) : (
                              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#9C6631]/14 text-[#855220] dark:bg-[#D4A36A]/18 dark:text-[#E8BA84] text-[10px] font-bold">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>{isAr ? 'بانتظار المراجعة' : 'Pending Review'}</span>
                              </span>
                            )}
                          </div>

                          <p className="text-xs sm:text-sm text-[#1C1917] dark:text-[#F4F1EA] break-words">
                            {req.questionText}
                          </p>

                          <div className="flex flex-wrap items-center gap-2 pt-1">
                            {isFlagged ? (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleModerateRequest(req.id, 'dismiss-flag')}
                                className="px-3 py-1.5 rounded-lg bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5 shrink-0" />
                                <span>{isAr ? 'تجاهل البلاغ واستعادة السؤال' : 'Dismiss Flag & Restore'}</span>
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={busy}
                                onClick={() => handleModerateRequest(req.id, 'approve')}
                                className="px-3 py-1.5 rounded-lg bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                              >
                                <Check className="w-3.5 h-3.5 shrink-0" />
                                <span>{isAr ? 'اعتماد ونشر السؤال' : 'Approve Request'}</span>
                              </button>
                            )}

                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => handleModerateRequest(req.id, 'reject')}
                              className="px-3 py-1.5 rounded-lg bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                            >
                              <XCircle className="w-3.5 h-3.5 shrink-0" />
                              <span>
                                {isFlagged
                                  ? isAr
                                    ? 'إبقاء مخفياً'
                                    : 'Keep Rejected / Hidden'
                                  : isAr
                                    ? 'رفض'
                                    : 'Reject'}
                              </span>
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
          <SaduTrimDivider compact animate={false} />
        </div>
      </ScrollReveal>
    </section>
  );
};
