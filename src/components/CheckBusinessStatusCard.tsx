import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  Bookmark,
  Check,
  Clock,
  Copy,
  FileSearch,
  KeyRound,
  Loader2,
  LogIn,
  MapPin,
  Pencil,
  Search,
  ShieldCheck,
  Trash2,
  X,
  XCircle,
} from 'lucide-react';
import { AL_DHAFRA_TOWN_AR, BUSINESS_CATEGORY_AR } from '../data/heritageData';
import type { Lang } from '../i18n/translations';
import type {
  BusinessCategory,
  BusinessContactChannels,
  BusinessProduct,
  BusinessStatusLookupResult,
  FamilyBusiness,
  PendingBusinessUpdate,
} from '../types';
import { hasArabicScript, translateOrTransliterateText } from '../utils/bilingualText';
import {
  doesBusinessMatchLookupQuery,
  isVerifiedFamilyBusiness,
  normalizeCheckStatusBucket,
} from '../utils/businessStatus';
import {
  lookupFullMakerRecordInFirestore,
  lookupMakerSubmissionStatusInFirestore,
} from '../utils/firestoreDashboard';
import {
  MY_BUSINESS_SUBMISSIONS_KEY,
  loadCachedBusinessSubmissions,
  removeCachedBusinessSubmission,
  type CachedBusinessSubmission,
} from '../utils/localProgress';
import { isNetworkOffline, useOnlineStatus } from '../hooks/useOnlineStatus';
import { SaduTrimDivider } from './SaduTrimDivider';

export interface EditableSubmissionPayload {
  submissionId: string;
  businessName: string;
  arabicName?: string;
  familyOwner?: string;
  town?: string;
  category?: BusinessCategory;
  offerings?: string;
  products?: BusinessProduct[];
  contact?: string;
  contactChannels?: BusinessContactChannels;
  isCurrentlyApproved?: boolean;
  hasPendingUpdate?: boolean;
  pendingUpdate?: PendingBusinessUpdate;
}

