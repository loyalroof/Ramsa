import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Bell, Check, Copy, ExternalLink, Mail, MessageCircle, Send, ShieldCheck, Store } from 'lucide-react';
import { AL_DHAFRA_TOWN_AR, BUSINESS_CATEGORY_AR, INTEREST_OPTIONS } from '../data/heritageData';
import { UI_COPY, type Lang } from '../i18n/translations';
import {
  RAMSA_PRIVACY_POLICY_VERSION,
  type BusinessCategory,
  type CraftStory,
  type FamilyBusiness,
  type PrivacyConsentMetadata,
} from '../types';
import { PrivacyConsentCheckbox } from './PrivacyConsentCheckbox';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import { ScrollReveal } from './ScrollReveal';
import { renderTextWithLtrPhones } from '../utils/formatPhoneBidi';
import { hasArabicScript, translateOrTransliterateText } from '../utils/bilingualText';
import { isNetworkOffline, useOnlineStatus } from '../hooks/useOnlineStatus';

interface KeepRamsaGoingFormProps {
  lang?: Lang;
  activeCraft?: CraftStory;
  activeCraftTitle?: string;
  verifiedMakers?: FamilyBusiness[];
  hideTeamEmailCard?: boolean;
  onPlayClick: () => void;
  onSignupSubmit: (
    payload: {
      name: string;
      contact: string;
      interests: string[];
      sourceCraft?: string;
    } & PrivacyConsentMetadata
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
const RAMSA_TEAM_EMAIL = 'connect.ramsa@gmail.com';

function buildMakerCacheKey(biz: FamilyBusiness, lang: Lang): string {
  return `${biz.id}:${lang}:${biz.businessName}|${biz.familyOwner}|${biz.offerings}|${biz.town}`;
}

function matchMakerCategoryForCraft(craft?: CraftStory): BusinessCategory | null {
  if (!craft) return null;
  switch (craft.id) {
    case 'al-sadu':
      return 'Al-Sadu & Textiles';
    case 'liwa-dates':
    case 'kharas':
      return 'Dates & Date Pots';
    case 'khoos':
      return 'Khoos Palm Craft';
    case 'tallie':
      return 'Tallie Embroidery';
    case 'dallah':
      return 'Dallah & Majlis';
    case 'bukhoor':
      return 'Bukhoor & Oud';
    case 'al-burqa':
    case 'al-qirba':
      return 'Burqa & Leathercraft';
    case 'falconry':
      return 'Falconry & Desert Gear';
    case 'mukhallat':
    case 'al-mandoos':
      return 'Mandoos & Perfumery';
    default:
      return null;
  }
}

function extractWhatsappDigits(contact: string): string {
  const phoneSegment = contact.split('·')[0] || contact;
  const digits = phoneSegment.replace(/[^0-9]/g, '');
  return digits.length >= 7 ? digits : '';
}

export const KeepRamsaGoingForm: React.FC<KeepRamsaGoingFormProps> = ({
  lang = 'en',
  activeCraft,
  activeCraftTitle,
  verifiedMakers = [],
  hideTeamEmailCard = true,
  onPlayClick,
  onSignupSubmit,
}) => {
  const copy = UI_COPY[lang];

  const approvedMakers = useMemo(
    () =>
      verifiedMakers.filter(
        (m) => m.verified !== false && m.verificationStatus === 'verified'
      ),
    [verifiedMakers]
  );

  const prioritizedMakers = useMemo(() => {
    const preferredCat = matchMakerCategoryForCraft(activeCraft);
    if (!preferredCat || approvedMakers.length <= 1) return approvedMakers;
    const matching = approvedMakers.filter((m) => m.category === preferredCat);
    const others = approvedMakers.filter((m) => m.category !== preferredCat);
    return [...matching, ...others];
  }, [approvedMakers, activeCraft]);

  const [selectedMakerId, setSelectedMakerId] = useState<string>('');
  const [whatsappPreviewOpen, setWhatsappPreviewOpen] = useState(false);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const [copiedContact, setCopiedContact] = useState(false);

  useEffect(() => {
    if (prioritizedMakers.length === 0) {
      setSelectedMakerId('');
      setWhatsappPreviewOpen(false);
      setCopiedMsg(false);
      setCopiedContact(false);
      return;
    }
    const stillExists = prioritizedMakers.some((m) => m.id === selectedMakerId);
    if (!stillExists) {
      setSelectedMakerId(prioritizedMakers[0].id);
      setWhatsappPreviewOpen(false);
      setCopiedMsg(false);
      setCopiedContact(false);
    }
  }, [prioritizedMakers, selectedMakerId, activeCraft?.id]);

  const selectedMaker =
    prioritizedMakers.find((m) => m.id === selectedMakerId) ||
    prioritizedMakers[0] ||
    null;

  // Compact seasonal alerts opt-in state
  const [alertsExpanded, setAlertsExpanded] = useState(false);
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [selectedInterests, setSelectedInterests] = useState<string[]>([
    INTEREST_OPTIONS[0].en,
  ]);
  const [privacyAgreed, setPrivacyAgreed] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const [copiedTeamEmail, setCopiedTeamEmail] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [submittedName, setSubmittedName] = useState<string | null>(null);

  const handleCopyTeamEmail = async () => {
    onPlayClick();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(RAMSA_TEAM_EMAIL);
        setCopiedTeamEmail(true);
        window.setTimeout(() => setCopiedTeamEmail(false), 2200);
      }
    } catch {
      setCopiedTeamEmail(false);
    }
  };

