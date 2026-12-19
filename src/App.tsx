import React, { useEffect, useRef, useState } from 'react';
import {
  Award,
  BarChart3,
  Bookmark,
  BookmarkCheck,
  Camera,
  Compass,
  Globe,
  Handshake,
  Menu,
  Moon,
  Plus,
  Send,
  ShieldCheck,
  Store,
  Sun,
  Volume2,
  VolumeX,
  Wind,
  X,
} from 'lucide-react';
import { CRAFT_LIST, CRAFT_STORIES, HERO_IMAGE_URL, PALM_LORE } from './data/heritageData';
import ramsaLogoImg from './assets/images/ramsa_logo.png';
import { preloadCraftAudioVersions } from './data/craftAudio';
import { UI_COPY, type Lang } from './i18n/translations';
import type {
  BusinessCategory,
  BusinessContactChannels,
  BusinessProduct,
  CertificateRecipient,
  CraftCursorId,
  CraftId,
  DashboardState,
  FamilyBusiness,
  IdentifyCraftResponse,
  MilestoneTier,
  PrivacyConsentMetadata,
  ScanLog,
} from './types';
import {
  hasArabicScript,
  normalizeProductUnitTranslation,
  sanitizeContactChannels,
  translateOrTransliterateText,
} from './utils/bilingualText';
import {
  formatProductsSummary,
  resolveProductDraftsWithImages,
  sanitizeBusinessProducts,
  type ProductRowDraft,
} from './utils/businessMedia';
import { playButtonClick, playConfirmationPop, playLoomTap } from './utils/soundEffects';
import { setOasisBreezeActive } from './utils/soundEffects';
import {
  fetchVerifiedMakersFromSheet,
  postToGoogleSheetWebhook,
} from './utils/sheetWebhook';
import {
  LOCAL_PROGRESS_STORAGE_KEY,
  MY_BUSINESS_SUBMISSIONS_KEY,
  SELLER_SESSION_KEY,
  buildCertificateSyncKey,
  clearSellerSession,
  getOrCreateCertificateRecordId,
  loadCachedBusinessSubmissions,
  loadCachedYouthStats,
  loadLocalUserProgress,
  loadSellerSession,
  normalizeCertificateDisplayName,
  removeCachedBusinessSubmission,
  saveCachedBusinessSubmission,
  saveCachedYouthStats,
  saveLocalUserProgress,
  type CachedBusinessSubmission,
  type LocalUserProgress,
} from './utils/localProgress';
import {
  buildCursorDataUri,
  buildCursorStyleCss,
  getCraftCursorOption,
} from './utils/craftCursors';
import {
  deleteMakerBySubmissionIdFromFirestore,
  fetchActiveYouthStatsFromServer,
  fetchCertificatesFromServer,
  fetchDashboardCountersFromServer,
  fetchRecentScansFromServer,
  fetchVerifiedMakersFromFirestore,
  incrementBadgeEarnedInFirestore,
  incrementMakerProfileViewInFirestore,
  incrementMilestoneUnlockInFirestore,
  mergeFirestoreCountersIntoDashboard,
  normalizeMakerStatKey,
  recordCertificateRecipientInFirestore,
  recordCommunitySignupInFirestore,
  recordCraftCardViewInFirestore,
  recordTraditionalCraftScanInFirestore,
  recordVerifiedMakerInFirestore,
  submitMakerUpdateInFirestore,
  subscribeToActiveYouthStats,
  subscribeToCertificates,
  subscribeToDashboardCounters,
  subscribeToRecentScans,
  subscribeToVerifiedMakers,
  updateCraftBookmarkInFirestore,
  updateRouteSaveCountInFirestore,
  type FirestoreDashboardCounters,
} from './utils/firestoreDashboard';
import {
  generateBusinessSubmissionId,
  isVerifiedFamilyBusiness,
} from './utils/businessStatus';
import {
  AlDhafraNightSky,
  DatePalmAccent,
  HeroAtmosphere,
  LiwaMorningSky,
  SaduTrimDivider,
} from './components/SaduTrimDivider';
import { AlDhafraSouqView } from './components/AlDhafraSouqView';
import { CameraScannerModal } from './components/CameraScannerModal';
import { CraftDetailPage } from './components/CraftDetailPage';
import { ExploreAlDhafra } from './components/ExploreAlDhafra';
import { HeroHeritageIllustration } from './components/HeroHeritageIllustration';
import { KeepRamsaGoingForm } from './components/KeepRamsaGoingForm';
import { LocalMakerDashboard } from './components/LocalMakerDashboard';
import { ModeratorPasscodeModal, ModeratorPortal } from './components/ModeratorPortal';
import { MyBadgesView } from './components/MyBadgesView';
import { MyDhafraRouteView } from './components/MyDhafraRouteView';
import { RamsaYouthSection } from './components/RamsaYouthSection';
import { ScrollReveal } from './components/ScrollReveal';
import { SiteFooter } from './components/SiteFooter';
import { OfflineIndicator } from './components/OfflineIndicator';
import { isNetworkOffline, useOnlineStatus } from './hooks/useOnlineStatus';

type ActiveTab =
  | 'visitor'
  | 'souq'
  | 'route'
  | 'badges'
  | 'youth'
  | 'dashboard'
  | 'moderator';

const MODERATOR_SESSION_KEY = 'ramsa_moderator_unlocked';

const HEADER_LOGO_SRC = ramsaLogoImg;
const LEGACY_FAKE_BUSINESS_IDS = new Set([
  'biz-1',
  'biz-2',
  'biz-3',
  'biz-4',
  'biz-5',
  'biz-6',
]);

const INITIAL_DASHBOARD_FALLBACK: DashboardState = {
  totalScans: 0,
  traditionalSouqScans: 0,
  traditionalCraftViews: 0,
  totalBadgesEarned: 0,
  earnedBadgeIds: [],
  savedCraftIds: [],
  craftScanCounts: {
    'al-sadu': 0,
    khoos: 0,
    'liwa-dates': 0,
    kharas: 0,
    dallah: 0,
    tallie: 0,
    bukhoor: 0,
    'al-burqa': 0,
    'al-qirba': 0,
    falconry: 0,
    mukhallat: 0,
    'al-mandoos': 0,
  },
  savedRouteIds: [],
  savedBusinessIds: [],
  routeSaveCounts: {
    'al-dhafra-fort': 0,
    'liwa-date-farms': 0,
    'sir-bani-yas': 0,
    'al-mirfa': 0,
    'dalma-island': 0,
    'madinat-zayed-souq': 0,
    'moreeb-dune': 0,
  },
  recentSignups: [],
  recentScans: [],
  familyBusinesses: [],
  makerProfileViews: 0,
  makerStats: {},
  ramsaYouthCount: 0,
  totalYouthTasksCompleted: 0,
  totalVolunteeringHours: 0,
  milestoneUnlockCounts: {
    tier4: 0,
    tier8: 0,
    tier12: 0,
  },
  certificateRecipients: [],
};

