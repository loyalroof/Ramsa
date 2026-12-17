import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  Bookmark,
  BookmarkCheck,
  BookOpen,
  Check,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  ExternalLink,
  Flag,
  Globe,
  Handshake,
  KeyRound,
  Loader2,
  MapPin,
  MessageCircle,
  MessageSquare,
  PhoneCall,
  Plus,
  Search,
  Send,
  ShieldCheck,
  ShoppingBag,
  Store,
  X,
  ZoomIn,
} from 'lucide-react';
import {
  AL_DHAFRA_TOWN_AR,
  BUSINESS_CATEGORY_AR,
  CRAFT_HERITAGE_ENRICHMENT,
  CRAFT_LIST,
  CRAFT_STORIES,
} from '../data/heritageData';
import type { Lang } from '../i18n/translations';
import type {
  BusinessCategory,
  BusinessContactChannels,
  BusinessProduct,
  CraftId,
  FamilyBusiness,
  PrivacyConsentMetadata,
  YouthHelpRequest,
  YouthRequestCategory,
  YouthSubmission,
} from '../types';
import {
  extractNumericPrice,
  extractWebsiteUrl,
  extractWhatsappDigits,
  formatAedAmount,
  hasArabicScript,
  normalizeProductUnitTranslation,
  normalizeWebsiteUrl,
  translateOrTransliterateText,
} from '../utils/bilingualText';
import {
  type ProductRowDraft,
} from '../utils/businessMedia';
import {
  createYouthHelpRequestInFirestore,
  flagYouthRequestInFirestore,
  subscribeToYouthHelpRequests,
  subscribeToYouthSubmissions,
} from '../utils/firestoreDashboard';
import { renderTextWithLtrPhones } from '../utils/formatPhoneBidi';
import { sanitizeYouthRequesterName, validateStructuredYouthText } from '../utils/youthModeration';
import type { CachedBusinessSubmission } from '../utils/localProgress';
import { DatePalmAccent, SaduTrimDivider } from './SaduTrimDivider';
import { ScrollReveal } from './ScrollReveal';
import { FamilyBusinessesSection } from './FamilyBusinessesSection';
import { isVerifiedFamilyBusiness, toWesternDigits } from '../utils/businessStatus';
import { isNetworkOffline, useOnlineStatus } from '../hooks/useOnlineStatus';

/**
 * Formats a product price with automatic bilingual currency suffix (AED in English / درهم in Arabic).
 * Automatically strips legacy or duplicate "AED", "درهم", "د.إ" to prevent "AED AED" or mismatched currencies.
 */
export function formatBilingualAedPrice(rawPrice: unknown, isAr: boolean): string {
  if (rawPrice === null || rawPrice === undefined) {
    return isAr ? 'حسب الطلب' : 'On request';
  }
  const rawStr = String(rawPrice).trim();
  if (!rawStr) {
    return isAr ? 'حسب الطلب' : 'On request';
  }
  if (/^(?:on\s*request|حسب\s*الطلب|custom|free|مجاناً?)$/i.test(rawStr)) {
    return isAr ? 'حسب الطلب' : 'On request';
  }
  const western = toWesternDigits(rawStr);
  const cleaned = western
    .replace(/(?:AED|د\.?\s*إ\.?|درهم|Dhs?\.?)/gi, ' ')
    .trim()
    .replace(/\s+/g, ' ');

  if (!cleaned) {
    return isAr ? 'حسب الطلب' : 'On request';
  }

  return isAr ? `${cleaned} درهم` : `${cleaned} AED`;
}

export const formatAedPriceDisplay = formatBilingualAedPrice;

export type SouqFilterId = 'all' | 'dates' | 'textiles' | 'gear' | 'perfumery';

const INITIAL_VISIBLE_BUSINESSES = 3;
const BUSINESSES_REVEAL_STEP = 3;

interface SouqFilterOption {
  id: SouqFilterId;
  en: string;
  ar: string;
}

const SOUQ_FILTER_OPTIONS: SouqFilterOption[] = [
  { id: 'all', en: 'All', ar: 'الكل' },
  { id: 'dates', en: 'Liwa Date Harvests', ar: 'مواسم تمور ليوا' },
  { id: 'textiles', en: 'Sadu, Khoos & Burqa', ar: 'السدو والخوص والبرقع' },
  { id: 'gear', en: 'Falconry, Qirba & Mandoos', ar: 'الصقارة والقربة والمندوس' },
  { id: 'perfumery', en: 'Mukhallat & Bukhoor', ar: 'المخلطات والعود والبخور' },
];

const TOWN_SEARCH_ALIASES: Record<string, string[]> = {
  'liwa oasis': ['liwa', 'mezairaa', 'mezaira’a', 'ليوا', 'واحة ليوا', 'مزيرعة'],
  'mezaira’a': ['mezairaa', 'liwa', 'مزيرعة', 'ليوا'],
  'madinat zayed': ['zayed', 'bida zayed', 'مدينة زايد', 'بدع زايد'],
  'al mirfa': ['mirfa', 'marfa', 'المرفأ', 'مرفأ'],
  'al sila': ['sila', 'sila’a', 'السلع', 'سلع'],
  ghayathi: ['ghayathi', 'غياثي'],
  'delma island': ['dalma', 'delma', 'island', 'دلما', 'جزيرة دلما'],
};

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

interface DynamicMakerTranslation {
  businessName: string;
  familyOwner: string;
  offerings: string;
  town: string;
  products?: string[];
}

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF]/;

function buildMakerCacheKey(biz: FamilyBusiness, lang: Lang): string {
  const prodsSig = Array.isArray(biz.products) ? biz.products.map((p) => p.name).join('^') : '';
  return `${biz.id}:${lang}:${biz.businessName}|${biz.familyOwner}|${biz.offerings}|${biz.town}|${prodsSig}`;
}

function matchesSouqFilter(biz: FamilyBusiness, filterId: SouqFilterId): boolean {
  if (filterId === 'all') return true;

  const category: BusinessCategory = biz.category;
  const combinedText = `${biz.businessName} ${biz.arabicName || ''} ${biz.offerings} ${biz.offeringsAr || ''} ${category}`.toLowerCase();

  if (filterId === 'dates') {
    return (
      category === 'Dates & Date Pots' ||
      /date|dibs|khalas|dabbas|kharas|palm grove|تمر|تمور|دبس|خرس|رطب|نخيل/.test(combinedText)
    );
  }

  if (filterId === 'textiles') {
    return (
      category === 'Al-Sadu & Textiles' ||
      category === 'Khoos Palm Craft' ||
      category === 'Tallie Embroidery' ||
      category === 'Burqa & Leathercraft' ||
      /sadu|khoos|tallie|burqa|loom|weave|سدو|خوص|تلي|برقع|نسيج/.test(combinedText)
    );
  }

  if (filterId === 'gear') {
    return (
      category === 'Falconry & Desert Gear' ||
      category === 'Mandoos & Perfumery' ||
      category === 'Dallah & Majlis' ||
      /falcon|qirba|mandoos|dallah|majlis|leather|chest|صقر|صقار|قربة|مندوس|دلة|مجلس/.test(combinedText)
    );
  }

  if (filterId === 'perfumery') {
    return (
      category === 'Bukhoor & Oud' ||
      (category === 'Mandoos & Perfumery' &&
        /mukhallat|bukhoor|bakhoor|oud|perfum|attar|tolah|مخلط|بخور|عود|عطر|تولة/.test(combinedText)) ||
      /mukhallat|bukhoor|bakhoor|oud|perfum|attar|tolah|مخلط|بخور|عود|عطر|تولة/.test(combinedText)
    );
  }

  return true;
}

interface AlDhafraSouqViewProps {
  lang: Lang;
  businesses: FamilyBusiness[];
  savedBusinessIds: string[];
  focusedCraftId?: CraftId | null;
  exploredCraftIds?: CraftId[];
  lastSubmittedBusinessId?: string;
  cachedBusinessSubmissions?: CachedBusinessSubmission[];
  onRemoveCachedBusinessSubmission?: (submissionId: string) => void;
  openFamilyFormSignal?: number;
  openSellerPanelSignal?: number;
  highlightFamilySection?: boolean;
  onCreateBusiness: (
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
  ) => Promise<{ submissionId?: string; businessName?: string; hasPendingUpdate?: boolean } | void>;
  onExploreCraft?: (craftId: CraftId) => void;
  onClearFocusedCraft?: () => void;
  onToggleSaveBusiness: (businessId: string, nextSaved: boolean) => void;
  onNavigatePostBusiness: () => void;
  onNavigateSellerSignIn?: () => void;
  onNavigateKeepRamsa: () => void;
  onMakerProfileView?: (business: FamilyBusiness) => void;
  onDeleteBusiness?: (
    submissionId: string,
    businessInfo?: { businessName?: string; contact?: string }
  ) => Promise<void>;
  onSellerSignOut?: () => void;
  onPlayClick: () => void;
}