  const isOnline = useOnlineStatus();
  const [dynamicTranslations, setDynamicTranslations] = useState<
    Record<string, DynamicMakerTranslation>
  >({});
  const attemptedTranslationKeysRef = useRef<Set<string>>(new Set());
  const inFlightTranslationKeysRef = useRef<Set<string>>(new Set());

  useEffect(() => {
    if (!isOnline || isNetworkOffline() || approvedMakers.length === 0) return;

    const itemsToTranslate: Array<{
      id: string;
      cacheKey: string;
      businessName: string;
      familyOwner: string;
      offerings: string;
      town: string;
      products: string[];
    }> = [];

    for (const biz of approvedMakers) {
      const cacheKey = buildMakerCacheKey(biz, lang);
      if (
        dynamicTranslations[cacheKey] ||
        attemptedTranslationKeysRef.current.has(cacheKey) ||
        inFlightTranslationKeysRef.current.has(cacheKey)
      ) {
        continue;
      }

      if (lang === 'ar') {
        const hasArName = Boolean(biz.arabicName?.trim() || hasArabicScript(biz.businessName));
        const hasArOwner =
          !biz.familyOwner.trim() ||
          Boolean(biz.familyOwnerAr?.trim() || hasArabicScript(biz.familyOwner));
        const hasArOfferings = Boolean(biz.offeringsAr?.trim() || hasArabicScript(biz.offerings));
        const hasArTown = Boolean(AL_DHAFRA_TOWN_AR[biz.town] || hasArabicScript(biz.town));

        if (!hasArName || !hasArOwner || !hasArOfferings || !hasArTown) {
          itemsToTranslate.push({
            id: biz.id,
            cacheKey,
            businessName: biz.businessName,
            familyOwner: biz.familyOwner,
            offerings: biz.offerings,
            town: biz.town,
            products: [],
          });
        }
      } else {
        const hasEnName = Boolean(biz.businessNameEn?.trim() || !hasArabicScript(biz.businessName));
        const hasEnOwner =
          !biz.familyOwner.trim() ||
          Boolean(biz.familyOwnerEn?.trim() || !hasArabicScript(biz.familyOwner));
        const hasEnOfferings = Boolean(biz.offeringsEn?.trim() || !hasArabicScript(biz.offerings));
        const hasEnTown = Boolean(AL_DHAFRA_TOWN_AR[biz.town] || !hasArabicScript(biz.town));

        if (!hasEnName || !hasEnOwner || !hasEnOfferings || !hasEnTown) {
          itemsToTranslate.push({
            id: biz.id,
            cacheKey,
            businessName: biz.businessName,
            familyOwner: biz.familyOwner,
            offerings: biz.offerings,
            town: biz.town,
            products: [],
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
  }, [lang, approvedMakers, dynamicTranslations, isOnline]);

  const getMakerName = (maker: FamilyBusiness) => {
    const dyn = dynamicTranslations[buildMakerCacheKey(maker, lang)];
    return lang === 'ar'
      ? maker.arabicName?.trim() ||
        (hasArabicScript(maker.businessName)
          ? maker.businessName
          : dyn?.businessName ||
            translateOrTransliterateText(maker.businessNameEn || maker.businessName, 'ar'))
      : maker.businessNameEn?.trim() ||
        (!hasArabicScript(maker.businessName)
          ? maker.businessName
          : dyn?.businessName ||
            translateOrTransliterateText(maker.businessName || maker.arabicName || '', 'en'));
  };

  const getOwnerName = (maker: FamilyBusiness) => {
    const dyn = dynamicTranslations[buildMakerCacheKey(maker, lang)];
    const rawOwner =
      lang === 'ar'
        ? maker.familyOwnerAr || maker.familyOwner
        : maker.familyOwnerEn || maker.familyOwner;
    if (!rawOwner.trim()) return '';
    return lang === 'ar'
      ? maker.familyOwnerAr?.trim() ||
        (hasArabicScript(rawOwner)
          ? rawOwner
          : dyn?.familyOwner || translateOrTransliterateText(rawOwner, 'ar'))
      : maker.familyOwnerEn?.trim() ||
        (!hasArabicScript(rawOwner)
          ? rawOwner
          : dyn?.familyOwner || translateOrTransliterateText(rawOwner, 'en'));
  };

  const getTownName = (maker: FamilyBusiness) => {
    const dyn = dynamicTranslations[buildMakerCacheKey(maker, lang)];
    return lang === 'ar'
      ? AL_DHAFRA_TOWN_AR[maker.town] ||
        (hasArabicScript(maker.town)
          ? maker.town
          : dyn?.town || translateOrTransliterateText(maker.town, 'ar'))
      : AL_DHAFRA_TOWN_AR[maker.town]
        ? maker.town
        : !hasArabicScript(maker.town)
          ? maker.town
          : dyn?.town || translateOrTransliterateText(maker.town, 'en');
  };

  const getMakerOfferings = (maker: FamilyBusiness) => {
    const dyn = dynamicTranslations[buildMakerCacheKey(maker, lang)];
    return lang === 'ar'
      ? maker.offeringsAr?.trim() ||
        (hasArabicScript(maker.offerings)
          ? maker.offerings
          : dyn?.offerings ||
            translateOrTransliterateText(maker.offeringsEn || maker.offerings, 'ar'))
      : maker.offeringsEn?.trim() ||
        (!hasArabicScript(maker.offerings)
          ? maker.offerings
          : dyn?.offerings ||
            translateOrTransliterateText(maker.offerings || maker.offeringsAr || '', 'en'));
  };

  const getCategoryName = (maker: FamilyBusiness) =>
    lang === 'ar' ? BUSINESS_CATEGORY_AR[maker.category] || maker.category : maker.category;

  const selectedMakerName = selectedMaker ? getMakerName(selectedMaker) : '';
  const selectedOwnerName = selectedMaker ? getOwnerName(selectedMaker) : '';
  const selectedOfferings = selectedMaker ? getMakerOfferings(selectedMaker) : '';
  const selectedTown = selectedMaker ? getTownName(selectedMaker) : '';
  const selectedCategory = selectedMaker ? getCategoryName(selectedMaker) : '';
  const whatsappDigits = selectedMaker ? extractWhatsappDigits(selectedMaker.contact) : '';

  const prefilledWhatsappMessage = selectedMaker
    ? lang === 'ar'
      ? `السلام عليكم ${selectedOwnerName}! شاهدت مشروعكم «${selectedMakerName}» عبر تطبيق رمسة وأرغب في الاستفسار وطلب منتجاتكم التراثية من الظفرة.`
      : `Salam! I found ${selectedMakerName} (${selectedOwnerName}) on Ramsa and would like to inquire about ordering handmade work from your verified Al Dhafra family collective.`
    : '';

  const whatsappUrl = whatsappDigits
    ? `https://wa.me/${whatsappDigits}?text=${encodeURIComponent(prefilledWhatsappMessage)}`
    : '';

  const handleMakerConnectClick = () => {
    if (!selectedMaker) return;
    onPlayClick();
    if (whatsappDigits) {
      setWhatsappPreviewOpen(true);
      setCopiedMsg(false);
    } else {
      try {
        navigator.clipboard?.writeText(selectedMaker.contact).catch(() => {});
        setCopiedContact(true);
      } catch {
        // Ignore clipboard errors in restricted browsers
      }
    }
  };

  const handleCopyPreview = async () => {
    onPlayClick();
    try {
      await navigator.clipboard.writeText(prefilledWhatsappMessage);
      setCopiedMsg(true);
    } catch {
      // Ignore clipboard failures in restricted environments
    }
  };

  const toggleInterest = (interestEn: string) => {
    onPlayClick();
    setSelectedInterests((prev) =>
      prev.includes(interestEn)
        ? prev.filter((item) => item !== interestEn)
        : [...prev, interestEn]
    );
  };

  const handleSubmitAlerts = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMsg(null);

    if (!name.trim() || !contact.trim()) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى إدخال الاسم ورقم الهاتف أو البريد الإلكتروني.'
          : 'Please enter your name and an email address or phone number.'
      );
      return;
    }
    if (selectedInterests.length === 0) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى اختيار تنبيه موسمي واحد على الأقل.'
          : 'Select at least one harvest or craft alert.'
      );
      return;
    }
    if (!privacyAgreed) {
      setErrorMsg(
        lang === 'ar'
          ? 'يرجى قراءة سياسة الخصوصية والموافقة عليها قبل الإرسال.'
          : 'Please read and agree to Ramsa’s Privacy Policy before submitting.'
      );
      return;
    }

    setSubmitting(true);
    try {
      await onSignupSubmit({
        name: name.trim(),
        contact: contact.trim(),
        interests: selectedInterests,
        sourceCraft: activeCraftTitle || selectedMaker?.businessName || 'Al Dhafra Souq',
        privacyConsent: true,
        privacyPolicyVersion: RAMSA_PRIVACY_POLICY_VERSION,
        consentTimestamp: new Date().toISOString(),
        language: lang,
      });
      setSubmittedName(name.trim());
      setName('');
      setContact('');
      setPrivacyAgreed(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Unable to save seasonal alert signup.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <ScrollReveal delayMs={80}>
      <section
        id="keep-ramsa-section"
        aria-labelledby="keep-ramsa-heading"
        className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5 sm:p-8 scroll-mt-16 space-y-6"
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-5 space-y-4">
            <div className="space-y-2.5">
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A]">
                {copy.keepRamsaOverline}
              </p>
              <h2
                id="keep-ramsa-heading"
                className="font-editorial text-2xl sm:text-3xl font-bold text-[#7A1C24] dark:text-[#E2858D]"
              >
                {copy.keepRamsaTitle}
              </h2>
              <p className="text-sm sm:text-base leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                {selectedMaker
                  ? lang === 'ar'
                    ? `تواصل مباشرة مع «${selectedMakerName}» من الأسر المنتجة المعتمدة في تجمع الظفرة التراثي، أو اشترك في تنبيهات الحصاد والمشغولات الموسمية.`
                    : `Connect directly with ${selectedMakerName}, an approved Al Dhafra family producer in our verified collective, or opt in for seasonal Liwa harvest drops.`
                  : lang === 'ar'
                    ? 'اشترك في تنبيهات مواسم التمور والمشغولات اليدوية لمتابعة الحرفيين المعتمدين في الظفرة طوال العام.'
                    : 'Subscribe for seasonal Liwa date harvests and handmade craft drops, and connect directly with verified Al Dhafra makers as they join our directory.'}
              </p>
            </div>

            {hideTeamEmailCard ? (
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-2">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#1E4632] dark:text-[#7CD4A6] inline-flex items-center gap-1.5">
                  <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar' ? 'تواصل مباشر ومستدام طوال العام' : 'Year-Round Maker & Harvest Dispatches'}
                  </span>
                </p>
                <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                  {copy.keepRamsaNote}
                </p>
              </div>
            ) : (
              /* Warm Al Dhafra Direct Team Contact Card */
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-2.5">
                <p className="text-xs font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
                  <Mail className="w-3.5 h-3.5 shrink-0" />
                  <span>
                    {lang === 'ar' ? 'تواصل مع فريق رمسة' : 'Connect with the Ramsa Team'}
                  </span>
                </p>
                <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar'
                    ? 'هل لديك استفسار أو تعاون مع الأسر المنتجة أو طلب تحديث بيانات؟ راسل فريقنا مباشرة:'
                    : 'Questions, family producer inquiries, or privacy & listing requests? Email our team directly:'}
                </p>
                <div className="rounded-lg bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] px-3 py-2 flex flex-wrap items-center justify-between gap-2">
                  <a
                    href={`mailto:${RAMSA_TEAM_EMAIL}`}
                    dir="ltr"
                    onClick={() => onPlayClick()}
                    className="text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:text-[#7A1C24] dark:hover:text-[#E2858D] transition-colors break-all"
                  >
                    {RAMSA_TEAM_EMAIL}
                  </a>
                  <button
                    type="button"
                    onClick={handleCopyTeamEmail}
                    className="ramsa-btn-tactile min-h-[32px] px-2.5 py-1 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-[11px] font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A] inline-flex items-center gap-1.5 transition-colors shrink-0 cursor-pointer"
                  >
                    {copiedTeamEmail ? (
                      <>
                        <Check className="w-3 h-3 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                        <span className="text-[#1E4632] dark:text-[#7CD4A6]">
                          {lang === 'ar' ? 'تم النسخ' : 'Copied!'}
                        </span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                        <span>{lang === 'ar' ? 'نسخ البريد' : 'Copy Email'}</span>
                      </>
                    )}
                  </button>
                </div>
              </div>
            )}
          </div>

          <div className="lg:col-span-7 space-y-4">
            {/* Approved Makers Dropdown (Live Sheet / Firestore / Verified Directory Only) */}
            <div className="space-y-1.5">
              <label
                htmlFor="verified-maker-picker"
                className="block text-xs font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5]"
              >
                {lang === 'ar'
                  ? 'اختر مشروعًا معتمدًا للتواصل المباشر:'
                  : 'Select Verified Maker to Connect:'}
              </label>
              <select
                id="verified-maker-picker"
                value={selectedMaker?.id ?? ''}
                disabled={prioritizedMakers.length === 0}
                onChange={(e) => {
                  onPlayClick();
                  setSelectedMakerId(e.target.value);
                  setWhatsappPreviewOpen(false);
                  setCopiedMsg(false);
                  setCopiedContact(false);
                }}
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-sm font-amiri font-bold text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] disabled:opacity-65 disabled:cursor-not-allowed"
              >
                {prioritizedMakers.length === 0 ? (
                  <option value="">
                    {lang === 'ar'
                      ? 'لا يوجد حرفيون معتمدون حاليًا'
                      : 'No verified makers available yet'}
                  </option>
                ) : (
                  prioritizedMakers.map((maker) => (
                    <option key={maker.id} value={maker.id}>
                      {`${getMakerName(maker)} — ${getOwnerName(maker)}`}
                    </option>
                  ))
                )}
              </select>
            </div>

