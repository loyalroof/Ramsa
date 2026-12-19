import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Award,
  BookOpen,
  Check,
  CheckCircle2,
  Clock,
  Compass,
  Copy,
  FileCheck2,
  Flag,
  Gift,
  Handshake,
  Info,
  KeyRound,
  Loader2,
  Lock,
  LogIn,
  LogOut,
  Mail,
  MapPin,
  MessageSquare,
  Send,
  ShieldCheck,
  Store,
  Ticket,
  Trash2,
  Trophy,
  UserPlus,
  X,
} from 'lucide-react';
import ramsaLogoImg from '../assets/images/ramsa_logo.png';
import { CRAFT_LIST, CRAFT_STORIES, PALM_LORE, REGIONAL_DESTINATIONS } from '../data/heritageData';
import type { Lang } from '../i18n/translations';
import type {
  CraftId,
  YouthAmbassador,
  YouthCertificateRequestRecord,
  YouthHelpRequest,
  YouthHeritageIconId,
  YouthRedemptionRecord,
  YouthRequestCategory,
  YouthSchoolLevel,
  YouthSubmission,
  YouthSubmissionType,
} from '../types';
import {
  MAX_WEEKLY_YOUTH_SUBMISSIONS,
  YOUTH_CERTIFICATE_MIN_HOURS,
  YOUTH_VOLUNTEERING_COIN_COST,
  claimYouthTaskInFirestore,
  createYouthAmbassadorInFirestore,
  deleteYouthAmbassadorInFirestore,
  flagYouthRequestInFirestore,
  loginYouthAmbassadorInFirestore,
  normalizeNumericPin,
  normalizeYouthAmbassadorId,
  redeemYouthVolunteeringHoursInFirestore,
  requestYouthCertificateInFirestore,
  submitYouthContributionInFirestore,
  subscribeToDashboardCounters,
  subscribeToYouthCertificateRequests,
  subscribeToYouthHelpRequests,
  subscribeToYouthLeaderboard,
  subscribeToYouthRedemptions,
  subscribeToYouthSubmissions,
} from '../utils/firestoreDashboard';
import {
  CERTIFICATE_NAME_MAX_LENGTH,
  clearYouthAmbassadorSession,
  loadIssuedVolunteeringCertTiers,
  loadVolunteeringCertificateNameLock,
  loadYouthAmbassadorSession,
  loadYouthFactCheckAttempt,
  loadYouthQuizAttempt,
  markVolunteeringCertTierIssued,
  normalizeCertificateDisplayName,
  resolveLockedCertificateName,
  saveVolunteeringCertificateNameLock,
  saveYouthAmbassadorSession,
  saveYouthFactCheckAttempt,
  saveYouthQuizAttempt,
  type IssuedVolunteeringCertTierMap,
  type VolunteeringCertificateNameLock,
} from '../utils/localProgress';
import { validateStructuredYouthText } from '../utils/youthModeration';
import { CulturalCertificate } from './CulturalCertificate';
import { ScrollReveal } from './ScrollReveal';
import { DatePalmAccent, SaduTrimDivider } from './SaduTrimDivider';
import { isNetworkOffline, useOnlineStatus } from '../hooks/useOnlineStatus';

interface RamsaYouthSectionProps {
  lang: Lang;
  exploredCraftIds: CraftId[];
  onOpenSouq: (craftId?: CraftId) => void;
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

function getEpochDayIndex(dayKey: string): number {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dayKey);
  if (!match) return 0;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  return Math.floor(Date.UTC(year, month - 1, day) / 86400000);
}

function getIsoWeekIndex(weekKey: string): number {
  const match = /^(\d{4})-W(\d{2})$/.exec(weekKey);
  if (!match) return 0;
  const year = Number(match[1]);
  const week = Number(match[2]);
  const jan4 = new Date(Date.UTC(year, 0, 4));
  const jan4Day = jan4.getUTCDay() || 7;
  const week1ThursdayMs = jan4.getTime() + (4 - jan4Day) * 86400000;
  const targetThursdayMs = week1ThursdayMs + (week - 1) * 7 * 86400000;
  return Math.floor(targetThursdayMs / (7 * 86400000));
}

