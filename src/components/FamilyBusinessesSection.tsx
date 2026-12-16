import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  ExternalLink,
  Eye,
  Globe,
  ImagePlus,
  Loader2,
  MapPin,
  MessageCircle,
  PhoneCall,
  Plus,
  ShieldCheck,
  Store,
  Trash2,
  X,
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
  type FamilyBusiness,
  type MakerInteractionStats,
  type PrivacyConsentMetadata,
} from '../types';
import {
  buildCombinedContactString,
  extractWhatsappDigits,
  hasArabicScript,
  normalizeWebsiteUrl,
  parseContactChannelsFromLegacyContact,
  sanitizeContactChannels,
  translateOrTransliterateText,
} from '../utils/bilingualText';
import {
  compressImageForSouq,
  formatAedPriceDisplay,
  sanitizeBusinessProducts,
  type ProductRowDraft,
} from '../utils/businessMedia';
import { DatePalmAccent } from './SaduTrimDivider';
import { PrivacyConsentCheckbox } from './PrivacyConsentCheckbox';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import { ScrollReveal } from './ScrollReveal';
import {
  CheckBusinessStatusCard,
  type EditableSubmissionPayload,
} from './CheckBusinessStatusCard';
import { renderTextWithLtrPhones } from '../utils/formatPhoneBidi';
import { isVerifiedFamilyBusiness } from '../utils/businessStatus';
import { normalizeMakerStatKey } from '../utils/firestoreDashboard';
import type { CachedBusinessSubmission } from '../utils/localProgress';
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
      contact: string;
      contactChannels?: BusinessContactChannels;
    } & PrivacyConsentMetadata
  ) => Promise<{ submissionId?: string; businessName?: string; hasPendingUpdate?: boolean } | void>;
  defaultFormOpen?: boolean;
  openFormSignal?: number;
  highlighted?: boolean;
  hideDirectory?: boolean;
  showStats?: boolean;
  makerStats?: Record<string, MakerInteractionStats>;
  onMakerProfileView?: (business: FamilyBusiness) => void;
  onDeleteBusiness?: (
    submissionId: string,
    businessInfo?: { businessName?: string; contact?: string }
  ) => Promise<void>;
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
  highlighted = false,
  hideDirectory = false,
  showStats = false,
  makerStats,
  onMakerProfileView,
  onDeleteBusiness,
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
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
  const [successIsLivePendingUpdate, setSuccessIsLivePendingUpdate] = useState(false);
  const [submittedSubmissionId, setSubmittedSubmissionId] = useState<string | null>(null);
  const [copiedSubmissionId, setCopiedSubmissionId] = useState(false);

  const [dynamicTranslations, setDynamicTranslations] = useState<
    Record<string, DynamicMakerTranslation>
  >({});
  const attemptedTranslationKeysRef = useRef<Set<string>>(new Set());
  const inFlightTranslationKeysRef = useRef<Set<string>>(new Set());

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
          biz.arabicName || ARABIC_SCRIPT_RE.test(biz.businessName)
        );
        const hasArOwner =
          !biz.familyOwner.trim() ||
          Boolean(biz.familyOwnerAr || ARABIC_SCRIPT_RE.test(biz.familyOwner));
        const hasArOfferings = Boolean(
          biz.offeringsAr || ARABIC_SCRIPT_RE.test(biz.offerings)
        );
        const hasArTown = Boolean(
          AL_DHAFRA_TOWN_AR[biz.town] || ARABIC_SCRIPT_RE.test(biz.town)
        );
        const hasArProducts =
          prodNames.length === 0 ||
          (biz.products || []).every(
            (p) => Boolean(p.nameAr) || ARABIC_SCRIPT_RE.test(p.name)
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
          biz.businessNameEn || !ARABIC_SCRIPT_RE.test(biz.businessName)
        );
        const hasEnOwner =
          !biz.familyOwner.trim() ||
          Boolean(biz.familyOwnerEn || !ARABIC_SCRIPT_RE.test(biz.familyOwner));
        const hasEnOfferings = Boolean(
          biz.offeringsEn || !ARABIC_SCRIPT_RE.test(biz.offerings)
        );
        const hasEnTown = Boolean(
          AL_DHAFRA_TOWN_AR[biz.town] || !ARABIC_SCRIPT_RE.test(biz.town)
        );
        const hasEnProducts =
          prodNames.length === 0 ||
          (biz.products || []).every(
            (p) => Boolean(p.nameEn) || !ARABIC_SCRIPT_RE.test(p.name)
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
    setProductRows((prev) =>
      prev.map((row, rowIdx) => (rowIdx === idx ? { ...row, [field]: value } : row))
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
          price: p.price,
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
    setPrivacyAgreed(false);
    setEditingSubmissionId(null);
    setEditingIsApproved(false);
  };

  const handleDeleteBusinessFromCard = onDeleteBusiness
    ? async (
        submissionId: string,
        businessInfo?: { businessName?: string; contact?: string }
      ) => {
        await onDeleteBusiness(submissionId, businessInfo);
        if (
          editingSubmissionId &&
          editingSubmissionId.trim().toUpperCase() === submissionId.trim().toUpperCase()
        ) {
          resetFormFields();
          setFormOpen(false);
        }
        if (
          submittedSubmissionId &&
          submittedSubmissionId.trim().toUpperCase() === submissionId.trim().toUpperCase()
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
      const hasPrice = row.price.trim().length > 0;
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

    const cleanProducts = sanitizeBusinessProducts(
      productRows.filter((row) => row.name.trim().length > 0 && row.price.trim().length > 0)
    );
    if (cleanProducts.length === 0) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إضافة منتج واحد على الأقل مع اسمه وسعره بالدرهم.'
          : 'Please add at least one product with both its Name and Price in AED.'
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

    setSubmitting(true);
    try {
      const submittedName = businessName.trim();
      const wasEditingId = editingSubmissionId;
      const created = await onCreateBusiness({
        businessName: submittedName,
        arabicName: arabicName.trim() || undefined,
        familyOwner: familyOwner.trim(),
        town,
        category,
        offerings: offerings.trim(),
        products: cleanProducts,
        productDrafts: productRows.filter(
          (row) => row.name.trim().length > 0 && row.price.trim().length > 0
        ),
        editingSubmissionId: wasEditingId || undefined,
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
      const isLiveUpdate = Boolean(
        created && typeof created === 'object' && created.hasPendingUpdate
      );
      setSubmittedSubmissionId(refId);
      setSuccessIsLivePendingUpdate(isLiveUpdate);
      setCopiedSubmissionId(false);
      setSuccessMsg(
        isLiveUpdate
          ? lang === 'ar'
            ? `تم إرسال تعديلات «${submittedName}» للمراجعة! يبقى مشروعكم المعتمد منشوراً ومتاحاً في سوق الظفرة بينما يراجع فريقنا التعديلات الجديدة.`
            : `Updates for «${submittedName}» have been submitted for review! Your approved listing remains live in Al Dhafra Souq while our team reviews your edits.`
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
        <div className="relative flex flex-col md:flex-row md:items-end justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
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

          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setFormOpen((prev) => !prev);
              setSuccessMsg(null);
            }}
            className="ramsa-btn-tactile min-h-[46px] px-4 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 transition-opacity shrink-0"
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
      </ScrollReveal>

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
                    className="grid grid-cols-1 sm:grid-cols-[minmax(0,1fr)_150px_auto_auto] gap-2 items-center"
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
                    <input
                      type="text"
                      required={rowRequired}
                      value={row.price}
                      onChange={(e) => handleUpdateProductRow(idx, 'price', e.target.value)}
                      aria-label={
                        lang === 'ar' ? `السعر بالدرهم ${idx + 1}` : `Price in AED ${idx + 1}`
                      }
                      placeholder={lang === 'ar' ? '45 درهم *' : '45 AED *'}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm tabular-nums text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
                    />

                    <div className="flex items-center gap-1.5">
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
        prefillQuery={submittedSubmissionId ?? lastSubmittedBusinessId ?? undefined}
        onPlayClick={onPlayClick}
      />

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
              ? biz.arabicName ||
                (ARABIC_SCRIPT_RE.test(biz.businessName)
                  ? biz.businessName
                  : dyn?.businessName || translateOrTransliterateText(biz.businessName, 'ar'))
              : biz.businessNameEn ||
                (!ARABIC_SCRIPT_RE.test(biz.businessName)
                  ? biz.businessName
                  : dyn?.businessName || translateOrTransliterateText(biz.businessName, 'en'));

          const secondaryName =
            lang === 'ar'
              ? biz.businessNameEn ||
                (!ARABIC_SCRIPT_RE.test(biz.businessName) ? biz.businessName : null)
              : biz.arabicName ||
                (ARABIC_SCRIPT_RE.test(biz.businessName) ? biz.businessName : null);

          const rawOwner = biz.familyOwner.trim();
          const displayOwner = !rawOwner
            ? ''
            : lang === 'ar'
              ? biz.familyOwnerAr ||
                (ARABIC_SCRIPT_RE.test(rawOwner)
                  ? rawOwner
                  : dyn?.familyOwner || translateOrTransliterateText(rawOwner, 'ar'))
              : biz.familyOwnerEn ||
                (!ARABIC_SCRIPT_RE.test(rawOwner)
                  ? rawOwner
                  : dyn?.familyOwner || translateOrTransliterateText(rawOwner, 'en'));

          const displayOfferings =
            lang === 'ar'
              ? biz.offeringsAr ||
                (ARABIC_SCRIPT_RE.test(biz.offerings)
                  ? biz.offerings
                  : dyn?.offerings || translateOrTransliterateText(biz.offerings, 'ar'))
              : biz.offeringsEn ||
                (!ARABIC_SCRIPT_RE.test(biz.offerings)
                  ? biz.offerings
                  : dyn?.offerings || translateOrTransliterateText(biz.offerings, 'en'));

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

                {Array.isArray(biz.products) && biz.products.length > 0 && (
                  <div className="rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] divide-y divide-[#E6E2DC]/70 dark:divide-[#24313F]/70 max-h-48 overflow-y-auto">
                    {biz.products.map((prod, pIdx) => {
                      const displayProdName =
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
                            {formatAedPriceDisplay(prod.price, lang === 'ar')}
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
