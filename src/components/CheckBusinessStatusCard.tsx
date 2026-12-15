import React, { useEffect, useState } from 'react';
import {
  Bookmark,
  Check,
  Clock,
  Copy,
  FileSearch,
  Loader2,
  MapPin,
  Search,
  ShieldCheck,
  Trash2,
  XCircle,
} from 'lucide-react';
import { AL_DHAFRA_TOWN_AR, BUSINESS_CATEGORY_AR } from '../data/heritageData';
import type { Lang } from '../i18n/translations';
import type { BusinessStatusLookupResult, FamilyBusiness } from '../types';
import {
  doesBusinessMatchLookupQuery,
  normalizeCheckStatusBucket,
} from '../utils/businessStatus';
import { lookupMakerSubmissionStatusInFirestore } from '../utils/firestoreDashboard';
import {
  MY_BUSINESS_SUBMISSIONS_KEY,
  loadCachedBusinessSubmissions,
  removeCachedBusinessSubmission,
  type CachedBusinessSubmission,
} from '../utils/localProgress';
import { isNetworkOffline, useOnlineStatus } from '../hooks/useOnlineStatus';
import { SaduTrimDivider } from './SaduTrimDivider';

interface CheckBusinessStatusCardProps {
  lang: Lang;
  businesses: FamilyBusiness[];
  onPlayClick: () => void;
  prefillQuery?: string;
  cachedSubmissions?: CachedBusinessSubmission[];
  onRemoveCachedSubmission?: (submissionId: string) => void;
}

function formatSubmissionTimestamp(iso: string, isAr: boolean): string {
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime()) || date.getTime() <= 0) return '';
    return new Intl.DateTimeFormat(isAr ? 'ar-AE' : 'en-GB', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(date);
  } catch {
    return '';
  }
}

function pickMostAuthoritativeResult(
  candidates: BusinessStatusLookupResult[]
): BusinessStatusLookupResult | null {
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];
  return [...candidates].sort((a, b) => {
    const modA = a.moderatedAt ? new Date(a.moderatedAt).getTime() || 0 : 0;
    const modB = b.moderatedAt ? new Date(b.moderatedAt).getTime() || 0 : 0;
    if (modB !== modA) return modB - modA;
    const crtA = new Date(a.createdAt).getTime() || 0;
    const crtB = new Date(b.createdAt).getTime() || 0;
    return crtB - crtA;
  })[0];
}

