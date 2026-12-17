import React, { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  EyeOff,
  Globe,
  ImagePlus,
  KeyRound,
  Loader2,
  LogIn,
  LogOut,
  MapPin,
  MessageCircle,
  Pencil,
  PhoneCall,
  Plus,
  RefreshCw,
  ShieldCheck,
  Store,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import {
  AL_DHAFRA_TOWNS,
  AL_DHAFRA_TOWN_AR,
  BUSINESS_CATEGORIES,
  BUSINESS_CATEGORY_AR,
} from '../data/heritageData';
import type { Lang } from '../i18n/translations';
import {
  RAMSA_PRIVACY_POLICY_VERSION,
  type BusinessCategory,
  type BusinessContactChannels,
  type BusinessProduct,
  type BusinessStatusLookupResult,
  type FamilyBusiness,
  type MakerInteractionStats,
  type PrivacyConsentMetadata,
} from '../types';
import {
  buildCombinedContactString,
  extractWhatsappDigits,
  hasArabicScript,
  normalizeProductUnitTranslation,
  normalizeWebsiteUrl,
  parseContactChannelsFromLegacyContact,
  sanitizeContactChannels,
  translateOrTransliterateText,
} from '../utils/bilingualText';
import {
  compressImageForSouq,
  sanitizeBusinessProducts,
  type ProductRowDraft,
} from '../utils/businessMedia';
import { DatePalmAccent, SaduTrimDivider } from './SaduTrimDivider';
import { PrivacyConsentCheckbox } from './PrivacyConsentCheckbox';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import { ScrollReveal } from './ScrollReveal';
import {
  CheckBusinessStatusCard,
  type EditableSubmissionPayload,
} from './CheckBusinessStatusCard';
import { renderTextWithLtrPhones } from '../utils/formatPhoneBidi';
import {
  isValidSellerPasscode,
  isVerifiedFamilyBusiness,
  normalizeCheckStatusBucket,
  normalizeSellerPasscode,
  normalizeSellerSubmissionId,
  toWesternDigits,
} from '../utils/businessStatus';

/**
 * Restricts price string to numeric digits and optional decimal point.
 * Converts Arabic-Indic digits to ASCII and strips non-numeric characters.
 */
export function cleanNumericPriceInput(val: unknown): string {
  if (typeof val !== 'string' && typeof val !== 'number') return '';
  const western = toWesternDigits(String(val)).replace(/,/g, '.').replace(/٫/g, '.');
  const cleaned = western.replace(/[^0-9.]/g, '');
  const parts = cleaned.split('.');
  if (parts.length > 2) {
    return `${parts[0]}.${parts.slice(1).join('')}`;
  }
  return cleaned;
}

/**
 * Formats price with automatic bilingual currency suffix (AED in English / درهم in Arabic).
 * Automatically strips legacy or duplicate "AED", "درهم", "د.إ" to prevent "AED AED".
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
import {
  loginSellerInFirestore,
  lookupFullMakerRecordInFirestore,
  lookupMakerSubmissionStatusInFirestore,
  normalizeMakerStatKey,
  setLegacySellerPasscodeInFirestore,
} from '../utils/firestoreDashboard';
import {
  SELLER_SESSION_KEY,
  clearAllCachedBusinessSubmissions,
  clearSellerSession,
  loadSellerSession,
  saveSellerSession,
  type CachedBusinessSubmission,
} from '../utils/localProgress';
import { isNetworkOffline, useOnlineStatus } from '../hooks/useOnlineStatus';

interface FamilyBusinessesSectionProps {
  lang?: Lang;
  businesses: FamilyBusiness[];
  cachedSubmissions?: CachedBusinessSubmission[];
  onRemoveCachedSubmission?: (submissionId: string) => void;
  lastSubmittedBusinessId?: string;
  onPlayClick: () => void;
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
      sellerPasscode?: string;
      contact: string;
      contactChannels?: BusinessContactChannels;
    } & PrivacyConsentMetadata
  ) => Promise<
    | {
        submissionId?: string;
        businessName?: string;
        hasPendingUpdate?: boolean;
        movedFromApproved?: boolean;
      }
    | void
  >;
  defaultFormOpen?: boolean;
  openFormSignal?: number;
  openSellerPanelSignal?: number;
  highlighted?: boolean;
  hideDirectory?: boolean;
  showStats?: boolean;
  makerStats?: Record<string, MakerInteractionStats>;
  onMakerProfileView?: (business: FamilyBusiness) => void;
  onDeleteBusiness?: (
    submissionId: string,
    businessInfo?: { businessName?: string; contact?: string }
  ) => Promise<void>;
  onSellerSignOut?: () => void;
}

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

export const FamilyBusinessesSection: React.FC<FamilyBusinessesSectionProps> = ({
  lang = 'en',
  businesses,
  cachedSubmissions,
  onRemoveCachedSubmission,
  lastSubmittedBusinessId,
  onPlayClick,
  onCreateBusiness,
  defaultFormOpen = false,
  openFormSignal = 0,
  openSellerPanelSignal = 0,
  highlighted = false,
  hideDirectory = false,
  showStats = false,
  makerStats,
  onMakerProfileView,
  onDeleteBusiness,
  onSellerSignOut,
}) => {
  const isOnline = useOnlineStatus();
  const [selectedCategory, setSelectedCategory] = useState<'All' | BusinessCategory>('All');
  const [formOpen, setFormOpen] = useState(defaultFormOpen);
  const [copiedBizId, setCopiedBizId] = useState<string | null>(null);
  const [activeBizId, setActiveBizId] = useState<string | null>(null);

  useEffect(() => {
    if (openFormSignal > 0) {
      setFormOpen(true);
      setSuccessMsg(null);
    }
  }, [openFormSignal]);

  useEffect(() => {
    if (openSellerPanelSignal > 0) {
      setSellerAuthError(null);
      setSellerPanelOpen(true);
      const timer = window.setTimeout(() => {
        sellerPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
        const subIdInput = document.getElementById('seller-login-id') as HTMLInputElement | null;
        subIdInput?.focus({ preventScroll: true });
      }, 90);
      return () => window.clearTimeout(timer);
    }
  }, [openSellerPanelSignal]);

  const [businessName, setBusinessName] = useState('');
  const [arabicName, setArabicName] = useState('');
  const [familyOwner, setFamilyOwner] = useState('');
  const [town, setTown] = useState<string>(AL_DHAFRA_TOWNS[0]);
  const [category, setCategory] = useState<BusinessCategory>(BUSINESS_CATEGORIES[0]);
  const [offerings, setOfferings] = useState('');
  const [productRows, setProductRows] = useState<ProductRowDraft[]>([
    { name: '', price: '' },
  ]);
  const [compressingRowIdx, setCompressingRowIdx] = useState<number | null>(null);
  const [editingSubmissionId, setEditingSubmissionId] = useState<string | null>(null);
  const [editingIsApproved, setEditingIsApproved] = useState(false);
  const formRef = useRef<HTMLFormElement | null>(null);
  const sellerPanelRef = useRef<HTMLDivElement | null>(null);
  const [selectedChannels, setSelectedChannels] = useState<{
    phone: boolean;
    whatsapp: boolean;
    website: boolean;
  }>({
    phone: false,
    whatsapp: false,
    website: false,
  });
  const [phoneInput, setPhoneInput] = useState('');
  const [whatsappInput, setWhatsappInput] = useState('');
  const [websiteInput, setWebsiteInput] = useState('');
  const [sellerPasscode, setSellerPasscode] = useState('');
  const [showCreatePasscode, setShowCreatePasscode] = useState(false);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [successIsLivePendingUpdate, setSuccessIsLivePendingUpdate] = useState(false);
  const [submittedSubmissionId, setSubmittedSubmissionId] = useState<string | null>(null);
  const [copiedSubmissionId, setCopiedSubmissionId] = useState(false);

  // Cross-device Seller Session & Sign-In State
  const [activeSeller, setActiveSeller] = useState<{
    submissionId: string;
    business: FamilyBusiness;
    statusResult: BusinessStatusLookupResult;
  } | null>(null);
  const [sessionRestoring, setSessionRestoring] = useState<boolean>(() =>
    Boolean(loadSellerSession())
  );
  const [sellerPanelOpen, setSellerPanelOpen] = useState(false);
  const [loginSubIdInput, setLoginSubIdInput] = useState('');
  const [loginPasscodeInput, setLoginPasscodeInput] = useState('');
  const [showLoginPasscode, setShowLoginPasscode] = useState(false);
  const [sellerAuthLoading, setSellerAuthLoading] = useState(false);
  const [sellerAuthError, setSellerAuthError] = useState<string | null>(null);
  const [legacyClaimTarget, setLegacyClaimTarget] = useState<{
    submissionId: string;
    business: FamilyBusiness;
    statusResult: BusinessStatusLookupResult;
  } | null>(null);
  const [legacyNewPasscode, setLegacyNewPasscode] = useState('');
  const [showLegacyNewPasscode, setShowLegacyNewPasscode] = useState(false);
  const [legacySavingPasscode, setLegacySavingPasscode] = useState(false);
  const [copiedSellerId, setCopiedSellerId] = useState(false);
  const [refreshingSellerStatus, setRefreshingSellerStatus] = useState(false);
  const [loadingSellerEdit, setLoadingSellerEdit] = useState(false);
  const [sellerDeleteConfirmOpen, setSellerDeleteConfirmOpen] = useState(false);
  const [deletingSellerBusiness, setDeletingSellerBusiness] = useState(false);
  const [sellerDeleteError, setSellerDeleteError] = useState<string | null>(null);
  const [sellerNotice, setSellerNotice] = useState<string | null>(null);

  const [dynamicTranslations, setDynamicTranslations] = useState<
    Record<string, DynamicMakerTranslation>
  >({});
  const attemptedTranslationKeysRef = useRef<Set<string>>(new Set());
  const inFlightTranslationKeysRef = useRef<Set<string>>(new Set());

  const authenticateSellerAgainstBackend = async (
    rawSubmissionId: string,
    rawPasscode?: string
  ) => {
    const cleanSubId = normalizeSellerSubmissionId(rawSubmissionId);
    const cleanPasscode = normalizeSellerPasscode(rawPasscode);
    const fsRes = await loginSellerInFirestore(cleanSubId, cleanPasscode);

    if (fsRes.ok || fsRes.reason === 'legacy-no-passcode' || fsRes.reason === 'invalid-passcode' || fsRes.reason === 'passcode-required') {
      return fsRes;
    }

    // Fallback to Express server store when Firestore doc isn't found or client is unavailable
    try {
      const resp = await fetch('/api/businesses/seller-login', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          submissionId: cleanSubId,
          passcode: cleanPasscode,
        }),
      });
      if (resp.ok) {
        const data = (await resp.json().catch(() => null)) as {
          ok?: boolean;
          reason?: 'legacy-no-passcode' | 'passcode-required' | 'invalid-passcode' | 'not-found';
          business?: FamilyBusiness;
          result?: BusinessStatusLookupResult;
        } | null;
        if (data?.ok && data.business && data.result) {
          return {
            ok: true as const,
            business: data.business,
            statusResult: data.result,
          };
        }
        if (data?.reason === 'legacy-no-passcode' && data.business && data.result) {
          return {
            ok: false as const,
            reason: 'legacy-no-passcode' as const,
            business: data.business,
            statusResult: data.result,
          };
        }
        if (
          data?.reason === 'invalid-passcode' ||
          data?.reason === 'passcode-required' ||
          data?.reason === 'not-found'
        ) {
          return { ok: false as const, reason: data.reason };
        }
      }
    } catch {
      // Ignore network fallback failure
    }

    return fsRes;
  };

  useEffect(() => {
    let cancelled = false;
    const saved = loadSellerSession();
    if (!saved) {
      setSessionRestoring(false);
      return;
    }

    if (isNetworkOffline() || !isOnline) {
      setSessionRestoring(false);
      return;
    }

    const restoreSession = async () => {
      try {
        const res = await authenticateSellerAgainstBackend(saved.submissionId, saved.passcode);
        if (cancelled) return;
        if (res.ok) {
          setActiveSeller({
            submissionId: res.business.submissionId || saved.submissionId,
            business: res.business,
            statusResult: res.statusResult,
          });
        } else if (res.reason === 'not-found' || res.reason === 'invalid-passcode') {
          clearSellerSession();
          clearAllCachedBusinessSubmissions();
          setActiveSeller(null);
        }
      } finally {
        if (!cancelled) {
          setSessionRestoring(false);
        }
      }
    };

    void restoreSession();
    return () => {
      cancelled = true;
    };
  }, [isOnline]);

  useEffect(() => {
    const handleStorageSync = (event: StorageEvent) => {
      if (event.key !== SELLER_SESSION_KEY) return;
      const synced = loadSellerSession();
      if (!synced) {
        setActiveSeller(null);
      }
    };
    window.addEventListener('storage', handleStorageSync);
    return () => window.removeEventListener('storage', handleStorageSync);
  }, []);

  useEffect(() => {
    if (!sellerDeleteConfirmOpen) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deletingSellerBusiness) {
        setSellerDeleteConfirmOpen(false);
        setSellerDeleteError(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [sellerDeleteConfirmOpen, deletingSellerBusiness]);

  const verifiedBusinesses = businesses.filter((biz) =>
    isVerifiedFamilyBusiness(biz)
  );

  useEffect(() => {
    if (hideDirectory || !isOnline || isNetworkOffline()) return;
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
  }, [lang, verifiedBusinesses, dynamicTranslations, hideDirectory, isOnline]);

  const filteredBusinesses =
    selectedCategory === 'All'
      ? verifiedBusinesses
      : verifiedBusinesses.filter((biz) => biz.category === selectedCategory);

  const handleAddProductRow = () => {
    onPlayClick();
    setProductRows((prev) => [...prev, { name: '', price: '' }]);
  };

  const handleUpdateProductRow = (idx: number, field: 'name' | 'price', value: string) => {
    let sanitizedValue = value;
    if (field === 'price') {
      sanitizedValue = cleanNumericPriceInput(value);
    }
    setProductRows((prev) =>
      prev.map((row, rowIdx) => {
        if (rowIdx !== idx) return row;
        if (field === 'name' && row.name !== sanitizedValue) {
          return { ...row, name: sanitizedValue, nameEn: undefined, nameAr: undefined };
        }
        return { ...row, [field]: sanitizedValue };
      })
    );
  };

  const handleRemoveProductRow = (idx: number) => {
    onPlayClick();
    setProductRows((prev) => {
      if (prev.length <= 1) return [{ name: '', price: '' }];
      return prev.filter((_, rowIdx) => rowIdx !== idx);
    });
  };

  const handleProductPhotoSelected = async (
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;

    setCompressingRowIdx(idx);
    setErrorMsg(null);
    try {
      const compressed = await compressImageForSouq(file, 700, 0.72);
      setProductRows((prev) =>
        prev.map((row, rowIdx) =>
          rowIdx === idx
            ? { ...row, image: compressed.dataUrl, pendingPhoto: compressed }
            : row
        )
      );
    } catch {
      setErrorMsg(
        lang === 'ar'
          ? 'تعذر تجهيز صورة المنتج المحددة. يرجى اختيار صورة بصيغة JPG أو PNG أو WebP.'
          : 'Unable to process the selected product photo. Please try a JPG, PNG, or WebP file.'
      );
    } finally {
      setCompressingRowIdx(null);
    }
  };

  const handleRemoveProductPhoto = (idx: number) => {
    onPlayClick();
    setProductRows((prev) =>
      prev.map((row, rowIdx) =>
        rowIdx === idx ? { ...row, image: undefined, pendingPhoto: undefined } : row
      )
    );
  };

  const handleStartEditSubmission = (payload: EditableSubmissionPayload) => {
    const source =
      payload.hasPendingUpdate && payload.pendingUpdate ? payload.pendingUpdate : payload;
    setEditingSubmissionId(payload.submissionId);
    setEditingIsApproved(Boolean(payload.isCurrentlyApproved));
    setBusinessName(source.businessName || '');
    setArabicName(source.arabicName || '');
    setFamilyOwner(source.familyOwner || '');
    setTown(
      source.town && (AL_DHAFRA_TOWNS as readonly string[]).includes(source.town)
        ? source.town
        : AL_DHAFRA_TOWNS[0]
    );
    setCategory(source.category || BUSINESS_CATEGORIES[0]);
    setOfferings(source.offerings || '');

    const resolvedChannels =
      source.contactChannels && Object.keys(source.contactChannels).length > 0
        ? source.contactChannels
        : parseContactChannelsFromLegacyContact(source.contact || '');

    setSelectedChannels({
      phone: Boolean(resolvedChannels.phone),
      whatsapp: Boolean(resolvedChannels.whatsapp),
      website: Boolean(resolvedChannels.website),
    });
    setPhoneInput(resolvedChannels.phone || '');
    setWhatsappInput(resolvedChannels.whatsapp || '');
    setWebsiteInput(resolvedChannels.website || '');

    const loadedProducts = Array.isArray(source.products) && source.products.length > 0
      ? source.products.map((p) => ({
          name: p.name,
          nameEn: p.nameEn,
          nameAr: p.nameAr,
          price: cleanNumericPriceInput(p.price).replace(/\.$/, ''),
          image: p.image,
        }))
      : [{ name: '', price: '' }];
    setProductRows(loadedProducts);
    setPrivacyAgreed(true);
    setErrorMsg(null);
    setSuccessMsg(null);
    setFormOpen(true);
    window.setTimeout(() => {
      formRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const resetFormFields = () => {
    setBusinessName('');
    setArabicName('');
    setFamilyOwner('');
    setTown(AL_DHAFRA_TOWNS[0]);
    setCategory(BUSINESS_CATEGORIES[0]);
    setOfferings('');
    setProductRows([{ name: '', price: '' }]);
    setSelectedChannels({ phone: false, whatsapp: false, website: false });
    setPhoneInput('');
    setWhatsappInput('');
    setWebsiteInput('');
    setSellerPasscode('');
    setShowCreatePasscode(false);
    setPrivacyAgreed(false);
    setEditingSubmissionId(null);
    setEditingIsApproved(false);
  };

  const handleSellerSignOut = () => {
    onPlayClick();
    clearSellerSession();
    clearAllCachedBusinessSubmissions();
    setActiveSeller(null);
    setLoginSubIdInput('');
    setLoginPasscodeInput('');
    setShowLoginPasscode(false);
    setSellerAuthError(null);
    setLegacyClaimTarget(null);
    setLegacyNewPasscode('');
    setShowLegacyNewPasscode(false);
    setSubmittedSubmissionId(null);
    setSuccessMsg(null);
    setSellerDeleteConfirmOpen(false);
    setSellerDeleteError(null);
    setSellerPanelOpen(false);
    if (editingSubmissionId) {
      resetFormFields();
      setFormOpen(false);
    }
    setSellerNotice(
      lang === 'ar'
        ? 'تم تسجيل الخروج ومسح بيانات البائع من هذا الجهاز بنجاح. يبقى مشروعك المنشور كما هو دون تغيير.'
        : 'Signed out from this device cleanly. Your public business listing remains unaffected.'
    );
    onSellerSignOut?.();
  };

  const handleSellerLoginSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onPlayClick();
    setSellerAuthError(null);
    setSellerNotice(null);
    setLegacyClaimTarget(null);

    const cleanSubId = normalizeSellerSubmissionId(loginSubIdInput);
    const cleanPasscode = normalizeSellerPasscode(loginPasscodeInput);

    if (!cleanSubId || cleanSubId.length < 4) {
      setSellerAuthError(
        lang === 'ar'
          ? 'يرجى إدخال رمز التقديم المرجعي (مثل RAMSA-XXXX).'
          : 'Please enter a valid Submission ID (e.g., RAMSA-XXXX).'
      );
      return;
    }

    if (cleanPasscode && !isValidSellerPasscode(cleanPasscode)) {
      setSellerAuthError(
        lang === 'ar'
          ? 'يجب أن يتكون رمز مرور البائع من ٤ إلى ٦ أرقام أو أحرف بدون مسافات.'
          : 'Seller Passcode must be 4–6 digits or characters with no spaces.'
      );
      return;
    }

    if (isNetworkOffline() || !isOnline) {
      setSellerAuthError(
        lang === 'ar'
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال لتسجيل الدخول كصاحب مشروع.'
          : 'You are currently offline. Please reconnect to sign in to your business.'
      );
      return;
    }

    setSellerAuthLoading(true);
    try {
      const res = await authenticateSellerAgainstBackend(cleanSubId, cleanPasscode);
      if (res.ok) {
        const finalSubId = res.business.submissionId || cleanSubId;
        saveSellerSession({ submissionId: finalSubId, passcode: cleanPasscode });
        setActiveSeller({
          submissionId: finalSubId,
          business: res.business,
          statusResult: res.statusResult,
        });
        setLoginSubIdInput('');
        setLoginPasscodeInput('');
        setSellerPanelOpen(false);
        return;
      }

      if (res.reason === 'legacy-no-passcode') {
        setLegacyClaimTarget({
          submissionId: res.business.submissionId || cleanSubId,
          business: res.business,
          statusResult: res.statusResult,
        });
        setLegacyNewPasscode('');
        return;
      }

      if (res.reason === 'passcode-required') {
        setSellerAuthError(
          lang === 'ar'
            ? 'هذا المشروع محمي برمز مرور البائع. يرجى إدخال رمز المرور المكون من ٤ إلى ٦ أرقام أو أحرف.'
            : 'This listing has a Seller Passcode. Please enter your 4–6 character passcode.'
        );
        return;
      }

      if (res.reason === 'invalid-passcode') {
        setSellerAuthError(
          lang === 'ar'
            ? 'رمز مرور البائع غير صحيح. يرجى المحاولة مرة أخرى.'
            : 'Incorrect Seller Passcode. Please check and try again.'
        );
        return;
      }

      if (res.reason === 'not-found') {
        setSellerAuthError(
          lang === 'ar'
            ? `لم يتم العثور على مشروع بالرمز ${cleanSubId}. تأكد من كتابة الرمز الصحيح.`
            : `No business listing found with Submission ID ${cleanSubId}.`
        );
        return;
      }

      setSellerAuthError(
        lang === 'ar'
          ? 'تعذر التحقق من البيانات حاليًا. يرجى المحاولة مرة أخرى.'
          : 'Unable to verify seller credentials right now. Please try again.'
      );
    } finally {
      setSellerAuthLoading(false);
    }
  };

  const handleSetLegacyPasscodeSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!legacyClaimTarget || legacySavingPasscode) return;
    onPlayClick();
    setSellerAuthError(null);

    const cleanPasscode = normalizeSellerPasscode(legacyNewPasscode);
    if (!isValidSellerPasscode(cleanPasscode)) {
      setSellerAuthError(
        lang === 'ar'
          ? 'يرجى اختيار رمز مرور من ٤ إلى ٦ أرقام أو أحرف (بدون مسافات).'
          : 'Please choose a Seller Passcode of 4–6 digits or characters (no spaces).'
      );
      return;
    }

    if (isNetworkOffline() || !isOnline) {
      setSellerAuthError(
        lang === 'ar'
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال لحفظ رمز المرور.'
          : 'You are currently offline. Please reconnect to save your Seller Passcode.'
      );
      return;
    }

    setLegacySavingPasscode(true);
    try {
      const targetId = legacyClaimTarget.submissionId;
      const [fsRes, apiRes] = await Promise.all([
        setLegacySellerPasscodeInFirestore(targetId, cleanPasscode),
        fetch('/api/businesses/set-passcode', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ submissionId: targetId, passcode: cleanPasscode }),
        })
          .then(async (r) => {
            if (!r.ok) return null;
            return (await r.json().catch(() => null)) as {
              ok?: boolean;
              business?: FamilyBusiness;
              result?: BusinessStatusLookupResult;
            } | null;
          })
          .catch(() => null),
      ]);

      if (fsRes.ok) {
        saveSellerSession({ submissionId: targetId, passcode: cleanPasscode });
        setActiveSeller({
          submissionId: targetId,
          business: fsRes.business,
          statusResult: fsRes.statusResult,
        });
        setLegacyClaimTarget(null);
        setLegacyNewPasscode('');
        setLoginSubIdInput('');
        setLoginPasscodeInput('');
        setSellerPanelOpen(false);
        return;
      }

      if (apiRes?.ok && apiRes.business && apiRes.result) {
        saveSellerSession({ submissionId: targetId, passcode: cleanPasscode });
        setActiveSeller({
          submissionId: targetId,
          business: apiRes.business,
          statusResult: apiRes.result,
        });
        setLegacyClaimTarget(null);
        setLegacyNewPasscode('');
        setLoginSubIdInput('');
        setLoginPasscodeInput('');
        setSellerPanelOpen(false);
        return;
      }

      setSellerAuthError(
        !fsRes.ok && fsRes.reason === 'already-has-passcode'
          ? lang === 'ar'
            ? 'تم تعيين رمز مرور لهذا المشروع مسبقًا. يرجى تسجيل الدخول به.'
            : 'This listing already has a Seller Passcode set. Please sign in with it.'
          : lang === 'ar'
            ? 'تعذر حفظ رمز مرور البائع حاليًا. يرجى المحاولة مرة أخرى.'
            : 'Unable to save your Seller Passcode right now. Please try again.'
      );
    } finally {
      setLegacySavingPasscode(false);
    }
  };

  const handleRefreshActiveSellerStatus = async () => {
    if (!activeSeller || refreshingSellerStatus) return;
    onPlayClick();
    if (isNetworkOffline() || !isOnline) {
      setSellerNotice(
        lang === 'ar'
          ? 'أنت غير متصل بالإنترنت حاليًا — يرجى الاتصال لتحديث حالة المشروع.'
          : 'You are currently offline — please reconnect to refresh live verification status.'
      );
      return;
    }

    setRefreshingSellerStatus(true);
    setSellerNotice(null);
    try {
      const cleanSubId = activeSeller.submissionId;
      const [fsStatus, fsFull, apiRes] = await Promise.all([
        lookupMakerSubmissionStatusInFirestore(cleanSubId).catch(() => null),
        lookupFullMakerRecordInFirestore(cleanSubId).catch(() => null),
        fetch(`/api/businesses/status?query=${encodeURIComponent(cleanSubId)}`)
          .then(async (r) => {
            if (!r.ok) return null;
            const data = (await r.json().catch(() => null)) as {
              found?: boolean;
              result?: BusinessStatusLookupResult;
            } | null;
            return data?.found && data.result ? data.result : null;
          })
          .catch(() => null),
      ]);

      const getRecencyMs = (item: {
        updatedAt?: string;
        moderatedAt?: string;
        createdAt: string;
      }) =>
        Math.max(
          item.updatedAt ? new Date(item.updatedAt).getTime() || 0 : 0,
          item.moderatedAt ? new Date(item.moderatedAt).getTime() || 0 : 0,
          new Date(item.createdAt).getTime() || 0
        );

      const nextStatus =
        fsStatus && apiRes
          ? getRecencyMs(fsStatus) >= getRecencyMs(apiRes)
            ? fsStatus
            : apiRes
          : fsStatus || apiRes;
      if (nextStatus) {
        setActiveSeller((prev) =>
          prev
            ? {
                submissionId: prev.submissionId,
                business:
                  fsFull && (!apiRes || getRecencyMs(fsFull) >= getRecencyMs(apiRes))
                    ? fsFull
                    : {
                        ...prev.business,
                        businessName: nextStatus.businessName,
                        arabicName: nextStatus.arabicName,
                        familyOwner: nextStatus.familyOwner,
                        town: nextStatus.town,
                        category: nextStatus.category,
                        offerings: nextStatus.offerings || prev.business.offerings,
                        products: nextStatus.products ?? prev.business.products,
                        contact: nextStatus.contact || prev.business.contact,
                        contactChannels: nextStatus.contactChannels,
                        verificationStatus: nextStatus.verificationStatus,
                        verified: nextStatus.verified,
                        moderatedAt: nextStatus.moderatedAt,
                        updatedAt: nextStatus.updatedAt,
                      },
                statusResult: nextStatus,
              }
            : null
        );
      }
    } finally {
      setRefreshingSellerStatus(false);
    }
  };

  const handleEditFromActiveSeller = async () => {
    if (!activeSeller || loadingSellerEdit) return;
    onPlayClick();
    setLoadingSellerEdit(true);
    try {
      const cleanSubId = activeSeller.submissionId;
      const offline = isNetworkOffline() || !isOnline;
      const [fsRecord, apiRes] = offline
        ? [null, null]
        : await Promise.all([
            lookupFullMakerRecordInFirestore(cleanSubId).catch(() => null),
            fetch(`/api/businesses/status?query=${encodeURIComponent(cleanSubId)}`)
              .then(async (r) => {
                if (!r.ok) return null;
                const data = (await r.json().catch(() => null)) as {
                  found?: boolean;
                  result?: BusinessStatusLookupResult;
                } | null;
                return data?.found && data.result ? data.result : null;
              })
              .catch(() => null),
          ]);

      const getRecencyMs = (item: {
        updatedAt?: string;
        moderatedAt?: string;
        createdAt: string;
      }) =>
        Math.max(
          item.updatedAt ? new Date(item.updatedAt).getTime() || 0 : 0,
          item.moderatedAt ? new Date(item.moderatedAt).getTime() || 0 : 0,
          new Date(item.createdAt).getTime() || 0
        );

      const useFirestore =
        Boolean(fsRecord) && (!apiRes || getRecencyMs(fsRecord!) >= getRecencyMs(apiRes));

      if (fsRecord && useFirestore) {
        handleStartEditSubmission({
          submissionId: fsRecord.submissionId || cleanSubId,
          businessName: fsRecord.businessName,
          arabicName: fsRecord.arabicName,
          familyOwner: fsRecord.familyOwner,
          town: fsRecord.town,
          category: fsRecord.category,
          offerings: fsRecord.offerings,
          products: fsRecord.products,
          contact: fsRecord.contact,
          contactChannels: fsRecord.contactChannels,
          isCurrentlyApproved: isVerifiedFamilyBusiness(fsRecord),
          hasPendingUpdate: Boolean(fsRecord.hasPendingUpdate && fsRecord.pendingUpdate),
          pendingUpdate: fsRecord.pendingUpdate,
        });
        return;
      }

      if (apiRes) {
        handleStartEditSubmission({
          submissionId: apiRes.submissionId || cleanSubId,
          businessName: apiRes.businessName,
          arabicName: apiRes.arabicName,
          familyOwner: apiRes.familyOwner,
          town: apiRes.town,
          category: apiRes.category,
          offerings: apiRes.offerings,
          products: apiRes.products,
          contact: apiRes.contact,
          contactChannels: apiRes.contactChannels,
          isCurrentlyApproved: apiRes.verificationStatus === 'verified',
          hasPendingUpdate: Boolean(apiRes.hasPendingUpdate && apiRes.pendingUpdate),
          pendingUpdate: apiRes.pendingUpdate,
        });
        return;
      }

      const b = activeSeller.business;
      const s = activeSeller.statusResult;
      handleStartEditSubmission({
        submissionId: cleanSubId,
        businessName: b.businessName,
        arabicName: b.arabicName,
        familyOwner: b.familyOwner,
        town: b.town,
        category: b.category,
        offerings: b.offerings,
        products: b.products,
        contact: b.contact,
        contactChannels: b.contactChannels,
        isCurrentlyApproved: s.verificationStatus === 'verified',
        hasPendingUpdate: Boolean(s.hasPendingUpdate && s.pendingUpdate),
        pendingUpdate: s.pendingUpdate,
      });
    } finally {
      setLoadingSellerEdit(false);
    }
  };

  const handleConfirmDeleteActiveSeller = async () => {
    if (!activeSeller || !onDeleteBusiness || deletingSellerBusiness) return;
    onPlayClick();
    if (isNetworkOffline() || !isOnline) {
      setSellerDeleteError(
        lang === 'ar'
          ? 'أنت غير متصل بالإنترنت حاليًا — يرجى الاتصال لحذف المشروع نهائيًا.'
          : 'You are currently offline — please reconnect to permanently delete your business.'
      );
      return;
    }

    const cleanSubId = activeSeller.submissionId.trim().toUpperCase();
    const deletedBizName = activeSeller.business.businessName;
    setDeletingSellerBusiness(true);
    setSellerDeleteError(null);
    try {
      await onDeleteBusiness(cleanSubId, {
        businessName: activeSeller.business.businessName,
        contact: activeSeller.business.contact,
      });
      clearSellerSession();
      clearAllCachedBusinessSubmissions();
      setActiveSeller(null);
      setSellerDeleteConfirmOpen(false);
      if (editingSubmissionId?.trim().toUpperCase() === cleanSubId) {
        resetFormFields();
        setFormOpen(false);
      }
      if (submittedSubmissionId?.trim().toUpperCase() === cleanSubId) {
        setSubmittedSubmissionId(null);
        setSuccessMsg(null);
      }
      setSellerNotice(
        lang === 'ar'
          ? `تم حذف «${deletedBizName}» نهائيًا وتسجيل الخروج من هذا الجهاز.`
          : `Permanently deleted "${deletedBizName}" and signed out from this device.`
      );
    } catch (err: unknown) {
      const errCode = (err as { code?: string })?.code;
      const errMsg = (err as { message?: string })?.message;
      console.error('[Seller Modal Delete Active Seller Error]', {
        code: errCode,
        message: errMsg,
        submissionId: cleanSubId,
        error: err,
      });
      setSellerDeleteError(
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'تعذر حذف المشروع حاليًا. يرجى المحاولة مرة أخرى.'
            : 'Unable to delete your business right now. Please try again.'
      );
    } finally {
      setDeletingSellerBusiness(false);
    }
  };

  const handleRequestSellerSignIn = (prefillSubId?: string) => {
    setSellerNotice(null);
    setSellerAuthError(null);
    setLegacyClaimTarget(null);
    if (prefillSubId) {
      setLoginSubIdInput(normalizeSellerSubmissionId(prefillSubId));
    }
    setSellerPanelOpen(true);
    window.setTimeout(() => {
      sellerPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleDeleteBusinessFromCard = onDeleteBusiness
    ? async (
        submissionId: string,
        businessInfo?: { businessName?: string; contact?: string }
      ) => {
        await onDeleteBusiness(submissionId, businessInfo);
        const upperSubId = submissionId.trim().toUpperCase();
        if (
          activeSeller &&
          activeSeller.submissionId.trim().toUpperCase() === upperSubId
        ) {
          clearSellerSession();
          clearAllCachedBusinessSubmissions();
          setActiveSeller(null);
        }
        if (
          editingSubmissionId &&
          editingSubmissionId.trim().toUpperCase() === upperSubId
        ) {
          resetFormFields();
          setFormOpen(false);
        }
        if (
          submittedSubmissionId &&
          submittedSubmissionId.trim().toUpperCase() === upperSubId
        ) {
          setSubmittedSubmissionId(null);
          setSuccessMsg(null);
        }
      }
    : undefined;

  const handleToggleChannel = (channel: 'phone' | 'whatsapp' | 'website') => {
    onPlayClick();
    setSelectedChannels((prev) => ({
      ...prev,
      [channel]: !prev[channel],
    }));
    setErrorMsg(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    const hasBusinessName = businessName.trim().length > 0;
    const hasTown = town.trim().length > 0;
    const hasCategory = category.trim().length > 0;
    const hasOfferings = offerings.trim().length > 0;

    if (!hasBusinessName || !hasTown || !hasCategory || !hasOfferings) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى تعبئة جميع الحقول المطلوبة: اسم المشروع، المدينة/الواحة، التخصص الحرفي، ونبذة عن ما يقدمه المشروع.'
          : 'Please complete all required fields: Business/Workshop Name, Al Dhafra Town/Oasis, Craft or Harvest Specialty, and What Your Business Offers.'
      );
      return;
    }

    const activeChannelKeys = (['phone', 'whatsapp', 'website'] as const).filter(
      (k) => selectedChannels[k]
    );
    if (activeChannelKeys.length === 0) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى اختيار وسيلة تواصل واحدة على الأقل (الهاتف أو واتساب أو الموقع الإلكتروني) وإدخال بياناتها.'
          : 'Please select at least one contact channel (Phone, WhatsApp, or Website) and fill in its details.'
      );
      return;
    }

    if (selectedChannels.phone && extractWhatsappDigits(phoneInput).length < 7) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال رقم هاتف صحيح للتواصل (7 أرقام على الأقل).'
          : 'Please enter a valid Phone number for your selected Phone channel.'
      );
      return;
    }

    if (selectedChannels.whatsapp && extractWhatsappDigits(whatsappInput).length < 7) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال رقم واتساب صحيح (7 أرقام على الأقل، مثال: +971 50 555 0192).'
          : 'Please enter a valid WhatsApp number (at least 7 digits, e.g. +971 50 555 0192).'
      );
      return;
    }

    if (selectedChannels.website && !normalizeWebsiteUrl(websiteInput)) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال رابط موقع إلكتروني صحيح (مثال: https://liwadates.com).'
          : 'Please enter a valid Website URL (e.g. https://liwadates.com).'
      );
      return;
    }

    const contactChannels = sanitizeContactChannels({
      ...(selectedChannels.phone ? { phone: phoneInput.trim() } : {}),
      ...(selectedChannels.whatsapp ? { whatsapp: whatsappInput.trim() } : {}),
      ...(selectedChannels.website
        ? { website: normalizeWebsiteUrl(websiteInput) || websiteInput.trim() }
        : {}),
    });

    const combinedContact = contactChannels ? buildCombinedContactString(contactChannels) : '';
    if (!contactChannels || !combinedContact) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى اختيار وسيلة تواصل واحدة على الأقل وتعبئة بياناتها.'
          : 'Please select at least one contact channel and complete its field.'
      );
      return;
    }

    const incompleteRow = productRows.some((row) => {
      const hasName = row.name.trim().length > 0;
      const cleanPrice = cleanNumericPriceInput(row.price).replace(/\.$/, '');
      const hasPrice = cleanPrice.length > 0;
      const hasPhoto = Boolean(row.pendingPhoto || row.image);
      return (hasName && !hasPrice) || (!hasName && (hasPrice || hasPhoto));
    });

    if (incompleteRow) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إكمال اسم المنتج والسعر بالدرهم لكل صف منتج مضاف (أو إزالة الصف غير المكتمل).'
          : 'Please enter both Product Name and Price (AED) for every product row, or remove unused rows.'
      );
      return;
    }

    const sanitizedProductRows = productRows.map((row) => ({
      ...row,
      price: cleanNumericPriceInput(row.price).replace(/\.$/, ''),
    }));

    const cleanProducts = sanitizeBusinessProducts(
      sanitizedProductRows.filter((row) => row.name.trim().length > 0 && row.price.length > 0)
    );
    if (cleanProducts.length === 0) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إضافة منتج واحد على الأقل مع اسمه وسعره بالدرهم.'
          : 'Please add at least one product with both its Name and Price in AED.'
      );
      return;
    }

    const normalizedPasscode = normalizeSellerPasscode(sellerPasscode);
    if (!editingSubmissionId && !isValidSellerPasscode(normalizedPasscode)) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى تعيين رمز مرور البائع (٤ إلى ٦ أرقام أو أحرف بدون مسافات) لإدارة مشروعك من أي جهاز.'
          : 'Please set a Seller Passcode / PIN (4–6 digits or characters, no spaces) so you can manage your listing from any device.'
      );
      return;
    }

    if (!privacyAgreed) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى قراءة سياسة الخصوصية والموافقة عليها قبل النشر.'
          : 'Please read and agree to Ramsa’s Privacy Policy before publishing.'
      );
      return;
    }

    if (isNetworkOffline() || !isOnline) {
      setErrorMsg(
        lang === 'ar'
          ? 'أنت غير متصل بالإنترنت حاليًا. يرجى الاتصال بالإنترنت لإرسال نشاط الأسرة للمراجعة.'
          : 'You are currently offline. Please reconnect to submit your family business for verification.'
      );
      return;
    }

    setErrorMsg(null);
    setSuccessMsg(null);
    setSubmitting(true);
    try {
      const submittedName = businessName.trim();
      const submittedArabicName = arabicName.trim() || undefined;
      const submittedOwner = familyOwner.trim();
      const wasEditingId = editingSubmissionId;
      const created = await onCreateBusiness({
        businessName: submittedName,
        arabicName: submittedArabicName,
        familyOwner: submittedOwner,
        town,
        category,
        offerings: offerings.trim(),
        products: cleanProducts,
        productDrafts: sanitizedProductRows.filter(
          (row) => row.name.trim().length > 0 && row.price.length > 0
        ),
        editingSubmissionId: wasEditingId || undefined,
        ...(wasEditingId ? {} : { sellerPasscode: normalizedPasscode }),
        contact: combinedContact,
        contactChannels,
        privacyConsent: true,
        privacyPolicyVersion: RAMSA_PRIVACY_POLICY_VERSION,
        consentTimestamp: new Date().toISOString(),
        language: lang,
      });
      const refId =
        created && typeof created === 'object' && typeof created.submissionId === 'string'
          ? created.submissionId
          : wasEditingId || null;
      const movedFromApproved = Boolean(
        created &&
          typeof created === 'object' &&
          (created.movedFromApproved || created.hasPendingUpdate)
      );

      // Isolate secondary post-save steps so any optional UI/session refresh error cannot override the saved confirmation
      try {
        if (!wasEditingId && refId && isValidSellerPasscode(normalizedPasscode)) {
          saveSellerSession({ submissionId: refId, passcode: normalizedPasscode });
          const nowIso = new Date().toISOString();
          const createdBiz: FamilyBusiness = {
            id: `local-${refId}`,
            submissionId: refId,
            businessName: submittedName,
            arabicName: submittedArabicName,
            familyOwner: submittedOwner,
            town,
            category,
            offerings: offerings.trim(),
            products: cleanProducts,
            contact: combinedContact,
            contactChannels,
            verificationStatus: 'pending',
            verified: false,
            createdAt: nowIso,
            hasSellerPasscode: true,
          };
          setActiveSeller({
            submissionId: refId,
            business: createdBiz,
            statusResult: {
              businessName: submittedName,
              arabicName: submittedArabicName,
              familyOwner: submittedOwner,
              town,
              category,
              offerings: offerings.trim(),
              products: cleanProducts,
              contact: combinedContact,
              contactChannels,
              submissionId: refId,
              verificationStatus: 'pending',
              verified: false,
              hasPendingUpdate: false,
              createdAt: nowIso,
              hasSellerPasscode: true,
            },
          });
          setSellerNotice(null);
        } else if (wasEditingId && refId) {
          const nowIso = new Date().toISOString();
          const refreshedStatus = await lookupMakerSubmissionStatusInFirestore(refId).catch(() => null);
          const isRefreshedPending =
            refreshedStatus &&
            refreshedStatus.verificationStatus === 'pending' &&
            !refreshedStatus.verified;

          setActiveSeller((prev) =>
            prev && prev.submissionId.trim().toUpperCase() === refId.trim().toUpperCase()
              ? {
                  ...prev,
                  business: {
                    ...prev.business,
                    businessName: submittedName,
                    arabicName: submittedArabicName,
                    familyOwner: submittedOwner,
                    town,
                    category,
                    offerings: offerings.trim(),
                    products: cleanProducts,
                    contact: combinedContact,
                    contactChannels,
                    verificationStatus: 'pending',
                    verified: false,
                    hasPendingUpdate: false,
                    pendingUpdate: undefined,
                    moderatedAt: undefined,
                    updatedAt: nowIso,
                  },
                  statusResult: isRefreshedPending
                    ? refreshedStatus
                    : {
                        ...prev.statusResult,
                        businessName: submittedName,
                        arabicName: submittedArabicName,
                        familyOwner: submittedOwner,
                        town,
                        category,
                        offerings: offerings.trim(),
                        products: cleanProducts,
                        contact: combinedContact,
                        contactChannels,
                        verificationStatus: 'pending',
                        verified: false,
                        hasPendingUpdate: false,
                        pendingUpdate: undefined,
                        moderatedAt: undefined,
                        updatedAt: nowIso,
                        hasPreviousApprovedData:
                          movedFromApproved || prev.statusResult.hasPreviousApprovedData,
                      },
                }
              : prev
          );
        }
      } catch (postSaveErr) {
        console.warn('Non-fatal post-save UI refresh error:', postSaveErr);
      }

      setErrorMsg(null);
      setSubmittedSubmissionId(refId);
      setSuccessIsLivePendingUpdate(false);
      setCopiedSubmissionId(false);
      setSuccessMsg(
        wasEditingId
          ? movedFromApproved
            ? lang === 'ar'
              ? `تم حفظ تعديلات «${submittedName}» ونقل المشروع إلى قيد المراجعة! سيتوقف ظهوره مؤقتًا في سوق الظفرة حتى يعتمد الفريق التعديلات.`
              : `Updates for «${submittedName}» have been saved and moved to Pending! Your listing is temporarily paused in Al Dhafra Souq until our team approves your edits.`
            : lang === 'ar'
              ? `تم حفظ تعديلات «${submittedName}» وإعادة إرسالها للمراجعة والتحقق.`
              : `Updates for «${submittedName}» have been saved and are pending review and verification.`
          : lang === 'ar'
            ? `شكرًا لكم — تم إرسال طلب «${submittedName}» وهو الآن بانتظار المراجعة والتحقق قبل ظهوره في دليل سوق الظفرة.`
            : `Thank you — your application for «${submittedName}» is now pending review and verification before appearing in the public Al Dhafra Souq directory.`
      );
      resetFormFields();
      setFormOpen(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error
          ? err.message
          : lang === 'ar'
            ? 'تعذّر نشر مشروع الأسرة حاليًا.'
            : 'Unable to post your family business.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <section
      id="family-footprint-section"
      aria-labelledby="family-businesses-heading"
      className={`scroll-mt-20 relative rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border p-5 sm:p-8 overflow-hidden space-y-6 transition-all duration-300 ${
        highlighted
          ? 'border-[#1E4632] dark:border-[#7CD4A6] ring-2 ring-[#1E4632]/40 dark:ring-[#7CD4A6]/40'
          : 'border-[#E6E2DC] dark:border-[#24313F]'
      }`}
    >
      <DatePalmAccent className="hidden sm:block absolute -top-2 -right-3 w-36 h-36 opacity-55" flip />

      <ScrollReveal>
        <div className="relative flex flex-col gap-4">
          <div className="space-y-1.5 w-full max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A]">
              {lang === 'ar'
                ? 'بصمة أهالي الظفرة · دليل المشاريع العائلية'
                : 'AL DHAFRA FAMILY FOOTPRINT · دليل مشاريع أهالي الظفرة'}
            </p>
            <h2
              id="family-businesses-heading"
              className="font-editorial text-2xl sm:text-3xl font-bold text-[#7A1C24] dark:text-[#E2858D]"
            >
              {lang === 'ar'
                ? 'مشاريع الأسر الإماراتية في ليوا والظفرة'
                : 'Emirati Family Businesses in Liwa & Al Dhafra'}
            </h2>
            <p className="text-sm sm:text-base text-[#57534E] dark:text-[#9BA8B5]">
              {lang === 'ar'
                ? 'تعرّف إلى أنوال السدو ومزارع النخيل وصنّاع الخرس والبخور في الظفرة، أو أضف مشروع أسرتك ليظهر للزوار طوال العام.'
                : 'Discover family-run looms, date farms, clay potters, and bukhoor makers across Al Dhafra—or post your own family business to establish a lasting footprint.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {!activeSeller && (
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  setSellerAuthError(null);
                  setSellerPanelOpen((prev) => !prev);
                }}
                className="ramsa-btn-tactile min-h-[46px] px-4 py-2.5 rounded-xl border border-[#7A1C24]/45 dark:border-[#E2858D]/45 bg-[#FAF9F6] dark:bg-[#0B1117] text-[#7A1C24] dark:text-[#E2858D] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#7A1C24]/6 dark:hover:bg-[#E2858D]/10 transition-colors shrink-0 cursor-pointer"
              >
                <KeyRound className="w-4 h-4 shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'دخول البائع · إدارة مشروعك'
                    : 'Seller Sign In · Manage Business'}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setFormOpen((prev) => !prev);
                setSuccessMsg(null);
              }}
              className="ramsa-btn-tactile min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity shrink-0 cursor-pointer"
            >
              {formOpen ? (
                <>
                  <X className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'إغلاق النموذج' : 'Close Form'}</span>
                </>
              ) : (
                <>
                  <Plus className="w-4 h-4 shrink-0" />
                  <span>{lang === 'ar' ? 'أضف مشروع أسرتك' : 'Post Your Family Business'}</span>
                </>
              )}
            </button>
          </div>
        </div>
      </ScrollReveal>

      {sellerNotice && !activeSeller && (
        <div
          role="status"
          className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#9C6631]/40 px-4 py-3 text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] flex items-center justify-between gap-3"
        >
          <span className="flex items-center gap-2">
            <Check className="w-4 h-4 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
            <span>{sellerNotice}</span>
          </span>
          <button
            type="button"
            onClick={() => setSellerNotice(null)}
            aria-label={lang === 'ar' ? 'إغلاق الإشعار' : 'Dismiss notice'}
            className="p-1 text-[#57534E] hover:text-[#1C1917] dark:text-[#9BA8B5] dark:hover:text-white cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Active Seller Banner / Card OR Cross-Device Seller Sign-In Panel */}
      <div ref={sellerPanelRef} id="seller-sign-in-section" className="scroll-mt-24">
        {sessionRestoring ? (
          <div className="rounded-2xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 flex items-center justify-center gap-3 text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5]">
            <Loader2 className="w-4 h-4 animate-spin text-[#7A1C24] dark:text-[#E2858D]" />
            <span>
              {lang === 'ar'
                ? 'جارٍ استعادة جلسة صاحب المشروع...'
                : 'Restoring your Seller session...'}
            </span>
          </div>
        ) : activeSeller ? (
          (() => {
            const sRes = activeSeller.statusResult;
            const b = activeSeller.business;
            const bucket = normalizeCheckStatusBucket(sRes.verificationStatus, sRes.verified);
            const hasPendingEdit = Boolean(bucket === 'verified' && sRes.hasPendingUpdate);
            const displaySellerBizName =
              lang === 'ar'
                ? b.arabicName?.trim() ||
                  (hasArabicScript(b.businessName)
                    ? b.businessName
                    : translateOrTransliterateText(b.businessNameEn || b.businessName, 'ar'))
                : b.businessNameEn?.trim() ||
                  (!hasArabicScript(b.businessName)
                    ? b.businessName
                    : translateOrTransliterateText(b.businessName || b.arabicName || '', 'en'));

            const statusBadge =
              bucket === 'verified'
                ? hasPendingEdit
                  ? {
                      label:
                        lang === 'ar'
                          ? 'منشور · التعديل قيد المراجعة'
                          : 'Live · Update Under Review',
                      cls: 'bg-[#D97706]/14 dark:bg-[#F59E0B]/18 border-[#D97706]/40 dark:border-[#F59E0B]/45 text-[#B45309] dark:text-[#FBBF24]',
                      icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
                    }
                  : {
                      label: lang === 'ar' ? 'موثق ومنشور' : 'Verified & Live',
                      cls: 'bg-[#1E4632]/12 dark:bg-[#7CD4A6]/15 border-[#1E4632]/35 dark:border-[#7CD4A6]/40 text-[#1E4632] dark:text-[#7CD4A6]',
                      icon: <ShieldCheck className="w-3.5 h-3.5 shrink-0" />,
                    }
                : bucket === 'declined'
                  ? {
                      label: lang === 'ar' ? 'مرفوض' : 'Declined',
                      cls: 'bg-[#7A1C24]/10 dark:bg-[#E2858D]/15 border-[#7A1C24]/35 dark:border-[#E2858D]/40 text-[#7A1C24] dark:text-[#FCA5A5]',
                      icon: <XCircle className="w-3.5 h-3.5 shrink-0" />,
                    }
                  : sRes.hasPreviousApprovedData
                    ? {
                        label:
                          lang === 'ar'
                            ? 'تعديل قيد المراجعة · متوقف مؤقتًا'
                            : 'Edits Pending · Paused Until Approved',
                        cls: 'bg-[#D97706]/12 dark:bg-[#F59E0B]/15 border-[#D97706]/35 dark:border-[#F59E0B]/40 text-[#B45309] dark:text-[#FBBF24]',
                        icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
                      }
                    : {
                        label: lang === 'ar' ? 'قيد المراجعة والتحقق' : 'Pending Verification',
                        cls: 'bg-[#D97706]/12 dark:bg-[#F59E0B]/15 border-[#D97706]/35 dark:border-[#F59E0B]/40 text-[#B45309] dark:text-[#FBBF24]',
                        icon: <Clock className="w-3.5 h-3.5 shrink-0" />,
                      };

            return (
              <div className="rounded-2xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#9C6631]/45 dark:border-[#D4A36A]/45 shadow-sm overflow-hidden">
                <div className="p-5 sm:p-6 space-y-4">
                  <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
                    <div className="space-y-1.5 min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-bold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
                          <Store className="w-3.5 h-3.5 shrink-0" />
                          <span>
                            {lang === 'ar' ? 'حساب البائع النشط' : 'ACTIVE SELLER SESSION'}
                          </span>
                        </span>
                        <span
                          className={`inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border text-[11px] font-bold ${statusBadge.cls}`}
                        >
                          {statusBadge.icon}
                          <span>{statusBadge.label}</span>
                        </span>
                      </div>

                      <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] break-words">
                        {displaySellerBizName}
                      </h3>

                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#57534E] dark:text-[#9BA8B5]">
                        <span>
                          {lang === 'ar'
                            ? BUSINESS_CATEGORY_AR[b.category] || b.category
                            : b.category}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span className="inline-flex items-center gap-1">
                          <MapPin className="w-3 h-3 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                          <span>{lang === 'ar' ? AL_DHAFRA_TOWN_AR[b.town] || b.town : b.town}</span>
                        </span>
                        <span aria-hidden="true">·</span>
                        <button
                          type="button"
                          onClick={() => {
                            onPlayClick();
                            navigator.clipboard?.writeText(activeSeller.submissionId).catch(() => {});
                            setCopiedSellerId(true);
                            window.setTimeout(() => setCopiedSellerId(false), 2000);
                          }}
                          dir="ltr"
                          className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] hover:border-[#9C6631] font-mono text-xs font-bold text-[#7A1C24] dark:text-[#E2858D] transition-colors cursor-pointer"
                          title={
                            lang === 'ar'
                              ? 'انسخ رمز التقديم للدخول من جهاز آخر'
                              : 'Copy Submission ID'
                          }
                        >
                          <span>{activeSeller.submissionId}</span>
                          {copiedSellerId ? (
                            <Check className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6]" />
                          ) : (
                            <Copy className="w-3.5 h-3.5 opacity-75" />
                          )}
                        </button>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        disabled={refreshingSellerStatus}
                        onClick={() => void handleRefreshActiveSellerStatus()}
                        className="ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                      >
                        {refreshingSellerStatus ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <RefreshCw className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{lang === 'ar' ? 'تحديث وفحص الحالة' : 'Check Status'}</span>
                      </button>

                      <button
                        type="button"
                        disabled={loadingSellerEdit}
                        onClick={() => void handleEditFromActiveSeller()}
                        className="ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl border border-[#7A1C24]/45 dark:border-[#E2858D]/45 bg-[#FFFFFF] dark:bg-[#131B24] hover:bg-[#7A1C24]/6 dark:hover:bg-[#E2858D]/10 text-xs font-semibold text-[#7A1C24] dark:text-[#E2858D] inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                      >
                        {loadingSellerEdit ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <Pencil className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>
                          {lang === 'ar'
                            ? 'تعديل المشروع / إضافة منتجات'
                            : 'Edit Listing / Add Products'}
                        </span>
                      </button>

                      {onDeleteBusiness && (
                        <button
                          type="button"
                          onClick={() => {
                            onPlayClick();
                            setSellerDeleteError(null);
                            setSellerDeleteConfirmOpen(true);
                          }}
                          className="ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl border border-[#FECACA] dark:border-[#7F1D1D] bg-[#FEF2F2]/80 dark:bg-[#450A0A]/35 hover:bg-[#FEF2F2] dark:hover:bg-[#450A0A]/55 text-xs font-semibold text-[#B91C1C] dark:text-[#FCA5A5] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{lang === 'ar' ? 'حذف المشروع' : 'Delete Business'}</span>
                        </button>
                      )}

                      <button
                        type="button"
                        onClick={handleSellerSignOut}
                        className="ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#7A1C24]/45 text-xs font-semibold text-[#57534E] dark:text-[#CBD5E1] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        <LogOut className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'ar' ? 'تسجيل الخروج' : 'Sign Out'}</span>
                      </button>
                    </div>
                  </div>

                  {(bucket === 'declined' || (bucket === 'verified' && !hasPendingEdit)) &&
                    sRes.declineNote && (
                      <div className="rounded-xl bg-[#7A1C24]/6 dark:bg-[#450A0A]/35 border border-[#7A1C24]/25 dark:border-[#7F1D1D] px-3.5 py-2.5 text-xs text-[#1C1917] dark:text-[#EDEAE4] space-y-0.5">
                        <p className="font-bold uppercase tracking-wider text-[10px] text-[#7A1C24] dark:text-[#FCA5A5]">
                          {bucket === 'verified'
                            ? lang === 'ar'
                              ? 'ملاحظة على التعديل الأخير'
                              : 'LAST EDIT NOTE'
                            : lang === 'ar'
                              ? 'ملاحظة المراجع'
                              : 'MODERATOR NOTE'}
                        </p>
                        <p className="leading-relaxed">{sRes.declineNote}</p>
                      </div>
                    )}
                </div>
                <SaduTrimDivider compact animate={false} />
              </div>
            );
          })()
        ) : (
          <div className="rounded-2xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden">
            <div className="p-4 sm:p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-0.5 min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
                  <KeyRound className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'دخول أصحاب المشاريع من أي جهاز'
                      : 'CROSS-DEVICE SELLER ACCESS'}
                  </span>
                </p>
                <h3 className="font-editorial text-lg sm:text-xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
                  {lang === 'ar'
                    ? 'إدارة مشروعك برمز التقديم ورمز المرور'
                    : 'Seller Sign In / Manage Your Business'}
                </h3>
                <p className="text-xs text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar'
                    ? 'سجّل الدخول من أي هاتف أو جهاز لتعديل المنتجات أو متابعة حالة الطلب أو حذف مشروعك.'
                    : 'Sign in from any device with your Submission ID & Seller Passcode to check status, add products, edit, or delete your listing.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  setSellerAuthError(null);
                  setSellerPanelOpen((prev) => !prev);
                }}
                aria-expanded={sellerPanelOpen}
                className="ramsa-btn-tactile shrink-0 min-h-[40px] px-4 py-2 rounded-xl border border-[#7A1C24]/45 dark:border-[#E2858D]/45 bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#7A1C24] dark:text-[#E2858D] inline-flex items-center justify-center gap-1.5 hover:bg-[#7A1C24]/5 dark:hover:bg-[#E2858D]/10 cursor-pointer"
              >
                {sellerPanelOpen ? (
                  <>
                    <X className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'ar' ? 'إخفاء نموذج الدخول' : 'Hide Sign In'}</span>
                  </>
                ) : (
                  <>
                    <LogIn className="w-3.5 h-3.5 shrink-0" />
                    <span>{lang === 'ar' ? 'فتح دخول البائع' : 'Open Seller Sign In'}</span>
                  </>
                )}
              </button>
            </div>

            {sellerPanelOpen && (
              <div className="px-4 pb-5 sm:px-5 sm:pb-6 pt-1 border-t border-[#E6E2DC] dark:border-[#24313F]">
                {legacyClaimTarget ? (
                  <form onSubmit={handleSetLegacyPasscodeSubmit} className="pt-4 space-y-4">
                    <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#9C6631]/40 dark:border-[#D4A36A]/45 p-3.5 space-y-1">
                      <p className="text-[11px] font-bold uppercase tracking-wider text-[#9C6631] dark:text-[#D4A36A]">
                        {lang === 'ar'
                          ? 'تم العثور على مشروع سابق بدون رمز مرور'
                          : 'LEGACY LISTING FOUND · SET SELLER PASSCODE'}
                      </p>
                      <p className="text-sm font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                        {lang === 'ar'
                          ? legacyClaimTarget.business.arabicName ||
                            legacyClaimTarget.business.businessName
                          : legacyClaimTarget.business.businessName}{' '}
                        <span
                          dir="ltr"
                          className="font-mono text-xs text-[#7A1C24] dark:text-[#E2858D]"
                        >
                          ({legacyClaimTarget.submissionId})
                        </span>
                      </p>
                      <p className="text-xs text-[#57534E] dark:text-[#9BA8B5]">
                        {lang === 'ar'
                          ? 'تم إنشاء هذا المشروع قبل إضافة رموز المرور. يرجى تعيين رمز مرور من ٤ إلى ٦ أرقام أو أحرف لحمايته وإدارته من أي جهاز.'
                          : 'This listing was created before Seller Passcodes were added. Choose a 4–6 character passcode now to protect it and manage it from any device.'}
                      </p>
                    </div>

                    <div className="max-w-sm">
                      <label
                        htmlFor="seller-legacy-passcode"
                        className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                      >
                        {lang === 'ar'
                          ? 'رمز مرور البائع الجديد (٤–٦ أرقام أو أحرف) *'
                          : 'New Seller Passcode / PIN (4–6 digits or characters) *'}
                      </label>
                      <div className="relative">
                        <input
                          id="seller-legacy-passcode"
                          name="seller-legacy-pin"
                          type="text"
                          dir="ltr"
                          maxLength={6}
                          required
                          autoComplete="one-time-code"
                          data-lpignore="true"
                          data-1p-ignore="true"
                          style={{ WebkitTextSecurity: showLegacyNewPasscode ? 'none' : 'disc' } as React.CSSProperties}
                          value={legacyNewPasscode}
                          onChange={(e) =>
                            setLegacyNewPasscode(
                              e.target.value.replace(/\s+/g, '').slice(0, 6)
                            )
                          }
                          placeholder="••••"
                          className={`w-full min-h-[42px] ps-3.5 pe-10 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm font-mono text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#7CD4A6] ${
                            showLegacyNewPasscode ? '' : 'text-security-disc'
                          }`}
                        />
                        <button
                          type="button"
                          onClick={() => setShowLegacyNewPasscode((prev) => !prev)}
                          aria-label={
                            showLegacyNewPasscode
                              ? lang === 'ar'
                                ? 'إخفاء رمز المرور'
                                : 'Hide passcode'
                              : lang === 'ar'
                                ? 'إظهار رمز المرور'
                                : 'Show passcode'
                          }
                          className="absolute inset-y-0 end-2.5 flex items-center text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-white cursor-pointer"
                        >
                          {showLegacyNewPasscode ? (
                            <EyeOff className="w-4 h-4" />
                          ) : (
                            <Eye className="w-4 h-4" />
                          )}
                        </button>
                      </div>
                    </div>

                    {sellerAuthError && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-[#7A1C24] dark:text-[#FCA5A5] bg-[#7A1C24]/8 dark:bg-[#450A0A]/40 border border-[#7A1C24]/25 dark:border-[#7F1D1D] rounded-xl px-3.5 py-2.5"
                      >
                        {sellerAuthError}
                      </p>
                    )}

                    <div className="flex flex-wrap items-center gap-2.5">
                      <button
                        type="submit"
                        disabled={legacySavingPasscode}
                        className="ramsa-btn-tactile min-h-[42px] px-5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                      >
                        {legacySavingPasscode ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <KeyRound className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {legacySavingPasscode
                            ? lang === 'ar'
                              ? 'جارٍ الحفظ...'
                              : 'Saving Passcode...'
                            : lang === 'ar'
                              ? 'حفظ رمز المرور والدخول'
                              : 'Save Passcode & Sign In'}
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onPlayClick();
                          setLegacyClaimTarget(null);
                          setLegacyNewPasscode('');
                          setSellerAuthError(null);
                        }}
                        className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] cursor-pointer"
                      >
                        {lang === 'ar' ? 'رجوع' : 'Back'}
                      </button>
                    </div>
                  </form>
                ) : (
                  <form onSubmit={handleSellerLoginSubmit} className="pt-4 space-y-4">
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div className="min-w-0">
                        <label
                          htmlFor="seller-login-id"
                          className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                        >
                          {lang === 'ar'
                            ? 'رمز التقديم المرجعي (مثال: RAMSA-XXXX) *'
                            : 'Submission ID (e.g., RAMSA-XXXX) *'}
                        </label>
                        <input
                          id="seller-login-id"
                          type="text"
                          dir="ltr"
                          required
                          value={loginSubIdInput}
                          onChange={(e) => {
                            setLoginSubIdInput(e.target.value.toUpperCase());
                            if (sellerAuthError) setSellerAuthError(null);
                          }}
                          placeholder="RAMSA-XXXX"
                          className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm font-mono uppercase text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#E2858D]"
                        />
                      </div>

                      <div className="min-w-0">
                        <label
                          htmlFor="seller-login-passcode"
                          className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] mb-1.5"
                        >
                          {lang === 'ar'
                            ? 'رمز مرور البائع (٤–٦ أرقام أو أحرف)'
                            : 'Seller Passcode / PIN (4–6 digits or characters)'}
                        </label>
                        <div className="relative">
                          <input
                            id="seller-login-passcode"
                            name="seller-access-pin"
                            type="text"
                            dir="ltr"
                            maxLength={6}
                            autoComplete="one-time-code"
                            data-lpignore="true"
                            data-1p-ignore="true"
                            style={{ WebkitTextSecurity: showLoginPasscode ? 'none' : 'disc' } as React.CSSProperties}
                            value={loginPasscodeInput}
                            onChange={(e) => {
                              setLoginPasscodeInput(
                                e.target.value.replace(/\s+/g, '').slice(0, 6)
                              );
                              if (sellerAuthError) setSellerAuthError(null);
                            }}
                            placeholder="••••"
                            className={`w-full min-h-[42px] ps-3.5 pe-10 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm font-mono text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#E2858D] ${
                              showLoginPasscode ? '' : 'text-security-disc'
                            }`}
                          />
                          <button
                            type="button"
                            onClick={() => setShowLoginPasscode((prev) => !prev)}
                            aria-label={
                              showLoginPasscode
                                ? lang === 'ar'
                                  ? 'إخفاء رمز المرور'
                                  : 'Hide passcode'
                                : lang === 'ar'
                                  ? 'إظهار رمز المرور'
                                  : 'Show passcode'
                            }
                            className="absolute inset-y-0 end-2.5 flex items-center text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-white cursor-pointer"
                          >
                            {showLoginPasscode ? (
                              <EyeOff className="w-4 h-4" />
                            ) : (
                              <Eye className="w-4 h-4" />
                            )}
                          </button>
                        </div>
                      </div>
                    </div>

                    {sellerAuthError && (
                      <p
                        role="alert"
                        className="text-xs font-medium text-[#7A1C24] dark:text-[#FCA5A5] bg-[#7A1C24]/8 dark:bg-[#450A0A]/40 border border-[#7A1C24]/25 dark:border-[#7F1D1D] rounded-xl px-3.5 py-2.5"
                      >
                        {sellerAuthError}
                      </p>
                    )}

                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                      <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                        {lang === 'ar'
                          ? 'لمشروع مسجل قديمًا بدون رمز مرور: أدخل رمز التقديم فقط واترك رمز المرور فارغًا لتعيين رمز جديد.'
                          : 'Legacy listing created before passcodes? Enter your Submission ID and leave Passcode blank to set one.'}
                      </p>
                      <button
                        type="submit"
                        disabled={sellerAuthLoading}
                        className="ramsa-btn-tactile shrink-0 min-h-[42px] px-5 py-2 rounded-xl bg-[#7A1C24] dark:bg-[#9C323D] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                      >
                        {sellerAuthLoading ? (
                          <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                        ) : (
                          <LogIn className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {sellerAuthLoading
                            ? lang === 'ar'
                              ? 'جارٍ التحقق...'
                              : 'Signing In...'
                            : lang === 'ar'
                              ? 'تسجيل الدخول وإدارة المشروع'
                              : 'Sign In to Manage Business'}
                        </span>
                      </button>
                    </div>
                  </form>
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {successMsg && (
        <div
          role="status"
          className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#D97706]/40 dark:border-[#F59E0B]/45 px-4 py-4 text-sm text-[#1C1917] dark:text-[#EDEAE4] space-y-3"
        >
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="inline-flex items-center gap-1.5 rounded-full bg-[#D97706]/12 dark:bg-[#F59E0B]/18 border border-[#D97706]/35 dark:border-[#F59E0B]/40 px-2.5 py-0.5 text-xs font-bold text-[#B45309] dark:text-[#FBBF24]">
              <Clock className="w-3.5 h-3.5 shrink-0" />
              <span>
                {successIsLivePendingUpdate
                  ? lang === 'ar'
                    ? 'منشور · التعديل قيد المراجعة'
                    : 'Live · Update Under Review'
                  : lang === 'ar'
                    ? 'قيد المراجعة والتحقق'
                    : 'Pending Verification'}
              </span>
            </div>
          </div>

          <p className="font-medium leading-relaxed">{successMsg}</p>

          {submittedSubmissionId && (
            <div className="space-y-2.5">
              <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] px-3.5 py-2.5">
                <div className="flex flex-wrap items-center gap-2 text-xs">
                  <span className="font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5]">
                    {lang === 'ar' ? 'رمز التقديم المرجعي:' : 'Submission ID:'}
                  </span>
                  <code
                    dir="ltr"
                    className="font-mono text-sm font-bold text-[#7A1C24] dark:text-[#E2858D] tracking-wide"
                  >
                    {submittedSubmissionId}
                  </code>
                </div>

                <button
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    navigator.clipboard?.writeText(submittedSubmissionId).catch(() => {});
                    setCopiedSubmissionId(true);
                    window.setTimeout(() => setCopiedSubmissionId(false), 2200);
                  }}
                  className="ramsa-btn-tactile min-h-[36px] px-3 py-1 rounded-lg border border-[#1E4632]/35 dark:border-[#7CD4A6]/40 bg-[#1E4632]/8 dark:bg-[#7CD4A6]/12 text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] inline-flex items-center gap-1.5 cursor-pointer"
                >
                  {copiedSubmissionId ? (
                    <>
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>{lang === 'ar' ? 'تم النسخ!' : 'Copied!'}</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 shrink-0" />
                      <span>{lang === 'ar' ? 'نسخ الرمز' : 'Copy ID'}</span>
                    </>
                  )}
                </button>
              </div>

              {!successIsLivePendingUpdate && (
                <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#9C6631]/35 dark:border-[#D4A36A]/40 px-3.5 py-2.5 flex items-start gap-2.5 text-xs text-[#1C1917] dark:text-[#EDEAE4]">
                  <KeyRound className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0 mt-0.5" />
                  <p className="leading-relaxed">
                    {lang === 'ar'
                      ? `احفظ رمز التقديم (${submittedSubmissionId}) ورمز مرور البائع الذي أنشأته لتتمكن من تسجيل الدخول وتعديل مشروعك أو إضافة منتجات من أي جهاز.`
                      : `Reminder: Please save both your Submission ID (${submittedSubmissionId}) and your Seller Passcode to sign in, edit products, or manage your listing from any device.`}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {formOpen && (
        <form
          ref={formRef}
          onSubmit={handleSubmit}
          className="relative rounded-2xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 sm:p-6 space-y-4"
        >
          {editingSubmissionId && (
            <div className="rounded-xl border border-[#1E4632]/35 dark:border-[#7CD4A6]/40 bg-[#1E4632]/8 dark:bg-[#7CD4A6]/12 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
              <div className="space-y-0.5">
                <p className="text-xs font-bold uppercase tracking-wider text-[#1E4632] dark:text-[#7CD4A6]">
                  {lang === 'ar'
                    ? `وضع التعديل · ${editingSubmissionId}`
                    : `Editing Listing · ${editingSubmissionId}`}
                </p>
                <p className="text-xs text-[#1C1917] dark:text-[#EDEAE4]">
                  {editingIsApproved
                    ? lang === 'ar'
                      ? 'يبقى مشروعكم المعتمد منشوراً في سوق الظفرة أثناء مراجعة هذه التعديلات.'
                      : 'Your currently approved listing stays live in Al Dhafra Souq while these updates are reviewed.'
                    : lang === 'ar'
                      ? 'قم بتحديث بياناتك ومنتجاتك وأرسلها للمراجعة.'
                      : 'Update your details, products, or photos and submit for review.'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  resetFormFields();
                }}
                className="text-xs font-semibold text-[#7A1C24] dark:text-[#E2858D] hover:underline cursor-pointer"
              >
                {lang === 'ar' ? 'إلغاء التعديل وبدء طلب جديد' : 'Start Fresh New Listing'}
              </button>
            </div>
          )}

          <div className="space-y-1">
            <h3 className="font-editorial text-xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
              {editingSubmissionId
                ? lang === 'ar'
                  ? 'تحديث بيانات مشروع أسرتك ومنتجاتك'
                  : 'Update Your Family Craft or Farm Listing'
                : lang === 'ar'
                  ? 'أدرج مشروع أسرتك أو مزرعتك'
                  : 'List Your Family Craft or Farm Business'}
            </h3>
            <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
              {lang === 'ar'
                ? 'مفتوح لجميع الأسر المنتجة في ليوا، مزيرعة، مدينة زايد، المرفأ، السلع، غياثي، وجزيرة دلما. الحقول المميزة بـ * مطلوبة.'
                : 'Open to all Emirati families and traditional producers in Liwa, Mezaira’a, Madinat Zayed, Al Mirfa, Al Sila, Ghayathi, and Delma Island. Fields marked with * are required.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="biz-name"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
              >
                {lang === 'ar' ? 'اسم المشروع / الورشة *' : 'Business / Workshop Name *'}
              </label>
              <input
                id="biz-name"
                type="text"
                required
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: بيت تمور الظفرة والدبس' : 'e.g. Al Dhafra Palm & Dibs House'}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
              />
            </div>

            <div>
              <label
                htmlFor="biz-arabic"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
              >
                {lang === 'ar' ? 'الاسم العربي (اختياري)' : 'Arabic Name (Optional)'}
              </label>
              <input
                id="biz-arabic"
                type="text"
                value={arabicName}
                onChange={(e) => setArabicName(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: منسج ليوا التراثي' : 'مثال: بيت تمور الظفرة'}
                dir="rtl"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm font-arabic leading-relaxed text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
              />
            </div>

            <div>
              <label
                htmlFor="biz-owner"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
              >
                {lang === 'ar' ? 'اسم الأسرة / الحرفي (اختياري)' : 'Family / Maker Name (Optional)'}
              </label>
              <input
                id="biz-owner"
                type="text"
                value={familyOwner}
                onChange={(e) => setFamilyOwner(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: عائلة المنصوري' : 'e.g. Al Mansoori Family'}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
              />
            </div>

            <div>
              <label
                htmlFor="biz-town"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
              >
                {lang === 'ar' ? 'المدينة / الواحة *' : 'Al Dhafra Town / Oasis *'}
              </label>
              <select
                id="biz-town"
                required
                value={town}
                onChange={(e) => setTown(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
              >
                {AL_DHAFRA_TOWNS.map((t) => (
                  <option key={t} value={t}>
                    {lang === 'ar' ? AL_DHAFRA_TOWN_AR[t] || t : t}
                  </option>
                ))}
              </select>
            </div>

            <div className="sm:col-span-2">
              <label
                htmlFor="biz-category"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
              >
                {lang === 'ar' ? 'التخصص الحرفي أو الزراعي *' : 'Craft or Harvest Specialty *'}
              </label>
              <select
                id="biz-category"
                required
                value={category}
                onChange={(e) => setCategory(e.target.value as BusinessCategory)}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
              >
                {BUSINESS_CATEGORIES.map((cat) => (
                  <option key={cat} value={cat}>
                    {lang === 'ar' ? BUSINESS_CATEGORY_AR[cat] : cat}
                  </option>
                ))}
              </select>
            </div>

            {/* Selectable Contact Channels: Phone, WhatsApp, Website */}
            <div className="sm:col-span-2 space-y-3 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4">
              <div className="space-y-0.5">
                <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar'
                    ? 'قنوات التواصل المتاحة للزوار *'
                    : 'Contact Channels *'}
                </p>
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                  {lang === 'ar'
                    ? 'اختر وسيلة تواصل واحدة على الأقل (يمكن اختيار أكثر من وسيلة). ستظهر في بطاقة مشروعك أزرار القنوات المحددة فقط.'
                    : 'Select at least one contact channel (multiple allowed). Only the channels you choose will appear on your business card.'}
                </p>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <label
                  className={`ramsa-btn-tactile min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors select-none ${
                    selectedChannels.phone
                      ? 'bg-[#1E4632]/12 dark:bg-[#7CD4A6]/15 border-[#1E4632] dark:border-[#7CD4A6] text-[#1E4632] dark:text-[#7CD4A6]'
                      : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5] hover:border-[#9C6631]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedChannels.phone}
                    onChange={() => handleToggleChannel('phone')}
                    className="w-4 h-4 accent-[#1E4632] rounded cursor-pointer"
                  />
                  <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'ar' ? 'الهاتف' : 'Phone'}</span>
                </label>

                <label
                  className={`ramsa-btn-tactile min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors select-none ${
                    selectedChannels.whatsapp
                      ? 'bg-[#1E4632]/12 dark:bg-[#7CD4A6]/15 border-[#1E4632] dark:border-[#7CD4A6] text-[#1E4632] dark:text-[#7CD4A6]'
                      : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5] hover:border-[#9C6631]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedChannels.whatsapp}
                    onChange={() => handleToggleChannel('whatsapp')}
                    className="w-4 h-4 accent-[#1E4632] rounded cursor-pointer"
                  />
                  <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
                </label>

                <label
                  className={`ramsa-btn-tactile min-h-[42px] px-3.5 py-2 rounded-xl border text-xs font-semibold inline-flex items-center gap-2 cursor-pointer transition-colors select-none ${
                    selectedChannels.website
                      ? 'bg-[#7A1C24]/10 dark:bg-[#E2858D]/15 border-[#7A1C24] dark:border-[#E2858D] text-[#7A1C24] dark:text-[#E2858D]'
                      : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5] hover:border-[#9C6631]'
                  }`}
                >
                  <input
                    type="checkbox"
                    checked={selectedChannels.website}
                    onChange={() => handleToggleChannel('website')}
                    className="w-4 h-4 accent-[#7A1C24] rounded cursor-pointer"
                  />
                  <Globe className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'ar' ? 'الموقع الإلكتروني' : 'Website'}</span>
                </label>
              </div>

              {(selectedChannels.phone || selectedChannels.whatsapp || selectedChannels.website) && (
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
                  {selectedChannels.phone && (
                    <div>
                      <label
                        htmlFor="biz-channel-phone"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1"
                      >
                        {lang === 'ar' ? 'رقم الهاتف *' : 'Phone Number *'}
                      </label>
                      <input
                        id="biz-channel-phone"
                        type="tel"
                        required
                        dir="ltr"
                        value={phoneInput}
                        onChange={(e) => setPhoneInput(e.target.value)}
                        placeholder="+971 50 555 0192"
                        className={`w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#7CD4A6] ${
                          lang === 'ar' ? 'text-right' : ''
                        }`}
                      />
                    </div>
                  )}

                  {selectedChannels.whatsapp && (
                    <div>
                      <label
                        htmlFor="biz-channel-whatsapp"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1"
                      >
                        {lang === 'ar' ? 'رقم الواتساب *' : 'WhatsApp Number *'}
                      </label>
                      <input
                        id="biz-channel-whatsapp"
                        type="tel"
                        required
                        dir="ltr"
                        value={whatsappInput}
                        onChange={(e) => setWhatsappInput(e.target.value)}
                        placeholder="+971 50 555 0192"
                        className={`w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#7CD4A6] ${
                          lang === 'ar' ? 'text-right' : ''
                        }`}
                      />
                    </div>
                  )}

                  {selectedChannels.website && (
                    <div>
                      <label
                        htmlFor="biz-channel-website"
                        className="block text-[11px] font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1"
                      >
                        {lang === 'ar' ? 'رابط الموقع الإلكتروني *' : 'Website URL *'}
                      </label>
                      <input
                        id="biz-channel-website"
                        type="text"
                        required
                        dir="ltr"
                        value={websiteInput}
                        onChange={(e) => setWebsiteInput(e.target.value)}
                        placeholder="https://liwadates.com"
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#E2858D]"
                      />
                    </div>
                  )}
                </div>
              )}
            </div>
          </div>

          {/* Interactive Unlimited Products & Prices List Builder with Per-Product Photo */}
          <div className="space-y-2.5 pt-1">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'المنتجات والأسعار (بالدرهم) *' : 'Products & Prices (AED) *'}
                </p>
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                  {lang === 'ar'
                    ? 'أضف منتجاً واحداً على الأقل مع الاسم والسعر بالدرهم، مع إمكانية إرفاق صورة لكل منتج مباشرة.'
                    : 'Add at least one product with both Name and Price in AED, plus an optional photo for each item.'}
                </p>
                <p className="text-[11px] font-medium text-[#1E4632] dark:text-[#7CD4A6] flex items-center gap-1.5 mt-0.5 select-none">
                  <span className="w-1.5 h-1.5 rounded-full bg-[#1E4632] dark:bg-[#7CD4A6] shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'أرقام فقط — تُضاف عملة درهم تلقائياً'
                      : 'Numbers only — AED / درهم is added automatically'}
                  </span>
                </p>
              </div>
              <button
                type="button"
                onClick={handleAddProductRow}
                className="ramsa-btn-tactile min-h-[38px] px-3 py-1.5 rounded-xl border border-[#1E4632] dark:border-[#7CD4A6] bg-[#1E4632]/8 dark:bg-[#7CD4A6]/12 text-[#1E4632] dark:text-[#7CD4A6] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#1E4632]/14 cursor-pointer"
              >
                <Plus className="w-3.5 h-3.5 shrink-0" />
                <span>{lang === 'ar' ? '+ أضف منتجاً وسعراً' : '+ Add Product & Price'}</span>
              </button>
            </div>

            <div className="space-y-2.5">
              {productRows.map((row, idx) => {
                const rowPhotoSrc = row.pendingPhoto?.dataUrl || row.image;
                const isCompressingThis = compressingRowIdx === idx;
                const fileInputId = `biz-product-photo-${idx}`;
                const rowRequired =
                  idx === 0 ||
                  row.name.trim().length > 0 ||
                  row.price.trim().length > 0 ||
                  Boolean(rowPhotoSrc);

                return (
                  <div
                    key={`product-row-${idx}`}
                    className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_165px_auto_auto] gap-2 items-start"
                  >
                    <input
                      type="text"
                      required={rowRequired}
                      value={row.name}
                      onChange={(e) => handleUpdateProductRow(idx, 'name', e.target.value)}
                      aria-label={
                        lang === 'ar' ? `اسم المنتج ${idx + 1}` : `Product Name ${idx + 1}`
                      }
                      placeholder={
                        lang === 'ar'
                          ? 'مثال: تمر خلاص ليوا (1 كجم) *'
                          : 'e.g. Liwa Khalas Dates (1kg) *'
                      }
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
                    />

                    <div className="flex flex-col gap-1 w-full">
                      <div className="relative w-full">
                        <input
                          type="text"
                          inputMode="decimal"
                          required={rowRequired}
                          value={row.price}
                          onChange={(e) => handleUpdateProductRow(idx, 'price', e.target.value)}
                          onPaste={(e) => {
                            e.preventDefault();
                            const pasteData = e.clipboardData.getData('text');
                            const sanitized = cleanNumericPriceInput(pasteData);
                            const input = e.currentTarget;
                            const start = input.selectionStart ?? 0;
                            const end = input.selectionEnd ?? 0;
                            const current = row.price;
                            const combined =
                              current.slice(0, start) + sanitized + current.slice(end);
                            handleUpdateProductRow(idx, 'price', cleanNumericPriceInput(combined));
                          }}
                          aria-label={
                            lang === 'ar' ? `السعر بالدرهم ${idx + 1}` : `Price in AED ${idx + 1}`
                          }
                          placeholder="45"
                          className="w-full min-h-[42px] ps-3.5 pe-14 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm tabular-nums text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
                        />
                        <span
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-y-1.5 end-1.5 px-2.5 flex items-center justify-center rounded-lg bg-[#F5F2EB] dark:bg-[#1C2632] text-xs font-bold text-[#1E4632] dark:text-[#7CD4A6] border border-[#E6E2DC] dark:border-[#2B3A4A] select-none"
                        >
                          {lang === 'ar' ? 'درهم' : 'AED'}
                        </span>
                      </div>
                      <p className="text-[10px] text-[#57534E] dark:text-[#9BA8B5] leading-tight select-none">
                        {lang === 'ar'
                          ? 'أرقام فقط — تُضاف عملة درهم تلقائياً'
                          : 'Numbers only — AED / درهم is added automatically'}
                      </p>
                    </div>

                    <div className="flex items-center gap-1.5 min-h-[42px]">
                      <input
                        id={fileInputId}
                        type="file"
                        accept="image/*"
                        onChange={(e) => void handleProductPhotoSelected(idx, e)}
                        className="sr-only"
                      />
                      {rowPhotoSrc ? (
                        <div className="flex items-center gap-1.5">
                          <label
                            htmlFor={fileInputId}
                            title={lang === 'ar' ? 'تغيير الصورة' : 'Change photo'}
                            className="relative w-[42px] h-[42px] rounded-xl overflow-hidden border border-[#9C6631] dark:border-[#D4A36A] bg-[#FFFFFF] dark:bg-[#131B24] shrink-0 cursor-pointer"
                          >
                            <img
                              src={rowPhotoSrc}
                              alt={row.name || `Product ${idx + 1}`}
                              referrerPolicy="no-referrer"
                              className="w-full h-full object-cover"
                            />
                          </label>
                          <button
                            type="button"
                            onClick={() => handleRemoveProductPhoto(idx)}
                            aria-label={
                              lang === 'ar'
                                ? `إزالة صورة المنتج ${idx + 1}`
                                : `Remove photo for product ${idx + 1}`
                            }
                            className="min-h-[38px] min-w-[34px] px-2 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-[#57534E] dark:text-[#9BA8B5] hover:text-[#7A1C24] dark:hover:text-[#E2858D] inline-flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      ) : (
                        <label
                          htmlFor={fileInputId}
                          className="ramsa-btn-tactile min-h-[42px] px-3 py-2 rounded-xl border border-[#9C6631]/65 dark:border-[#D4A36A]/65 bg-[#FFFFFF] dark:bg-[#131B24] text-[#9C6631] dark:text-[#D4A36A] text-xs font-semibold inline-flex items-center justify-center gap-1.5 hover:bg-[#9C6631]/8 whitespace-nowrap cursor-pointer"
                        >
                          {isCompressingThis ? (
                            <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                          ) : (
                            <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                          )}
                          <span>
                            {isCompressingThis
                              ? lang === 'ar'
                                ? 'جارٍ الضغط...'
                                : 'Compressing...'
                              : lang === 'ar'
                                ? '+ صورة'
                                : '+ Photo'}
                          </span>
                        </label>
                      )}
                    </div>

                    <button
                      type="button"
                      onClick={() => handleRemoveProductRow(idx)}
                      aria-label={
                        lang === 'ar' ? `إزالة المنتج ${idx + 1}` : `Remove product ${idx + 1}`
                      }
                      className="min-h-[42px] min-w-[42px] px-2.5 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-[#57534E] dark:text-[#9BA8B5] hover:text-[#7A1C24] dark:hover:text-[#E2858D] hover:border-[#7A1C24]/40 inline-flex items-center justify-center gap-1 text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-4 h-4 shrink-0" />
                      <span className="sm:sr-only">{lang === 'ar' ? 'إزالة' : 'Remove'}</span>
                    </button>
                  </div>
                );
              })}
            </div>
          </div>

          <div>
            <label
              htmlFor="biz-offerings"
              className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
            >
              {lang === 'ar' ? 'نبذة عن المشروع وما يقدمه *' : 'What Your Business Offers *'}
            </label>
            <textarea
              id="biz-offerings"
              required
              rows={2}
              value={offerings}
              onChange={(e) => setOfferings(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'صف منتجاتكم من تمور ليوا، جرار الخرس، نسيج السدو، سلال الخوص، التلي أو البخور...'
                  : 'Describe your Liwa dates, clay Kharas pots, Al-Sadu weaving, Khoos baskets, Tallie, or bukhoor...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
            />
          </div>

          {!editingSubmissionId && (
            <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-2">
              <label
                htmlFor="biz-seller-passcode"
                className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5]"
              >
                <KeyRound className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                <span>
                  {lang === 'ar'
                    ? 'رمز مرور البائع (٤–٦ أرقام أو أحرف) *'
                    : 'Seller Passcode / PIN (4–6 digits or characters) *'}
                </span>
              </label>
              <div className="relative max-w-sm">
                <input
                  id="biz-seller-passcode"
                  name="biz-seller-pin"
                  type="text"
                  required
                  dir="ltr"
                  maxLength={6}
                  autoComplete="one-time-code"
                  data-lpignore="true"
                  data-1p-ignore="true"
                  style={{ WebkitTextSecurity: showCreatePasscode ? 'none' : 'disc' } as React.CSSProperties}
                  value={sellerPasscode}
                  onChange={(e) =>
                    setSellerPasscode(e.target.value.replace(/\s+/g, '').slice(0, 6))
                  }
                  placeholder={lang === 'ar' ? 'مثال: 4829 أو LIWA24' : 'e.g. 4829 or LIWA24'}
                  className={`w-full min-h-[42px] ps-3.5 pe-10 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-sm font-mono text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#7CD4A6] ${
                    showCreatePasscode ? '' : 'text-security-disc'
                  }`}
                />
                <button
                  type="button"
                  onClick={() => setShowCreatePasscode((prev) => !prev)}
                  aria-label={
                    showCreatePasscode
                      ? lang === 'ar'
                        ? 'إخفاء رمز المرور'
                        : 'Hide passcode'
                      : lang === 'ar'
                        ? 'إظهار رمز المرور'
                        : 'Show passcode'
                  }
                  className="absolute inset-y-0 end-2.5 flex items-center text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-white cursor-pointer"
                >
                  {showCreatePasscode ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
              <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                {lang === 'ar'
                  ? 'ستستخدم رمز المرور هذا مع رمز التقديم لتسجيل الدخول وتعديل منتجاتك أو إدارة مشروعك من أي جهاز.'
                  : 'Use this key with your Submission ID to sign in, edit products, or manage your listing from any device.'}
              </p>
            </div>
          )}

          <PrivacyConsentCheckbox
            id="post-business-privacy-consent"
            lang={lang}
            checked={privacyAgreed}
            onChange={(checked) => {
              onPlayClick();
              setPrivacyAgreed(checked);
              if (checked) setErrorMsg(null);
            }}
            onOpenPolicy={() => {
              onPlayClick();
              setPrivacyModalOpen(true);
            }}
          />

          {errorMsg && (
            <p role="alert" className="text-sm font-medium leading-relaxed text-[#7A1C24] dark:text-[#E2858D]">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting || compressingRowIdx !== null || !privacyAgreed}
              className="ramsa-btn-tactile min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Store className="w-4 h-4 shrink-0" />
              <span>
                {submitting
                  ? lang === 'ar'
                    ? 'جارٍ الرفع والإرسال...'
                    : 'Uploading & Submitting...'
                  : editingSubmissionId
                    ? lang === 'ar'
                      ? 'إرسال التعديلات للمراجعة'
                      : 'Submit Updates for Review'
                    : lang === 'ar'
                      ? 'نشر بصمة الأسرة'
                      : 'Publish Family Footprint'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                resetFormFields();
                setFormOpen(false);
              }}
              className="ramsa-btn-tactile min-h-[46px] px-4 py-2.5 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] text-sm font-semibold text-[#57534E] dark:text-[#9BA8B5]"
            >
              {lang === 'ar' ? 'إلغاء' : 'Cancel'}
            </button>
          </div>
        </form>
      )}

      <PrivacyPolicyModal
        isOpen={privacyModalOpen}
        lang={lang}
        onClose={() => setPrivacyModalOpen(false)}
        onPlayClick={onPlayClick}
      />

      <CheckBusinessStatusCard
        lang={lang}
        businesses={businesses}
        cachedSubmissions={cachedSubmissions}
        onRemoveCachedSubmission={onRemoveCachedSubmission}
        onEditSubmission={handleStartEditSubmission}
        onDeleteBusiness={handleDeleteBusinessFromCard}
        activeSellerSubmissionId={activeSeller?.submissionId ?? null}
        onRequestSellerSignIn={handleRequestSellerSignIn}
        prefillQuery={submittedSubmissionId ?? lastSubmittedBusinessId ?? undefined}
        onPlayClick={onPlayClick}
      />

      {sellerDeleteConfirmOpen &&
        activeSeller &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            dir={lang === 'ar' ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
            aria-labelledby="seller-delete-own-business-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#1C1917]/65 backdrop-blur-xs"
            onClick={() => {
              if (!deletingSellerBusiness) {
                setSellerDeleteConfirmOpen(false);
                setSellerDeleteError(null);
              }
            }}
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-md rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#7A1C24]/35 dark:border-[#E2858D]/40 shadow-2xl overflow-hidden"
            >
              <div className="p-5 sm:p-6 space-y-4">
                <div className="flex items-start gap-3">
                  <div className="w-10 h-10 rounded-xl bg-[#7A1C24]/10 dark:bg-[#E2858D]/15 border border-[#7A1C24]/25 dark:border-[#E2858D]/30 flex items-center justify-center shrink-0 text-[#7A1C24] dark:text-[#E2858D]">
                    <AlertTriangle className="w-5 h-5" />
                  </div>
                  <div className="space-y-1 min-w-0">
                    <h4
                      id="seller-delete-own-business-title"
                      className="font-editorial text-lg font-bold text-[#7A1C24] dark:text-[#E2858D]"
                    >
                      {lang === 'ar'
                        ? 'تأكيد حذف المشروع نهائيًا'
                        : 'Delete Business Permanently'}
                    </h4>
                    <p className="text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                      {lang === 'ar'
                        ? activeSeller.business.arabicName ||
                          activeSeller.business.businessName
                        : activeSeller.business.businessName}{' '}
                      ·{' '}
                      <span dir="ltr" className="font-mono text-[#9C6631] dark:text-[#D4A36A]">
                        {activeSeller.submissionId}
                      </span>
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[#1C1917] dark:text-[#EDEAE4] leading-relaxed">
                  {lang === 'ar'
                    ? 'هل أنت متأكد أنك تريد حذف مشروعك؟ سيؤدي هذا إلى إزالة جميع السجلات المرتبطة به.'
                    : 'Are you sure you want to delete your business? This will remove all records of it.'}
                </p>

                {sellerDeleteError && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-[#7A1C24] dark:text-[#FCA5A5] bg-[#7A1C24]/8 dark:bg-[#450A0A]/40 border border-[#7A1C24]/25 dark:border-[#7F1D1D] rounded-xl px-3 py-2"
                  >
                    {sellerDeleteError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={deletingSellerBusiness}
                    onClick={() => {
                      onPlayClick();
                      setSellerDeleteConfirmOpen(false);
                      setSellerDeleteError(null);
                    }}
                    className="ramsa-btn-tactile min-h-[40px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4] disabled:opacity-50 cursor-pointer"
                  >
                    {lang === 'ar' ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={deletingSellerBusiness}
                    onClick={() => void handleConfirmDeleteActiveSeller()}
                    className="ramsa-btn-tactile min-h-[40px] px-4 py-2 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                  >
                    {deletingSellerBusiness ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {deletingSellerBusiness
                        ? lang === 'ar'
                          ? 'جارٍ الحذف...'
                          : 'Deleting...'
                        : lang === 'ar'
                          ? 'نعم، احذف المشروع'
                          : 'Delete Business'}
                    </span>
                  </button>
                </div>
              </div>
              <SaduTrimDivider compact animate={false} />
            </div>
          </div>,
          document.body
        )}

      {!hideDirectory && (
        <>
          <div className="flex flex-wrap items-center gap-2">
        {(['All', ...BUSINESS_CATEGORIES] as const).map((cat) => {
          const active = selectedCategory === cat;
          const catLabel =
            cat === 'All'
              ? lang === 'ar'
                ? 'الكل'
                : 'All'
              : lang === 'ar'
                ? BUSINESS_CATEGORY_AR[cat]
                : cat;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => {
                onPlayClick();
                setSelectedCategory(cat);
              }}
              className={`ramsa-btn-tactile min-h-[40px] px-3.5 py-2 rounded-xl text-xs font-semibold transition-colors ${
                active
                  ? 'bg-[#7A1C24] dark:bg-[#A33640] text-white'
                  : 'bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4]'
              }`}
            >
              {catLabel}
            </button>
          );
        })}
      </div>

      {filteredBusinesses.length === 0 ? (
        <div className="rounded-2xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-6 sm:p-8 text-center space-y-2.5">
          <Store className="w-7 h-7 mx-auto text-[#9C6631] dark:text-[#D4A36A]" />
          <p className="text-sm sm:text-base font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
            {verifiedBusinesses.length === 0
              ? lang === 'ar'
                ? 'لا توجد مشاريع أسرية معتمدة منشورة حتى الآن.'
                : 'No verified Al Dhafra family businesses listed yet.'
              : lang === 'ar'
                ? 'لا توجد مشاريع معتمدة ضمن هذا التخصص حاليًا.'
                : 'No verified makers match this craft category yet.'}
          </p>
          <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] max-w-lg mx-auto">
            {verifiedBusinesses.length === 0
              ? lang === 'ar'
                ? 'ستظهر هنا المشاريع الحرفية والمزارع العائلية فور اعتمادها في الدليل أو عبر سجل المجتمع، ويمكنك إرسال طلب أسرتك أعلاه.'
                : 'Approved makers from our Al Dhafra directory and live Google Sheet will appear here once verified. Local families can apply above.'
              : lang === 'ar'
                ? 'جرّب اختيار «الكل» لاستعراض بقية الأسر المنتجة المعتمدة.'
                : 'Select “All” above to view all approved Al Dhafra family makers.'}
          </p>
          {verifiedBusinesses.length > 0 && selectedCategory !== 'All' && (
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setSelectedCategory('All');
              }}
              className="mt-1 min-h-[38px] px-4 py-1.5 rounded-xl border border-[#9C6631] dark:border-[#D4A36A] text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:bg-[#9C6631]/8 transition-colors"
            >
              {lang === 'ar' ? 'عرض جميع التخصصات' : 'Show All Categories'}
            </button>
          )}
        </div>
      ) : (
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredBusinesses.map((biz, idx) => {
          const dyn = dynamicTranslations[buildMakerCacheKey(biz, lang)];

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

          const isNameAr = ARABIC_SCRIPT_RE.test(displayName);
          const isOwnerAr = ARABIC_SCRIPT_RE.test(displayOwner);
          const isOfferingsAr = ARABIC_SCRIPT_RE.test(displayOfferings);
          const textAlignClass = lang === 'ar' ? 'text-right' : 'text-left';
          const statKey = normalizeMakerStatKey(biz.businessName);
          const stats = makerStats?.[statKey];
          const isCardFocused = activeBizId === biz.id;

          const explicitChannels =
            biz.contactChannels && Object.keys(biz.contactChannels).length > 0
              ? biz.contactChannels
              : null;
          const phoneValue = explicitChannels ? explicitChannels.phone : biz.contact;
          const whatsappDigits = explicitChannels
            ? explicitChannels.whatsapp
              ? extractWhatsappDigits(explicitChannels.whatsapp)
              : ''
            : extractWhatsappDigits(biz.contact);
          const websiteUrl = explicitChannels
            ? explicitChannels.website
              ? normalizeWebsiteUrl(explicitChannels.website)
              : null
            : null;

          return (
            <ScrollReveal key={biz.id} delayMs={(idx % 4) * 65} className="h-full">
              <article
                dir={lang === 'ar' ? 'rtl' : 'ltr'}
                onClick={() => {
                  onPlayClick();
                  setActiveBizId(biz.id);
                  onMakerProfileView?.(biz);
                }}
                className={`ramsa-card-tactile h-full rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border p-5 flex flex-col justify-between gap-3 cursor-pointer transition-colors ${
                  isCardFocused
                    ? 'border-[#9C6631] dark:border-[#D4A36A]'
                    : 'border-[#E6E2DC] dark:border-[#24313F]'
                }`}
              >
              <div className="space-y-2.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs font-medium text-[#57534E] dark:text-[#9BA8B5]">
                    <span className="font-semibold text-[#9C6631] dark:text-[#D4A36A] leading-relaxed">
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

                  {showStats && (
                    <div className="inline-flex items-center gap-2.5 text-[11px] font-semibold tabular-nums text-[#57534E] dark:text-[#9BA8B5]">
                      <span className="inline-flex items-center gap-1">
                        <Eye className="w-3 h-3 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                        <span>
                          {lang === 'ar' ? 'المشاهدات:' : 'Views:'} {stats?.profileViews ?? 0}
                        </span>
                      </span>
                    </div>
                  )}
                </div>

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

                <p
                  dir={isOfferingsAr ? 'rtl' : 'ltr'}
                  className={`text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]/90 ${textAlignClass}`}
                >
                  {displayOfferings}
                </p>

                {Array.isArray(biz.products) &&
                  biz.products.some((p) => p && p.name.trim().length > 0) && (
                  <div className="rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] divide-y divide-[#E6E2DC]/70 dark:divide-[#24313F]/70 max-h-48 overflow-y-auto">
                    {biz.products
                      .filter((p) => p && p.name.trim().length > 0)
                      .map((prod, pIdx) => {
                      const rawProdName =
                        lang === 'ar'
                          ? prod.nameAr ||
                            (hasArabicScript(prod.name)
                              ? prod.name
                              : dyn?.products?.[pIdx] ||
                                translateOrTransliterateText(prod.name, 'ar'))
                          : prod.nameEn ||
                            (!hasArabicScript(prod.name)
                              ? prod.name
                              : dyn?.products?.[pIdx] ||
                                translateOrTransliterateText(prod.name, 'en'));
                      const displayProdName = normalizeProductUnitTranslation(
                        rawProdName,
                        lang === 'ar' ? 'ar' : 'en'
                      );

                      return (
                        <div
                          key={`${biz.id}-prod-${pIdx}`}
                          className="flex items-center justify-between gap-2.5 px-3 py-2 text-xs"
                        >
                          <div className="flex items-center gap-2 min-w-0 flex-1">
                            {prod.image && (
                              <img
                                src={prod.image}
                                alt={displayProdName}
                                referrerPolicy="no-referrer"
                                className="w-9 h-9 rounded-md object-cover border border-[#E6E2DC] dark:border-[#24313F] shrink-0"
                              />
                            )}
                            <span
                              dir="auto"
                              className="font-medium leading-relaxed text-[#1C1917] dark:text-[#EDEAE4] break-words"
                            >
                              {displayProdName}
                            </span>
                          </div>
                          <span className="shrink-0 font-semibold tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
                            {formatBilingualAedPrice(prod.price, lang === 'ar')}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>

              <div className="pt-2.5 border-t border-[#E6E2DC] dark:border-[#24313F] flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                <div className="flex flex-wrap items-center gap-2">
                  {phoneValue && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayClick();
                        setCopiedBizId(biz.id);
                        navigator.clipboard?.writeText(phoneValue).catch(() => {});
                      }}
                      className="text-start inline-flex flex-wrap items-center gap-1.5 hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E4632] rounded"
                    >
                      <span>{lang === 'ar' ? 'للتواصل المباشر:' : 'Direct Contact:'}</span>
                      <span className="text-[#1C1917] dark:text-[#EDEAE4] font-medium">
                        {renderTextWithLtrPhones(phoneValue)}
                      </span>
                      {copiedBizId === biz.id && (
                        <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                          <Check className="w-3 h-3 shrink-0" />
                          {lang === 'ar' ? 'تم النسخ' : 'Copied'}
                        </span>
                      )}
                    </button>
                  )}

                  {whatsappDigits && explicitChannels && (
                    <a
                      href={`https://wa.me/${whatsappDigits}`}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayClick();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-[#1E4632] dark:bg-[#266346] text-white text-[11px] font-semibold"
                    >
                      <MessageCircle className="w-3 h-3 shrink-0" />
                      <span>{lang === 'ar' ? 'واتساب' : 'WhatsApp'}</span>
                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                    </a>
                  )}

                  {websiteUrl && explicitChannels && (
                    <a
                      href={websiteUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={(e) => {
                        e.stopPropagation();
                        onPlayClick();
                      }}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[#7A1C24] dark:border-[#E2858D] text-[#7A1C24] dark:text-[#E2858D] text-[11px] font-semibold"
                    >
                      <Globe className="w-3 h-3 shrink-0" />
                      <span>{lang === 'ar' ? 'الموقع الإلكتروني' : 'Website'}</span>
                      <ExternalLink className="w-2.5 h-2.5 shrink-0" />
                    </a>
                  )}
                </div>

                <span className="inline-flex items-center gap-1 text-[11px] text-[#1E4632] dark:text-[#7CD4A6]">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? 'منتج معتمد من تجمع الظفرة التراثي'
                      : 'Verified Al Dhafra Collective Producer'}
                  </span>
                </span>
              </div>
              </article>
            </ScrollReveal>
          );
        })}
      </div>
      )}
        </>
      )}
    </section>
  );
};