function rotateArrayByOffset<T>(items: readonly T[], offset: number): T[] {
  if (items.length <= 1) return [...items];
  const shift = ((offset % items.length) + items.length) % items.length;
  return [...items.slice(shift), ...items.slice(0, shift)];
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
  exploredCraftIds,
  onOpenSouq,
  onPlayClick,
  onPlayConfirm,
  onBackToVisitor,
}) => {
  const isAr = lang === 'ar';
  const isOnline = useOnlineStatus();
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
  const [guardianConfirmed, setGuardianConfirmed] = useState(false);
  const [guardianError, setGuardianError] = useState<string | null>(null);
  const [submittingAuth, setSubmittingAuth] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  // Login form state
  const [loginIdInput, setLoginIdInput] = useState('');
  const [loginPinInput, setLoginPinInput] = useState('');

  // Copy feedback
  const [copiedId, setCopiedId] = useState(false);

  // Guided task interaction states
  const [selectedVerifyAnswer, setSelectedVerifyAnswer] = useState<string | null>(null);
  const [verifyFeedback, setVerifyFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [selectedFactAnswer, setSelectedFactAnswer] = useState<string | null>(null);
  const [factFeedback, setFactFeedback] = useState<'correct' | 'wrong' | null>(null);
  const [selectedTipIndex, setSelectedTipIndex] = useState<number>(0);
  const [verifiedTipText, setVerifiedTipText] = useState('');
  const [tipFormError, setTipFormError] = useState<string | null>(null);
  const [tipFormSuccess, setTipFormSuccess] = useState<string | null>(null);
  const [selectedGuideStopId, setSelectedGuideStopId] = useState<string>(
    REGIONAL_DESTINATIONS[0]?.id ?? 'al-dhafra-fort'
  );
  const [routeGuideText, setRouteGuideText] = useState('');
  const [routeGuideError, setRouteGuideError] = useState<string | null>(null);
  const [routeGuideSuccess, setRouteGuideSuccess] = useState<string | null>(null);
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

  // Coin redemption & certificate request states
  const [registeredAmbassadorsCount, setRegisteredAmbassadorsCount] = useState<number | null>(null);
  const [redemptions, setRedemptions] = useState<YouthRedemptionRecord[]>([]);
  const [redeemingOptionId, setRedeemingOptionId] = useState<string | null>(null);
  const [redemptionError, setRedemptionError] = useState<string | null>(null);
  const [redemptionSuccess, setRedemptionSuccess] = useState<string | null>(null);
  const [certificateRequests, setCertificateRequests] = useState<YouthCertificateRequestRecord[]>([]);
  const [certNameInput, setCertNameInput] = useState<string>('');
  const [localCertLock, setLocalCertLock] = useState<VolunteeringCertificateNameLock | null>(null);
  const [localIssuedCertTiers, setLocalIssuedCertTiers] = useState<IssuedVolunteeringCertTierMap>({});
  const certNameAmbIdRef = useRef<string | null>(null);
  const [requestingCertificate, setRequestingCertificate] = useState(false);
  const [certificateError, setCertificateError] = useState<string | null>(null);
  const [certificateSuccess, setCertificateSuccess] = useState<YouthCertificateRequestRecord | null>(null);
  const [activeIssuedCertificate, setActiveIssuedCertificate] = useState<YouthCertificateRequestRecord | null>(null);

  useEffect(() => {
    if (!activeIssuedCertificate) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setActiveIssuedCertificate(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [activeIssuedCertificate]);

  // Self-service account deletion modal states
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmIdentifier, setDeleteConfirmIdentifier] = useState('');
  const [deleteConfirmPin, setDeleteConfirmPin] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteAccountError, setDeleteAccountError] = useState<string | null>(null);
  const [deletedNotice, setDeletedNotice] = useState<string | null>(null);

  const [weekKey, setWeekKey] = useState<string>(() => getCurrentWeekKey());
  const [dayKey, setDayKey] = useState<string>(() => getCurrentDayKey());

  // Automatically refresh active calendar date (YYYY-MM-DD) and ISO week (YYYY-Www) on midnight/week rollover or tab focus
  useEffect(() => {
    const syncCycleKeys = () => {
      const nextDay = getCurrentDayKey();
      const nextWeek = getCurrentWeekKey();
      setDayKey((prev) => (prev === nextDay ? prev : nextDay));
      setWeekKey((prev) => (prev === nextWeek ? prev : nextWeek));
    };
    const intervalId = window.setInterval(syncCycleKeys, 30000);
    window.addEventListener('focus', syncCycleKeys);
    document.addEventListener('visibilitychange', syncCycleKeys);
    return () => {
      window.clearInterval(intervalId);
      window.removeEventListener('focus', syncCycleKeys);
      document.removeEventListener('visibilitychange', syncCycleKeys);
    };
  }, []);

  const epochDayIndex = useMemo(() => getEpochDayIndex(dayKey), [dayKey]);
  const isoWeekIndex = useMemo(() => getIsoWeekIndex(weekKey), [weekKey]);

  const discoveryCycleKey = `weekly_discovery_${weekKey}`;
  const verifyCycleKey = `weekly_verify_${weekKey}`;
  const dailyCheckInCycleKey = `daily_checkin_${dayKey}`;
  const factCheckCycleKey = `daily_factcheck_${dayKey}`;
  const tipCycleKey = `daily_tip_${dayKey}`;
  const routeGuideCycleKey = `route_guide_${dayKey}`;

  // Rotate featured Souq crafts each ISO week across the full 12-craft heritage bank
  const featuredDiscoveryCrafts = useMemo(() => {
    const total = CRAFT_LIST.length;
    if (total <= 6) return CRAFT_LIST;
    const offset = (((isoWeekIndex * 3) % total) + total) % total;
    return Array.from({ length: 6 }, (_, i) => CRAFT_LIST[(offset + i) % total]);
  }, [isoWeekIndex]);

  // Crafts automatically checked off only when actually opened/explored in Al Dhafra Souq
  const exploredDiscoveryCrafts = useMemo(
    () =>
      featuredDiscoveryCrafts
        .map((c) => c.id)
        .filter((id) => exploredCraftIds.includes(id)),
    [featuredDiscoveryCrafts, exploredCraftIds]
  );

  // Real-time leaderboard, registered counter, Souq help requests, and submissions listeners
  useEffect(() => {
    if (!isOnline || isNetworkOffline()) return;
    const unsubLeaderboard = subscribeToYouthLeaderboard((items) => {
      setLeaderboard(items);
      setLeaderboardLoaded(true);
    });
    const unsubCounters = subscribeToDashboardCounters((counters) => {
      if (typeof counters.registeredAmbassadors === 'number') {
        setRegisteredAmbassadorsCount(counters.registeredAmbassadors);
      }
    });
    const unsubRequests = subscribeToYouthHelpRequests((items) => {
      setYouthRequests(items);
    });
    const unsubSubmissions = subscribeToYouthSubmissions((items) => {
      setYouthSubmissions(items);
    });
    return () => {
      unsubLeaderboard();
      unsubCounters();
      unsubRequests();
      unsubSubmissions();
    };
  }, [isOnline]);

  // Auto-restore saved Ambassador session from localStorage
  useEffect(() => {
    let active = true;
    const saved = loadYouthAmbassadorSession();
    if (!saved) {
      setSessionRestoring(false);
      return;
    }
    if (!isOnline || isNetworkOffline()) {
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
  }, [isOnline]);

  // Keep signed-in ambassador synced with real-time leaderboard snapshot (by newest updatedAt)
  const liveSignedInAmbassador = useMemo(() => {
    if (!currentAmbassador) return null;
    const fromFeed = leaderboard.find(
      (item) => item.ambassadorId === currentAmbassador.ambassadorId
    );
    if (!fromFeed) return currentAmbassador;

    const feedUpdatedMs = Date.parse(fromFeed.updatedAt || '') || 0;
    const localUpdatedMs = Date.parse(currentAmbassador.updatedAt || '') || 0;
    const chosen = feedUpdatedMs >= localUpdatedMs ? fromFeed : currentAmbassador;
    const base: YouthAmbassador = {
      ...chosen,
      email: chosen.email || currentAmbassador.email,
      pin: chosen.pin || currentAmbassador.pin,
      ...(chosen.certificateDisplayName || currentAmbassador.certificateDisplayName
        ? {
            certificateDisplayName:
              chosen.certificateDisplayName || currentAmbassador.certificateDisplayName,
          }
        : {}),
      ...(chosen.certificateNameLocked || currentAmbassador.certificateNameLocked
        ? { certificateNameLocked: true }
        : {}),
      ...(chosen.certificateClaimedAt || currentAmbassador.certificateClaimedAt
        ? {
            certificateClaimedAt:
              chosen.certificateClaimedAt || currentAmbassador.certificateClaimedAt,
          }
        : {}),
    };

    const feedWeekly = fromFeed.weeklySubmissions?.[weekKey] ?? 0;
    const localWeekly = currentAmbassador.weeklySubmissions?.[weekKey] ?? 0;
    const maxWeekly = Math.max(feedWeekly, localWeekly);
    if ((base.weeklySubmissions?.[weekKey] ?? 0) === maxWeekly) return base;

    return {
      ...base,
      weeklySubmissions: {
        ...(base.weeklySubmissions || {}),
        [weekKey]: maxWeekly,
      },
    };
  }, [currentAmbassador, leaderboard, weekKey]);

  // Subscribe to signed-in ambassador's logged volunteering redemptions & certificate requests
  useEffect(() => {
    if (!liveSignedInAmbassador?.ambassadorId) {
      setRedemptions([]);
      setCertificateRequests([]);
      return;
    }
    if (!isOnline || isNetworkOffline()) {
      return;
    }
    const unsubRedemptions = subscribeToYouthRedemptions(
      liveSignedInAmbassador.ambassadorId,
      (items) => setRedemptions(items)
    );
    const unsubCertificates = subscribeToYouthCertificateRequests(
      liveSignedInAmbassador.ambassadorId,
      (items) => setCertificateRequests(items)
    );
    return () => {
      unsubRedemptions();
      unsubCertificates();
    };
  }, [liveSignedInAmbassador?.ambassadorId, isOnline]);

  // Earliest issued volunteering certificate request determines the permanent locked name
  const earliestIssuedCertRequest = useMemo(() => {
    if (certificateRequests.length === 0) return null;
    return [...certificateRequests].sort(
      (a, b) => (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0)
    )[0];
  }, [certificateRequests]);

  // Sync volunteering certificate name-lock state from local fallback & Firestore records
  useEffect(() => {
    const ambId = liveSignedInAmbassador?.ambassadorId || null;
    if (!ambId) {
      certNameAmbIdRef.current = null;
      setLocalCertLock(null);
      setLocalIssuedCertTiers({});
      setCertNameInput('');
      return;
    }

    setLocalIssuedCertTiers(loadIssuedVolunteeringCertTiers(ambId));
    const storedLock = loadVolunteeringCertificateNameLock(ambId);
    const firestoreLockedName =
      (liveSignedInAmbassador?.certificateDisplayName
        ? normalizeCertificateDisplayName(
            liveSignedInAmbassador.certificateDisplayName,
            liveSignedInAmbassador.displayName
          )
        : undefined) ||
      (earliestIssuedCertRequest?.displayName
        ? normalizeCertificateDisplayName(
            earliestIssuedCertRequest.displayName,
            liveSignedInAmbassador?.displayName || ''
          )
        : undefined);

    if (firestoreLockedName) {
      const persisted =
        saveVolunteeringCertificateNameLock(
          ambId,
          firestoreLockedName,
          liveSignedInAmbassador?.certificateClaimedAt ||
            earliestIssuedCertRequest?.lockedAt ||
            earliestIssuedCertRequest?.createdAt
        ) || storedLock;
      setLocalCertLock(persisted);
      setCertNameInput(persisted?.displayName || firestoreLockedName);
      certNameAmbIdRef.current = ambId;
      return;
    }

    setLocalCertLock(storedLock);
    if (storedLock?.isLocked && storedLock.displayName) {
      setCertNameInput(storedLock.displayName);
      certNameAmbIdRef.current = ambId;
      return;
    }

    if (certNameAmbIdRef.current !== ambId) {
      certNameAmbIdRef.current = ambId;
      setCertNameInput(liveSignedInAmbassador?.displayName || '');
    }
  }, [
    liveSignedInAmbassador?.ambassadorId,
    liveSignedInAmbassador?.displayName,
    liveSignedInAmbassador?.certificateDisplayName,
    liveSignedInAmbassador?.certificateClaimedAt,
    earliestIssuedCertRequest?.displayName,
    earliestIssuedCertRequest?.lockedAt,
    earliestIssuedCertRequest?.createdAt,
  ]);

  const isVolunteeringCertNameLocked = Boolean(
    liveSignedInAmbassador?.certificateNameLocked ||
      liveSignedInAmbassador?.certificateDisplayName ||
      earliestIssuedCertRequest?.displayName ||
      localCertLock?.isLocked
  );

  const lockedVolunteeringCertName =
    (liveSignedInAmbassador?.certificateDisplayName
      ? normalizeCertificateDisplayName(
          liveSignedInAmbassador.certificateDisplayName,
          liveSignedInAmbassador.displayName
        )
      : undefined) ||
    (earliestIssuedCertRequest?.displayName
      ? normalizeCertificateDisplayName(
          earliestIssuedCertRequest.displayName,
          liveSignedInAmbassador?.displayName || ''
        )
      : undefined) ||
    localCertLock?.displayName;

  const defaultVolunteeringCertName =
    liveSignedInAmbassador?.displayName ||
    (isAr ? 'سفير تراث الظفرة' : 'Al Dhafra Youth Ambassador');

  const resolvedVolunteeringCertName = resolveLockedCertificateName({
    isLocked: isVolunteeringCertNameLocked,
    lockedName: lockedVolunteeringCertName,
    candidateName: certNameInput,
    fallback: defaultVolunteeringCertName,
  });

  // Sync any Firestore-issued volunteering certificate tiers into local persistence
  useEffect(() => {
    const ambId = liveSignedInAmbassador?.ambassadorId;
    if (!ambId || certificateRequests.length === 0) return;
    let latestMap = loadIssuedVolunteeringCertTiers(ambId);
    for (const req of certificateRequests) {
      latestMap = markVolunteeringCertTierIssued(ambId, req.volunteeringHours, req.id);
    }
    setLocalIssuedCertTiers(latestMap);
  }, [liveSignedInAmbassador?.ambassadorId, certificateRequests]);

  const currentVolunteeringHoursTier = Math.floor(
    liveSignedInAmbassador?.volunteeringHours ?? 0
  );

  const existingIssuedForCurrentTier = useMemo(() => {
    if (!liveSignedInAmbassador || currentVolunteeringHoursTier < YOUTH_CERTIFICATE_MIN_HOURS) {
      return null;
    }
    return (
      certificateRequests.find(
        (req) => Math.floor(req.volunteeringHours) === currentVolunteeringHoursTier
      ) ??
      (certificateSuccess &&
      Math.floor(certificateSuccess.volunteeringHours) === currentVolunteeringHoursTier
        ? certificateSuccess
        : null)
    );
  }, [
    liveSignedInAmbassador,
    currentVolunteeringHoursTier,
    certificateRequests,
    certificateSuccess,
  ]);

  const isCurrentCertTierIssued = Boolean(
    liveSignedInAmbassador &&
      currentVolunteeringHoursTier >= YOUTH_CERTIFICATE_MIN_HOURS &&
      (existingIssuedForCurrentTier ||
        localIssuedCertTiers[String(currentVolunteeringHoursTier)])
  );

  // Restore single-attempt weekly verification quiz lock for the signed-in ambassador
  useEffect(() => {
    const savedAttempt = loadYouthQuizAttempt(liveSignedInAmbassador?.ambassadorId, weekKey);
    if (savedAttempt) {
      setSelectedVerifyAnswer(savedAttempt);
      setVerifyFeedback(savedAttempt === 'correct' ? 'correct' : 'wrong');
    } else {
      setSelectedVerifyAnswer(null);
      setVerifyFeedback(null);
    }
  }, [liveSignedInAmbassador?.ambassadorId, weekKey]);

  // Restore single-attempt daily Heritage Fact-Check lock for the signed-in ambassador
  useEffect(() => {
    const savedFactAttempt = loadYouthFactCheckAttempt(liveSignedInAmbassador?.ambassadorId, dayKey);
    if (savedFactAttempt) {
      setSelectedFactAnswer(savedFactAttempt);
      setFactFeedback(savedFactAttempt === 'correct' ? 'correct' : 'wrong');
    } else {
      setSelectedFactAnswer(null);
      setFactFeedback(null);
    }
  }, [liveSignedInAmbassador?.ambassadorId, dayKey]);

  // Lock background page scroll cleanly and handle Escape while the Account Deletion modal is open
  useEffect(() => {
    if (!deleteModalOpen || typeof document === 'undefined') return;
    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !deletingAccount) {
        e.preventDefault();
        setDeleteModalOpen(false);
      }
    };
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [deleteModalOpen, deletingAccount]);

  const rankedLeaderboard = useMemo(() => {
    const sorted = [...leaderboard].sort((a, b) => {
      if (b.coins !== a.coins) return b.coins - a.coins;
      if (b.tasksCompleted !== a.tasksCompleted) return b.tasksCompleted - a.tasksCompleted;
      return a.ambassadorId.localeCompare(b.ambassadorId);
    });
    let currentRankValue = 0;
    let prevCoins: number | null = null;
    return sorted.map((ambassador, index) => {
      if (prevCoins === null || ambassador.coins !== prevCoins) {
        currentRankValue = index + 1;
        prevCoins = ambassador.coins;
      }
      return { ambassador, rank: currentRankValue };
    });
  }, [leaderboard]);

  const rankCounts = useMemo(() => {
    const counts: Record<number, number> = {};
    for (const item of rankedLeaderboard) {
      counts[item.rank] = (counts[item.rank] ?? 0) + 1;
    }
    return counts;
  }, [rankedLeaderboard]);

  const podiumTiers = useMemo(() => {
    return [1, 2, 3]
      .map((rank) => ({
        rank,
        entries: rankedLeaderboard.filter((item) => item.rank === rank),
      }))
      .filter((tier) => tier.entries.length > 0);
  }, [rankedLeaderboard]);

  const currentRank = useMemo(() => {
    if (!liveSignedInAmbassador) return null;
    const match = rankedLeaderboard.find(
      (item) => item.ambassador.ambassadorId === liveSignedInAmbassador.ambassadorId
    );
    return match ? match.rank : null;
  }, [rankedLeaderboard, liveSignedInAmbassador]);

  const monthLabel = getCurrentMonthLabel(isAr);

  // Weekly guided verification prompt derived from CRAFT_STORIES (rotates cleanly through all 12 crafts by ISO week)
  const verificationPrompt = useMemo(() => {
    const bank = [
      {
        craft: CRAFT_STORIES['al-sadu'],
        questionEn: `According to Ramsa's Souq catalog, what natural materials and dyes do Al-Sadu ground-loom weavers use in ${CRAFT_STORIES['al-sadu'].oasisOrigin}?`,
        questionAr: `وفقًا لدليل سوق رمسة في ${CRAFT_STORIES['al-sadu'].oasisOriginAr}، ما هي المواد الطبيعية الأساسية في نسيج السدو؟`,
        options: [
          {
            id: 'correct',
            en: 'Hand-spun desert sheep wool, camel hair, pomegranate rind & henna dyes',
            ar: 'صوف الغنم المغزول يدويًا، وبر الإبل، وأصباغ الرمان والحناء الطبيعية',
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
      {
        craft: CRAFT_STORIES['liwa-dates'],
        questionEn:
          'Which celebrated Liwa Oasis date varieties are cured naturally under the desert sun on woven palm mats in Al Dhafra?',
        questionAr:
          'ما أبرز أصناف تمور واحة ليوا التي تُجفف طبيعيًا تحت الشمس على الحصر المنسوجة في الظفرة؟',
        options: [
          {
            id: 'correct',
            en: 'Sun-ripened Khalas, Dabbas & Shishi dates watered by sweet oasis wells',
            ar: 'تمور الخلاص والدباس والشيشي المروية من عيون الواحة العذبة',
          },
          {
            id: 'opt-b',
            en: 'Wild alpine berries dried inside cedar storage chests',
            ar: 'ثمار جبلية مجففة داخل صناديق خشب الأرز',
          },
          {
            id: 'opt-c',
            en: 'Saltwater mangrove pods roasted over iron griddles',
            ar: 'قرون القرم البحرية المحمصة على الصاج الحديدي',
          },
        ],
      },
      {
        craft: CRAFT_STORIES.kharas,
        questionEn:
          'How did Al Dhafra families traditionally keep Liwa dates cool and collect pure amber date syrup (dibs) before modern refrigeration?',
        questionAr:
          'كيف كان أهالي الظفرة يحفظون تمور ليوا باردة ويستخلصون الدبس الصافي قبل الثلاجات الحديثة؟',
        options: [
          {
            id: 'correct',
            en: 'By sealing harvests in breathable fired clay Kharas jars and stone madbasa presses',
            ar: 'بحفظ التمور في جرار الخرس الفخارية المسامية والمدبسة الحجرية',
          },
          {
            id: 'opt-b',
            en: 'By storing dates in airtight tin barrels buried beneath coastal salt flats',
            ar: 'بتخزين التمور في براميل معدنية مدفونة في السبخات الساحلية',
          },
          {
            id: 'opt-c',
            en: 'By boiling fresh dates with rosewater inside glass tolah flasks',
            ar: 'بغلي الرطب مع ماء الورد داخل قوارير التولة الزجاجية',
          },
        ],
      },
      {
        craft: CRAFT_STORIES.dallah,
        questionEn:
          'What natural filter is tucked inside the curved spout of an Emirati brass Dallah to strain cardamom and lightly roasted coffee beans?',
        questionAr:
          'ما المادة الطبيعية التي تُوضع داخل مصب الدلة الإماراتية لتصفية القهوة والهيل؟',
        options: [
          {
            id: 'correct',
            en: 'Natural palm-fiber lifah tucked neatly into the curved crescent spout',
            ar: 'ليف النخل الطبيعي الموضوع داخل المصب الهلالي للدلة',
          },
          {
            id: 'opt-b',
            en: 'Double-layered indigo al-sheel cotton stiffened with beeswax',
            ar: 'قماش الشيل المصبوغ بالنيلة والمثبت بشمع النحل',
          },
          {
            id: 'opt-c',
            en: 'Fine desert quartz gravel rinsed in falaj water',
            ar: 'حصى الصحراء الناعم المغسول بماء الفلج',
          },
        ],
      },
      {
        craft: CRAFT_STORIES.tallie,
        questionEn:
          'Which traditional cushioned dome and bobbin technique produces the shimmering Tallie braid stitched onto Emirati dresses?',
        questionAr:
          'ما الأداة التراثية المستخدمة لضفر خيوط التلي الفضية والحريرية لتزيين الأزياء الإماراتية؟',
        options: [
          {
            id: 'correct',
            en: 'The cushioned kajoohah pillow with 6 to 12 wooden bobbins crossed in rhythm',
            ar: 'وسادة الكاجوجة التي تُدار عليها بكرات الخوصة الفضية والحرير بانتظام',
          },
          {
            id: 'opt-b',
            en: 'A wooden drop spindle (maghzal) staked directly into desert dunes',
            ar: 'المغزل الخشبي المثبت مباشرة بأوتاد في الرمال',
          },
          {
            id: 'opt-c',
            en: 'Carved brass hammer studs driven onto cedar chest edges',
            ar: 'مسامير النحاس المطروقة على أطراف خشب الأرز',
          },
        ],
      },
      {
        craft: CRAFT_STORIES.bukhoor,
        questionEn:
          'What vessel and aromatic ingredients create the welcoming fragrance of traditional Al Dhafra Majlis Bukhoor?',
        questionAr:
          'ما المكونات والأداة التقليدية لإعداد وتبخير المجالس بالبخور الإماراتي في الظفرة؟',
        options: [
          {
            id: 'correct',
            en: 'Aged oud shavings, Taif rosewater, frankincense & musk warmed in a clay Mabkhara',
            ar: 'دقة العود المعتق وماء الورد واللبان والمسك على جمر المبخرة الفخارية',
          },
          {
            id: 'opt-b',
            en: 'Crushed pomegranate rind and acacia bark boiled in leather waterskins',
            ar: 'قشر الرمان المطحون ولحاء القرظ المغلي في القرب الجلدية',
          },
          {
            id: 'opt-c',
            en: 'Unbleached desert sheep fleece dyed with green cardamom pods',
            ar: 'صوف الغنم غير المبيض المصبوغ بحبوب الهيل الأخضر',
          },
        ],
      },
      {
        craft: CRAFT_STORIES['al-burqa'],
        questionEn:
          'How do Emirati artisans give the indigo-dyed cotton cloth (al-sheel) of Al-Burqa its signature metallic bronze-indigo sheen?',
        questionAr:
          'كيف تصقل الحرفيات قماش الشيل المصبوغ بالنيلة في البرقع الإماراتي ليمنح لمعانه البرونزي الأصيل؟',
        options: [
          {
            id: 'correct',
            en: 'By hand-burnishing the stiffened cloth with a smooth cowrie shell around the al-saif bridge',
            ar: 'بصقله يدويًا بصدفة المحار الملساء بعد تثبيت عود السيف الخشبي',
          },
          {
            id: 'opt-b',
            en: 'By soaking the cotton in date dibs syrup inside clay Kharas jars',
            ar: 'بنقع القماش في دبس التمر داخل جرار الخرس الفخارية',
          },
          {
            id: 'opt-c',
            en: 'By braiding palm heart fronds into circular safeefah strips',
            ar: 'بضفر خوص النخيل على شكل سفيفة دائرية',
          },
        ],
      },
      {
        craft: CRAFT_STORIES['al-qirba'],
        questionEn:
          'Which botanical ingredients were used in Al Dhafra to tan and cure the desert leather waterskin (Al-Qirba)?',
        questionAr:
          'ما المواد النباتية التي استُخدمت في دباغة القربة الجلدية لتحفظ الماء باردًا في الظفرة؟',
        options: [
          {
            id: 'correct',
            en: 'Crushed pomegranate rinds (rumman), acacia pods (qarat) & waxed linen seams',
            ar: 'قشر الرمان وعيدان القرظ الطبيعية مع خياطة الدروز بخيط الكتان المشمع',
          },
          {
            id: 'opt-b',
            en: 'Saffron oil, ambergris, and silver metallic khousah thread',
            ar: 'منقوع الزعفران والعنبر وخيوط الخوصة الفضية',
          },
          {
            id: 'opt-c',
            en: 'Unglazed terracotta clay fired over palm-frond embers',
            ar: 'الطين الفخاري غير المزجج المشوي على جمر سعف النخيل',
          },
        ],
      },
      {
        craft: CRAFT_STORIES.falconry,
        questionEn:
          'What two classic hand-crafted pieces protect and support the falcon in Al Dhafra’s Bedouin falconry heritage?',
        questionAr:
          'ما القطعتان التراثيتان اللتان تحفظان هدوء الصقر وتريحانه على يد الصقار في الظفرة؟',
        options: [
          {
            id: 'correct',
            en: 'The molded leather hood (Al-Burqu’) and thick woven wool arm cuff (Al-Menqala)',
            ar: 'البرقع الجلدي المرن والمنقلة المنسوجة والمبطنة بصوف السدو',
          },
          {
            id: 'opt-b',
            en: 'The circular sarood mat and conical mejabah food cover',
            ar: 'السرود الدائري والمجبة المخروطية لحفظ الطعام',
          },
          {
            id: 'opt-c',
            en: 'The cedar Al-Mandoos clasp and copper rosewater distiller',
            ar: 'قفل المندوس النحاسي ومقطّر ماء الورد النحاسي',
          },
        ],
      },
      {
        craft: CRAFT_STORIES.mukhallat,
        questionEn:
          'What distinguishes authentic Emirati Mukhallat sold in Souq Al Attareen from modern alcohol-based sprays?',
        questionAr:
          'ما الذي يميز المخلطات الإماراتية الأصيلة في سوق العطارين عن العطور الكحولية الحديثة؟',
        options: [
          {
            id: 'correct',
            en: 'Pure oil-based blending of aged oud, Taif rose, saffron & ambergris in crystal tolahs',
            ar: 'مزيج زيتي نقي من دهن العود المعتق وورد الطائف والزعفران والعنبر في التولة',
          },
          {
            id: 'opt-b',
            en: 'Sun-cured Khalas date juice bottled inside porous clay vessels',
            ar: 'عصير تمر الخلاص المعتق في الأواني الفخارية المسامية',
          },
          {
            id: 'opt-c',
            en: 'Lightly roasted green coffee beans steeped with palm lifah',
            ar: 'حبوب القهوة الخضراء المحمصة والمنقوعة مع ليف النخيل',
          },
        ],
      },
      {
        craft: CRAFT_STORIES['al-mandoos'],
        questionEn:
          'Why were traditional Al-Mandoos heirloom chests built from seasoned teak and cedar and clad with hammered brass studs?',
        questionAr:
          'لماذا يُصنع المندوس الإماراتي من خشب الساج والأرز المعتق ويزين بشرائط النحاس والمسامير القبابية؟',
        options: [
          {
            id: 'correct',
            en: 'Aromatic cedar protects textiles and keepsakes safely while brass studs reinforce every joint',
            ar: 'لأن خشب الأرز يحفظ المنسوجات والمقتنيات بأمان وتقوي مسامير النحاس جميع الزوايا',
          },
          {
            id: 'opt-b',
            en: 'To allow well water to seep slowly through the wood and cool summer tents',
            ar: 'ليتسرب ماء البئر ببطء عبر الخشب ويبرد الخيام الصيفية',
          },
          {
            id: 'opt-c',
            en: 'To press sun-ripened dates into clear amber syrup',
            ar: 'لكبس التمور الناضجة واستخلاص الدبس الصافي',
          },
        ],
      },
    ];

    const idx = ((isoWeekIndex % bank.length) + bank.length) % bank.length;
    const chosen = bank[idx];
    return {
      ...chosen,
      options: rotateArrayByOffset(chosen.options, isoWeekIndex),
    };
  }, [isoWeekIndex]);

  // Daily Heritage Reflection & Craft Fact-Check prompt derived from PALM_LORE, CRAFT_STORIES & REGIONAL_DESTINATIONS (rotates cleanly every calendar day)
  const factCheckPrompt = useMemo(() => {
    const bank = [
      {
        badgeEn: 'Oasis Architecture Fact-Check',
        badgeAr: 'تحقق من عمارة الواحة',
        statementEn:
          'Heritage Fact-Check: "In Liwa Oasis, traditional Arish courtyard structures use bound date-palm fronds (jireed) to circulate desert breezes while shading family looms and clay Kharas jars."',
        statementAr:
          'مراجعة حقيقة تراثية: «في واحة ليوا، يُبنى العريش التقليدي من جريد النخل ليمرّر النسيم العليل ويظلّل أنوال السدو وجرار الخرس الفخارية.»',
        options: [
          {
            id: 'correct',
            en: 'Verified True — Arish courtyards cool looms & preserve Liwa dates cleanly',
            ar: 'صحيح وموثق — العريش يلطّف حرارة النهار ويحفظ أنوال السدو والتمور',
          },
          {
            id: 'false-opt',
            en: 'Inaccurate — Arish walls were built from coral rock quarried in desert dunes',
            ar: 'غير دقيق — العريش بُني من صخور المرجان المستخرجة من الكثبان الرملية',
          },
        ],
      },
      {
        badgeEn: 'Liwa Harvest Reflection',
        badgeAr: 'تأمل موسم ليوا',
        statementEn:
          'Heritage Fact-Check: "During spring Tadbeer in Al Dhafra, Liwa palm farmers hand-pollinate female blossoms so summer Khalas and Dabbas clusters ripen evenly."',
        statementAr:
          'مراجعة حقيقة تراثية: «خلال موسم التدبير في الظفرة، يلقّح مزارعو ليوا النخيل يدويًا في الربيع لتنضج عذوق الخلاص والدباس بالتساوي.»',
        options: [
          {
            id: 'correct',
            en: 'Verified True — Hand-pollination (Tadbeer) sustains Liwa’s renowned date varieties',
            ar: 'صحيح وموثق — التلقيح اليدوي (التدبير) أساس جودة تمور ليوا',
          },
          {
            id: 'false-opt',
            en: 'Inaccurate — Date clusters in Liwa grow wild without seasonal farmer care',
            ar: 'غير دقيق — عذوق التمر تنمو دون رعاية أو تلقيح موسمي',
          },
        ],
      },
      {
        badgeEn: 'Dallah & Hospitality Etiquette',
        badgeAr: 'أدب الدلة والضيافة',
        statementEn:
          'Heritage Fact-Check: "Traditional Emirati Gahwa is brewed fresh with lightly roasted Arabic beans and green cardamom pods in a brass Dallah—serving visitors in the finjaan."',
        statementAr:
          'مراجعة حقيقة تراثية: «تُحضّر القهوة الإماراتية في الدلة النحاسية من البن المحمّص والهيل الأخضر وتُقدّم للضيوف في الفنجان.»',
        options: [
          {
            id: 'correct',
            en: 'Verified True — Cardamom-infused Dallah coffee anchors Al Dhafra Majlis hospitality',
            ar: 'صحيح وموثق — قهوة الدلة بالهيل ركن أصيل في ضيافة مجالس الظفرة',
          },
          {
            id: 'false-opt',
            en: 'Inaccurate — Brass Dallah pots are reserved strictly for boiling date dibs syrup',
            ar: 'غير دقيق — الدلة النحاسية تُستخدم حصرًا لغلي دبس التمر فقط',
          },
        ],
      },
      {
        badgeEn: 'Al-Sadu Loom Patterns',
        badgeAr: 'نقوش نول السدو',
        statementEn:
          'Heritage Fact-Check: "In Mezaira’a, Al-Sadu geometric diamonds (shajarah) and serrated ridges (durs) reflect the silhouettes of Liwa’s dunes and oasis palms."',
        statementAr:
          'مراجعة حقيقة تراثية: «في مزيرعة بليوا، تعكس نقوش السدو كالشجرة والضرس خطوط الكثبان الرملية وعروق النخيل.»',
        options: [
          {
            id: 'correct',
            en: 'Verified True — Every woven motif records Al Dhafra’s landscape and family memory',
            ar: 'صحيح وموثق — كل نقشة في السدو تحفظ ملامح بيئة الظفرة وذاكرة أهلها',
          },
          {
            id: 'false-opt',
            en: 'Inaccurate — Al-Sadu textiles were woven strictly in plain monochrome without patterns',
            ar: 'غير دقيق — منسوجات السدو كانت تُحاك بلون واحد دون أي نقوش هندسية',
          },
        ],
      },
      {
        badgeEn: 'Khoos Basketry Craft',
        badgeAr: 'حرفة سف الخوص',
        statementEn:
          'Heritage Fact-Check: "Braided safeefah strips from soaked Liwa date-palm fronds are stitched into circular sarood dining mats, makhrafah harvest baskets, and conical mejabah food covers."',
        statementAr:
          'مراجعة حقيقة تراثية: «تُخاط ضفائر السفيفة المصنوعة من خوص النخيل لصناعة السرود الدائري والمخرفة والمجبة التي تحفظ الطعام.»',
        options: [
          {
            id: 'correct',
            en: 'Verified True — Nothing from the Liwa palm goes to waste in Khoos household crafts',
            ar: 'صحيح وموثق — كل جزء من نخلة ليوا يُستثمر بإتقان في حرفة الخوص',
          },
          {
            id: 'false-opt',
            en: 'Inaccurate — Safeefah strips were hammered from copper wire rather than palm fronds',
            ar: 'غير دقيق — السفيفة كانت تُصنع من أسلاك النحاس وليس من سعف النخيل',
          },
        ],
      },
      {
        badgeEn: 'Madbasa & Clay Kharas',
        badgeAr: 'المدبسة وجرار الخرس',
        statementEn:
          'Heritage Fact-Check: "Unglazed porous clay Kharas jars kept pressed Liwa dates cool in winter while stone madbasa presses yielded clear amber date dibs."',
        statementAr:
          'مراجعة حقيقة تراثية: «تحفظ جرار الخرس الفخارية المسامية تمور ليوا باردة، بينما تستخلص المدبسة الحجرية دبس التمر الصافي.»',
        options: [
          {
            id: 'correct',
            en: 'Verified True — Breathable earthenware and gravity pressing cured harvests naturally',
            ar: 'صحيح وموثق — الفخار المسامي والمدبسة الحجرية يحفظان التمر ويستخلصان الدبس طبيعيًا',
          },
          {
            id: 'false-opt',
            en: 'Inaccurate — Kharas jars were glazed in neon enamel and used strictly for perfume oils',
            ar: 'غير دقيق — جرار الخرس كانت مزججة وتُستخدم حصرًا لحفظ العطور',
          },
        ],
      },
      {
        badgeEn: 'Desert Qirba Cooling',
        badgeAr: 'تبريد القربة الصحراوية',
        statementEn:
          'Heritage Fact-Check: "Botanical-tanned Al-Qirba waterskins cured with pomegranate rind and acacia bark allowed tiny droplets to evaporate in the breeze, keeping well water cool across Liwa trails."',
        statementAr:
          'مراجعة حقيقة تراثية: «تساعد مسام القربة الجلدية المدبوغة بالرمان والقرظ على تبخر قطرات خفيفة في الهواء لتبقي الماء باردًا في الصحراء.»',
        options: [
          {
            id: 'correct',
            en: 'Verified True — Natural evaporative cooling turned desert winds into cool oasis hydration',
            ar: 'صحيح وموثق — التبخر الطبيعي عبر الجلد يحفظ الماء باردًا في رحلات الظفرة',
          },
          {
            id: 'false-opt',
            en: 'Inaccurate — Al-Qirba waterskins were cast from heavy lead and sealed airtight with tar',
            ar: 'غير دقيق — القربة كانت تُصب من الرصاص الثقيل وتُغلق بالقطران',
          },
        ],
      },
      {
        badgeEn: 'Tallie Kajoohah Loom',
        badgeAr: 'تلي الكاجوجة',
        statementEn:
          'Heritage Fact-Check: "Tallie embroidery is hand-braided over a cushioned kajoohah dome using rhythmic pairs of metallic silver khousah and silk bobbins before being stitched onto kandoora cuffs."',
        statementAr:
          'مراجعة حقيقة تراثية: «يُضفر التلي الإماراتي على وسادة الكاجوجة بتحريك بكرات الخوصة الفضية والحرير لتزيين أكمام الكنادير وأطواقها.»',
        options: [
          {
            id: 'correct',
            en: 'Verified True — Four generations of mothers and daughters have passed down kajoohah braiding',
            ar: 'صحيح وموثق — توارثت الأمهات والبنات ضفر التلي على الكاجوجة عبر أربعة أجيال',
          },
          {
            id: 'false-opt',
            en: 'Inaccurate — Tallie trim was stamped onto wool blankets with carved wooden blocks',
            ar: 'غير دقيق — التلي كان يُطبع على البطانيات الصوفية بقوالب خشبية',
          },
        ],
      },
      {
        badgeEn: 'Al-Burqa Indigo Sheen',
        badgeAr: 'صقل البرقع الإماراتي',
        statementEn:
          'Heritage Fact-Check: "Artisans craft Al-Burqa from indigo-dyed al-sheel cotton, insert a carved wooden al-saif bridge, and burnish the surface with a smooth cowrie shell."',
        statementAr:
          'مراجعة حقيقة تراثية: «يُفصّل البرقع الإماراتي من قماش الشيل المصبوغ بالنيلة مع عود السيف الخشبي ويُصقل بصدفة المحار الملساء.»',
        options: [
          {
            id: 'correct',
            en: 'Verified True — Cowrie-shell burnishing creates Al-Burqa’s signature bronze-indigo sheen',
            ar: 'صحيح وموثق — الصقل بصدفة المحار يمنح البرقع لمعانه البرونزي المميز',
          },
          {
            id: 'false-opt',
            en: 'Inaccurate — Al-Burqa was woven exclusively from stiffened date-palm trunk fibers',
            ar: 'غير دقيق — البرقع كان يُنسج حصرًا من ألياف جذوع النخيل',
          },
        ],
      },
      {
        badgeEn: 'Al-Mandoos Heirloom Chest',
        badgeAr: 'صناعة المندوس التراثي',
        statementEn:
          'Heritage Fact-Check: "Seasoned teak and cedar panels in an Al-Mandoos chest protect woven garments and keepsakes while hammered brass strips and domed studs reinforce every corner."',
        statementAr:
          'مراجعة حقيقة تراثية: «تحمي ألواح خشب الساج والأرز المعتق في المندوس المنسوجات والمقتنيات، بينما تقوّي شرائط النحاس والمسامير القبابية زواياه.»',
        options: [
          {
            id: 'correct',
            en: 'Verified True — Cedar joinery and brass hardware preserved family heirlooms across generations',
            ar: 'صحيح وموثق — نجارة الأرز وتطريق النحاس حفظت أمانات الأسر عبر الأجيال',
          },
          {
            id: 'false-opt',
            en: 'Inaccurate — Al-Mandoos chests were molded from sun-dried desert clay without wood',
            ar: 'غير دقيق — المندوس كان يُشكّل من طين الصحراء المجفف بالشمس دون خشب',
          },
        ],
      },
    ];
    const idx = ((epochDayIndex % bank.length) + bank.length) % bank.length;
    const chosen = bank[idx];
    return {
      ...chosen,
      options: rotateArrayByOffset(chosen.options, epochDayIndex),
    };
  }, [epochDayIndex]);

  const curatedShareTips = useMemo(() => {
    const bank = [
      ...PALM_LORE.map((palm, idx) => ({
        id: `tip-palm-${idx}`,
        titleEn: palm.titleEn,
        titleAr: palm.titleAr,
        textEn: `${palm.titleEn}: ${palm.bodyEn} — Shared via Ramsa Youth (Al Dhafra)`,
        textAr: `${palm.titleAr}: ${palm.bodyAr} — عبر سفراء الظفرة`,
      })),
      ...REGIONAL_DESTINATIONS.map((dest) => ({
        id: `tip-dest-${dest.id}`,
        titleEn: dest.title,
        titleAr: dest.arabicTitle,
        textEn: `Route Tip — ${dest.title} (${dest.driveDuration}): ${dest.familyHighlight}. Explore Al Dhafra with Ramsa!`,
        textAr: `نصيحة مسار — ${dest.arabicTitle} (${dest.driveDurationAr}): ${dest.familyHighlightAr}. اكتشف الظفرة مع رمسة!`,
      })),
      ...CRAFT_LIST.slice(0, 4).map((craft) => ({
        id: `tip-craft-${craft.id}`,
        titleEn: craft.shortLabel,
        titleAr: craft.shortLabelAr,
        textEn: `Craft Spotlight — ${craft.title} (${craft.oasisOrigin}): ${craft.materials}. Discover at Al Dhafra Souq!`,
        textAr: `إضاءة تراثية — ${craft.arabicTitle} (${craft.oasisOriginAr}): ${craft.materialsAr}. اكتشفها في سوق الظفرة!`,
      })),
    ];

    const total = bank.length;
    const offset = (((epochDayIndex * 2) % total) + total) % total;
    return Array.from({ length: 4 }, (_, i) => bank[(offset + i) % total]);
  }, [epochDayIndex]);

  // Gently sync default featured destination & starter index when the calendar day rolls over
  useEffect(() => {
    setSelectedTipIndex(0);
    if (!routeGuideText.trim() && REGIONAL_DESTINATIONS.length > 0) {
      const dailyStop =
        REGIONAL_DESTINATIONS[
          ((epochDayIndex % REGIONAL_DESTINATIONS.length) + REGIONAL_DESTINATIONS.length) %
            REGIONAL_DESTINATIONS.length
        ];
      if (dailyStop) {
        setSelectedGuideStopId(dailyStop.id);
      }
    }
  }, [dayKey, epochDayIndex]);

  const tipStarterPrefixes = useMemo(
    () =>
      curatedShareTips.flatMap((tip) => [
        `${tip.titleEn}: `,
        `${tip.titleAr}: `,
      ]),
    [curatedShareTips]
  );

  const handleSelectTipTopicChip = (idx: number) => {
    onPlayClick();
    setSelectedTipIndex(idx);
    setTipFormError(null);
    const chosen = curatedShareTips[idx];
    if (!chosen) return;
    const starter = isAr ? `${chosen.titleAr}: ` : `${chosen.titleEn}: `;
    const trimmed = verifiedTipText.trim();
    if (
      !trimmed ||
      tipStarterPrefixes.some((prefix) => prefix.trim() === trimmed)
    ) {
      setVerifiedTipText(starter);
    }
  };

  const handleCreateProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    onPlayClick();
    setAuthError(null);
    setGuardianError(null);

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
          ? 'يرجى إدخال بريد إلكتروني صحيح (يبقى خاصًا ولا يُنشر).'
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
    if (!guardianConfirmed) {
      const msg = isAr
        ? 'يجب الحصول على موافقة ولي الأمر أو الوصي القانوني وتحديد خانة الموافقة قبل إنشاء حساب سفير الشباب.'
        : 'Legal guardian or parental approval is required. Please check the consent box to create a Youth Ambassador profile.';
      setGuardianError(msg);
      setAuthError(msg);
      return;
    }

    if (isNetworkOffline() || !isOnline) {
      setAuthError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال بالإنترنت لإنشاء ملف سفير شباب رمسة.'
          : 'You are currently offline. Please reconnect to create your Youth Ambassador profile.'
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
              ? 'تعذر إنشاء الملف حاليًا. تأكد من الاتصال بالإنترنت وحاول مجددًا.'
              : 'Unable to create your Ambassador profile right now. Please check your connection and try again.'
        );
        return;
      }

      saveYouthAmbassadorSession({
        ambassadorId: result.ambassador.ambassadorId,
        pin: cleanedPin,
      });
      setCurrentAmbassador(result.ambassador);
      setDeletedNotice(null);
      setDisplayName('');
      setEmailInput('');
      setPinInput('');
      setGuardianConfirmed(false);
      setGuardianError(null);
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

    if (isNetworkOffline() || !isOnline) {
      setAuthError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال بالإنترنت لتسجيل الدخول كسفير شباب رمسة.'
          : 'You are currently offline. Please reconnect to sign in to your Youth Ambassador account.'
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
              ? 'تعذر تسجيل الدخول حاليًا. حاول مجددًا.'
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
      setDeletedNotice(null);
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
    setVerifiedTipText('');
    setTipFormError(null);
    setTipFormSuccess(null);
    setRouteGuideText('');
    setRouteGuideError(null);
    setRouteGuideSuccess(null);
    setRedemptionError(null);
    setRedemptionSuccess(null);
    setCertificateError(null);
    setCertificateSuccess(null);
    setActiveIssuedCertificate(null);
    setCertNameInput('');
    setLocalCertLock(null);
    setLocalIssuedCertTiers({});
    certNameAmbIdRef.current = null;
    setDeleteModalOpen(false);
    setDeleteConfirmIdentifier('');
    setDeleteConfirmPin('');
    setDeleteAccountError(null);
  };

  const handleOpenDeleteModal = () => {
    onPlayClick();
    setDeleteConfirmIdentifier('');
    setDeleteConfirmPin('');
    setDeleteAccountError(null);
    setDeleteModalOpen(true);
  };

  const handleConfirmDeleteAccount = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveSignedInAmbassador || deletingAccount) return;
    onPlayClick();
    setDeleteAccountError(null);

    const cleanedIdentifier = deleteConfirmIdentifier.trim();
    const cleanedPin = normalizeNumericPin(deleteConfirmPin);
    if (!cleanedIdentifier || !/^\d{4}$/.test(cleanedPin)) {
      setDeleteAccountError(
        isAr
          ? 'يرجى إدخال معرف السفير (أو اسم العرض) والرمز السري المكوّن من ٤ أرقام.'
          : 'Please enter your Ambassador ID (or Display Name) and your 4-digit PIN.'
      );
      return;
    }

    if (isNetworkOffline() || !isOnline) {
      setDeleteAccountError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يلزم الاتصال بالإنترنت لحذف حساب السفير.'
          : 'You are currently offline. Please reconnect to delete your Youth Ambassador account.'
      );
      return;
    }

    setDeletingAccount(true);
    try {
      const targetId = liveSignedInAmbassador.ambassadorId;
      const savedSession = loadYouthAmbassadorSession();
      const res = await deleteYouthAmbassadorInFirestore({
        docId: liveSignedInAmbassador.docId,
        ambassadorId: targetId,
        displayName: liveSignedInAmbassador.displayName,
        sessionPin: liveSignedInAmbassador.pin || savedSession?.pin || '',
        confirmIdentifier: cleanedIdentifier,
        confirmPin: cleanedPin,
      });

      if (!res.ok) {
        if (res.reason !== 'invalid-credentials') {
          console.error('Account deletion failed:', res.reason, res.errorMessage ?? '');
        }
        setDeleteAccountError(
          res.reason === 'invalid-credentials'
            ? isAr
              ? 'معرف السفير / الاسم أو الرمز السري غير مطابق. لم يتم حذف الحساب.'
              : 'Ambassador ID / Display Name or 4-digit PIN did not match. Account was not deleted.'
            : isAr
              ? 'تعذر حذف الحساب الآن. حاول مجددًا.'
              : 'Unable to delete your account right now. Please try again.'
        );
        return;
      }

      clearYouthAmbassadorSession();
      setLeaderboard((prev) => prev.filter((item) => item.ambassadorId !== targetId));
      if (typeof res.registeredAmbassadors === 'number') {
        setRegisteredAmbassadorsCount(res.registeredAmbassadors);
      } else {
        setRegisteredAmbassadorsCount((prev) =>
          typeof prev === 'number' ? Math.max(0, prev - 1) : prev
        );
      }
      setCurrentAmbassador(null);
      setDeleteModalOpen(false);
      setDeleteConfirmIdentifier('');
      setDeleteConfirmPin('');
      setRedemptions([]);
      setCertificateRequests([]);
      setCertNameInput('');
      setLocalCertLock(null);
      setLocalIssuedCertTiers({});
      certNameAmbIdRef.current = null;
      setRedemptionError(null);
      setRedemptionSuccess(null);
      setCertificateError(null);
      setCertificateSuccess(null);
      setActiveIssuedCertificate(null);
      setTaskBannerMessage(null);
      setVerifiedTipText('');
      setTipFormError(null);
      setTipFormSuccess(null);
      setRouteGuideText('');
      setRouteGuideError(null);
      setRouteGuideSuccess(null);
      setDeletedNotice(
        isAr
          ? 'تم حذف حساب السفير نهائيًا وإزالته من لوحة الشرف وتسجيل الخروج بنجاح.'
          : 'Your Youth Ambassador account, coin balance, and unredeemed progress have been permanently deleted and signed out.'
      );
      onPlayConfirm();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      console.error('Unexpected error during Youth Ambassador account deletion:', msg, err);
      setDeleteAccountError(
        isAr
          ? 'تعذر حذف الحساب الآن. حاول مجددًا.'
          : 'Unable to delete your account right now. Please try again.'
      );
    } finally {
      setDeletingAccount(false);
    }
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

  const handleSelectVerifyOption = (optionId: string) => {
    if (!liveSignedInAmbassador || isVerifyClaimed || selectedVerifyAnswer !== null) return;
    onPlayClick();
    saveYouthQuizAttempt(liveSignedInAmbassador.ambassadorId, weekKey, optionId);
    setSelectedVerifyAnswer(optionId);
    if (optionId === 'correct') {
      setVerifyFeedback('correct');
      onPlayConfirm();
    } else {
      setVerifyFeedback('wrong');
    }
  };

  const handleClaimTask = async (cycleKey: string, coinReward: number, label: string) => {
    if (!liveSignedInAmbassador || claimingCycleKey) return;
    onPlayClick();
    setTaskBannerMessage(null);
    if (isNetworkOffline() || !isOnline) {
      setTaskBannerMessage(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال لحفظ عملات رمسة في حسابك.'
          : 'You are currently offline. Please reconnect to claim Ramsa Coins.'
      );
      return;
    }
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
              ? 'تعذر حفظ النقاط في قاعدة البيانات الآن. حاول مجددًا.'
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

  const handleSelectFactOption = (optionId: string) => {
    if (!liveSignedInAmbassador || isFactCheckClaimed || selectedFactAnswer !== null) return;
    onPlayClick();
    saveYouthFactCheckAttempt(liveSignedInAmbassador.ambassadorId, dayKey, optionId);
    setSelectedFactAnswer(optionId);
    if (optionId === 'correct') {
      setFactFeedback('correct');
      onPlayConfirm();
    } else {
      setFactFeedback('wrong');
    }
  };

  const claimedCycles = liveSignedInAmbassador?.claimedTaskCycles ?? {};
  const isDiscoveryClaimed = Boolean(claimedCycles[discoveryCycleKey]);
  const isVerifyClaimed = Boolean(claimedCycles[verifyCycleKey]);
  const isDailyCheckInClaimed = Boolean(claimedCycles[dailyCheckInCycleKey]);
  const isFactCheckClaimed = Boolean(claimedCycles[factCheckCycleKey]);

  const weeklyTipCount =
    liveSignedInAmbassador?.weeklySubmissions?.[weekKey] ?? 0;
  const remainingWeeklyTips = Math.max(
    0,
    MAX_WEEKLY_YOUTH_SUBMISSIONS - weeklyTipCount
  );
  const weeklyTipLimitReached = weeklyTipCount >= MAX_WEEKLY_YOUTH_SUBMISSIONS;

  const pendingTipCountThisWeek = useMemo(() => {
    if (!liveSignedInAmbassador) return 0;
    return youthSubmissions.filter(
      (s) =>
        s.ambassadorId === liveSignedInAmbassador.ambassadorId &&
        s.submissionType === 'verified-tip' &&
        s.weekKey === weekKey &&
        (s.status === 'pending_review' || s.status === 'pending' || s.status === 'flagged')
    ).length;
  }, [liveSignedInAmbassador, youthSubmissions, weekKey]);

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

  const handleFlagVisitorRequest = async (requestId: string) => {
    onPlayClick();
    if (isNetworkOffline() || !isOnline) {
      setContributionError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يلزم الاتصال للإبلاغ عن الاستفسار.'
          : 'You are currently offline. Please reconnect to flag a visitor question.'
      );
      return;
    }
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

    if (isNetworkOffline() || !isOnline) {
      setContributionError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. مسودتك محفوظة — يرجى الاتصال لإرسال مشاركتك.'
          : 'You are currently offline. Your draft is preserved — please reconnect to submit.'
      );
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
        setContributionError(
          isAr
            ? 'تعذر إرسال المشاركة الآن. يرجى المحاولة مجددًا.'
            : 'Unable to submit your heritage contribution right now. Please try again.'
        );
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

  const handleSubmitVerifiedTipForModeration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveSignedInAmbassador || claimingCycleKey) {
      return;
    }
    onPlayClick();
    setTaskBannerMessage(null);
    setTipFormError(null);
    setTipFormSuccess(null);

    if (weeklyTipLimitReached) {
      const limitMsg = isAr
        ? `وصلت للحد الأسبوعي (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS}) لنصائح المسار والتراث هذا الأسبوع (${weekKey}). يفتح مجددًا الأسبوع القادم.`
        : `Weekly limit reached (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS}) for Verified Tips this week (${weekKey}). Unlocks next week.`;
      setTipFormError(limitMsg);
      return;
    }

    const validation = validateStructuredYouthText(verifiedTipText, 240, 30);
    if (!validation.ok) {
      setTipFormError(isAr ? validation.reasonAr : validation.reasonEn);
      return;
    }

    if (isNetworkOffline() || !isOnline) {
      setTipFormError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال لإرسال النصيحة للمراجعة.'
          : 'You are currently offline. Please reconnect to submit your verified tip for review.'
      );
      return;
    }

    setClaimingCycleKey(tipCycleKey);
    try {
      const res = await submitYouthContributionInFirestore({
        ambassadorId: liveSignedInAmbassador.ambassadorId,
        submissionType: 'verified-tip',
        responseText: validation.cleanText,
        weekKey,
        coinReward: 50,
      });

      if (!res.ok) {
        if (res.reason === 'weekly-limit-reached') {
          setTipFormError(
            isAr
              ? `وصلت للحد الأسبوعي (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} مشاركات في الأسبوع).`
              : `Weekly cap reached (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} submissions/week).`
          );
        } else {
          setTipFormError(
            isAr
              ? 'تعذر إرسال المعلومة للمراجعة الآن. حاول مجددًا.'
              : 'Unable to submit this verified tip for review right now. Please try again.'
          );
        }
        return;
      }

      setCurrentAmbassador(res.ambassador);
      setVerifiedTipText('');
      onPlayConfirm();
      const successMsg = isAr
        ? 'تم إرسال نصيحتك إلى قائمة المراجعة الإشرافية! ستُضاف +50 عملة رمسة فور اعتماد المشرف.'
        : 'Submitted to the Moderator Queue! +50 Ramsa Coins will be awarded upon moderator approval.';
      setTipFormSuccess(successMsg);
      setTaskBannerMessage(successMsg);
    } finally {
      setClaimingCycleKey(null);
    }
  };

  const handleRedeemVolunteeringHours = async () => {
    if (!liveSignedInAmbassador || redeemingOptionId) return;
    onPlayClick();
    setRedemptionError(null);
    setRedemptionSuccess(null);

    if (liveSignedInAmbassador.coins < YOUTH_VOLUNTEERING_COIN_COST) {
      setRedemptionError(
        isAr
          ? `رصيدك الحالي غير كافٍ. تحتاج إلى ${YOUTH_VOLUNTEERING_COIN_COST.toLocaleString()} عملة رمسة.`
          : `You need ${YOUTH_VOLUNTEERING_COIN_COST.toLocaleString()} Ramsa Coins to redeem 1 Verified Volunteering Hour.`
      );
      return;
    }

    if (isNetworkOffline() || !isOnline) {
      setRedemptionError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يلزم الاتصال لاستبدال ساعات التطوع.'
          : 'You are currently offline. Please reconnect to redeem volunteering hours.'
      );
      return;
    }

    setRedeemingOptionId('vol-1hr');
    try {
      const res = await redeemYouthVolunteeringHoursInFirestore({
        ambassadorId: liveSignedInAmbassador.ambassadorId,
        coinsCost: YOUTH_VOLUNTEERING_COIN_COST,
        hoursToCredit: 1,
        rewardTitle: isAr ? 'ساعة تطوع معتمدة (١ ساعة)' : '1 Verified Volunteering Hour',
      });

      if (!res.ok) {
        setRedemptionError(
          res.reason === 'insufficient-coins'
            ? isAr
              ? 'رصيد عملات رمسة غير كافٍ.'
              : 'Insufficient Ramsa Coins balance.'
            : isAr
              ? 'تعذر تسجيل استبدال ساعة التطوع الآن. حاول مجددًا.'
              : 'Unable to redeem volunteering hour right now. Please try again.'
        );
        return;
      }

      setCurrentAmbassador(res.ambassador);
      onPlayConfirm();
      setRedemptionSuccess(
        isAr
          ? `تم خصم ${YOUTH_VOLUNTEERING_COIN_COST.toLocaleString()} عملة وإضافة +1 ساعة تطوع معتمدة إلى ملفك!`
          : `Deducted ${YOUTH_VOLUNTEERING_COIN_COST.toLocaleString()} Ramsa Coins and logged +1 Verified Volunteering Hour to your profile!`
      );
    } finally {
      setRedeemingOptionId(null);
    }
  };

  const handleSubmitRouteGuideForModeration = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!liveSignedInAmbassador || claimingCycleKey) return;
    onPlayClick();
    setTaskBannerMessage(null);
    setRouteGuideError(null);
    setRouteGuideSuccess(null);

    const validation = validateStructuredYouthText(routeGuideText, 240, 25);
    if (!validation.ok) {
      setRouteGuideError(isAr ? validation.reasonAr : validation.reasonEn);
      return;
    }

    if (isNetworkOffline() || !isOnline) {
      setRouteGuideError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال لإرسال إرشاد المسار للمراجعة.'
          : 'You are currently offline. Please reconnect to submit your route guide for review.'
      );
      return;
    }

    const stopMeta =
      REGIONAL_DESTINATIONS.find((d) => d.id === selectedGuideStopId) ?? REGIONAL_DESTINATIONS[0];
    setClaimingCycleKey(routeGuideCycleKey);
    try {
      const res = await submitYouthContributionInFirestore({
        ambassadorId: liveSignedInAmbassador.ambassadorId,
        submissionType: 'heritage-contribution',
        requestExcerpt: stopMeta
          ? isAr
            ? `إرشاد مسار: ${stopMeta.arabicTitle}`
            : `Route Guide: ${stopMeta.title}`
          : undefined,
        responseText: validation.cleanText,
        weekKey,
        coinReward: 80,
      });

      if (!res.ok) {
        setRouteGuideError(
          isAr
            ? 'تعذر إرسال إرشاد المسار للمراجعة الآن. حاول مجددًا.'
            : 'Unable to submit this visitor guide for review right now. Please try again.'
        );
        return;
      }

      setCurrentAmbassador(res.ambassador);
      setRouteGuideText('');
      onPlayConfirm();
      const successMsg = isAr
        ? 'تم إرسال إرشاد المسار للمراجعة الإشرافية! ستُضاف +80 عملة رمسة فور اعتماد المشرف.'
        : 'Visitor orientation guide sent to the Moderator Queue! +80 Ramsa Coins will be awarded upon approval.';
      setRouteGuideSuccess(successMsg);
      setTaskBannerMessage(successMsg);
    } finally {
      setClaimingCycleKey(null);
    }
  };

  const handleRequestVolunteeringCertificate = async () => {
    if (!liveSignedInAmbassador || requestingCertificate) return;
    onPlayClick();
    setCertificateError(null);
    setCertificateSuccess(null);

    const hours = liveSignedInAmbassador.volunteeringHours ?? 0;
    if (hours < YOUTH_CERTIFICATE_MIN_HOURS) {
      setCertificateError(
        isAr
          ? `تحتاج إلى ${YOUTH_CERTIFICATE_MIN_HOURS} ساعات تطوع معتمدة على الأقل قبل طلب الشهادة (رصيدك الحالي: ${hours}).`
          : `You need at least ${YOUTH_CERTIFICATE_MIN_HOURS} Verified Volunteering Hours stored on your profile to request a certificate (currently ${hours} hrs).`
      );
      return;
    }

    const tierHours = Math.floor(hours);
    const persistedTiers = loadIssuedVolunteeringCertTiers(
      liveSignedInAmbassador.ambassadorId
    );
    const existingForTier =
      certificateRequests.find((req) => Math.floor(req.volunteeringHours) === tierHours) ??
      (certificateSuccess && Math.floor(certificateSuccess.volunteeringHours) === tierHours
        ? certificateSuccess
        : null);

    if (existingForTier || persistedTiers[String(tierHours)]) {
      setLocalIssuedCertTiers(persistedTiers);
      setCertificateError(
        isAr
          ? `تم إصدار شهادة التطوع لهذه الفئة (${tierHours} ساعة) بالفعل ولا يمكن إصدار نسخة مكررة.`
          : `A volunteering certificate has already been issued for the ${tierHours}-hour tier and cannot be issued again.`
      );
      if (existingForTier) {
        setActiveIssuedCertificate(existingForTier);
      }
      return;
    }

    if (isNetworkOffline() || !isOnline) {
      setCertificateError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال لإرسال طلب شهادة التطوع.'
          : 'You are currently offline. Please reconnect to request your volunteering certificate.'
      );
      return;
    }

    setRequestingCertificate(true);
    try {
      const targetRecipientName = resolveLockedCertificateName({
        isLocked: isVolunteeringCertNameLocked,
        lockedName: lockedVolunteeringCertName,
        candidateName: certNameInput || liveSignedInAmbassador.displayName,
        fallback: defaultVolunteeringCertName,
      });

      const res = await requestYouthCertificateInFirestore({
        ambassadorId: liveSignedInAmbassador.ambassadorId,
        recipientName: targetRecipientName,
      });

      if (!res.ok) {
        setCertificateError(
          res.reason === 'insufficient-hours'
            ? isAr
              ? `تحتاج إلى ${YOUTH_CERTIFICATE_MIN_HOURS} ساعات تطوع معتمدة على الأقل قبل طلب الشهادة.`
              : `At least ${YOUTH_CERTIFICATE_MIN_HOURS} Verified Volunteering Hours are required before requesting a certificate.`
            : isAr
              ? 'تعذر إرسال طلب شهادة التطوع حاليًا. حاول مجددًا.'
              : 'Unable to submit your volunteering certificate request right now. Please try again.'
        );
        return;
      }

      const persistedLock = saveVolunteeringCertificateNameLock(
        liveSignedInAmbassador.ambassadorId,
        res.request.displayName,
        res.request.lockedAt || res.request.createdAt
      );
      if (persistedLock) {
        setLocalCertLock(persistedLock);
        setCertNameInput(persistedLock.displayName);
      }
      setCurrentAmbassador((prev) =>
        prev && prev.ambassadorId === liveSignedInAmbassador.ambassadorId
          ? {
              ...prev,
              certificateDisplayName:
                persistedLock?.displayName || res.request.displayName,
              certificateNameLocked: true,
              certificateClaimedAt:
                prev.certificateClaimedAt ||
                res.request.lockedAt ||
                res.request.createdAt,
            }
          : prev
      );
      const updatedTiers = markVolunteeringCertTierIssued(
        liveSignedInAmbassador.ambassadorId,
        res.request.volunteeringHours,
        res.request.id
      );
      setLocalIssuedCertTiers(updatedTiers);
      setCertificateSuccess(res.request);
      setActiveIssuedCertificate(res.request);
      onPlayConfirm();
    } finally {
      setRequestingCertificate(false);
    }
  };

  const displayAmbassadorCount =
    registeredAmbassadorsCount !== null ? registeredAmbassadorsCount : leaderboard.length;

  return (
    <div
      id="ramsa-youth-top"
      aria-label={isAr ? 'سفراء تراث الظفرة' : 'Ramsa Youth'}
      className="space-y-8 pt-0 sm:pt-1 pb-24 scroll-mt-28 sm:scroll-mt-32"
    >
      {/* Top Header Banner */}
      <section
        aria-labelledby="ramsa-youth-heading"
        className="print:hidden animate-hero-enter relative rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden scroll-mt-28 sm:scroll-mt-32"
      >
        <DatePalmAccent className="hidden sm:block absolute top-1 right-2 w-32 h-32 opacity-40 pointer-events-none" flip />

        <div className="relative p-5 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="flex-1 min-w-0 max-w-2xl space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] leading-normal text-[#9C6631] dark:text-[#D4A36A]">
              {isAr ? 'سفراء التراث · الظفرة' : 'RAMSA YOUTH · HERITAGE AMBASSADORS'}
            </p>
            <h1
              id="ramsa-youth-heading"
              className="font-editorial text-3xl sm:text-4xl font-bold leading-tight text-[#7A1C24] dark:text-[#E2858D] [text-wrap:balance]"
            >
              {isAr ? 'سفراء تراث الظفرة' : 'Ramsa Youth Ambassadors'}
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
              {isAr
                ? 'انضم إلى سفراء تراث الظفرة، وأنجز مهام السوق الأسبوعية الموجهة لكسب عملات رمسة التراثية والتقدم في لوحة شرف الشهر.'
                : 'Create your Al Dhafra Youth Ambassador pass, complete guided heritage challenges without open posting, collect octagonal Ramsa Coins, and climb the live monthly leaderboard.'}
            </p>
            <p className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] tabular-nums pt-0.5 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 shrink-0" />
              <span>
                {isAr
                  ? `${displayAmbassadorCount} سفير مسجل معتمد من فريق رمسة`
                  : `${displayAmbassadorCount} registered ${displayAmbassadorCount === 1 ? 'ambassador' : 'ambassadors'} reviewed by Ramsa`}
              </span>
            </p>
          </div>

          <div className="flex flex-row flex-wrap sm:flex-nowrap items-center justify-start sm:justify-end self-stretch sm:self-end gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                const el = document.getElementById('leaderboard-section');
                if (el) {
                  el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                }
              }}
              className="ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl bg-[#7A1C24] dark:bg-[#9C323D] hover:bg-[#5c1e24] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              <Trophy className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'تصفح لوحة الشرف الآن' : 'Check Leaderboard Now'}</span>
            </button>

            <button
              type="button"
              onClick={onBackToVisitor}
              className="ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-95 whitespace-nowrap shrink-0 cursor-pointer shadow-xs"
            >
              {isAr ? <ArrowRight className="w-4 h-4 shrink-0" /> : <ArrowLeft className="w-4 h-4 shrink-0" />}
              <span>{isAr ? 'العودة لتجربة الزائر' : 'Back to Visitor View'}</span>
            </button>
          </div>
        </div>

        <SaduTrimDivider compact />
      </section>

      {/* Quick-Jump Section Navigation Bar */}
      <ScrollReveal className="print:hidden">
        <nav
          aria-label={isAr ? 'التنقل السريع بين الأقسام' : 'Quick Jump Navigation'}
          className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm p-3 sm:p-4"
        >
          <div className="flex flex-wrap items-center gap-2">
            {[
              { id: 'ambassador-pass-section', labelEn: 'Ambassador Pass', labelAr: 'جواز السفير' },
              { id: 'weekly-tasks-section', labelEn: 'Weekly & Daily Tasks', labelAr: 'المهام اليومية والأسبوعية' },
              { id: 'souq-help-section', labelEn: 'Souq Help & Heritage Guides', labelAr: 'إرشاد السوق وتوجيه الحرف' },
              { id: 'your-submissions-section', labelEn: 'Your Submissions', labelAr: 'مشاركاتك وإرشاداتك' },
              { id: 'volunteering-section', labelEn: 'Volunteering & Certificate', labelAr: 'ساعات التطوع والشهادة' },
              { id: 'perks-roadmap-section', labelEn: 'Partner Perks Roadmap', labelAr: 'خارطة مكافآت الشركاء' },
              { id: 'leaderboard-section', labelEn: 'Leaderboard', labelAr: 'لوحة الشرف' },
            ].map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onPlayClick();
                  const el = document.getElementById(item.id);
                  if (el) {
                    el.scrollIntoView({ behavior: 'smooth', block: 'start' });
                  }
                }}
                className="ramsa-btn-tactile px-3.5 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#2C3A4A] hover:border-[#7A1C24] dark:hover:border-[#E2858D] text-xs font-semibold text-[#1C1917] dark:text-[#F4F1EA] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
              >
                <span>{isAr ? item.labelAr : item.labelEn}</span>
              </button>
            ))}
          </div>
        </nav>
      </ScrollReveal>

      {/* Ambassador Onboarding OR Signed-In Ambassador Card */}
      <div id="ambassador-pass-section" className="scroll-mt-28 sm:scroll-mt-32">
        <ScrollReveal>
        {deletedNotice && !liveSignedInAmbassador && (
          <div className="mb-4 rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#9C6631]/45 px-4 py-3 text-xs font-semibold text-[#1C1917] dark:text-[#F4F1EA] flex items-center justify-between gap-3">
            <span className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
              <span>{deletedNotice}</span>
            </span>
            <button
              type="button"
              onClick={() => setDeletedNotice(null)}
              aria-label={isAr ? 'إغلاق الإشعار' : 'Dismiss notice'}
              className="p-1 text-[#57534E] hover:text-[#1C1917] dark:text-[#9BA8B5] dark:hover:text-white cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {sessionRestoring ? (
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-6 sm:p-8 flex items-center justify-center gap-3 text-sm text-[#57534E] dark:text-[#CBD5E1]">
            <Loader2 className="w-5 h-5 animate-spin text-[#6e262c] dark:text-[#E2858D]" />
            <span>{isAr ? 'جارٍ استعادة ملف السفير...' : 'Restoring your Ambassador pass...'}</span>
          </div>
        ) : !liveSignedInAmbassador ? (
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm overflow-hidden">
            {/* Mode Switch Header */}
            <div className="p-5 sm:p-6 border-b border-[#E6E2DC] dark:border-[#24313F] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-[#FAF9F6] dark:bg-[#0F1720]">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                  {isAr ? 'جواز سفير التراث · تسجيل ودخول' : 'AMBASSADOR PASS · PROFILE & CROSS-DEVICE SIGN-IN'}
                </p>
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-0.5">
                  {authMode === 'create'
                    ? isAr
                      ? 'أنشئ ملف سفير التراث'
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
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    authMode === 'create'
                      ? 'bg-[#7A1C24] text-white shadow-xs'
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
                  className={`px-3.5 py-1.5 rounded-lg text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                    authMode === 'login'
                      ? 'bg-[#7A1C24] text-white shadow-xs'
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
                      autoComplete="one-time-code"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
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
                  <div className="space-y-1.5 min-w-0">
                    <label
                      htmlFor="youth-guardian-confirm"
                      className="inline-flex items-start gap-2 text-[11px] leading-snug text-[#57534E] dark:text-[#CBD5E1] cursor-pointer select-none"
                    >
                      <input
                        id="youth-guardian-confirm"
                        type="checkbox"
                        required
                        aria-required="true"
                        aria-invalid={Boolean(guardianError)}
                        checked={guardianConfirmed}
                        onChange={(e) => {
                          setGuardianConfirmed(e.target.checked);
                          if (e.target.checked) {
                            setGuardianError(null);
                            setAuthError(null);
                          }
                        }}
                        className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded border-[#D6D0C6] dark:border-[#2C3A4A] accent-[#7A1C24] dark:accent-[#9C323D] cursor-pointer"
                      />
                      <span>
                        {isAr
                          ? 'أؤكد الحصول على موافقة ولي الأمر أو الوصي القانوني لإنشاء هذا الحساب.'
                          : 'I confirm legal guardian / parental approval to create this Youth Ambassador profile.'}
                        <span className="ms-1 font-bold text-[#7A1C24] dark:text-[#E2858D]">*</span>
                      </span>
                    </label>
                    {guardianError && (
                      <p
                        role="alert"
                        className="text-[11px] font-semibold text-[#B91C1C] dark:text-[#FCA5A5]"
                      >
                        {guardianError}
                      </p>
                    )}
                    <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                      {isAr
                        ? 'سيتم إنشاء معرف سفير فريد (مثل RY-4821) لتتمكن من الدخول به من أي جهاز.'
                        : 'You will receive a unique Ambassador ID (e.g. RY-4821) to sign in from any phone or laptop.'}
                    </p>
                  </div>
                  <button
                    type="submit"
                    disabled={submittingAuth}
                    className="ramsa-btn-tactile shrink-0 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#7A1C24] dark:bg-[#9C323D] hover:bg-[#5c1e24] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer shadow-xs"
                  >
                    {submittingAuth ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <UserPlus className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {submittingAuth
                        ? isAr
                          ? 'جارٍ إنشاء الملف...'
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
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] text-sm font-mono uppercase text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#E2858D]"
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
                      autoComplete="one-time-code"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      inputMode="numeric"
                      pattern="\d{4}"
                      maxLength={4}
                      value={loginPinInput}
                      onChange={(e) => setLoginPinInput(normalizeNumericPin(e.target.value))}
                      placeholder="••••"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] text-sm tracking-[0.3em] text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#E2858D]"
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
                        ? 'يُحفظ دخولك محليًا على هذا الجهاز تلقائيًا.'
                        : 'Your pass stays cached on this device so you remain signed in.'}
                    </span>
                  </p>
                  <button
                    type="submit"
                    disabled={submittingAuth}
                    className="ramsa-btn-tactile shrink-0 min-h-[44px] px-5 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-60 cursor-pointer shadow-xs"
                  >
                    {submittingAuth ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <LogIn className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {submittingAuth
                        ? isAr
                          ? 'جارٍ الدخول...'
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

                      <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#1C1917] dark:text-[#F4F1EA] break-words">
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
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#2C3A4A] hover:border-[#9C6631] font-mono text-xs font-bold text-[#7A1C24] dark:text-[#E2858D] transition-colors cursor-pointer"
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

                  {/* Right: Ramsa Coin Balance + Volunteering Hours + Sign Out */}
                  <div className="flex flex-wrap items-center justify-between lg:justify-end gap-3 pt-3 lg:pt-0 border-t lg:border-t-0 border-[#E6E2DC] dark:border-[#24313F]">
                    <div className="flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#D4A36A]/45">
                      <RamsaCoinEmblem className="w-9 h-9 sm:w-10 sm:h-10" />
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                          {isAr ? 'رصيد عملات رمسة' : 'RAMSA COINS'}
                        </p>
                        <div className="flex items-baseline gap-2">
                          <span className="font-editorial text-2xl sm:text-3xl font-bold tabular-nums text-[#7A1C24] dark:text-[#E2858D]">
                            {liveSignedInAmbassador.coins.toLocaleString()}
                          </span>
                          <span className="text-[11px] font-semibold text-[#57534E] dark:text-[#9BA8B5]">
                            {isAr
                              ? `(${liveSignedInAmbassador.tasksCompleted} مهمة · ${liveSignedInAmbassador.volunteeringHours ?? 0} س تطوع)`
                              : `(${liveSignedInAmbassador.tasksCompleted} tasks · ${liveSignedInAmbassador.volunteeringHours ?? 0}h vol.)`}
                          </span>
                        </div>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2">
                      <button
                        type="button"
                        onClick={handleSignOut}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-transparent hover:bg-[#FAF9F6] dark:hover:bg-[#1C2632] text-xs font-semibold text-[#57534E] dark:text-[#CBD5E1] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 shrink-0" />
                        <span>{isAr ? 'تبديل الحساب' : 'Sign Out'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={handleOpenDeleteModal}
                        className="min-h-[40px] px-3.5 py-2 rounded-xl border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2]/70 dark:bg-[#450A0A]/30 hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/55 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{isAr ? 'حذف حساب السفير' : 'Delete Ambassador Account'}</span>
                      </button>
                    </div>
                  </div>
                </div>
                <SaduTrimDivider compact animate={false} />
              </div>
            );
          })()
        )}
      </ScrollReveal>
      </div>

      {/* Full-Width Stacked Sections with Consistent Vertical Spacing */}
      <div className="space-y-6 sm:space-y-8">
        {/* Guided Weekly & Ongoing Tasks Checklist */}
        <div id="weekly-tasks-section" className="scroll-mt-28 sm:scroll-mt-32">
          <ScrollReveal>
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm p-5 sm:p-7 space-y-6">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                  {isAr ? 'مهام وتحديات السفراء الموجهة' : 'GUIDED HERITAGE MISSIONS · NO FREE-TEXT POSTING'}
                </p>
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-0.5">
                  {isAr ? 'المهام الأسبوعية واليومية' : 'Weekly & Daily Ambassador Tasks'}
                </h2>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                <span
                  dir="ltr"
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#2C3A4A] text-[#57534E] dark:text-[#CBD5E1] tabular-nums"
                  title={isAr ? 'يتجدد تلقائيًا كل يوم' : 'Resets automatically each calendar day'}
                >
                  {isAr ? `اليوم: ${dayKey}` : `Day: ${dayKey}`}
                </span>
                <span
                  dir="ltr"
                  className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#2C3A4A] text-[#57534E] dark:text-[#CBD5E1] tabular-nums"
                  title={isAr ? 'يتجدد تلقائيًا كل أسبوع' : 'Resets automatically each ISO week'}
                >
                  {isAr ? `الأسبوع: ${weekKey}` : `Week: ${weekKey}`}
                </span>
                {!liveSignedInAmbassador && (
                  <span className="text-[11px] font-semibold px-2.5 py-1 rounded-full bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#2C3A4A] text-[#57534E] dark:text-[#9BA8B5]">
                    {isAr ? 'أنشئ ملفًا للمطالبة بالعملات' : 'Sign in above to claim coins'}
                  </span>
                )}
              </div>
            </div>

            {taskBannerMessage && (
              <div className="rounded-xl bg-[#1E4632]/10 dark:bg-[#7CD4A6]/14 border border-[#1E4632]/30 dark:border-[#7CD4A6]/35 px-3.5 py-2.5 text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{taskBannerMessage}</span>
              </div>
            )}

            <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
              {/* Daily Ambassador Check-In (+25 Coins/day) */}
              <div className="lg:col-span-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#1E4632]/12 text-[#1E4632] dark:bg-[#7CD4A6]/15 dark:text-[#7CD4A6] text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3 shrink-0" />
                        <span>{isAr ? 'يومي' : 'DAILY'}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9C6631] dark:text-[#D4A36A]">
                        <RamsaCoinEmblem className="w-4 h-4" />
                        <span>+25 {isAr ? 'عملة رمسة' : 'Ramsa Coins'}</span>
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                      {isAr ? 'تسجيل الحضور اليومي للسفير' : 'Daily Ambassador Check-In'}
                    </h3>
                    <p className="text-xs text-[#57534E] dark:text-[#CBD5E1]">
                      {isAr
                        ? 'زر منصة رمسة اليوم للحفاظ على استمراريتك التراثية وكسب مكافأتك اليومية.'
                        : 'Visit Ramsa today to keep your heritage streak going.'}
                    </p>
                  </div>

                  {isDailyCheckInClaimed && (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1E4632]/14 dark:bg-[#7CD4A6]/18 text-[#1E4632] dark:text-[#7CD4A6] text-[11px] font-bold shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAr ? 'تم الاستلام اليوم' : 'Claimed Today'}</span>
                    </span>
                  )}
                </div>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span className="text-[11px] font-medium text-[#57534E] dark:text-[#9BA8B5]">
                    {!liveSignedInAmbassador
                      ? isAr
                        ? 'أنشئ ملفًا للمطالبة بالعملات'
                        : 'Sign in above to claim coins'
                      : isDailyCheckInClaimed
                        ? isAr
                          ? 'يتجدد تلقائيًا غدًا.'
                          : 'Resets automatically tomorrow.'
                        : isAr
                          ? 'متاح مرة واحدة يوميًا.'
                          : 'Available once per calendar day.'}
                  </span>

                  <button
                    type="button"
                    disabled={
                      !liveSignedInAmbassador ||
                      isDailyCheckInClaimed ||
                      claimingCycleKey !== null
                    }
                    onClick={() =>
                      handleClaimTask(
                        dailyCheckInCycleKey,
                        25,
                        isAr ? 'تسجيل الحضور اليومي للسفير' : 'Daily Ambassador Check-In'
                      )
                    }
                    className="ramsa-btn-tactile min-h-[38px] px-4 py-1.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {claimingCycleKey === dailyCheckInCycleKey ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : isDailyCheckInClaimed ? (
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <RamsaCoinEmblem className="w-4 h-4" />
                    )}
                    <span>
                      {isDailyCheckInClaimed
                        ? isAr
                          ? 'تم الاستلام اليوم'
                          : 'Claimed Today'
                        : isAr
                          ? 'سجّل حضورك (+25)'
                          : 'Check In (+25)'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Task 1: Weekly Challenge (+30 Coins, verified via Souq exploration) */}
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#6e262c]/12 text-[#6e262c] dark:bg-[#E2858D]/15 dark:text-[#F4A6AD] text-[10px] font-bold uppercase tracking-wider">
                        {isAr ? 'تحدٍ أسبوعي' : 'Weekly Challenge'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9C6631] dark:text-[#D4A36A]">
                        <RamsaCoinEmblem className="w-4 h-4" />
                        <span>+30 {isAr ? 'عملة رمسة' : 'Coins'}</span>
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                      {isAr
                        ? 'تسجيل استكشاف حرف وصنّاع الظفرة (٣ حرف)'
                        : 'Al Dhafra Craft & Maker Discovery Check-in'}
                    </h3>
                    <p className="text-xs text-[#57534E] dark:text-[#CBD5E1]">
                      {isAr
                        ? 'اضغط على أي حرفة للانتقال إلى سوق الظفرة، وتُحتسب تلقائيًا فور فتحها واستكشافها داخل السوق.'
                        : 'Click any craft chip to visit Al Dhafra Souq — each craft checks off automatically once opened & explored there.'}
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
                  {featuredDiscoveryCrafts.map((craft) => {
                    const checked = exploredDiscoveryCrafts.includes(craft.id);
                    return (
                      <button
                        key={craft.id}
                        type="button"
                        onClick={() => {
                          onPlayClick();
                          onOpenSouq(craft.id);
                        }}
                        title={
                          checked
                            ? isAr
                              ? 'تم استكشافها في سوق الظفرة — اضغط لإعادة الزيارة'
                              : 'Explored in Al Dhafra Souq — click to revisit'
                            : isAr
                              ? 'انتقل إلى سوق الظفرة وافتح الحرفة لتوثيقها'
                              : 'Go to Al Dhafra Souq and open this craft to explore'
                        }
                        className={`px-2.5 py-2 rounded-lg border text-start text-[11px] font-semibold flex items-center justify-between gap-1.5 transition-colors cursor-pointer ${
                          checked
                            ? 'border-[#1E4632] dark:border-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/15 text-[#1E4632] dark:text-[#7CD4A6]'
                            : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-[#57534E] dark:text-[#CBD5E1] hover:border-[#9C6631]'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1.5 min-w-0">
                          <CheckCircle2
                            className={`w-3.5 h-3.5 shrink-0 ${
                              checked ? 'opacity-100' : 'opacity-30'
                            }`}
                          />
                          <span className="truncate">{isAr ? craft.shortLabelAr : craft.shortLabel}</span>
                        </span>
                        {!checked && (
                          <ArrowRight className={`w-3 h-3 shrink-0 opacity-60 ${isAr ? 'rotate-180' : ''}`} />
                        )}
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
                      exploredDiscoveryCrafts.length < 3 ||
                      claimingCycleKey !== null
                    }
                    onClick={() =>
                      handleClaimTask(
                        discoveryCycleKey,
                        30,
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
                          ? `استلم +30 (${Math.min(3, exploredDiscoveryCrafts.length)}/3)`
                          : `Claim +30 (${Math.min(3, exploredDiscoveryCrafts.length)}/3)`}
                    </span>
                  </button>
                </div>
              </div>

              {/* Task 2: Weekly Challenge (+40 Coins, locked after weekly attempt) */}
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#6e262c]/12 text-[#6e262c] dark:bg-[#E2858D]/15 dark:text-[#F4A6AD] text-[10px] font-bold uppercase tracking-wider">
                        {isAr ? 'تحدٍ أسبوعي' : 'Weekly Challenge'}
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9C6631] dark:text-[#D4A36A]">
                        <RamsaCoinEmblem className="w-4 h-4" />
                        <span>+40 {isAr ? 'عملة رمسة' : 'Coins'}</span>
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

                  {isVerifyClaimed ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1E4632]/14 dark:bg-[#7CD4A6]/18 text-[#1E4632] dark:text-[#7CD4A6] text-[11px] font-bold shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAr ? 'مكتمل هذا الأسبوع' : 'Claimed This Week'}</span>
                    </span>
                  ) : selectedVerifyAnswer !== null ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#9C6631]/14 dark:bg-[#D4A36A]/18 text-[#855220] dark:text-[#E8BA84] text-[11px] font-bold shrink-0">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAr ? 'الإجابة مقفلة هذا الأسبوع' : 'Locked This Week'}</span>
                    </span>
                  ) : null}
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
                        disabled={!liveSignedInAmbassador || isVerifyClaimed || selectedVerifyAnswer !== null}
                        onClick={() => handleSelectVerifyOption(opt.id)}
                        className={`w-full px-3 py-2 rounded-lg border text-start text-xs font-medium transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed ${
                          isCorrectChosen
                            ? 'border-[#1E4632] dark:border-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/15 text-[#1E4632] dark:text-[#7CD4A6] font-semibold'
                            : isWrongChosen
                              ? 'border-[#B91C1C] bg-[#FEF2F2] dark:bg-[#450A0A]/40 text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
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
                    {!liveSignedInAmbassador
                      ? isAr
                        ? 'سجّل الدخول أعلاه للإجابة على سؤال هذا الأسبوع (محاولة واحدة أسبوعيًا).'
                        : 'Sign in above to answer this week’s quiz (1 attempt per week).'
                      : verifyFeedback === 'correct'
                        ? isAr
                          ? 'إجابة موثقة وصحيحة!'
                          : 'Verified from Ramsa heritage catalog!'
                        : verifyFeedback === 'wrong'
                          ? isAr
                            ? `تم تثبيت إجابتك لهذا الأسبوع (${weekKey}). يمكنك المحاولة في سؤال الأسبوع القادم!`
                            : `Answer locked for ${weekKey}. Try next week’s craft question!`
                          : isAr
                            ? 'اختر بدقة — تُثبّت إجابتك لبقية هذا الأسبوع (محاولة واحدة فقط).'
                            : 'Choose carefully — your answer locks for the rest of this week (1 attempt).'}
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
                        40,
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
                          ? 'استلم +40'
                          : 'Claim +40'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Task 3: Share a Verified Souq Route Tip or Heritage Fact */}
              <form
                onSubmit={handleSubmitVerifiedTipForModeration}
                className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#9C6631]/14 text-[#855220] dark:bg-[#D4A36A]/18 dark:text-[#E8BA84] text-[10px] font-bold uppercase tracking-wider">
                        {isAr ? 'حد ٣/أسبوع · مراجعة إشرافية' : '3/Week Cap · Moderator Review'}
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

                  <div className="flex flex-wrap items-center gap-1.5 shrink-0">
                    {pendingTipCountThisWeek > 0 && (
                      <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#9C6631]/14 dark:bg-[#D4A36A]/18 text-[#855220] dark:text-[#E8BA84] text-[11px] font-bold">
                        <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isAr ? `${pendingTipCountThisWeek} قيد المراجعة` : `${pendingTipCountThisWeek} pending`}
                        </span>
                      </span>
                    )}
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-bold ${
                        weeklyTipLimitReached
                          ? 'bg-[#FEF2F2] text-[#B91C1C] dark:bg-[#450A0A]/50 dark:text-[#FCA5A5]'
                          : 'bg-[#1E4632]/12 dark:bg-[#7CD4A6]/15 text-[#1E4632] dark:text-[#7CD4A6]'
                      }`}
                    >
                      <span>
                        {liveSignedInAmbassador
                          ? isAr
                            ? `متبقٍ ${remainingWeeklyTips}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} هذا الأسبوع`
                            : `${remainingWeeklyTips}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} left this week`
                          : isAr
                            ? `الحد: ${MAX_WEEKLY_YOUTH_SUBMISSIONS}/أسبوع`
                            : `Limit: ${MAX_WEEKLY_YOUTH_SUBMISSIONS}/week`}
                      </span>
                    </span>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <p className="text-[11px] font-semibold text-[#57534E] dark:text-[#9BA8B5]">
                    {isAr ? 'مواضيع مقترحة (اختياري لبداية نصيحتك):' : 'Optional Topic / Starter:'}
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {curatedShareTips.map((tip, idx) => (
                      <button
                        key={tip.id}
                        type="button"
                        disabled={weeklyTipLimitReached && Boolean(liveSignedInAmbassador)}
                        onClick={() => handleSelectTipTopicChip(idx)}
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
                </div>

                <div className="space-y-1">
                  <label htmlFor="youth-verified-tip-textarea" className="sr-only">
                    {isAr
                      ? 'اكتب نصيحة عن مسار سوق الظفرة أو معلومة تراثية'
                      : 'Write your own Souq route tip or heritage fact'}
                  </label>
                  <textarea
                    id="youth-verified-tip-textarea"
                    rows={3}
                    minLength={30}
                    maxLength={240}
                    disabled={!liveSignedInAmbassador || weeklyTipLimitReached}
                    value={verifiedTipText}
                    onChange={(e) => {
                      setVerifiedTipText(e.target.value);
                      if (tipFormError) setTipFormError(null);
                      if (tipFormSuccess) setTipFormSuccess(null);
                    }}
                    placeholder={
                      !liveSignedInAmbassador
                        ? isAr
                          ? 'سجّل الدخول أعلاه لكتابة وإرسال نصيحتك عن مسار سوق الظفرة أو التراث...'
                          : 'Sign in above to write and submit your own Souq route tip or heritage fact...'
                        : isAr
                          ? 'اكتب نصيحتك الخاصة لزوار سوق الظفرة أو معلومة موثقة عن النخيل والحرف (٣٠ حرفًا على الأقل)...'
                          : 'Write your own Souq route tip, seasonal harvest advice, or heritage fact (min 30 characters)...'
                    }
                    className="w-full px-3 py-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-xs sm:text-sm text-[#1C1917] dark:text-[#F4F1EA] placeholder:text-[#57534E]/75 dark:placeholder:text-[#9BA8B5]/70 focus:outline-none focus:border-[#9C6631] disabled:opacity-60"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                    <span>
                      {isAr
                        ? 'يتطلب ٣٠ حرفًا على الأقل ويُراجع من المشرف قبل إضافة +50 عملة.'
                        : 'Minimum 30 characters · Reviewed by a moderator before +50 Coins are awarded.'}
                    </span>
                    <span className="tabular-nums font-semibold">
                      {verifiedTipText.trim().length}/240
                    </span>
                  </div>
                </div>

                {tipFormError && (
                  <p className="text-[11px] font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#7F1D1D] rounded-lg px-3 py-2">
                    {tipFormError}
                  </p>
                )}

                {tipFormSuccess && (
                  <p className="text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/12 border border-[#1E4632]/30 rounded-lg px-3 py-2 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{tipFormSuccess}</span>
                  </p>
                )}

                {weeklyTipLimitReached && liveSignedInAmbassador && (
                  <p className="text-[11px] font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#7F1D1D] rounded-lg px-3 py-2">
                    {isAr
                      ? `استخدمت جميع المشاركات الأسبوعية (${MAX_WEEKLY_YOUTH_SUBMISSIONS}/${MAX_WEEKLY_YOUTH_SUBMISSIONS}) لهذا الأسبوع (${weekKey}). تفتح مجددًا الأسبوع القادم.`
                      : `Weekly limit reached (3/3 used for ${weekKey}). Unlocks automatically next week.`}
                  </p>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={
                      !liveSignedInAmbassador ||
                      weeklyTipLimitReached ||
                      claimingCycleKey !== null ||
                      verifiedTipText.replace(/\s+/g, ' ').trim().length < 30
                    }
                    className="ramsa-btn-tactile min-h-[38px] px-4 py-1.5 rounded-xl bg-[#9C6631] hover:bg-[#855220] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {claimingCycleKey === tipCycleKey ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <RamsaCoinEmblem className="w-4 h-4" />
                    )}
                    <span>
                      {weeklyTipLimitReached
                        ? isAr
                          ? 'مقفل حتى الأسبوع القادم (٣/٣)'
                          : 'Locked Until Next Week (3/3)'
                        : isAr
                          ? `إرسال للمراجعة (+50 · متبقٍ ${remainingWeeklyTips}/${MAX_WEEKLY_YOUTH_SUBMISSIONS})`
                          : `Submit Tip (+50 · ${remainingWeeklyTips}/${MAX_WEEKLY_YOUTH_SUBMISSIONS} left)`}
                    </span>
                  </button>
                </div>
              </form>

              {/* Task 4: Daily Heritage Reflection & Fact-Check (+35 Coins/day) */}
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#1E4632]/12 text-[#1E4632] dark:bg-[#7CD4A6]/15 dark:text-[#7CD4A6] text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                        <BookOpen className="w-3 h-3 shrink-0" />
                        <span>{isAr ? 'مراجعة يومية' : 'Daily Fact-Check'}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9C6631] dark:text-[#D4A36A]">
                        <RamsaCoinEmblem className="w-4 h-4" />
                        <span>+35 {isAr ? 'عملة رمسة' : 'Coins'}</span>
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                      {isAr
                        ? 'تدقيق حقيقة تراثية من واحة الظفرة'
                        : 'Al Dhafra Heritage Reflection & Fact-Check'}
                    </h3>
                    <p className="text-xs text-[#57534E] dark:text-[#CBD5E1] leading-relaxed">
                      {isAr ? factCheckPrompt.statementAr : factCheckPrompt.statementEn}
                    </p>
                  </div>

                  {isFactCheckClaimed ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#1E4632]/14 dark:bg-[#7CD4A6]/18 text-[#1E4632] dark:text-[#7CD4A6] text-[11px] font-bold shrink-0">
                      <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAr ? 'مكتمل اليوم' : 'Claimed Today'}</span>
                    </span>
                  ) : selectedFactAnswer !== null ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#9C6631]/14 dark:bg-[#D4A36A]/18 text-[#855220] dark:text-[#E8BA84] text-[11px] font-bold shrink-0">
                      <Lock className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAr ? 'مقفل لليوم' : 'Locked Today'}</span>
                    </span>
                  ) : null}
                </div>

                <div className="space-y-2">
                  {factCheckPrompt.options.map((opt) => {
                    const chosen = selectedFactAnswer === opt.id;
                    const isCorrectChosen = chosen && opt.id === 'correct';
                    const isWrongChosen = chosen && opt.id !== 'correct';
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        disabled={!liveSignedInAmbassador || isFactCheckClaimed || selectedFactAnswer !== null}
                        onClick={() => handleSelectFactOption(opt.id)}
                        className={`w-full px-3 py-2 rounded-lg border text-start text-xs font-medium transition-colors cursor-pointer disabled:opacity-70 disabled:cursor-not-allowed ${
                          isCorrectChosen
                            ? 'border-[#1E4632] dark:border-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/15 text-[#1E4632] dark:text-[#7CD4A6] font-semibold'
                            : isWrongChosen
                              ? 'border-[#B91C1C] bg-[#FEF2F2] dark:bg-[#450A0A]/40 text-[#B91C1C] dark:text-[#FCA5A5] font-semibold'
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
                    {!liveSignedInAmbassador
                      ? isAr
                        ? 'سجّل الدخول أعلاه لتدقيق حقيقة اليوم (محاولة واحدة يوميًا).'
                        : 'Sign in above for today’s fact-check (1 attempt per day).'
                      : factFeedback === 'correct'
                        ? isAr
                          ? 'تدقيق صحيح وموثق من تراث الظفرة!'
                          : 'Fact-check verified against Al Dhafra heritage lore!'
                        : factFeedback === 'wrong'
                          ? isAr
                            ? `تم تثبيت محاولة اليوم (${dayKey}). يعود التحدي غدًا!`
                            : `Attempt locked for ${dayKey}. A new fact-check opens tomorrow!`
                          : isAr
                            ? 'تحقق من الحقيقة بدقة — محاولة واحدة يوميًا.'
                            : 'Verify carefully — 1 daily attempt.'}
                  </span>

                  <button
                    type="button"
                    disabled={
                      !liveSignedInAmbassador ||
                      isFactCheckClaimed ||
                      factFeedback !== 'correct' ||
                      claimingCycleKey !== null
                    }
                    onClick={() =>
                      handleClaimTask(
                        factCheckCycleKey,
                        35,
                        isAr ? 'تدقيق حقيقة تراثية' : 'Heritage Fact-Check'
                      )
                    }
                    className="ramsa-btn-tactile min-h-[38px] px-4 py-1.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {claimingCycleKey === factCheckCycleKey ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <RamsaCoinEmblem className="w-4 h-4" />
                    )}
                    <span>
                      {isFactCheckClaimed
                        ? isAr
                          ? 'تم الاستلام'
                          : 'Completed'
                        : isAr
                          ? 'استلم +35'
                          : 'Claim +35'}
                    </span>
                  </button>
                </div>
              </div>

              {/* Task 5: Visitor Assistance & Al Dhafra Stop Guide (+80 Coins) */}
              <form
                onSubmit={handleSubmitRouteGuideForModeration}
                className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3 lg:col-span-2"
              >
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div className="min-w-0 space-y-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full bg-[#6e262c]/12 text-[#6e262c] dark:bg-[#E2858D]/15 dark:text-[#F4A6AD] text-[10px] font-bold uppercase tracking-wider inline-flex items-center gap-1">
                        <MapPin className="w-3 h-3 shrink-0" />
                        <span>{isAr ? 'إرشاد الزوار · مراجعة إشرافية' : 'Visitor Guide · Moderator Review'}</span>
                      </span>
                      <span className="inline-flex items-center gap-1 text-xs font-bold text-[#9C6631] dark:text-[#D4A36A]">
                        <RamsaCoinEmblem className="w-4 h-4" />
                        <span>+80 {isAr ? 'عملة رمسة بعد الاعتماد' : 'Coins upon approval'}</span>
                      </span>
                    </div>
                    <h3 className="text-sm sm:text-base font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                      {isAr
                        ? 'إعداد دليل مساعدة زوار ومسار معالم الظفرة'
                        : 'Submit Visitor Assistance & Al Dhafra Stop Guide'}
                    </h3>
                    <p className="text-xs text-[#57534E] dark:text-[#CBD5E1]">
                      {isAr
                        ? 'اختر معلمًا من الظفرة واكتب نصيحة عملية للعائلات أو الزوار (آداب المجلس، أوقات الزيارة، أو أبرز الحرف هناك).'
                        : 'Select an Al Dhafra destination below and share a helpful family orientation note—reviewed by a moderator before +80 Coins are credited.'}
                    </p>
                  </div>
                </div>

                <div className="space-y-1.5">
                  <label
                    htmlFor="youth-route-guide-stop"
                    className="block text-[11px] font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
                  >
                    {isAr ? 'وجهة أو محطة في الظفرة:' : 'Al Dhafra Destination / Souq Stop:'}
                  </label>
                  <select
                    id="youth-route-guide-stop"
                    value={selectedGuideStopId}
                    onChange={(e) => setSelectedGuideStopId(e.target.value)}
                    disabled={!liveSignedInAmbassador}
                    className="w-full min-h-[40px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FFFFFF] dark:bg-[#131B24] text-xs sm:text-sm text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#6e262c] disabled:opacity-60"
                  >
                    {REGIONAL_DESTINATIONS.map((dest) => (
                      <option key={dest.id} value={dest.id}>
                        {isAr ? dest.arabicTitle : dest.title}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="space-y-1">
                  <label htmlFor="youth-route-guide-textarea" className="sr-only">
                    {isAr ? 'نص إرشاد الزوار' : 'Visitor orientation guide text'}
                  </label>
                  <textarea
                    id="youth-route-guide-textarea"
                    rows={2}
                    minLength={25}
                    maxLength={240}
                    disabled={!liveSignedInAmbassador}
                    value={routeGuideText}
                    onChange={(e) => {
                      setRouteGuideText(e.target.value);
                      if (routeGuideError) setRouteGuideError(null);
                      if (routeGuideSuccess) setRouteGuideSuccess(null);
                    }}
                    placeholder={
                      !liveSignedInAmbassador
                        ? isAr
                          ? 'سجّل الدخول أعلاه لإضافة دليل إرشاد للزوار...'
                          : 'Sign in above to write an orientation guide for Al Dhafra visitors...'
                        : isAr
                          ? 'مثال: يُفضّل زيارة حصن الظفرة صباحًا للاستمتاع بالساحة المظلّلة ومتابعة القاعات التفاعلية مع الأطفال (٢٥ حرفًا على الأقل)...'
                          : 'e.g., Visit Al Dhafra Fort before noon to enjoy shaded courtyard arches and bilingual craft galleries (min 25 chars)...'
                    }
                    className="w-full px-3 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-xs sm:text-sm text-[#1C1917] dark:text-[#F4F1EA] placeholder:text-[#57534E]/75 dark:placeholder:text-[#9BA8B5]/70 focus:outline-none focus:border-[#6e262c] disabled:opacity-60"
                  />
                  <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                    <span>
                      {isAr
                        ? 'يتطلب ٢٥ حرفًا على الأقل · يُراجع إشرافيًا بدون حد أسبوعي.'
                        : 'Minimum 25 characters · Moderator reviewed · No weekly cap.'}
                    </span>
                    <span className="tabular-nums font-semibold">
                      {routeGuideText.trim().length}/240
                    </span>
                  </div>
                </div>

                {routeGuideError && (
                  <p className="text-[11px] font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#7F1D1D] rounded-lg px-3 py-2">
                    {routeGuideError}
                  </p>
                )}

                {routeGuideSuccess && (
                  <p className="text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/12 border border-[#1E4632]/30 rounded-lg px-3 py-2 inline-flex items-center gap-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                    <span>{routeGuideSuccess}</span>
                  </p>
                )}

                <div className="flex justify-end pt-1">
                  <button
                    type="submit"
                    disabled={
                      !liveSignedInAmbassador ||
                      claimingCycleKey !== null ||
                      routeGuideText.replace(/\s+/g, ' ').trim().length < 25
                    }
                    className="ramsa-btn-tactile min-h-[38px] px-4 py-1.5 rounded-xl bg-[#6e262c] hover:bg-[#5c1e24] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {claimingCycleKey === routeGuideCycleKey ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <RamsaCoinEmblem className="w-4 h-4" />
                    )}
                    <span>
                      {isAr ? 'إرسال الدليل للمراجعة (+80)' : 'Submit Guide (+80 Coins)'}
                    </span>
                  </button>
                </div>
              </form>
            </div>
          </div>
          </ScrollReveal>
        </div>

        {/* Incoming Souq Help Requests & 100-Coin Guided Heritage Submissions */}
        <div id="souq-help-section" className="scroll-mt-28 sm:scroll-mt-32">
          <ScrollReveal>
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm p-5 sm:p-7 space-y-5">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                  {isAr
                    ? 'إرشاد زوار السوق · مراجعة إشرافية'
                    : 'SOUQ HELP REQUESTS & GUIDED HERITAGE GUIDE'}
                </p>
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-0.5">
                  {isAr
                    ? 'أجب عن أسئلة الزوار أو أضف معلومة تراثية (+100 عملة)'
                    : 'Answer Souq Questions & Submit Heritage Guides (+100 Coins)'}
                </h2>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#D4A36A]/50 text-xs font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                  <ShieldCheck className="w-4 h-4 shrink-0" />
                  <span>
                    {isAr
                      ? 'مشاركات مفتوحة · مراجعة إشرافية'
                      : 'Unlimited · Moderator Reviewed'}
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
                    ? 'لا توجد أسئلة زوار مفتوحة حاليًا. يمكنك إرسال معلومة تراثية موجهة أدناه.'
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
                      ? 'لا يوجد استفسار محدد. اختر استفسارًا من الأعلى أو انتقل إلى "معلومة حرفة تراثية".'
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
                      ? 'اكتب إرشادًا موثقًا ومناسبًا للعائلات (بدون روابط أو أرقام هواتف):'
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
                  disabled={!liveSignedInAmbassador || submittingContribution}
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
                    : isAr
                      ? 'مشاركات مفتوحة — تتم مراجعة كل إجابة أو معلومة من قِبل المشرف قبل إضافة +100 عملة رمسة.'
                      : 'Unlimited submissions — every answer or guide is reviewed by a moderator before +100 Ramsa Coins are awarded.'}
                </p>

                <button
                  type="submit"
                  disabled={
                    !liveSignedInAmbassador ||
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
          </div>
          </ScrollReveal>
        </div>

        {/* Ambassador's Own Recent Submissions Status (Standalone Full-Width Card) */}
        {liveSignedInAmbassador && myRecentSubmissions.length > 0 && (
          <div id="your-submissions-section" className="scroll-mt-28 sm:scroll-mt-32">
            <ScrollReveal>
            <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm p-5 sm:p-7 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                    {isAr ? 'مشاركاتك وإرشاداتك المرسلة' : 'YOUR RECENT SUBMISSIONS'}
                  </p>
                  <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
                    {isAr ? 'حالة مشاركاتك الإشرافية' : 'Moderator Review Status'}
                  </h3>
                </div>
                <ShieldCheck className="w-5 h-5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
              </div>

              <div className="space-y-2">
                {myRecentSubmissions.map((sub) => (
                  <div
                    key={sub.id}
                    className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] px-4 py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <p className="text-[#1C1917] dark:text-[#EDEAE4] truncate font-medium">
                      {sub.responseText}
                    </p>
                    <span
                      className={`shrink-0 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase tracking-wider ${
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
            </ScrollReveal>
          </div>
        )}

        {/* Live Monthly Leaderboard & #1 Spotlight */}
        <div id="leaderboard-section" className="scroll-mt-28 sm:scroll-mt-32">
          <ScrollReveal>
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm overflow-hidden">
            <div className="p-5 sm:p-6 border-b border-[#E6E2DC] dark:border-[#24313F]">
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0 space-y-1">
                  <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                    {isAr ? `لوحة شرف ${monthLabel}` : `LIVE LEADERBOARD · ${monthLabel}`}
                  </p>
                  <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-0.5">
                    {isAr ? 'ترتيب سفراء التراث' : 'Monthly Youth Leaderboard'}
                  </h2>
                </div>
                <Trophy className="w-6 h-6 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
              </div>
            </div>

            <div className="p-5 sm:p-6 space-y-4">
              {!leaderboardLoaded ? (
                <div className="py-8 flex items-center justify-center gap-2 text-xs text-[#57534E] dark:text-[#9BA8B5]">
                  <Loader2 className="w-4 h-4 animate-spin text-[#7A1C24] dark:text-[#E2858D]" />
                  <span>{isAr ? 'جارٍ تحميل الترتيب المباشر...' : 'Loading live leaderboard...'}</span>
                </div>
              ) : leaderboard.length === 0 ? (
                <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-dashed border-[#D4A36A]/55 p-6 text-center space-y-2">
                  <div className="flex justify-center">
                    <RamsaCoinEmblem className="w-11 h-11" />
                  </div>
                  <h3 className="font-editorial text-base sm:text-lg font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                    {isAr ? 'كن أول سفير للتراث!' : 'Be the First Ramsa Youth Ambassador!'}
                  </h3>
                  <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                    {isAr
                      ? 'لا توجد ملفات سفراء مسجلة بعد لهذا الشهر. أنشئ ملفك الآن وابدأ بجمع عملات رمسة التراثية.'
                      : 'No Ambassador profiles exist yet. Create your profile above and claim your first mission to lead this month’s spotlight.'}
                  </p>
                </div>
              ) : (
                <>
                  {/* Top-3 Shared Podium Tiers (Supports Tied Co-Winners via Standard Competition Ranking 1, 1, 3) */}
                  {podiumTiers.length > 0 && (
                    <div className="space-y-3">
                      {podiumTiers
                        .filter((tier) => tier.rank === 1)
                        .map((tier) => {
                          const isTied = tier.entries.length > 1;
                          const sharedCoins = tier.entries[0]?.ambassador.coins ?? 0;
                          return (
                            <div
                              key={`podium-tier-${tier.rank}`}
                              className="relative overflow-hidden rounded-xl bg-gradient-to-br from-[#FAF9F6] via-[#F7EFE4] to-[#EFE2CE] dark:from-[#1B1713] dark:via-[#241B14] dark:to-[#191511] border border-[#D4A36A]/65 p-4 space-y-3 shadow-xs"
                            >
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#7A1C24] text-white text-[10px] font-bold uppercase tracking-wider">
                                  <Trophy className="w-3 h-3 shrink-0" />
                                  <span>
                                    {isTied
                                      ? isAr
                                        ? `#١ · المركز الأول مكرر (${tier.entries.length} سفراء)`
                                        : `#1 · Shared 1st Place (${tier.entries.length} Tied)`
                                      : isAr
                                        ? '#١ سفير الشهر في الظفرة'
                                        : '#1 Ambassador of the Month'}
                                  </span>
                                </span>

                                <div className="flex items-center gap-1.5 px-3 py-1 rounded-xl bg-[#FFFFFF]/90 dark:bg-[#131B24]/90 border border-[#D4A36A]/50 shrink-0">
                                  <RamsaCoinEmblem className="w-4 h-4 sm:w-5 sm:h-5" />
                                  <span className="font-editorial text-base sm:text-lg font-bold tabular-nums text-[#7A1C24] dark:text-[#E2858D]">
                                    {sharedCoins.toLocaleString()}
                                  </span>
                                </div>
                              </div>

                              <div
                                className={
                                  isTied
                                    ? 'grid grid-cols-1 sm:grid-cols-2 gap-3'
                                    : 'space-y-2'
                                }
                              >
                                {tier.entries.map(({ ambassador: entry }) => {
                                  const isSelf =
                                    liveSignedInAmbassador?.ambassadorId === entry.ambassadorId;
                                  return (
                                    <div
                                      key={entry.ambassadorId}
                                      className={`flex items-center justify-between gap-3 ${
                                        isTied
                                          ? 'rounded-xl bg-[#FFFFFF]/75 dark:bg-[#131B24]/75 border border-[#D4A36A]/45 p-3'
                                          : ''
                                      }`}
                                    >
                                      <div className="flex items-center gap-3 min-w-0">
                                        <div className="w-12 h-12 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#D4A36A]/60 flex items-center justify-center shrink-0">
                                          <YouthHeritageIcon
                                            iconId={entry.heritageIcon}
                                            className="w-8 h-8"
                                          />
                                        </div>
                                        <div className="min-w-0">
                                          <p className="font-editorial text-base font-bold text-[#1C1917] dark:text-[#F4F1EA] truncate">
                                            {entry.displayName}
                                            {isSelf && (
                                              <span className="ms-1.5 text-[10px] font-semibold text-[#6e262c] dark:text-[#F4A6AD]">
                                                ({isAr ? 'أنت' : 'You'})
                                              </span>
                                            )}
                                          </p>
                                          <p className="text-[11px] font-medium text-[#57534E] dark:text-[#CBD5E1] truncate">
                                            {getSchoolLevelLabel(entry.schoolLevel, isAr)} ·{' '}
                                            <span className="font-mono font-bold text-[#9C6631] dark:text-[#D4A36A]">
                                              {entry.ambassadorId}
                                            </span>
                                          </p>
                                        </div>
                                      </div>
                                    </div>
                                  );
                                })}
                              </div>
                            </div>
                          );
                        })}

                      {podiumTiers.some((tier) => tier.rank === 2 || tier.rank === 3) && (
                        <div
                          className={`grid grid-cols-1 ${
                            podiumTiers.filter((t) => t.rank === 2 || t.rank === 3).length > 1
                              ? 'md:grid-cols-2'
                              : ''
                          } gap-3`}
                        >
                          {podiumTiers
                            .filter((tier) => tier.rank === 2 || tier.rank === 3)
                            .map((tier) => {
                              const isSecond = tier.rank === 2;
                              const isTied = tier.entries.length > 1;
                              const sharedCoins = tier.entries[0]?.ambassador.coins ?? 0;
                              return (
                                <div
                                  key={`podium-tier-${tier.rank}`}
                                  className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-3.5 space-y-2.5"
                                >
                                  <div className="flex flex-wrap items-center justify-between gap-2">
                                    <span
                                      className={`inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                                        isSecond
                                          ? 'bg-[#CBD5E1] text-[#1C1917]'
                                          : 'bg-[#A64B2A] text-white'
                                      }`}
                                    >
                                      <Award className="w-3 h-3 shrink-0" />
                                      <span>
                                        {isSecond
                                          ? isTied
                                            ? isAr
                                              ? `#٢ · المركز الثاني مكرر (${tier.entries.length})`
                                              : `#2 · Tied 2nd Place (${tier.entries.length})`
                                            : isAr
                                              ? '#٢ · المركز الثاني'
                                              : '#2 · 2nd Place'
                                          : isTied
                                            ? isAr
                                              ? `#٣ · المركز الثالث مكرر (${tier.entries.length})`
                                              : `#3 · Tied 3rd Place (${tier.entries.length})`
                                            : isAr
                                              ? '#٣ · المركز الثالث'
                                              : '#3 · 3rd Place'}
                                      </span>
                                    </span>

                                    <div className="flex items-center gap-1 text-xs font-bold tabular-nums text-[#7A1C24] dark:text-[#E2858D]">
                                      <RamsaCoinEmblem className="w-4 h-4" />
                                      <span>{sharedCoins.toLocaleString()}</span>
                                    </div>
                                  </div>

                                  <div className="space-y-2">
                                    {tier.entries.map(({ ambassador: entry }) => {
                                      const isSelf =
                                        liveSignedInAmbassador?.ambassadorId === entry.ambassadorId;
                                      return (
                                        <div
                                          key={entry.ambassadorId}
                                          className="flex items-center justify-between gap-2.5 rounded-lg bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] px-3 py-2"
                                        >
                                          <div className="flex items-center gap-2.5 min-w-0">
                                            <div className="w-8 h-8 rounded-lg bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#2C3A4A] flex items-center justify-center shrink-0">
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
                                                <span className="font-mono">{entry.ambassadorId}</span>
                                              </p>
                                            </div>
                                          </div>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              );
                            })}
                        </div>
                      )}
                    </div>
                  )}

                  {/* Full Ranked Leaderboard List (Standard Competition Ranking: 1, 1, 3) */}
                  <ul className="space-y-2">
                    {rankedLeaderboard.map(({ ambassador: entry, rank }) => {
                      const isSelf =
                        liveSignedInAmbassador?.ambassadorId === entry.ambassadorId;
                      const isTiedRank = (rankCounts[rank] ?? 0) > 1;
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
                                rank === 1
                                  ? 'bg-[#D4A36A] text-[#1C1917]'
                                  : rank === 2
                                    ? 'bg-[#CBD5E1] text-[#1C1917]'
                                    : rank === 3
                                      ? 'bg-[#A64B2A] text-white'
                                      : 'bg-[#EAE5DD] dark:bg-[#1C2632] text-[#57534E] dark:text-[#CBD5E1]'
                              }`}
                            >
                              {rank}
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
                                {isTiedRank && (
                                  <span className="ms-1.5 text-[10px] font-semibold text-[#9C6631] dark:text-[#D4A36A]">
                                    {isAr ? '(مكرر)' : '(Tied)'}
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
                            <span className="text-xs sm:text-sm font-bold tabular-nums text-[#6e262c] dark:text-[#F4F1EA]">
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

          <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 flex items-start gap-2.5 text-xs text-[#57534E] dark:text-[#CBD5E1] mt-4">
            <Compass className="w-4 h-4 text-[#1E4632] dark:text-[#7CD4A6] shrink-0 mt-0.5" />
            <p className="leading-relaxed">
              {isAr
                ? 'جميع أنشطة سفراء التراث منظمة وآمنة ومرتبطة مباشرة بكتالوج التراث الإماراتي الموثق في الظفرة.'
                : 'All Ramsa Youth missions are structured, guided heritage activities verified against Al Dhafra’s official craft catalog.'}
            </p>
          </div>
          </ScrollReveal>
        </div>
      </div>

      {/* Dedicated Volunteering Hours & Certificate Section (10-Hour Minimum) */}
      <div id="volunteering-section" className="scroll-mt-28 sm:scroll-mt-32">
        <ScrollReveal>
        <section
          id="youth-volunteering-studio"
          aria-label={isAr ? 'ساعات التطوع وشهادة سفراء رمسة' : 'Volunteering Hours & Official Certificate'}
          className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#D4A36A]/55 dark:border-[#9C6631]/45 shadow-sm overflow-hidden"
        >
          <SaduTrimDivider compact animate={false} />

          <div className="p-5 sm:p-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-[#FAF9F6] dark:bg-[#0F1720] border-b border-[#E6E2DC] dark:border-[#24313F]">
            <div className="min-w-0 space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
                  <Clock className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isAr ? 'برنامج ساعات التطوع والشهادة' : 'VOLUNTEERING HOURS & CERTIFICATE STUDIO'}
                  </span>
                </p>
              </div>
              <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#6e262c] dark:text-[#F4A6AD]">
                {isAr
                  ? 'استبدال العملات بساعات التطوع وطلب الشهادة (١٠ ساعات)'
                  : 'Verified Volunteering Hours & Certificate (10-Hour Minimum)'}
              </h2>
              <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#CBD5E1] max-w-2xl">
                {isAr
                  ? `حوّل كل ١٬٠٠٠ عملة رمسة إلى ساعة تطوع معتمدة في ملفك، واطلب شهادتك الرسمية بمجرد إتمام ${YOUTH_CERTIFICATE_MIN_HOURS} ساعات تطوع.`
                  : `Convert 1,000 Ramsa Coins into 1 stored Volunteering Hour anytime, and unlock your official Verified Volunteering Certificate at ${YOUTH_CERTIFICATE_MIN_HOURS} hours.`}
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2 shrink-0">
              {liveSignedInAmbassador ? (
                <>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#D4A36A]/55 text-xs font-bold text-[#6e262c] dark:text-[#F4A6AD]">
                    <RamsaCoinEmblem className="w-4 h-4" />
                    <span className="tabular-nums">
                      {liveSignedInAmbassador.coins.toLocaleString()}{' '}
                      {isAr ? 'عملة متاحة' : 'Coins available'}
                    </span>
                  </span>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-[#1E4632]/12 dark:bg-[#7CD4A6]/14 border border-[#1E4632]/25 text-xs font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                    <Clock className="w-3.5 h-3.5 shrink-0" />
                    <span className="tabular-nums">
                      {liveSignedInAmbassador.volunteeringHours ?? 0}/{YOUTH_CERTIFICATE_MIN_HOURS}{' '}
                      {isAr ? 'ساعة تطوع' : 'Volunteering Hrs'}
                    </span>
                  </span>
                </>
              ) : (
                <span className="text-[11px] font-semibold px-3 py-1.5 rounded-full bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#2C3A4A] text-[#57534E] dark:text-[#9BA8B5]">
                  {isAr ? 'سجّل الدخول أعلاه لاستبدال عملاتك' : 'Sign in above to redeem & track hours'}
                </span>
              )}
            </div>
          </div>

          <div className="p-5 sm:p-6 space-y-5">
            {/* Visual Progress Bar Toward 10-Hour Verified Volunteering Certificate */}
            {(() => {
              const storedHours = liveSignedInAmbassador?.volunteeringHours ?? 0;
              const progressPct = Math.min(100, Math.round((storedHours / YOUTH_CERTIFICATE_MIN_HOURS) * 100));
              const hoursLeft = Math.max(0, YOUTH_CERTIFICATE_MIN_HOURS - storedHours);
              return (
                <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-2.5">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                    <span className="font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                      {isAr
                        ? `التقدّم نحو شهادة التطوع المعتمدة (${YOUTH_CERTIFICATE_MIN_HOURS} ساعات كحد أدنى)`
                        : `Progress Toward Official Volunteering Certificate (${YOUTH_CERTIFICATE_MIN_HOURS}-Hour Minimum)`}
                    </span>
                    <span className="font-bold tabular-nums text-[#6e262c] dark:text-[#F4A6AD]">
                      {storedHours} / {YOUTH_CERTIFICATE_MIN_HOURS} {isAr ? 'ساعة' : 'hrs'} ({progressPct}%)
                    </span>
                  </div>
                  <div className="w-full h-2.5 rounded-full bg-[#E6E2DC] dark:bg-[#24313F] overflow-hidden">
                    <div
                      className="h-full rounded-full bg-gradient-to-r from-[#6e262c] via-[#9C6631] to-[#1E4632] transition-all duration-300"
                      style={{ width: `${progressPct}%` }}
                    />
                  </div>
                  <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                    {!liveSignedInAmbassador
                      ? isAr
                        ? `تحتاج إلى ${YOUTH_CERTIFICATE_MIN_HOURS} ساعات تطوع محفوظة (أي ١٠٬٠٠٠ عملة رمسة إجمالًا) لفتح طلب الشهادة.`
                        : `Earn 1,000 Coins per Volunteering Hour and collect ${YOUTH_CERTIFICATE_MIN_HOURS} stored hours to unlock your official certificate.`
                      : hoursLeft === 0
                        ? isAr
                          ? 'مبارك! استوفيت الحد الأدنى (١٠ ساعات تطوع) ويمكنك إرسال طلب الشهادة الآن.'
                          : 'Milestone reached! You have met the 10-hour minimum and can request your Volunteering Certificate below.'
                        : isAr
                          ? `متبقٍ ${hoursLeft} ${hoursLeft === 1 ? 'ساعة' : 'ساعات'} تطوع معتمدة للوصول إلى حد الشهادة (${YOUTH_CERTIFICATE_MIN_HOURS} ساعات).`
                          : `${hoursLeft} more Volunteering ${hoursLeft === 1 ? 'Hour' : 'Hours'} needed to reach the ${YOUTH_CERTIFICATE_MIN_HOURS}-hour certificate milestone.`}
                  </p>
                </div>
              );
            })()}

            {redemptionError && (
              <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#7F1D1D] rounded-xl px-3.5 py-2.5">
                {redemptionError}
              </p>
            )}
            {redemptionSuccess && (
              <p className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/14 border border-[#1E4632]/30 rounded-xl px-3.5 py-2.5 flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0" />
                <span>{redemptionSuccess}</span>
              </p>
            )}

            {certificateError && (
              <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#7F1D1D] rounded-xl px-3.5 py-2.5">
                {certificateError}
              </p>
            )}
            {certificateSuccess && (
              <div className="rounded-xl bg-[#1E4632]/10 dark:bg-[#7CD4A6]/14 border border-[#1E4632]/30 px-4 py-3 text-xs text-[#1E4632] dark:text-[#7CD4A6] flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <p className="font-bold flex items-center gap-2">
                    <FileCheck2 className="w-4 h-4 shrink-0" />
                    <span>
                      {isAr
                        ? 'تم إصدار شهادة التطوع المعتمدة بنجاح!'
                        : 'Volunteering Certificate Issued!'}
                    </span>
                  </p>
                  <p className="opacity-90">
                    {(() => {
                      const lockedReceiptName = resolveLockedCertificateName({
                        isLocked: true,
                        lockedName:
                          lockedVolunteeringCertName || certificateSuccess.displayName,
                        candidateName: certificateSuccess.displayName,
                        fallback: defaultVolunteeringCertName,
                      });
                      return isAr
                        ? `رقم المرجع: ${certificateSuccess.id} · المستفيد: ${lockedReceiptName} · الساعات المعتمدة: ${certificateSuccess.volunteeringHours} ساعة.`
                        : `Reference ID: ${certificateSuccess.id} · Issued Hours: ${certificateSuccess.volunteeringHours} hrs · Locked recipient: ${lockedReceiptName}.`;
                    })()}
                  </p>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    setActiveIssuedCertificate(certificateSuccess);
                  }}
                  className="ramsa-btn-tactile min-h-[36px] px-3.5 py-1.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5 shrink-0 cursor-pointer"
                >
                  <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isAr ? 'عرض / تحميل الشهادة' : 'View / Download Certificate'}
                  </span>
                </button>
              </div>
            )}

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {/* Card 1: Redeem 1,000 Ramsa Coins = 1 Verified Volunteering Hour */}
              {(() => {
                const userCoins = liveSignedInAmbassador?.coins ?? 0;
                const canAfford =
                  Boolean(liveSignedInAmbassador) && userCoins >= YOUTH_VOLUNTEERING_COIN_COST;
                const missing = Math.max(0, YOUTH_VOLUNTEERING_COIN_COST - userCoins);
                const isRedeeming = redeemingOptionId === 'vol-1hr';

                return (
                  <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#D4A36A]/45 dark:border-[#24313F] p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#1E4632]/12 dark:bg-[#7CD4A6]/15 text-[#1E4632] dark:text-[#7CD4A6] text-[10px] font-bold">
                          <Clock className="w-3 h-3 shrink-0" />
                          <span>{isAr ? '+١ ساعة تطوع' : '+1 Volunteering Hour'}</span>
                        </span>
                        <span className="inline-flex items-center gap-1 text-xs font-bold text-[#6e262c] dark:text-[#F4A6AD]">
                          <RamsaCoinEmblem className="w-4 h-4" />
                          <span>
                            {YOUTH_VOLUNTEERING_COIN_COST.toLocaleString()}{' '}
                            {isAr ? 'عملة' : 'Coins'}
                          </span>
                        </span>
                      </div>

                      <h3 className="font-editorial text-base sm:text-lg font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                        {isAr
                          ? '١٬٠٠٠ عملة رمسة = ساعة تطوع معتمدة'
                          : '1,000 Ramsa Coins = 1 Volunteering Hour'}
                      </h3>
                      <p className="text-xs text-[#57534E] dark:text-[#CBD5E1] leading-relaxed">
                        {isAr
                          ? 'يخصم ١٬٠٠٠ عملة رمسة فوريًا ويضيف +١ ساعة تطوع معتمدة إلى رصيدك المحفوظ نحو حد الشهادة (١٠ ساعات).'
                          : 'Atomically deducts 1,000 Ramsa Coins and stores +1 Verified Volunteering Hour toward your 10-hour certificate minimum.'}
                      </p>
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6E2DC] dark:border-[#24313F]">
                      <span className="text-[11px] font-medium text-[#57534E] dark:text-[#9BA8B5]">
                        {!liveSignedInAmbassador
                          ? isAr
                            ? 'يتطلب تسجيل الدخول'
                            : 'Sign in required'
                          : canAfford
                            ? isAr
                              ? 'جاهز للاستبدال'
                              : 'Ready to redeem'
                            : isAr
                              ? `ينقصك ${missing.toLocaleString()} عملة`
                              : `${missing.toLocaleString()} more coins needed`}
                      </span>

                      <button
                        type="button"
                        disabled={!canAfford || redeemingOptionId !== null}
                        onClick={handleRedeemVolunteeringHours}
                        className="ramsa-btn-tactile min-h-[38px] px-4 py-1.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {isRedeeming ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <Clock className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{isAr ? 'استبدال ساعة تطوع' : 'Redeem 1 Hour'}</span>
                      </button>
                    </div>
                  </div>
                );
              })()}

              {/* Card 2: Request Volunteering Certificate (Requires 10+ Hours) */}
              {(() => {
                const storedHours = liveSignedInAmbassador?.volunteeringHours ?? 0;
                const canRequestCert =
                  Boolean(liveSignedInAmbassador) && storedHours >= YOUTH_CERTIFICATE_MIN_HOURS;
                const remainingHours = Math.max(0, YOUTH_CERTIFICATE_MIN_HOURS - storedHours);

                return (
                  <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#D4A36A]/45 dark:border-[#24313F] p-4 flex flex-col justify-between gap-3">
                    <div className="space-y-2">
                      <div className="flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#6e262c]/12 dark:bg-[#E2858D]/18 text-[#6e262c] dark:text-[#F4A6AD] text-[10px] font-bold">
                          <FileCheck2 className="w-3 h-3 shrink-0" />
                          <span>
                            {isAr
                              ? `حد أدنى ${YOUTH_CERTIFICATE_MIN_HOURS} ساعات`
                              : `Min ${YOUTH_CERTIFICATE_MIN_HOURS} Hours`}
                          </span>
                        </span>
                        <span className="text-xs font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
                          {storedHours}/{YOUTH_CERTIFICATE_MIN_HOURS}{' '}
                          {isAr ? 'ساعة محفوظة' : 'hrs stored'}
                        </span>
                      </div>

                      <h3 className="font-editorial text-base sm:text-lg font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                        {isAr
                          ? 'شهادة التطوع التراثي المعتمدة'
                          : 'Verified Volunteering Certificate'}
                      </h3>
                      <p className="text-xs text-[#57534E] dark:text-[#CBD5E1] leading-relaxed">
                        {isAr
                          ? `عند وصولك إلى ${YOUTH_CERTIFICATE_MIN_HOURS} ساعات تطوع معتمدة على الأقل في ملفك، تُصدر شهادتك الرسمية فورًا باسمك المثبّت نهائيًا للعرض أو التحميل أو الطباعة.`
                          : `Once you reach at least ${YOUTH_CERTIFICATE_MIN_HOURS} stored Volunteering Hours, your official certificate is issued immediately with your locked name ready to view, download, or print.`}
                      </p>

                      {liveSignedInAmbassador && (
                        <div className="pt-1.5 space-y-1">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <label
                              htmlFor="ramsa-volunteering-certificate-name"
                              className="block text-[11px] font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
                            >
                              {isAr
                                ? 'الاسم الظاهر على الشهادة'
                                : 'Display Name on Certificate'}
                            </label>
                            {isVolunteeringCertNameLocked && (
                              <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                                <Lock className="w-3 h-3 shrink-0" />
                                <span>
                                  {isAr
                                    ? 'الاسم مثبّت نهائيًا'
                                    : 'Name Permanently Locked'}
                                </span>
                              </span>
                            )}
                          </div>
                          <input
                            id="ramsa-volunteering-certificate-name"
                            type="text"
                            maxLength={CERTIFICATE_NAME_MAX_LENGTH}
                            value={
                              isVolunteeringCertNameLocked
                                ? resolvedVolunteeringCertName
                                : certNameInput
                            }
                            readOnly={isVolunteeringCertNameLocked}
                            disabled={
                              isVolunteeringCertNameLocked || requestingCertificate
                            }
                            onChange={(e) => {
                              if (isVolunteeringCertNameLocked) return;
                              setCertNameInput(e.target.value);
                              setCertificateError(null);
                            }}
                            placeholder={defaultVolunteeringCertName}
                            className={`w-full min-h-[38px] px-3 py-1.5 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-medium text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#D4A36A] ${
                              isVolunteeringCertNameLocked
                                ? 'opacity-80 cursor-not-allowed bg-[#F4F1EA]/70 dark:bg-[#0B1117]/60'
                                : ''
                            }`}
                          />
                          <p className="text-[10px] text-[#9C6631] dark:text-[#D4A36A] leading-relaxed">
                            {isVolunteeringCertNameLocked
                              ? isAr
                                ? 'ملاحظة: تم تثبيت اسمك على الشهادة وحفظه بشكل دائم ولا يمكن تعديله مرة أخرى.'
                                : 'Note: Your certificate display name has been confirmed and permanently locked.'
                              : isAr
                                ? 'ملاحظة: يمكنك تعديل الاسم على الشهادة مرة واحدة فقط. يرجى التأكد من صحة الكتابة قبل التأكيد.'
                                : 'Note: You can set your certificate name only once—please verify spelling before confirming.'}
                          </p>
                        </div>
                      )}
                    </div>

                    <div className="flex items-center justify-between gap-2 pt-2 border-t border-[#E6E2DC] dark:border-[#24313F]">
                      <span className="text-[11px] font-medium text-[#57534E] dark:text-[#9BA8B5]">
                        {!liveSignedInAmbassador
                          ? isAr
                            ? 'يتطلب تسجيل الدخول'
                            : 'Sign in required'
                          : isCurrentCertTierIssued
                            ? isAr
                              ? `تم الإصدار (${storedHours} ساعة · للعرض فقط)`
                              : `Issued (${storedHours} hrs · view-only)`
                            : canRequestCert
                              ? isAr
                                ? `مؤهل (${storedHours} ساعة)`
                                : `Eligible (${storedHours} hrs)`
                              : isAr
                                ? `يتطلب ${YOUTH_CERTIFICATE_MIN_HOURS} ساعات (متبقٍ ${remainingHours})`
                                : `Requires ${YOUTH_CERTIFICATE_MIN_HOURS} hrs (${remainingHours} more needed)`}
                      </span>

                      <button
                        type="button"
                        disabled={!canRequestCert || isCurrentCertTierIssued || requestingCertificate}
                        onClick={handleRequestVolunteeringCertificate}
                        className="ramsa-btn-tactile min-h-[38px] px-4 py-1.5 rounded-xl bg-[#6e262c] hover:bg-[#5c1e24] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-45 cursor-pointer disabled:cursor-not-allowed"
                      >
                        {requestingCertificate ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : isCurrentCertTierIssued ? (
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        ) : (
                          <FileCheck2 className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>
                          {isCurrentCertTierIssued
                            ? isAr
                              ? 'تم الإصدار'
                              : 'Issued (View Only)'
                            : isAr
                              ? 'إصدار شهادة التطوع'
                              : 'Issue Volunteering Certificate'}
                        </span>
                      </button>
                    </div>
                  </div>
                );
              })()}
            </div>

            {/* Signed-in Ambassador's Logged Volunteering Credits & Certificate Requests */}
            {liveSignedInAmbassador &&
              (certificateRequests.length > 0 || redemptions.length > 0) && (
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-3 border-t border-[#E6E2DC] dark:border-[#24313F]">
                  {redemptions.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#57534E] dark:text-[#9BA8B5]">
                        {isAr
                          ? 'سجل ساعات التطوع المسجلة'
                          : 'LOGGED VOLUNTEERING REDEMPTIONS'}
                      </p>
                      <div className="space-y-1.5">
                        {redemptions.slice(0, 5).map((rec) => (
                          <div
                            key={rec.id}
                            className="rounded-lg bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                          >
                            <div className="flex items-center gap-2 min-w-0">
                              <CheckCircle2 className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                              <span className="font-semibold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                                {rec.rewardTitle}
                              </span>
                            </div>
                            <div className="flex items-center gap-2 shrink-0 text-[11px]">
                              <span className="font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                                +{rec.hoursCredited}{' '}
                                {isAr ? 'س' : rec.hoursCredited === 1 ? 'hr' : 'hrs'}
                              </span>
                              <span className="text-[#57534E] dark:text-[#9BA8B5]">
                                (-{rec.coinsSpent.toLocaleString()} {isAr ? 'عملة' : 'coins'})
                              </span>
                            </div>
                          </div>
                        ))}
                      </div>
                    </div>
                  )}

                  {certificateRequests.length > 0 && (
                    <div className="space-y-2">
                      <p className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#57534E] dark:text-[#9BA8B5]">
                        {isAr
                          ? 'شهادات التطوع الصادرة'
                          : 'SUBMITTED CERTIFICATE REQUESTS'}
                      </p>
                      <div className="space-y-1.5">
                        {certificateRequests.slice(0, 5).map((req) => {
                          const lockedName = resolveLockedCertificateName({
                            isLocked: true,
                            lockedName: lockedVolunteeringCertName || req.displayName,
                            candidateName: req.displayName,
                            fallback: defaultVolunteeringCertName,
                          });
                          return (
                            <div
                              key={req.id}
                              className="rounded-lg bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#E6E2DC] dark:border-[#24313F] px-3 py-2 flex flex-wrap items-center justify-between gap-2 text-xs"
                            >
                              <div className="flex flex-wrap items-center gap-2 min-w-0">
                                <FileCheck2 className="w-3.5 h-3.5 text-[#6e262c] dark:text-[#F4A6AD] shrink-0" />
                                <span className="font-semibold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                                  {req.volunteeringHours}{' '}
                                  {isAr
                                    ? 'ساعة تطوع'
                                    : req.volunteeringHours === 1
                                      ? 'Volunteering Hr'
                                      : 'Volunteering Hrs'}
                                </span>
                                <span
                                  className="inline-flex items-center gap-1 text-[11px] text-[#57534E] dark:text-[#9BA8B5] truncate"
                                  title={lockedName}
                                >
                                  <Lock className="w-2.5 h-2.5 shrink-0 text-[#1E4632] dark:text-[#7CD4A6]" />
                                  <span className="truncate">{lockedName}</span>
                                </span>
                                <button
                                  type="button"
                                  onClick={() => {
                                    onPlayClick();
                                    setActiveIssuedCertificate(req);
                                  }}
                                  className="ramsa-btn-tactile px-2.5 py-1 rounded-lg bg-[#1E4632] dark:bg-[#266346] text-white text-[10px] font-semibold inline-flex items-center gap-1 hover:opacity-95 cursor-pointer shrink-0"
                                >
                                  <FileCheck2 className="w-3 h-3 shrink-0" />
                                  <span>
                                    {isAr
                                      ? 'عرض / تحميل الشهادة'
                                      : 'View / Download Certificate'}
                                  </span>
                                </button>
                              </div>
                              <span className="px-2 py-0.5 rounded-full bg-[#1E4632]/12 dark:bg-[#7CD4A6]/15 text-[#1E4632] dark:text-[#7CD4A6] text-[10px] font-bold">
                                {isAr ? 'تم الإصدار' : 'Issued'}
                              </span>
                            </div>
                          );
                        })}
                      </div>
                    </div>
                  )}
                </div>
              )}
          </div>

          <SaduTrimDivider compact animate={false} />
        </section>
      </ScrollReveal>
      </div>

      {/* Dedicated Community & Partner Perks Roadmap Section */}
      <div id="perks-roadmap-section" className="scroll-mt-28 sm:scroll-mt-32">
        <ScrollReveal>
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm overflow-hidden">
          <div className="p-5 sm:p-6 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
                  <Gift className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {isAr ? 'مزايا الشركاء والمجتمع' : 'COMMUNITY & PARTNER PERKS ROADMAP'}
                  </span>
                </p>
                <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#6e262c] dark:text-[#F4A6AD]">
                  {isAr
                    ? 'قسائم السوق وورش العمل التراثية (قريبًا)'
                    : 'Local Souq Coupons, Workshop Passes & Sponsor Perks'}
                </h2>
              </div>
            </div>

            {/* Transparent Monetary Policy Notice */}
            <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#D4A36A]/45 px-4 py-3 flex items-start gap-2.5 text-xs text-[#57534E] dark:text-[#CBD5E1]">
              <Info className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0 mt-0.5" />
              <p className="leading-relaxed">
                {isAr
                  ? `ملاحظة شفافة: المكافآت النقدية أو المالية غير متاحة حاليًا. يمكنك استبدال عملات رمسة الآن بساعات تطوع معتمدة (١٬٠٠٠ عملة = ١ ساعة) وصولًا إلى شهادة التطوع الرسمية (${YOUTH_CERTIFICATE_MIN_HOURS} ساعات)، كما نعمل حاليًا مع شركاء الظفرة لتوفير قسائم السوق وورش العمل قريبًا.`
                  : `Transparent Notice: Monetary or cash rewards are not currently available. Coins can be redeemed today for Verified Volunteering Hours (1,000 Coins = 1 hr toward the ${YOUTH_CERTIFICATE_MIN_HOURS}-hour certificate), while local Souq partner coupons, cultural workshop passes, and sponsor recognition perks are upcoming features we are actively working toward.`}
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
              {[
                {
                  id: 'perk-souq',
                  titleEn: 'Local Souq Coupons',
                  titleAr: 'قسائم سوق الظفرة المحلي',
                  descEn:
                    'Upcoming artisan discounts & refreshments at participating Al Dhafra family maker stalls.',
                  descAr:
                    'خصومات ومزايا مستقبلية لدى الأسر المنتجة والحرفيين المشاركين في سوق الظفرة.',
                  icon: Ticket,
                },
                {
                  id: 'perk-workshop',
                  titleEn: 'Cultural Workshop Passes',
                  titleAr: 'بطاقات ورش العمل التراثية',
                  descEn:
                    'Hands-on community sessions in Al-Sadu weaving, Khoos braiding, and Emirati hospitality.',
                  descAr:
                    'دعوات لحضور ورش تطبيقية في نسج السدو وسف الخوص والضيافة الإماراتية.',
                  icon: Compass,
                },
                {
                  id: 'perk-badge',
                  titleEn: 'Sponsor Recognition Badges',
                  titleAr: 'شارات تكريم الرعاة والمجتمع',
                  descEn:
                    'Official Al Dhafra Youth Heritage Steward recognition honors backed by cultural partners.',
                  descAr:
                    'شارات تقدير رسمية لسفراء التراث بالتعاون مع الشركاء والجهات الثقافية الداعمة.',
                  icon: Award,
                },
              ].map((perk) => {
                const IconComp = perk.icon;
                return (
                  <div
                    key={perk.id}
                    className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-dashed border-[#D4A36A]/50 p-3.5 space-y-2 opacity-95"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <IconComp className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                      <span className="px-2 py-0.5 rounded-full bg-[#9C6631]/14 text-[#855220] dark:bg-[#D4A36A]/18 dark:text-[#E8BA84] text-[10px] font-bold">
                        {isAr ? 'قريبًا' : 'Coming Soon'}
                      </span>
                    </div>
                    <h3 className="text-xs sm:text-sm font-bold text-[#1C1917] dark:text-[#F4F1EA]">
                      {isAr ? perk.titleAr : perk.titleEn}
                    </h3>
                    <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                      {isAr ? perk.descAr : perk.descEn}
                    </p>
                  </div>
                );
              })}
            </div>
          </div>

          <SaduTrimDivider compact animate={false} />
        </div>
      </ScrollReveal>
      </div>

      {/* Self-Service Account Deletion Warning & Credential Confirmation Modal (Portaled above sticky header & bottom nav + Ramsa Sadu Heritage Styling) */}
      {deleteModalOpen &&
        liveSignedInAmbassador &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="presentation"
            dir={isAr ? 'rtl' : 'ltr'}
            lang={lang}
            onClick={(e) => {
              if (e.target === e.currentTarget && !deletingAccount) {
                setDeleteModalOpen(false);
              }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-xs"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="youth-delete-account-title"
              onClick={(e) => e.stopPropagation()}
              className="max-h-[82vh] overflow-y-auto w-full max-w-md overscroll-contain rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border-2 border-[#7A1C24]/50 dark:border-[#9C6631]/60 shadow-2xl text-[#1C1917] dark:text-[#EDEAE4]"
            >
              <SaduTrimDivider compact animate={false} />

              <div className="p-5 bg-[#FAF9F6] dark:bg-[#0F1720] border-b border-[#E6E2DC] dark:border-[#24313F] flex items-start justify-between gap-3">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#6e262c]/12 dark:bg-[#E2858D]/15 border border-[#6e262c]/30 dark:border-[#E2858D]/30 flex items-center justify-center shrink-0 mt-0.5">
                    <RamsaCoinEmblem className="w-6 h-6" />
                  </div>
                  <div className="min-w-0">
                    <p className="text-[10px] font-bold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                      {isAr ? 'جواز سفير رمسة · إجراء نهائي' : 'RAMSA AMBASSADOR PASS · PERMANENT ACTION'}
                    </p>
                    <h3
                      id="youth-delete-account-title"
                      className="font-editorial text-lg sm:text-xl font-bold text-[#6e262c] dark:text-[#F4A6AD] mt-0.5"
                    >
                      {isAr ? 'حذف حساب السفير' : 'Delete Ambassador Account'}
                    </h3>
                  </div>
                </div>

                <button
                  type="button"
                  disabled={deletingAccount}
                  onClick={() => setDeleteModalOpen(false)}
                  aria-label={isAr ? 'إغلاق' : 'Close dialog'}
                  className="p-1.5 rounded-lg border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FFFFFF] dark:bg-[#131B24] text-[#57534E] dark:text-[#CBD5E1] hover:border-[#6e262c] hover:text-[#6e262c] cursor-pointer"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleConfirmDeleteAccount} className="p-5 space-y-4">
                <div className="rounded-xl bg-[#6e262c]/8 dark:bg-[#7A1C24]/25 border border-[#7A1C24]/30 dark:border-[#E2858D]/30 px-3.5 py-3 flex items-start gap-2.5">
                  <AlertTriangle className="w-4 h-4 text-[#7A1C24] dark:text-[#F4A6AD] shrink-0 mt-0.5" />
                  <p className="text-xs text-[#6e262c] dark:text-[#F5EFE6] leading-relaxed font-medium">
                    {isAr
                      ? 'تحذير: سيؤدي حذف حسابك إلى إزالة ملف السفير الخاص بك، ورصيد عملات رمسة، وساعات التطوع والتقدّم غير المستبدل نهائيًا من قاعدة البيانات ولوحة الشرف. لا يمكن التراجع عن هذا الإجراء.'
                      : 'Warning: Deleting your account permanently removes your Youth Ambassador profile, Ramsa Coins balance, stored volunteering progress, and leaderboard rank. This action cannot be undone.'}
                  </p>
                </div>

                <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0E151D] border border-[#D4A36A]/45 px-3.5 py-2.5 text-xs text-[#57534E] dark:text-[#CBD5E1]">
                  {isAr
                    ? `للتأكيد، أعد إدخال معرف السفير (${liveSignedInAmbassador.ambassadorId}) أو اسم العرض (${liveSignedInAmbassador.displayName}) مع الرمز السري المكون من ٤ أرقام.`
                    : `To confirm, re-enter your Ambassador ID (${liveSignedInAmbassador.ambassadorId}) or Display Name (${liveSignedInAmbassador.displayName}) along with your 4-digit PIN.`}
                </div>

                <div className="space-y-3">
                  <div>
                    <label
                      htmlFor="youth-delete-confirm-identifier"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                    >
                      {isAr ? 'معرف السفير أو اسم العرض' : 'Ambassador ID or Display Name'}
                    </label>
                    <input
                      id="youth-delete-confirm-identifier"
                      type="text"
                      value={deleteConfirmIdentifier}
                      onChange={(e) => setDeleteConfirmIdentifier(e.target.value)}
                      placeholder={
                        isAr
                          ? `${liveSignedInAmbassador.ambassadorId} أو ${liveSignedInAmbassador.displayName}`
                          : `${liveSignedInAmbassador.ambassadorId} or ${liveSignedInAmbassador.displayName}`
                      }
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] text-sm text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#D4A36A]"
                      required
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="youth-delete-confirm-pin"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                    >
                      {isAr ? 'الرمز السري (٤ أرقام)' : '4-Digit PIN'}
                    </label>
                    <input
                      id="youth-delete-confirm-pin"
                      type="password"
                      autoComplete="one-time-code"
                      autoCapitalize="off"
                      autoCorrect="off"
                      spellCheck={false}
                      inputMode="numeric"
                      pattern="\d{4}"
                      maxLength={4}
                      value={deleteConfirmPin}
                      onChange={(e) =>
                        setDeleteConfirmPin(normalizeNumericPin(e.target.value))
                      }
                      placeholder="••••"
                      className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] text-sm tracking-[0.3em] text-[#1C1917] dark:text-[#F4F1EA] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#D4A36A]"
                      required
                    />
                  </div>
                </div>

                {deleteAccountError && (
                  <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#7F1D1D] rounded-xl px-3 py-2">
                    {deleteAccountError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E6E2DC] dark:border-[#24313F]">
                  <button
                    type="button"
                    disabled={deletingAccount}
                    onClick={() => setDeleteModalOpen(false)}
                    className="ramsa-btn-tactile min-h-[40px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#2C3A4A] bg-[#FAF9F6] dark:bg-[#0E151D] hover:border-[#9C6631] text-xs font-semibold text-[#57534E] dark:text-[#CBD5E1] cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="submit"
                    disabled={deletingAccount}
                    className="ramsa-btn-tactile min-h-[40px] px-4 py-2 rounded-xl bg-[#7A1C24] hover:bg-[#5c1e24] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                  >
                    {deletingAccount ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {deletingAccount
                        ? isAr
                          ? 'جارٍ الحذف النهائي...'
                          : 'Deleting...'
                        : isAr
                          ? 'حذف الحساب نهائيًا'
                          : 'Permanently Delete Account'}
                    </span>
                  </button>
                </div>
              </form>

              <SaduTrimDivider compact animate={false} />
            </div>
          </div>,
          document.body
        )}

      {/* Instant Issued Volunteering Certificate Modal (Reuses CulturalCertificate) */}
      {activeIssuedCertificate &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="dialog"
            aria-modal="true"
            aria-label={
              isAr
                ? 'شهادة التطوع التراثي المعتمدة'
                : 'Verified Volunteering Certificate'
            }
            onClick={(e) => {
              if (e.target === e.currentTarget) {
                setActiveIssuedCertificate(null);
              }
            }}
            className="fixed inset-0 z-[1000] bg-black/65 backdrop-blur-xs overflow-y-auto p-4 sm:p-6 flex items-start justify-center print:static print:inset-auto print:bg-transparent print:backdrop-blur-none print:p-0 print:block"
          >
            <div className="relative w-full max-w-5xl my-auto space-y-3 print:max-w-none print:my-0">
              <div className="print:hidden flex items-center justify-end">
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    setActiveIssuedCertificate(null);
                  }}
                  aria-label={isAr ? 'إغلاق الشهادة' : 'Close certificate'}
                  className="ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#1C1917] dark:text-[#F4F1EA] hover:border-[#7A1C24] dark:hover:border-[#D4A36A] inline-flex items-center gap-1.5 shadow-sm cursor-pointer"
                >
                  <X className="w-4 h-4 shrink-0" />
                  <span>{isAr ? 'إغلاق' : 'Close'}</span>
                </button>
              </div>

              <CulturalCertificate
                lang={lang}
                earnedCount={CRAFT_LIST.length}
                savedRouteIds={[]}
                savedDisplayName={resolveLockedCertificateName({
                  isLocked: true,
                  lockedName:
                    lockedVolunteeringCertName || activeIssuedCertificate.displayName,
                  candidateName: activeIssuedCertificate.displayName,
                  fallback: defaultVolunteeringCertName,
                })}
                claimedAtIso={
                  activeIssuedCertificate.lockedAt || activeIssuedCertificate.createdAt
                }
                isNameLocked={true}
                isCurrentNameSynced={true}
                hasConsent={false}
                hideRegistryConsent={true}
                volunteeringMeta={{
                  volunteeringHours: activeIssuedCertificate.volunteeringHours,
                  ambassadorId: activeIssuedCertificate.ambassadorId,
                  referenceId: activeIssuedCertificate.id,
                }}
                onPlayClick={onPlayClick}
                onSaveCertificate={async () => {}}
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