export default function App() {
  const [moderatorUnlocked, setModeratorUnlocked] = useState<boolean>(() => {
    try {
      return sessionStorage.getItem(MODERATOR_SESSION_KEY) === 'true';
    } catch {
      return false;
    }
  });
  const [moderatorModalOpen, setModeratorModalOpen] = useState(false);
  const [headerMenuOpen, setHeaderMenuOpen] = useState(false);
  const headerMenuRef = useRef<HTMLDivElement | null>(null);

  const [activeTab, setActiveTab] = useState<ActiveTab>(() => {
    try {
      const saved = sessionStorage.getItem('ramsa_active_tab');
      const isModUnlocked = sessionStorage.getItem(MODERATOR_SESSION_KEY) === 'true';
      if (saved === 'moderator' && isModUnlocked) {
        return 'moderator';
      }
      if (
        saved === 'visitor' ||
        saved === 'souq' ||
        saved === 'route' ||
        saved === 'badges' ||
        saved === 'youth' ||
        saved === 'dashboard'
      ) {
        return saved;
      }
      if (saved === 'memories') {
        return 'youth';
      }
    } catch {
      // Ignore storage read error
    }
    return 'visitor';
  });

  useEffect(() => {
    try {
      if (activeTab === 'moderator' && !moderatorUnlocked) {
        sessionStorage.setItem('ramsa_active_tab', 'visitor');
      } else {
        sessionStorage.setItem('ramsa_active_tab', activeTab);
      }
    } catch {
      // Ignore storage write error
    }
  }, [activeTab, moderatorUnlocked]);

  useEffect(() => {
    if (!headerMenuOpen) return;
    const handlePointerDown = (event: MouseEvent) => {
      if (
        headerMenuRef.current &&
        !headerMenuRef.current.contains(event.target as Node)
      ) {
        setHeaderMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setHeaderMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [headerMenuOpen]);
  const [lang, setLang] = useState<Lang>('en');
  const isOnline = useOnlineStatus();
  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);
  const [isNightMode, setIsNightMode] = useState(false);
  const [isMuted, setIsMuted] = useState(false);
  const [scannerOpen, setScannerOpen] = useState(false);
  const [familyFormOpenSignal, setFamilyFormOpenSignal] = useState(0);
  const [sellerPanelOpenSignal, setSellerPanelOpenSignal] = useState(0);
  const [highlightFamilySection, setHighlightFamilySection] = useState(false);

  // Daytime interactive oasis breeze & palm lore state
  const [breezeActive, setBreezeActive] = useState(false);
  const [palmLoreIdx, setPalmLoreIdx] = useState(0);

  // Dedicated custom craft page view when a craft is clicked or scanned
  const [activeCraftId, setActiveCraftId] = useState<CraftId | null>(null);
  const [scanMethod, setScanMethod] = useState<'camera' | 'simulation'>('simulation');
  const [observedDetails, setObservedDetails] = useState<string | undefined>(undefined);

  const initialLocalProgress = useRef<LocalUserProgress | null>(loadLocalUserProgress());

  const [dashboard, setDashboard] = useState<DashboardState>(() => {
    const local = initialLocalProgress.current;
    if (!local) return INITIAL_DASHBOARD_FALLBACK;
    return {
      ...INITIAL_DASHBOARD_FALLBACK,
      earnedBadgeIds: local.earnedBadgeIds,
      savedCraftIds: local.savedCraftIds,
      savedRouteIds: local.savedRouteIds,
      savedBusinessIds: local.savedBusinessIds || [],
      totalBadgesEarned: Math.max(
        INITIAL_DASHBOARD_FALLBACK.totalBadgesEarned,
        local.earnedBadgeIds.length
      ),
    };
  });
  const [sheetVerifiedMakers, setSheetVerifiedMakers] = useState<FamilyBusiness[]>([]);
  const [firestoreVerifiedMakers, setFirestoreVerifiedMakers] = useState<FamilyBusiness[]>([]);
  const [localDeletedBusinessKeys, setLocalDeletedBusinessKeys] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('ramsa_deleted_business_keys');
      const parsed = raw ? (JSON.parse(raw) as unknown) : [];
      return Array.isArray(parsed)
        ? parsed.filter((item): item is string => typeof item === 'string')
        : [];
    } catch {
      return [];
    }
  });
  const [firestoreCounters, setFirestoreCounters] = useState<FirestoreDashboardCounters | null>(
    null
  );
  const [activeYouthAmbassadorsCount, setActiveYouthAmbassadorsCount] = useState<number | null>(
    () => loadCachedYouthStats()?.activeCount ?? null
  );
  const [totalYouthTasksCompleted, setTotalYouthTasksCompleted] = useState<number | null>(
    () => loadCachedYouthStats()?.totalTasksCompleted ?? null
  );
  const [totalVolunteeringHours, setTotalVolunteeringHours] = useState<number | null>(
    () => loadCachedYouthStats()?.totalVolunteeringHours ?? null
  );
  const [liveScans, setLiveScans] = useState<ScanLog[] | null>(null);
  const [liveCertificates, setLiveCertificates] = useState<CertificateRecipient[] | null>(null);
  const [certificateDisplayName, setCertificateDisplayName] = useState<string | undefined>(
    () => initialLocalProgress.current?.certificateDisplayName
  );
  const [certificateClaimedAt, setCertificateClaimedAt] = useState<string | undefined>(
    () => initialLocalProgress.current?.certificateClaimedAt
  );
  const [certificateNameLocked, setCertificateNameLocked] = useState<boolean>(() =>
    Boolean(
      initialLocalProgress.current?.certificateNameLocked ||
        initialLocalProgress.current?.lastSyncedCertificateKey
    )
  );
  const [certificateConsentAgreed, setCertificateConsentAgreed] = useState<boolean>(() =>
    Boolean(
      initialLocalProgress.current?.certificateConsentAgreed ||
        initialLocalProgress.current?.certificateNameLocked ||
        initialLocalProgress.current?.lastSyncedCertificateKey
    )
  );
  const [lastSyncedCertKey, setLastSyncedCertKey] = useState<string | undefined>(
    () => initialLocalProgress.current?.lastSyncedCertificateKey
  );
  const [activeCraftCursor, setActiveCraftCursor] = useState<CraftCursorId>(
    () => initialLocalProgress.current?.craftCursor || 'default'
  );
  const [postcardCraftId, setPostcardCraftId] = useState<CraftId>('al-sadu');
  const [exploredCraftIds, setExploredCraftIds] = useState<CraftId[]>(
    () => initialLocalProgress.current?.exploredCraftIds ?? []
  );
  const [souqFocusedCraftId, setSouqFocusedCraftId] = useState<CraftId | null>(null);
  const [lastSubmittedBusinessId, setLastSubmittedBusinessId] = useState<string | undefined>(
    undefined
  );
  const [cachedBusinessSubmissions, setCachedBusinessSubmissions] = useState<
    CachedBusinessSubmission[]
  >(() => loadCachedBusinessSubmissions());
  const [supersededSheetKeys, setSupersededSheetKeys] = useState<string[]>([]);
  const [supersededSheetSubIds, setSupersededSheetSubIds] = useState<string[]>([]);

  const dashboardRef = useRef<DashboardState>(dashboard);
  dashboardRef.current = dashboard;
  const pendingRouteWritesRef = useRef(0);
  const pendingViewScanWritesRef = useRef(0);

  const applyServerStatePreservingLocal = (
    serverState: DashboardState,
    prevState?: DashboardState
  ): DashboardState => {
    const local = initialLocalProgress.current;
    const preservedTelemetry = {
      traditionalSouqScans:
        prevState?.traditionalSouqScans ?? serverState.traditionalSouqScans ?? 0,
      traditionalCraftViews:
        prevState?.traditionalCraftViews ?? serverState.traditionalCraftViews ?? 0,
      makerProfileViews: prevState?.makerProfileViews ?? serverState.makerProfileViews ?? 0,
      makerStats: prevState?.makerStats ?? serverState.makerStats ?? {},
      routeSaveCounts: prevState?.routeSaveCounts ?? serverState.routeSaveCounts,
      craftScanCounts: prevState?.craftScanCounts ?? serverState.craftScanCounts,
    };

    if (local) {
      return {
        ...serverState,
        ...preservedTelemetry,
        earnedBadgeIds: local.earnedBadgeIds,
        savedCraftIds: local.savedCraftIds,
        savedRouteIds: local.savedRouteIds,
        savedBusinessIds: local.savedBusinessIds || [],
        totalBadgesEarned: Math.max(
          serverState.totalBadgesEarned,
          local.earnedBadgeIds.length
        ),
      };
    }

    return {
      ...serverState,
      ...preservedTelemetry,
      earnedBadgeIds: [],
      savedCraftIds: [],
      savedRouteIds: [],
      savedBusinessIds: [],
      totalBadgesEarned: 0,
    };
  };

  const persistLocalProgressUpdate = (nextProgress: LocalUserProgress) => {
    const merged: LocalUserProgress = {
      ...initialLocalProgress.current,
      ...nextProgress,
    };
    initialLocalProgress.current = merged;
    saveLocalUserProgress(merged);
  };

  const handleExploreCraftInSouq = (craftId: CraftId) => {
    setExploredCraftIds((prev) => {
      if (prev.includes(craftId)) return prev;
      const next = [...prev, craftId];
      const existingLocal = initialLocalProgress.current;
      persistLocalProgressUpdate({
        earnedBadgeIds: existingLocal?.earnedBadgeIds ?? dashboard.earnedBadgeIds,
        savedCraftIds: existingLocal?.savedCraftIds ?? dashboard.savedCraftIds,
        savedRouteIds: existingLocal?.savedRouteIds ?? dashboard.savedRouteIds,
        savedBusinessIds: existingLocal?.savedBusinessIds ?? dashboard.savedBusinessIds,
        exploredCraftIds: next,
      });
      return next;
    });
  };

  const syncNewlyUnlockedMilestones = (nextEarnedIds: CraftId[]) => {
    const existingLocal = initialLocalProgress.current;
    const prevUnlocked = new Set<MilestoneTier>(existingLocal?.unlockedMilestones || []);
    const newlyUnlocked: MilestoneTier[] = [];
    for (const tier of [4, 8, 12] as MilestoneTier[]) {
      if (nextEarnedIds.length >= tier && !prevUnlocked.has(tier)) {
        prevUnlocked.add(tier);
        newlyUnlocked.push(tier);
      }
    }
    if (newlyUnlocked.length > 0) {
      const nextUnlockedList = Array.from(prevUnlocked).sort((a, b) => a - b);
      const claimedAt =
        prevUnlocked.has(12) && !existingLocal?.certificateClaimedAt
          ? new Date().toISOString()
          : existingLocal?.certificateClaimedAt;

      if (claimedAt && !certificateClaimedAt) {
        setCertificateClaimedAt(claimedAt);
      }

      persistLocalProgressUpdate({
        earnedBadgeIds: nextEarnedIds,
        savedCraftIds: existingLocal?.savedCraftIds ?? dashboard.savedCraftIds,
        savedRouteIds: existingLocal?.savedRouteIds ?? dashboard.savedRouteIds,
        savedBusinessIds: existingLocal?.savedBusinessIds ?? dashboard.savedBusinessIds,
        unlockedMilestones: nextUnlockedList,
        ...(claimedAt ? { certificateClaimedAt: claimedAt } : {}),
      });

      for (const tier of newlyUnlocked) {
        void incrementMilestoneUnlockInFirestore(tier);
      }
    }
  };

  const copy = UI_COPY[lang];

  useEffect(() => {
    const root = document.documentElement;
    if (isNightMode) {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [isNightMode]);

  useEffect(() => {
    setOasisBreezeActive(breezeActive, isMuted);
    return () => {
      setOasisBreezeActive(false, true);
    };
  }, [breezeActive, isMuted]);

  const earnedBadgeCount = CRAFT_LIST.filter((c) => dashboard.earnedBadgeIds.includes(c.id)).length;
  const effectiveCraftCursor: CraftCursorId =
    earnedBadgeCount >= 4 ? activeCraftCursor : 'default';

  useEffect(() => {
    const root = document.documentElement;
    const styleId = 'ramsa-craft-cursor-style';
    let styleEl = document.getElementById(styleId) as HTMLStyleElement | null;

    if (effectiveCraftCursor === 'default') {
      root.removeAttribute('data-craft-cursor');
      if (styleEl) {
        styleEl.textContent = '';
      }
      return;
    }

    root.setAttribute('data-craft-cursor', effectiveCraftCursor);
    if (!styleEl) {
      styleEl = document.createElement('style');
      styleEl.id = styleId;
      document.head.appendChild(styleEl);
    }
    styleEl.textContent = buildCursorStyleCss(effectiveCraftCursor);

    return () => {
      root.removeAttribute('data-craft-cursor');
      const existingStyle = document.getElementById(styleId);
      if (existingStyle) {
        existingStyle.textContent = '';
      }
    };
  }, [effectiveCraftCursor]);

  const fetchDashboardState = async () => {
    if (isNetworkOffline()) return;
    try {
      const [
        stateRes,
        sheetMakers,
        firestoreMakers,
        liveCounters,
        fetchedScans,
        fetchedCertificates,
        fetchedYouthStats,
      ] = await Promise.all([
        fetch('/api/state').catch(() => null),
        fetchVerifiedMakersFromSheet(),
        fetchVerifiedMakersFromFirestore(),
        fetchDashboardCountersFromServer(),
        fetchRecentScansFromServer(),
        fetchCertificatesFromServer(),
        fetchActiveYouthStatsFromServer(),
      ]);
      if (stateRes && stateRes.ok) {
        const data = (await stateRes.json().catch(() => null)) as DashboardState | null;
        if (data) {
          setDashboard((prev) => applyServerStatePreservingLocal(data, prev));
        }
      }
      if (liveCounters) {
        setFirestoreCounters((prev) => {
          if (!prev) return liveCounters;
          return {
            ...liveCounters,
            ...(pendingRouteWritesRef.current > 0 ? { routeSaveCounts: prev.routeSaveCounts } : {}),
            ...(pendingViewScanWritesRef.current > 0
              ? {
                  traditionalSouqScans: prev.traditionalSouqScans,
                  traditionalCraftViews: prev.traditionalCraftViews,
                  craftScanCounts: prev.craftScanCounts,
                }
              : {}),
          };
        });
      }
      if (fetchedScans) {
        setLiveScans(fetchedScans);
      }
      if (fetchedCertificates) {
        setLiveCertificates(fetchedCertificates);
      }
      if (fetchedYouthStats) {
        const nextCount = Math.max(0, fetchedYouthStats.activeCount);
        const nextTasks = Math.max(0, fetchedYouthStats.totalTasksCompleted);
        const nextHours = Math.max(0, fetchedYouthStats.totalVolunteeringHours);
        setActiveYouthAmbassadorsCount(nextCount);
        setTotalYouthTasksCompleted(nextTasks);
        setTotalVolunteeringHours(nextHours);
        saveCachedYouthStats({
          activeCount: nextCount,
          totalTasksCompleted: nextTasks,
          totalVolunteeringHours: nextHours,
        });
      }
      if (sheetMakers !== null) {
        setSheetVerifiedMakers(sheetMakers);
      }
      if (firestoreMakers !== null) {
        setFirestoreVerifiedMakers(firestoreMakers);
      }
    } catch {
      // Non-blocking
    }
  };

  useEffect(() => {
    if (initialLocalProgress.current?.earnedBadgeIds?.length) {
      syncNewlyUnlockedMilestones(initialLocalProgress.current.earnedBadgeIds);
    }
  }, []);

  useEffect(() => {
    if (!isOnline) {
      return;
    }
    void preloadCraftAudioVersions();
    void fetchDashboardState();
    const unsubscribeFirestore = subscribeToDashboardCounters((counters) => {
      setFirestoreCounters((prev) => {
        if (!prev) return counters;
        return {
          ...counters,
          ...(pendingRouteWritesRef.current > 0 ? { routeSaveCounts: prev.routeSaveCounts } : {}),
          ...(pendingViewScanWritesRef.current > 0
            ? {
                traditionalSouqScans: prev.traditionalSouqScans,
                traditionalCraftViews: prev.traditionalCraftViews,
                craftScanCounts: prev.craftScanCounts,
              }
            : {}),
        };
      });
    });
    const unsubscribeScans = subscribeToRecentScans((scans) => {
      setLiveScans(scans);
    });
    const unsubscribeMakers = subscribeToVerifiedMakers((makers) => {
      setFirestoreVerifiedMakers(makers);
    });
    const unsubscribeCertificates = subscribeToCertificates((certificates) => {
      setLiveCertificates(certificates);
    });
    const unsubscribeYouthStats = subscribeToActiveYouthStats(
      (stats) => {
        const nextCount = Math.max(0, stats.activeCount);
        const nextTasks = Math.max(0, stats.totalTasksCompleted);
        const nextHours = Math.max(0, stats.totalVolunteeringHours);
        setActiveYouthAmbassadorsCount(nextCount);
        setTotalYouthTasksCompleted(nextTasks);
        setTotalVolunteeringHours(nextHours);
        saveCachedYouthStats({
          activeCount: nextCount,
          totalTasksCompleted: nextTasks,
          totalVolunteeringHours: nextHours,
        });
      },
      () => {
        // Keep last known live or cached Youth stats on listener error
      }
    );
    return () => {
      unsubscribeFirestore();
      unsubscribeScans();
      unsubscribeMakers();
      unsubscribeCertificates();
      unsubscribeYouthStats();
    };
  }, [isOnline]);

  useEffect(() => {
    const handleStorageSync = (event: StorageEvent) => {
      if (event.key === MY_BUSINESS_SUBMISSIONS_KEY) {
        setCachedBusinessSubmissions(loadCachedBusinessSubmissions());
        return;
      }
      if (event.key === SELLER_SESSION_KEY && !event.newValue) {
        setLastSubmittedBusinessId(undefined);
        return;
      }
      if (event.key !== LOCAL_PROGRESS_STORAGE_KEY) return;
      const synced = loadLocalUserProgress();
      if (!synced) return;
      initialLocalProgress.current = synced;
      setDashboard((prev) => ({
        ...prev,
        earnedBadgeIds: synced.earnedBadgeIds,
        savedCraftIds: synced.savedCraftIds,
        savedRouteIds: synced.savedRouteIds,
        savedBusinessIds: synced.savedBusinessIds || [],
      }));
      setCertificateDisplayName(synced.certificateDisplayName);
      setCertificateClaimedAt(synced.certificateClaimedAt);
      setCertificateNameLocked(
        Boolean(synced.certificateNameLocked || synced.lastSyncedCertificateKey)
      );
      setLastSyncedCertKey(synced.lastSyncedCertificateKey);
      setActiveCraftCursor(synced.craftCursor || 'default');
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  const handleClickSound = () => {
    playButtonClick(isMuted);
  };

  const keepRamsaTimerRef = useRef<number | null>(null);
  const familyHighlightTimerRef = useRef<number | null>(null);

  const clearKeepRamsaTimer = () => {
    if (keepRamsaTimerRef.current !== null) {
      window.clearTimeout(keepRamsaTimerRef.current);
      keepRamsaTimerRef.current = null;
    }
  };

  useEffect(() => {
    return () => {
      if (keepRamsaTimerRef.current !== null) {
        window.clearTimeout(keepRamsaTimerRef.current);
      }
      if (familyHighlightTimerRef.current !== null) {
        window.clearTimeout(familyHighlightTimerRef.current);
      }
    };
  }, []);

  const openCustomCraftPage = (
    craftId: CraftId,
    method: 'camera' | 'simulation',
    details?: string
  ) => {
    clearKeepRamsaTimer();
    setScannerOpen(false);
    setActiveTab('visitor');
    setActiveCraftId(craftId);
    setScanMethod(method);
    setObservedDetails(details);
    window.scrollTo(0, 0);
  };

  const handleSelectCraft = async (craftId: CraftId) => {
    handleClickSound();
    openCustomCraftPage(craftId, 'simulation');

    const craftStory = CRAFT_STORIES[craftId];
    const craftTitle = craftStory?.title || craftId;

    setDashboard((prev) => ({
      ...prev,
      traditionalCraftViews: (prev.traditionalCraftViews ?? 0) + 1,
      craftScanCounts: {
        ...prev.craftScanCounts,
        [craftId]: (prev.craftScanCounts[craftId] || 0) + 1,
      },
      recentScans: [
        {
          id: `scan-local-${Date.now()}`,
          craftId,
          craftTitle,
          method: 'simulation' as const,
          observedDetails: 'Interactive souq craft story explored',
          createdAt: new Date().toISOString(),
        },
        ...prev.recentScans,
      ].slice(0, 15),
    }));

    setFirestoreCounters((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        traditionalCraftViews: prev.traditionalCraftViews + 1,
        craftScanCounts: {
          ...prev.craftScanCounts,
          [craftId]: (prev.craftScanCounts[craftId] || 0) + 1,
        },
      };
    });

    if (isNetworkOffline()) {
      return;
    }

    pendingViewScanWritesRef.current += 1;
    const firestoreViewPromise = recordCraftCardViewInFirestore(craftId, {
      craftTitle,
      observedDetails: 'Interactive souq craft story explored',
    }).finally(() => {
      pendingViewScanWritesRef.current = Math.max(0, pendingViewScanWritesRef.current - 1);
    });

    const serverViewPromise = (async () => {
      try {
        const res = await fetch('/api/scans/simulate', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ craftId }),
        });
        if (res.ok) {
          const updated = (await res.json().catch(() => null)) as DashboardState | null;
          if (updated) {
            setDashboard((prev) => applyServerStatePreservingLocal(updated, prev));
          }
        }
      } catch {
        // Non-blocking
      }
    })();

    await Promise.all([firestoreViewPromise, serverViewPromise]);
  };

  const handleScannerResult = (result: IdentifyCraftResponse) => {
    setScannerOpen(false);
    if (result.craftId) {
      const scannedCraftId = result.craftId;
      const craftStory = CRAFT_STORIES[scannedCraftId];

      setDashboard((prev) => {
        const base = result.dashboard
          ? applyServerStatePreservingLocal(result.dashboard, prev)
          : prev;
        return {
          ...base,
          traditionalSouqScans: (prev.traditionalSouqScans ?? 0) + 1,
          traditionalCraftViews: (prev.traditionalCraftViews ?? 0) + 1,
          totalScans: prev.totalScans + 1,
          craftScanCounts: {
            ...prev.craftScanCounts,
            [scannedCraftId]: (prev.craftScanCounts[scannedCraftId] || 0) + 1,
          },
          recentScans: result.dashboard?.recentScans ?? prev.recentScans,
        };
      });

      setFirestoreCounters((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          traditionalSouqScans: prev.traditionalSouqScans + 1,
          traditionalCraftViews: prev.traditionalCraftViews + 1,
          totalScans: prev.totalScans + 1,
          craftScanCounts: {
            ...prev.craftScanCounts,
            [scannedCraftId]: (prev.craftScanCounts[scannedCraftId] || 0) + 1,
          },
        };
      });

      pendingViewScanWritesRef.current += 1;
      void recordTraditionalCraftScanInFirestore(scannedCraftId, {
        craftTitle: craftStory?.title || scannedCraftId,
        observedDetails: result.observedDetails,
      }).finally(() => {
        pendingViewScanWritesRef.current = Math.max(0, pendingViewScanWritesRef.current - 1);
      });

      playConfirmationPop(isMuted);
      openCustomCraftPage(scannedCraftId, 'camera', result.observedDetails);
    } else if (result.dashboard) {
      setDashboard((prev) => applyServerStatePreservingLocal(result.dashboard, prev));
    }
  };

  const handleBadgeEarned = async (craftId: CraftId) => {
    playConfirmationPop(isMuted);
    const current = dashboardRef.current;
    const nextEarnedIds = current.earnedBadgeIds.includes(craftId)
      ? current.earnedBadgeIds
      : [...current.earnedBadgeIds, craftId];

    persistLocalProgressUpdate({
      earnedBadgeIds: nextEarnedIds,
      savedCraftIds: initialLocalProgress.current?.savedCraftIds ?? current.savedCraftIds,
      savedRouteIds: initialLocalProgress.current?.savedRouteIds ?? current.savedRouteIds,
      savedBusinessIds: initialLocalProgress.current?.savedBusinessIds ?? current.savedBusinessIds,
    });

    setDashboard((prev) => {
      const updatedIds = prev.earnedBadgeIds.includes(craftId)
        ? prev.earnedBadgeIds
        : [...prev.earnedBadgeIds, craftId];

      return {
        ...prev,
        totalBadgesEarned: prev.totalBadgesEarned + 1,
        earnedBadgeIds: updatedIds,
      };
    });

    syncNewlyUnlockedMilestones(nextEarnedIds);
    if (isNetworkOffline()) {
      return;
    }
    void incrementBadgeEarnedInFirestore();

    try {
      const res = await fetch('/api/badges/earn', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ craftId }),
      });
      if (res.ok) {
        const updated = (await res.json().catch(() => null)) as DashboardState | null;
        if (updated) {
          setDashboard((prev) => applyServerStatePreservingLocal(updated, prev));
        }
      }
    } catch {
      // Non-blocking
    }
  };

  const handleSaveCertificate = async (displayName: string, consentAgreed: boolean = true) => {
    const earnedCount = CRAFT_LIST.filter((c) => dashboard.earnedBadgeIds.includes(c.id)).length;
    if (earnedCount < CRAFT_LIST.length) return;

    if (
      certificateNameLocked ||
      initialLocalProgress.current?.certificateNameLocked ||
      initialLocalProgress.current?.lastSyncedCertificateKey
    ) {
      return;
    }

    const cleanName = normalizeCertificateDisplayName(
      displayName,
      lang === 'ar' ? 'مستكشف تراث الظفرة' : 'Al Dhafra Cultural Explorer'
    );
    const recordId = getOrCreateCertificateRecordId();
    const completionDateIso =
      certificateClaimedAt ||
      initialLocalProgress.current?.certificateClaimedAt ||
      new Date().toISOString();
    const syncKey = buildCertificateSyncKey(recordId, cleanName);

    setCertificateDisplayName(cleanName);
    setCertificateClaimedAt(completionDateIso);
    setCertificateNameLocked(true);
    setCertificateConsentAgreed(consentAgreed);

    persistLocalProgressUpdate({
      earnedBadgeIds: dashboard.earnedBadgeIds,
      savedCraftIds: dashboard.savedCraftIds,
      savedRouteIds: dashboard.savedRouteIds,
      savedBusinessIds: dashboard.savedBusinessIds,
      certificateDisplayName: cleanName,
      certificateClaimedAt: completionDateIso,
      certificateNameLocked: true,
      certificateConsentAgreed: consentAgreed,
    });

    if (consentAgreed) {
      const ok = await recordCertificateRecipientInFirestore({
        recordId,
        displayName: cleanName,
        completionDateIso,
        savedRoutesCount: dashboard.savedRouteIds.length,
        language: lang,
        theme: isNightMode ? 'dark' : 'light',
        consentGiven: true,
      });

      if (ok) {
        persistLocalProgressUpdate({
          earnedBadgeIds: dashboard.earnedBadgeIds,
          savedCraftIds: dashboard.savedCraftIds,
          savedRouteIds: dashboard.savedRouteIds,
          savedBusinessIds: dashboard.savedBusinessIds,
          certificateDisplayName: cleanName,
          certificateClaimedAt: completionDateIso,
          certificateNameLocked: true,
          certificateConsentAgreed: true,
          lastSyncedCertificateKey: syncKey,
        });
        setLastSyncedCertKey(syncKey);
      }
    }
  };

  const handleSelectCraftCursor = (cursorId: CraftCursorId) => {
    setActiveCraftCursor(cursorId);
    const current = dashboardRef.current;
    persistLocalProgressUpdate({
      earnedBadgeIds: initialLocalProgress.current?.earnedBadgeIds ?? current.earnedBadgeIds,
      savedCraftIds: initialLocalProgress.current?.savedCraftIds ?? current.savedCraftIds,
      savedRouteIds: initialLocalProgress.current?.savedRouteIds ?? current.savedRouteIds,
      savedBusinessIds: initialLocalProgress.current?.savedBusinessIds ?? current.savedBusinessIds,
      craftCursor: cursorId,
    });
  };

  const handleOpenPostcardStudioForCraft = (craftId: CraftId) => {
    clearKeepRamsaTimer();
    handleClickSound();
    setPostcardCraftId(craftId);
    setScannerOpen(false);
    setActiveCraftId(null);
    setActiveTab('badges');
    window.setTimeout(() => {
      document
        .getElementById('family-postcard-studio-section')
        ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 80);
  };

  const handleToggleRoute = async (destinationId: string, nextSaved: boolean) => {
    playConfirmationPop(isMuted);
    const current = dashboardRef.current;
    const baseRouteIds = initialLocalProgress.current?.savedRouteIds ?? current.savedRouteIds;
    const exists = baseRouteIds.includes(destinationId);

    let nextIds = baseRouteIds;
    let delta = 0;
    if (nextSaved && !exists) {
      nextIds = [...baseRouteIds, destinationId];
      delta = 1;
    } else if (!nextSaved && exists) {
      nextIds = baseRouteIds.filter((id) => id !== destinationId);
      delta = -1;
    }

    persistLocalProgressUpdate({
      earnedBadgeIds: initialLocalProgress.current?.earnedBadgeIds ?? current.earnedBadgeIds,
      savedCraftIds: initialLocalProgress.current?.savedCraftIds ?? current.savedCraftIds,
      savedRouteIds: nextIds,
      savedBusinessIds: initialLocalProgress.current?.savedBusinessIds ?? current.savedBusinessIds,
    });

    const nextCounts = {
      ...current.routeSaveCounts,
      [destinationId]: Math.max(0, (current.routeSaveCounts[destinationId] || 0) + delta),
    };

    dashboardRef.current = {
      ...current,
      savedRouteIds: nextIds,
      routeSaveCounts: nextCounts,
    };

    setDashboard((prev) => ({
      ...prev,
      savedRouteIds: nextIds,
      routeSaveCounts: {
        ...prev.routeSaveCounts,
        [destinationId]: Math.max(0, (prev.routeSaveCounts[destinationId] || 0) + delta),
      },
    }));

    if (delta === 0 || isNetworkOffline()) {
      return;
    }

    setFirestoreCounters((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        routeSaveCounts: {
          ...prev.routeSaveCounts,
          [destinationId]: Math.max(0, (prev.routeSaveCounts[destinationId] || 0) + delta),
        },
      };
    });

    pendingRouteWritesRef.current += 1;
    const firestorePromise = (async () => {
      try {
        const confirmedCounts = await updateRouteSaveCountInFirestore(destinationId, nextSaved);
        if (confirmedCounts && pendingRouteWritesRef.current === 1) {
          setDashboard((prev) => ({
            ...prev,
            routeSaveCounts: {
              ...prev.routeSaveCounts,
              ...confirmedCounts,
            },
          }));
          setFirestoreCounters((prev) =>
            prev
              ? {
                  ...prev,
                  routeSaveCounts: {
                    ...prev.routeSaveCounts,
                    ...confirmedCounts,
                  },
                }
              : prev
          );
        }
      } finally {
        pendingRouteWritesRef.current = Math.max(0, pendingRouteWritesRef.current - 1);
      }
    })();

    const serverPromise = (async () => {
      try {
        const res = await fetch('/api/routes/toggle', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ destinationId, saved: nextSaved }),
        });
        if (res.ok) {
          const updated = (await res.json().catch(() => null)) as DashboardState | null;
          if (updated) {
            setDashboard((prev) => applyServerStatePreservingLocal(updated, prev));
          }
        }
      } catch {
        // Non-blocking
      }
    })();

    await Promise.all([firestorePromise, serverPromise]);
  };

  const handleToggleSaveCraft = async (craftId: CraftId, nextSaved: boolean) => {
    playConfirmationPop(isMuted);
    const current = dashboardRef.current;
    const baseCraftIds = initialLocalProgress.current?.savedCraftIds ?? current.savedCraftIds;
    const exists = baseCraftIds.includes(craftId);
    let nextIds = baseCraftIds;
    if (nextSaved && !exists) {
      nextIds = [...baseCraftIds, craftId];
    } else if (!nextSaved && exists) {
      nextIds = baseCraftIds.filter((id) => id !== craftId);
    }

    persistLocalProgressUpdate({
      earnedBadgeIds: initialLocalProgress.current?.earnedBadgeIds ?? current.earnedBadgeIds,
      savedCraftIds: nextIds,
      savedRouteIds: initialLocalProgress.current?.savedRouteIds ?? current.savedRouteIds,
      savedBusinessIds: initialLocalProgress.current?.savedBusinessIds ?? current.savedBusinessIds,
    });

    dashboardRef.current = {
      ...current,
      savedCraftIds: nextIds,
    };

    setDashboard((prev) => ({
      ...prev,
      savedCraftIds: nextIds,
    }));

    if (isNetworkOffline()) {
      return;
    }

    void updateCraftBookmarkInFirestore(craftId, nextSaved);

    try {
      const res = await fetch('/api/saved-crafts/toggle', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ craftId, saved: nextSaved }),
      });
      if (res.ok) {
        const updated = (await res.json().catch(() => null)) as DashboardState | null;
        if (updated) {
          setDashboard((prev) => applyServerStatePreservingLocal(updated, prev));
        }
      }
    } catch {
      // Non-blocking
    }
  };

  const handleToggleSaveBusiness = (businessId: string, nextSaved: boolean) => {
    playConfirmationPop(isMuted);
    const current = dashboardRef.current;
    const baseIds = initialLocalProgress.current?.savedBusinessIds ?? current.savedBusinessIds ?? [];
    const exists = baseIds.includes(businessId);
    let nextIds = baseIds;
    if (nextSaved && !exists) {
      nextIds = [...baseIds, businessId];
    } else if (!nextSaved && exists) {
      nextIds = baseIds.filter((id) => id !== businessId);
    }

    persistLocalProgressUpdate({
      earnedBadgeIds: initialLocalProgress.current?.earnedBadgeIds ?? current.earnedBadgeIds,
      savedCraftIds: initialLocalProgress.current?.savedCraftIds ?? current.savedCraftIds,
      savedRouteIds: initialLocalProgress.current?.savedRouteIds ?? current.savedRouteIds,
      savedBusinessIds: nextIds,
    });

    dashboardRef.current = {
      ...current,
      savedBusinessIds: nextIds,
    };

    setDashboard((prev) => ({
      ...prev,
      savedBusinessIds: nextIds,
    }));
  };

  const handleSignupSubmit = async (
    payload: {
      name: string;
      contact: string;
      interests: string[];
      sourceCraft?: string;
    } & PrivacyConsentMetadata
  ) => {
    if (isNetworkOffline()) {
      throw new Error(
        lang === 'ar'
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال بالإنترنت لحفظ تواصلك مع مجتمع رمسة.'
          : 'You are currently offline. Please reconnect to save your Ramsa community connection.'
      );
    }

    const webhookPromise = postToGoogleSheetWebhook({
      type: 'visitor',
      name: payload.name,
      contact: payload.contact,
      interests: payload.interests.join(', '),
      privacyConsent: payload.privacyConsent,
      privacyPolicyVersion: payload.privacyPolicyVersion,
      consentTimestamp: payload.consentTimestamp,
      language: payload.language,
    });

    void recordCommunitySignupInFirestore(payload);

    const [res] = await Promise.all([
      fetch('/api/signups', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      }),
      webhookPromise,
    ]);
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      dashboard?: DashboardState;
    };
    if (!res.ok) {
      throw new Error(data.error || 'Could not save visitor connection.');
    }
    playConfirmationPop(isMuted);
    if (data.dashboard) {
      setDashboard((prev) => applyServerStatePreservingLocal(data.dashboard!, prev));
    }
  };

  const handleCreateBusiness = async (
    payload: {
      businessName: string;
      arabicName?: string;
      familyOwner: string;
      town: string;
      category: BusinessCategory;
      offerings: string;
      products?: BusinessProduct[];
      productDrafts?: ProductRowDraft[];
      editingSubmissionId?: string;
      contact: string;
      contactChannels?: BusinessContactChannels;
      sellerPasscode?: string;
    } & PrivacyConsentMetadata
  ): Promise<{
    submissionId: string;
    businessName: string;
    hasPendingUpdate?: boolean;
    movedFromApproved?: boolean;
  }> => {
    if (isNetworkOffline()) {
      throw new Error(
        lang === 'ar'
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال بالإنترنت لإرسال نشاط الأسرة للمراجعة.'
          : 'You are currently offline. Please reconnect to submit your family business for verification.'
      );
    }

    const editingSubId = payload.editingSubmissionId?.trim().toUpperCase() || '';
    const submissionId = editingSubId || generateBusinessSubmissionId();

    const resolvedProducts =
      Array.isArray(payload.productDrafts) && payload.productDrafts.length > 0
        ? await resolveProductDraftsWithImages(payload.productDrafts, submissionId)
        : sanitizeBusinessProducts(payload.products);

    const productsSummary = formatProductsSummary(resolvedProducts);
    const cleanOfferings =
      payload.offerings.trim() ||
      productsSummary ||
      payload.businessName.trim();
    const cleanChannels = sanitizeContactChannels(payload.contactChannels);

    // Best-effort bilingual translation on submission/edit via Gemini endpoint
    const requestTranslation = async (targetLang: 'en' | 'ar') => {
      try {
        const controller = new AbortController();
        const timer = window.setTimeout(() => controller.abort(), 6500);
        try {
          const resp = await fetch('/api/translate-makers', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            signal: controller.signal,
            body: JSON.stringify({
              targetLang,
              items: [
                {
                  id: submissionId,
                  businessName: payload.businessName.trim(),
                  familyOwner: payload.familyOwner.trim(),
                  offerings: cleanOfferings,
                  town: payload.town,
                  products: resolvedProducts.map((p) => p.name.trim()),
                },
              ],
            }),
          });
          if (!resp.ok) return null;
          const json = (await resp.json().catch(() => null)) as {
            translations?: Record<
              string,
              {
                businessName?: string;
                familyOwner?: string;
                offerings?: string;
                town?: string;
                products?: string[];
              }
            >;
          } | null;
          return json?.translations?.[submissionId] || null;
        } finally {
          window.clearTimeout(timer);
        }
      } catch {
        return null;
      }
    };

    const bizNameTrimmed = payload.businessName.trim();
    const ownerTrimmed = payload.familyOwner.trim();
    const needsEn =
      hasArabicScript(bizNameTrimmed) ||
      hasArabicScript(ownerTrimmed) ||
      hasArabicScript(cleanOfferings) ||
      resolvedProducts.some((p) => hasArabicScript(p.name) && !p.nameEn);
    const needsAr =
      !hasArabicScript(bizNameTrimmed) ||
      (ownerTrimmed.length > 0 && !hasArabicScript(ownerTrimmed)) ||
      !hasArabicScript(cleanOfferings) ||
      resolvedProducts.some((p) => !hasArabicScript(p.name) && !p.nameAr);

    const [enTrans, arTrans] = await Promise.all([
      needsEn ? requestTranslation('en') : Promise.resolve(null),
      needsAr ? requestTranslation('ar') : Promise.resolve(null),
    ]);

    const enrichedProducts: BusinessProduct[] = resolvedProducts.map((prod, idx) => {
      const origName = prod.name.trim();
      const origIsAr = hasArabicScript(origName);

      const candidateEn = origIsAr
        ? prod.nameEn?.trim() ||
          enTrans?.products?.[idx]?.trim() ||
          translateOrTransliterateText(origName, 'en')
        : prod.nameEn?.trim() || origName;
      const cleanEn =
        candidateEn && !hasArabicScript(candidateEn)
          ? normalizeProductUnitTranslation(candidateEn, 'en')
          : undefined;

      const candidateAr = !origIsAr
        ? prod.nameAr?.trim() ||
          arTrans?.products?.[idx]?.trim() ||
          translateOrTransliterateText(origName, 'ar')
        : prod.nameAr?.trim() || origName;
      const cleanAr =
        candidateAr && hasArabicScript(candidateAr) ? candidateAr : undefined;

      return {
        ...prod,
        ...(cleanEn ? { nameEn: cleanEn } : {}),
        ...(cleanAr ? { nameAr: cleanAr } : {}),
      };
    });

    const resolvedBizNameEn = (() => {
      if (!hasArabicScript(bizNameTrimmed)) return bizNameTrimmed;
      const cand = enTrans?.businessName?.trim() || translateOrTransliterateText(bizNameTrimmed, 'en');
      return cand && !hasArabicScript(cand) ? cand : undefined;
    })();
    const resolvedArabicName = (() => {
      if (payload.arabicName?.trim()) return payload.arabicName.trim();
      if (hasArabicScript(bizNameTrimmed)) return bizNameTrimmed;
      const cand = arTrans?.businessName?.trim() || translateOrTransliterateText(bizNameTrimmed, 'ar');
      return cand && hasArabicScript(cand) ? cand : undefined;
    })();

    const resolvedOwnerEn = (() => {
      if (!ownerTrimmed) return undefined;
      if (!hasArabicScript(ownerTrimmed)) return ownerTrimmed;
      const cand = enTrans?.familyOwner?.trim() || translateOrTransliterateText(ownerTrimmed, 'en');
      return cand && !hasArabicScript(cand) ? cand : undefined;
    })();
    const resolvedOwnerAr = (() => {
      if (!ownerTrimmed) return undefined;
      if (hasArabicScript(ownerTrimmed)) return ownerTrimmed;
      const cand = arTrans?.familyOwner?.trim() || translateOrTransliterateText(ownerTrimmed, 'ar');
      return cand && hasArabicScript(cand) ? cand : undefined;
    })();

    const resolvedOfferingsEn = (() => {
      if (!hasArabicScript(cleanOfferings)) return cleanOfferings;
      const cand = enTrans?.offerings?.trim() || translateOrTransliterateText(cleanOfferings, 'en');
      return cand && !hasArabicScript(cand) ? cand : undefined;
    })();
    const resolvedOfferingsAr = (() => {
      if (hasArabicScript(cleanOfferings)) return cleanOfferings;
      const cand = arTrans?.offerings?.trim() || translateOrTransliterateText(cleanOfferings, 'ar');
      return cand && hasArabicScript(cand) ? cand : undefined;
    })();

    const remoteProductPhotoUrls = enrichedProducts
      .map((p) => p.image)
      .filter((u): u is string => Boolean(u && (u.startsWith('http://') || u.startsWith('https://'))));

    if (editingSubId) {
      const priorMatch = [
        ...firestoreVerifiedMakers,
        ...sheetVerifiedMakers,
        ...dashboard.familyBusinesses,
      ].find((b) => (b.submissionId || '').trim().toUpperCase() === editingSubId);
      const oldBizKey = priorMatch
        ? `${priorMatch.businessName.trim().toLowerCase()}|${priorMatch.contact.trim().toLowerCase()}`
        : '';
      const newBizKey = `${payload.businessName.trim().toLowerCase()}|${payload.contact.trim().toLowerCase()}`;
      const supersededKeysToRecord = Array.from(
        new Set([oldBizKey, newBizKey].filter((k) => Boolean(k && k !== '|')))
      );

      const [fsUpdateRes, serverResp] = await Promise.all([
        submitMakerUpdateInFirestore({
          submissionId: editingSubId,
          businessName: payload.businessName,
          arabicName: resolvedArabicName,
          businessNameEn: resolvedBizNameEn,
          familyOwner: payload.familyOwner,
          familyOwnerAr: resolvedOwnerAr,
          familyOwnerEn: resolvedOwnerEn,
          town: payload.town,
          category: payload.category,
          offerings: cleanOfferings,
          offeringsAr: resolvedOfferingsAr,
          offeringsEn: resolvedOfferingsEn,
          products: enrichedProducts,
          contact: payload.contact,
          contactChannels: cleanChannels,
          language: payload.language,
        }),
        fetch('/api/businesses/update', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            submissionId: editingSubId,
            businessName: payload.businessName,
            arabicName: resolvedArabicName,
            businessNameEn: resolvedBizNameEn,
            familyOwner: payload.familyOwner,
            familyOwnerAr: resolvedOwnerAr,
            familyOwnerEn: resolvedOwnerEn,
            town: payload.town,
            category: payload.category,
            offerings: cleanOfferings,
            offeringsAr: resolvedOfferingsAr,
            offeringsEn: resolvedOfferingsEn,
            products: enrichedProducts,
            contact: payload.contact,
            contactChannels: cleanChannels,
            language: payload.language,
          }),
        }).catch(() => null),
      ]);

      const updateData = (
        serverResp ? await serverResp.json().catch(() => ({})) : {}
      ) as {
        error?: string;
        hasPendingUpdate?: boolean;
        movedFromApproved?: boolean;
        dashboard?: DashboardState;
      };
      if (!fsUpdateRes.ok) {
        throw new Error(
          updateData.error ||
            (lang === 'ar'
              ? 'تعذر حفظ التعديلات في قاعدة البيانات حاليًا. يرجى المحاولة مرة أخرى.'
              : 'Could not save your listing updates to the database. Please try again.')
        );
      }

      const movedFromApproved = Boolean(
        fsUpdateRes.movedFromApproved || updateData.movedFromApproved
      );

      setFirestoreVerifiedMakers((prev) =>
        prev.filter((m) => (m.submissionId || '').trim().toUpperCase() !== editingSubId)
      );
      setSupersededSheetSubIds((prev) =>
        prev.includes(editingSubId) ? prev : [editingSubId, ...prev].slice(0, 200)
      );
      if (supersededKeysToRecord.length > 0) {
        setSupersededSheetKeys((prev) =>
          Array.from(new Set([...supersededKeysToRecord, ...prev])).slice(0, 200)
        );
        setSheetVerifiedMakers((prev) =>
          prev.filter((b) => {
            const sid = (b.submissionId || '').trim().toUpperCase();
            if (sid && sid === editingSubId) return false;
            const k = `${b.businessName.trim().toLowerCase()}|${b.contact.trim().toLowerCase()}`;
            return !supersededKeysToRecord.includes(k);
          })
        );
      }
      setLastSubmittedBusinessId(editingSubId);

      // Isolate non-fatal post-save steps (sheet notification, local cache, sound, dashboard mirror)
      try {
        await postToGoogleSheetWebhook({
          type: 'maker',
          submissionId: editingSubId,
          isUpdate: true,
          updateStatus: 'Pending Verification',
          businessName: payload.businessName,
          arabicName: resolvedArabicName || '',
          makerName: payload.familyOwner,
          contact: payload.contact,
          location: payload.town,
          craft: payload.category,
          offerings: cleanOfferings,
          productsSummary: productsSummary || undefined,
          products: enrichedProducts.length > 0 ? enrichedProducts : undefined,
          photoUrls: remoteProductPhotoUrls.join(', ') || undefined,
          photoCount: enrichedProducts.filter((p) => Boolean(p.image)).length,
          privacyConsent: payload.privacyConsent,
          privacyPolicyVersion: payload.privacyPolicyVersion,
          consentTimestamp: payload.consentTimestamp,
          language: payload.language,
        });
      } catch (webhookErr) {
        console.warn('Non-fatal Google Sheet webhook error after business update:', webhookErr);
      }

      try {
        const nextCached = saveCachedBusinessSubmission({
          submissionId: editingSubId,
          businessName: payload.businessName.trim(),
          arabicName: resolvedArabicName || undefined,
          submittedAt: new Date().toISOString(),
        });
        setCachedBusinessSubmissions(nextCached);
      } catch (cacheErr) {
        console.warn('Non-fatal cached submission update error:', cacheErr);
      }

      try {
        playConfirmationPop(isMuted);
      } catch {
        // Non-fatal audio playback error
      }

      try {
        if (updateData.dashboard) {
          setDashboard((prev) => applyServerStatePreservingLocal(updateData.dashboard!, prev));
        }
      } catch (dashErr) {
        console.warn('Non-fatal dashboard refresh error after business update:', dashErr);
      }

      return {
        submissionId: editingSubId,
        businessName: payload.businessName,
        hasPendingUpdate: false,
        movedFromApproved,
      };
    }

    const webhookPromise = postToGoogleSheetWebhook({
      type: 'maker',
      submissionId,
      businessName: payload.businessName,
      arabicName: resolvedArabicName || '',
      makerName: payload.familyOwner,
      contact: payload.contact,
      location: payload.town,
      craft: payload.category,
      offerings: cleanOfferings,
      productsSummary: productsSummary || undefined,
      products: enrichedProducts.length > 0 ? enrichedProducts : undefined,
      photoUrls: remoteProductPhotoUrls.join(', ') || undefined,
      photoCount: enrichedProducts.filter((p) => Boolean(p.image)).length,
      privacyConsent: payload.privacyConsent,
      privacyPolicyVersion: payload.privacyPolicyVersion,
      consentTimestamp: payload.consentTimestamp,
      language: payload.language,
    });

    const firestoreCreatePromise = recordVerifiedMakerInFirestore({
      businessName: payload.businessName,
      arabicName: resolvedArabicName,
      businessNameEn: resolvedBizNameEn,
      familyOwner: payload.familyOwner,
      familyOwnerAr: resolvedOwnerAr,
      familyOwnerEn: resolvedOwnerEn,
      town: payload.town,
      category: payload.category,
      offerings: cleanOfferings,
      offeringsAr: resolvedOfferingsAr,
      offeringsEn: resolvedOfferingsEn,
      products: enrichedProducts,
      contact: payload.contact,
      contactChannels: cleanChannels,
      submissionId,
      sellerPasscode: payload.sellerPasscode,
      privacyConsent: payload.privacyConsent,
      privacyPolicyVersion: payload.privacyPolicyVersion,
      consentTimestamp: payload.consentTimestamp,
      language: payload.language,
    });

    const [res] = await Promise.all([
      fetch('/api/businesses', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessName: payload.businessName,
          arabicName: resolvedArabicName,
          businessNameEn: resolvedBizNameEn,
          familyOwner: payload.familyOwner,
          familyOwnerAr: resolvedOwnerAr,
          familyOwnerEn: resolvedOwnerEn,
          town: payload.town,
          category: payload.category,
          offerings: cleanOfferings,
          offeringsAr: resolvedOfferingsAr,
          offeringsEn: resolvedOfferingsEn,
          products: enrichedProducts,
          contact: payload.contact,
          contactChannels: cleanChannels,
          sellerPasscode: payload.sellerPasscode,
          privacyConsent: payload.privacyConsent,
          privacyPolicyVersion: payload.privacyPolicyVersion,
          consentTimestamp: payload.consentTimestamp,
          language: payload.language,
          submissionId,
        }),
      }),
      webhookPromise,
      firestoreCreatePromise,
    ]);
    const data = (await res.json().catch(() => ({}))) as {
      error?: string;
      submissionId?: string;
      dashboard?: DashboardState;
    };
    if (!res.ok) {
      throw new Error(data.error || 'Could not submit family business for verification.');
    }
    const finalSubmissionId = data.submissionId || submissionId;
    const submittedKey = `${payload.businessName.trim().toLowerCase()}|${payload.contact.trim().toLowerCase()}`;
    setLocalDeletedBusinessKeys((prev) => {
      if (!prev.includes(submittedKey)) return prev;
      const next = prev.filter((k) => k !== submittedKey);
      try {
        localStorage.setItem('ramsa_deleted_business_keys', JSON.stringify(next));
      } catch {
        // Ignore storage error
      }
      return next;
    });
    const nextCached = saveCachedBusinessSubmission({
      submissionId: finalSubmissionId,
      businessName: payload.businessName.trim(),
      arabicName: payload.arabicName?.trim() || undefined,
      submittedAt: new Date().toISOString(),
    });
    setCachedBusinessSubmissions(nextCached);
    setLastSubmittedBusinessId(finalSubmissionId);
    playConfirmationPop(isMuted);
    if (data.dashboard) {
      setDashboard((prev) => applyServerStatePreservingLocal(data.dashboard!, prev));
    }
    return {
      submissionId: finalSubmissionId,
      businessName: payload.businessName,
    };
  };

  const handleRemoveCachedBusinessSubmission = (submissionId: string) => {
    const nextCached = removeCachedBusinessSubmission(submissionId);
    setCachedBusinessSubmissions(nextCached);
  };

  const handleDeleteOwnBusiness = async (
    submissionId: string,
    fallbackInfo?: { businessName?: string; contact?: string }
  ): Promise<void> => {
    const cleanSubId = submissionId.trim().toUpperCase();
    if (!cleanSubId) return;

    if (isNetworkOffline()) {
      throw new Error(
        lang === 'ar'
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال بالإنترنت لحذف مشروعك نهائيًا.'
          : 'You are currently offline. Please reconnect to permanently delete your business.'
      );
    }

    const matchingIds = new Set<string>();
    const businessKeySet = new Set<string>();

    for (const biz of [
      ...firestoreVerifiedMakers,
      ...sheetVerifiedMakers,
      ...dashboard.familyBusinesses,
    ]) {
      if ((biz.submissionId || '').trim().toUpperCase() === cleanSubId) {
        matchingIds.add(biz.id);
        const key = `${biz.businessName.trim().toLowerCase()}|${biz.contact.trim().toLowerCase()}`;
        if (key !== '|') businessKeySet.add(key);
      }
    }

    if (fallbackInfo?.businessName && fallbackInfo?.contact) {
      const fbKey = `${fallbackInfo.businessName.trim().toLowerCase()}|${fallbackInfo.contact.trim().toLowerCase()}`;
      if (fbKey !== '|') businessKeySet.add(fbKey);
    }

    const fsResult = await deleteMakerBySubmissionIdFromFirestore(cleanSubId);
    if (!fsResult.ok) {
      console.error('[Seller Delete Business Error in App.tsx]', {
        code: fsResult.errorCode,
        message: fsResult.errorMessage,
        submissionId: cleanSubId,
      });
      throw new Error(
        lang === 'ar'
          ? 'تعذر حذف المشروع من قاعدة البيانات حاليًا. يرجى المحاولة مرة أخرى.'
          : 'Unable to delete your business from the database right now. Please try again.'
      );
    }

    for (const key of fsResult.businessKeys) {
      if (key && key !== '|') businessKeySet.add(key);
    }
    const collectedKeys = Array.from(businessKeySet);

    try {
      const resp = await fetch('/api/businesses/remove', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: cleanSubId,
          ...(collectedKeys[0] ? { businessKey: collectedKeys[0] } : {}),
        }),
      });
      if (resp.ok) {
        const data = (await resp.json().catch(() => null)) as {
          dashboard?: DashboardState;
        } | null;
        if (data?.dashboard) {
          setDashboard((prev) => applyServerStatePreservingLocal(data.dashboard!, prev));
        }
      }
      for (const extraKey of collectedKeys.slice(1)) {
        await fetch('/api/businesses/remove', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ submissionId: cleanSubId, businessKey: extraKey }),
        }).catch(() => {});
      }
    } catch {
      // Non-blocking: Firestore record and linked images are already permanently removed
    }

    setFirestoreVerifiedMakers((prev) =>
      prev.filter(
        (m) =>
          (m.submissionId || '').trim().toUpperCase() !== cleanSubId &&
          !matchingIds.has(m.id)
      )
    );

    setSheetVerifiedMakers((prev) =>
      prev.filter((b) => {
        if ((b.submissionId || '').trim().toUpperCase() === cleanSubId) return false;
        const bKey = `${b.businessName.trim().toLowerCase()}|${b.contact.trim().toLowerCase()}`;
        return !businessKeySet.has(bKey);
      })
    );

    if (collectedKeys.length > 0) {
      setLocalDeletedBusinessKeys((prev) => {
        const next = Array.from(new Set([...collectedKeys, ...prev])).slice(0, 200);
        try {
          localStorage.setItem('ramsa_deleted_business_keys', JSON.stringify(next));
        } catch {
          // Ignore storage error
        }
        return next;
      });
    }

    setDashboard((prev) => {
      const nextBusinesses = prev.familyBusinesses.filter((b) => {
        if ((b.submissionId || '').trim().toUpperCase() === cleanSubId) return false;
        if (matchingIds.has(b.id)) return false;
        const bKey = `${b.businessName.trim().toLowerCase()}|${b.contact.trim().toLowerCase()}`;
        return !businessKeySet.has(bKey);
      });
      const existingSaved = prev.savedBusinessIds || [];
      const nextSavedBusinessIds = existingSaved.filter((id) => !matchingIds.has(id));
      if (nextSavedBusinessIds.length !== existingSaved.length) {
        const existingLocal = initialLocalProgress.current;
        persistLocalProgressUpdate({
          earnedBadgeIds: existingLocal?.earnedBadgeIds ?? prev.earnedBadgeIds,
          savedCraftIds: existingLocal?.savedCraftIds ?? prev.savedCraftIds,
          savedRouteIds: existingLocal?.savedRouteIds ?? prev.savedRouteIds,
          savedBusinessIds: nextSavedBusinessIds,
          exploredCraftIds: existingLocal?.exploredCraftIds ?? exploredCraftIds,
        });
      }
      const nextDismissed = Array.from(
        new Set([
          ...collectedKeys,
          ...(Array.isArray(prev.dismissedBusinessKeys) ? prev.dismissedBusinessKeys : []),
        ])
      ).slice(0, 200);

      return {
        ...prev,
        familyBusinesses: nextBusinesses,
        savedBusinessIds: nextSavedBusinessIds,
        dismissedBusinessKeys: nextDismissed,
      };
    });

    const nextCached = removeCachedBusinessSubmission(cleanSubId);
    setCachedBusinessSubmissions(nextCached);
    if (loadSellerSession()?.submissionId.trim().toUpperCase() === cleanSubId) {
      clearSellerSession();
    }
    setLastSubmittedBusinessId((prev) =>
      prev && prev.trim().toUpperCase() === cleanSubId ? undefined : prev
    );
    playConfirmationPop(isMuted);
  };

  const handleMakerProfileView = (business: FamilyBusiness) => {
    const makerKey = normalizeMakerStatKey(business.businessName);
    setDashboard((prev) => {
      const prevStats = prev.makerStats || {};
      const existingStat = prevStats[makerKey] || {
        profileViews: 0,
      };
      return {
        ...prev,
        makerProfileViews: (prev.makerProfileViews ?? 0) + 1,
        makerStats: {
          ...prevStats,
          [makerKey]: {
            ...existingStat,
            profileViews: existingStat.profileViews + 1,
          },
        },
      };
    });
    void incrementMakerProfileViewInFirestore(business.businessName);
  };

  const handleCyclePalmLore = () => {
    playLoomTap(isMuted, palmLoreIdx);
    setBreezeActive(true);
    setPalmLoreIdx((prev) => (prev + 1) % PALM_LORE.length);
  };

  const openScanner = () => {
    clearKeepRamsaTimer();
    handleClickSound();
    setHeaderMenuOpen(false);
    setScannerOpen(true);
    window.scrollTo(0, 0);
  };

  const openModeratorFromMenu = () => {
    clearKeepRamsaTimer();
    handleClickSound();
    setHeaderMenuOpen(false);
    if (moderatorUnlocked) {
      setScannerOpen(false);
      setActiveCraftId(null);
      setActiveTab('moderator');
      void fetchDashboardState();
      window.scrollTo(0, 0);
    } else {
      setModeratorModalOpen(true);
    }
  };

  const navigateToKeepRamsa = () => {
    clearKeepRamsaTimer();
    handleClickSound();
    setScannerOpen(false);
    setActiveTab('visitor');
    setActiveCraftId(null);
    keepRamsaTimerRef.current = window.setTimeout(() => {
      keepRamsaTimerRef.current = null;
      const el = document.getElementById('keep-ramsa-section');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const nameInput = document.getElementById('ramsa-visitor-name') as HTMLInputElement | null;
      nameInput?.focus({ preventScroll: true });
    }, 60);
  };

  const navigateToExploreAlDhafra = () => {
    clearKeepRamsaTimer();
    handleClickSound();
    setScannerOpen(false);
    setActiveTab('visitor');
    setActiveCraftId(null);
    keepRamsaTimerRef.current = window.setTimeout(() => {
      keepRamsaTimerRef.current = null;
      const el = document.getElementById('explore-al-dhafra');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const navigateToFamilyFootprint = () => {
    clearKeepRamsaTimer();
    if (familyHighlightTimerRef.current !== null) {
      window.clearTimeout(familyHighlightTimerRef.current);
    }
    handleClickSound();
    setScannerOpen(false);
    setActiveTab('souq');
    setActiveCraftId(null);
    setFamilyFormOpenSignal((prev) => prev + 1);
    setHighlightFamilySection(true);
    familyHighlightTimerRef.current = window.setTimeout(() => {
      familyHighlightTimerRef.current = null;
      setHighlightFamilySection(false);
    }, 2000);
    keepRamsaTimerRef.current = window.setTimeout(() => {
      keepRamsaTimerRef.current = null;
      const el = document.getElementById('family-footprint-section');
      el?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      const bizInput = document.getElementById('biz-name') as HTMLInputElement | null;
      bizInput?.focus({ preventScroll: true });
    }, 90);
  };

  const navigateToSellerSignIn = () => {
    clearKeepRamsaTimer();
    if (familyHighlightTimerRef.current !== null) {
      window.clearTimeout(familyHighlightTimerRef.current);
    }
    handleClickSound();
    setScannerOpen(false);
    setActiveTab('souq');
    setActiveCraftId(null);
    setSellerPanelOpenSignal((prev) => prev + 1);
    setHighlightFamilySection(true);
    familyHighlightTimerRef.current = window.setTimeout(() => {
      familyHighlightTimerRef.current = null;
      setHighlightFamilySection(false);
    }, 2000);
  };

  const activeCraft = activeCraftId ? CRAFT_STORIES[activeCraftId] : null;
  const currentPalmLore = PALM_LORE[palmLoreIdx];

  const effectiveDismissedBusinessKeys = Array.from(
    new Set([
      ...localDeletedBusinessKeys,
      ...(Array.isArray(dashboard.dismissedBusinessKeys) ? dashboard.dismissedBusinessKeys : []),
    ])
  );

  const mergedFamilyBusinesses = (() => {
    const seen = new Set<string>();
    const seenSubIds = new Set<string>();
    const dismissedSet = new Set(effectiveDismissedBusinessKeys);
    const nonVerifiedServerSubIds = new Set(supersededSheetSubIds);
    const nonVerifiedOrSupersededSheetKeys = new Set(supersededSheetKeys);

    for (const b of dashboard.familyBusinesses) {
      const sid = b.submissionId?.trim().toUpperCase();
      if (!isVerifiedFamilyBusiness(b)) {
        if (sid) nonVerifiedServerSubIds.add(sid);
        const bk = `${b.businessName.trim().toLowerCase()}|${b.contact.trim().toLowerCase()}`;
        if (bk !== '|') nonVerifiedOrSupersededSheetKeys.add(bk);
      }
      if (b.previousApprovedData) {
        const prevKey = `${b.previousApprovedData.businessName.trim().toLowerCase()}|${b.previousApprovedData.contact.trim().toLowerCase()}`;
        if (prevKey !== '|') nonVerifiedOrSupersededSheetKeys.add(prevKey);
      }
    }

    const combined: FamilyBusiness[] = [];

    for (const biz of [
      ...firestoreVerifiedMakers,
      ...sheetVerifiedMakers.filter((b) => {
        const sid = b.submissionId?.trim().toUpperCase();
        if (sid && nonVerifiedServerSubIds.has(sid)) return false;
        const bk = `${b.businessName.trim().toLowerCase()}|${b.contact.trim().toLowerCase()}`;
        if (nonVerifiedOrSupersededSheetKeys.has(bk)) return false;
        return true;
      }),
      ...dashboard.familyBusinesses,
    ]) {
      if (LEGACY_FAKE_BUSINESS_IDS.has(biz.id)) continue;
      const rawBiz = biz as unknown as Record<string, unknown>;
      if (
        rawBiz.status === 'archived' ||
        rawBiz.verificationStatus === 'archived' ||
        rawBiz.archived === true ||
        rawBiz.deleted === true ||
        rawBiz.isDeleted === true
      ) {
        continue;
      }
      const key = `${biz.businessName.trim().toLowerCase()}|${biz.contact.trim().toLowerCase()}`;
      if (dismissedSet.has(key)) continue;
      const subId = biz.submissionId?.trim().toUpperCase();
      if (subId && seenSubIds.has(subId)) continue;
      if (seen.has(key)) continue;
      if (subId) seenSubIds.add(subId);
      seen.add(key);
      combined.push(biz);
    }
    return combined;
  })();

  const mergedDashboard: DashboardState = mergeFirestoreCountersIntoDashboard(
    {
      ...dashboard,
      familyBusinesses: mergedFamilyBusinesses,
    },
    firestoreCounters,
    liveScans,
    liveCertificates,
    {
      ramsaYouthCount: activeYouthAmbassadorsCount,
      totalTasksCompleted: totalYouthTasksCompleted,
      totalVolunteeringHours,
    }
  );

  const totalSavedCount =
    dashboard.savedCraftIds.length +
    dashboard.savedRouteIds.length +
    (dashboard.savedBusinessIds?.length ?? 0);

  return (
    <div
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      lang={lang}
      className="relative min-h-screen flex flex-col bg-[#FAF9F6] dark:bg-[#0d0b09] text-[#1C1917] dark:text-[#f5efe6] transition-colors duration-200 print:pb-0 print:bg-white print:text-[#1C1917]"
    >
      {/* Background Al Dhafra Night stars & Liwa Morning interactive desert oasis sky behind UI */}
      <div className="print:hidden">
        <AlDhafraNightSky isNightMode={isNightMode} />
        <LiwaMorningSky breezeActive={breezeActive} isNightMode={isNightMode} />
      </div>

      {/* Compact Single-Line Sticky Top Header + Woven Al-Sadu Trim Below */}
      <header className="print:hidden sticky top-0 z-40 bg-[#FAF9F6]/94 dark:bg-[#15120f]/94 backdrop-blur-md">
        <div className="w-full max-w-none mx-auto px-2 sm:px-5 lg:px-6 py-2.5 flex items-center justify-between gap-1.5 sm:gap-4 flex-nowrap">
          {/* Brand Alone on Left / Start Side */}
          <button
            type="button"
            onClick={() => {
              clearKeepRamsaTimer();
              handleClickSound();
              const leavingView = scannerOpen || activeTab !== 'visitor' || activeCraftId !== null;
              setScannerOpen(false);
              setActiveTab('visitor');
              setActiveCraftId(null);
              if (leavingView) {
                window.scrollTo(0, 0);
              } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
            }}
            className="inline-flex items-center shrink-0 bg-transparent border-0 p-0 focus-visible:outline-2 focus-visible:outline-[#1E4632] cursor-pointer"
            aria-label={lang === 'ar' ? 'رمسة — العودة إلى الرئيسية' : 'Ramsa — Back to home'}
          >
            <img
              src={HEADER_LOGO_SRC}
              alt={lang === 'ar' ? 'شعار رمسة' : 'Ramsa'}
              className="block h-7 sm:h-10 lg:h-11 max-h-7 sm:max-h-10 lg:max-h-11 w-auto max-w-[68px] min-[390px]:max-w-[84px] sm:max-w-[144px] lg:max-w-[165px] bg-transparent object-contain shrink-0 select-none"
            />
          </button>

          {/* Right Controls: 4 Compact Utility Controls | Vertical Divider | Scan & Keep the Ramsa Going */}
          <div className="flex items-center justify-end gap-1 sm:gap-1.5 shrink-0 flex-nowrap">
            {/* 4 Uniform Compact Utility Controls */}
            <div className="flex items-center gap-1 sm:gap-1.5 shrink-0">
              <button
                type="button"
                onClick={() => {
                  const nextMuted = !isMuted;
                  setIsMuted(nextMuted);
                  if (!nextMuted) {
                    playButtonClick(false);
                  }
                }}
                aria-label={isMuted ? copy.unmuteLabel : copy.muteLabel}
                title={isMuted ? copy.unmuteLabel : copy.muteLabel}
                aria-pressed={isMuted}
                className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] flex items-center justify-center text-[#57534E] dark:text-[#b8aea4] hover:border-[#9C6631] dark:hover:border-[#d89b48] transition-colors shrink-0 cursor-pointer"
              >
                {isMuted ? (
                  <VolumeX className="w-4 h-4 shrink-0" />
                ) : (
                  <Volume2 className="w-4 h-4 shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  handleClickSound();
                  setIsNightMode((prev) => !prev);
                }}
                aria-label={isNightMode ? copy.daytime : copy.nightMode}
                title={isNightMode ? copy.daytime : copy.nightMode}
                aria-pressed={isNightMode}
                className="h-8 w-8 sm:h-10 sm:w-10 rounded-lg border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] flex items-center justify-center hover:border-[#9C6631] dark:hover:border-[#d89b48] transition-colors shrink-0 cursor-pointer"
              >
                {isNightMode ? (
                  <Sun className="w-4 h-4 text-[#d89b48] shrink-0" />
                ) : (
                  <Moon className="w-4 h-4 text-[#7A1C24] shrink-0" />
                )}
              </button>

              <button
                type="button"
                onClick={() => {
                  handleClickSound();
                  setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
                }}
                aria-label={lang === 'en' ? 'Switch language to Arabic' : 'Switch language to English'}
                title={lang === 'en' ? 'العربية' : 'English'}
                className="min-h-[38px] sm:min-h-[40px] min-w-[56px] min-[390px]:min-w-[60px] sm:min-w-[74px] px-2 sm:px-3 rounded-lg border border-[#9C6631]/55 dark:border-[#d89b48]/55 bg-[#FAF9F6] dark:bg-[#1f1a17] text-[11px] sm:text-xs font-bold text-[#7A1C24] dark:text-[#f5efe6] inline-flex items-center justify-center gap-1 hover:border-[#7A1C24] dark:hover:border-[#e56b55] transition-colors whitespace-nowrap shrink-0 cursor-pointer shadow-2xs"
              >
                <Globe className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#9C6631] dark:text-[#d89b48] shrink-0" aria-hidden="true" />
                <span>{lang === 'en' ? 'عربي' : 'EN'}</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  clearKeepRamsaTimer();
                  handleClickSound();
                  const shouldScrollTop = scannerOpen || activeTab !== 'route';
                  setScannerOpen(false);
                  setActiveCraftId(null);
                  setActiveTab('route');
                  if (shouldScrollTop) {
                    window.scrollTo(0, 0);
                  }
                }}
                aria-label={copy.topSavedLabel}
                title={copy.topSavedLabel}
                aria-current={!scannerOpen && activeTab === 'route' ? 'page' : undefined}
                className={`relative h-8 w-8 sm:h-10 sm:w-10 rounded-lg border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                  !scannerOpen && activeTab === 'route'
                    ? 'border-[#7A1C24] dark:border-[#e56b55] bg-[#7A1C24]/10 dark:bg-[#e56b55]/15 text-[#7A1C24] dark:text-[#e56b55]'
                    : 'border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-[#57534E] dark:text-[#b8aea4] hover:border-[#9C6631] dark:hover:border-[#d89b48]'
                }`}
              >
                {!scannerOpen && activeTab === 'route' ? (
                  <BookmarkCheck className="w-4 h-4 shrink-0" />
                ) : (
                  <Bookmark className="w-4 h-4 shrink-0" />
                )}
                {totalSavedCount > 0 && (
                  <span className="absolute -top-1.5 -end-1.5 min-w-[17px] h-[17px] px-1 rounded-full bg-[#7A1C24] dark:bg-[#e56b55] text-white dark:text-[#fffaf5] text-[10px] font-bold leading-none tabular-nums flex items-center justify-center shadow-xs pointer-events-none">
                    {totalSavedCount > 99 ? '99+' : totalSavedCount}
                  </span>
                )}
              </button>
            </div>

            {/* Subtle Vertical Divider */}
            <span
              aria-hidden="true"
              className="hidden sm:block h-5 w-px bg-stone-300/60 dark:bg-[#26211c] sm:mx-1.5 shrink-0"
            />

            {/* Primary Action Buttons: Scan & Keep the Ramsa Going */}
            <div className="flex items-center gap-1 sm:gap-2 shrink-0">
              <button
                type="button"
                onClick={openScanner}
                aria-label={copy.scanBtn}
                title={copy.scanBtn}
                aria-pressed={scannerOpen}
                className="h-8 w-8 sm:h-10 sm:w-auto sm:px-3.5 rounded-lg bg-[#7A1C24] dark:bg-[#e56b55] text-white dark:text-[#fffaf5] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-95 ramsa-btn-tactile whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Camera className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline lg:hidden">{copy.headerScanBtnShort}</span>
                <span className="hidden lg:inline">{copy.headerScanBtn}</span>
              </button>

              <button
                type="button"
                onClick={navigateToKeepRamsa}
                aria-label={copy.headerKeepRamsa}
                title={copy.headerKeepRamsa}
                className="h-8 w-8 sm:h-10 sm:w-auto sm:px-3.5 rounded-lg bg-[#163827] dark:bg-[#26201c] border border-[#9C6631]/40 dark:border-[#3d332d] text-white dark:text-[#f5efe6] text-[11px] sm:text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:opacity-95 dark:hover:bg-[#26201c]/80 ramsa-btn-tactile whitespace-nowrap shrink-0 cursor-pointer"
              >
                <Send className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline whitespace-nowrap">{copy.headerKeepRamsa}</span>
              </button>

              {/* Top Navbar Three-Line (☰) Menu with Moderator Entry */}
              <div ref={headerMenuRef} className="relative shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    handleClickSound();
                    setHeaderMenuOpen((prev) => !prev);
                  }}
                  aria-label={headerMenuOpen ? copy.headerMenuCloseLabel : copy.headerMenuLabel}
                  aria-expanded={headerMenuOpen}
                  aria-haspopup="menu"
                  className={`h-8 w-8 sm:h-10 sm:w-10 rounded-lg border flex items-center justify-center transition-colors shrink-0 cursor-pointer ${
                    headerMenuOpen || (!scannerOpen && activeTab === 'moderator')
                      ? 'border-[#7A1C24] dark:border-[#e56b55] bg-[#7A1C24]/10 dark:bg-[#e56b55]/15 text-[#7A1C24] dark:text-[#e56b55]'
                      : 'border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-[#1C1917] dark:text-[#f5efe6] hover:border-[#9C6631] dark:hover:border-[#d89b48]'
                  }`}
                >
                  {headerMenuOpen ? (
                    <X className="w-4 h-4 shrink-0" />
                  ) : (
                    <Menu className="w-4 h-4 shrink-0" />
                  )}
                </button>

                {headerMenuOpen && (
                  <div
                    role="menu"
                    aria-label={copy.headerMoreShort}
                    className="absolute end-0 mt-2 w-60 rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] shadow-xl overflow-hidden z-50"
                  >
                    <SaduTrimDivider compact animate={false} />
                    <div className="p-2 space-y-1">
                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          clearKeepRamsaTimer();
                          handleClickSound();
                          setHeaderMenuOpen(false);
                          setScannerOpen(false);
                          setActiveCraftId(null);
                          setActiveTab('souq');
                          window.scrollTo(0, 0);
                        }}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl text-start text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6] hover:bg-[#FAF9F6] dark:hover:bg-[#0d0b09] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Store className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                        <span>{copy.souqTab}</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          clearKeepRamsaTimer();
                          handleClickSound();
                          setHeaderMenuOpen(false);
                          setScannerOpen(false);
                          setActiveCraftId(null);
                          setActiveTab('youth');
                          window.scrollTo(0, 0);
                        }}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl text-start text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6] hover:bg-[#FAF9F6] dark:hover:bg-[#0d0b09] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Handshake className="w-4 h-4 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                        <span>{copy.youthTab}</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          clearKeepRamsaTimer();
                          handleClickSound();
                          setHeaderMenuOpen(false);
                          setScannerOpen(false);
                          setActiveCraftId(null);
                          setActiveTab('dashboard');
                          void fetchDashboardState();
                          window.scrollTo(0, 0);
                        }}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl text-start text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6] hover:bg-[#FAF9F6] dark:hover:bg-[#0d0b09] flex items-center gap-2.5 cursor-pointer"
                      >
                        <BarChart3 className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                        <span>{copy.dashboardTab}</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          setHeaderMenuOpen(false);
                          navigateToFamilyFootprint();
                        }}
                        className="w-full min-h-[40px] px-3 py-2 rounded-xl text-start text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6] hover:bg-[#FAF9F6] dark:hover:bg-[#0d0b09] flex items-center gap-2.5 cursor-pointer"
                      >
                        <Plus className="w-4 h-4 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                        <span>{copy.headerPostFamilyBtn}</span>
                      </button>

                      <button
                        type="button"
                        role="menuitem"
                        onClick={() => {
                          handleClickSound();
                          setHeaderMenuOpen(false);
                          setLang((prev) => (prev === 'en' ? 'ar' : 'en'));
                        }}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl text-start text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6] hover:bg-[#FAF9F6] dark:hover:bg-[#0d0b09] flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <Globe className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                          <span>{lang === 'en' ? 'Switch to Arabic' : 'التبديل إلى الإنجليزية'}</span>
                        </span>
                        <span className="text-[11px] font-bold text-[#7A1C24] dark:text-[#d89b48]">
                          {lang === 'en' ? 'عربي' : 'EN'}
                        </span>
                      </button>

                      <div className="my-1 border-t border-[#E6E2DC] dark:border-[#26211c]" />

                      <button
                        type="button"
                        role="menuitem"
                        onClick={openModeratorFromMenu}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl text-start text-xs font-bold text-[#7A1C24] dark:text-[#e56b55] bg-[#FAF9F6] dark:bg-[#0d0b09] hover:bg-[#7A1C24]/8 dark:hover:bg-[#e56b55]/15 flex items-center justify-between gap-2 cursor-pointer"
                      >
                        <span className="inline-flex items-center gap-2.5">
                          <ShieldCheck className="w-4 h-4 shrink-0" />
                          <span>{lang === 'ar' ? 'المشرف' : 'Moderator'}</span>
                        </span>
                        <span className="text-[10px] font-semibold uppercase tracking-[0.1em] text-[#9C6631] dark:text-[#D4A36A]">
                          {moderatorUnlocked
                            ? lang === 'ar'
                              ? 'مفتوح'
                              : 'Unlocked'
                            : lang === 'ar'
                              ? 'دخول'
                              : 'Portal'}
                        </span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            </div>
          </div>
        </div>
        <SaduTrimDivider compact animate={false} />
      </header>

      {/* Main Content Canvas */}
      <main id="top" className="relative z-10 flex-1 w-full max-w-6xl mx-auto px-3.5 sm:px-6 pt-5 sm:pt-8 space-y-10">
        {scannerOpen ? (
          <CameraScannerModal
            isOpen={scannerOpen}
            lang={lang}
            onClose={() => setScannerOpen(false)}
            onResult={handleScannerResult}
            onSelectCraftFallback={(craftId) => {
              setScannerOpen(false);
              handleSelectCraft(craftId);
            }}
            onPlayClick={handleClickSound}
          />
        ) : activeTab === 'visitor' ? (
          activeCraft ? (
            /* DEDICATED CUSTOM PAGE FOR SELECTED / SCANNED EMIRATI TREASURE */
            <CraftDetailPage
              craft={activeCraft}
              lang={lang}
              isMuted={isMuted}
              isSavedCraft={dashboard.savedCraftIds.includes(activeCraft.id)}
              canOpenPostcardStudio={
                earnedBadgeCount >= 8 && dashboard.earnedBadgeIds.includes(activeCraft.id)
              }
              scanMethod={scanMethod}
              observedDetails={observedDetails}
              verifiedMakers={mergedDashboard.familyBusinesses}
              onBack={() => {
                clearKeepRamsaTimer();
                setActiveCraftId(null);
                window.scrollTo(0, 0);
              }}
              onSelectCraft={handleSelectCraft}
              onToggleSaveCraft={handleToggleSaveCraft}
              onOpenPostcardStudio={handleOpenPostcardStudioForCraft}
              onLoomTap={(stepIdx) => playLoomTap(isMuted, stepIdx)}
              onPlayClick={handleClickSound}
              onBadgeEarned={handleBadgeEarned}
              onSignupSubmit={handleSignupSubmit}
            />
          ) : (
            /* TRADITIONAL SOUQ VISITOR HOME */
            <>
              {/* SECTION 1 (ALONE): Hero Headline + Scan CTA + All 12 Emirati Treasures */}
              <section
                aria-labelledby="hero-headline"
                className={`relative rounded-2xl backdrop-blur-xs border overflow-hidden transition-colors duration-200 ${
                  isNightMode
                    ? 'bg-[#15120f]/90 border-[#26211c]'
                    : 'bg-[#FDFBF7]/94 border-[#E6E2DC]'
                }`}
              >
                <div className="relative">
                  {/* Upper Hero Stage with Day/Night Sky, Sun/Moon, Stars, Edge Palms & Layered Liwa Sand Dunes */}
                  <div className="relative overflow-hidden px-5 pt-5 pb-6 sm:px-8 sm:pt-8 sm:pb-6 lg:px-10 lg:pt-10 lg:pb-6">
                    <HeroAtmosphere isNightMode={isNightMode} />
                    <div className="relative z-10 grid grid-cols-1 lg:grid-cols-12 lg:grid-rows-[auto_1fr] gap-y-6 lg:gap-x-8 items-start">
                      <div className="lg:col-span-7 lg:col-start-1 lg:row-start-1 relative space-y-3.5 max-w-3xl min-w-0">
                        <div className="animate-hero-enter space-y-1.5">
                          <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A] leading-relaxed">
                            {copy.heroOverline}
                          </p>
                          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#57534E] dark:text-[#b8aea4]">
                            {copy.heroSubline}
                          </p>
                        </div>
                        <div
                          className="space-y-1.5 animate-hero-enter"
                          style={{ animationDelay: '110ms' }}
                        >
                          <h1
                            id="hero-headline"
                            className={`font-editorial text-3xl sm:text-5xl font-bold ${
                              lang === 'ar' ? 'leading-[1.4]' : 'leading-[1.1]'
                            } text-[#7A1C24] dark:text-[#f5efe6] [text-wrap:balance]`}
                          >
                            {lang === 'ar' ? (
                              <>
                                لكل حرفة في الظفرة{' '}
                                <span className="font-amiri italic text-[#7A1C24] dark:text-[#d89b48]">رمسة</span>.
                              </>
                            ) : (
                              <>
                                Every Craft Has a{' '}
                                <span className="font-amiri italic text-[#7A1C24] dark:text-[#d89b48]">Ramsa</span>.
                              </>
                            )}
                          </h1>
                          <p
                            lang="ar"
                            dir="rtl"
                            className={`font-arabic text-base sm:text-lg font-semibold leading-relaxed text-[#9C6631] dark:text-[#D4A36A] ${
                              lang === 'ar' ? 'text-right' : 'text-left'
                            }`}
                          >
                            {lang === 'ar' ? (
                              <>
                                حكايات السدو والخوص والتمور من قلب واحة ليوا —{' '}
                                <span className="font-amiri italic">رمسة</span>
                              </>
                            ) : (
                              <>
                                لكل حرفة في الظفرة <span className="font-amiri italic">رمسة</span> وحكاية
                              </>
                            )}
                          </p>
                        </div>
                        <p
                          className="text-sm sm:text-base leading-relaxed text-[#1C1917] dark:text-[#f5efe6]/90 max-w-2xl animate-hero-enter"
                          style={{ animationDelay: '170ms' }}
                        >
                          {copy.heroDesc}
                        </p>
                      </div>

                      <div
                        className="lg:col-span-5 lg:col-start-8 lg:row-start-1 lg:row-span-2 lg:self-center flex items-center justify-center animate-hero-enter"
                        style={{ animationDelay: '180ms' }}
                      >
                        <HeroHeritageIllustration lang={lang} onScanClick={openScanner} />
                      </div>

                      {/* Primary Camera Scan + Keep the Ramsa Going + Explore Al Dhafra Now! */}
                      <div
                        className="lg:col-span-7 lg:col-start-1 lg:row-start-2 lg:self-start grid grid-cols-3 sm:inline-flex sm:flex-nowrap items-stretch sm:items-center gap-1.5 sm:gap-2 w-full sm:w-auto animate-hero-enter"
                        style={{ animationDelay: '220ms' }}
                      >
                        <button
                          type="button"
                          onClick={openScanner}
                          className={`min-h-[42px] px-2 sm:px-3 lg:px-2.5 xl:px-3.5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#e56b55] text-white dark:text-[#fffaf5] text-xs sm:text-sm lg:text-xs xl:text-sm font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 hover:opacity-95 ramsa-btn-tactile sm:whitespace-nowrap text-center min-w-0 cursor-pointer ${
                            lang === 'ar' ? 'leading-relaxed' : 'leading-tight'
                          }`}
                        >
                          <Camera className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span>{copy.scanBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={navigateToKeepRamsa}
                          className={`min-h-[42px] px-2 sm:px-3 lg:px-2.5 xl:px-3.5 py-2 rounded-xl border border-[#7A1C24] dark:border-[#3d332d] bg-[#FAF9F6]/92 dark:bg-[#26201c]/95 text-[#7A1C24] dark:text-[#f5efe6] text-xs sm:text-sm lg:text-xs xl:text-sm font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 hover:bg-[#FAF9F6] dark:hover:bg-[#26201c] ramsa-btn-tactile sm:whitespace-nowrap text-center min-w-0 cursor-pointer ${
                            lang === 'ar' ? 'leading-relaxed' : 'leading-tight'
                          }`}
                        >
                          <Send className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span>{copy.keepRamsaQuickBtn}</span>
                        </button>

                        <button
                          type="button"
                          onClick={navigateToExploreAlDhafra}
                          className={`min-h-[42px] px-2 sm:px-3 lg:px-2.5 xl:px-3.5 py-2 rounded-xl border border-[#9C6631] dark:border-[#d89b48] bg-[#FAF9F6]/95 dark:bg-[#1f1a17]/95 text-[#9C6631] dark:text-[#d89b48] text-xs sm:text-sm lg:text-xs xl:text-sm font-semibold inline-flex items-center justify-center gap-1 sm:gap-1.5 hover:bg-[#9C6631]/10 dark:hover:bg-[#d89b48]/15 ramsa-btn-tactile sm:whitespace-nowrap text-center min-w-0 cursor-pointer ${
                            lang === 'ar' ? 'leading-relaxed' : 'leading-tight'
                          }`}
                        >
                          <Compass className="w-3.5 h-3.5 sm:w-4 sm:h-4 shrink-0" />
                          <span>{copy.exploreNowQuickBtn}</span>
                        </button>
                      </div>
                    </div>
                  </div>

                  {/* 12 Emirati Traditional Souq Treasures Grid (Craft names in Amiri font) */}
                  <div
                    className="relative z-10 px-5 pb-5 sm:px-8 sm:pb-8 lg:px-10 lg:pb-10 space-y-3 pt-4 border-t border-[#E6E2DC] dark:border-[#26211c] animate-hero-enter"
                    style={{ animationDelay: '300ms' }}
                  >
                    <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#b8aea4]">
                      {copy.exploreCraftsLabel}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
                      {CRAFT_LIST.map((craft) => {
                        const isSavedCraft = dashboard.savedCraftIds.includes(craft.id);
                        return (
                          <div
                            key={craft.id}
                            className="relative flex items-center gap-2 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] hover:border-[#7A1C24] dark:hover:border-[#e56b55] ramsa-card-tactile pr-2 rtl:pr-0 rtl:pl-2"
                          >
                            <button
                              type="button"
                              onClick={() => handleSelectCraft(craft.id)}
                              className="flex-1 min-w-0 min-h-[64px] px-3.5 py-2.5 text-start flex items-center gap-3 cursor-pointer"
                            >
                              <img
                                src={craft.imageUrl}
                                alt={lang === 'ar' ? craft.shortLabelAr : craft.shortLabel}
                                referrerPolicy="no-referrer"
                                className="w-11 h-11 rounded-lg object-cover shrink-0 border border-[#E6E2DC] dark:border-[#26211c]"
                              />
                              <div className="min-w-0">
                                <span className="block font-amiri text-sm font-bold text-[#1C1917] dark:text-[#f5efe6] leading-relaxed">
                                  {lang === 'ar' ? craft.shortLabelAr : craft.shortLabel}
                                </span>
                                <span className="block text-[11px] text-[#9C6631] dark:text-[#D4A36A] leading-relaxed mt-0.5 py-0.5 truncate">
                                  {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
                                </span>
                              </div>
                            </button>

                            <button
                              type="button"
                              onClick={() => handleToggleSaveCraft(craft.id, !isSavedCraft)}
                              aria-label={isSavedCraft ? copy.savedCraftBtn : copy.saveCraftBtn}
                              aria-pressed={isSavedCraft}
                              title={isSavedCraft ? copy.savedCraftBtn : copy.saveCraftBtn}
                              className={`min-h-[36px] min-w-[36px] rounded-lg flex items-center justify-center border ramsa-btn-tactile shrink-0 ${
                                isSavedCraft
                                  ? 'bg-[#1E4632] dark:bg-[#e56b55] border-[#1E4632] dark:border-[#e56b55] text-white'
                                  : 'bg-[#FFFFFF] dark:bg-[#15120f] border-[#E6E2DC] dark:border-[#26211c] text-[#57534E] dark:text-[#b8aea4] hover:border-[#1E4632]'
                              }`}
                            >
                              {isSavedCraft ? (
                                <BookmarkCheck className="w-4 h-4" />
                              ) : (
                                <Bookmark className="w-4 h-4" />
                              )}
                            </button>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                </div>
                <SaduTrimDivider />
              </section>

              {/* Al Dhafra Live Impact Section (Tadbeer Card Style) */}
              <ScrollReveal>
                <section
                  aria-label={lang === 'ar' ? 'نبض رمسة الحي في الظفرة' : "Ramsa's Live Impact on Al Dhafra"}
                  className="relative rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] overflow-hidden"
                >
                  <div className="p-5 sm:p-6 space-y-4">
                    <div className="space-y-1">
                      <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                        {lang === 'ar' ? 'مجتمع الظفرة والسوق' : 'AL DHAFRA COMMUNITY & SOUQ'}
                      </p>
                      <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#6e262c] dark:text-[#f5efe6]">
                        {lang === 'ar' ? 'نبض رمسة الحي في الظفرة' : "Ramsa's Live Impact on Al Dhafra"}
                      </h2>
                      <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#b8aea4]">
                        {lang === 'ar'
                          ? 'تفاعل مباشر عبر دولة الإمارات لاكتشاف حرف الظفرة وتراثها والطلب من أسرها ومنتجيها'
                          : 'Live engagement across the UAE as visitors discover Al Dhafra crafts and order from local makers'}
                      </p>
                    </div>

                    <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 pt-3 border-t border-[#E6E2DC] dark:border-[#26211c]">
                      <div className="flex flex-col items-center text-center space-y-1">
                        <span className="block text-[11px] sm:text-xs font-semibold text-[#57534E] dark:text-[#b8aea4] whitespace-nowrap">
                          {lang === 'ar' ? 'مسح الحرف' : 'Craft Scans'}
                        </span>
                        <span className="block text-xl sm:text-2xl font-bold tabular-nums text-[#6e262c] dark:text-[#d89b48]">
                          {mergedDashboard.traditionalSouqScans ?? 0}
                        </span>
                      </div>

                      <div className="flex flex-col items-center text-center space-y-1">
                        <span className="block text-[11px] sm:text-xs font-semibold text-[#57534E] dark:text-[#b8aea4] whitespace-nowrap">
                          {lang === 'ar' ? 'مشاهدات الحرف' : 'Craft Views'}
                        </span>
                        <span className="block text-xl sm:text-2xl font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
                          {Math.max(
                            mergedDashboard.traditionalCraftViews ?? 0,
                            liveScans?.length ?? 0,
                            Object.values(mergedDashboard.craftScanCounts || {}).reduce((a, b) => a + b, 0)
                          )}
                        </span>
                      </div>

                      <div className="flex flex-col items-center text-center space-y-1">
                        <span className="block text-[11px] sm:text-xs font-semibold text-[#57534E] dark:text-[#b8aea4] whitespace-nowrap">
                          {lang === 'ar' ? 'المشاريع العائلية المسجلة' : 'Registered Family Businesses'}
                        </span>
                        <span className="block text-xl sm:text-2xl font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
                          {Math.max(
                            mergedDashboard.familyBusinesses.filter((b) =>
                              isVerifiedFamilyBusiness(b)
                            ).length,
                            firestoreVerifiedMakers.length,
                            sheetVerifiedMakers.length
                          )}
                        </span>
                      </div>

                      <div className="flex flex-col items-center text-center space-y-1">
                        <span className="block text-[11px] sm:text-xs font-semibold text-[#57534E] dark:text-[#b8aea4] whitespace-nowrap">
                          {lang === 'ar' ? 'السفراء الشباب' : 'Youth Ambassadors'}
                        </span>
                        <span className="block text-xl sm:text-2xl font-bold tabular-nums text-[#6e262c] dark:text-[#d89b48]">
                          {Math.max(
                            0,
                            activeYouthAmbassadorsCount ??
                              firestoreCounters?.registeredAmbassadors ??
                              0
                          )}
                        </span>
                      </div>
                    </div>
                  </div>

                  <SaduTrimDivider compact />
                </section>
              </ScrollReveal>

              {/* SECTION 2 (STANDALONE): Traditional Emirati Weaver Showcase */}
              <ScrollReveal>
                <section
                  id="weaver-showcase-section"
                  aria-label={lang === 'ar' ? 'الحرفية الإماراتية في واحة ليوا' : 'Al Dhafra Master Weaver Showcase'}
                  className="relative rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] overflow-hidden"
                >
                  <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
                    <div className="lg:col-span-7 relative min-h-[260px] sm:min-h-[320px] bg-[#EFECE6] dark:bg-[#0d0b09]">
                      <img
                        src={HERO_IMAGE_URL}
                        alt="Elder Emirati artisan woman wearing a traditional Emirati burqa, full black niqab, black abaya, and full-length black gloves with no skin showing, weaving Al-Sadu wool on a ground loom inside a palm-frond arish"
                        referrerPolicy="no-referrer"
                        className="w-full h-full object-cover aspect-[16/9] lg:aspect-auto lg:h-full"
                      />
                    </div>

                    <div className="lg:col-span-5 p-5 sm:p-8 flex flex-col justify-center gap-4 relative">
                      <DatePalmAccent
                        className="hidden sm:block absolute bottom-2 right-2 w-28 h-28 opacity-40"
                        flip
                        swaying={breezeActive}
                      />
                      <div className="relative space-y-2.5">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                          {lang === 'ar' ? 'مزيرعة وواحة ليوا · الظفرة' : 'MEZAIRA’A & LIWA OASIS · AL DHAFRA'}
                        </p>
                        <h2 className="font-editorial text-2xl sm:text-3xl font-bold text-[#7A1C24] dark:text-[#f5efe6]">
                          {lang === 'ar'
                            ? 'الأيدي الأمينة التي تحفظ تراث السدو'
                            : 'Traditional Al-Sadu Weaving in the Palm Arish'}
                        </h2>
                        <p className="text-sm sm:text-base leading-relaxed text-[#57534E] dark:text-[#b8aea4]">
                          {lang === 'ar'
                            ? 'تحت ظلال العريش المصنوع من جريد النخل في مزيرعة، تواصل الأمهات والجدات نسج السدو بصبرٍ وإتقانٍ لتبقى حكايات الظفرة حيّة للأجيال.'
                            : 'Beneath shaded palm-frond arish courtyards in Mezaira’a, Emirati women preserve centuries-old ground-loom geometry—passing patience, pattern, and family memory to the next generation.'}
                        </p>
                        <button
                          type="button"
                          onClick={() => handleSelectCraft('al-sadu')}
                          className="mt-2 min-h-[44px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#e56b55] text-white dark:text-[#fffaf5] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95 ramsa-btn-tactile"
                        >
                          <span>{copy.previewBtn}</span>
                        </button>
                      </div>
                    </div>
                  </div>
                  <SaduTrimDivider compact />
                </section>
              </ScrollReveal>

              {/* SECTION 3 (STANDALONE): Liwa Oasis Date Palm Lore */}
              <ScrollReveal delayMs={60}>
                <section
                  id="liwa-date-palm-section"
                  aria-label={copy.oasisWisdomTitle}
                  className="relative rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] p-5 sm:p-7 overflow-hidden"
                >
                  <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
                    <div className="md:col-span-4 flex items-center justify-center">
                      <button
                        type="button"
                        onClick={handleCyclePalmLore}
                        aria-label={copy.tapPalmHint}
                        className="group relative w-40 h-40 rounded-2xl bg-[#FAF9F6] dark:bg-[#0d0b09] border border-[#E6E2DC] dark:border-[#26211c] hover:border-[#1E4632] dark:hover:border-[#e56b55] flex items-center justify-center ramsa-card-tactile cursor-pointer overflow-hidden"
                      >
                        <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                          <DatePalmAccent className="w-32 h-32 opacity-95 -ml-6" swaying={breezeActive} />
                          <DatePalmAccent className="absolute w-24 h-24 opacity-65 ml-10 mt-4" flip swaying={breezeActive} />
                        </div>
                      </button>
                    </div>

                    <div className="md:col-span-8 space-y-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                          {copy.oasisWisdomTitle}
                        </p>
                        <button
                          type="button"
                          onClick={() => {
                            handleClickSound();
                            const next = !breezeActive;
                            setBreezeActive(next);
                            setOasisBreezeActive(next, isMuted);
                          }}
                          className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 ramsa-btn-tactile ${
                            breezeActive
                              ? 'bg-[#1E4632] dark:bg-[#e56b55] text-white border-[#1E4632]'
                              : 'bg-[#FAF9F6] dark:bg-[#0d0b09] border-[#E6E2DC] dark:border-[#26211c] text-[#1C1917] dark:text-[#f5efe6]'
                          }`}
                        >
                          <Wind className="w-3.5 h-3.5 shrink-0" />
                          <span>{breezeActive ? copy.breezeBtnOn : copy.breezeBtnOff}</span>
                        </button>
                      </div>

                      <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#f5efe6]">
                        {lang === 'ar' ? currentPalmLore.titleAr : currentPalmLore.titleEn}
                      </h2>
                      <p className="text-sm sm:text-base leading-relaxed text-[#1C1917] dark:text-[#f5efe6]/90">
                        {lang === 'ar' ? currentPalmLore.bodyAr : currentPalmLore.bodyEn}
                      </p>
                      <button
                        type="button"
                        onClick={handleCyclePalmLore}
                        className="text-xs font-semibold text-[#1E4632] dark:text-[#e56b55] hover:underline"
                      >
                        {copy.tapPalmHint} →
                      </button>
                    </div>
                  </div>
                </section>
              </ScrollReveal>

              <SaduTrimDivider compact className="rounded-full" />

              {/* Explore Al Dhafra Regional Destinations + Saved Routes & Google Maps */}
              <ExploreAlDhafra
                lang={lang}
                savedRouteIds={dashboard.savedRouteIds}
                onToggleRoute={handleToggleRoute}
                onPlayClick={handleClickSound}
                onOpenRouteTab={() => {
                  clearKeepRamsaTimer();
                  setActiveTab('route');
                  window.scrollTo(0, 0);
                }}
                onOpenSouqTab={() => {
                  clearKeepRamsaTimer();
                  setActiveTab('souq');
                  window.scrollTo(0, 0);
                }}
              />

              <SaduTrimDivider compact className="rounded-full" />

              {/* Keep the Ramsa Going */}
              <KeepRamsaGoingForm
                lang={lang}
                verifiedMakers={mergedDashboard.familyBusinesses}
                hideTeamEmailCard
                onPlayClick={handleClickSound}
                onSignupSubmit={handleSignupSubmit}
              />
            </>
          )
        ) : activeTab === 'souq' ? (
          <AlDhafraSouqView
            lang={lang}
            businesses={mergedDashboard.familyBusinesses}
            savedBusinessIds={dashboard.savedBusinessIds || []}
            focusedCraftId={souqFocusedCraftId}
            exploredCraftIds={exploredCraftIds}
            lastSubmittedBusinessId={lastSubmittedBusinessId}
            cachedBusinessSubmissions={cachedBusinessSubmissions}
            onRemoveCachedBusinessSubmission={handleRemoveCachedBusinessSubmission}
            onDeleteBusiness={handleDeleteOwnBusiness}
            onSellerSignOut={() => {
              setCachedBusinessSubmissions([]);
              setLastSubmittedBusinessId(undefined);
            }}
            openFamilyFormSignal={familyFormOpenSignal}
            openSellerPanelSignal={sellerPanelOpenSignal}
            highlightFamilySection={highlightFamilySection}
            onCreateBusiness={handleCreateBusiness}
            onExploreCraft={handleExploreCraftInSouq}
            onClearFocusedCraft={() => setSouqFocusedCraftId(null)}
            onToggleSaveBusiness={handleToggleSaveBusiness}
            onNavigatePostBusiness={navigateToFamilyFootprint}
            onNavigateSellerSignIn={navigateToSellerSignIn}
            onNavigateKeepRamsa={navigateToKeepRamsa}
            onMakerProfileView={handleMakerProfileView}
            onPlayClick={handleClickSound}
          />
        ) : activeTab === 'route' ? (
          <MyDhafraRouteView
            lang={lang}
            savedCraftIds={dashboard.savedCraftIds}
            savedRouteIds={dashboard.savedRouteIds}
            verifiedBusinesses={mergedDashboard.familyBusinesses}
            savedBusinessIds={dashboard.savedBusinessIds || []}
            onToggleSaveCraft={handleToggleSaveCraft}
            onToggleSaveBusiness={handleToggleSaveBusiness}
            onOpenCraft={(craftId) => handleSelectCraft(craftId)}
            onToggleRoute={handleToggleRoute}
            onPlayClick={handleClickSound}
            onBackToVisitor={() => {
              clearKeepRamsaTimer();
              handleClickSound();
              setActiveTab('visitor');
              window.scrollTo(0, 0);
            }}
          />
        ) : activeTab === 'badges' ? (
          <MyBadgesView
            lang={lang}
            isNightMode={isNightMode}
            earnedBadgeIds={dashboard.earnedBadgeIds}
            savedRouteIds={dashboard.savedRouteIds}
            activeCraftCursor={effectiveCraftCursor}
            selectedPostcardCraftId={postcardCraftId}
            certificateDisplayName={certificateDisplayName}
            certificateClaimedAt={certificateClaimedAt}
            isNameLocked={certificateNameLocked}
            isCurrentNameSynced={Boolean(lastSyncedCertKey)}
            hasConsent={certificateConsentAgreed}
            onSelectCraftCursor={handleSelectCraftCursor}
            onSelectPostcardCraftId={setPostcardCraftId}
            onPlayCraftGame={(craftId) => handleSelectCraft(craftId)}
            onPlayClick={handleClickSound}
            onSaveCertificate={handleSaveCertificate}
            onBackToVisitor={() => {
              clearKeepRamsaTimer();
              handleClickSound();
              setActiveTab('visitor');
              window.scrollTo(0, 0);
            }}
          />
        ) : activeTab === 'youth' ? (
          <RamsaYouthSection
            lang={lang}
            exploredCraftIds={exploredCraftIds}
            onOpenSouq={(craftId) => {
              clearKeepRamsaTimer();
              setScannerOpen(false);
              setActiveCraftId(null);
              setSouqFocusedCraftId(craftId ?? null);
              setActiveTab('souq');
              window.scrollTo(0, 0);
            }}
            onPlayClick={handleClickSound}
            onPlayConfirm={() => playConfirmationPop(isMuted)}
            onBackToVisitor={() => {
              clearKeepRamsaTimer();
              handleClickSound();
              setActiveTab('visitor');
              window.scrollTo(0, 0);
            }}
          />
        ) : activeTab === 'moderator' && moderatorUnlocked ? (
          <ModeratorPortal
            lang={lang}
            serverBusinesses={dashboard.familyBusinesses}
            sheetBusinesses={sheetVerifiedMakers}
            serverSignups={dashboard.recentSignups}
            dismissedBusinessKeys={effectiveDismissedBusinessKeys}
            onServerDashboardUpdated={(nextDash) =>
              setDashboard((prev) => applyServerStatePreservingLocal(nextDash, prev))
            }
            onBusinessResolved={(updatedBiz, previousBiz) => {
              const updatedSubId = updatedBiz.submissionId?.trim().toUpperCase();
              const prevSubId = previousBiz?.submissionId?.trim().toUpperCase();
              const newKey = `${updatedBiz.businessName.trim().toLowerCase()}|${updatedBiz.contact.trim().toLowerCase()}`;
              const oldKey = previousBiz
                ? `${previousBiz.businessName.trim().toLowerCase()}|${previousBiz.contact.trim().toLowerCase()}`
                : '';
              const isApprovedLive = isVerifiedFamilyBusiness(updatedBiz);
              const matchesBiz = (candidate: FamilyBusiness) => {
                if (candidate.id === updatedBiz.id) return true;
                if (previousBiz && candidate.id === previousBiz.id) return true;
                const candSubId = candidate.submissionId?.trim().toUpperCase();
                if (updatedSubId && candSubId && candSubId === updatedSubId) return true;
                if (prevSubId && candSubId && candSubId === prevSubId) return true;
                const candKey = `${candidate.businessName.trim().toLowerCase()}|${candidate.contact.trim().toLowerCase()}`;
                if (oldKey && oldKey !== '|' && candKey === oldKey) return true;
                return false;
              };

              setFirestoreVerifiedMakers((prev) => {
                const withoutOld = prev.filter((m) => !matchesBiz(m));
                return isApprovedLive ? [updatedBiz, ...withoutOld] : withoutOld;
              });

              const keysToSuppressFromSheet = new Set<string>();
              if (oldKey && oldKey !== '|') keysToSuppressFromSheet.add(oldKey);
              if (!isApprovedLive && newKey && newKey !== '|') {
                keysToSuppressFromSheet.add(newKey);
              }
              if (keysToSuppressFromSheet.size > 0) {
                setSupersededSheetKeys((prev) =>
                  Array.from(new Set([...keysToSuppressFromSheet, ...prev])).slice(0, 200)
                );
              }
              if (!isApprovedLive && (updatedSubId || prevSubId)) {
                const ids = [updatedSubId, prevSubId].filter(Boolean) as string[];
                setSupersededSheetSubIds((prev) =>
                  Array.from(new Set([...ids, ...prev])).slice(0, 200)
                );
              } else if (isApprovedLive && (updatedSubId || prevSubId)) {
                const ids = new Set([updatedSubId, prevSubId].filter(Boolean) as string[]);
                setSupersededSheetSubIds((prev) => prev.filter((id) => !ids.has(id)));
              }

              setSheetVerifiedMakers((prev) =>
                prev.filter((b) => {
                  if (matchesBiz(b)) return false;
                  const bKey = `${b.businessName.trim().toLowerCase()}|${b.contact.trim().toLowerCase()}`;
                  return !keysToSuppressFromSheet.has(bKey);
                })
              );

              setDashboard((prev) => {
                let matched = false;
                const nextList = prev.familyBusinesses.map((b) => {
                  if (matchesBiz(b)) {
                    matched = true;
                    return { ...b, ...updatedBiz, id: b.id };
                  }
                  return b;
                });
                return {
                  ...prev,
                  familyBusinesses:
                    matched || !isApprovedLive ? nextList : [updatedBiz, ...nextList],
                };
              });
            }}
            onBusinessDeleted={(firestoreDocId, serverBizId, businessKey) => {
              if (firestoreDocId) {
                setFirestoreVerifiedMakers((prev) =>
                  prev.filter((m) => m.id !== firestoreDocId)
                );
              }
              setDashboard((prev) => {
                const nextBusinesses = prev.familyBusinesses.filter((b) => {
                  if (firestoreDocId && b.id === firestoreDocId) return false;
                  if (serverBizId && b.id === serverBizId) return false;
                  const bKey = `${b.businessName.trim().toLowerCase()}|${b.contact.trim().toLowerCase()}`;
                  if (businessKey && bKey === businessKey) return false;
                  return true;
                });
                const idsToRemove = new Set<string>();
                if (firestoreDocId) idsToRemove.add(firestoreDocId);
                if (serverBizId) idsToRemove.add(serverBizId);
                for (const b of prev.familyBusinesses) {
                  const bKey = `${b.businessName.trim().toLowerCase()}|${b.contact.trim().toLowerCase()}`;
                  if (businessKey && bKey === businessKey) idsToRemove.add(b.id);
                }
                const existingSaved = prev.savedBusinessIds || [];
                const nextSaved = existingSaved.filter((id) => !idsToRemove.has(id));
                if (nextSaved.length !== existingSaved.length) {
                  const existingLocal = initialLocalProgress.current;
                  persistLocalProgressUpdate({
                    earnedBadgeIds: existingLocal?.earnedBadgeIds ?? prev.earnedBadgeIds,
                    savedCraftIds: existingLocal?.savedCraftIds ?? prev.savedCraftIds,
                    savedRouteIds: existingLocal?.savedRouteIds ?? prev.savedRouteIds,
                    savedBusinessIds: nextSaved,
                    exploredCraftIds: existingLocal?.exploredCraftIds ?? exploredCraftIds,
                  });
                }
                return {
                  ...prev,
                  familyBusinesses: nextBusinesses,
                  savedBusinessIds: nextSaved,
                };
              });
              if (businessKey) {
                setSheetVerifiedMakers((prev) =>
                  prev.filter(
                    (b) =>
                      `${b.businessName.trim().toLowerCase()}|${b.contact.trim().toLowerCase()}` !==
                      businessKey
                  )
                );
                setLocalDeletedBusinessKeys((prev) => {
                  const next = Array.from(new Set([businessKey, ...prev])).slice(0, 200);
                  try {
                    localStorage.setItem('ramsa_deleted_business_keys', JSON.stringify(next));
                  } catch {
                    // Ignore storage error
                  }
                  return next;
                });
              }
            }}
            onBackToVisitor={() => {
              clearKeepRamsaTimer();
              setActiveTab('visitor');
              setActiveCraftId(null);
              window.scrollTo(0, 0);
            }}
            onLockLogout={() => {
              try {
                sessionStorage.removeItem(MODERATOR_SESSION_KEY);
              } catch {
                // Ignore storage error
              }
              setModeratorUnlocked(false);
              clearKeepRamsaTimer();
              setActiveTab('visitor');
              setActiveCraftId(null);
              window.scrollTo(0, 0);
            }}
            onPlayClick={handleClickSound}
            onPlayConfirm={() => playConfirmationPop(isMuted)}
          />
        ) : (
          <LocalMakerDashboard
            lang={lang}
            dashboard={mergedDashboard}
            onRefresh={() => {
              handleClickSound();
              fetchDashboardState();
            }}
            onJumpToVisitor={() => {
              clearKeepRamsaTimer();
              handleClickSound();
              setActiveTab('visitor');
              window.scrollTo(0, 0);
            }}
            onPlayClick={handleClickSound}
          />
        )}
      </main>

      <ModeratorPasscodeModal
        isOpen={moderatorModalOpen}
        lang={lang}
        onClose={() => setModeratorModalOpen(false)}
        onUnlocked={() => {
          try {
            sessionStorage.setItem(MODERATOR_SESSION_KEY, 'true');
          } catch {
            // Ignore storage error
          }
          setModeratorUnlocked(true);
          setModeratorModalOpen(false);
          setScannerOpen(false);
          setActiveCraftId(null);
          setActiveTab('moderator');
          void fetchDashboardState();
          window.scrollTo(0, 0);
        }}
        onPlayClick={handleClickSound}
        onPlayConfirm={() => playConfirmationPop(isMuted)}
      />

      {/* Bilingual Heritage Footer (positioned cleanly above fixed bottom navigation clearance) */}
      <SiteFooter
        lang={lang}
        logoSrc={HEADER_LOGO_SRC}
        onScrollHome={() => {
          clearKeepRamsaTimer();
          const leavingView = scannerOpen || activeTab !== 'visitor' || activeCraftId !== null;
          setScannerOpen(false);
          setActiveTab('visitor');
          setActiveCraftId(null);
          if (leavingView) {
            window.scrollTo(0, 0);
          } else {
            window.scrollTo({ top: 0, behavior: 'smooth' });
          }
        }}
        onNavigateYouth={() => {
          clearKeepRamsaTimer();
          setScannerOpen(false);
          setActiveTab('youth');
          setActiveCraftId(null);
          window.scrollTo(0, 0);
        }}
        onNavigatePostBusiness={navigateToFamilyFootprint}
        onNavigateKeepRamsa={navigateToKeepRamsa}
        onPlayClick={handleClickSound}
      />

      <OfflineIndicator isOnline={isOnline} lang={lang} />

      {/* Subtle Active Craft Emblem Indicator on Touch/Mobile Screens (Tier 1 Reward >= 4/12) */}
      {effectiveCraftCursor !== 'default' && (() => {
        const activeOption = getCraftCursorOption(effectiveCraftCursor);
        const emblemLabel = lang === 'ar' ? activeOption.titleAr : activeOption.titleEn;
        return (
          <button
            type="button"
            onClick={() => {
              clearKeepRamsaTimer();
              handleClickSound();
              setScannerOpen(false);
              setActiveTab('badges');
              window.setTimeout(() => {
                document
                  .getElementById('craft-cursor-studio-section')
                  ?.scrollIntoView({ behavior: 'smooth', block: 'start' });
              }, 60);
            }}
            aria-label={
              lang === 'ar'
                ? `شارة الحرفة النشطة: ${emblemLabel}`
                : `Active craft emblem: ${emblemLabel}`
            }
            title={emblemLabel}
            className="print:hidden fixed bottom-[68px] sm:bottom-[72px] end-3 sm:end-4 z-30 flex items-center justify-center gap-1.5 md:gap-2 p-2 md:px-3 md:py-1.5 rounded-full bg-[#FFFFFF]/95 dark:bg-[#131B24]/95 border border-[#1E4632]/40 dark:border-[#7CD4A6]/45 shadow-sm backdrop-blur-md text-[11px] font-semibold text-[#1C1917] dark:text-[#EDEAE4] max-w-[calc(100vw-24px)] box-border overflow-hidden cursor-pointer"
          >
            <img
              src={buildCursorDataUri(activeOption.svgMarkup)}
              alt=""
              aria-hidden="true"
              className="w-4 h-4 object-contain shrink-0 select-none"
            />
            <span className="hidden md:[@media(pointer:fine)]:inline max-w-[130px] truncate whitespace-nowrap">{emblemLabel}</span>
          </button>
        );
      })()}

      {/* Fixed Bottom Tab Bar (5 Tabs: Visitor Experience · Al Dhafra Souq · My Badges · Ramsa Youth · Ramsa Insights) */}
      <nav
        aria-label="Primary application navigation"
        className="print:hidden fixed bottom-0 left-0 right-0 z-40 h-[62px] sm:h-16 px-1 sm:px-2 bg-[#FFFFFF]/95 dark:bg-[#15120f]/95 backdrop-blur-md border-t border-[#E6E2DC] dark:border-[#26211c]"
      >
        <div className="grid grid-cols-5 w-full h-full">
          <button
            type="button"
            onClick={() => {
              clearKeepRamsaTimer();
              handleClickSound();
              const shouldScrollTop = scannerOpen || activeTab !== 'visitor';
              setScannerOpen(false);
              setActiveTab('visitor');
              if (shouldScrollTop) {
                window.scrollTo(0, 0);
              }
            }}
            aria-label={copy.visitorTab}
            aria-current={!scannerOpen && activeTab === 'visitor' ? 'page' : undefined}
            className={`min-h-[48px] h-full flex flex-col items-center justify-center w-full gap-0.5 text-[11px] leading-relaxed sm:text-xs font-semibold transition-colors px-1 cursor-pointer ${
              !scannerOpen && activeTab === 'visitor'
                ? 'text-[#7A1C24] dark:text-[#e56b55]'
                : 'text-[#57534E] dark:text-[#b8aea4] hover:text-[#1C1917] dark:hover:text-[#f5efe6]'
            }`}
          >
            <Compass className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
            <span className="sm:hidden whitespace-nowrap truncate max-w-full py-0.5 leading-relaxed">{copy.visitorTabShort}</span>
            <span className="hidden sm:inline whitespace-nowrap truncate max-w-full py-0.5 leading-relaxed">{copy.visitorTab}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              clearKeepRamsaTimer();
              handleClickSound();
              const shouldScrollTop = scannerOpen || activeTab !== 'souq';
              setScannerOpen(false);
              setActiveCraftId(null);
              setActiveTab('souq');
              if (shouldScrollTop) {
                window.scrollTo(0, 0);
              }
            }}
            aria-label={copy.souqTab}
            aria-current={!scannerOpen && activeTab === 'souq' ? 'page' : undefined}
            className={`min-h-[48px] h-full flex flex-col items-center justify-center w-full gap-0.5 text-[11px] leading-relaxed sm:text-xs font-semibold transition-colors px-1 cursor-pointer ${
              !scannerOpen && activeTab === 'souq'
                ? 'text-[#7A1C24] dark:text-[#e56b55]'
                : 'text-[#57534E] dark:text-[#b8aea4] hover:text-[#1C1917] dark:hover:text-[#f5efe6]'
            }`}
          >
            <Store className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
            <span className="sm:hidden whitespace-nowrap truncate max-w-full py-0.5 leading-relaxed">{copy.souqTabShort}</span>
            <span className="hidden sm:inline whitespace-nowrap truncate max-w-full py-0.5 leading-relaxed">{copy.souqTab}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              clearKeepRamsaTimer();
              handleClickSound();
              const shouldScrollTop = scannerOpen || activeTab !== 'badges';
              setScannerOpen(false);
              setActiveTab('badges');
              if (shouldScrollTop) {
                window.scrollTo(0, 0);
              }
            }}
            aria-label={`${copy.myBadgesTab} (${earnedBadgeCount}/${CRAFT_LIST.length})`}
            aria-current={!scannerOpen && activeTab === 'badges' ? 'page' : undefined}
            className={`min-h-[48px] h-full flex flex-col items-center justify-center w-full gap-0.5 text-[11px] leading-relaxed sm:text-xs font-semibold transition-colors px-1 cursor-pointer ${
              !scannerOpen && activeTab === 'badges'
                ? 'text-[#7A1C24] dark:text-[#e56b55]'
                : 'text-[#57534E] dark:text-[#b8aea4] hover:text-[#1C1917] dark:hover:text-[#f5efe6]'
            }`}
          >
            <span className="relative inline-flex">
              <Award className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
              <span
                aria-hidden="true"
                dir="ltr"
                className="absolute -top-1.5 -right-5 text-[10px] font-bold leading-none pointer-events-none tabular-nums text-[#9a6726] dark:text-[#d89b48]"
              >
                {earnedBadgeCount}/{CRAFT_LIST.length}
              </span>
            </span>
            <span className="sm:hidden whitespace-nowrap truncate max-w-full py-0.5 leading-relaxed">{copy.myBadgesTabShort}</span>
            <span className="hidden sm:inline whitespace-nowrap truncate max-w-full py-0.5 leading-relaxed">{copy.myBadgesTab}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              clearKeepRamsaTimer();
              handleClickSound();
              const shouldScrollTop = scannerOpen || activeTab !== 'youth';
              setScannerOpen(false);
              setActiveTab('youth');
              setActiveCraftId(null);
              if (shouldScrollTop) {
                window.scrollTo(0, 0);
              }
            }}
            aria-label={copy.youthTab}
            aria-current={!scannerOpen && activeTab === 'youth' ? 'page' : undefined}
            className={`min-h-[48px] h-full flex flex-col items-center justify-center w-full gap-0.5 text-[11px] leading-relaxed sm:text-xs font-semibold transition-colors px-1 cursor-pointer ${
              !scannerOpen && activeTab === 'youth'
                ? 'text-[#7A1C24] dark:text-[#e56b55]'
                : 'text-[#57534E] dark:text-[#b8aea4] hover:text-[#1C1917] dark:hover:text-[#f5efe6]'
            }`}
          >
            <Handshake className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
            <span className="sm:hidden whitespace-nowrap truncate max-w-full py-0.5 leading-relaxed">{copy.youthTabShort}</span>
            <span className="hidden sm:inline whitespace-nowrap truncate max-w-full py-0.5 leading-relaxed">{copy.youthTab}</span>
          </button>

          <button
            type="button"
            onClick={() => {
              clearKeepRamsaTimer();
              handleClickSound();
              const shouldScrollTop = scannerOpen || activeTab !== 'dashboard';
              setScannerOpen(false);
              setActiveTab('dashboard');
              fetchDashboardState();
              if (shouldScrollTop) {
                window.scrollTo(0, 0);
              }
            }}
            aria-label={copy.dashboardTab}
            aria-current={!scannerOpen && activeTab === 'dashboard' ? 'page' : undefined}
            className={`min-h-[48px] h-full flex flex-col items-center justify-center w-full gap-0.5 text-[11px] leading-relaxed sm:text-xs font-semibold transition-colors px-1 cursor-pointer ${
              !scannerOpen && activeTab === 'dashboard'
                ? 'text-[#7A1C24] dark:text-[#e56b55]'
                : 'text-[#57534E] dark:text-[#b8aea4] hover:text-[#1C1917] dark:hover:text-[#f5efe6]'
            }`}
          >
            <BarChart3 className="w-[18px] h-[18px] sm:w-5 sm:h-5 shrink-0" />
            <span className="sm:hidden whitespace-nowrap truncate max-w-full py-0.5 leading-relaxed">{copy.dashboardTabShort}</span>
            <span className="hidden sm:inline whitespace-nowrap truncate max-w-full py-0.5 leading-relaxed">{copy.dashboardTab}</span>
          </button>
        </div>
      </nav>
    </div>
  );
}