interface CheckBusinessStatusCardProps {
  lang: Lang;
  businesses: FamilyBusiness[];
  onPlayClick: () => void;
  prefillQuery?: string;
  cachedSubmissions?: CachedBusinessSubmission[];
  onRemoveCachedSubmission?: (submissionId: string) => void;
  onEditSubmission?: (payload: EditableSubmissionPayload) => void;
  onDeleteBusiness?: (
    submissionId: string,
    businessInfo?: { businessName?: string; contact?: string }
  ) => Promise<void>;
  activeSellerSubmissionId?: string | null;
  onRequestSellerSignIn?: (submissionId?: string) => void;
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

function getLookupResultRecencyMs(
  res: Pick<BusinessStatusLookupResult, 'updatedAt' | 'moderatedAt' | 'createdAt'>
): number {
  const updMs = res.updatedAt ? new Date(res.updatedAt).getTime() || 0 : 0;
  const modMs = res.moderatedAt ? new Date(res.moderatedAt).getTime() || 0 : 0;
  const crtMs = new Date(res.createdAt).getTime() || 0;
  return Math.max(updMs, modMs, crtMs);
}

function pickMostAuthoritativeResult(
  candidates: BusinessStatusLookupResult[]
): BusinessStatusLookupResult | null {
  if (candidates.length === 0) return null;
  if (candidates.length === 1) return candidates[0];
  return [...candidates].sort((a, b) => {
    const recencyDiff = getLookupResultRecencyMs(b) - getLookupResultRecencyMs(a);
    if (recencyDiff !== 0) return recencyDiff;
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
  onEditSubmission,
  onDeleteBusiness,
  activeSellerSubmissionId,
  onRequestSellerSignIn,
}) => {
  const isAr = lang === 'ar';
  const isOnline = useOnlineStatus();
  const [queryInput, setQueryInput] = useState('');
  const [checking, setChecking] = useState(false);
  const [activeCheckingId, setActiveCheckingId] = useState<string | null>(null);
  const [loadingEditId, setLoadingEditId] = useState<string | null>(null);
  const [copiedCachedId, setCopiedCachedId] = useState<string | null>(null);
  const [localCachedSubmissions, setLocalCachedSubmissions] = useState<
    CachedBusinessSubmission[]
  >(() => loadCachedBusinessSubmissions());
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [notFound, setNotFound] = useState(false);
  const [result, setResult] = useState<BusinessStatusLookupResult | null>(null);
  const [confirmDeleteTarget, setConfirmDeleteTarget] = useState<{
    submissionId: string;
    businessName: string;
    contact?: string;
  } | null>(null);
  const [deletingBusinessId, setDeletingBusinessId] = useState<string | null>(null);
  const [deleteModalError, setDeleteModalError] = useState<string | null>(null);
  const [deleteSuccessMessage, setDeleteSuccessMessage] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmDeleteTarget) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !deletingBusinessId) {
        setConfirmDeleteTarget(null);
        setDeleteModalError(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [confirmDeleteTarget, deletingBusinessId]);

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

  const rawCachedSubmissions: CachedBusinessSubmission[] = cachedSubmissions ?? localCachedSubmissions;
  const effectiveCachedSubmissions = useMemo<CachedBusinessSubmission[]>(() => {
    const archivedSubIds = new Set<string>();
    for (const b of businesses) {
      const raw = b as unknown as Record<string, unknown>;
      if (
        raw.status === 'archived' ||
        raw.verificationStatus === 'archived' ||
        raw.archived === true ||
        raw.deleted === true ||
        raw.isDeleted === true
      ) {
        if (b.submissionId) archivedSubIds.add(b.submissionId.trim().toUpperCase());
      }
    }
    return rawCachedSubmissions.filter(
      (item: CachedBusinessSubmission) => !archivedSubIds.has((item.submissionId || '').trim().toUpperCase())
    );
  }, [rawCachedSubmissions, businesses]);

  // Keep displayed Check Status result synchronized with live business edits & verification updates
  useEffect(() => {
    if (!result) return;
    const lookupKey = (result.submissionId || result.contact || '').trim();
    if (!lookupKey) return;

    const matchingLive = businesses.find((biz) => doesBusinessMatchLookupQuery(biz, lookupKey));
    if (!matchingLive) return;

    const liveBucket = normalizeCheckStatusBucket(
      matchingLive.verificationStatus,
      matchingLive.verified
    );
    const liveRecency = Math.max(
      matchingLive.updatedAt ? new Date(matchingLive.updatedAt).getTime() || 0 : 0,
      matchingLive.moderatedAt ? new Date(matchingLive.moderatedAt).getTime() || 0 : 0,
      new Date(matchingLive.createdAt).getTime() || 0
    );
    const currentRecency = getLookupResultRecencyMs(result);

    const statusChanged =
      liveBucket !== result.verificationStatus ||
      Boolean(matchingLive.verified) !== Boolean(result.verified) ||
      matchingLive.businessName !== result.businessName ||
      matchingLive.arabicName !== result.arabicName ||
      matchingLive.familyOwner !== result.familyOwner ||
      matchingLive.town !== result.town ||
      matchingLive.category !== result.category ||
      matchingLive.offerings !== result.offerings ||
      matchingLive.contact !== result.contact ||
      Boolean(matchingLive.hasPendingUpdate && matchingLive.pendingUpdate) !==
        Boolean(result.hasPendingUpdate);

    if (liveRecency > currentRecency || (liveRecency === currentRecency && statusChanged)) {
      setResult((prev) =>
        prev
          ? {
              ...prev,
              businessName: matchingLive.businessName,
              arabicName: matchingLive.arabicName,
              familyOwner: matchingLive.familyOwner,
              town: matchingLive.town,
              category: matchingLive.category,
              offerings: matchingLive.offerings,
              products: matchingLive.products,
              contact: matchingLive.contact,
              contactChannels: matchingLive.contactChannels,
              submissionId: matchingLive.submissionId || prev.submissionId,
              verificationStatus: liveBucket,
              verified: liveBucket === 'verified',
              hasPendingUpdate: Boolean(
                matchingLive.hasPendingUpdate && matchingLive.pendingUpdate
              ),
              pendingUpdate: matchingLive.pendingUpdate,
              hasPreviousApprovedData: Boolean(matchingLive.previousApprovedData),
              declineNote: matchingLive.declineNote,
              createdAt: matchingLive.createdAt,
              moderatedAt: matchingLive.moderatedAt,
              updatedAt: matchingLive.updatedAt,
            }
          : prev
      );
    }
  }, [businesses, result]);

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
        const localMatch = localSorted.find((biz) => {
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
          return doesBusinessMatchLookupQuery(biz, cleaned);
        });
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
            offerings: localMatch.offerings,
            products: localMatch.products,
            contact: localMatch.contact,
            contactChannels: localMatch.contactChannels,
            submissionId: localMatch.submissionId,
            verificationStatus: bucket,
            verified: bucket === 'verified',
            hasPendingUpdate: Boolean(localMatch.hasPendingUpdate && localMatch.pendingUpdate),
            pendingUpdate: localMatch.pendingUpdate,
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

  const handleLoadAndEdit = async (
    submissionId: string,
    fallbackInfo?: { businessName: string; arabicName?: string }
  ) => {
    if (!onEditSubmission) return;
    onPlayClick();
    const cleanedId = submissionId.trim().toUpperCase();
    setLoadingEditId(cleanedId);
    setErrorMsg(null);
    try {
      const offline = isNetworkOffline() || !isOnline;
      const [fsRecord, apiRes] = offline
        ? [null, null]
        : await Promise.all([
            lookupFullMakerRecordInFirestore(cleanedId).catch(() => null),
            fetch(`/api/businesses/status?query=${encodeURIComponent(cleanedId)}`)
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

      const localMatch = businesses.find((b) => doesBusinessMatchLookupQuery(b, cleanedId));

      const fsRecency = fsRecord
        ? Math.max(
            fsRecord.updatedAt ? new Date(fsRecord.updatedAt).getTime() || 0 : 0,
            fsRecord.moderatedAt ? new Date(fsRecord.moderatedAt).getTime() || 0 : 0,
            new Date(fsRecord.createdAt).getTime() || 0
          )
        : -1;
      const apiRecency = apiRes ? getLookupResultRecencyMs(apiRes) : -1;

      if (fsRecord && fsRecency >= apiRecency) {
        onEditSubmission({
          submissionId: fsRecord.submissionId || cleanedId,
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
        onEditSubmission({
          submissionId: apiRes.submissionId || cleanedId,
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

      if (localMatch) {
        onEditSubmission({
          submissionId: localMatch.submissionId || cleanedId,
          businessName: localMatch.businessName,
          arabicName: localMatch.arabicName,
          familyOwner: localMatch.familyOwner,
          town: localMatch.town,
          category: localMatch.category,
          offerings: localMatch.offerings,
          products: localMatch.products,
          contact: localMatch.contact,
          contactChannels: localMatch.contactChannels,
          isCurrentlyApproved: isVerifiedFamilyBusiness(localMatch),
          hasPendingUpdate: Boolean(localMatch.hasPendingUpdate && localMatch.pendingUpdate),
          pendingUpdate: localMatch.pendingUpdate,
        });
        return;
      }

      if (fallbackInfo) {
        onEditSubmission({
          submissionId: cleanedId,
          businessName: fallbackInfo.businessName,
          arabicName: fallbackInfo.arabicName,
          isCurrentlyApproved: false,
        });
      }
    } finally {
      setLoadingEditId(null);
    }
  };

  const handleOpenDeleteModal = (target: {
    submissionId: string;
    businessName: string;
    contact?: string;
  }) => {
    onPlayClick();
    setDeleteModalError(null);
    setDeleteSuccessMessage(null);
    setConfirmDeleteTarget({
      submissionId: target.submissionId.trim().toUpperCase(),
      businessName: target.businessName,
      contact: target.contact,
    });
  };

  const handleConfirmDeleteBusiness = async () => {
    if (!confirmDeleteTarget || deletingBusinessId) return;
    onPlayClick();
    if (isNetworkOffline() || !isOnline) {
      setDeleteModalError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا — يرجى إعادة الاتصال لحذف المشروع نهائيًا.'
          : 'You are currently offline — please reconnect to permanently delete your business.'
      );
      return;
    }

    const cleanSubId = confirmDeleteTarget.submissionId.trim().toUpperCase();
    setDeletingBusinessId(cleanSubId);
    setDeleteModalError(null);

    try {
      if (onDeleteBusiness) {
        await onDeleteBusiness(cleanSubId, {
          businessName: confirmDeleteTarget.businessName,
          contact: confirmDeleteTarget.contact,
        });
      } else if (onRemoveCachedSubmission) {
        onRemoveCachedSubmission(cleanSubId);
      }

      setLocalCachedSubmissions(removeCachedBusinessSubmission(cleanSubId));
      if (result?.submissionId?.trim().toUpperCase() === cleanSubId) {
        setResult(null);
      }
      if (queryInput.trim().toUpperCase() === cleanSubId) {
        setQueryInput('');
      }
      setConfirmDeleteTarget(null);
      setDeleteSuccessMessage(
        isAr
          ? `تم حذف «${confirmDeleteTarget.businessName}» وجميع سجلاته نهائيًا.`
          : `Permanently deleted "${confirmDeleteTarget.businessName}" and removed all records of it.`
      );
    } catch (err: unknown) {
      const errCode = (err as { code?: string })?.code;
      const errMsg = (err as { message?: string })?.message;
      console.error('[Seller Modal Delete Business Error]', {
        code: errCode,
        message: errMsg,
        submissionId: cleanSubId,
        error: err,
      });
      setDeleteModalError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر حذف المشروع حاليًا. يرجى المحاولة مجددًا.'
            : 'Unable to delete your business right now. Please try again.'
      );
    } finally {
      setDeletingBusinessId(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    onPlayClick();
    setDeleteSuccessMessage(null);
    await runLookup(queryInput);
  };

  const statusMeta = result
    ? result.verificationStatus === 'verified'
      ? result.hasPendingUpdate
        ? {
            badgeLabel: isAr ? 'منشور · التعديل قيد المراجعة' : 'Live · Update Under Review',
            badgeClass:
              'bg-[#D97706]/14 dark:bg-[#F59E0B]/18 border-[#D97706]/40 dark:border-[#F59E0B]/45 text-[#B45309] dark:text-[#FBBF24]',
            cardBorder: 'border-[#1E4632]/40 dark:border-[#7CD4A6]/40',
            icon: <Clock className="w-4 h-4 shrink-0" />,
            message: isAr
              ? 'يبقى مشروعكم المعتمد منشوراً ومتاحاً للزوار في سوق الظفرة بينما يراجع فريقنا التعديلات والمنتجات الجديدة.'
              : 'Your approved listing remains live in Al Dhafra Souq while your proposed edits and new items are reviewed by our team.',
          }
        : {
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
            badgeLabel: result.hasPreviousApprovedData
              ? isAr
                ? 'تعديل قيد المراجعة'
                : 'Edits Pending Verification'
              : isAr
                ? 'قيد المراجعة والتحقق'
                : 'Pending Verification',
            badgeClass:
              'bg-[#D97706]/12 dark:bg-[#F59E0B]/15 border-[#D97706]/35 dark:border-[#F59E0B]/40 text-[#B45309] dark:text-[#FBBF24]',
            cardBorder: 'border-[#D97706]/35 dark:border-[#F59E0B]/35',
            icon: <Clock className="w-4 h-4 shrink-0" />,
            message: result.hasPreviousApprovedData
              ? isAr
                ? 'تعديلات مشروعكم قيد المراجعة حاليًا، وتم إيقاف ظهوره مؤقتًا في سوق الظفرة حتى اعتماد التحديثات.'
                : 'Your updated listing is currently under review by our team and is temporarily paused in Al Dhafra Souq until verified.'
              : isAr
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
      <div className="p-4 sm:p-6 space-y-4 min-w-0">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3 min-w-0">
          <div className="space-y-1 min-w-0">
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
              className="shrink-0 whitespace-nowrap min-h-[36px] px-3 py-1.5 rounded-xl border border-[#9C6631]/40 dark:border-[#D4A36A]/45 bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:border-[#7A1C24] cursor-pointer"
            >
              {isAr ? `تحقق من ${prefillQuery}` : `Check ${prefillQuery}`}
            </button>
          )}
        </div>

        {effectiveCachedSubmissions.length > 0 && (
          <div
            aria-label={isAr ? 'رموز طلباتك المحفوظة' : 'Your Saved Submission IDs'}
            className="overflow-hidden min-w-0 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3.5 sm:p-4 space-y-2.5"
          >
            <div className="flex flex-wrap items-center justify-between gap-2 min-w-0">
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

            <div className="space-y-2 min-w-0">
              {effectiveCachedSubmissions.map((item) => {
                const formattedTime = formatSubmissionTimestamp(item.submittedAt, isAr);
                const isCopied = copiedCachedId === item.submissionId;
                const isCheckingThis =
                  checking && activeCheckingId === item.submissionId;
                const displayBizName = isAr
                  ? item.arabicName ||
                    (hasArabicScript(item.businessName)
                      ? item.businessName
                      : translateOrTransliterateText(item.businessName, 'ar'))
                  : hasArabicScript(item.businessName)
                    ? translateOrTransliterateText(item.businessName, 'en')
                    : item.businessName;

                return (
                  <div
                    key={item.submissionId}
                    className="overflow-hidden min-w-0 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] px-3.5 py-3 flex flex-col lg:flex-row lg:items-start lg:justify-between gap-3"
                  >
                    <div className="min-w-0 flex-1 space-y-1">
                      <div className="flex flex-wrap items-center gap-2 min-w-0">
                        <span className="min-w-0 text-sm font-semibold leading-snug text-[#1C1917] dark:text-[#EDEAE4] break-words">
                          {displayBizName}
                        </span>
                        <code
                          dir="ltr"
                          className="shrink-0 whitespace-nowrap font-mono text-xs font-bold px-2 py-0.5 rounded-md bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-[#7A1C24] dark:text-[#E2858D] tracking-wide"
                        >
                          {item.submissionId}
                        </code>
                      </div>
                      {formattedTime && (
                        <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] break-words">
                          {isAr ? `تاريخ الإرسال: ${formattedTime}` : `Submitted ${formattedTime}`}
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap items-center gap-2 min-w-0 max-w-full lg:justify-end">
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
                        className="ramsa-btn-tactile whitespace-nowrap min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#9C6631] dark:hover:border-[#D4A36A] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] inline-flex items-center gap-1.5 cursor-pointer"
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
                        className="ramsa-btn-tactile whitespace-nowrap min-h-[36px] px-3 py-1.5 rounded-lg bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                      >
                        {isCheckingThis ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                        ) : (
                          <Search className="w-3.5 h-3.5 shrink-0" />
                        )}
                        <span>{isAr ? 'فحص الحالة' : 'Check Status'}</span>
                      </button>

                      {(!onRequestSellerSignIn ||
                        (activeSellerSubmissionId &&
                          activeSellerSubmissionId.trim().toUpperCase() ===
                            item.submissionId.trim().toUpperCase())) ? (
                        <>
                          {onEditSubmission && (
                            <button
                              type="button"
                              disabled={loadingEditId === item.submissionId}
                              onClick={() =>
                                void handleLoadAndEdit(item.submissionId, {
                                  businessName: item.businessName,
                                  arabicName: item.arabicName,
                                })
                              }
                              className="ramsa-btn-tactile whitespace-nowrap min-h-[36px] px-3 py-1.5 rounded-lg border border-[#7A1C24]/40 dark:border-[#E2858D]/45 bg-[#FFFFFF] dark:bg-[#131B24] hover:bg-[#7A1C24]/5 dark:hover:bg-[#E2858D]/10 text-xs font-semibold text-[#7A1C24] dark:text-[#E2858D] inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                            >
                              {loadingEditId === item.submissionId ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              ) : (
                                <Pencil className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>{isAr ? 'تعديل المشروع' : 'Edit Listing'}</span>
                            </button>
                          )}

                          {onDeleteBusiness && (
                            <button
                              type="button"
                              disabled={deletingBusinessId === item.submissionId}
                              onClick={() =>
                                handleOpenDeleteModal({
                                  submissionId: item.submissionId,
                                  businessName: displayBizName,
                                })
                              }
                              aria-label={
                                isAr
                                  ? `حذف مشروع ${item.submissionId} نهائيًا`
                                  : `Delete business ${item.submissionId}`
                              }
                              className="ramsa-btn-tactile whitespace-nowrap min-h-[36px] px-3 py-1.5 rounded-lg border border-[#7A1C24]/45 dark:border-[#FCA5A5]/45 bg-[#7A1C24]/6 dark:bg-[#450A0A]/35 hover:bg-[#7A1C24]/14 dark:hover:bg-[#7A1C24]/30 text-xs font-semibold text-[#7A1C24] dark:text-[#FCA5A5] inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{isAr ? 'حذف المشروع' : 'Delete Business'}</span>
                            </button>
                          )}
                        </>
                      ) : (
                        onRequestSellerSignIn && (
                          <button
                            type="button"
                            onClick={() => {
                              onPlayClick();
                              onRequestSellerSignIn(item.submissionId);
                            }}
                            className="ramsa-btn-tactile whitespace-nowrap min-h-[36px] px-3 py-1.5 rounded-lg border border-[#9C6631]/45 dark:border-[#D4A36A]/45 bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#7A1C24] text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5 cursor-pointer"
                          >
                            <KeyRound className="w-3.5 h-3.5 shrink-0" />
                            <span>{isAr ? 'دخول لإدارة المشروع' : 'Sign In to Manage'}</span>
                          </button>
                        )
                      )}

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
                        className="ramsa-btn-tactile whitespace-nowrap min-h-[36px] px-2.5 py-1.5 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#7A1C24]/45 dark:hover:border-[#E2858D]/50 hover:bg-[#7A1C24]/5 dark:hover:bg-[#E2858D]/10 text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:text-[#7A1C24] dark:hover:text-[#E2858D] inline-flex items-center gap-1.5 transition-colors cursor-pointer"
                      >
                        <X className="w-3.5 h-3.5 shrink-0" />
                        <span>{isAr ? 'إخفاء' : 'Remove'}</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="flex flex-col sm:flex-row gap-2.5 min-w-0">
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
              className="w-full min-w-0 min-h-[44px] ps-10 pe-3.5 py-2 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#1E4632] dark:focus:border-[#7CD4A6]"
            />
          </div>

          <button
            type="submit"
            disabled={checking}
            className="ramsa-btn-tactile w-full sm:w-auto shrink-0 whitespace-nowrap min-h-[44px] px-5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer"
          >
            {checking ? (
              <Loader2 className="w-4 h-4 animate-spin shrink-0" />
            ) : (
              <Search className="w-4 h-4 shrink-0" />
            )}
            <span>{isAr ? 'فحص الحالة' : 'Check Status'}</span>
          </button>
        </form>

        {deleteSuccessMessage && (
          <p
            role="status"
            className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#7CD4A6]/12 border border-[#1E4632]/30 dark:border-[#7CD4A6]/35 rounded-xl px-3.5 py-2.5 flex items-center justify-between gap-2"
          >
            <span>{deleteSuccessMessage}</span>
            <button
              type="button"
              onClick={() => setDeleteSuccessMessage(null)}
              aria-label={isAr ? 'إغلاق التنبيه' : 'Dismiss notice'}
              className="text-[#1E4632] dark:text-[#7CD4A6] hover:opacity-75 cursor-pointer"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </p>
        )}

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
                  <h4 className="font-editorial text-lg font-bold leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]">
                    {isAr
                      ? result.arabicName ||
                        (hasArabicScript(result.businessName)
                          ? result.businessName
                          : translateOrTransliterateText(result.businessName, 'ar'))
                      : hasArabicScript(result.businessName)
                        ? translateOrTransliterateText(result.businessName, 'en')
                        : result.businessName}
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
                <p className="text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5] flex flex-wrap items-center gap-x-2 gap-y-0.5">
                  {result.familyOwner.trim().length > 0 && (
                    <>
                      <span>
                        {isAr
                          ? hasArabicScript(result.familyOwner)
                            ? result.familyOwner
                            : translateOrTransliterateText(result.familyOwner, 'ar')
                          : hasArabicScript(result.familyOwner)
                            ? translateOrTransliterateText(result.familyOwner, 'en')
                            : result.familyOwner}
                      </span>
                      <span aria-hidden="true">·</span>
                    </>
                  )}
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

            {(result.verificationStatus === 'declined' ||
              (result.verificationStatus === 'verified' && !result.hasPendingUpdate)) &&
              result.declineNote && (
                <div className="rounded-lg bg-[#7A1C24]/6 dark:bg-[#450A0A]/35 border border-[#7A1C24]/25 dark:border-[#7F1D1D] px-3.5 py-2.5 text-xs text-[#1C1917] dark:text-[#EDEAE4] space-y-0.5">
                  <p className="font-bold uppercase tracking-wider text-[10px] text-[#7A1C24] dark:text-[#FCA5A5]">
                    {result.verificationStatus === 'verified'
                      ? isAr
                        ? 'ملاحظة على التعديل الأخير'
                        : 'LAST EDIT NOTE'
                      : isAr
                        ? 'ملاحظة المراجع'
                        : 'MODERATOR NOTE'}
                  </p>
                  <p className="leading-relaxed">{result.declineNote}</p>
                </div>
              )}

            {result.submissionId && (onEditSubmission || onDeleteBusiness || onRequestSellerSignIn) && (
              <div className="pt-1 flex flex-wrap items-center justify-end gap-2">
                {!onRequestSellerSignIn ||
                (activeSellerSubmissionId &&
                  activeSellerSubmissionId.trim().toUpperCase() ===
                    result.submissionId.trim().toUpperCase()) ? (
                  <>
                    {onEditSubmission && (
                      <button
                        type="button"
                        onClick={() => {
                          onPlayClick();
                          onEditSubmission({
                            submissionId: result.submissionId!,
                            businessName: result.businessName,
                            arabicName: result.arabicName,
                            familyOwner: result.familyOwner,
                            town: result.town,
                            category: result.category,
                            offerings: result.offerings,
                            products: result.products,
                            contact: result.contact,
                            contactChannels: result.contactChannels,
                            isCurrentlyApproved: result.verificationStatus === 'verified',
                            hasPendingUpdate: result.hasPendingUpdate,
                            pendingUpdate: result.pendingUpdate,
                          });
                        }}
                        className="ramsa-btn-tactile min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#7A1C24] dark:border-[#E2858D] text-[#7A1C24] dark:text-[#E2858D] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#7A1C24]/5 dark:hover:bg-[#E2858D]/10 cursor-pointer"
                      >
                        <Pencil className="w-3.5 h-3.5 shrink-0" />
                        <span>{isAr ? 'تعديل بيانات المشروع' : 'Edit Listing'}</span>
                      </button>
                    )}

                    {onDeleteBusiness && (
                      <button
                        type="button"
                        disabled={deletingBusinessId === result.submissionId}
                        onClick={() =>
                          handleOpenDeleteModal({
                            submissionId: result.submissionId!,
                            businessName: isAr
                              ? result.arabicName || result.businessName
                              : result.businessName,
                            contact: result.contact,
                          })
                        }
                        className="ramsa-btn-tactile min-h-[38px] px-3.5 py-1.5 rounded-xl border border-[#7A1C24]/50 dark:border-[#FCA5A5]/45 bg-[#7A1C24]/8 dark:bg-[#450A0A]/40 text-[#7A1C24] dark:text-[#FCA5A5] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#7A1C24]/15 dark:hover:bg-[#7A1C24]/30 disabled:opacity-60 cursor-pointer"
                      >
                        <Trash2 className="w-3.5 h-3.5 shrink-0" />
                        <span>{isAr ? 'حذف المشروع' : 'Delete Business'}</span>
                      </button>
                    )}
                  </>
                ) : (
                  onRequestSellerSignIn && (
                    <button
                      type="button"
                      onClick={() => {
                        onPlayClick();
                        onRequestSellerSignIn(result.submissionId);
                      }}
                      className="ramsa-btn-tactile min-h-[38px] px-3.5 py-1.5 rounded-xl bg-[#7A1C24] dark:bg-[#9C323D] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 cursor-pointer"
                    >
                      <LogIn className="w-3.5 h-3.5 shrink-0" />
                      <span>
                        {isAr
                          ? 'دخول البائع لتعديل أو حذف المشروع'
                          : 'Seller Sign In to Edit or Delete'}
                      </span>
                    </button>
                  )
                )}
              </div>
            )}
          </div>
        )}
      </div>

      <SaduTrimDivider compact animate={false} />

      {confirmDeleteTarget &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            role="dialog"
            aria-modal="true"
            aria-labelledby="delete-own-business-dialog-title"
            className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-[#1C1917]/65 backdrop-blur-xs"
            onClick={() => {
              if (!deletingBusinessId) {
                setConfirmDeleteTarget(null);
                setDeleteModalError(null);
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
                      id="delete-own-business-dialog-title"
                      className="font-editorial text-lg font-bold text-[#7A1C24] dark:text-[#E2858D]"
                    >
                      {isAr ? 'تأكيد حذف المشروع نهائيًا' : 'Delete Business Permanently'}
                    </h4>
                    <p className="text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                      {confirmDeleteTarget.businessName} ·{' '}
                      <span dir="ltr" className="font-mono text-[#9C6631] dark:text-[#D4A36A]">
                        {confirmDeleteTarget.submissionId}
                      </span>
                    </p>
                  </div>
                </div>

                <p className="text-sm text-[#1C1917] dark:text-[#EDEAE4] leading-relaxed">
                  {isAr
                    ? 'هل أنت متأكد أنك تريد حذف مشروعك؟ سيؤدي هذا إلى إزالة جميع السجلات المرتبطة به.'
                    : 'Are you sure you want to delete your business? This will remove all records of it.'}
                </p>

                {deleteModalError && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-[#7A1C24] dark:text-[#FCA5A5] bg-[#7A1C24]/8 dark:bg-[#450A0A]/40 border border-[#7A1C24]/25 dark:border-[#7F1D1D] rounded-xl px-3 py-2"
                  >
                    {deleteModalError}
                  </p>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={Boolean(deletingBusinessId)}
                    onClick={() => {
                      onPlayClick();
                      setConfirmDeleteTarget(null);
                      setDeleteModalError(null);
                    }}
                    className="ramsa-btn-tactile min-h-[40px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4] disabled:opacity-50 cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(deletingBusinessId)}
                    onClick={() => void handleConfirmDeleteBusiness()}
                    className="ramsa-btn-tactile min-h-[40px] px-4 py-2 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                  >
                    {deletingBusinessId ? (
                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                    ) : (
                      <Trash2 className="w-3.5 h-3.5 shrink-0" />
                    )}
                    <span>
                      {deletingBusinessId
                        ? isAr
                          ? 'جارٍ الحذف...'
                          : 'Deleting...'
                        : isAr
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
    </div>
  );
};
