import React, { useEffect, useRef, useState } from 'react';
import { Check, Clock, Copy, Eye, MapPin, Plus, ShieldCheck, Store, X } from 'lucide-react';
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
  type FamilyBusiness,
  type MakerInteractionStats,
  type PrivacyConsentMetadata,
} from '../types';
import { DatePalmAccent } from './SaduTrimDivider';
import { PrivacyConsentCheckbox } from './PrivacyConsentCheckbox';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import { ScrollReveal } from './ScrollReveal';
import { CheckBusinessStatusCard } from './CheckBusinessStatusCard';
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
      contact: string;
    } & PrivacyConsentMetadata
  ) => Promise<{ submissionId?: string; businessName?: string } | void>;
  defaultFormOpen?: boolean;
  openFormSignal?: number;
  highlighted?: boolean;
  hideDirectory?: boolean;
  showStats?: boolean;
  makerStats?: Record<string, MakerInteractionStats>;
  onMakerProfileView?: (business: FamilyBusiness) => void;
}

interface DynamicMakerTranslation {
  businessName: string;
  familyOwner: string;
  offerings: string;
  town: string;
}

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF]/;

function buildMakerCacheKey(biz: FamilyBusiness, lang: Lang): string {
  return `${biz.id}:${lang}:${biz.businessName}|${biz.familyOwner}|${biz.offerings}|${biz.town}`;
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
  const [contact, setContact] = useState('');
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);

  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [successMsg, setSuccessMsg] = useState<string | null>(null);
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

      if (lang === 'ar') {
        const hasArName = Boolean(
          biz.arabicName || ARABIC_SCRIPT_RE.test(biz.businessName)
        );
        const hasArOwner = Boolean(
          biz.familyOwnerAr || ARABIC_SCRIPT_RE.test(biz.familyOwner)
        );
        const hasArOfferings = Boolean(
          biz.offeringsAr || ARABIC_SCRIPT_RE.test(biz.offerings)
        );
        const hasArTown = Boolean(
          AL_DHAFRA_TOWN_AR[biz.town] || ARABIC_SCRIPT_RE.test(biz.town)
        );

        if (!hasArName || !hasArOwner || !hasArOfferings || !hasArTown) {
          itemsToTranslate.push({
            id: biz.id,
            cacheKey,
            businessName: biz.businessName,
            familyOwner: biz.familyOwner,
            offerings: biz.offerings,
            town: biz.town,
          });
        }
      } else {
        const hasEnName = Boolean(
          biz.businessNameEn || !ARABIC_SCRIPT_RE.test(biz.businessName)
        );
        const hasEnOwner = Boolean(
          biz.familyOwnerEn || !ARABIC_SCRIPT_RE.test(biz.familyOwner)
        );
        const hasEnOfferings = Boolean(
          biz.offeringsEn || !ARABIC_SCRIPT_RE.test(biz.offerings)
        );
        const hasEnTown = Boolean(
          AL_DHAFRA_TOWN_AR[biz.town] || !ARABIC_SCRIPT_RE.test(biz.town)
        );

        if (!hasEnName || !hasEnOwner || !hasEnOfferings || !hasEnTown) {
          itemsToTranslate.push({
            id: biz.id,
            cacheKey,
            businessName: biz.businessName,
            familyOwner: biz.familyOwner,
            offerings: biz.offerings,
            town: biz.town,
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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);
    setSuccessMsg(null);

    if (!businessName.trim() || !familyOwner.trim() || !offerings.trim() || !contact.trim()) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى تعبئة اسم المشروع واسم الأسرة والمنتجات ووسيلة التواصل.'
          : 'Please complete your business name, family name, products, and contact info.'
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
      const created = await onCreateBusiness({
        businessName: submittedName,
        arabicName: arabicName.trim() || undefined,
        familyOwner: familyOwner.trim(),
        town,
        category,
        offerings: offerings.trim(),
        contact: contact.trim(),
        privacyConsent: true,
        privacyPolicyVersion: RAMSA_PRIVACY_POLICY_VERSION,
        consentTimestamp: new Date().toISOString(),
        language: lang,
      });
      const refId =
        created && typeof created === 'object' && typeof created.submissionId === 'string'
          ? created.submissionId
          : null;
      setSubmittedSubmissionId(refId);
      setCopiedSubmissionId(false);
      setSuccessMsg(
        lang === 'ar'
          ? `شكرًا لكم — تم إرسال طلب «${submittedName}» وهو الآن بانتظار المراجعة والتحقق قبل ظهوره في دليل سوق الظفرة.`
          : `Thank you — your application for «${submittedName}» is now pending review and verification before appearing in the public Al Dhafra Souq directory.`
      );
      setBusinessName('');
      setArabicName('');
      setFamilyOwner('');
      setOfferings('');
      setContact('');
      setPrivacyAgreed(false);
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
                {lang === 'ar' ? 'قيد المراجعة والتحقق' : 'Pending Verification'}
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
          onSubmit={handleSubmit}
          className="relative rounded-2xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 sm:p-6 space-y-4"
        >
          <div className="space-y-1">
            <h3 className="font-editorial text-xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
              {lang === 'ar' ? 'أدرج مشروع أسرتك أو مزرعتك' : 'List Your Family Craft or Farm Business'}
            </h3>
            <p className="text-xs text-[#57534E] dark:text-[#9BA8B5]">
              {lang === 'ar'
                ? 'مفتوح لجميع الأسر المنتجة في ليوا، مزيرعة، مدينة زايد، المرفأ، السلع، غياثي، وجزيرة دلما.'
                : 'Open to all Emirati families and traditional producers in Liwa, Mezaira’a, Madinat Zayed, Al Mirfa, Al Sila, Ghayathi, and Delma Island.'}
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="biz-name"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
              >
                {lang === 'ar' ? 'اسم المشروع' : 'Business / Workshop Name'}
              </label>
              <input
                id="biz-name"
                type="text"
                value={businessName}
                onChange={(e) => setBusinessName(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: بيت تمور الظفرة والدبس' : 'e.g. Al Dhafra Palm & Dibs House'}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
              />
            </div>

            <div>
              <label
                htmlFor="biz-arabic"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
              >
                {lang === 'ar' ? 'الاسم الإضافي (اختياري)' : 'Arabic Name (Optional)'}
              </label>
              <input
                id="biz-arabic"
                type="text"
                value={arabicName}
                onChange={(e) => setArabicName(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: منسج ليوا التراثي' : 'مثال: بيت تمور الظفرة'}
                dir="rtl"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm font-arabic text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
              />
            </div>

            <div>
              <label
                htmlFor="biz-owner"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
              >
                {lang === 'ar' ? 'اسم الأسرة أو الحرفي' : 'Family / Maker Name'}
              </label>
              <input
                id="biz-owner"
                type="text"
                value={familyOwner}
                onChange={(e) => setFamilyOwner(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: عائلة المنصوري' : 'e.g. Al Mansoori Family'}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
              />
            </div>

            <div>
              <label
                htmlFor="biz-contact"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
              >
                {lang === 'ar' ? 'الهاتف أو واتساب أو إنستغرام' : 'Phone, WhatsApp, or Website'}
              </label>
              <input
                id="biz-contact"
                type="text"
                dir={contact.trim().length > 0 && /^[\d+]/.test(contact.trim()) ? 'ltr' : undefined}
                value={contact}
                onChange={(e) => setContact(e.target.value)}
                placeholder={lang === 'ar' ? 'مثال: \u2066+971 50 555 0192 · liwadates.com\u2069' : 'e.g. +971 50 555 0192 · liwadates.com'}
                className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346] ${
                  lang === 'ar' && contact.trim().length > 0 && /^[\d+]/.test(contact.trim())
                    ? 'text-right'
                    : ''
                }`}
              />
            </div>

            <div>
              <label
                htmlFor="biz-town"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
              >
                {lang === 'ar' ? 'المدينة / الواحة' : 'Al Dhafra Town / Oasis'}
              </label>
              <select
                id="biz-town"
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

            <div>
              <label
                htmlFor="biz-category"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
              >
                {lang === 'ar' ? 'التخصص الحرفي' : 'Craft or Harvest Specialty'}
              </label>
              <select
                id="biz-category"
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
          </div>

          <div>
            <label
              htmlFor="biz-offerings"
              className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5] mb-1.5"
            >
              {lang === 'ar' ? 'ما يقدمه مشروعك' : 'What Your Business Offers'}
            </label>
            <textarea
              id="biz-offerings"
              rows={2}
              value={offerings}
              onChange={(e) => setOfferings(e.target.value)}
              placeholder={
                lang === 'ar'
                  ? 'صف منتجاتكم من تمور ليوا، جرار الخرس، نسيج السدو، سلال الخوص، التلي أو البخور...'
                  : 'Describe your Liwa dates, clay Kharas pots, Al-Sadu weaving, Khoos baskets, Tallie, or bukhoor...'
              }
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#266346]"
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
            <p role="alert" className="text-sm font-medium text-[#7A1C24] dark:text-[#E2858D]">
              {errorMsg}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-3">
            <button
              type="submit"
              disabled={submitting || !privacyAgreed}
              className="ramsa-btn-tactile min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
            >
              <Store className="w-4 h-4 shrink-0" />
              <span>
                {submitting
                  ? lang === 'ar'
                    ? 'جارٍ النشر...'
                    : 'Publishing...'
                  : lang === 'ar'
                    ? 'نشر بصمة الأسرة'
                    : 'Publish Family Footprint'}
              </span>
            </button>
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setPrivacyAgreed(false);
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
                  : dyn?.businessName || biz.businessName)
              : biz.businessNameEn ||
                (!ARABIC_SCRIPT_RE.test(biz.businessName)
                  ? biz.businessName
                  : dyn?.businessName || biz.businessName);

          const secondaryName =
            lang === 'ar'
              ? biz.businessNameEn ||
                (!ARABIC_SCRIPT_RE.test(biz.businessName) ? biz.businessName : null)
              : biz.arabicName ||
                (ARABIC_SCRIPT_RE.test(biz.businessName) ? biz.businessName : null);

          const displayOwner =
            lang === 'ar'
              ? biz.familyOwnerAr ||
                (ARABIC_SCRIPT_RE.test(biz.familyOwner)
                  ? biz.familyOwner
                  : dyn?.familyOwner || biz.familyOwner)
              : biz.familyOwnerEn ||
                (!ARABIC_SCRIPT_RE.test(biz.familyOwner)
                  ? biz.familyOwner
                  : dyn?.familyOwner || biz.familyOwner);

          const displayOfferings =
            lang === 'ar'
              ? biz.offeringsAr ||
                (ARABIC_SCRIPT_RE.test(biz.offerings)
                  ? biz.offerings
                  : dyn?.offerings || biz.offerings)
              : biz.offeringsEn ||
                (!ARABIC_SCRIPT_RE.test(biz.offerings)
                  ? biz.offerings
                  : dyn?.offerings || biz.offerings);

          const displayCategory =
            lang === 'ar' ? BUSINESS_CATEGORY_AR[biz.category] || biz.category : biz.category;

          const displayTown =
            lang === 'ar'
              ? AL_DHAFRA_TOWN_AR[biz.town] ||
                (ARABIC_SCRIPT_RE.test(biz.town) ? biz.town : dyn?.town || biz.town)
              : AL_DHAFRA_TOWN_AR[biz.town]
                ? biz.town
                : !ARABIC_SCRIPT_RE.test(biz.town)
                  ? biz.town
                  : dyn?.town || biz.town;

          const isNameAr = ARABIC_SCRIPT_RE.test(displayName);
          const isOwnerAr = ARABIC_SCRIPT_RE.test(displayOwner);
          const isOfferingsAr = ARABIC_SCRIPT_RE.test(displayOfferings);
          const textAlignClass = lang === 'ar' ? 'text-right' : 'text-left';
          const statKey = normalizeMakerStatKey(biz.businessName);
          const stats = makerStats?.[statKey];
          const isCardFocused = activeBizId === biz.id;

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
                    <span className="font-semibold text-[#9C6631] dark:text-[#D4A36A]">
                      {displayCategory}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="inline-flex items-center gap-1">
                      <MapPin className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                      <bdi dir={ARABIC_SCRIPT_RE.test(displayTown) ? 'rtl' : 'ltr'}>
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
                    className={`font-editorial text-xl font-bold ${
                      isNameAr ? 'leading-relaxed' : 'leading-snug'
                    } text-[#7A1C24] dark:text-[#E2858D] ${textAlignClass}`}
                  >
                    {displayName}
                  </h3>
                  <div className={`flex flex-wrap items-baseline gap-x-2 gap-y-0.5 ${textAlignClass}`}>
                    <bdi
                      dir={isOwnerAr ? 'rtl' : 'ltr'}
                      className="text-xs font-semibold leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]"
                    >
                      {displayOwner}
                    </bdi>
                    {secondaryName && secondaryName !== displayName && (
                      <>
                        <span aria-hidden="true" className="text-xs text-[#57534E] dark:text-[#9BA8B5]">
                          ·
                        </span>
                        <bdi
                          dir={ARABIC_SCRIPT_RE.test(secondaryName) ? 'rtl' : 'ltr'}
                          className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5]"
                        >
                          {secondaryName}
                        </bdi>
                      </>
                    )}
                  </div>
                </div>

                <p
                  dir={isOfferingsAr ? 'rtl' : 'ltr'}
                  className={`text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]/90 ${textAlignClass}`}
                >
                  {displayOfferings}
                </p>
              </div>

              <div className="pt-2.5 border-t border-[#E6E2DC] dark:border-[#24313F] flex flex-wrap items-center justify-between gap-2 text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onPlayClick();
                    setCopiedBizId(biz.id);
                    navigator.clipboard?.writeText(biz.contact).catch(() => {});
                  }}
                  className="text-start inline-flex flex-wrap items-center gap-1.5 hover:underline cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E4632] rounded"
                >
                  <span>{lang === 'ar' ? 'للتواصل المباشر:' : 'Direct Contact:'}</span>
                  <span className="text-[#1C1917] dark:text-[#EDEAE4] font-medium">
                    {renderTextWithLtrPhones(biz.contact)}
                  </span>
                  {copiedBizId === biz.id && (
                    <span className="inline-flex items-center gap-0.5 text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                      <Check className="w-3 h-3 shrink-0" />
                      {lang === 'ar' ? 'تم النسخ' : 'Copied'}
                    </span>
                  )}
                </button>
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