export const AlDhafraSouqView: React.FC<AlDhafraSouqViewProps> = ({
  lang,
  businesses,
  savedBusinessIds,
  focusedCraftId = null,
  exploredCraftIds = [],
  lastSubmittedBusinessId,
  cachedBusinessSubmissions,
  onRemoveCachedBusinessSubmission,
  openFamilyFormSignal = 0,
  openSellerPanelSignal = 0,
  highlightFamilySection = false,
  onCreateBusiness,
  onExploreCraft,
  onClearFocusedCraft,
  onToggleSaveBusiness,
  onNavigatePostBusiness,
  onNavigateSellerSignIn,
  onNavigateKeepRamsa,
  onMakerProfileView,
  onDeleteBusiness,
  onSellerSignOut,
  onPlayClick,
}) => {
  const isAr = lang === 'ar';
  const isOnline = useOnlineStatus();
  const [searchQuery, setSearchQuery] = useState('');
  const [activeFilter, setActiveFilter] = useState<SouqFilterId>('all');
  const [visibleBusinessCount, setVisibleBusinessCount] = useState(
    INITIAL_VISIBLE_BUSINESSES
  );
  const [copiedBizId, setCopiedBizId] = useState<string | null>(null);
  const [activeBizId, setActiveBizId] = useState<string | null>(null);
  const [photoIndices, setPhotoIndices] = useState<Record<string, number>>({});
  const [brokenPhotoKeys, setBrokenPhotoKeys] = useState<Record<string, boolean>>({});
  const [brokenProductImgKeys, setBrokenProductImgKeys] = useState<Record<string, boolean>>({});
  const [expandedProductMenus, setExpandedProductMenus] = useState<Record<string, boolean>>({});
  const [selectedProductsByBiz, setSelectedProductsByBiz] = useState<Record<string, number[]>>({});
  const [lightboxState, setLightboxState] = useState<{ bizId: string; prodIdx: number } | null>(
    null
  );
  const [openedCraftId, setOpenedCraftId] = useState<CraftId | null>(null);
  const [localSellerPanelSignal, setLocalSellerPanelSignal] = useState(0);
  const craftExplorerRef = useRef<HTMLElement | null>(null);

  const toggleProductSelection = (bizId: string, prodIdx: number) => {
    onPlayClick();
    setSelectedProductsByBiz((prev) => {
      const current = prev[bizId] || [];
      const exists = current.includes(prodIdx);
      const next = exists
        ? current.filter((idx) => idx !== prodIdx)
        : [...current, prodIdx].sort((a, b) => a - b);
      if (next.length === 0) {
        const copy = { ...prev };
        delete copy[bizId];
        return copy;
      }
      return { ...prev, [bizId]: next };
    });
  };

  useEffect(() => {
    if (!focusedCraftId) return;
    setOpenedCraftId((prev) => (prev === focusedCraftId ? null : prev));
    const timer = window.setTimeout(() => {
      craftExplorerRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
    return () => window.clearTimeout(timer);
  }, [focusedCraftId]);

  // Ask a Youth Ambassador state
  const [youthRequests, setYouthRequests] = useState<YouthHelpRequest[]>([]);
  const [approvedYouthSubmissions, setApprovedYouthSubmissions] = useState<YouthSubmission[]>([]);
  const [reqCategory, setReqCategory] = useState<YouthRequestCategory>('craft-info');
  const [reqVisitorName, setReqVisitorName] = useState('');
  const [reqQuestionText, setReqQuestionText] = useState('');
  const [submittingReq, setSubmittingReq] = useState(false);
  const [reqError, setReqError] = useState<string | null>(null);
  const [reqSuccess, setReqSuccess] = useState<string | null>(null);
  const [flaggingReqId, setFlaggingReqId] = useState<string | null>(null);

  useEffect(() => {
    if (!isOnline || isNetworkOffline()) return;
    const unsubReqs = subscribeToYouthHelpRequests((items) => setYouthRequests(items));
    const unsubSubs = subscribeToYouthSubmissions((items) =>
      setApprovedYouthSubmissions(items.filter((sub) => sub.status === 'approved'))
    );
    return () => {
      unsubReqs();
      unsubSubs();
    };
  }, [isOnline]);

  const handleCreateYouthRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    onPlayClick();
    setReqError(null);
    setReqSuccess(null);

    if (isNetworkOffline() || !isOnline) {
      setReqError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال بالإنترنت لإرسال استفسارك إلى سفراء رمسة.'
          : 'You are currently offline. Please reconnect to submit a question to Youth Ambassadors.'
      );
      return;
    }

    const validation = validateStructuredYouthText(reqQuestionText, 240);
    if (!validation.ok) {
      setReqError(isAr ? validation.reasonAr : validation.reasonEn);
      return;
    }

    const safeName = sanitizeYouthRequesterName(
      reqVisitorName,
      isAr ? 'زائر السوق' : 'Souq Visitor'
    );

    setSubmittingReq(true);
    try {
      const createdId = await createYouthHelpRequestInFirestore({
        category: reqCategory,
        questionText: validation.cleanText,
        requesterName: safeName,
        language: lang,
      });

      if (!createdId) {
        setReqError(
          isAr
            ? 'تعذر إرسال الطلب الآن. يرجى المحاولة مجددًا.'
            : 'Unable to submit your request right now. Please try again.'
        );
        return;
      }

      setReqQuestionText('');
      setReqVisitorName('');
      setReqSuccess(
        isAr
          ? 'تم إرسال استفسارك للمراجعة الإشرافية، وسيظهر لسفراء شباب رمسة فور اعتماده!'
          : 'Your question has been submitted for moderator review and will appear once approved!'
      );
    } finally {
      setSubmittingReq(false);
    }
  };

  const handleFlagYouthRequest = async (requestId: string) => {
    onPlayClick();
    if (isNetworkOffline() || !isOnline) {
      setReqError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا. يلزم الاتصال للإبلاغ عن استفسار.'
          : 'You are currently offline. Please reconnect to flag an inquiry.'
      );
      return;
    }
    setFlaggingReqId(requestId);
    try {
      const ok = await flagYouthRequestInFirestore(requestId);
      if (!ok) {
        setReqError(
          isAr
            ? 'تعذر إرسال البلاغ الآن. يرجى المحاولة لاحقًا.'
            : 'Unable to submit report right now. Please try again.'
        );
        return;
      }
      setYouthRequests((prev) =>
        prev.map((item) =>
          item.id === requestId ? { ...item, status: 'flagged', flagsCount: item.flagsCount + 1 } : item
        )
      );
    } finally {
      setFlaggingReqId(null);
    }
  };

  const [dynamicTranslations, setDynamicTranslations] = useState<
    Record<string, DynamicMakerTranslation>
  >({});
  const attemptedTranslationKeysRef = useRef<Set<string>>(new Set());
  const inFlightTranslationKeysRef = useRef<Set<string>>(new Set());

  const verifiedBusinesses = useMemo(
    () =>
      businesses.filter((biz) => {
        const raw = biz as unknown as Record<string, unknown>;
        if (
          raw.status === 'archived' ||
          raw.verificationStatus === 'archived' ||
          raw.archived === true ||
          raw.deleted === true ||
          raw.isDeleted === true
        ) {
          return false;
        }
        return isVerifiedFamilyBusiness(biz);
      }),
    [businesses]
  );

  useEffect(() => {
    if (!isOnline || isNetworkOffline()) return;
    const itemsToTranslate: Array<{
      id: string;
      cacheKey: string;
      businessName: string;
      familyOwner: string;
      offerings: string;
      town: string;
      products: string[];
    }> = [];

    for (const biz of verifiedBusinesses) {
      const cacheKey = buildMakerCacheKey(biz, lang);

      if (
        dynamicTranslations[cacheKey] ||
        attemptedTranslationKeysRef.current.has(cacheKey) ||
        inFlightTranslationKeysRef.current.has(cacheKey)
      ) {
        continue;
      }

      const prodNames = Array.isArray(biz.products)
        ? biz.products.map((p) => p.name.trim()).filter(Boolean)
        : [];

      if (lang === 'ar') {
        const hasArName = Boolean(
          biz.arabicName?.trim() || ARABIC_SCRIPT_RE.test(biz.businessName)
        );
        const hasArOwner =
          !biz.familyOwner.trim() ||
          Boolean(biz.familyOwnerAr?.trim() || ARABIC_SCRIPT_RE.test(biz.familyOwner));
        const hasArOfferings = Boolean(
          biz.offeringsAr?.trim() || ARABIC_SCRIPT_RE.test(biz.offerings)
        );
        const hasArTown = Boolean(
          AL_DHAFRA_TOWN_AR[biz.town] || ARABIC_SCRIPT_RE.test(biz.town)
        );
        const hasArProducts =
          prodNames.length === 0 ||
          (biz.products || []).every(
            (p) => Boolean(p.nameAr?.trim()) || ARABIC_SCRIPT_RE.test(p.name)
          );

        if (!hasArName || !hasArOwner || !hasArOfferings || !hasArTown || !hasArProducts) {
          itemsToTranslate.push({
            id: biz.id,
            cacheKey,
            businessName: biz.businessName,
            familyOwner: biz.familyOwner,
            offerings: biz.offerings,
            town: biz.town,
            products: prodNames,
          });
        }
      } else {
        const hasEnName = Boolean(
          biz.businessNameEn?.trim() || !ARABIC_SCRIPT_RE.test(biz.businessName)
        );
        const hasEnOwner =
          !biz.familyOwner.trim() ||
          Boolean(biz.familyOwnerEn?.trim() || !ARABIC_SCRIPT_RE.test(biz.familyOwner));
        const hasEnOfferings = Boolean(
          biz.offeringsEn?.trim() || !ARABIC_SCRIPT_RE.test(biz.offerings)
        );
        const hasEnTown = Boolean(
          AL_DHAFRA_TOWN_AR[biz.town] || !ARABIC_SCRIPT_RE.test(biz.town)
        );
        const hasEnProducts =
          prodNames.length === 0 ||
          (biz.products || []).every(
            (p) => Boolean(p.nameEn?.trim()) || !ARABIC_SCRIPT_RE.test(p.name)
          );

        if (!hasEnName || !hasEnOwner || !hasEnOfferings || !hasEnTown || !hasEnProducts) {
          itemsToTranslate.push({
            id: biz.id,
            cacheKey,
            businessName: biz.businessName,
            familyOwner: biz.familyOwner,
            offerings: biz.offerings,
            town: biz.town,
            products: prodNames,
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
          translations?: Record<string, DynamicMakerTranslation>;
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
  }, [lang, verifiedBusinesses, dynamicTranslations, isOnline]);

  const normalizedQuery = searchQuery.trim().toLowerCase();

  const filteredBusinesses = useMemo(() => {
    return verifiedBusinesses.filter((biz) => {
      if (!matchesSouqFilter(biz, activeFilter)) {
        return false;
      }

      if (!normalizedQuery) return true;

      const dyn = dynamicTranslations[buildMakerCacheKey(biz, lang)];
      const townKey = biz.town.trim().toLowerCase();
      const aliases = TOWN_SEARCH_ALIASES[townKey] || [];
      const searchableChunks = [
        biz.businessName,
        biz.arabicName || '',
        biz.businessNameEn || '',
        biz.familyOwner,
        biz.familyOwnerAr || '',
        biz.familyOwnerEn || '',
        biz.town,
        AL_DHAFRA_TOWN_AR[biz.town] || '',
        biz.category,
        BUSINESS_CATEGORY_AR[biz.category] || '',
        biz.offerings,
        biz.offeringsAr || '',
        biz.offeringsEn || '',
        ...(Array.isArray(biz.products) ? biz.products.map((p) => `${p.name} ${p.nameEn || ''} ${p.nameAr || ''} ${p.price}`) : []),
        dyn?.businessName || '',
        dyn?.familyOwner || '',
        dyn?.offerings || '',
        dyn?.town || '',
        ...(Array.isArray(dyn?.products) ? dyn.products : []),
        ...aliases,
      ]
        .join(' ')
        .toLowerCase();

      return searchableChunks.includes(normalizedQuery);
    });
  }, [verifiedBusinesses, activeFilter, normalizedQuery, dynamicTranslations, lang]);

  const hasActiveFilters = activeFilter !== 'all' || normalizedQuery.length > 0;

  useEffect(() => {
    setVisibleBusinessCount(INITIAL_VISIBLE_BUSINESSES);
  }, [activeFilter, normalizedQuery]);

  useEffect(() => {
    if (!lightboxState) return;
    const handleKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setLightboxState(null);
        return;
      }
      const activeBiz = verifiedBusinesses.find((b) => b.id === lightboxState.bizId);
      const prods = Array.isArray(activeBiz?.products)
        ? activeBiz.products.filter((p) => p && p.name.trim().length > 0)
        : [];
      if (prods.length <= 1) return;
      if (event.key === 'ArrowRight') {
        setLightboxState((prev) =>
          prev
            ? {
                ...prev,
                prodIdx: (prev.prodIdx + (isAr ? -1 + prods.length : 1)) % prods.length,
              }
            : null
        );
      } else if (event.key === 'ArrowLeft') {
        setLightboxState((prev) =>
          prev
            ? {
                ...prev,
                prodIdx: (prev.prodIdx + (isAr ? 1 : -1 + prods.length)) % prods.length,
              }
            : null
        );
      }
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxState, verifiedBusinesses, isAr]);

  const displayedBusinesses = useMemo(
    () => filteredBusinesses.slice(0, visibleBusinessCount),
    [filteredBusinesses, visibleBusinessCount]
  );
  const remainingBusinessesCount = Math.max(
    0,
    filteredBusinesses.length - displayedBusinesses.length
  );

  return (
    <div className="space-y-8 pb-24">
      {/* Header & Action Card */}
      <section
        aria-labelledby="al-dhafra-souq-heading"
        className="animate-hero-enter relative rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden"
      >
        <DatePalmAccent className="hidden sm:block absolute top-1 right-2 w-32 h-32 opacity-40" flip />

        <div className="relative p-5 sm:p-8 space-y-5">
          <div className="w-full space-y-2">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A]">
              {isAr
                ? 'سوق الظفرة · دليل الحرفيين والمزارع المعتمدة'
                : 'AL DHAFRA SOUQ · VERIFIED LOCAL MAKERS'}
            </p>
            <h1
              id="al-dhafra-souq-heading"
              className="font-editorial text-3xl sm:text-4xl font-bold text-[#7A1C24] dark:text-[#E2858D] [text-wrap:balance]"
            >
              {isAr ? 'سوق الظفرة' : 'Al Dhafra Souq'}
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
              {isAr
                ? 'تعرّف إلى الأسر الإماراتية المنتجة والحرفيين ومزارع النخيل المعتمدة في ليوا ومدينة زايد وغياثي والمرفأ والسلع وجزيرة دلما.'
                : 'Explore verified local Al Dhafra artisans, family makers, and seasonal harvests across Liwa, Madinat Zayed, Ghayathi, Al Mirfa, Al Sila, and Delma Island.'}
            </p>
            <p className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] tabular-nums pt-0.5">
              {isAr
                ? `${verifiedBusinesses.length} مشاريع معتمدة من فريق رمسة`
                : `${verifiedBusinesses.length} verified ${verifiedBusinesses.length === 1 ? 'listing' : 'listings'} reviewed by Ramsa`}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                if (onNavigateSellerSignIn) {
                  onNavigateSellerSignIn();
                } else {
                  setLocalSellerPanelSignal((prev) => prev + 1);
                }
              }}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2.5 rounded-xl border border-[#7A1C24]/45 dark:border-[#E2858D]/45 bg-[#FAF9F6] dark:bg-[#0B1117] text-[#7A1C24] dark:text-[#E2858D] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#7A1C24]/6 dark:hover:bg-[#E2858D]/10 transition-colors cursor-pointer"
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>
                {isAr ? 'دخول البائع · إدارة مشروعك' : 'Seller Sign In · Manage Business'}
              </span>
            </button>

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onNavigatePostBusiness();
              }}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 cursor-pointer"
            >
              <Plus className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'أضف مشروعك' : 'Post Your Family Business'}</span>
            </button>
          </div>
        </div>

        <SaduTrimDivider compact />
      </section>

      {/* Instant Search & Category Filter Pills */}
      <section
        aria-label={isAr ? 'البحث والتصفية في سوق الظفرة' : 'Search and filter Al Dhafra Souq'}
        className="space-y-4"
      >
        <div className="relative">
          <Search
            aria-hidden="true"
            className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none"
          />
          <input
            type="search"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            aria-label={
              isAr
                ? 'ابحث عن صانع أو مدينة أو حرفة في سوق الظفرة'
                : 'Search Al Dhafra Souq by maker, town, or craft'
            }
            placeholder={
              isAr
                ? 'ابحث باسم المشروع أو الحرفة أو المدينة (ليوا، مدينة زايد، غياثي، المرفأ، السلع، دلما)...'
                : 'Search by maker, craft, or town (Liwa, Madinat Zayed, Ghayathi, Mirfa, Sila, Dalma)...'
            }
            className="w-full min-h-[46px] ps-10 pe-10 py-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] placeholder:text-[#57534E]/75 dark:placeholder:text-[#9BA8B5]/70 focus:outline-none focus:border-[#1E4632] dark:focus:border-[#7CD4A6]"
          />
          {searchQuery.length > 0 && (
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setSearchQuery('');
              }}
              aria-label={isAr ? 'مسح البحث' : 'Clear search'}
              className="absolute top-1/2 -translate-y-1/2 end-2.5 h-8 w-8 rounded-lg flex items-center justify-center text-[#57534E] dark:text-[#9BA8B5] hover:bg-[#FAF9F6] dark:hover:bg-[#0B1117] cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {SOUQ_FILTER_OPTIONS.map((option) => {
            const active = activeFilter === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={active}
                onClick={() => {
                  onPlayClick();
                  setActiveFilter(option.id);
                }}
                className={`ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-[#7A1C24] dark:bg-[#A33640] text-white'
                    : 'bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A]'
                }`}
              >
                {isAr ? option.ar : option.en}
              </button>
            );
          })}
        </div>
      </section>

      {/* Directory Grid or Honest Empty State */}
      {filteredBusinesses.length === 0 ? (
        <section
          aria-live="polite"
          className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-6 sm:p-10 text-center space-y-4"
        >
          <div className="w-12 h-12 mx-auto rounded-2xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] flex items-center justify-center">
            <Store className="w-6 h-6 text-[#9C6631] dark:text-[#D4A36A]" />
          </div>

          <div className="space-y-2 max-w-xl mx-auto">
            <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
              {verifiedBusinesses.length === 0
                ? isAr
                  ? 'نستعد لاستقبال أولى المشاريع المعتمدة في سوق الظفرة'
                  : 'Verified Al Dhafra Makers Coming Soon'
                : isAr
                  ? 'لا توجد مشاريع مطابقة لبحثك حاليًا'
                  : 'No matching verified listings yet'}
            </h2>
            <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
              {verifiedBusinesses.length === 0
                ? isAr
                  ? 'يتم التحقق من كل مشروع أسري ومزرعة محلية من قِبل فريق رمسة قبل ظهوره هنا لضمان الأصالة والمصداقية الكاملة. يمكنك إدراج مشروعك الآن أو ترك بياناتك في «واصل الرمسة» ليصلك إشعار عند انضمام الصنّاع.'
                  : 'Every listing in Al Dhafra Souq is carefully verified by the Ramsa team before appearing here so visitors only meet genuine local makers. List your family business below or get notified in Keep the Ramsa Going.'
                : isAr
                  ? 'كل قائمة في سوق الظفرة تخضع للتحقق من فريق رمسة قبل النشر. جرّب تعديل كلمات البحث أو إزالة الفلاتر، أو سجّل مشروعك أو اشترك للتنبيهات.'
                  : 'Every listing is verified by the Ramsa team before appearing. Try adjusting your search or filter, list a local business, or get notified when new makers join.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
            {hasActiveFilters && verifiedBusinesses.length > 0 && (
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  setSearchQuery('');
                  setActiveFilter('all');
                }}
                className="ramsa-btn-tactile min-h-[42px] px-4 py-2 rounded-xl border border-[#9C6631] dark:border-[#D4A36A] text-xs sm:text-sm font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:bg-[#9C6631]/8 whitespace-nowrap cursor-pointer"
              >
                {isAr ? 'إعادة ضبط البحث والفلاتر' : 'Reset Search & Filters'}
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onNavigatePostBusiness();
              }}
              className="ramsa-btn-tactile min-h-[42px] px-5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 whitespace-nowrap cursor-pointer"
            >
              <Store className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'أضف مشروعًا' : 'List a Business'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onNavigateKeepRamsa();
              }}
              className="ramsa-btn-tactile min-h-[42px] px-4 py-2 rounded-xl border border-[#7A1C24] dark:border-[#E2858D] text-[#7A1C24] dark:text-[#E2858D] text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#7A1C24]/5 dark:hover:bg-[#E2858D]/10 whitespace-nowrap cursor-pointer"
            >
              <Send className="w-3.5 h-3.5 shrink-0" />
              <span>{isAr ? 'احصل على تنبيهات في واصل الرمسة' : 'Get Notified in Keep the Ramsa Going'}</span>
            </button>
          </div>
        </section>
      ) : (
        <section
          aria-label={isAr ? 'قائمة المشاريع المعتمدة' : 'Verified Al Dhafra businesses'}
          className="space-y-6"
        >
          <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
            {displayedBusinesses.map((biz, idx) => {
              const dyn = dynamicTranslations[buildMakerCacheKey(biz, lang)];
              const isSaved = savedBusinessIds.includes(biz.id);

              const displayName =
                lang === 'ar'
                  ? biz.arabicName?.trim() ||
                    (ARABIC_SCRIPT_RE.test(biz.businessName)
                      ? biz.businessName
                      : dyn?.businessName ||
                        translateOrTransliterateText(biz.businessNameEn || biz.businessName, 'ar'))
                  : biz.businessNameEn?.trim() ||
                    (!ARABIC_SCRIPT_RE.test(biz.businessName)
                      ? biz.businessName
                      : dyn?.businessName ||
                        translateOrTransliterateText(biz.businessName || biz.arabicName || '', 'en'));

              const secondaryName =
                lang === 'ar'
                  ? biz.businessNameEn?.trim() ||
                    (!ARABIC_SCRIPT_RE.test(biz.businessName) ? biz.businessName : null)
                  : biz.arabicName?.trim() ||
                    (ARABIC_SCRIPT_RE.test(biz.businessName) ? biz.businessName : null);

              const rawOwner =
                lang === 'ar'
                  ? (biz.familyOwnerAr || biz.familyOwner).trim()
                  : (biz.familyOwnerEn || biz.familyOwner).trim();
              const displayOwner = !rawOwner
                ? ''
                : lang === 'ar'
                  ? biz.familyOwnerAr?.trim() ||
                    (ARABIC_SCRIPT_RE.test(rawOwner)
                      ? rawOwner
                      : dyn?.familyOwner || translateOrTransliterateText(rawOwner, 'ar'))
                  : biz.familyOwnerEn?.trim() ||
                    (!ARABIC_SCRIPT_RE.test(rawOwner)
                      ? rawOwner
                      : dyn?.familyOwner || translateOrTransliterateText(rawOwner, 'en'));

              const displayOfferings =
                lang === 'ar'
                  ? biz.offeringsAr?.trim() ||
                    (ARABIC_SCRIPT_RE.test(biz.offerings)
                      ? biz.offerings
                      : dyn?.offerings ||
                        translateOrTransliterateText(biz.offeringsEn || biz.offerings, 'ar'))
                  : biz.offeringsEn?.trim() ||
                    (!ARABIC_SCRIPT_RE.test(biz.offerings)
                      ? biz.offerings
                      : dyn?.offerings ||
                        translateOrTransliterateText(biz.offerings || biz.offeringsAr || '', 'en'));

              const displayCategory =
                lang === 'ar' ? BUSINESS_CATEGORY_AR[biz.category] || biz.category : biz.category;

              const displayTown =
                lang === 'ar'
                  ? AL_DHAFRA_TOWN_AR[biz.town] ||
                    (ARABIC_SCRIPT_RE.test(biz.town)
                      ? biz.town
                      : dyn?.town || translateOrTransliterateText(biz.town, 'ar'))
                  : AL_DHAFRA_TOWN_AR[biz.town]
                    ? biz.town
                    : !ARABIC_SCRIPT_RE.test(biz.town)
                      ? biz.town
                      : dyn?.town || translateOrTransliterateText(biz.town, 'en');

              const bizPhotos = Array.isArray(biz.photos) ? biz.photos.filter(Boolean) : [];
              const currentPhotoIdx =
                bizPhotos.length > 0 ? (photoIndices[biz.id] ?? 0) % bizPhotos.length : 0;
              const currentPhotoSrc = bizPhotos[currentPhotoIdx];
              const currentPhotoKey = `${biz.id}-${currentPhotoIdx}-${currentPhotoSrc || ''}`;
              const isPhotoBroken = Boolean(brokenPhotoKeys[currentPhotoKey]);

              const bizProducts = Array.isArray(biz.products)
                ? biz.products.filter((p) => p && p.name.trim().length > 0)
                : [];
              const getProductDisplayName = (prod: BusinessProduct, prodIdx: number) =>
                normalizeProductUnitTranslation(
                  lang === 'ar'
                    ? prod.nameAr ||
                      (hasArabicScript(prod.name)
                        ? prod.name
                        : dyn?.products?.[prodIdx] || translateOrTransliterateText(prod.name, 'ar'))
                    : prod.nameEn ||
                      (!hasArabicScript(prod.name)
                        ? prod.name
                        : dyn?.products?.[prodIdx] || translateOrTransliterateText(prod.name, 'en')),
                  lang === 'ar' ? 'ar' : 'en'
                );

              const isMenuExpanded = Boolean(expandedProductMenus[biz.id]);
              const visibleProducts =
                isMenuExpanded || bizProducts.length <= 4
                  ? bizProducts
                  : bizProducts.slice(0, 4);

              const selectedIndices = (selectedProductsByBiz[biz.id] || []).filter(
                (i) => i >= 0 && i < bizProducts.length
              );
              const selectedProducts = selectedIndices.map((i) => ({
                idx: i,
                prod: bizProducts[i],
                displayName: getProductDisplayName(bizProducts[i], i),
                numericPrice: extractNumericPrice(bizProducts[i].price),
              }));
              const numericTotal = selectedProducts.reduce(
                (sum, item) => sum + (item.numericPrice ?? 0),
                0
              );
              const hasNumericTotal = selectedProducts.some((item) => item.numericPrice !== null);
              const unpricedCount = selectedProducts.filter(
                (item) => item.numericPrice === null
              ).length;

              // Respect selectable contactChannels on newly created/edited businesses while keeping full backward compatibility for legacy records
              const explicitChannels =
                biz.contactChannels && Object.keys(biz.contactChannels).length > 0
                  ? biz.contactChannels
                  : null;
              const phoneDisplayText = explicitChannels ? explicitChannels.phone : biz.contact;
              const whatsappDigits = explicitChannels
                ? explicitChannels.whatsapp
                  ? extractWhatsappDigits(explicitChannels.whatsapp)
                  : ''
                : extractWhatsappDigits(biz.contact);
              const websiteUrl = explicitChannels
                ? explicitChannels.website
                  ? normalizeWebsiteUrl(explicitChannels.website)
                  : null
                : extractWebsiteUrl(biz.contact);

              const whatsappHref = (() => {
                if (!whatsappDigits) return '';
                if (selectedProducts.length === 0) {
                  return `https://wa.me/${whatsappDigits}`;
                }
                const lines = selectedProducts.map(
                  (item, lineIdx) =>
                    `${lineIdx + 1}. ${item.displayName} — ${formatBilingualAedPrice(item.prod.price, isAr)}`
                );
                const totalLine = hasNumericTotal
                  ? isAr
                    ? `الإجمالي: ${formatAedAmount(numericTotal, true)}${unpricedCount > 0 ? ` (+ ${unpricedCount} حسب الطلب)` : ''}`
                    : `Total: ${formatAedAmount(numericTotal, false)}${unpricedCount > 0 ? ` (+ ${unpricedCount} on request)` : ''}`
                  : '';
                const orderMsg = isAr
                  ? [
                      `السلام عليكم ${displayName}،`,
                      `أود طلب المنتجات التالية من سوق الظفرة:`,
                      ...lines,
                      totalLine,
                    ]
                      .filter(Boolean)
                      .join('\n')
                  : [
                      `Hello ${displayName},`,
                      `I would like to order the following items from Al Dhafra Souq:`,
                      ...lines,
                      totalLine,
                    ]
                      .filter(Boolean)
                      .join('\n');
                return `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(orderMsg)}`;
              })();

              const isNameAr = ARABIC_SCRIPT_RE.test(displayName);
              const isOwnerAr = ARABIC_SCRIPT_RE.test(displayOwner);
              const isOfferingsAr = ARABIC_SCRIPT_RE.test(displayOfferings);
              const textAlignClass = isAr ? 'text-right' : 'text-left';
              const isFocused = activeBizId === biz.id;

              return (
                <ScrollReveal key={biz.id} delayMs={(idx % 3) * 55} className="h-full">
                  <article
                    dir={isAr ? 'rtl' : 'ltr'}
                    onClick={() => {
                      onPlayClick();
                      setActiveBizId(biz.id);
                      onMakerProfileView?.(biz);
                    }}
                    className={`ramsa-card-tactile relative h-full rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border overflow-hidden flex flex-col justify-between cursor-pointer transition-colors ${
                      isFocused
                        ? 'border-[#9C6631] dark:border-[#D4A36A]'
                        : 'border-[#E6E2DC] dark:border-[#24313F]'
                    }`}
                  >
                    {bizPhotos.length > 0 && (
                      <div
                        className="relative w-full h-48 sm:h-52 bg-[#FAF9F6] dark:bg-[#0B1117] border-b border-[#E6E2DC] dark:border-[#24313F] overflow-hidden select-none"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {currentPhotoSrc && !isPhotoBroken ? (
                          <img
                            src={currentPhotoSrc}
                            alt={`${displayName} — ${currentPhotoIdx + 1}`}
                            referrerPolicy="no-referrer"
                            onError={() =>
                              setBrokenPhotoKeys((prev) => ({ ...prev, [currentPhotoKey]: true }))
                            }
                            className="w-full h-full object-cover transition-opacity duration-300"
                          />
                        ) : (
                          <div className="w-full h-full flex flex-col items-center justify-center gap-1.5 text-[#9C6631] dark:text-[#D4A36A] bg-[#FAF9F6] dark:bg-[#0B1117]">
                            <Store className="w-7 h-7 opacity-80" />
                            <span className="text-xs font-semibold">{displayName}</span>
                          </div>
                        )}

                        {bizPhotos.length > 1 && (
                          <>
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onPlayClick();
                                setPhotoIndices((prev) => ({
                                  ...prev,
                                  [biz.id]:
                                    (currentPhotoIdx - 1 + bizPhotos.length) % bizPhotos.length,
                                }));
                              }}
                              aria-label={isAr ? 'الصورة السابقة' : 'Previous photo'}
                              className="absolute top-1/2 -translate-y-1/2 start-2.5 w-8 h-8 rounded-full bg-[#1C1917]/70 text-white hover:bg-[#1C1917]/90 flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
                            >
                              {isAr ? (
                                <ChevronRight className="w-4 h-4" />
                              ) : (
                                <ChevronLeft className="w-4 h-4" />
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onPlayClick();
                                setPhotoIndices((prev) => ({
                                  ...prev,
                                  [biz.id]: (currentPhotoIdx + 1) % bizPhotos.length,
                                }));
                              }}
                              aria-label={isAr ? 'الصورة التالية' : 'Next photo'}
                              className="absolute top-1/2 -translate-y-1/2 end-2.5 w-8 h-8 rounded-full bg-[#1C1917]/70 text-white hover:bg-[#1C1917]/90 flex items-center justify-center backdrop-blur-xs transition-colors cursor-pointer"
                            >
                              {isAr ? (
                                <ChevronLeft className="w-4 h-4" />
                              ) : (
                                <ChevronRight className="w-4 h-4" />
                              )}
                            </button>

                            <div className="absolute bottom-2.5 inset-x-3 flex items-center justify-between gap-2 pointer-events-none">
                              <span className="px-2 py-0.5 rounded-md bg-[#1C1917]/70 text-white text-[11px] font-semibold tabular-nums backdrop-blur-xs">
                                {currentPhotoIdx + 1} / {bizPhotos.length}
                              </span>
                              <div className="flex items-center gap-1 pointer-events-auto">
                                {bizPhotos.map((_, dotIdx) => (
                                  <button
                                    key={`${biz.id}-dot-${dotIdx}`}
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onPlayClick();
                                      setPhotoIndices((prev) => ({ ...prev, [biz.id]: dotIdx }));
                                    }}
                                    aria-label={
                                      isAr
                                        ? `عرض الصورة ${dotIdx + 1}`
                                        : `View photo ${dotIdx + 1}`
                                    }
                                    className={`h-1.5 rounded-full transition-all cursor-pointer ${
                                      dotIdx === currentPhotoIdx
                                        ? 'w-4 bg-white'
                                        : 'w-1.5 bg-white/55 hover:bg-white/85'
                                    }`}
                                  />
                                ))}
                              </div>
                            </div>
                          </>
                        )}
                      </div>
                    )}

                    <div className="p-5 sm:p-6 flex-1 flex flex-col justify-between gap-4">
                    <div className="space-y-3">
                      {/* Top row: Category + Town metadata + Save/Bookmark button */}
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#57534E] dark:text-[#9BA8B5] pt-0.5">
                          <span className="font-semibold leading-relaxed text-[#9C6631] dark:text-[#D4A36A]">
                            {displayCategory}
                          </span>
                          <span aria-hidden="true">·</span>
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                            <bdi
                              dir={ARABIC_SCRIPT_RE.test(displayTown) ? 'rtl' : 'ltr'}
                              className="leading-relaxed"
                            >
                              {displayTown}
                            </bdi>
                          </span>
                        </div>

                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onToggleSaveBusiness(biz.id, !isSaved);
                          }}
                          aria-pressed={isSaved}
                          aria-label={
                            isSaved
                              ? isAr
                                ? `إزالة ${displayName} من المحفوظات`
                                : `Remove ${displayName} from My Saved`
                              : isAr
                                ? `حفظ ${displayName} في المحفوظات`
                                : `Save ${displayName} to My Saved`
                          }
                          className={`ramsa-btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 cursor-pointer ${
                            isSaved
                              ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] text-white'
                              : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5] hover:border-[#1E4632] hover:text-[#1E4632] dark:hover:text-[#7CD4A6]'
                          }`}
                        >
                          {isSaved ? (
                            <>
                              <BookmarkCheck className="w-3.5 h-3.5 shrink-0" />
                              <span>{isAr ? 'محفوظ' : 'Saved'}</span>
                            </>
                          ) : (
                            <>
                              <Bookmark className="w-3.5 h-3.5 shrink-0" />
                              <span>{isAr ? 'حفظ' : 'Save'}</span>
                            </>
                          )}
                        </button>
                      </div>

                      {/* Business / Maker Name & Owner */}
                      <div className="space-y-1">
                        <h3
                          dir={isNameAr ? 'rtl' : 'ltr'}
                          className={`font-editorial text-xl font-bold leading-relaxed text-[#7A1C24] dark:text-[#E2858D] ${textAlignClass}`}
                        >
                          {displayName}
                        </h3>
                        {(displayOwner || (secondaryName && secondaryName !== displayName)) && (
                          <div className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 ${textAlignClass}`}>
                            {displayOwner && (
                              <bdi
                                dir={isOwnerAr ? 'rtl' : 'ltr'}
                                className="text-xs font-semibold leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]"
                              >
                                {displayOwner}
                              </bdi>
                            )}
                            {secondaryName && secondaryName !== displayName && (
                              <>
                                {displayOwner && (
                                  <span aria-hidden="true" className="text-xs text-[#57534E] dark:text-[#9BA8B5]">
                                    ·
                                  </span>
                                )}
                                <bdi
                                  dir={ARABIC_SCRIPT_RE.test(secondaryName) ? 'rtl' : 'ltr'}
                                  className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5]"
                                >
                                  {secondaryName}
                                </bdi>
                              </>
                            )}
                          </div>
                        )}
                      </div>

                      {/* Short Description */}
                      <p
                        dir={isOfferingsAr ? 'rtl' : 'ltr'}
                        className={`text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]/90 ${textAlignClass}`}
                      >
                        {displayOfferings}
                      </p>

                      {/* Structured Products & Prices Menu with Lightbox & Multi-Select */}
                      {bizProducts.length > 0 && (
                        <div
                          className="rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] overflow-hidden"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF]/70 dark:bg-[#131B24]/70">
                            <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-[#9C6631] dark:text-[#D4A36A]">
                              {isAr ? 'قائمة المنتجات والأسعار' : 'Products & Prices'}
                            </span>
                            <span className="text-[11px] font-medium text-[#57534E] dark:text-[#9BA8B5] tabular-nums">
                              {isAr
                                ? `${bizProducts.length} صنف · اضغط للتكبير أو التحديد`
                                : `${bizProducts.length} items · Tap to zoom or select`}
                            </span>
                          </div>

                          <div
                            className={`divide-y divide-[#E6E2DC]/75 dark:divide-[#24313F]/75 ${
                              isMenuExpanded && bizProducts.length > 6
                                ? 'max-h-60 overflow-y-auto'
                                : ''
                            }`}
                          >
                            {visibleProducts.map((prod, prodIdx) => {
                              const displayProdName = getProductDisplayName(prod, prodIdx);
                              const prodImgKey = `${biz.id}-prod-img-${prodIdx}-${prod.image || ''}`;
                              const isProdImgBroken = Boolean(brokenProductImgKeys[prodImgKey]);
                              const isSelected = selectedIndices.includes(prodIdx);
                              const isProdNameAr = ARABIC_SCRIPT_RE.test(displayProdName);

                              return (
                                <div
                                  key={`${biz.id}-prod-${prodIdx}`}
                                  className={`flex items-center justify-between gap-2.5 px-3 py-2 text-xs sm:text-sm transition-colors ${
                                    isSelected
                                      ? 'bg-[#1E4632]/8 dark:bg-[#7CD4A6]/10'
                                      : 'hover:bg-[#FFFFFF]/70 dark:hover:bg-[#131B24]/60'
                                  }`}
                                >
                                  <button
                                    type="button"
                                    role="checkbox"
                                    aria-checked={isSelected}
                                    aria-label={
                                      isSelected
                                        ? isAr
                                          ? `إلغاء تحديد ${displayProdName}`
                                          : `Deselect ${displayProdName}`
                                        : isAr
                                          ? `تحديد ${displayProdName} للطلب`
                                          : `Select ${displayProdName} for order`
                                    }
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      toggleProductSelection(biz.id, prodIdx);
                                    }}
                                    className={`w-5 h-5 rounded-md border flex items-center justify-center shrink-0 transition-colors cursor-pointer ${
                                      isSelected
                                        ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] dark:border-[#7CD4A6] text-white'
                                        : 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#9C6631]/45 dark:border-[#D4A36A]/45 hover:border-[#1E4632]'
                                    }`}
                                  >
                                    {isSelected && <Check className="w-3.5 h-3.5 stroke-[2.5]" />}
                                  </button>

                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      onPlayClick();
                                      setLightboxState({ bizId: biz.id, prodIdx });
                                    }}
                                    aria-label={
                                      isAr
                                        ? `معاينة تفاصيل ${displayProdName}`
                                        : `Inspect ${displayProdName}`
                                    }
                                    className="group flex items-center gap-2.5 min-w-0 flex-1 text-start cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E4632] rounded-lg py-0.5"
                                  >
                                    {prod.image &&
                                      (!isProdImgBroken ? (
                                        <span className="relative w-11 h-11 sm:w-12 sm:h-12 rounded-lg overflow-hidden border border-[#E6E2DC] dark:border-[#24313F] group-hover:border-[#9C6631] dark:group-hover:border-[#D4A36A] shrink-0 transition-colors">
                                          <img
                                            src={prod.image}
                                            alt={displayProdName}
                                            referrerPolicy="no-referrer"
                                            onError={() =>
                                              setBrokenProductImgKeys((prev) => ({
                                                ...prev,
                                                [prodImgKey]: true,
                                              }))
                                            }
                                            className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-200"
                                          />
                                          <span className="absolute bottom-0.5 end-0.5 w-4 h-4 rounded bg-[#1C1917]/70 text-white flex items-center justify-center opacity-80 group-hover:opacity-100">
                                            <ZoomIn className="w-2.5 h-2.5" />
                                          </span>
                                        </span>
                                      ) : (
                                        <span className="w-11 h-11 sm:w-12 sm:h-12 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] flex items-center justify-center shrink-0 text-[#9C6631] dark:text-[#D4A36A]">
                                          <Store className="w-4 h-4" />
                                        </span>
                                      ))}
                                    <span
                                      dir={isProdNameAr ? 'rtl' : 'ltr'}
                                      className="font-medium text-[#1C1917] dark:text-[#EDEAE4] group-hover:text-[#7A1C24] dark:group-hover:text-[#E2858D] leading-relaxed min-w-0 break-words transition-colors"
                                    >
                                      {displayProdName}
                                    </span>
                                  </button>

                                  <span className="shrink-0 inline-flex items-center px-2.5 py-0.5 rounded-md bg-[#1E4632]/10 dark:bg-[#7CD4A6]/15 border border-[#1E4632]/25 dark:border-[#7CD4A6]/30 text-xs font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6] whitespace-nowrap">
                                    {formatBilingualAedPrice(prod.price, isAr)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>

                          {selectedProducts.length > 0 && (
                            <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2 border-t border-[#1E4632]/25 dark:border-[#7CD4A6]/25 bg-[#1E4632]/8 dark:bg-[#7CD4A6]/10 text-xs">
                              <div className="flex flex-wrap items-center gap-1.5 font-semibold text-[#1E4632] dark:text-[#7CD4A6] leading-relaxed">
                                <ShoppingBag className="w-3.5 h-3.5 shrink-0" />
                                <span className="tabular-nums">
                                  {isAr
                                    ? `تم اختيار ${selectedProducts.length}`
                                    : `${selectedProducts.length} selected`}
                                </span>
                                {hasNumericTotal && (
                                  <>
                                    <span aria-hidden="true">·</span>
                                    <span className="tabular-nums font-bold">
                                      {isAr
                                        ? `الإجمالي: ${formatAedAmount(numericTotal, true)}`
                                        : `Total: ${formatAedAmount(numericTotal, false)}`}
                                    </span>
                                  </>
                                )}
                              </div>

                              <button
                                type="button"
                                onClick={(e) => {
                                  e.stopPropagation();
                                  onPlayClick();
                                  setSelectedProductsByBiz((prev) => {
                                    const next = { ...prev };
                                    delete next[biz.id];
                                    return next;
                                  });
                                }}
                                className="text-[11px] font-semibold text-[#7A1C24] dark:text-[#E2858D] hover:underline cursor-pointer"
                              >
                                {isAr ? 'إلغاء التحديد' : 'Clear'}
                              </button>
                            </div>
                          )}

                          {bizProducts.length > 4 && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onPlayClick();
                                setExpandedProductMenus((prev) => ({
                                  ...prev,
                                  [biz.id]: !isMenuExpanded,
                                }));
                              }}
                              className="w-full px-3.5 py-2 border-t border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#7A1C24] dark:text-[#E2858D] hover:bg-[#7A1C24]/5 inline-flex items-center justify-center gap-1 cursor-pointer"
                            >
                              {isMenuExpanded ? (
                                <>
                                  <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                                  <span>{isAr ? 'عرض أقل' : 'Show fewer items'}</span>
                                </>
                              ) : (
                                <>
                                  <ChevronDown className="w-3.5 h-3.5 shrink-0" />
                                  <span>
                                    {isAr
                                      ? `عرض جميع الأصناف (${bizProducts.length})`
                                      : `Show all ${bizProducts.length} items`}
                                  </span>
                                </>
                              )}
                            </button>
                          )}
                        </div>
                      )}

                      {/* Verified indicator */}
                      <p className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                        <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                        <span>
                          {isAr ? 'صانع ومشروع معتمد في الظفرة' : 'Verified Al Dhafra Maker'}
                        </span>
                      </p>
                    </div>

                    {/* Prominent Phone / Contact, WhatsApp & Website Action Row */}
                    <div className="pt-3 border-t border-[#E6E2DC] dark:border-[#24313F] flex flex-wrap items-center gap-2">
                      {phoneDisplayText && (
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayClick();
                            setCopiedBizId(biz.id);
                            navigator.clipboard?.writeText(phoneDisplayText).catch(() => {});
                            window.setTimeout(() => {
                              setCopiedBizId((curr) => (curr === biz.id ? null : curr));
                            }, 2200);
                          }}
                          className="ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] hover:border-[#9C6631] dark:hover:border-[#D4A36A] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] inline-flex flex-wrap items-center gap-2 cursor-pointer"
                        >
                          <PhoneCall className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                          <span className="text-[#57534E] dark:text-[#9BA8B5]">
                            {isAr
                              ? explicitChannels
                                ? 'الهاتف:'
                                : 'تواصل:'
                              : explicitChannels
                                ? 'Phone:'
                                : 'Phone / Contact:'}
                          </span>
                          <span>{renderTextWithLtrPhones(phoneDisplayText)}</span>
                          {copiedBizId === biz.id && (
                            <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                              <Check className="w-3 h-3 shrink-0" />
                              {isAr ? 'تم النسخ' : 'Copied!'}
                            </span>
                          )}
                        </button>
                      )}

                      {whatsappDigits && (
                        <a
                          href={whatsappHref}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayClick();
                          }}
                          className="ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 whitespace-nowrap shrink-0"
                        >
                          <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {selectedProducts.length > 0
                              ? isAr
                                ? `اطلب عبر واتساب (${selectedProducts.length})`
                                : `WhatsApp Order (${selectedProducts.length})`
                              : isAr
                                ? 'واتساب'
                                : 'WhatsApp'}
                          </span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}

                      {websiteUrl && (
                        <a
                          href={websiteUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          onClick={(e) => {
                            e.stopPropagation();
                            onPlayClick();
                          }}
                          className="ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl border border-[#7A1C24] dark:border-[#E2858D] text-[#7A1C24] dark:text-[#E2858D] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#7A1C24]/5 dark:hover:bg-[#E2858D]/10 whitespace-nowrap shrink-0"
                        >
                          <Globe className="w-3.5 h-3.5 shrink-0" />
                          <span>{isAr ? 'الموقع الإلكتروني' : 'Website'}</span>
                          <ExternalLink className="w-3 h-3 shrink-0" />
                        </a>
                      )}
                    </div>

                    </div>

                    <SaduTrimDivider compact animate={false} />
                  </article>
                </ScrollReveal>
              );
            })}
          </div>

          {filteredBusinesses.length > INITIAL_VISIBLE_BUSINESSES && (
            <div className="flex flex-col items-center justify-center gap-3 pt-1">
              <p className="text-xs font-medium text-[#57534E] dark:text-[#9BA8B5] tabular-nums">
                {isAr
                  ? `يظهر الآن ${displayedBusinesses.length} من أصل ${filteredBusinesses.length} مشروعًا`
                  : `Showing ${displayedBusinesses.length} of ${filteredBusinesses.length} businesses`}
              </p>
              <div className="flex flex-wrap items-center justify-center gap-2.5">
                {remainingBusinessesCount > 0 ? (
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setVisibleBusinessCount((prev) => prev + BUSINESSES_REVEAL_STEP);
                    }}
                    className="ramsa-btn-tactile min-h-[44px] px-6 py-2.5 rounded-xl border border-[#1E4632] dark:border-[#7CD4A6] bg-[#FFFFFF] dark:bg-[#131B24] hover:bg-[#1E4632] hover:text-white dark:hover:bg-[#266346] dark:hover:text-white text-sm font-semibold text-[#1E4632] dark:text-[#7CD4A6] inline-flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <span>
                      {isAr
                        ? `عرض المزيد من المشاريع (+${Math.min(BUSINESSES_REVEAL_STEP, remainingBusinessesCount)})`
                        : `Show More Businesses (+${Math.min(BUSINESSES_REVEAL_STEP, remainingBusinessesCount)})`}
                    </span>
                    <ChevronDown className="w-4 h-4 shrink-0" />
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setVisibleBusinessCount(INITIAL_VISIBLE_BUSINESSES);
                    }}
                    className="ramsa-btn-tactile min-h-[40px] px-5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#9C6631] dark:hover:border-[#D4A36A] text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4] inline-flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <span>{isAr ? 'عرض أقل' : 'Show Fewer Businesses'}</span>
                    <ChevronUp className="w-3.5 h-3.5 shrink-0" />
                  </button>
                )}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Interactive Souq Craft Heritage Explorer (for genuine craft discovery) */}
      <ScrollReveal>
        <section
          ref={craftExplorerRef}
          aria-label={isAr ? 'استكشف الحرف التقليدية في السوق' : 'Explore Traditional Crafts in the Souq'}
          className={`relative overflow-hidden rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border shadow-sm transition-colors ${
            focusedCraftId
              ? 'border-[#9C6631] dark:border-[#D4A36A] ring-2 ring-[#9C6631]/20'
              : 'border-[#E6E2DC] dark:border-[#24313F]'
          }`}
        >
          <div className="p-5 sm:p-7 space-y-4">
            <div className="flex flex-wrap items-start justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#1E4632]/10 dark:bg-[#7CD4A6]/15 text-[#1E4632] dark:text-[#7CD4A6] text-[11px] font-bold uppercase tracking-[0.14em]">
                  <BookOpen className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'استكشاف الحرف التراثية' : 'SOUQ CRAFT DISCOVERY'}</span>
                </span>
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
                  {isAr ? 'افتح واستكشف حرف الظفرة التقليدية' : 'Open & Explore Al Dhafra Traditional Crafts'}
                </h2>
                <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] max-w-2xl">
                  {isAr
                    ? 'اختر أي حرفة أدناه لفتح قصتها وتفاصيلها داخل السوق وتوثيق استكشافك تلقائيًا في شباب رمسة.'
                    : 'Tap any traditional craft below to read its Al Dhafra heritage story and automatically log it as explored for Ramsa Youth.'}
                </p>
              </div>
              {focusedCraftId && onClearFocusedCraft && (
                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    onClearFocusedCraft();
                  }}
                  className="text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4] px-2.5 py-1 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] cursor-pointer"
                >
                  {isAr ? 'إلغاء التمييز' : 'Clear highlight'}
                </button>
              )}
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
              {CRAFT_LIST.slice(0, 6).map((craft) => {
                const story = CRAFT_STORIES[craft.id];
                const isExplored = exploredCraftIds.includes(craft.id);
                const isOpened = openedCraftId === craft.id;
                const isFocused = focusedCraftId === craft.id && !isOpened;
                return (
                  <button
                    key={craft.id}
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setOpenedCraftId(craft.id);
                      onExploreCraft?.(craft.id);
                      if (focusedCraftId === craft.id) {
                        onClearFocusedCraft?.();
                      }
                    }}
                    className={`rounded-xl border p-3 text-start flex items-center gap-3 transition-all cursor-pointer ${
                      isOpened
                        ? 'border-[#1E4632] dark:border-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/12'
                        : isFocused
                          ? 'border-[#9C6631] dark:border-[#D4A36A] bg-[#9C6631]/10 dark:bg-[#D4A36A]/12 ring-2 ring-[#9C6631]/25'
                          : isExplored
                            ? 'border-[#1E4632]/45 dark:border-[#7CD4A6]/45 bg-[#FAF9F6] dark:bg-[#0B1117]'
                            : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] hover:border-[#9C6631]'
                    }`}
                  >
                    <img
                      src={craft.imageUrl}
                      alt={isAr ? craft.shortLabelAr : craft.shortLabel}
                      referrerPolicy="no-referrer"
                      className="w-12 h-12 rounded-lg object-cover shrink-0 border border-[#E6E2DC] dark:border-[#24313F]"
                    />
                    <div className="min-w-0 flex-1 space-y-0.5">
                      <div className="flex items-center justify-between gap-1.5">
                        <span className="font-amiri text-sm font-bold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                          {isAr ? craft.shortLabelAr : craft.shortLabel}
                        </span>
                        {isExplored ? (
                          <CheckCircle2 className="w-4 h-4 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                        ) : isFocused ? (
                          <span className="px-1.5 py-0.5 rounded bg-[#9C6631] text-white text-[9px] font-bold uppercase shrink-0">
                            {isAr ? 'افتح' : 'Open'}
                          </span>
                        ) : null}
                      </div>
                      <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] truncate">
                        {isAr ? story.oasisOriginAr : story.oasisOrigin}
                      </p>
                    </div>
                  </button>
                );
              })}
            </div>

            {openedCraftId && CRAFT_STORIES[openedCraftId] && (() => {
              const story = CRAFT_STORIES[openedCraftId];
              return (
                <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#1E4632]/40 dark:border-[#7CD4A6]/35 p-4 sm:p-5 space-y-3">
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="flex items-center gap-3 min-w-0">
                      <img
                        src={story.imageUrl}
                        alt={isAr ? story.arabicTitle : story.title}
                        referrerPolicy="no-referrer"
                        className="w-14 h-14 rounded-xl object-cover shrink-0 border border-[#E6E2DC] dark:border-[#24313F]"
                      />
                      <div className="min-w-0 space-y-0.5">
                        <span className="inline-flex items-center gap-1 text-[10px] font-bold uppercase tracking-wider text-[#1E4632] dark:text-[#7CD4A6]">
                          <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {isAr ? 'تم توثيق استكشاف الحرفة' : 'Craft Explored in Souq'}
                          </span>
                        </span>
                        <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
                          {isAr ? story.arabicTitle : story.title}
                        </h3>
                        <p className="text-xs font-medium text-[#9C6631] dark:text-[#D4A36A]">
                          {isAr ? story.oasisOriginAr : story.oasisOrigin}
                        </p>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        onPlayClick();
                        setOpenedCraftId(null);
                      }}
                      aria-label={isAr ? 'إغلاق التفاصيل' : 'Close craft story'}
                      className="p-1.5 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4] cursor-pointer"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </div>

                  <p className="text-xs sm:text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]">
                    {isAr ? story.storyParagraphsAr[0] : story.storyParagraphs[0]}
                  </p>
                  {CRAFT_HERITAGE_ENRICHMENT[openedCraftId] && (
                    <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5] border-s-2 border-[#9C6631]/45 ps-3">
                      {isAr
                        ? CRAFT_HERITAGE_ENRICHMENT[openedCraftId].culturalContextAr
                        : CRAFT_HERITAGE_ENRICHMENT[openedCraftId].culturalContextEn}
                    </p>
                  )}
                  <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                    <span className="font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
                      {isAr ? 'المواد التقليدية: ' : 'Materials: '}
                    </span>
                    {isAr ? story.materialsAr : story.materials}
                  </p>
                </div>
              );
            })()}
          </div>
          <SaduTrimDivider compact animate={false} />
        </section>
      </ScrollReveal>

      {/* Ask a Youth Ambassador (Structured Souq Help Requests) */}
      <ScrollReveal>
        <section
          aria-label={isAr ? 'اسأل سفير شباب رمسة' : 'Ask a Youth Ambassador'}
          className="relative overflow-hidden rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-sm"
        >
          <div className="p-5 sm:p-7 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
              <div className="min-w-0 space-y-1">
                <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-[#6e262c]/10 dark:bg-[#E2858D]/15 text-[#6e262c] dark:text-[#F4A6AD] text-[11px] font-bold uppercase tracking-[0.14em]">
                  <Handshake className="w-3.5 h-3.5 shrink-0" />
                  <span>{isAr ? 'مساعدة زوار السوق' : 'ASK A YOUTH AMBASSADOR'}</span>
                </span>
                <h2 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
                  {isAr ? 'اسأل سفير شباب رمسة' : 'Ask a Youth Ambassador'}
                </h2>
                <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] max-w-2xl">
                  {isAr
                    ? 'اختر تصنيف السؤال وأرسل استفسارًا قصيرًا حول الحرف أو التجوال في السوق ليجيبك سفراء شباب رمسة بعد المراجعة.'
                    : 'Choose a structured topic and ask a short question about crafts, maker traditions, or navigating the Souq.'}
                </p>
              </div>
            </div>

            <form onSubmit={handleCreateYouthRequest} className="space-y-3.5">
              {/* Structured Categories */}
              <div className="flex flex-wrap gap-2">
                {YOUTH_REQUEST_CATEGORIES.map((cat) => {
                  const active = reqCategory === cat.id;
                  return (
                    <button
                      key={cat.id}
                      type="button"
                      onClick={() => {
                        onPlayClick();
                        setReqCategory(cat.id);
                      }}
                      className={`px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#6e262c] text-white border-[#6e262c]'
                          : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#CBD5E1] hover:border-[#9C6631]'
                      }`}
                    >
                      {isAr ? cat.ar : cat.en}
                    </button>
                  );
                })}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-4 gap-3">
                <div className="sm:col-span-1">
                  <label htmlFor="souq-req-name" className="sr-only">
                    {isAr ? 'الاسم (اختياري)' : 'Your Name (Optional)'}
                  </label>
                  <input
                    id="souq-req-name"
                    type="text"
                    maxLength={32}
                    value={reqVisitorName}
                    onChange={(e) => setReqVisitorName(e.target.value)}
                    placeholder={isAr ? 'اسمك الأول (اختياري)' : 'First name (optional)'}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-xs sm:text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#6e262c]"
                  />
                </div>
                <div className="sm:col-span-3 flex flex-col sm:flex-row gap-2.5">
                  <label htmlFor="souq-req-question" className="sr-only">
                    {isAr ? 'سؤالك القصير' : 'Your short question'}
                  </label>
                  <input
                    id="souq-req-question"
                    type="text"
                    maxLength={240}
                    value={reqQuestionText}
                    onChange={(e) => setReqQuestionText(e.target.value)}
                    placeholder={
                      isAr
                        ? 'مثال: أين أجد منتجات الخوص الأصلية أو متى موسم خراف ليوا؟'
                        : 'e.g., Where can I see traditional Khoos palm weaving or Liwa dates?'
                    }
                    className="flex-1 min-w-0 min-h-[42px] px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-xs sm:text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#6e262c]"
                    required
                  />
                  <button
                    type="submit"
                    disabled={submittingReq}
                    className="ramsa-btn-tactile shrink-0 min-h-[42px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-1.5 disabled:opacity-55 cursor-pointer"
                  >
                    {submittingReq ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Send className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>{isAr ? 'إرسال السؤال' : 'Submit Question'}</span>
                  </button>
                </div>
              </div>

              {reqError && (
                <p className="text-xs font-medium text-[#B91C1C] dark:text-[#FCA5A5] bg-[#FEF2F2] dark:bg-[#450A0A]/40 border border-[#FECACA] dark:border-[#7F1D1D] rounded-xl px-3 py-2">
                  {reqError}
                </p>
              )}
              {reqSuccess && (
                <p className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/12 border border-[#1E4632]/30 rounded-xl px-3 py-2 inline-flex items-center gap-1.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                  <span>{reqSuccess}</span>
                </p>
              )}
            </form>

            {/* Approved Visitor Requests & Moderator-Approved Youth Responses */}
            {(() => {
              const activeRequests = youthRequests.filter(
                (r) => r.status === 'open' || r.status === 'answered'
              );
              if (activeRequests.length === 0) {
                return (
                  <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] pt-2 border-t border-[#E6E2DC] dark:border-[#24313F]">
                    {isAr
                      ? 'لا توجد أسئلة معتمدة حاليًا. أرسل سؤالك أعلاه ليراجعه المشرف ويعرضه لسفراء شباب رمسة!'
                      : 'No approved visitor questions yet. Ask a question above for moderator review!'}
                  </p>
                );
              }
              return (
                <div className="space-y-2.5 pt-3 border-t border-[#E6E2DC] dark:border-[#24313F]">
                  <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                    {isAr ? 'الاستفسارات النشطة وإجابات السفراء' : 'ACTIVE SOUQ QUESTIONS & APPROVED GUIDANCE'}
                  </p>
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {activeRequests.slice(0, 6).map((req) => {
                      const catMeta =
                        YOUTH_REQUEST_CATEGORIES.find((c) => c.id === req.category) ??
                        YOUTH_REQUEST_CATEGORIES[3];
                      const matchingAnswers = approvedYouthSubmissions.filter(
                        (s) => s.requestId === req.id
                      );
                      return (
                        <div
                          key={req.id}
                          className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-3.5 space-y-2"
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#9C6631]/12 text-[#855220] dark:bg-[#D4A36A]/15 dark:text-[#E8BA84] text-[10px] font-bold">
                              <MessageSquare className="w-3 h-3 shrink-0" />
                              <span>{isAr ? catMeta.ar : catMeta.en}</span>
                            </span>

                            <button
                              type="button"
                              disabled={flaggingReqId === req.id}
                              onClick={() => handleFlagYouthRequest(req.id)}
                              title={isAr ? 'إبلاغ عن محتوى غير مناسب' : 'Flag / Report inappropriate item'}
                              className="inline-flex items-center gap-1 px-2 py-0.5 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] text-[10px] font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:border-[#B91C1C] hover:text-[#B91C1C] transition-colors cursor-pointer"
                            >
                              <Flag className="w-3 h-3 shrink-0" />
                              <span>{isAr ? 'إبلاغ' : 'Flag'}</span>
                            </button>
                          </div>

                          <p className="text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] break-words">
                            {req.questionText}
                          </p>
                          <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                            {isAr ? `من: ${req.requesterName}` : `Asked by ${req.requesterName}`}
                          </p>

                          {matchingAnswers.length > 0 && (
                            <div className="mt-2 pt-2 border-t border-[#E6E2DC] dark:border-[#24313F] space-y-1.5">
                              {matchingAnswers.map((ans) => (
                                <div
                                  key={ans.id}
                                  className="rounded-lg bg-[#FFFFFF] dark:bg-[#131B24] border border-[#1E4632]/25 px-2.5 py-2 text-xs space-y-1"
                                >
                                  <p className="text-[10px] font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                                    {isAr
                                      ? `إجابة موثقة من ${ans.ambassadorName}`
                                      : `Ambassador Guide · ${ans.ambassadorName}`}
                                  </p>
                                  <p className="text-[#1C1917] dark:text-[#EDEAE4] break-words">
                                    {ans.responseText}
                                  </p>
                                </div>
                              ))}
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                </div>
              );
            })()}
          </div>

          <SaduTrimDivider compact animate={false} />
        </section>
      </ScrollReveal>

      {/* Al Dhafra Family Footprint: Post Family Business & Check Submission Status */}
      <FamilyBusinessesSection
        lang={lang}
        businesses={businesses}
        cachedSubmissions={cachedBusinessSubmissions}
        onRemoveCachedSubmission={onRemoveCachedBusinessSubmission}
        onDeleteBusiness={onDeleteBusiness}
        onSellerSignOut={onSellerSignOut}
        lastSubmittedBusinessId={lastSubmittedBusinessId}
        openFormSignal={openFamilyFormSignal}
        openSellerPanelSignal={openSellerPanelSignal + localSellerPanelSignal}
        highlighted={highlightFamilySection}
        hideDirectory={true}
        onPlayClick={onPlayClick}
        onCreateBusiness={onCreateBusiness}
      />

      {/* Close-Up Product Image Lightbox Portal */}
      {lightboxState &&
        typeof document !== 'undefined' &&
        (() => {
          const lbBiz = verifiedBusinesses.find((b) => b.id === lightboxState.bizId);
          if (!lbBiz) return null;
          const lbProds = Array.isArray(lbBiz.products)
            ? lbBiz.products.filter((p) => p && p.name.trim().length > 0)
            : [];
          const safeIdx = Math.max(0, Math.min(lightboxState.prodIdx, lbProds.length - 1));
          const lbProd = lbProds[safeIdx];
          if (!lbProd) return null;

          const lbDyn = dynamicTranslations[buildMakerCacheKey(lbBiz, lang)];
          const lbBizName =
            lang === 'ar'
              ? lbBiz.arabicName ||
                (ARABIC_SCRIPT_RE.test(lbBiz.businessName)
                  ? lbBiz.businessName
                  : lbDyn?.businessName || translateOrTransliterateText(lbBiz.businessName, 'ar'))
              : lbBiz.businessNameEn ||
                (!ARABIC_SCRIPT_RE.test(lbBiz.businessName)
                  ? lbBiz.businessName
                  : lbDyn?.businessName || translateOrTransliterateText(lbBiz.businessName, 'en'));

          const lbProdName =
            lang === 'ar'
              ? lbProd.nameAr ||
                (hasArabicScript(lbProd.name)
                  ? lbProd.name
                  : lbDyn?.products?.[safeIdx] || translateOrTransliterateText(lbProd.name, 'ar'))
              : lbProd.nameEn ||
                (!hasArabicScript(lbProd.name)
                  ? lbProd.name
                  : lbDyn?.products?.[safeIdx] || translateOrTransliterateText(lbProd.name, 'en'));

          const lbSelectedIndices = (selectedProductsByBiz[lbBiz.id] || []).filter(
            (i) => i >= 0 && i < lbProds.length
          );
          const isLbSelected = lbSelectedIndices.includes(safeIdx);
          const lbImgKey = `${lbBiz.id}-prod-img-${safeIdx}-${lbProd.image || ''}`;
          const isLbImgBroken = Boolean(brokenProductImgKeys[lbImgKey]);

          return createPortal(
            <div
              dir={isAr ? 'rtl' : 'ltr'}
              role="dialog"
              aria-modal="true"
              aria-labelledby="souq-product-lightbox-title"
              onClick={() => setLightboxState(null)}
              className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-[#1C1917]/75 backdrop-blur-xs"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-lg rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-2xl overflow-hidden"
              >
                <div className="flex items-center justify-between gap-3 px-5 py-3.5 bg-[#FAF9F6] dark:bg-[#0B1117] border-b border-[#E6E2DC] dark:border-[#24313F]">
                  <p className="text-xs font-semibold leading-relaxed text-[#9C6631] dark:text-[#D4A36A] truncate">
                    {lbBizName}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setLightboxState(null);
                    }}
                    aria-label={isAr ? 'إغلاق نافذة المنتج' : 'Close product preview'}
                    className="min-w-[34px] min-h-[34px] rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-[#57534E] dark:text-[#9BA8B5] hover:text-[#7A1C24] dark:hover:text-[#E2858D] flex items-center justify-center cursor-pointer shrink-0"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="relative bg-[#FAF9F6] dark:bg-[#0B1117] border-b border-[#E6E2DC] dark:border-[#24313F] flex items-center justify-center">
                  {lbProd.image && !isLbImgBroken ? (
                    <img
                      src={lbProd.image}
                      alt={lbProdName}
                      referrerPolicy="no-referrer"
                      className="w-full max-h-[52vh] object-contain bg-[#FAF9F6] dark:bg-[#0B1117]"
                    />
                  ) : (
                    <div className="w-full h-56 flex flex-col items-center justify-center gap-2 text-[#9C6631] dark:text-[#D4A36A] px-6 text-center">
                      <div className="w-16 h-16 rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] flex items-center justify-center">
                        <Store className="w-8 h-8" />
                      </div>
                      <span className="text-xs font-medium text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                        {isAr ? 'لم يتم إرفاق صورة لهذا المنتج' : 'No product photo attached'}
                      </span>
                    </div>
                  )}

                  {lbProds.length > 1 && (
                    <>
                      <button
                        type="button"
                        onClick={() => {
                          onPlayClick();
                          setLightboxState({
                            bizId: lbBiz.id,
                            prodIdx: (safeIdx - 1 + lbProds.length) % lbProds.length,
                          });
                        }}
                        aria-label={isAr ? 'المنتج السابق' : 'Previous product'}
                        className="absolute top-1/2 -translate-y-1/2 start-3 w-9 h-9 rounded-full bg-[#1C1917]/70 text-white hover:bg-[#1C1917]/90 flex items-center justify-center backdrop-blur-xs cursor-pointer"
                      >
                        {isAr ? (
                          <ChevronRight className="w-4 h-4" />
                        ) : (
                          <ChevronLeft className="w-4 h-4" />
                        )}
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onPlayClick();
                          setLightboxState({
                            bizId: lbBiz.id,
                            prodIdx: (safeIdx + 1) % lbProds.length,
                          });
                        }}
                        aria-label={isAr ? 'المنتج التالي' : 'Next product'}
                        className="absolute top-1/2 -translate-y-1/2 end-3 w-9 h-9 rounded-full bg-[#1C1917]/70 text-white hover:bg-[#1C1917]/90 flex items-center justify-center backdrop-blur-xs cursor-pointer"
                      >
                        {isAr ? (
                          <ChevronLeft className="w-4 h-4" />
                        ) : (
                          <ChevronRight className="w-4 h-4" />
                        )}
                      </button>
                    </>
                  )}
                </div>

                <div className="p-5 space-y-4">
                  <div className="flex items-start justify-between gap-3">
                    <h3
                      id="souq-product-lightbox-title"
                      dir={ARABIC_SCRIPT_RE.test(lbProdName) ? 'rtl' : 'ltr'}
                      className="font-editorial text-xl font-bold leading-relaxed text-[#7A1C24] dark:text-[#E2858D] min-w-0 break-words"
                    >
                      {lbProdName}
                    </h3>
                    <span className="shrink-0 inline-flex items-center px-3 py-1 rounded-lg bg-[#1E4632]/10 dark:bg-[#7CD4A6]/15 border border-[#1E4632]/25 dark:border-[#7CD4A6]/30 text-sm font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6] whitespace-nowrap">
                      {formatBilingualAedPrice(lbProd.price, isAr)}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center justify-between gap-2.5 pt-1">
                    <button
                      type="button"
                      onClick={() => toggleProductSelection(lbBiz.id, safeIdx)}
                      aria-pressed={isLbSelected}
                      className={`ramsa-btn-tactile flex-1 min-h-[44px] px-4 py-2 rounded-xl border text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors cursor-pointer ${
                        isLbSelected
                          ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] text-white'
                          : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#9C6631] dark:border-[#D4A36A] text-[#9C6631] dark:text-[#D4A36A] hover:bg-[#9C6631]/10'
                      }`}
                    >
                      {isLbSelected ? (
                        <>
                          <Check className="w-4 h-4 shrink-0" />
                          <span>
                            {isAr ? 'محدد للطلب عبر واتساب' : 'Selected for WhatsApp Order'}
                          </span>
                        </>
                      ) : (
                        <>
                          <ShoppingBag className="w-4 h-4 shrink-0" />
                          <span>
                            {isAr ? 'تحديد هذا المنتج للطلب' : 'Select This Product for Order'}
                          </span>
                        </>
                      )}
                    </button>

                    {lbProds.length > 1 && (
                      <span className="text-xs font-semibold tabular-nums text-[#57534E] dark:text-[#9BA8B5] px-2">
                        {safeIdx + 1} / {lbProds.length}
                      </span>
                    )}
                  </div>
                </div>

                <SaduTrimDivider compact animate={false} />
              </div>
            </div>,
            document.body
          );
        })()}
    </div>
  );
};