            {selectedMaker ? (
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-5 space-y-3.5">
                <div className="space-y-1.5 min-w-0">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p
                      dir={ARABIC_SCRIPT_RE.test(selectedMakerName) ? 'rtl' : 'ltr'}
                      className="font-amiri text-base font-bold text-[#7A1C24] dark:text-[#E2858D]"
                    >
                      {selectedMakerName}
                    </p>
                    <span className="inline-flex items-center gap-1.5 rounded-md bg-[#1E4632]/10 dark:bg-[#266346]/25 border border-[#1E4632]/25 dark:border-[#7CD4A6]/30 px-2.5 py-0.5 text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6] shrink-0">
                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {lang === 'ar'
                          ? 'منتج معتمد من تجمع الظفرة التراثي'
                          : 'Verified Al Dhafra Collective Producer'}
                      </span>
                    </span>
                  </div>
                  <p className="text-xs text-[#57534E] dark:text-[#9BA8B5]">
                    {selectedOwnerName} · {selectedCategory} · {selectedTown} ·{' '}
                    {renderTextWithLtrPhones(selectedMaker.contact)}
                  </p>
                </div>

                <div className="pt-2.5 border-t border-[#E6E2DC] dark:border-[#24313F] space-y-3">
                  <p
                    dir={hasArabicScript(selectedOfferings) ? 'rtl' : 'ltr'}
                    className="text-xs sm:text-sm leading-relaxed text-[#57534E] dark:text-[#9BA8B5]"
                  >
                    {selectedOfferings}
                  </p>

                  <button
                    type="button"
                    onClick={handleMakerConnectClick}
                    className="min-h-[48px] w-full sm:w-auto px-5 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 ramsa-btn-tactile shrink-0"
                  >
                    {whatsappDigits ? (
                      <>
                        <MessageCircle className="w-4 h-4 shrink-0" />
                        <span>
                          {lang === 'ar'
                            ? 'راسل الحرفي على واتساب للطلب'
                            : 'Message Maker on WhatsApp to Order'}
                        </span>
                      </>
                    ) : (
                      <>
                        {copiedContact ? (
                          <Check className="w-4 h-4 shrink-0" />
                        ) : (
                          <Copy className="w-4 h-4 shrink-0" />
                        )}
                        <span>
                          {copiedContact
                            ? lang === 'ar'
                              ? 'تم نسخ وسيلة التواصل'
                              : 'Contact Copied'
                            : lang === 'ar'
                              ? 'نسخ وسيلة التواصل المباشر'
                              : 'Copy Maker Direct Contact'}
                        </span>
                      </>
                    )}
                  </button>
                </div>

                {whatsappPreviewOpen && whatsappDigits && (
                  <div
                    role="status"
                    className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#1E4632]/35 dark:border-[#266346]/60 p-4 space-y-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                      <span className="font-semibold uppercase tracking-wider text-[#1E4632] dark:text-[#7CD4A6]">
                        {lang === 'ar'
                          ? 'معاينة رسالة الطلب الجاهزة'
                          : 'Pre-Filled WhatsApp Order Preview'}
                      </span>
                    </div>

                    <p className="rounded-lg bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-3 text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]">
                      “{prefilledWhatsappMessage}”
                    </p>

                    <div className="flex flex-wrap items-center gap-2.5">
                      <a
                        href={whatsappUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={() => {
                          onPlayClick();
                        }}
                        className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95"
                      >
                        <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                        <span>{lang === 'ar' ? 'فتح محادثة واتساب' : 'Open WhatsApp Message'}</span>
                      </a>

                      <button
                        type="button"
                        onClick={handleCopyPreview}
                        className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] inline-flex items-center gap-1.5 hover:border-[#9C6631]"
                      >
                        {copiedMsg ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6]" />
                            <span>{lang === 'ar' ? 'تم النسخ' : 'Copied'}</span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5" />
                            <span>{lang === 'ar' ? 'نسخ الرسالة' : 'Copy Message'}</span>
                          </>
                        )}
                      </button>
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-5 flex items-start gap-3">
                <Store className="w-5 h-5 text-[#9C6631] dark:text-[#D4A36A] shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
                    {lang === 'ar'
                      ? 'دليل الحرفيين المعتمدين بانتظار الإضافات الجديدة'
                      : 'Verified Maker Contacts Appear Here'}
                  </p>
                  <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                    {lang === 'ar'
                      ? 'بمجرد اعتماد مشاريع الأسر المنتجة في سجل المجتمع أو خريطة الظفرة، ستظهر هنا للتواصل المباشر. يمكنك الاشتراك أدناه للحصول على تنبيهات الحصاد والمشغولات الموسمية.'
                      : 'Once Al Dhafra family makers are approved in our Google Sheet or live directory, you can select and message them here. You can still opt in below for seasonal harvest and craft alerts.'}
                  </p>
                </div>
              </div>
            )}

            {/* Part 2: Compact "Get Seasonal Harvest / Craft Drop Alerts" Opt-In */}
            <div className="pt-2 border-t border-[#E6E2DC] dark:border-[#24313F] space-y-3">
              {submittedName ? (
                <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#1E4632]/30 dark:border-[#266346]/50 px-4 py-3 flex flex-wrap items-center justify-between gap-2">
                  <div className="inline-flex items-center gap-2 text-xs sm:text-sm font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                    <Check className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? `تم تفعيل تنبيهات المواسم والحرف لـ ${submittedName}.`
                        : `Seasonal harvest & craft drop alerts active for ${submittedName}.`}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setSubmittedName(null);
                      setAlertsExpanded(true);
                    }}
                    className="text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:underline"
                  >
                    {lang === 'ar' ? 'إضافة مشترك آخر' : 'Add another'}
                  </button>
                </div>
              ) : !alertsExpanded ? (
                <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] px-4 py-3">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <Bell className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                    <span className="text-xs sm:text-sm font-medium text-[#1C1917] dark:text-[#EDEAE4]">
                      {lang === 'ar'
                        ? 'هل ترغب في تنبيهات مواسم التمور والمشغولات الجديدة؟'
                        : 'Want updates when fresh Liwa harvests or handmade drops are ready?'}
                    </span>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setAlertsExpanded(true);
                    }}
                    className="min-h-[40px] px-4 py-1.5 rounded-xl border border-[#9C6631] dark:border-[#D4A36A] text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:bg-[#9C6631]/8 transition-colors shrink-0"
                  >
                    {lang === 'ar'
                      ? 'احصل على تنبيهات الحصاد والحرف الموسمية'
                      : 'Get Seasonal Harvest / Craft Drop Alerts'}
                  </button>
                </div>
              ) : (
                <div className="pb-24">
                  <form
                    onSubmit={handleSubmitAlerts}
                    className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3"
                  >
                    <div className="flex items-center justify-between gap-2">
                      <p className="text-xs font-semibold uppercase tracking-wider text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
                        <Bell className="w-3.5 h-3.5" />
                        <span>
                          {lang === 'ar'
                            ? 'تنبيهات الحصاد والحرف الموسمية'
                            : 'Get Seasonal Harvest / Craft Drop Alerts'}
                        </span>
                      </p>
                      <button
                        type="button"
                        onClick={() => {
                          onPlayClick();
                          setAlertsExpanded(false);
                        }}
                        className="text-xs text-[#57534E] dark:text-[#9BA8B5] hover:underline"
                      >
                        {lang === 'ar' ? 'إخفاء' : 'Hide'}
                      </button>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      <input
                        id="ramsa-visitor-name"
                        type="text"
                        value={name}
                        onChange={(e) => setName(e.target.value)}
                        placeholder={lang === 'ar' ? 'الاسم الكامل (مثال: مريم الظاهري)' : 'Full Name (e.g. Mariam Al Dhaheri)'}
                        aria-label={copy.fullName}
                        className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632]"
                      />
                      <input
                        id="ramsa-visitor-contact"
                        type="text"
                        dir={contact.trim().length > 0 && /^[\d+]/.test(contact.trim()) ? 'ltr' : undefined}
                        value={contact}
                        onChange={(e) => setContact(e.target.value)}
                        placeholder={lang === 'ar' ? 'واتساب أو البريد الإلكتروني' : 'WhatsApp or Email (e.g. +971 50...)'}
                        aria-label={copy.contactLabel}
                        className={`w-full min-h-[42px] px-3 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] ${
                          lang === 'ar' && contact.trim().length > 0 && /^[\d+]/.test(contact.trim())
                            ? 'text-right'
                            : ''
                        }`}
                      />
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {INTEREST_OPTIONS.map((interest) => {
                        const active = selectedInterests.includes(interest.en);
                        return (
                          <button
                            key={interest.en}
                            type="button"
                            role="checkbox"
                            aria-checked={active}
                            onClick={() => toggleInterest(interest.en)}
                            className={`min-h-[40px] px-3 py-1.5 rounded-xl border text-start text-xs font-semibold flex items-center gap-2 transition-colors ${
                              active
                                ? 'bg-[#1E4632]/8 dark:bg-[#266346]/20 border-[#1E4632] dark:border-[#266346] text-[#1E4632] dark:text-[#EDEAE4]'
                                : 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5]'
                            }`}
                          >
                            <span
                              className={`w-3.5 h-3.5 rounded flex items-center justify-center shrink-0 border ${
                                active
                                  ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] text-white'
                                  : 'border-[#57534E]/40'
                              }`}
                            >
                              {active && <Check className="w-2.5 h-2.5" />}
                            </span>
                            <span>{lang === 'ar' ? interest.ar : interest.en}</span>
                          </button>
                        );
                      })}
                    </div>

                    <PrivacyConsentCheckbox
                      id="keep-ramsa-privacy-consent"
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
                      <p role="alert" className="text-xs font-medium text-[#7A1C24] dark:text-[#E2858D]">
                        {errorMsg}
                      </p>
                    )}

                    <button
                      type="submit"
                      disabled={submitting || !privacyAgreed}
                      className="min-h-[42px] px-4 py-2 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-50 disabled:cursor-not-allowed cursor-pointer"
                    >
                      <Send className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {submitting
                          ? copy.submittingConnect
                          : lang === 'ar'
                            ? 'تفعيل التنبيهات الموسمية'
                            : 'Get Seasonal Harvest / Craft Drop Alerts'}
                      </span>
                    </button>
                  </form>
                </div>
              )}
            </div>
          </div>
        </div>

        <PrivacyPolicyModal
          isOpen={privacyModalOpen}
          lang={lang}
          onClose={() => setPrivacyModalOpen(false)}
          onPlayClick={onPlayClick}
        />
      </section>
    </ScrollReveal>
  );
};