export const CheckBusinessStatusCard: React.FC<CheckBusinessStatusCardProps> = ({
  lang,
  businesses,
  onPlayClick,
  prefillQuery,
  cachedSubmissions,
  onRemoveCachedSubmission,
}) => {
  const isAr = lang === 'ar';
  const isOnline = useOnlineStatus();
  const [queryInput, setQueryInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [activeCheckingId, setActiveCheckingId] = useState<string | null>(null);
  const [copiedCachedId, setCopiedCachedId] = useState<string | null>(null);
  const [localCachedSubmissions, setLocalCachedSubmissions] = useState<
    CachedBusinessSubmission[]
  >(() => loadCachedBusinessSubmissions());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [result, setResult] = useState<BusinessStatusLookupResult | null>(null);

  useEffect(() => {
    if (cachedSubmissions) return;
    setLocalCachedSubmissions(loadCachedBusinessSubmissions());
    const handleStorage = (event: StorageEvent) => {
      if (event.key === MY_BUSINESS_SUBMISSIONS_KEY) {
        setLocalCachedSubmissions(loadCachedBusinessSubmissions());
      }
    };
    window.addEventListener('storage', handleStorage);
    return () => window.removeEventListener('storage', handleStorage);
  }, [cachedSubmissions]);

  const effectiveCachedSubmissions = cachedSubmissions ?? localCachedSubmissions;

  const runLookup = async (raw: string) => {
    const cleaned = raw.trim();
    setErrorMsg(null);
    setNotFound(false);

    if (cleaned.length < 3) {
      setResult(null);
      setErrorMsg(
        isAr
          ? 'يرجى إدخال رمز التقديم (مثل RAMSA-XXXX) أو رقم الهاتف المسجل.'
          : 'Please enter your Submission ID (e.g., RAMSA-XXXX) or registered phone number.'
      );
      return;
    }

    const offline = isNetworkOffline() || !isOnline;
    setChecking(true);
    setActiveCheckingId(cleaned.toUpperCase());
    try {
      const [firestoreRes, apiRes] = offline
        ? [null, null]
        : await Promise.all([
            lookupMakerSubmissionStatusInFirestore(cleaned).catch(() => null),
            fetch(`/api/businesses/status?query=${encodeURIComponent(cleaned)}`)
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

      const candidates: BusinessStatusLookupResult[] = [];
      if (firestoreRes) candidates.push(firestoreRes);
      if (apiRes) candidates.push(apiRes);

      if (candidates.length === 0) {
        const localSorted = [...businesses].sort(
          (a, b) =>
            (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0)
        );
        const localMatch = localSorted.find((biz) =>
          doesBusinessMatchLookupQuery(biz, cleaned)
        );
        if (localMatch) {
          const bucket = normalizeCheckStatusBucket(
            localMatch.verificationStatus,
            localMatch.verified
          );
          candidates.push({
            businessName: localMatch.businessName,
            arabicName: localMatch.arabicName,
            familyOwner: localMatch.familyOwner,
            town: localMatch.town,
            category: localMatch.category,
            submissionId: localMatch.submissionId,
            verificationStatus: bucket,
            verified: bucket === 'verified',
            declineNote: localMatch.declineNote,
            createdAt: localMatch.createdAt,
            moderatedAt: localMatch.moderatedAt,
          });
        }
      }

      const resolved = pickMostAuthoritativeResult(candidates);
      if (!resolved) {
        setResult(null);
        if (offline) {
          setNotFound(false);
          setErrorMsg(
            isAr
              ? 'أنت غير متصل بالإنترنت حاليًا — يرجى الاتصال بالإنترنت للتحقق من حالة الطلب المباشرة من الخادم.'
              : 'You are currently offline — please reconnect to check live verification status from the server.'
          );
        } else {
          setNotFound(true);
        }
      } else {
        setResult(resolved);
        setNotFound(false);
      }
    } finally {
      setChecking(false);
      setActiveCheckingId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onPlayClick();
    await runLookup(queryInput);
  };

  const statusMeta = result
    ? result.verificationStatus === 'verified'
      ? {
          badgeLabel: isAr ? 'موثق ومعتمد' : 'Verified',
          badgeClass:
            'bg-[#1E4632]/12 dark:bg-[#7CD4A6]/15 border-[#1E4632]/35 dark:border-[#7CD4A6]/40 text-[#1E4632] dark:text-[#7CD4A6]',
          cardBorder: 'border-[#1E4632]/35 dark:border-[#7CD4A6]/35',
          icon: <ShieldCheck className="w-4 h-4 shrink-0" />,
          message: isAr
            ? 'مشروعكم موثق ومعتمد، وهو متاح الآن للزوار في سوق الظفرة.'
            : 'Your business is verified and live in Al Dhafra Souq.',
        }
      : result.verificationStatus === 'declined'
        ? {
            badgeLabel: isAr ? 'مرفوض' : 'Declined',
            badgeClass:
              'bg-[#7A1C24]/10 dark:bg-[#E2858D]/15 border-[#7A1C24]/35 dark:border-[#E2858D]/40 text-[#7A1C24] dark:text-[#FCA5A5]',
            cardBorder: 'border-[#7A1C24]/35 dark:border-[#E2858D]/35',
            icon: <XCircle className="w-4 h-4 shrink-0" />,
            message: isAr
              ? 'تم رفض طلبكم — يمكنكم تحديث تفاصيل المشروع وإعادة التقديم مجددًا.'
              : 'Your submission was declined — feel free to update your details and submit again.',
          }
        : {
            badgeLabel: isAr ? 'قيد المراجعة والتحقق' : 'Pending Verification',
            badgeClass:
              'bg-[#D97706]/12 dark:bg-[#F59E0B]/15 border-[#D97706]/35 dark:border-[#F59E0B]/40 text-[#B45309] dark:text-[#FBBF24]',
            cardBorder: 'border-[#D97706]/35 dark:border-[#F59E0B]/35',
            icon: <Clock className="w-4 h-4 shrink-0" />,
            message: isAr
              ? 'طلبكم قيد المراجعة حاليًا من قِبل فريق رمسة.'
              : 'Your submission is currently under review by our team.',
          }
    : null;

  const hasPrefillInCache =
    Boolean(prefillQuery) &&
    effectiveCachedSubmissions.some(
      (item) => item.submissionId === prefillQuery?.trim().toUpperCase()
    );

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      className="relative overflow-hidden rounded-2xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F]"
    >
      <div className="p-5 sm:p-6 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
              <FileSearch className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isAr ? 'متابعة حالة طلب المشروع' : 'CHECK BUSINESS SUBMISSION STATUS'}
              </span>
            </p>
            <h3 className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
              {isAr ? 'تحقق من حالة طلب مشروعك في سوق الظفرة' : 'Check Business Submission Status'}
            </h3>
            <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] max-w-2xl">
              {isAr
                ? 'أدخل رمز التقديم المرجعي (مثل RAMSA-XXXX) أو رقم الهاتف المسجل في الطلب لمتابعة حالة المراجعة مباشرة.'
                : 'Enter your Submission ID (e.g., RAMSA-XXXX) or registered phone number to view your live verification status.'}
            </p>
          </div>

          {prefillQuery && !hasPrefillInCache && (
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setQueryInput(prefillQuery);
                void runLookup(prefillQuery);
              }}
              className="shrink-0 min-h-[36px] px-3 py-1.5 rounded-xl border border-[#9C6631]/40 dark:border-[#D4A36A]/45 bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:border-[#7A1C24] cursor-pointer"
            >
              {isAr ? `تحقق من ${prefillQuery}` : `Check ${prefillQuery}`}
            </button>
          )}
        </div>

        {effectiveCachedSubmissions.length > 0 && (
          <div
            aria-label={isAr ? 'رموز طلباتك المحفوظة' : 'Your Saved Submission IDs'}
            className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3.5 sm:p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <p className="text-[11px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
                <Bookmark className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isAr ? 'رموز طلباتك المحفوظة على هذا الجهاز' : 'Your Saved Submission IDs'}
                </span>
              </p>
              <span className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                {isAr
                  ? 'تبقى محفوظة لمتابعة طلبك في أي وقت'
                  : 'Saved on this device for quick status lookup'}
              </span>
            </div>

            <div className="space-y-2">
              {effectiveCachedSubmissions.map((item) => {
                const formattedTime = formatSubmissionTimestamp(item.submittedAt, isAr);
                const isCopied = copiedCachedId === item.submissionId;
                const isCheckingThis =
                  checking && activeCheckingId === item.submissionId;
                const displayBizName = isAr
                  ? item.arabicName || item.businessName
                  : item.businessName;

                return (
                  <div
                    key={item.submissionId}
                    className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] px-3.5 py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2.5"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                          {displayBizName}
                        </span>
                        <code
                          dir="ltr"
                          className="font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-[#7A1C24] dark:text-[#E2858D] tracking-wide"
                        >
                          {item.submissionId}
                        </code>
                      </div>
                      {formattedTime && (
                        <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                          {isAr ? `تاريخ الإرسال: ${formattedTime}` : `Submitted ${formattedTime}`}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 shrink-0">
                      <button
                        type="button"
                        onClick={() => {
                          onPlayClick();
                          navigator.clipboard?.writeText(item.submissionId).catch(() => {});
                          setCopiedCachedId(item.submissionId);
                          window.setTimeout(() => {
                            setCopiedCachedId((curr) =>
                              curr === item.submissionId ? null : curr
                            );
                          }, 2200);
                        }}
                        className="ramsa-btn-tactile min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#9C6631] dark:hover:border-[#D4A36A] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] inline-flex items-center gap-1.5 cursor-pointer"
                      >
                        {isCopied ? (
                          <>
                            <Check className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                            <span className="text-[#1E4632] dark:text-[#7CD4A6]">
                              {isAr ? 'تم النسخ!' : 'Copied!'}
                            </span>
                          </>
                        ) : (
                          <>
                            <Copy className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                            <span>{isAr ? 'نسخ الرمز' : 'Copy ID'}</span>
                          </>
                        )}
                      </button>

                      <button
                        type="button"
                        disabled={checking}
                        onClick={() => {
                          onPlayClick();
                          setQueryInput(item.submissionId);
                          void runLookup(item.submissionId);
                        }}
                        className="ramsa-btn-tactile min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                      >
                        {isCheckingThis ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <Search className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{isAr ? 'فحص الحالة' : 'Check Status'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          onPlayClick();
                          setCopiedCachedId((curr) =>
                            curr === item.submissionId ? null : curr
                          );
                          if (onRemoveCachedSubmission) {
                            onRemoveCachedSubmission(item.submissionId);
                          } else {
                            setLocalCachedSubmissions(
                              removeCachedBusinessSubmission(item.submissionId)
                            );
                          }
                        }}
                        aria-label={
                          isAr
                            ? `إزالة ${item.submissionId} من القائمة المحفوظة`
                            : `Remove ${item.submissionId} from saved list`
                        }
                        title={
                          isAr ? 'إزالة من هذا الجهاز فقط' : 'Remove from this device'
                        }
                        className="ramsa-btn-tactile min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#7A1C24]/45 dark:hover:border-[#E2858D]/50 hover:bg-[#7A1C24]/5 dark:hover:bg-[#E2858D]/10 text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:text-[#7A1C24] dark:hover:text-[#E2858D] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{isAr ? 'إزالة' : 'Remove'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5">
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-[#57534E] dark:text-[#9BA8B5] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
            <input
              type="text"
              value={queryInput}
              onChange={(e) => {
                setQueryInput(e.target.value);
                if (errorMsg) setErrorMsg(null);
              }}
              placeholder={
                isAr
                  ? 'أدخل رمز التقديم RAMSA-XXXX أو رقم الهاتف...'
                  : 'Enter Submission ID (RAMSA-XXXX) or phone number...'
              }
              aria-label={
                isAr
                  ? 'رمز التقديم أو رقم الهاتف المسجل'
                  : 'Submission ID or registered phone number'
              }
              className="w-full min-h-[44px] ps-10 pe-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#7CD4A6]"
            />
          </div>

          <button
            type="submit"
            disabled={checking}
            className="ramsa-btn-tactile shrink-0 min-h-[44px] px-5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {checking ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Search className="w-4 h-4 shrink-0" />
            )}
            <span>{isAr ? 'فحص الحالة' : 'Check Status'}</span>
          </button>
        </form>

        {errorMsg && (
          <p
            role="alert"
            className="text-xs font-medium text-[#7A1C24] dark:text-[#FCA5A5] bg-[#7A1C24]/8 dark:bg-[#450A0A]/40 border border-[#7A1C24]/25 dark:border-[#7F1D1D] rounded-xl px-3.5 py-2.5"
          >
            {errorMsg}
          </p>
        )}

        {notFound && (
          <div
            role="status"
            className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] px-4 py-3 text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5]"
          >
            {isAr
              ? 'لم يتم العثور على طلب مطابق لهذا الرمز أو رقم الهاتف. تأكد من كتابة الرمز مثل RAMSA-XXXX أو الرقم المسجل عند التقديم.'
              : 'No business submission matched that Submission ID or phone number. Please double-check your RAMSA-XXXX code or registered phone number.'}
          </div>
        )}

        {result && statusMeta && (
          <div
            role="status"
            className={`rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border ${statusMeta.cardBorder} p-4 sm:p-5 space-y-3`}
          >
            <div className="flex flex-wrap items-start justify-between gap-2.5">
              <div className="space-y-0.5 min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <h4 className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                    {isAr ? result.arabicName || result.businessName : result.businessName}
                  </h4>
                  {result.submissionId && (
                    <span
                      dir="ltr"
                      className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-[#9C6631] dark:text-[#D4A36A]"
                    >
                      {result.submissionId}
                    </span>
                  )}
                </div>
                <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  <span>{result.familyOwner}</span>
                  <span aria-hidden="true">·</span>
                  <span>
                    {isAr
                      ? BUSINESS_CATEGORY_AR[result.category] || result.category
                      : result.category}
                  </span>
                  <span aria-hidden="true">·</span>
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="w-3 h-3 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                    <span>{isAr ? AL_DHAFRA_TOWN_AR[result.town] || result.town : result.town}</span>
                  </span>
                </p>
              </div>

              <span
                className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full border text-xs font-bold shrink-0 ${statusMeta.badgeClass}`}
              >
                {statusMeta.icon}
                <span>{statusMeta.badgeLabel}</span>
              </span>
            </div>

            <p className="text-sm font-medium text-[#1C1917] dark:text-[#EDEAE4] leading-relaxed">
              {statusMeta.message}
            </p>

            {result.verificationStatus === 'declined' && result.declineNote && (
              <div className="rounded-lg bg-[#7A1C24]/6 dark:bg-[#450A0A]/35 border border-[#7A1C24]/25 dark:border-[#7F1D1D] px-3.5 py-2.5 text-xs text-[#1C1917] dark:text-[#EDEAE4] space-y-0.5">
                <p className="font-bold uppercase tracking-wider text-[10px] text-[#7A1C24] dark:text-[#FCA5A5]">
                  {isAr ? 'ملاحظة المراجع' : 'MODERATOR NOTE'}
                </p>
                <p className="leading-relaxed">{result.declineNote}</p>
              </div>
            )}
          </div>
        )}
      </div>

      <SaduTrimDivider compact animate={false} />
    </div>
  );
};
