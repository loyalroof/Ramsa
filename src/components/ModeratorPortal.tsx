import React, { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  Building2,
  Check,
  CheckCircle2,
  ExternalLink,
  Eye,
  EyeOff,
  Flag,
  Globe,
  ImagePlus,
  KeyRound,
  Loader2,
  Lock,
  MapPin,
  MessageCircle,
  MessageSquare,
  Pencil,
  PhoneCall,
  Plus,
  Search,
  ShieldCheck,
  ShieldOff,
  Trash2,
  Users,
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
import type {
  BusinessCategory,
  BusinessContactChannels,
  BusinessProduct,
  DashboardState,
  FamilyBusiness,
  VisitorSignup,
  YouthAmbassador,
  YouthHelpRequest,
  YouthRequestCategory,
  YouthSchoolLevel,
  YouthSubmission,
} from '../types';
import {
  deleteMakerFromFirestore,
  moderateCommunitySignupInFirestore,
  moderateYouthRequestInFirestore,
  moderateYouthSubmissionInFirestore,
  resolveMakerPendingUpdateInFirestore,
  setMakerVerificationStatusInFirestore,
  subscribeToAllMakersForModerator,
  subscribeToAllYouthAmbassadorsForModerator,
  subscribeToCommunityMessagesForModerator,
  subscribeToDashboardCounters,
  subscribeToYouthHelpRequests,
  subscribeToYouthSubmissions,
  terminateYouthAmbassadorByModeratorInFirestore,
  updateMakerDirectlyByModeratorInFirestore,
} from '../utils/firestoreDashboard';
import { renderTextWithLtrPhones } from '../utils/formatPhoneBidi';
import { normalizeCheckStatusBucket } from '../utils/businessStatus';
import {
  compressImageForSouq,
  formatAedPriceDisplay,
  resolveProductDraftsWithImages,
  sanitizeBusinessProducts,
  type ProductRowDraft,
} from '../utils/businessMedia';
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
import { cleanNumericPriceInput } from './FamilyBusinessesSection';
import { isNetworkOffline, useOnlineStatus } from '../hooks/useOnlineStatus';
import { SaduTrimDivider } from './SaduTrimDivider';

type PortalTab = 'submissions' | 'ambassadors' | 'businesses';
type SubmissionFilter = 'all' | 'pending' | 'approved' | 'rejected';
type BusinessFilter = 'all' | 'pending' | 'verified' | 'declined';

interface ModeratorPasscodeModalProps {
  isOpen: boolean;
  lang: Lang;
  onClose: () => void;
  onUnlocked: () => void;
  onPlayClick: () => void;
  onPlayConfirm: () => void;
}

export const ModeratorPasscodeModal: React.FC<ModeratorPasscodeModalProps> = ({
  isOpen,
  lang,
  onClose,
  onUnlocked,
  onPlayClick,
  onPlayConfirm,
}) => {
  const isAr = lang === 'ar';
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [verifying, setVerifying] = useState(false);
  const [localError, setLocalError] = useState(false);
  const verifyingRef = useRef(false);
  const onCloseRef = useRef(onClose);

  useEffect(() => {
    onCloseRef.current = onClose;
  }, [onClose]);

  useEffect(() => {
    if (!isOpen) {
      setLocalError(false);
      setPasscode('');
      setShowPasscode(false);
      setVerifying(false);
      verifyingRef.current = false;
      return;
    }
    setLocalError(false);
  }, [isOpen]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !verifyingRef.current) {
        setLocalError(false);
        onCloseRef.current();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen]);

  if (!isOpen || typeof document === 'undefined') return null;

  const handleClose = () => {
    if (verifyingRef.current) return;
    setLocalError(false);
    onClose();
  };

  const handleSubmit = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e) {
      e.preventDefault();
    }
    if (verifyingRef.current) return;
    onPlayClick();
    setLocalError(false);

    const cleaned = passcode.trim();
    if (!cleaned) {
      setLocalError(true);
      return;
    }

    verifyingRef.current = true;
    setVerifying(true);
    try {
      let isAuthorized = false;
      if (isNetworkOffline()) {
        if (cleaned === 'RAMSA-2026') {
          isAuthorized = true;
        }
      } else {
        try {
          const resp = await fetch('/api/youth-moderator/verify', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ passcode: cleaned }),
          });
          const data = (await resp.json().catch(() => ({}))) as { ok?: boolean; error?: string };
          if (resp.ok && data.ok) {
            isAuthorized = true;
          }
        } catch {
          // Fallback check if server endpoint is unreachable
          if (cleaned === 'RAMSA-2026') {
            isAuthorized = true;
          }
        }
      }

      if (!isAuthorized) {
        setLocalError(true);
        return;
      }

      setPasscode('');
      setLocalError(false);
      onPlayConfirm();
      onUnlocked();
    } catch {
      setLocalError(true);
    } finally {
      verifyingRef.current = false;
      setVerifying(false);
    }
  };

  return createPortal(
    <div
      role="presentation"
      dir={isAr ? 'rtl' : 'ltr'}
      lang={lang}
      onClick={(e) => {
        if (e.target === e.currentTarget && !verifying) {
          handleClose();
        }
      }}
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-black/50 backdrop-blur-xs"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="moderator-gate-title"
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-md rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] shadow-2xl overflow-hidden text-[#1C1917] dark:text-[#f5efe6]"
      >
        <SaduTrimDivider compact animate={false} />

        <div className="p-5 sm:p-6 bg-[#FAF9F6] dark:bg-[#0d0b09] border-b border-[#E6E2DC] dark:border-[#26211c] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-[#7A1C24]/10 dark:bg-[#e56b55]/15 border border-[#7A1C24]/25 dark:border-[#e56b55]/30 flex items-center justify-center shrink-0">
              <KeyRound className="w-5 h-5 text-[#7A1C24] dark:text-[#e56b55]" />
            </div>
            <div>
              <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A]">
                {isAr ? 'إدارة منصة رمسة' : 'RAMSA EDITORIAL STEWARDSHIP'}
              </p>
              <h2
                id="moderator-gate-title"
                className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#f5efe6] mt-0.5"
              >
                {isAr ? 'دخول بوابة المشرف' : 'Moderator Portal Access'}
              </h2>
            </div>
          </div>

          <button
            type="button"
            disabled={verifying}
            onClick={handleClose}
            aria-label={isAr ? 'إغلاق' : 'Close dialog'}
            className="min-h-[36px] min-w-[36px] rounded-lg border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-[#57534E] dark:text-[#b8aea4] hover:border-[#7A1C24] flex items-center justify-center cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} noValidate className="p-5 sm:p-6 space-y-4">
          <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#b8aea4] leading-relaxed">
            {isAr
              ? 'أدخل رمز المشرف المعتمد للوصول إلى مراجعة الرسائل والمشاركات، وإدارة حسابات سفراء الشباب، وتوثيق الأسر المنتجة والحرفيين.'
              : 'Enter the authorized moderator password to review incoming messages and submissions, manage Youth Ambassador accounts, and verify family businesses.'}
          </p>

          <div className="space-y-1.5">
            <label
              htmlFor="ramsa-moderator-modal-passcode"
              className="block text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6]"
            >
              {isAr ? 'كلمة مرور المشرف' : 'Moderator Password'}
            </label>
            <div className="relative">
              <input
                id="ramsa-moderator-modal-passcode"
                name="moderator-access-pin"
                type="text"
                autoComplete="one-time-code"
                data-lpignore="true"
                data-1p-ignore="true"
                style={{ WebkitTextSecurity: showPasscode ? 'none' : 'disc' } as React.CSSProperties}
                autoCapitalize="off"
                autoCorrect="off"
                spellCheck={false}
                autoFocus
                aria-invalid={localError}
                aria-describedby={localError ? 'ramsa-moderator-modal-passcode-error' : undefined}
                value={passcode}
                onChange={(e) => {
                  setPasscode(e.target.value);
                  if (localError) setLocalError(false);
                }}
                placeholder={isAr ? 'أدخل رمز المشرف...' : 'Enter moderator password'}
                className={`w-full min-h-[44px] ps-3.5 pe-10 py-2.5 rounded-xl border bg-[#FAF9F6] dark:bg-[#0d0b09] text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none transition-colors ${
                  showPasscode ? '' : 'text-security-disc'
                } ${
                  localError
                    ? 'border-[#7A1C24] dark:border-[#FCA5A5] ring-1 ring-[#7A1C24]/25 dark:ring-[#FCA5A5]/25 focus:border-[#7A1C24] dark:focus:border-[#FCA5A5]'
                    : 'border-[#E6E2DC] dark:border-[#26211c] focus:border-[#7A1C24] dark:focus:border-[#D4A36A]'
                }`}
              />
              <button
                type="button"
                onClick={() => setShowPasscode((prev) => !prev)}
                aria-label={
                  showPasscode
                    ? isAr
                      ? 'إخفاء رمز المرور'
                      : 'Hide passcode'
                    : isAr
                      ? 'إظهار رمز المرور'
                      : 'Show passcode'
                }
                className="absolute inset-y-0 end-2.5 flex items-center text-[#57534E] dark:text-[#b8aea4] hover:text-[#1C1917] dark:hover:text-[#f5efe6] cursor-pointer"
              >
                {showPasscode ? (
                  <EyeOff className="w-4 h-4" />
                ) : (
                  <Eye className="w-4 h-4" />
                )}
              </button>
            </div>
            {localError && (
              <div
                id="ramsa-moderator-modal-passcode-error"
                role="alert"
                className="flex items-start gap-2 text-xs font-medium text-[#7A1C24] dark:text-[#FCA5A5] bg-[#7A1C24]/10 dark:bg-[#450A0A]/60 border border-[#7A1C24]/40 dark:border-[#FCA5A5]/40 rounded-xl px-3.5 py-2.5 mt-1.5"
              >
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-[#7A1C24] dark:text-[#FCA5A5]" aria-hidden="true" />
                <span>
                  {isAr
                    ? 'كلمة مرور المشرف غير صحيحة. يرجى المحاولة مرة أخرى.'
                    : 'Incorrect moderator password. Please try again.'}
                </span>
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
            <button
              type="button"
              disabled={verifying}
              onClick={handleClose}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-transparent text-xs sm:text-sm font-semibold text-[#57534E] dark:text-[#b8aea4] hover:border-[#9C6631] cursor-pointer"
            >
              {isAr ? 'إلغاء' : 'Cancel'}
            </button>
            <button
              type="submit"
              disabled={verifying}
              onClick={handleSubmit}
              className="ramsa-btn-tactile min-h-[44px] px-5 py-2 rounded-xl bg-[#7A1C24] dark:bg-[#9C323D] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer"
            >
              {verifying ? (
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
              ) : (
                <ShieldCheck className="w-4 h-4 shrink-0" />
              )}
              <span>{isAr ? 'دخول بوابة المشرف' : 'Enter Moderator Portal'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>,
    document.body
  );
};

interface ModeratorPortalProps {
  lang: Lang;
  serverBusinesses: FamilyBusiness[];
  sheetBusinesses: FamilyBusiness[];
  serverSignups: VisitorSignup[];
  dismissedBusinessKeys?: string[];
  onServerDashboardUpdated: (nextDashboard: DashboardState) => void;
  onBusinessResolved?: (
    updatedBusiness: FamilyBusiness,
    previousBusiness?: FamilyBusiness
  ) => void;
  onBusinessDeleted?: (
    firestoreDocId?: string,
    serverBizId?: string,
    businessKey?: string
  ) => void;
  onBackToVisitor: () => void;
  onLockLogout: () => void;
  onPlayClick: () => void;
  onPlayConfirm: () => void;
}

interface UnifiedModerationItem {
  key: string;
  id: string;
  kind: 'submission' | 'request' | 'message';
  filterBucket: 'pending' | 'approved' | 'rejected';
  isFlagged: boolean;
  flagsCount: number;
  authorName: string;
  authorMeta: string;
  categoryLabel: string;
  statusLabel: string;
  contentPreview: string;
  contextExcerpt?: string;
  coinReward?: number;
  coinsAwarded?: boolean;
  createdAt: string;
  source?: 'firestore' | 'server';
}

interface MergedModeratorBusiness {
  key: string;
  business: FamilyBusiness;
  firestoreDocId?: string;
  serverBizId?: string;
  sheetOnly: boolean;
  effectiveStatus: 'verified' | 'pending' | 'declined';
}

interface DynamicMakerTranslation {
  businessName: string;
  familyOwner: string;
  offerings: string;
  town: string;
  products?: string[];
}

function buildModeratorMakerCacheKey(biz: FamilyBusiness, lang: Lang): string {
  const prodsSig = Array.isArray(biz.products) ? biz.products.map((p) => p.name).join('^') : '';
  return `${biz.id}:${lang}:${biz.businessName}|${biz.familyOwner}|${biz.offerings}|${biz.town}|${prodsSig}`;
}

function hasBusinessPendingEdit(
  biz: Pick<FamilyBusiness, 'hasPendingUpdate' | 'pendingUpdate'>
): boolean {
  return Boolean(
    biz.hasPendingUpdate === true ||
      (biz.pendingUpdate != null && typeof biz.pendingUpdate === 'object')
  );
}

function buildModeratorPendingCacheKey(
  bizId: string,
  upd: NonNullable<FamilyBusiness['pendingUpdate']>,
  lang: Lang
): string {
  const prodsSig = Array.isArray(upd.products) ? upd.products.map((p) => p.name).join('^') : '';
  return `${bizId}__pendingUpdate:${lang}:${upd.businessName}|${upd.familyOwner}|${upd.offerings}|${upd.town}|${prodsSig}`;
}

function getRequestCategoryLabel(cat: YouthRequestCategory, isAr: boolean): string {
  switch (cat) {
    case 'craft-info':
      return isAr ? 'استفسار حرفة' : 'Craft Question';
    case 'souq-navigation':
      return isAr ? 'إرشاد السوق' : 'Souq Navigation';
    case 'maker-story':
      return isAr ? 'قصة حرفي' : 'Maker Story';
    default:
      return isAr ? 'إرشاد عام' : 'Souq Help Request';
  }
}

function getSchoolLevelLabel(level: YouthSchoolLevel, isAr: boolean): string {
  switch (level) {
    case 'middle-school':
      return isAr ? 'المرحلة الإعدادية' : 'Middle School';
    case 'high-school':
      return isAr ? 'المرحلة الثانوية' : 'High School';
    case 'university':
      return isAr ? 'المرحلة الجامعية' : 'University';
    default:
      return isAr ? 'شباب المجتمع' : 'Youth Volunteer';
  }
}

function formatShortDate(iso: string, isAr: boolean): string {
  const dt = new Date(iso);
  if (Number.isNaN(dt.getTime())) return isAr ? 'حديثًا' : 'Recently';
  return dt.toLocaleDateString(isAr ? 'ar-AE' : 'en-US', {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export const ModeratorPortal: React.FC<ModeratorPortalProps> = ({
  lang,
  serverBusinesses,
  sheetBusinesses,
  serverSignups,
  dismissedBusinessKeys = [],
  onServerDashboardUpdated,
  onBusinessResolved,
  onBusinessDeleted,
  onBackToVisitor,
  onLockLogout,
  onPlayClick,
  onPlayConfirm,
}) => {
  const isAr = lang === 'ar';
  const isOnline = useOnlineStatus();
  const [activeTab, setActiveTab] = useState<PortalTab>('submissions');
  const [submissionFilter, setSubmissionFilter] = useState<SubmissionFilter>('pending');
  const [businessFilter, setBusinessFilter] = useState<BusinessFilter>('all');
  const [ambassadorSearch, setAmbassadorSearch] = useState('');
  const [businessSearch, setBusinessSearch] = useState('');

  // Live Firestore collections
  const [submissions, setSubmissions] = useState<YouthSubmission[]>([]);
  const [requests, setRequests] = useState<YouthHelpRequest[]>([]);
  const [firestoreMessages, setFirestoreMessages] = useState<VisitorSignup[]>([]);
  const [ambassadors, setAmbassadors] = useState<YouthAmbassador[]>([]);
  const [ambassadorsSnapshotOk, setAmbassadorsSnapshotOk] = useState(false);
  const [firestoreMakers, setFirestoreMakers] = useState<FamilyBusiness[]>([]);
  const [localDeletedKeys, setLocalDeletedKeys] = useState<string[]>([]);
  const [supersededSheetKeys, setSupersededSheetKeys] = useState<string[]>([]);
  const [supersededSheetSubIds, setSupersededSheetSubIds] = useState<string[]>([]);
  const [registeredCountMetric, setRegisteredCountMetric] = useState<number | null>(null);

  // Action & feedback states
  const [busyItemId, setBusyItemId] = useState<string | null>(null);
  const [actionBanner, setActionBanner] = useState<{
    tone: 'success' | 'error';
    text: string;
  } | null>(null);
  const [confirmTerminateAmbassador, setConfirmTerminateAmbassador] =
    useState<YouthAmbassador | null>(null);
  const [terminatingId, setTerminatingId] = useState<string | null>(null);
  const [confirmDeleteBusinessKey, setConfirmDeleteBusinessKey] = useState<string | null>(null);
  const [deletingBusinessKey, setDeletingBusinessKey] = useState<string | null>(null);
  const [declineNotesByKey, setDeclineNotesByKey] = useState<Record<string, string>>({});
  const [dynamicTranslations, setDynamicTranslations] = useState<
    Record<string, DynamicMakerTranslation>
  >({});
  const attemptedTranslationKeysRef = useRef<Set<string>>(new Set());
  const inFlightTranslationKeysRef = useRef<Set<string>>(new Set());

  // Direct moderator "Edit Listing" modal state
  const [editingEntry, setEditingEntry] = useState<MergedModeratorBusiness | null>(null);
  const [editBusinessName, setEditBusinessName] = useState('');
  const [editArabicName, setEditArabicName] = useState('');
  const [editFamilyOwner, setEditFamilyOwner] = useState('');
  const [editTown, setEditTown] = useState<string>(AL_DHAFRA_TOWNS[0]);
  const [editCategory, setEditCategory] = useState<BusinessCategory>(BUSINESS_CATEGORIES[0]);
  const [editOfferings, setEditOfferings] = useState('');
  const [editSelectedChannels, setEditSelectedChannels] = useState<{
    phone: boolean;
    whatsapp: boolean;
    website: boolean;
  }>({ phone: false, whatsapp: false, website: false });
  const [editPhoneInput, setEditPhoneInput] = useState('');
  const [editWhatsappInput, setEditWhatsappInput] = useState('');
  const [editWebsiteInput, setEditWebsiteInput] = useState('');
  const [editProductRows, setEditProductRows] = useState<ProductRowDraft[]>([
    { name: '', price: '' },
  ]);
  const [editPhotos, setEditPhotos] = useState<string[]>([]);
  const [editHasPhotosField, setEditHasPhotosField] = useState(false);
  const [editCompressingRowIdx, setEditCompressingRowIdx] = useState<number | null>(null);
  const [editSaving, setEditSaving] = useState(false);
  const [editError, setEditError] = useState<string | null>(null);

  useEffect(() => {
    if (!actionBanner) return;
    const timer = window.setTimeout(() => {
      setActionBanner(null);
    }, 4500);
    return () => window.clearTimeout(timer);
  }, [actionBanner]);

  useEffect(() => {
    if (!isOnline || isNetworkOffline()) return;
    const unsubSubs = subscribeToYouthSubmissions(setSubmissions);
    const unsubReqs = subscribeToYouthHelpRequests(setRequests);
    const unsubMsgs = subscribeToCommunityMessagesForModerator(setFirestoreMessages);
    const unsubAmbs = subscribeToAllYouthAmbassadorsForModerator(
      setAmbassadors,
      setAmbassadorsSnapshotOk
    );
    const unsubMakers = subscribeToAllMakersForModerator(setFirestoreMakers);
    const unsubCounters = subscribeToDashboardCounters((c) => {
      setRegisteredCountMetric(c.registeredAmbassadors ?? null);
    });

    return () => {
      unsubSubs();
      unsubReqs();
      unsubMsgs();
      unsubAmbs();
      unsubMakers();
      unsubCounters();
    };
  }, [isOnline]);

  // Merge incoming community messages from Firestore + local server store (deduped by name|contact|createdAt day)
  const mergedCommunityMessages = useMemo(() => {
    const seen = new Set<string>();
    const list: Array<VisitorSignup & { source: 'firestore' | 'server' }> = [];

    for (const msg of firestoreMessages) {
      const key = `${msg.name.trim().toLowerCase()}|${msg.contact.trim().toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ ...msg, source: 'firestore' });
      }
    }
    for (const msg of serverSignups) {
      const key = `${msg.name.trim().toLowerCase()}|${msg.contact.trim().toLowerCase()}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({ ...msg, source: 'server' });
      }
    }
    return list;
  }, [firestoreMessages, serverSignups]);

  // Unified items for Section 1 (Review Messages & Submissions)
  const unifiedModerationItems = useMemo<UnifiedModerationItem[]>(() => {
    const items: UnifiedModerationItem[] = [];

    for (const sub of submissions) {
      const isFlagged = sub.status === 'flagged' || sub.flagsCount > 0;
      const filterBucket: 'pending' | 'approved' | 'rejected' =
        sub.status === 'approved'
          ? 'approved'
          : sub.status === 'rejected'
            ? 'rejected'
            : 'pending';

      const typeLabel =
        sub.submissionType === 'request-response'
          ? isAr
            ? 'إجابة سفير على زائر'
            : 'Ambassador Visitor Reply'
          : sub.submissionType === 'verified-tip'
            ? isAr
              ? 'معلومة موثقة'
              : 'Ambassador Verified Tip'
            : isAr
              ? `دليل حرفة${sub.craftId ? ` · ${sub.craftId}` : ''}`
              : `Ambassador Guide${sub.craftId ? ` · ${sub.craftId}` : ''}`;

      const statusLabel = isFlagged
        ? isAr
          ? `مُبلّغ عنه (${sub.flagsCount})`
          : `Flagged (${sub.flagsCount})`
        : filterBucket === 'approved'
          ? isAr
            ? 'معتمد'
            : 'Approved'
          : filterBucket === 'rejected'
            ? isAr
              ? 'مرفوض'
              : 'Rejected'
            : isAr
              ? 'بانتظار المراجعة'
              : 'Pending Review';

      items.push({
        key: `sub-${sub.id}`,
        id: sub.id,
        kind: 'submission',
        filterBucket,
        isFlagged,
        flagsCount: sub.flagsCount,
        authorName: sub.ambassadorName,
        authorMeta: `${sub.ambassadorId} · ${sub.weekKey}`,
        categoryLabel: typeLabel,
        statusLabel,
        contentPreview: sub.responseText,
        contextExcerpt: sub.requestExcerpt,
        coinReward: sub.coinReward,
        coinsAwarded: sub.coinsAwarded,
        createdAt: sub.createdAt,
      });
    }

    for (const req of requests) {
      const isFlagged = req.status === 'flagged' || req.flagsCount > 0;
      const filterBucket: 'pending' | 'approved' | 'rejected' =
        req.status === 'open' || req.status === 'answered'
          ? 'approved'
          : req.status === 'rejected'
            ? 'rejected'
            : 'pending';

      const statusLabel = isFlagged
        ? isAr
          ? `مُبلّغ عنه (${req.flagsCount})`
          : `Flagged (${req.flagsCount})`
        : filterBucket === 'approved'
          ? isAr
            ? 'معتمد'
            : 'Approved'
          : filterBucket === 'rejected'
            ? isAr
              ? 'مرفوض'
              : 'Rejected'
            : isAr
              ? 'بانتظار المراجعة'
              : 'Pending Review';

      items.push({
        key: `req-${req.id}`,
        id: req.id,
        kind: 'request',
        filterBucket,
        isFlagged,
        flagsCount: req.flagsCount,
        authorName: req.requesterName,
        authorMeta: req.language === 'ar' ? 'استفسار بالعربية' : 'Visitor Inquiry',
        categoryLabel: getRequestCategoryLabel(req.category, isAr),
        statusLabel,
        contentPreview: req.questionText,
        createdAt: req.createdAt,
      });
    }

    for (const msg of mergedCommunityMessages) {
      const modStatus = msg.moderationStatus ?? 'pending';
      const filterBucket: 'pending' | 'approved' | 'rejected' =
        modStatus === 'approved'
          ? 'approved'
          : modStatus === 'rejected'
            ? 'rejected'
            : 'pending';

      const statusLabel =
        filterBucket === 'approved'
          ? isAr
            ? 'معتمد'
            : 'Approved'
          : filterBucket === 'rejected'
            ? isAr
              ? 'مرفوض'
              : 'Rejected'
            : isAr
              ? 'رسالة واردة'
              : 'Pending Review';

      items.push({
        key: `msg-${msg.id}`,
        id: msg.id,
        kind: 'message',
        filterBucket,
        isFlagged: false,
        flagsCount: 0,
        authorName: msg.name,
        authorMeta: msg.contact,
        categoryLabel: isAr ? 'رسالة تواصل الزائر' : 'Incoming Visitor Message',
        statusLabel,
        contentPreview:
          msg.interests.length > 0
            ? msg.interests.join(' · ')
            : isAr
              ? 'طلب تواصل ومشاركة تراثية'
              : 'Community connection message',
        contextExcerpt: msg.sourceCraft
          ? `${isAr ? 'عبر حرفة:' : 'Via craft:'} ${msg.sourceCraft}`
          : undefined,
        createdAt: msg.createdAt,
        source: msg.source,
      });
    }

    return items.sort(
      (a, b) =>
        (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0)
    );
  }, [submissions, requests, mergedCommunityMessages, isAr]);

  const submissionCounts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const item of unifiedModerationItems) {
      if (item.filterBucket === 'pending') pending += 1;
      else if (item.filterBucket === 'approved') approved += 1;
      else rejected += 1;
    }
    return {
      all: unifiedModerationItems.length,
      pending,
      approved,
      rejected,
    };
  }, [unifiedModerationItems]);

  const filteredModerationItems = useMemo(() => {
    if (submissionFilter === 'all') return unifiedModerationItems;
    return unifiedModerationItems.filter((item) => item.filterBucket === submissionFilter);
  }, [unifiedModerationItems, submissionFilter]);

  // Merge businesses across Firestore (all statuses), Server store, and Sheet
  const mergedBusinesses = useMemo<MergedModeratorBusiness[]>(() => {
    const byKey = new Map<string, MergedModeratorBusiness>();
    const bySubId = new Map<string, MergedModeratorBusiness>();
    const deletedSet = new Set([...dismissedBusinessKeys, ...localDeletedKeys]);
    const sheetSuppressKeys = new Set(supersededSheetKeys);
    const sheetSuppressSubIds = new Set(supersededSheetSubIds);

    const getBizRecencyMs = (biz: FamilyBusiness) =>
      Math.max(
        biz.updatedAt ? new Date(biz.updatedAt).getTime() || 0 : 0,
        biz.moderatedAt ? new Date(biz.moderatedAt).getTime() || 0 : 0,
        new Date(biz.createdAt).getTime() || 0
      );

    for (const biz of firestoreMakers) {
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
      if (deletedSet.has(key)) continue;
      if (biz.previousApprovedData) {
        const prevKey = `${biz.previousApprovedData.businessName.trim().toLowerCase()}|${biz.previousApprovedData.contact.trim().toLowerCase()}`;
        if (prevKey !== '|') sheetSuppressKeys.add(prevKey);
      }
      const entry: MergedModeratorBusiness = {
        key,
        business: biz,
        firestoreDocId: biz.id,
        sheetOnly: false,
        effectiveStatus: normalizeCheckStatusBucket(biz.verificationStatus, biz.verified),
      };
      byKey.set(key, entry);
      const subId = biz.submissionId?.trim().toUpperCase();
      if (subId) {
        bySubId.set(subId, entry);
        sheetSuppressSubIds.add(subId);
      }
    }

    for (const biz of serverBusinesses) {
      if (biz.id.startsWith('biz-') === false && biz.id.startsWith('fs-maker-')) continue;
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
      if (deletedSet.has(key)) continue;
      if (biz.previousApprovedData) {
        const prevKey = `${biz.previousApprovedData.businessName.trim().toLowerCase()}|${biz.previousApprovedData.contact.trim().toLowerCase()}`;
        if (prevKey !== '|') sheetSuppressKeys.add(prevKey);
      }
      const subId = biz.submissionId?.trim().toUpperCase();
      const existing = (subId ? bySubId.get(subId) : undefined) || byKey.get(key);
      if (existing) {
        existing.serverBizId = biz.id;
        if (!existing.business.submissionId && biz.submissionId) {
          existing.business = { ...existing.business, submissionId: biz.submissionId };
          if (subId) bySubId.set(subId, existing);
        }

        // If the server store holds a strictly newer record (e.g. a recent edit/resolve), prefer its fields
        if (getBizRecencyMs(biz) > getBizRecencyMs(existing.business)) {
          existing.business = {
            ...existing.business,
            ...biz,
            id: existing.business.id,
            submissionId: biz.submissionId || existing.business.submissionId,
          };
          existing.effectiveStatus = normalizeCheckStatusBucket(
            existing.business.verificationStatus,
            existing.business.verified
          );
        }

        if (
          !existing.business.previousApprovedData &&
          biz.previousApprovedData &&
          existing.effectiveStatus === 'pending'
        ) {
          existing.business = {
            ...existing.business,
            previousApprovedData: biz.previousApprovedData,
          };
        }
        const serverHasPending = hasBusinessPendingEdit(biz);
        const existingHasPending = hasBusinessPendingEdit(existing.business);
        const existingModMs = existing.business.moderatedAt
          ? new Date(existing.business.moderatedAt).getTime() || 0
          : 0;
        const serverPendMs = biz.pendingUpdate?.submittedAt
          ? new Date(biz.pendingUpdate.submittedAt).getTime() || 0
          : 0;
        if (!existingHasPending && serverHasPending && serverPendMs >= existingModMs) {
          existing.business = {
            ...existing.business,
            hasPendingUpdate: true,
            pendingUpdate: biz.pendingUpdate,
          };
        }
      } else {
        const entry: MergedModeratorBusiness = {
          key,
          business: biz,
          serverBizId: biz.id,
          sheetOnly: false,
          effectiveStatus: normalizeCheckStatusBucket(biz.verificationStatus, biz.verified),
        };
        byKey.set(key, entry);
        if (subId) {
          bySubId.set(subId, entry);
          sheetSuppressSubIds.add(subId);
        }
      }
    }

    for (const biz of sheetBusinesses) {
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
      if (deletedSet.has(key) || sheetSuppressKeys.has(key)) continue;
      const subId = biz.submissionId?.trim().toUpperCase();
      if (subId && sheetSuppressSubIds.has(subId)) continue;
      if (!(subId && bySubId.has(subId)) && !byKey.has(key)) {
        const entry: MergedModeratorBusiness = {
          key,
          business: biz,
          sheetOnly: true,
          effectiveStatus: normalizeCheckStatusBucket(biz.verificationStatus, biz.verified),
        };
        byKey.set(key, entry);
        if (subId) bySubId.set(subId, entry);
      }
    }

    return Array.from(byKey.values()).sort((a, b) => {
      const aNeedsReview = a.effectiveStatus === 'pending' || hasBusinessPendingEdit(a.business);
      const bNeedsReview = b.effectiveStatus === 'pending' || hasBusinessPendingEdit(b.business);
      if (aNeedsReview !== bNeedsReview) {
        return aNeedsReview ? -1 : 1;
      }
      const aTime =
        (hasBusinessPendingEdit(a.business) && a.business.pendingUpdate?.submittedAt
          ? new Date(a.business.pendingUpdate.submittedAt).getTime()
          : 0) ||
        new Date(a.business.createdAt).getTime() ||
        0;
      const bTime =
        (hasBusinessPendingEdit(b.business) && b.business.pendingUpdate?.submittedAt
          ? new Date(b.business.pendingUpdate.submittedAt).getTime()
          : 0) ||
        new Date(b.business.createdAt).getTime() ||
        0;
      return bTime - aTime;
    });
  }, [
    firestoreMakers,
    serverBusinesses,
    sheetBusinesses,
    dismissedBusinessKeys,
    localDeletedKeys,
    supersededSheetKeys,
    supersededSheetSubIds,
  ]);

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

    for (const entry of mergedBusinesses) {
      const biz = entry.business;
      const cacheKey = buildModeratorMakerCacheKey(biz, lang);

      if (
        !dynamicTranslations[cacheKey] &&
        !attemptedTranslationKeysRef.current.has(cacheKey) &&
        !inFlightTranslationKeysRef.current.has(cacheKey)
      ) {
        const prodNames = Array.isArray(biz.products)
          ? biz.products.map((p) => p.name.trim()).filter(Boolean)
          : [];

        if (lang === 'ar') {
          const hasArName = Boolean(biz.arabicName?.trim() || hasArabicScript(biz.businessName));
          const hasArOwner =
            !biz.familyOwner.trim() ||
            Boolean(biz.familyOwnerAr?.trim() || hasArabicScript(biz.familyOwner));
          const hasArOfferings = Boolean(biz.offeringsAr?.trim() || hasArabicScript(biz.offerings));
          const hasArTown = Boolean(AL_DHAFRA_TOWN_AR[biz.town] || hasArabicScript(biz.town));
          const hasArProducts =
            prodNames.length === 0 ||
            (biz.products || [])
              .filter((p) => p && p.name.trim().length > 0)
              .every((p) => Boolean(p.nameAr?.trim()) || hasArabicScript(p.name));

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
          const hasEnName = Boolean(biz.businessNameEn?.trim() || !hasArabicScript(biz.businessName));
          const hasEnOwner =
            !biz.familyOwner.trim() ||
            Boolean(biz.familyOwnerEn?.trim() || !hasArabicScript(biz.familyOwner));
          const hasEnOfferings = Boolean(biz.offeringsEn?.trim() || !hasArabicScript(biz.offerings));
          const hasEnTown = Boolean(AL_DHAFRA_TOWN_AR[biz.town] || !hasArabicScript(biz.town));
          const hasEnProducts =
            prodNames.length === 0 ||
            (biz.products || [])
              .filter((p) => p && p.name.trim().length > 0)
              .every((p) => Boolean(p.nameEn?.trim()) || !hasArabicScript(p.name));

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

      if (hasBusinessPendingEdit(biz) && biz.pendingUpdate) {
        const upd = biz.pendingUpdate;
        const updCacheKey = buildModeratorPendingCacheKey(biz.id, upd, lang);

        if (
          !dynamicTranslations[updCacheKey] &&
          !attemptedTranslationKeysRef.current.has(updCacheKey) &&
          !inFlightTranslationKeysRef.current.has(updCacheKey)
        ) {
          const updProdNames = Array.isArray(upd.products)
            ? upd.products.map((p) => p.name.trim()).filter(Boolean)
            : [];

          if (lang === 'ar') {
            const hasArName = Boolean(upd.arabicName?.trim() || hasArabicScript(upd.businessName));
            const hasArOwner = !upd.familyOwner.trim() || hasArabicScript(upd.familyOwner);
            const hasArOfferings = hasArabicScript(upd.offerings);
            const hasArTown = Boolean(AL_DHAFRA_TOWN_AR[upd.town] || hasArabicScript(upd.town));
            const hasArProducts =
              updProdNames.length === 0 ||
              (upd.products || [])
                .filter((p) => p && p.name.trim().length > 0)
                .every((p) => Boolean(p.nameAr?.trim()) || hasArabicScript(p.name));

            if (!hasArName || !hasArOwner || !hasArOfferings || !hasArTown || !hasArProducts) {
              itemsToTranslate.push({
                id: `${biz.id}__pendingUpdate`,
                cacheKey: updCacheKey,
                businessName: upd.businessName,
                familyOwner: upd.familyOwner,
                offerings: upd.offerings,
                town: upd.town,
                products: updProdNames,
              });
            }
          } else {
            const hasEnName = !hasArabicScript(upd.businessName);
            const hasEnOwner = !upd.familyOwner.trim() || !hasArabicScript(upd.familyOwner);
            const hasEnOfferings = !hasArabicScript(upd.offerings);
            const hasEnTown = Boolean(AL_DHAFRA_TOWN_AR[upd.town] || !hasArabicScript(upd.town));
            const hasEnProducts =
              updProdNames.length === 0 ||
              (upd.products || [])
                .filter((p) => p && p.name.trim().length > 0)
                .every((p) => Boolean(p.nameEn?.trim()) || !hasArabicScript(p.name));

            if (!hasEnName || !hasEnOwner || !hasEnOfferings || !hasEnTown || !hasEnProducts) {
              itemsToTranslate.push({
                id: `${biz.id}__pendingUpdate`,
                cacheKey: updCacheKey,
                businessName: upd.businessName,
                familyOwner: upd.familyOwner,
                offerings: upd.offerings,
                town: upd.town,
                products: updProdNames,
              });
            }
          }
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
  }, [lang, mergedBusinesses, dynamicTranslations, isOnline]);

  const businessCounts = useMemo(() => {
    let pending = 0;
    let verified = 0;
    let declined = 0;
    for (const entry of mergedBusinesses) {
      const hasPendingEdit = hasBusinessPendingEdit(entry.business);
      if (entry.effectiveStatus === 'verified') {
        verified += 1;
        if (hasPendingEdit) pending += 1;
      } else if (entry.effectiveStatus === 'declined') {
        declined += 1;
        if (hasPendingEdit) pending += 1;
      } else {
        pending += 1;
      }
    }
    return {
      all: mergedBusinesses.length,
      pending,
      verified,
      declined,
    };
  }, [mergedBusinesses]);

  const verifiedBusinessesCount = businessCounts.verified;

  const filteredBusinesses = useMemo(() => {
    const q = businessSearch.trim().toLowerCase();
    return mergedBusinesses.filter((entry) => {
      const hasPendingEdit = hasBusinessPendingEdit(entry.business);

      if (businessFilter === 'pending') {
        if (entry.effectiveStatus !== 'pending' && !hasPendingEdit) return false;
      } else if (businessFilter !== 'all' && entry.effectiveStatus !== businessFilter) {
        return false;
      }
      if (!q) return true;
      const b = entry.business;
      const u = b.pendingUpdate;
      return (
        b.businessName.toLowerCase().includes(q) ||
        (b.arabicName || '').toLowerCase().includes(q) ||
        (b.submissionId || '').toLowerCase().includes(q) ||
        b.familyOwner.toLowerCase().includes(q) ||
        b.town.toLowerCase().includes(q) ||
        b.category.toLowerCase().includes(q) ||
        b.offerings.toLowerCase().includes(q) ||
        b.contact.toLowerCase().includes(q) ||
        (u?.businessName || '').toLowerCase().includes(q) ||
        (u?.arabicName || '').toLowerCase().includes(q) ||
        (u?.familyOwner || '').toLowerCase().includes(q) ||
        (u?.town || '').toLowerCase().includes(q) ||
        (u?.category || '').toLowerCase().includes(q) ||
        (u?.offerings || '').toLowerCase().includes(q) ||
        (u?.contact || '').toLowerCase().includes(q)
      );
    });
  }, [mergedBusinesses, businessFilter, businessSearch]);

  const filteredAmbassadors = useMemo(() => {
    const q = ambassadorSearch.trim().toLowerCase();
    if (!q) return ambassadors;
    return ambassadors.filter(
      (amb) =>
        amb.displayName.toLowerCase().includes(q) ||
        amb.ambassadorId.toLowerCase().includes(q) ||
        getSchoolLevelLabel(amb.schoolLevel, isAr).toLowerCase().includes(q) ||
        getSchoolLevelLabel(amb.schoolLevel, !isAr).toLowerCase().includes(q)
    );
  }, [ambassadors, ambassadorSearch, isAr]);

  const activeAmbassadorsDisplayCount = ambassadorsSnapshotOk
    ? ambassadors.length
    : registeredCountMetric !== null
      ? Math.max(ambassadors.length, registeredCountMetric)
      : ambassadors.length;

  const handleModerateUnifiedItem = async (
    item: UnifiedModerationItem,
    action: 'approve' | 'reject' | 'dismiss-flag'
  ) => {
    if (busyItemId) return;
    onPlayClick();
    if (isNetworkOffline() || !isOnline) {
      setActionBanner({
        tone: 'error',
        text: isAr
          ? 'أنت غير متصل بالإنترنت حاليًا — يرجى الاتصال لتنفيذ إجراءات الإشراف المباشرة.'
          : 'You are currently offline — please reconnect to perform live moderation actions.',
      });
      return;
    }
    setBusyItemId(item.key);
    setActionBanner(null);

    try {
      if (item.kind === 'submission') {
        const res = await moderateYouthSubmissionInFirestore({
          submissionId: item.id,
          action,
        });
        if (res.ok) {
          onPlayConfirm();
          setActionBanner({
            tone: 'success',
            text:
              action === 'approve'
                ? isAr
                  ? `تم اعتماد المشاركة${res.coinsAwardedNow > 0 ? ` وإضافة +${res.coinsAwardedNow} عملة رمسة للسفير` : ''}.`
                  : `Submission approved${res.coinsAwardedNow > 0 ? ` and awarded +${res.coinsAwardedNow} Ramsa Coins` : ''}.`
                : action === 'reject'
                  ? isAr
                    ? 'تم رفض المشاركة.'
                    : 'Submission rejected.'
                  : isAr
                    ? 'تمت إزالة البلاغ عن المشاركة.'
                    : 'Flag dismissed from submission.',
          });
        } else {
          setActionBanner({
            tone: 'error',
            text: isAr ? 'تعذر تحديث حالة المشاركة.' : 'Unable to update submission status.',
          });
        }
      } else if (item.kind === 'request') {
        const effectiveAction =
          action === 'approve' && item.isFlagged ? 'dismiss-flag' : action;
        const ok = await moderateYouthRequestInFirestore({
          requestId: item.id,
          action: effectiveAction,
        });
        if (ok) {
          onPlayConfirm();
          setActionBanner({
            tone: 'success',
            text:
              action === 'reject'
                ? isAr
                  ? 'تم رفض الاستفسار وإخفاؤه.'
                  : 'Souq help request rejected and hidden.'
                : isAr
                  ? 'تم اعتماد الاستفسار وإعادة نشره.'
                  : 'Souq help request approved and published.',
          });
        } else {
          setActionBanner({
            tone: 'error',
            text: isAr ? 'تعذر تحديث حالة الاستفسار.' : 'Unable to update request status.',
          });
        }
      } else {
        // Community message
        const nextStatus = action === 'reject' ? 'rejected' : 'approved';
        let updatedOk = false;
        if (item.source === 'firestore' || item.id.startsWith('fs-signup-')) {
          updatedOk = await moderateCommunitySignupInFirestore({
            signupId: item.id,
            action: nextStatus === 'approved' ? 'approve' : 'reject',
          });
        } else {
          const resp = await fetch(`/api/signups/${encodeURIComponent(item.id)}/moderate`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ moderationStatus: nextStatus }),
          });
          if (resp.ok) {
            const data = (await resp.json().catch(() => null)) as {
              dashboard?: DashboardState;
            } | null;
            if (data?.dashboard) {
              onServerDashboardUpdated(data.dashboard);
            }
            updatedOk = true;
          }
        }

        if (updatedOk) {
          onPlayConfirm();
          setActionBanner({
            tone: 'success',
            text:
              nextStatus === 'approved'
                ? isAr
                  ? 'تم اعتماد رسالة الزائر.'
                  : 'Visitor message approved.'
                : isAr
                  ? 'تم رفض رسالة الزائر.'
                  : 'Visitor message rejected.',
          });
        } else {
          setActionBanner({
            tone: 'error',
            text: isAr ? 'تعذر تحديث حالة الرسالة.' : 'Unable to update message status.',
          });
        }
      }
    } finally {
      setBusyItemId(null);
    }
  };

  const handleConfirmTerminateAmbassador = async () => {
    if (!confirmTerminateAmbassador || terminatingId) return;
    const target = confirmTerminateAmbassador;
    onPlayClick();
    if (isNetworkOffline() || !isOnline) {
      setActionBanner({
        tone: 'error',
        text: isAr
          ? 'أنت غير متصل بالإنترنت حاليًا — يرجى الاتصال لتنفيذ إنهاء حساب السفير.'
          : 'You are currently offline — please reconnect to terminate an ambassador account.',
      });
      return;
    }
    setTerminatingId(target.ambassadorId);
    setActionBanner(null);

    try {
      const res = await terminateYouthAmbassadorByModeratorInFirestore({
        docId: target.docId,
        ambassadorId: target.ambassadorId,
      });
      if (res.ok) {
        onPlayConfirm();
        setConfirmTerminateAmbassador(null);
        setActionBanner({
          tone: 'success',
          text: isAr
            ? `تم إنهاء حساب السفير ${target.displayName} (${target.ambassadorId}) وتحديث العداد العام.`
            : `Terminated ambassador account ${target.displayName} (${target.ambassadorId}) and updated platform counter.`,
        });
      } else {
        setActionBanner({
          tone: 'error',
          text: isAr
            ? 'تعذر إنهاء حساب السفير حاليًا.'
            : 'Unable to terminate Youth Ambassador account right now.',
        });
      }
    } finally {
      setTerminatingId(null);
    }
  };

  const handleUpdateBusinessStatus = async (
    entry: MergedModeratorBusiness,
    nextStatus: 'verified' | 'declined',
    actionKind: 'approve' | 'decline' | 'revoke'
  ) => {
    if (entry.sheetOnly || busyItemId) return;
    onPlayClick();
    if (isNetworkOffline() || !isOnline) {
      setActionBanner({
        tone: 'error',
        text: isAr
          ? 'أنت غير متصل بالإنترنت حاليًا — يرجى الاتصال لتحديث حالة توثيق المشروع.'
          : 'You are currently offline — please reconnect to update business verification status.',
      });
      return;
    }
    setBusyItemId(entry.key);
    setActionBanner(null);

    const noteText =
      actionKind === 'decline'
        ? (declineNotesByKey[entry.key] || '').trim().slice(0, 280)
        : '';

    try {
      let anySuccess = false;
      if (entry.firestoreDocId || entry.business.submissionId) {
        const ok = await setMakerVerificationStatusInFirestore(
          entry.firestoreDocId || '',
          nextStatus,
          { declineNote: noteText, submissionId: entry.business.submissionId }
        );
        if (ok) anySuccess = true;
      }
      if (entry.serverBizId || entry.business.submissionId) {
        const targetServerId = entry.serverBizId || entry.business.id;
        try {
          const resp = await fetch(
            `/api/businesses/${encodeURIComponent(targetServerId)}/verification`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                verificationStatus: nextStatus,
                ...(entry.business.submissionId
                  ? { submissionId: entry.business.submissionId }
                  : {}),
                ...(noteText ? { declineNote: noteText } : {}),
              }),
            }
          );
          if (resp.ok) {
            const data = (await resp.json().catch(() => null)) as {
              dashboard?: DashboardState;
            } | null;
            if (data?.dashboard) {
              onServerDashboardUpdated(data.dashboard);
            }
            anySuccess = true;
          }
        } catch {
          // Non-blocking if Firestore succeeded
        }
      }

      if (anySuccess) {
        const nowIso = new Date().toISOString();
        const prevApproved =
          actionKind === 'decline' ? entry.business.previousApprovedData : undefined;
        const restoredFromBackup = Boolean(prevApproved);

        const updatedBusiness: FamilyBusiness = prevApproved
          ? {
              ...entry.business,
              businessName: prevApproved.businessName,
              arabicName: prevApproved.arabicName,
              businessNameEn: prevApproved.businessNameEn,
              familyOwner: prevApproved.familyOwner,
              familyOwnerAr: prevApproved.familyOwnerAr,
              familyOwnerEn: prevApproved.familyOwnerEn,
              town: prevApproved.town,
              category: prevApproved.category,
              offerings: prevApproved.offerings,
              offeringsAr: prevApproved.offeringsAr,
              offeringsEn: prevApproved.offeringsEn,
              products: prevApproved.products,
              photos: prevApproved.photos ?? entry.business.photos,
              contact: prevApproved.contact,
              contactChannels: prevApproved.contactChannels,
              language: prevApproved.language || entry.business.language,
              verificationStatus: 'verified',
              verified: true,
              hasPendingUpdate: false,
              pendingUpdate: undefined,
              previousApprovedData: undefined,
              declineNote: noteText || undefined,
              moderatedAt: nowIso,
              updatedAt: nowIso,
            }
          : {
              ...entry.business,
              verificationStatus: nextStatus,
              verified: nextStatus === 'verified',
              hasPendingUpdate: false,
              pendingUpdate: undefined,
              previousApprovedData: undefined,
              declineNote: nextStatus === 'verified' ? undefined : noteText || undefined,
              moderatedAt: nowIso,
              updatedAt: nowIso,
            };

        if (entry.firestoreDocId || updatedBusiness.submissionId) {
          const targetSubId = updatedBusiness.submissionId?.trim().toUpperCase();
          setFirestoreMakers((prev) =>
            prev.map((m) => {
              if (entry.firestoreDocId && m.id === entry.firestoreDocId) return updatedBusiness;
              if (
                targetSubId &&
                m.submissionId &&
                m.submissionId.trim().toUpperCase() === targetSubId
              ) {
                return updatedBusiness;
              }
              return m;
            })
          );
        }
        onBusinessResolved?.(updatedBusiness, entry.business);
        onPlayConfirm();
        if (actionKind === 'decline') {
          setDeclineNotesByKey((prev) => {
            const next = { ...prev };
            delete next[entry.key];
            return next;
          });
        }
        setActionBanner({
          tone: 'success',
          text:
            actionKind === 'approve'
              ? isAr
                ? `تم اعتماد وتوثيق «${updatedBusiness.businessName}» ونشره في دليل سوق الظفرة.`
                : `Verified "${updatedBusiness.businessName}" — now live in the public Al Dhafra Souq directory.`
              : restoredFromBackup
                ? isAr
                  ? `تم رفض التعديلات وإعادة نشر النسخة المعتمدة السابقة لمشروع «${updatedBusiness.businessName}» في سوق الظفرة.`
                  : `Declined edits — restored previous approved listing for "${updatedBusiness.businessName}" in Al Dhafra Souq.`
                : actionKind === 'revoke'
                  ? isAr
                    ? `تم إلغاء توثيق «${entry.business.businessName}» وإخفاؤه من الدليل العام.`
                    : `Revoked verification for "${entry.business.businessName}" and hidden from the public directory.`
                  : isAr
                    ? `تم رفض طلب «${entry.business.businessName}» وإبقاؤه مخفيًا عن الدليل العام.`
                    : `Declined "${entry.business.businessName}".`,
        });
      } else {
        setActionBanner({
          tone: 'error',
          text: isAr
            ? 'تعذر تحديث حالة توثيق المشروع.'
            : 'Unable to update business verification status.',
        });
      }
    } finally {
      setBusyItemId(null);
    }
  };

  const handleResolvePendingUpdate = async (
    entry: MergedModeratorBusiness,
    decision: 'approve' | 'decline'
  ) => {
    if (entry.sheetOnly || busyItemId || !hasBusinessPendingEdit(entry.business)) return;
    onPlayClick();
    if (isNetworkOffline() || !isOnline) {
      setActionBanner({
        tone: 'error',
        text: isAr
          ? 'أنت غير متصل بالإنترنت حاليًا — يرجى الاتصال لمراجعة تعديلات المشروع.'
          : 'You are currently offline — please reconnect to review pending listing updates.',
      });
      return;
    }
    setBusyItemId(entry.key);
    setActionBanner(null);

    const noteText =
      decision === 'decline'
        ? (declineNotesByKey[entry.key] || '').trim().slice(0, 280)
        : '';

    try {
      let anySuccess = false;
      if (entry.firestoreDocId || entry.business.submissionId) {
        const ok = await resolveMakerPendingUpdateInFirestore(
          entry.firestoreDocId || '',
          decision,
          noteText || undefined,
          entry.business.submissionId
        );
        if (ok) anySuccess = true;
      }
      if (entry.serverBizId || entry.business.submissionId) {
        const targetServerId = entry.serverBizId || entry.business.id;
        try {
          const resp = await fetch(
            `/api/businesses/${encodeURIComponent(targetServerId)}/resolve-update`,
            {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                action: decision,
                decision,
                ...(entry.business.submissionId
                  ? { submissionId: entry.business.submissionId }
                  : {}),
                ...(noteText ? { declineNote: noteText } : {}),
              }),
            }
          );
          if (resp.ok) {
            const data = (await resp.json().catch(() => null)) as {
              dashboard?: DashboardState;
            } | null;
            if (data?.dashboard) {
              onServerDashboardUpdated(data.dashboard);
            }
            anySuccess = true;
          }
        } catch {
          // Non-blocking if Firestore already succeeded
        }
      }

      if (anySuccess) {
        const nowIso = new Date().toISOString();
        const upd = entry.business.pendingUpdate;
        const resolvedBusiness: FamilyBusiness =
          decision === 'approve' && upd
            ? {
                ...entry.business,
                businessName: upd.businessName,
                arabicName: upd.arabicName || undefined,
                familyOwner: upd.familyOwner,
                town: upd.town,
                category: upd.category,
                offerings: upd.offerings,
                products: Array.isArray(upd.products) ? upd.products : entry.business.products,
                photos: Array.isArray(upd.photos) ? upd.photos : entry.business.photos,
                contact: upd.contact,
                contactChannels: upd.contactChannels ?? entry.business.contactChannels,
                language: upd.language || entry.business.language,
                businessNameEn: undefined,
                familyOwnerAr: undefined,
                familyOwnerEn: undefined,
                offeringsAr: undefined,
                offeringsEn: undefined,
                verificationStatus: 'verified',
                verified: true,
                hasPendingUpdate: false,
                pendingUpdate: undefined,
                declineNote: undefined,
                moderatedAt: nowIso,
                updatedAt: nowIso,
              }
            : decision === 'approve'
              ? {
                  ...entry.business,
                  verificationStatus: 'verified',
                  verified: true,
                  hasPendingUpdate: false,
                  pendingUpdate: undefined,
                  declineNote: undefined,
                  moderatedAt: nowIso,
                  updatedAt: nowIso,
                }
              : {
                  ...entry.business,
                  verificationStatus: 'verified',
                  verified: true,
                  hasPendingUpdate: false,
                  pendingUpdate: undefined,
                  declineNote: noteText || undefined,
                  moderatedAt: nowIso,
                  updatedAt: nowIso,
                };

        if (entry.firestoreDocId || resolvedBusiness.submissionId) {
          const targetSubId = resolvedBusiness.submissionId?.trim().toUpperCase();
          setFirestoreMakers((prev) =>
            prev.map((m) => {
              if (entry.firestoreDocId && m.id === entry.firestoreDocId) return resolvedBusiness;
              if (
                targetSubId &&
                m.submissionId &&
                m.submissionId.trim().toUpperCase() === targetSubId
              ) {
                return resolvedBusiness;
              }
              return m;
            })
          );
        }
        onBusinessResolved?.(resolvedBusiness, entry.business);

        if (decision === 'decline') {
          setDeclineNotesByKey((prev) => {
            const next = { ...prev };
            delete next[entry.key];
            return next;
          });
        }

        const approvedName = upd?.businessName || entry.business.businessName;
        onPlayConfirm();
        setActionBanner({
          tone: 'success',
          text:
            decision === 'approve'
              ? isAr
                ? `تم اعتماد ونشر التعديلات الجديدة لمشروع «${approvedName}» في سوق الظفرة.`
                : `Approved and published updates for "${approvedName}" in Al Dhafra Souq.`
              : isAr
                ? `تم رفض التعديل المقترح مع الإبقاء على بيانات «${entry.business.businessName}» منشورة كما هي.`
                : `Declined proposed update; existing live listing for "${entry.business.businessName}" remains intact.`,
        });
      } else {
        setActionBanner({
          tone: 'error',
          text: isAr
            ? 'تعذر تنفيذ إجراء مراجعة التعديل.'
            : 'Unable to resolve pending update.',
        });
      }
    } finally {
      setBusyItemId(null);
    }
  };

  useEffect(() => {
    if (!editingEntry) return;
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !editSaving) {
        setEditingEntry(null);
        setEditError(null);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [editingEntry, editSaving]);

  const openEditListingModal = (entry: MergedModeratorBusiness) => {
    if (busyItemId || deletingBusinessKey || editSaving) return;
    onPlayClick();
    const biz = entry.business;
    setEditingEntry(entry);
    setEditBusinessName(biz.businessName || '');
    setEditArabicName(biz.arabicName || '');
    setEditFamilyOwner(biz.familyOwner || '');
    setEditTown(biz.town?.trim() || AL_DHAFRA_TOWNS[0]);
    setEditCategory(biz.category || BUSINESS_CATEGORIES[0]);
    setEditOfferings(biz.offerings || '');

    const resolvedChannels =
      biz.contactChannels && Object.keys(biz.contactChannels).length > 0
        ? biz.contactChannels
        : parseContactChannelsFromLegacyContact(biz.contact || '');

    setEditSelectedChannels({
      phone: Boolean(resolvedChannels.phone),
      whatsapp: Boolean(resolvedChannels.whatsapp),
      website: Boolean(resolvedChannels.website),
    });
    setEditPhoneInput(resolvedChannels.phone || '');
    setEditWhatsappInput(resolvedChannels.whatsapp || '');
    setEditWebsiteInput(resolvedChannels.website || '');

    const loadedProducts: ProductRowDraft[] =
      Array.isArray(biz.products) && biz.products.length > 0
        ? biz.products.map((p) => ({
            name: p.name,
            nameEn: p.nameEn,
            nameAr: p.nameAr,
            price: cleanNumericPriceInput(p.price).replace(/\.$/, ''),
            image: p.image,
          }))
        : [{ name: '', price: '' }];
    setEditProductRows(loadedProducts);

    const existingPhotos = Array.isArray(biz.photos) ? biz.photos.filter(Boolean) : [];
    setEditPhotos(existingPhotos);
    setEditHasPhotosField(Array.isArray(biz.photos));
    setEditError(null);
  };

  const handleToggleEditChannel = (channel: 'phone' | 'whatsapp' | 'website') => {
    onPlayClick();
    setEditSelectedChannels((prev) => ({
      ...prev,
      [channel]: !prev[channel],
    }));
    setEditError(null);
  };

  const handleAddEditProductRow = () => {
    onPlayClick();
    setEditProductRows((prev) => [...prev, { name: '', price: '' }]);
  };

  const handleUpdateEditProductRow = (
    idx: number,
    field: 'name' | 'price',
    value: string
  ) => {
    const sanitizedValue = field === 'price' ? cleanNumericPriceInput(value) : value;
    setEditProductRows((prev) =>
      prev.map((row, rowIdx) => {
        if (rowIdx !== idx) return row;
        if (field === 'name' && row.name !== sanitizedValue) {
          return { ...row, name: sanitizedValue, nameEn: undefined, nameAr: undefined };
        }
        return { ...row, [field]: sanitizedValue };
      })
    );
  };

  const handleRemoveEditProductRow = (idx: number) => {
    onPlayClick();
    setEditProductRows((prev) => {
      if (prev.length <= 1) return [{ name: '', price: '' }];
      return prev.filter((_, rowIdx) => rowIdx !== idx);
    });
  };

  const handleEditProductPhotoSelected = async (
    idx: number,
    e: React.ChangeEvent<HTMLInputElement>
  ) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file || !file.type.startsWith('image/')) return;

    setEditCompressingRowIdx(idx);
    setEditError(null);
    try {
      const compressed = await compressImageForSouq(file, 700, 0.72);
      setEditProductRows((prev) =>
        prev.map((row, rowIdx) =>
          rowIdx === idx
            ? { ...row, image: compressed.dataUrl, pendingPhoto: compressed }
            : row
        )
      );
    } catch {
      setEditError(
        isAr
          ? 'تعذر تجهيز صورة المنتج المحددة. يرجى اختيار صورة بصيغة JPG أو PNG أو WebP.'
          : 'Unable to process the selected product photo. Please try a JPG, PNG, or WebP file.'
      );
    } finally {
      setEditCompressingRowIdx(null);
    }
  };

  const handleRemoveEditProductPhoto = (idx: number) => {
    onPlayClick();
    setEditProductRows((prev) =>
      prev.map((row, rowIdx) =>
        rowIdx === idx ? { ...row, image: undefined, pendingPhoto: undefined } : row
      )
    );
  };

  const handleSaveModeratorBusinessEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingEntry || editSaving) return;
    onPlayClick();
    setEditError(null);

    if (isNetworkOffline() || !isOnline) {
      setEditError(
        isAr
          ? 'أنت غير متصل بالإنترنت حاليًا — يرجى الاتصال لحفظ تعديلات المشروع.'
          : 'You are currently offline — please reconnect to save business listing changes.'
      );
      return;
    }

    const cleanName = editBusinessName.trim();
    const cleanArabicName = editArabicName.trim();
    const cleanOwner = editFamilyOwner.trim();
    const cleanTown = editTown.trim();
    const cleanOfferings = editOfferings.trim();

    if (!cleanName || !cleanTown || !cleanOfferings) {
      setEditError(
        isAr
          ? 'يرجى تعبئة جميع الحقول المطلوبة: اسم المشروع، المدينة/الواحة، ووصف ما يقدمه المشروع.'
          : 'Please complete all required fields: Business/Workshop Name, Al Dhafra Town/Oasis, and What Your Business Offers.'
      );
      return;
    }

    const activeChannelKeys = (['phone', 'whatsapp', 'website'] as const).filter(
      (k) => editSelectedChannels[k]
    );
    if (activeChannelKeys.length === 0) {
      setEditError(
        isAr
          ? 'يرجى اختيار وسيلة تواصل واحدة على الأقل (الهاتف أو واتساب أو الموقع الإلكتروني) وإدخال بياناتها.'
          : 'Please select at least one contact channel (Phone, WhatsApp, or Website) and fill in its details.'
      );
      return;
    }

    if (editSelectedChannels.phone && extractWhatsappDigits(editPhoneInput).length < 7) {
      setEditError(
        isAr
          ? 'يرجى إدخال رقم هاتف صحيح للتواصل (7 أرقام على الأقل).'
          : 'Please enter a valid Phone number (at least 7 digits).'
      );
      return;
    }

    if (editSelectedChannels.whatsapp && extractWhatsappDigits(editWhatsappInput).length < 7) {
      setEditError(
        isAr
          ? 'يرجى إدخال رقم واتساب صحيح (7 أرقام على الأقل).'
          : 'Please enter a valid WhatsApp number (at least 7 digits).'
      );
      return;
    }

    if (editSelectedChannels.website && !normalizeWebsiteUrl(editWebsiteInput)) {
      setEditError(
        isAr
          ? 'يرجى إدخال رابط موقع إلكتروني صحيح (مثال: https://liwadates.com).'
          : 'Please enter a valid Website URL (e.g. https://liwadates.com).'
      );
      return;
    }

    const contactChannels = sanitizeContactChannels({
      ...(editSelectedChannels.phone ? { phone: editPhoneInput.trim() } : {}),
      ...(editSelectedChannels.whatsapp ? { whatsapp: editWhatsappInput.trim() } : {}),
      ...(editSelectedChannels.website
        ? { website: normalizeWebsiteUrl(editWebsiteInput) || editWebsiteInput.trim() }
        : {}),
    });
    const combinedContact = contactChannels ? buildCombinedContactString(contactChannels) : '';
    if (!contactChannels || !combinedContact) {
      setEditError(
        isAr
          ? 'يرجى اختيار وسيلة تواصل واحدة على الأقل وتعبئة بياناتها.'
          : 'Please select at least one contact channel and complete its field.'
      );
      return;
    }

    const incompleteRow = editProductRows.some((row) => {
      const hasName = row.name.trim().length > 0;
      const cleanPrice = cleanNumericPriceInput(row.price).replace(/\.$/, '');
      const hasPrice = cleanPrice.length > 0;
      const hasPhoto = Boolean(row.pendingPhoto || row.image);
      return (hasName && !hasPrice) || (!hasName && (hasPrice || hasPhoto));
    });
    if (incompleteRow) {
      setEditError(
        isAr
          ? 'يرجى إكمال اسم المنتج والسعر بالدرهم لكل صف منتج مضاف (أو إزالة الصف غير المكتمل).'
          : 'Please enter both Product Name and numeric Price (AED) for every product row, or remove unused rows.'
      );
      return;
    }

    const sanitizedProductRows = editProductRows.map((row) => ({
      ...row,
      price: cleanNumericPriceInput(row.price).replace(/\.$/, ''),
    }));
    const validProductDrafts = sanitizedProductRows.filter(
      (row) => row.name.trim().length > 0 && row.price.length > 0
    );
    const cleanPreProducts = sanitizeBusinessProducts(validProductDrafts);
    if (cleanPreProducts.length === 0) {
      setEditError(
        isAr
          ? 'يرجى إضافة منتج واحد على الأقل مع اسمه وسعره بالدرهم.'
          : 'Please add at least one product with both its Name and numeric Price in AED.'
      );
      return;
    }

    setEditSaving(true);
    setBusyItemId(editingEntry.key);
    setActionBanner(null);

    const prevBiz = editingEntry.business;
    const oldKey = `${prevBiz.businessName.trim().toLowerCase()}|${prevBiz.contact.trim().toLowerCase()}`;
    const targetSubIdOrDoc = prevBiz.submissionId || prevBiz.id || `mod-${Date.now()}`;

    try {
      const resolvedProducts = await resolveProductDraftsWithImages(
        validProductDrafts,
        targetSubIdOrDoc
      );

      // Best-effort bilingual enrichment matching maker submission behavior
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
                    id: targetSubIdOrDoc,
                    businessName: cleanName,
                    familyOwner: cleanOwner,
                    offerings: cleanOfferings,
                    town: cleanTown,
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
            return json?.translations?.[targetSubIdOrDoc] || null;
          } finally {
            window.clearTimeout(timer);
          }
        } catch {
          return null;
        }
      };

      const needsEn =
        hasArabicScript(cleanName) ||
        hasArabicScript(cleanOwner) ||
        hasArabicScript(cleanOfferings) ||
        resolvedProducts.some((p) => hasArabicScript(p.name) && !p.nameEn);
      const needsAr =
        !hasArabicScript(cleanName) ||
        (cleanOwner.length > 0 && !hasArabicScript(cleanOwner)) ||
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
        if (!hasArabicScript(cleanName)) return cleanName;
        const cand = enTrans?.businessName?.trim() || translateOrTransliterateText(cleanName, 'en');
        return cand && !hasArabicScript(cand) ? cand : undefined;
      })();
      const resolvedArabicName = (() => {
        if (cleanArabicName) return cleanArabicName;
        if (hasArabicScript(cleanName)) return cleanName;
        const cand = arTrans?.businessName?.trim() || translateOrTransliterateText(cleanName, 'ar');
        return cand && hasArabicScript(cand) ? cand : undefined;
      })();
      const resolvedOwnerEn = (() => {
        if (!cleanOwner) return undefined;
        if (!hasArabicScript(cleanOwner)) return cleanOwner;
        const cand = enTrans?.familyOwner?.trim() || translateOrTransliterateText(cleanOwner, 'en');
        return cand && !hasArabicScript(cand) ? cand : undefined;
      })();
      const resolvedOwnerAr = (() => {
        if (!cleanOwner) return undefined;
        if (hasArabicScript(cleanOwner)) return cleanOwner;
        const cand = arTrans?.familyOwner?.trim() || translateOrTransliterateText(cleanOwner, 'ar');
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

      const photosPayload = editHasPhotosField || editPhotos.length > 0 ? editPhotos : undefined;
      const targetServerId = editingEntry.serverBizId || prevBiz.id || 'sheet-edit';

      const [fsRes, serverJson] = await Promise.all([
        updateMakerDirectlyByModeratorInFirestore({
          docId: editingEntry.firestoreDocId || prevBiz.id,
          submissionId: prevBiz.submissionId,
          oldBusinessName: prevBiz.businessName,
          oldContact: prevBiz.contact,
          businessName: cleanName,
          arabicName: resolvedArabicName,
          businessNameEn: resolvedBizNameEn,
          familyOwner: cleanOwner,
          familyOwnerAr: resolvedOwnerAr,
          familyOwnerEn: resolvedOwnerEn,
          town: cleanTown,
          category: editCategory,
          offerings: cleanOfferings,
          offeringsAr: resolvedOfferingsAr,
          offeringsEn: resolvedOfferingsEn,
          products: enrichedProducts,
          ...(photosPayload !== undefined ? { photos: photosPayload } : {}),
          contact: combinedContact,
          contactChannels,
          language: prevBiz.language || lang,
          fallbackVerificationStatus: editingEntry.effectiveStatus,
        }),
        fetch(`/api/businesses/${encodeURIComponent(targetServerId)}/moderator-edit`, {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            submissionId: prevBiz.submissionId,
            oldBusinessName: prevBiz.businessName,
            oldContact: prevBiz.contact,
            businessName: cleanName,
            arabicName: resolvedArabicName,
            businessNameEn: resolvedBizNameEn,
            familyOwner: cleanOwner,
            familyOwnerAr: resolvedOwnerAr,
            familyOwnerEn: resolvedOwnerEn,
            town: cleanTown,
            category: editCategory,
            offerings: cleanOfferings,
            offeringsAr: resolvedOfferingsAr,
            offeringsEn: resolvedOfferingsEn,
            products: enrichedProducts,
            ...(photosPayload !== undefined ? { photos: photosPayload } : {}),
            contact: combinedContact,
            contactChannels,
            language: prevBiz.language || lang,
            verificationStatus: editingEntry.effectiveStatus,
          }),
        })
          .then(async (resp) => {
            if (!resp.ok) return null;
            return (await resp.json().catch(() => null)) as {
              ok?: boolean;
              business?: FamilyBusiness;
              dashboard?: DashboardState;
            } | null;
          })
          .catch(() => null),
      ]);

      if (!fsRes.ok) {
        setEditError(
          isAr
            ? 'تعذر حفظ التعديلات في قاعدة البيانات حاليًا. يرجى المحاولة مرة أخرى.'
            : 'Unable to save listing changes to Firestore right now. Please try again.'
        );
        return;
      }

      const savedBusiness: FamilyBusiness = fsRes.business ||
        serverJson?.business || {
          ...prevBiz,
          businessName: cleanName,
          arabicName: resolvedArabicName,
          businessNameEn: resolvedBizNameEn,
          familyOwner: cleanOwner,
          familyOwnerAr: resolvedOwnerAr,
          familyOwnerEn: resolvedOwnerEn,
          town: cleanTown,
          category: editCategory,
          offerings: cleanOfferings,
          offeringsAr: resolvedOfferingsAr,
          offeringsEn: resolvedOfferingsEn,
          products: enrichedProducts,
          ...(photosPayload !== undefined ? { photos: photosPayload } : {}),
          contact: combinedContact,
          contactChannels,
          hasPendingUpdate: false,
          pendingUpdate: undefined,
          previousApprovedData: undefined,
          moderatedAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
        };

      const savedSubId = savedBusiness.submissionId?.trim().toUpperCase();
      const oldSubId = prevBiz.submissionId?.trim().toUpperCase();
      if (oldKey && oldKey !== '|') {
        setSupersededSheetKeys((prev) =>
          prev.includes(oldKey) ? prev : [oldKey, ...prev]
        );
      }
      if (savedSubId || oldSubId) {
        const ids = [savedSubId, oldSubId].filter(Boolean) as string[];
        setSupersededSheetSubIds((prev) => Array.from(new Set([...ids, ...prev])));
      }

      setFirestoreMakers((prev) => {
        const matchesExisting = (m: FamilyBusiness) => {
          if (m.id === savedBusiness.id) return true;
          if (editingEntry.firestoreDocId && m.id === editingEntry.firestoreDocId) return true;
          if (m.id === prevBiz.id) return true;
          const mSub = m.submissionId?.trim().toUpperCase();
          if (savedSubId && mSub && mSub === savedSubId) return true;
          if (oldSubId && mSub && mSub === oldSubId) return true;
          return false;
        };
        const found = prev.some(matchesExisting);
        return found
          ? prev.map((m) => (matchesExisting(m) ? savedBusiness : m))
          : [savedBusiness, ...prev];
      });

      if (serverJson?.dashboard) {
        onServerDashboardUpdated(serverJson.dashboard);
      }
      onBusinessResolved?.(savedBusiness, prevBiz);
      onPlayConfirm();
      setEditingEntry(null);
      setEditError(null);
      setActionBanner({
        tone: 'success',
        text: isAr
          ? `تم حفظ تعديلات مشروع «${savedBusiness.businessName}» وتحديث القائمة المباشرة بنجاح.`
          : `Saved changes to "${savedBusiness.businessName}" and updated the live listing.`,
      });
    } catch (err) {
      setEditError(
        err instanceof Error
          ? err.message
          : isAr
            ? 'تعذر حفظ تعديلات المشروع حاليًا.'
            : 'Unable to save listing changes right now.'
      );
    } finally {
      setEditSaving(false);
      setBusyItemId(null);
    }
  };

  const handleConfirmDeleteBusiness = async (entry: MergedModeratorBusiness) => {
    if (busyItemId || deletingBusinessKey) return;
    onPlayClick();
    if (isNetworkOffline() || !isOnline) {
      setActionBanner({
        tone: 'error',
        text: isAr
          ? 'أنت غير متصل بالإنترنت حاليًا — يرجى الاتصال لحذف المشروع من قاعدة البيانات.'
          : 'You are currently offline — please reconnect to delete this business from the database.',
      });
      return;
    }
    setDeletingBusinessKey(entry.key);

    try {
      if (entry.firestoreDocId) {
        const fsResult = await deleteMakerFromFirestore(entry.firestoreDocId);
        if (!fsResult.ok) {
          console.error('[Moderator Portal Delete Business Error]', {
            code: fsResult.errorCode,
            message: fsResult.errorMessage,
            docId: entry.firestoreDocId,
            businessName: entry.business.businessName,
          });
          setActionBanner({
            tone: 'error',
            text: isAr
              ? 'تعذر حذف المشروع من قاعدة البيانات بسبب خطأ في الاتصال أو الصلاحيات.'
              : 'Unable to delete business from Firestore due to a network or permission error.',
          });
          return;
        }
      }

      try {
        const resp = await fetch('/api/businesses/remove', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            id: entry.serverBizId || entry.business.id,
            submissionId: entry.business.submissionId,
            businessKey: entry.key,
          }),
        });
        if (resp.ok) {
          const data = (await resp.json().catch(() => null)) as {
            dashboard?: DashboardState;
          } | null;
          if (data?.dashboard) {
            onServerDashboardUpdated(data.dashboard);
          }
        }
      } catch {
        // Non-blocking: local state and Firestore removal still succeed
      }

      setLocalDeletedKeys((prev) =>
        prev.includes(entry.key) ? prev : [...prev, entry.key]
      );
      if (entry.firestoreDocId) {
        setFirestoreMakers((prev) =>
          prev.filter((m) => m.id !== entry.firestoreDocId)
        );
      }
      onBusinessDeleted?.(entry.firestoreDocId, entry.serverBizId, entry.key);
      setConfirmDeleteBusinessKey(null);
      setDeclineNotesByKey((prev) => {
        const next = { ...prev };
        delete next[entry.key];
        return next;
      });
      onPlayConfirm();
      setActionBanner({
        tone: 'success',
        text: isAr
          ? `تم حذف مشروع «${entry.business.businessName}» نهائيًا وإزالته من الدليل العام والبحث.`
          : `Permanently deleted "${entry.business.businessName}" from the database and all public views.`,
      });
    } catch (err: unknown) {
      const errCode = (err as { code?: string })?.code;
      const errMsg = (err as { message?: string })?.message;
      console.error('[Moderator Portal Delete Business Unexpected Error]', {
        code: errCode,
        message: errMsg,
        entryKey: entry.key,
        error: err,
      });
      setActionBanner({
        tone: 'error',
        text: isAr
          ? 'تعذر حذف المشروع من قاعدة البيانات بسبب خطأ في الاتصال أو الصلاحيات.'
          : 'Unable to delete business from Firestore due to a network or permission error.',
      });
    } finally {
      setDeletingBusinessKey(null);
    }
  };

  return (
    <div
      dir={isAr ? 'rtl' : 'ltr'}
      lang={lang}
      aria-label={isAr ? 'بوابة المشرف التحريرية' : 'Ramsa Editorial Moderator Portal'}
      className="space-y-8 pb-24"
    >
      {/* Top Editorial Header Bar */}
      <section className="animate-hero-enter rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] overflow-hidden">
        <div className="p-5 sm:p-8 flex flex-col lg:flex-row lg:items-end justify-between gap-5">
          <div className="space-y-2 max-w-2xl">
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isAr
                  ? 'إدارة التراث والمجتمع · بوابة المشرف'
                  : 'AL DHAFRA HERITAGE STEWARDSHIP · MODERATOR PORTAL'}
              </span>
            </p>
            <h1 className="font-editorial text-3xl sm:text-4xl font-bold text-[#7A1C24] dark:text-[#f5efe6] leading-tight">
              {isAr ? 'بوابة الإشراف التحريري لمنصة رمسة' : 'Ramsa Moderator Portal'}
            </h1>
            <p className="text-sm sm:text-base text-[#57534E] dark:text-[#b8aea4] leading-relaxed">
              {isAr
                ? 'مراجعة رسائل الزوار ومشاركات سفراء الشباب، وإدارة حسابات السفراء، وتوثيق الأسر المنتجة والحرفيين في دليل الظفرة.'
                : 'Review community messages and Youth Ambassador submissions, steward registered ambassador accounts, and verify Al Dhafra family businesses and makers.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onBackToVisitor();
              }}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95 cursor-pointer"
            >
              {isAr ? (
                <ArrowRight className="w-4 h-4 shrink-0" />
              ) : (
                <ArrowLeft className="w-4 h-4 shrink-0" />
              )}
              <span>{isAr ? 'العودة لتجربة الزائر' : 'Back to Visitor View'}</span>
            </button>

            <button
              type="button"
              onClick={() => {
                onPlayClick();
                onLockLogout();
              }}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl border border-[#7A1C24]/35 dark:border-[#e56b55]/40 bg-[#FAF9F6] dark:bg-[#0d0b09] text-[#7A1C24] dark:text-[#f5efe6] text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:border-[#7A1C24] cursor-pointer"
            >
              <Lock className="w-4 h-4 shrink-0" />
              <span>{isAr ? 'قفل / تسجيل الخروج' : 'Lock / Log Out'}</span>
            </button>
          </div>
        </div>
        <SaduTrimDivider compact animate={false} />
      </section>

      {!isOnline && (
        <div
          role="status"
          className="rounded-xl border border-[#9C6631]/40 dark:border-[#D4A36A]/45 bg-[#FAF9F6] dark:bg-[#15120f] px-4 py-3 text-xs sm:text-sm font-medium text-[#7A1C24] dark:text-[#D4A36A] flex items-center gap-2"
        >
          <AlertTriangle className="w-4 h-4 shrink-0 text-[#9C6631] dark:text-[#D4A36A]" />
          <span>
            {isAr
              ? 'أنت في وضع عدم الاتصال حاليًا — تتطلب إجراءات الاعتماد والرفض والحذف اتصالًا مباشرًا بالإنترنت.'
              : 'You are currently offline — moderator approvals, rejections, and deletions require a live internet connection.'}
          </span>
        </div>
      )}

      {/* Live Summary KPI Cards */}
      <section
        aria-label={isAr ? 'ملخص مؤشرات الإشراف' : 'Moderator summary metrics'}
        className="grid grid-cols-1 sm:grid-cols-3 gap-4 items-stretch"
      >
        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] p-5 sm:p-6 flex flex-col justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A] leading-snug">
            {isAr ? 'مشاركات بانتظار المراجعة' : 'Pending Submissions'}
          </p>
          <p className="font-editorial text-3xl sm:text-4xl font-bold leading-none tabular-nums text-[#7A1C24] dark:text-[#f5efe6]">
            {submissionCounts.pending}
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] p-5 sm:p-6 flex flex-col justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A] leading-snug">
            {isAr ? 'سفراء الشباب النشطون' : 'Active Youth Ambassadors'}
          </p>
          <p className="font-editorial text-3xl sm:text-4xl font-bold leading-none tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
            {activeAmbassadorsDisplayCount}
          </p>
        </div>

        <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] p-5 sm:p-6 flex flex-col justify-between gap-3">
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A] leading-snug">
            {isAr ? 'الأسر والمشاريع الموثقة' : 'Verified Businesses'}
          </p>
          <p className="font-editorial text-3xl sm:text-4xl font-bold leading-none tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
            {verifiedBusinessesCount}
          </p>
        </div>
      </section>

      {/* Non-intrusive Floating Status/Error Toast via portal (escapes z-10 main stacking context, clears bottom nav & Sadu trim) */}
      {actionBanner &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            dir={isAr ? 'rtl' : 'ltr'}
            lang={lang}
            role={actionBanner.tone === 'error' ? 'alert' : 'status'}
            aria-live="polite"
            className={`fixed bottom-20 inset-x-4 sm:inset-x-auto sm:bottom-20 sm:end-6 z-50 max-w-md mx-auto sm:mx-0 rounded-2xl border px-4 py-3.5 text-xs sm:text-sm font-semibold shadow-2xl backdrop-blur-md flex items-start justify-between gap-3 transition-all duration-200 ${
              actionBanner.tone === 'success'
                ? 'bg-[#FAF9F6]/98 dark:bg-[#15120f]/98 border-[#1E4632]/45 dark:border-[#7CD4A6]/45 text-[#1E4632] dark:text-[#7CD4A6]'
                : 'bg-[#FAF9F6]/98 dark:bg-[#15120f]/98 border-[#7A1C24]/45 dark:border-[#7F1D1D] text-[#7A1C24] dark:text-[#FCA5A5]'
            }`}
          >
            <span className="inline-flex items-start gap-2.5 min-w-0 leading-relaxed">
              {actionBanner.tone === 'success' ? (
                <CheckCircle2 className="w-4 h-4 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              )}
              <span className="break-words">{actionBanner.text}</span>
            </span>
            <button
              type="button"
              onClick={() => setActionBanner(null)}
              aria-label={isAr ? 'إخفاء التنبيه' : 'Dismiss notice'}
              className="min-h-[28px] min-w-[28px] -me-1 -mt-0.5 rounded-lg flex items-center justify-center opacity-80 hover:opacity-100 hover:bg-black/5 dark:hover:bg-white/10 transition-colors shrink-0 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>,
          document.body
        )}

      {/* Three Clean Top Navigation Tabs */}
      <div
        role="tablist"
        aria-label={isAr ? 'أقسام بوابة المشرف' : 'Moderator portal sections'}
        className="grid grid-cols-1 sm:grid-cols-3 gap-3"
      >
        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'submissions'}
          onClick={() => {
            onPlayClick();
            setActiveTab('submissions');
          }}
          className={`min-h-[52px] px-4 py-3 rounded-2xl border text-start flex items-center justify-between gap-3 transition-colors cursor-pointer ${
            activeTab === 'submissions'
              ? 'bg-[#7A1C24] dark:bg-[#9C323D] border-[#7A1C24] dark:border-[#9C323D] text-white'
              : 'bg-[#FFFFFF] dark:bg-[#15120f] border-[#E6E2DC] dark:border-[#26211c] text-[#1C1917] dark:text-[#f5efe6] hover:border-[#9C6631]'
          }`}
        >
          <span className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            <MessageSquare className="w-4 h-4 shrink-0" />
            <span>
              {isAr ? '١. مراجعة الرسائل والمشاركات' : '1. Review Messages & Submissions'}
            </span>
          </span>
          <span
            className={`text-xs font-bold tabular-nums ${
              activeTab === 'submissions' ? 'text-white/90' : 'text-[#9C6631] dark:text-[#D4A36A]'
            }`}
          >
            {submissionCounts.pending}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'ambassadors'}
          onClick={() => {
            onPlayClick();
            setActiveTab('ambassadors');
          }}
          className={`min-h-[52px] px-4 py-3 rounded-2xl border text-start flex items-center justify-between gap-3 transition-colors cursor-pointer ${
            activeTab === 'ambassadors'
              ? 'bg-[#7A1C24] dark:bg-[#9C323D] border-[#7A1C24] dark:border-[#9C323D] text-white'
              : 'bg-[#FFFFFF] dark:bg-[#15120f] border-[#E6E2DC] dark:border-[#26211c] text-[#1C1917] dark:text-[#f5efe6] hover:border-[#9C6631]'
          }`}
        >
          <span className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            <Users className="w-4 h-4 shrink-0" />
            <span>
              {isAr ? '٢. إدارة حسابات السفراء' : '2. Manage Youth Ambassadors'}
            </span>
          </span>
          <span
            className={`text-xs font-bold tabular-nums ${
              activeTab === 'ambassadors' ? 'text-white/90' : 'text-[#1E4632] dark:text-[#7CD4A6]'
            }`}
          >
            {ambassadors.length}
          </span>
        </button>

        <button
          type="button"
          role="tab"
          aria-selected={activeTab === 'businesses'}
          onClick={() => {
            onPlayClick();
            setActiveTab('businesses');
          }}
          className={`min-h-[52px] px-4 py-3 rounded-2xl border text-start flex items-center justify-between gap-3 transition-colors cursor-pointer ${
            activeTab === 'businesses'
              ? 'bg-[#7A1C24] dark:bg-[#9C323D] border-[#7A1C24] dark:border-[#9C323D] text-white'
              : 'bg-[#FFFFFF] dark:bg-[#15120f] border-[#E6E2DC] dark:border-[#26211c] text-[#1C1917] dark:text-[#f5efe6] hover:border-[#9C6631]'
          }`}
        >
          <span className="inline-flex items-center gap-2.5 text-xs sm:text-sm font-semibold">
            <Building2 className="w-4 h-4 shrink-0" />
            <span>
              {isAr ? '٣. توثيق المشاريع والحرفيين' : '3. Verify Businesses & Makers'}
            </span>
          </span>
          <span className="inline-flex items-center gap-2 shrink-0">
            {businessCounts.pending > 0 && (
              <span
                className={`text-[11px] font-bold px-2 py-0.5 rounded-full tabular-nums ${
                  activeTab === 'businesses'
                    ? 'bg-white/20 text-white'
                    : 'bg-[#D97706]/15 dark:bg-[#F59E0B]/20 text-[#B45309] dark:text-[#FBBF24]'
                }`}
              >
                {isAr
                  ? `${businessCounts.pending} بانتظار المراجعة`
                  : `${businessCounts.pending} pending`}
              </span>
            )}
            <span
              className={`text-xs font-bold tabular-nums ${
                activeTab === 'businesses' ? 'text-white/90' : 'text-[#9C6631] dark:text-[#D4A36A]'
              }`}
            >
              {mergedBusinesses.length}
            </span>
          </span>
        </button>
      </div>

      {/* SECTION 1: Review Messages & Submissions */}
      {activeTab === 'submissions' && (
        <section
          aria-labelledby="mod-submissions-heading"
          className="rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] overflow-hidden"
        >
          <div className="p-5 sm:p-7 bg-[#FAF9F6] dark:bg-[#0d0b09] border-b border-[#E6E2DC] dark:border-[#26211c] flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                {isAr ? 'طابور المراجعة التحريرية' : 'INCOMING MESSAGES & GUIDE SUBMISSIONS'}
              </p>
              <h2
                id="mod-submissions-heading"
                className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#f5efe6]"
              >
                {isAr ? 'مراجعة الرسائل والمشاركات' : 'Review Messages & Submissions'}
              </h2>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', labelEn: 'All', labelAr: 'الكل', count: submissionCounts.all },
                  {
                    id: 'pending',
                    labelEn: 'Pending',
                    labelAr: 'قيد المراجعة',
                    count: submissionCounts.pending,
                  },
                  {
                    id: 'approved',
                    labelEn: 'Approved',
                    labelAr: 'المعتمدة',
                    count: submissionCounts.approved,
                  },
                  {
                    id: 'rejected',
                    labelEn: 'Rejected',
                    labelAr: 'المرفوضة',
                    count: submissionCounts.rejected,
                  },
                ] as const
              ).map((f) => {
                const active = submissionFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setSubmissionFilter(f.id);
                    }}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] dark:border-[#266346] text-white'
                        : 'bg-[#FFFFFF] dark:bg-[#15120f] border-[#E6E2DC] dark:border-[#26211c] text-[#57534E] dark:text-[#b8aea4] hover:border-[#9C6631]'
                    }`}
                  >
                    <span>{isAr ? f.labelAr : f.labelEn}</span>
                    <span className="tabular-nums opacity-80">({f.count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-5 sm:p-7 space-y-4">
            {filteredModerationItems.length === 0 ? (
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0d0b09] border border-[#E6E2DC] dark:border-[#26211c] p-8 text-center text-sm text-[#57534E] dark:text-[#b8aea4]">
                {isAr
                  ? 'لا توجد عناصر مطابقة لهذا التصنيف حاليًا.'
                  : 'No messages or submissions match this filter right now.'}
              </div>
            ) : (
              <div className="space-y-4">
                {filteredModerationItems.map((item) => {
                  const busy = busyItemId === item.key;
                  const canApprove =
                    item.filterBucket !== 'approved' || item.isFlagged;
                  const canReject = item.filterBucket !== 'rejected';

                  return (
                    <article
                      key={item.key}
                      className="rounded-xl bg-[#FAF9F6] dark:bg-[#0d0b09] border border-[#E6E2DC] dark:border-[#26211c] p-4 sm:p-5 space-y-3"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="space-y-1 min-w-0">
                          <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs">
                            <span className="font-bold text-sm text-[#1C1917] dark:text-[#f5efe6]">
                              {item.authorName}
                            </span>
                            <span aria-hidden="true" className="text-[#57534E] dark:text-[#b8aea4]">
                              ·
                            </span>
                            <span
                              dir="ltr"
                              className="font-mono text-[#9C6631] dark:text-[#D4A36A] font-semibold"
                            >
                              {item.authorMeta}
                            </span>
                            <span aria-hidden="true" className="text-[#57534E] dark:text-[#b8aea4]">
                              ·
                            </span>
                            <span className="font-semibold text-[#57534E] dark:text-[#b8aea4]">
                              {item.categoryLabel}
                            </span>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs shrink-0">
                          {typeof item.coinReward === 'number' && (
                            <>
                              <span className="font-semibold tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
                                {isAr ? `+${item.coinReward} عملة` : `+${item.coinReward} coins`}
                              </span>
                              <span aria-hidden="true" className="text-[#57534E] dark:text-[#b8aea4]">
                                ·
                              </span>
                            </>
                          )}
                          <span
                            className={`font-semibold ${
                              item.isFlagged || item.filterBucket === 'rejected'
                                ? 'text-[#7A1C24] dark:text-[#FCA5A5]'
                                : item.filterBucket === 'approved'
                                  ? 'text-[#1E4632] dark:text-[#7CD4A6]'
                                  : 'text-[#9C6631] dark:text-[#D4A36A]'
                            }`}
                          >
                            {item.statusLabel}
                          </span>
                          <span aria-hidden="true" className="text-[#57534E] dark:text-[#b8aea4]">
                            ·
                          </span>
                          <span className="text-[#57534E] dark:text-[#b8aea4] tabular-nums">
                            {formatShortDate(item.createdAt, isAr)}
                          </span>
                        </div>
                      </div>

                      {item.contextExcerpt && (
                        <p className="text-xs text-[#57534E] dark:text-[#b8aea4] bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] rounded-lg px-3 py-2">
                          {item.contextExcerpt}
                        </p>
                      )}

                      <p
                        dir="auto"
                        className="text-sm text-[#1C1917] dark:text-[#f5efe6] leading-relaxed break-words"
                      >
                        {item.contentPreview}
                      </p>

                      <div className="flex flex-wrap items-center gap-2.5 pt-1">
                        {canApprove && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleModerateUnifiedItem(item, 'approve')}
                            className="ramsa-btn-tactile min-h-[40px] px-4 py-1.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            <Check className="w-3.5 h-3.5 shrink-0" />
                            <span>
                              {item.kind === 'submission' &&
                              !item.coinsAwarded &&
                              typeof item.coinReward === 'number'
                                ? isAr
                                  ? `اعتماد (+${item.coinReward})`
                                  : `Approve (+${item.coinReward})`
                                : item.isFlagged
                                  ? isAr
                                    ? 'اعتماد واستعادة'
                                    : 'Approve & Restore'
                                  : isAr
                                    ? 'اعتماد'
                                    : 'Approve'}
                            </span>
                          </button>
                        )}

                        {canReject && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleModerateUnifiedItem(item, 'reject')}
                            className="ramsa-btn-tactile min-h-[40px] px-4 py-1.5 rounded-xl bg-[#7A1C24] dark:bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            <XCircle className="w-3.5 h-3.5 shrink-0" />
                            <span>{isAr ? 'رفض' : 'Reject'}</span>
                          </button>
                        )}

                        {item.isFlagged && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() => handleModerateUnifiedItem(item, 'dismiss-flag')}
                            className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6] hover:border-[#9C6631] inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                          >
                            <Flag className="w-3.5 h-3.5 shrink-0" />
                            <span>{isAr ? 'تجاهل البلاغ' : 'Dismiss Flag'}</span>
                          </button>
                        )}
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
          <SaduTrimDivider compact animate={false} />
        </section>
      )}

      {/* SECTION 2: Manage Youth Ambassador Accounts */}
      {activeTab === 'ambassadors' && (
        <section
          aria-labelledby="mod-ambassadors-heading"
          className="rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] overflow-hidden"
        >
          <div className="p-5 sm:p-7 bg-[#FAF9F6] dark:bg-[#0d0b09] border-b border-[#E6E2DC] dark:border-[#26211c] flex flex-col md:flex-row md:items-end justify-between gap-4">
            <div className="space-y-1">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                {isAr ? 'سجل سفراء شباب رمسة' : 'YOUTH AMBASSADOR ROSTER'}
              </p>
              <h2
                id="mod-ambassadors-heading"
                className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#f5efe6]"
              >
                {isAr ? 'إدارة حسابات سفراء الشباب' : 'Manage Youth Ambassador Accounts'}
              </h2>
            </div>

            <div className="relative w-full md:w-80">
              <Search className="w-4 h-4 text-[#57534E] dark:text-[#b8aea4] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
              <input
                type="search"
                value={ambassadorSearch}
                onChange={(e) => setAmbassadorSearch(e.target.value)}
                placeholder={
                  isAr
                    ? 'ابحث بالاسم أو المعرف RY-...'
                    : 'Search name, ID (RY-...), or school...'
                }
                aria-label={isAr ? 'بحث في حسابات السفراء' : 'Search Youth Ambassadors'}
                className="w-full min-h-[42px] ps-10 pe-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-xs sm:text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24]"
              />
            </div>
          </div>

          <div className="p-5 sm:p-7 space-y-5">
            {/* Safe Two-Step Account Termination Confirmation Panel */}
            {confirmTerminateAmbassador && (
              <div
                role="alertdialog"
                aria-labelledby="mod-terminate-title"
                className="rounded-2xl bg-[#7A1C24]/8 dark:bg-[#450A0A]/45 border border-[#7A1C24]/40 dark:border-[#7F1D1D] p-5 space-y-3"
              >
                <div className="flex items-start gap-3">
                  <AlertTriangle className="w-5 h-5 text-[#7A1C24] dark:text-[#FCA5A5] shrink-0 mt-0.5" />
                  <div className="space-y-1 flex-1 min-w-0">
                    <h3
                      id="mod-terminate-title"
                      className="font-editorial text-lg font-bold text-[#7A1C24] dark:text-[#FCA5A5]"
                    >
                      {isAr
                        ? `تأكيد إنهاء حساب: ${confirmTerminateAmbassador.displayName} (${confirmTerminateAmbassador.ambassadorId})`
                        : `Confirm Account Termination: ${confirmTerminateAmbassador.displayName} (${confirmTerminateAmbassador.ambassadorId})`}
                    </h3>
                    <p className="text-xs sm:text-sm text-[#1C1917] dark:text-[#f5efe6] leading-relaxed">
                      {isAr
                        ? 'سيؤدي هذا الإجراء إلى حذف ملف السفير ورصيده من العملات وساعات التطوع نهائيًا وتحديث عداد السفراء المسجلين. لا يمكن التراجع عن هذا الإجراء.'
                        : 'This permanently removes or tombstones the ambassador record, Ramsa Coins balance, and volunteering log, and decrements the platform registered ambassador counter. This cannot be undone.'}
                    </p>
                  </div>
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-1">
                  <button
                    type="button"
                    disabled={Boolean(terminatingId)}
                    onClick={() => {
                      onPlayClick();
                      setConfirmTerminateAmbassador(null);
                    }}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6] cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>
                  <button
                    type="button"
                    disabled={Boolean(terminatingId)}
                    onClick={handleConfirmTerminateAmbassador}
                    className="ramsa-btn-tactile min-h-[42px] px-4 py-2 rounded-xl bg-[#7A1C24] dark:bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-2 disabled:opacity-60 cursor-pointer"
                  >
                    {terminatingId ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Trash2 className="w-4 h-4 shrink-0" />
                    )}
                    <span>
                      {isAr ? 'تأكيد إنهاء الحساب نهائيًا' : 'Confirm Permanent Termination'}
                    </span>
                  </button>
                </div>
              </div>
            )}

            {filteredAmbassadors.length === 0 ? (
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0d0b09] border border-[#E6E2DC] dark:border-[#26211c] p-8 text-center text-sm text-[#57534E] dark:text-[#b8aea4]">
                {isAr
                  ? 'لم يتم العثور على سفراء شباب مطابقين.'
                  : 'No registered Youth Ambassadors match your search.'}
              </div>
            ) : (
              <>
                {/* Desktop Editorial Table */}
                <div className="hidden md:block overflow-x-auto rounded-xl border border-[#E6E2DC] dark:border-[#26211c]">
                  <table className="w-full text-start border-collapse">
                    <thead>
                      <tr className="bg-[#FAF9F6] dark:bg-[#0d0b09] border-b border-[#E6E2DC] dark:border-[#26211c] text-[11px] font-semibold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                        <th className="py-3.5 px-4 text-start">{isAr ? 'الاسم' : 'Name'}</th>
                        <th className="py-3.5 px-4 text-start">{isAr ? 'المعرف' : 'ID'}</th>
                        <th className="py-3.5 px-4 text-start">
                          {isAr ? 'المرحلة الدراسية' : 'School Level'}
                        </th>
                        <th className="py-3.5 px-4 text-end">{isAr ? 'العملات' : 'Coins'}</th>
                        <th className="py-3.5 px-4 text-end">
                          {isAr ? 'ساعات التطوع' : 'Volunteering'}
                        </th>
                        <th className="py-3.5 px-4 text-start">{isAr ? 'الحالة' : 'Status'}</th>
                        <th className="py-3.5 px-4 text-end">{isAr ? 'إجراء' : 'Action'}</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#E6E2DC] dark:divide-[#26211c] text-sm">
                      {filteredAmbassadors.map((amb) => (
                        <tr
                          key={amb.ambassadorId}
                          className="hover:bg-[#FAF9F6]/60 dark:hover:bg-[#0d0b09]/50"
                        >
                          <td className="py-3.5 px-4 font-semibold text-[#1C1917] dark:text-[#f5efe6]">
                            {amb.displayName}
                          </td>
                          <td
                            dir="ltr"
                            className="py-3.5 px-4 font-mono text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A]"
                          >
                            {amb.ambassadorId}
                          </td>
                          <td className="py-3.5 px-4 text-xs text-[#57534E] dark:text-[#b8aea4]">
                            {getSchoolLevelLabel(amb.schoolLevel, isAr)}
                          </td>
                          <td className="py-3.5 px-4 text-end font-semibold tabular-nums text-[#1C1917] dark:text-[#f5efe6]">
                            {amb.coins.toLocaleString()}
                          </td>
                          <td className="py-3.5 px-4 text-end font-semibold tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
                            {isAr
                              ? `${amb.volunteeringHours ?? 0} س`
                              : `${amb.volunteeringHours ?? 0} hrs`}
                          </td>
                          <td className="py-3.5 px-4 text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                            {isAr ? 'نشط' : 'Active'}
                          </td>
                          <td className="py-3.5 px-4 text-end">
                            <button
                              type="button"
                              onClick={() => {
                                onPlayClick();
                                setConfirmTerminateAmbassador(amb);
                              }}
                              className="min-h-[36px] px-3 py-1.5 rounded-lg border border-[#7A1C24]/35 dark:border-[#e56b55]/40 text-xs font-semibold text-[#7A1C24] dark:text-[#FCA5A5] hover:bg-[#7A1C24] hover:text-white transition-colors inline-flex items-center gap-1.5 cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5 shrink-0" />
                              <span>{isAr ? 'إنهاء الحساب' : 'Terminate Account'}</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Cards */}
                <div className="md:hidden space-y-3">
                  {filteredAmbassadors.map((amb) => (
                    <div
                      key={amb.ambassadorId}
                      className="rounded-xl bg-[#FAF9F6] dark:bg-[#0d0b09] border border-[#E6E2DC] dark:border-[#26211c] p-4 space-y-3"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="font-semibold text-sm text-[#1C1917] dark:text-[#f5efe6]">
                            {amb.displayName}
                          </p>
                          <p className="text-xs text-[#57534E] dark:text-[#b8aea4] mt-0.5">
                            <span dir="ltr" className="font-mono text-[#9C6631] dark:text-[#D4A36A] font-semibold">
                              {amb.ambassadorId}
                            </span>{' '}
                            · {getSchoolLevelLabel(amb.schoolLevel, isAr)}
                          </p>
                        </div>
                        <span className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                          {isAr ? 'نشط' : 'Active'}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-2 text-xs pt-2 border-t border-[#E6E2DC] dark:border-[#26211c]">
                        <span className="tabular-nums text-[#57534E] dark:text-[#b8aea4]">
                          {isAr ? 'العملات:' : 'Coins:'}{' '}
                          <strong className="text-[#1C1917] dark:text-[#f5efe6]">
                            {amb.coins.toLocaleString()}
                          </strong>{' '}
                          · {isAr ? 'التطوع:' : 'Volunteering:'}{' '}
                          <strong className="text-[#1E4632] dark:text-[#7CD4A6]">
                            {amb.volunteeringHours ?? 0} {isAr ? 'س' : 'hrs'}
                          </strong>
                        </span>

                        <button
                          type="button"
                          onClick={() => {
                            onPlayClick();
                            setConfirmTerminateAmbassador(amb);
                          }}
                          className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#7A1C24]/35 dark:border-[#e56b55]/40 text-xs font-semibold text-[#7A1C24] dark:text-[#FCA5A5] inline-flex items-center gap-1.5 cursor-pointer"
                        >
                          <Trash2 className="w-3.5 h-3.5 shrink-0" />
                          <span>{isAr ? 'إنهاء الحساب' : 'Terminate Account'}</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
          <SaduTrimDivider compact animate={false} />
        </section>
      )}

      {/* SECTION 3: Verify Businesses & Makers */}
      {activeTab === 'businesses' && (
        <section
          aria-labelledby="mod-businesses-heading"
          className="rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] overflow-hidden"
        >
          <div className="p-5 sm:p-7 bg-[#FAF9F6] dark:bg-[#0d0b09] border-b border-[#E6E2DC] dark:border-[#26211c] space-y-4">
            <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
              <div className="space-y-1">
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                  {isAr ? 'توثيق دليل سوق الظفرة' : 'AL DHAFRA SOUQ VERIFICATION'}
                </p>
                <h2
                  id="mod-businesses-heading"
                  className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#f5efe6]"
                >
                  {isAr ? 'توثيق المشاريع والحرفيين' : 'Verify Businesses & Makers'}
                </h2>
              </div>

              <div className="relative w-full md:w-80">
                <Search className="w-4 h-4 text-[#57534E] dark:text-[#b8aea4] absolute top-1/2 -translate-y-1/2 start-3.5 pointer-events-none" />
                <input
                  type="search"
                  value={businessSearch}
                  onChange={(e) => setBusinessSearch(e.target.value)}
                  placeholder={
                    isAr
                      ? 'ابحث باسم المشروع أو المنطقة أو الحرفة...'
                      : 'Search business, family, town, craft...'
                  }
                  aria-label={isAr ? 'بحث في المشاريع والحرفيين' : 'Search businesses and makers'}
                  className="w-full min-h-[42px] ps-10 pe-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-xs sm:text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24]"
                />
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {(
                [
                  { id: 'all', labelEn: 'All', labelAr: 'الكل', count: businessCounts.all },
                  {
                    id: 'pending',
                    labelEn: 'Pending',
                    labelAr: 'قيد المراجعة',
                    count: businessCounts.pending,
                  },
                  {
                    id: 'verified',
                    labelEn: 'Verified',
                    labelAr: 'الموثقة',
                    count: businessCounts.verified,
                  },
                  {
                    id: 'declined',
                    labelEn: 'Declined',
                    labelAr: 'المرفوضة',
                    count: businessCounts.declined,
                  },
                ] as const
              ).map((f) => {
                const active = businessFilter === f.id;
                return (
                  <button
                    key={f.id}
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setBusinessFilter(f.id);
                    }}
                    className={`min-h-[40px] px-3.5 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                      active
                        ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] dark:border-[#266346] text-white'
                        : 'bg-[#FFFFFF] dark:bg-[#15120f] border-[#E6E2DC] dark:border-[#26211c] text-[#57534E] dark:text-[#b8aea4] hover:border-[#9C6631]'
                    }`}
                  >
                    <span>{isAr ? f.labelAr : f.labelEn}</span>
                    <span className="tabular-nums opacity-80">({f.count})</span>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="p-5 sm:p-7 space-y-4">
            {filteredBusinesses.length === 0 ? (
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0d0b09] border border-[#E6E2DC] dark:border-[#26211c] p-8 text-center text-sm text-[#57534E] dark:text-[#b8aea4]">
                {isAr
                  ? 'لا توجد مشاريع أو حرفيون مطابقون حاليًا.'
                  : 'No family businesses or makers match your filter right now.'}
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
                {filteredBusinesses.map((entry) => {
                  const biz = entry.business;
                  const busy = busyItemId === entry.key;
                  const status = entry.effectiveStatus;
                  const isVerified = status === 'verified';
                  const isPending = status === 'pending';
                  const isDeclined = status === 'declined';
                  const dyn = dynamicTranslations[buildModeratorMakerCacheKey(biz, lang)];
                  const displayName = isAr
                    ? biz.arabicName?.trim() ||
                      (hasArabicScript(biz.businessName)
                        ? biz.businessName
                        : dyn?.businessName ||
                          translateOrTransliterateText(biz.businessNameEn || biz.businessName, 'ar'))
                    : biz.businessNameEn?.trim() ||
                      (!hasArabicScript(biz.businessName)
                        ? biz.businessName
                        : dyn?.businessName ||
                          translateOrTransliterateText(biz.businessName || biz.arabicName || '', 'en'));
                  const rawOwner = isAr
                    ? biz.familyOwnerAr || biz.familyOwner
                    : biz.familyOwnerEn || biz.familyOwner;
                  const displayOwner = rawOwner.trim()
                    ? isAr
                      ? biz.familyOwnerAr?.trim() ||
                        (hasArabicScript(rawOwner)
                          ? rawOwner
                          : dyn?.familyOwner || translateOrTransliterateText(rawOwner, 'ar'))
                      : biz.familyOwnerEn?.trim() ||
                        (!hasArabicScript(rawOwner)
                          ? rawOwner
                          : dyn?.familyOwner || translateOrTransliterateText(rawOwner, 'en'))
                    : '';
                  const displayTown = isAr
                    ? AL_DHAFRA_TOWN_AR[biz.town] ||
                      (hasArabicScript(biz.town)
                        ? biz.town
                        : dyn?.town || translateOrTransliterateText(biz.town, 'ar'))
                    : AL_DHAFRA_TOWN_AR[biz.town]
                      ? biz.town
                      : !hasArabicScript(biz.town)
                        ? biz.town
                        : dyn?.town || translateOrTransliterateText(biz.town, 'en');
                  const displayCategory = isAr
                    ? BUSINESS_CATEGORY_AR[biz.category] || biz.category
                    : biz.category;
                  const displayOfferings = isAr
                    ? biz.offeringsAr?.trim() ||
                      (hasArabicScript(biz.offerings)
                        ? biz.offerings
                        : dyn?.offerings ||
                          translateOrTransliterateText(biz.offeringsEn || biz.offerings, 'ar'))
                    : biz.offeringsEn?.trim() ||
                      (!hasArabicScript(biz.offerings)
                        ? biz.offerings
                        : dyn?.offerings ||
                          translateOrTransliterateText(biz.offerings || biz.offeringsAr || '', 'en'));
                  const bizProducts = Array.isArray(biz.products)
                    ? biz.products.filter((p) => p && p.name.trim().length > 0)
                    : [];
                  const hasPendingEdit = hasBusinessPendingEdit(biz);
                  const isEditedExistingPending = isPending && Boolean(biz.previousApprovedData);
                  const declineNoteVal = declineNotesByKey[entry.key] ?? '';

                  return (
                    <article
                      key={entry.key}
                      className={`rounded-xl bg-[#FAF9F6] dark:bg-[#0d0b09] border p-5 flex flex-col justify-between gap-4 ${
                        hasPendingEdit || isEditedExistingPending
                          ? 'border-[#D97706]/55 dark:border-[#F59E0B]/55'
                          : 'border-[#E6E2DC] dark:border-[#26211c]'
                      }`}
                    >
                      <div className="space-y-2.5">
                        <div className="flex items-start justify-between gap-3">
                          <div className="min-w-0">
                            <div className="flex flex-wrap items-center gap-2">
                              <h3
                                dir="auto"
                                className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#f5efe6] leading-relaxed"
                              >
                                {displayName}
                              </h3>
                              {biz.submissionId && (
                                <span
                                  dir="ltr"
                                  className="font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] text-[#9C6631] dark:text-[#D4A36A]"
                                >
                                  {biz.submissionId}
                                </span>
                              )}
                            </div>
                            <p
                              dir="auto"
                              className="text-xs text-[#57534E] dark:text-[#b8aea4] mt-0.5 leading-relaxed"
                            >
                              {displayOwner ? `${displayOwner} · ${displayCategory}` : displayCategory}
                            </p>
                          </div>

                          <div className="flex flex-col items-end gap-1.5 shrink-0">
                            <span
                              className={`text-xs font-bold inline-flex items-center gap-1 px-2.5 py-1 rounded-full border ${
                                isVerified
                                  ? 'bg-[#1E4632]/12 dark:bg-[#7CD4A6]/15 border-[#1E4632]/30 dark:border-[#7CD4A6]/35 text-[#1E4632] dark:text-[#7CD4A6]'
                                  : isDeclined
                                    ? 'bg-[#7A1C24]/10 dark:bg-[#E2858D]/15 border-[#7A1C24]/30 dark:border-[#E2858D]/35 text-[#7A1C24] dark:text-[#FCA5A5]'
                                    : 'bg-[#D97706]/12 dark:bg-[#F59E0B]/15 border-[#D97706]/30 dark:border-[#F59E0B]/35 text-[#B45309] dark:text-[#FBBF24]'
                              }`}
                            >
                              {isVerified ? (
                                <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                              ) : isDeclined ? (
                                <XCircle className="w-3.5 h-3.5 shrink-0" />
                              ) : (
                                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>
                                {isVerified
                                  ? isAr
                                    ? 'موثق'
                                    : 'Verified'
                                  : isDeclined
                                    ? isAr
                                      ? 'مرفوض'
                                      : 'Declined'
                                    : isAr
                                      ? 'قيد المراجعة'
                                      : 'Pending'}
                              </span>
                            </span>

                            {(hasPendingEdit || isEditedExistingPending) && (
                              <span className="text-[11px] font-bold inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full border border-[#D97706]/45 dark:border-[#F59E0B]/45 bg-[#D97706]/12 dark:bg-[#F59E0B]/15 text-[#B45309] dark:text-[#FBBF24]">
                                <AlertTriangle className="w-3 h-3 shrink-0" />
                                <span>
                                  {isAr
                                    ? 'تعديل على مشروع قائم'
                                    : 'Edited Existing Business'}
                                </span>
                              </span>
                            )}
                          </div>
                        </div>

                        <p
                          dir="auto"
                          className="text-xs sm:text-sm text-[#57534E] dark:text-[#b8aea4] leading-relaxed"
                        >
                          {displayOfferings}
                        </p>

                        {Array.isArray(biz.photos) && biz.photos.length > 0 && (
                          <div className="flex items-center gap-2 overflow-x-auto pb-1">
                            {biz.photos.slice(0, 6).map((photoSrc, pIdx) => (
                              <img
                                key={`${entry.key}-photo-${pIdx}`}
                                src={photoSrc}
                                alt={`${displayName} ${pIdx + 1}`}
                                referrerPolicy="no-referrer"
                                className="w-16 h-12 rounded-lg object-cover border border-[#E6E2DC] dark:border-[#26211c] shrink-0"
                              />
                            ))}
                            {biz.photos.length > 6 && (
                              <span className="text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4] shrink-0">
                                +{biz.photos.length - 6}
                              </span>
                            )}
                          </div>
                        )}

                        {bizProducts.length > 0 && (
                          <div className="rounded-lg border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] divide-y divide-[#E6E2DC]/70 dark:divide-[#26211c]/70 max-h-40 overflow-y-auto">
                            {bizProducts.map((prod, prodIdx) => {
                              const rawProdName = isAr
                                ? prod.nameAr?.trim() ||
                                  (hasArabicScript(prod.name)
                                    ? prod.name
                                    : dyn?.products?.[prodIdx] ||
                                      translateOrTransliterateText(prod.nameEn || prod.name, 'ar'))
                                : prod.nameEn?.trim() ||
                                  (!hasArabicScript(prod.name)
                                    ? prod.name
                                    : dyn?.products?.[prodIdx] ||
                                      translateOrTransliterateText(prod.name, 'en'));
                              const prodDisplayName = normalizeProductUnitTranslation(
                                rawProdName,
                                isAr ? 'ar' : 'en'
                              );
                              return (
                                <div
                                  key={`${entry.key}-prod-${prodIdx}`}
                                  className="flex items-center justify-between gap-2.5 px-2.5 py-2 text-xs"
                                >
                                  <div className="flex items-center gap-2 min-w-0 flex-1">
                                    {prod.image && (
                                      <img
                                        src={prod.image}
                                        alt={prodDisplayName}
                                        referrerPolicy="no-referrer"
                                        className="w-9 h-9 rounded-md object-cover border border-[#E6E2DC] dark:border-[#26211c] shrink-0"
                                      />
                                    )}
                                    <span
                                      dir="auto"
                                      className="text-[#1C1917] dark:text-[#f5efe6] leading-relaxed break-words"
                                    >
                                      {prodDisplayName}
                                    </span>
                                  </div>
                                  <span className="shrink-0 font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
                                    {formatAedPriceDisplay(prod.price, isAr)}
                                  </span>
                                </div>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-[#57534E] dark:text-[#b8aea4]">
                          <span className="inline-flex items-center gap-1">
                            <MapPin className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                            <span>{displayTown}</span>
                          </span>
                          <span aria-hidden="true">·</span>
                          <span>{renderTextWithLtrPhones(biz.contact)}</span>
                        </div>

                        {isEditedExistingPending && biz.previousApprovedData && (() => {
                          const prev = biz.previousApprovedData!;
                          const changedFields: string[] = [];
                          if (biz.businessName.trim() !== prev.businessName.trim()) {
                            changedFields.push(isAr ? 'اسم المشروع' : 'Business Name');
                          }
                          if ((biz.arabicName || '').trim() !== (prev.arabicName || '').trim()) {
                            changedFields.push(isAr ? 'الاسم بالعربية' : 'Arabic Name');
                          }
                          if (biz.familyOwner.trim() !== prev.familyOwner.trim()) {
                            changedFields.push(isAr ? 'الأسرة / الحرفي' : 'Family / Maker');
                          }
                          if (biz.category !== prev.category) {
                            changedFields.push(isAr ? 'التخصص' : 'Specialty');
                          }
                          if (biz.town.trim() !== prev.town.trim()) {
                            changedFields.push(isAr ? 'المدينة' : 'Town');
                          }
                          if (biz.contact.trim() !== prev.contact.trim()) {
                            changedFields.push(isAr ? 'بيانات التواصل' : 'Contact');
                          }
                          if (biz.offerings.trim() !== prev.offerings.trim()) {
                            changedFields.push(isAr ? 'الوصف' : 'Offerings');
                          }
                          if (JSON.stringify(biz.products || []) !== JSON.stringify(prev.products || [])) {
                            changedFields.push(isAr ? 'المنتجات / الأسعار' : 'Products & Prices');
                          }
                          if (JSON.stringify(biz.photos || []) !== JSON.stringify(prev.photos || [])) {
                            changedFields.push(isAr ? 'الصور' : 'Photos');
                          }

                          return (
                            <div className="rounded-xl border border-[#D97706]/40 dark:border-[#F59E0B]/40 bg-[#D97706]/8 dark:bg-[#F59E0B]/10 p-3.5 space-y-2 text-xs">
                              <p className="font-bold text-[#B45309] dark:text-[#FBBF24]">
                                {isAr
                                  ? 'موقوف مؤقتًا في سوق الظفرة حتى مراجعة التعديلات'
                                  : 'Paused in Al Dhafra Souq Pending Edit Verification'}
                              </p>
                              {changedFields.length > 0 && (
                                <div className="flex flex-wrap items-center gap-1.5">
                                  <span className="text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4]">
                                    {isAr ? 'الحقول المعدلة:' : 'Edited fields:'}
                                  </span>
                                  {changedFields.map((label) => (
                                    <span
                                      key={label}
                                      className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#FFFFFF] dark:bg-[#15120f] border border-[#D97706]/35 dark:border-[#F59E0B]/35 text-[#B45309] dark:text-[#FBBF24]"
                                    >
                                      {label}
                                    </span>
                                  ))}
                                </div>
                              )}
                              <p className="text-[11px] text-[#57534E] dark:text-[#b8aea4] leading-relaxed">
                                {isAr
                                  ? 'الاعتماد ينشر البيانات المعدّلة أعلاه فورًا، والرفض يعيد النسخة المعتمدة السابقة مع حفظ أي ملاحظة.'
                                  : 'Approve / Verify keeps these edits live; Decline restores the previous approved snapshot with any note recorded.'}
                              </p>
                            </div>
                          );
                        })()}

                        {hasPendingEdit && biz.pendingUpdate && (() => {
                          const upd = biz.pendingUpdate!;
                          const pendingDyn =
                            dynamicTranslations[buildModeratorPendingCacheKey(biz.id, upd, lang)];
                          const updDisplayName = isAr
                            ? upd.arabicName?.trim() ||
                              (hasArabicScript(upd.businessName)
                                ? upd.businessName
                                : pendingDyn?.businessName ||
                                  translateOrTransliterateText(upd.businessName, 'ar'))
                            : !hasArabicScript(upd.businessName)
                              ? upd.businessName
                              : pendingDyn?.businessName ||
                                translateOrTransliterateText(upd.businessName || upd.arabicName || '', 'en');
                          const updDisplayOwner = upd.familyOwner.trim()
                            ? isAr
                              ? hasArabicScript(upd.familyOwner)
                                ? upd.familyOwner
                                : pendingDyn?.familyOwner ||
                                  translateOrTransliterateText(upd.familyOwner, 'ar')
                              : !hasArabicScript(upd.familyOwner)
                                ? upd.familyOwner
                                : pendingDyn?.familyOwner ||
                                  translateOrTransliterateText(upd.familyOwner, 'en')
                            : '';
                          const updDisplayCategory = isAr
                            ? BUSINESS_CATEGORY_AR[upd.category] || upd.category
                            : upd.category;
                          const updDisplayTown = isAr
                            ? AL_DHAFRA_TOWN_AR[upd.town] ||
                              (hasArabicScript(upd.town)
                                ? upd.town
                                : pendingDyn?.town || translateOrTransliterateText(upd.town, 'ar'))
                            : AL_DHAFRA_TOWN_AR[upd.town]
                              ? upd.town
                              : !hasArabicScript(upd.town)
                                ? upd.town
                                : pendingDyn?.town || translateOrTransliterateText(upd.town, 'en');
                          const updDisplayOfferings = isAr
                            ? hasArabicScript(upd.offerings)
                              ? upd.offerings
                              : pendingDyn?.offerings ||
                                translateOrTransliterateText(upd.offerings, 'ar')
                            : !hasArabicScript(upd.offerings)
                              ? upd.offerings
                              : pendingDyn?.offerings ||
                                translateOrTransliterateText(upd.offerings, 'en');
                          const updProducts = Array.isArray(upd.products)
                            ? upd.products.filter((p) => p && p.name.trim().length > 0)
                            : [];

                          const nameChanged = upd.businessName.trim() !== biz.businessName.trim();
                          const arabicNameChanged =
                            (upd.arabicName || '').trim() !== (biz.arabicName || '').trim();
                          const ownerChanged = upd.familyOwner.trim() !== biz.familyOwner.trim();
                          const townChanged = upd.town.trim() !== biz.town.trim();
                          const categoryChanged = upd.category !== biz.category;
                          const offeringsChanged = upd.offerings.trim() !== biz.offerings.trim();
                          const contactChanged = upd.contact.trim() !== biz.contact.trim();

                          const editedTag = (changed: boolean) =>
                            changed ? (
                              <span className="text-[10px] font-bold uppercase tracking-wider px-1.5 py-0.5 rounded bg-[#D97706]/15 dark:bg-[#F59E0B]/20 text-[#B45309] dark:text-[#FBBF24]">
                                {isAr ? 'معدّل' : 'Edited'}
                              </span>
                            ) : null;

                          return (
                            <div className="rounded-xl border border-[#D97706]/45 dark:border-[#F59E0B]/45 bg-[#D97706]/8 dark:bg-[#F59E0B]/10 p-4 space-y-3">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <span className="text-[11px] font-bold uppercase tracking-wider text-[#B45309] dark:text-[#FBBF24]">
                                  {isAr
                                    ? 'تفاصيل التعديل المقترح (تبقى القائمة الحالية منشورة حتى الاعتماد)'
                                    : 'Proposed Edit Details (Live Listing Remains Intact Until Approved)'}
                                </span>
                                <span className="text-[11px] text-[#57534E] dark:text-[#b8aea4] tabular-nums">
                                  {formatShortDate(upd.submittedAt, isAr)}
                                </span>
                              </div>

                              <dl className="grid grid-cols-1 sm:grid-cols-2 gap-x-4 gap-y-2 text-xs">
                                <div className="space-y-0.5">
                                  <dt className="text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4] flex items-center gap-1.5">
                                    <span>{isAr ? 'اسم المشروع' : 'Business Name'}</span>
                                    {editedTag(nameChanged)}
                                  </dt>
                                  <dd dir="auto" className="font-semibold text-[#1C1917] dark:text-[#f5efe6] break-words">
                                    {upd.businessName}
                                    {updDisplayName && updDisplayName.trim() !== upd.businessName.trim()
                                      ? ` (${updDisplayName})`
                                      : ''}
                                  </dd>
                                </div>

                                {(upd.arabicName?.trim() || biz.arabicName?.trim()) && (
                                  <div className="space-y-0.5">
                                    <dt className="text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4] flex items-center gap-1.5">
                                      <span>{isAr ? 'الاسم بالعربية' : 'Arabic Name'}</span>
                                      {editedTag(arabicNameChanged)}
                                    </dt>
                                    <dd dir="rtl" className="font-semibold text-[#1C1917] dark:text-[#f5efe6] break-words">
                                      {upd.arabicName?.trim() ||
                                        (isAr ? '— (تمت إزالته)' : '— (Cleared)')}
                                    </dd>
                                  </div>
                                )}

                                {(updDisplayOwner || biz.familyOwner) && (
                                  <div className="space-y-0.5">
                                    <dt className="text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4] flex items-center gap-1.5">
                                      <span>{isAr ? 'الأسرة / الحرفي' : 'Family / Maker'}</span>
                                      {editedTag(ownerChanged)}
                                    </dt>
                                    <dd dir="auto" className="text-[#1C1917] dark:text-[#f5efe6] break-words">
                                      {updDisplayOwner || '—'}
                                    </dd>
                                  </div>
                                )}

                                <div className="space-y-0.5">
                                  <dt className="text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4] flex items-center gap-1.5">
                                    <span>{isAr ? 'التخصص الحرفي' : 'Specialty'}</span>
                                    {editedTag(categoryChanged)}
                                  </dt>
                                  <dd dir="auto" className="text-[#1C1917] dark:text-[#f5efe6]">
                                    {updDisplayCategory}
                                  </dd>
                                </div>

                                <div className="space-y-0.5">
                                  <dt className="text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4] flex items-center gap-1.5">
                                    <span>{isAr ? 'المدينة / الواحة' : 'Town / Oasis'}</span>
                                    {editedTag(townChanged)}
                                  </dt>
                                  <dd dir="auto" className="text-[#1C1917] dark:text-[#f5efe6]">
                                    {updDisplayTown}
                                  </dd>
                                </div>

                                <div className="space-y-0.5">
                                  <dt className="text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4] flex items-center gap-1.5">
                                    <span>{isAr ? 'بيانات التواصل' : 'Contact Details'}</span>
                                    {editedTag(contactChanged)}
                                  </dt>
                                  <dd className="text-[#1C1917] dark:text-[#f5efe6] break-words space-y-0.5">
                                    <div>{renderTextWithLtrPhones(upd.contact)}</div>
                                    {upd.contactChannels && (
                                      <div className="text-[11px] text-[#57534E] dark:text-[#b8aea4] flex flex-wrap gap-x-2.5 gap-y-0.5">
                                        {upd.contactChannels.phone && (
                                          <span>
                                            {isAr ? 'هاتف:' : 'Phone:'}{' '}
                                            {renderTextWithLtrPhones(upd.contactChannels.phone)}
                                          </span>
                                        )}
                                        {upd.contactChannels.whatsapp && (
                                          <span>
                                            {isAr ? 'واتساب:' : 'WhatsApp:'}{' '}
                                            {renderTextWithLtrPhones(upd.contactChannels.whatsapp)}
                                          </span>
                                        )}
                                        {upd.contactChannels.website && (
                                          <span dir="ltr" className="break-all">
                                            {upd.contactChannels.website}
                                          </span>
                                        )}
                                      </div>
                                    )}
                                  </dd>
                                </div>

                                <div className="sm:col-span-2 space-y-0.5">
                                  <dt className="text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4] flex items-center gap-1.5">
                                    <span>{isAr ? 'الوصف وما يقدمه المشروع' : 'Description / Offerings'}</span>
                                    {editedTag(offeringsChanged)}
                                  </dt>
                                  <dd dir="auto" className="text-[#1C1917] dark:text-[#f5efe6] leading-relaxed break-words">
                                    {updDisplayOfferings}
                                  </dd>
                                </div>
                              </dl>

                              {Array.isArray(upd.photos) && upd.photos.length > 0 && (
                                <div className="space-y-1">
                                  <p className="text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4]">
                                    {isAr ? 'الصور المقترحة' : 'Proposed Photos'}
                                  </p>
                                  <div className="flex flex-wrap gap-2">
                                    {upd.photos.map((photoUrl, pIdx) => (
                                      <img
                                        key={`${entry.key}-upd-photo-${pIdx}`}
                                        src={photoUrl}
                                        alt={`${updDisplayName} ${pIdx + 1}`}
                                        referrerPolicy="no-referrer"
                                        className="w-12 h-12 rounded-lg object-cover border border-[#E6E2DC] dark:border-[#26211c]"
                                      />
                                    ))}
                                  </div>
                                </div>
                              )}

                              {updProducts.length > 0 && (
                                <div className="space-y-1">
                                  <p className="text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4]">
                                    {isAr
                                      ? `المنتجات والأسعار المقترحة (${updProducts.length})`
                                      : `Proposed Products & Prices (${updProducts.length})`}
                                  </p>
                                  <div className="rounded-lg border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] divide-y divide-[#E6E2DC]/70 dark:divide-[#26211c]/70 max-h-44 overflow-y-auto">
                                    {updProducts.map((prod, uIdx) => {
                                      const rawUpdProdName = isAr
                                        ? prod.nameAr?.trim() ||
                                          (hasArabicScript(prod.name)
                                            ? prod.name
                                            : pendingDyn?.products?.[uIdx] ||
                                              translateOrTransliterateText(prod.nameEn || prod.name, 'ar'))
                                        : prod.nameEn?.trim() ||
                                          (!hasArabicScript(prod.name)
                                            ? prod.name
                                            : pendingDyn?.products?.[uIdx] ||
                                              translateOrTransliterateText(prod.name, 'en'));
                                      const updProdName = normalizeProductUnitTranslation(
                                        rawUpdProdName,
                                        isAr ? 'ar' : 'en'
                                      );
                                      return (
                                        <div
                                          key={`${entry.key}-upd-prod-${uIdx}`}
                                          className="flex items-center justify-between gap-2.5 px-2.5 py-1.5 text-xs"
                                        >
                                          <div className="flex items-center gap-2 min-w-0 flex-1">
                                            {prod.image && (
                                              <img
                                                src={prod.image}
                                                alt={updProdName}
                                                referrerPolicy="no-referrer"
                                                className="w-8 h-8 rounded-md object-cover border border-[#E6E2DC] dark:border-[#26211c] shrink-0"
                                              />
                                            )}
                                            <span
                                              dir="auto"
                                              className="text-[#1C1917] dark:text-[#f5efe6] leading-relaxed break-words"
                                            >
                                              {updProdName}
                                            </span>
                                          </div>
                                          <span className="shrink-0 font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
                                            {formatAedPriceDisplay(prod.price, isAr)}
                                          </span>
                                        </div>
                                      );
                                    })}
                                  </div>
                                </div>
                              )}

                              {!entry.sheetOnly && (
                                <div className="space-y-2 pt-1">
                                  <div>
                                    <label
                                      htmlFor={`decline-edit-note-${entry.key}`}
                                      className="sr-only"
                                    >
                                      {isAr
                                        ? 'ملاحظة اختيارية عند رفض التعديل'
                                        : 'Optional decline note for proposed edit'}
                                    </label>
                                    <input
                                      id={`decline-edit-note-${entry.key}`}
                                      type="text"
                                      maxLength={200}
                                      value={declineNoteVal}
                                      onChange={(e) =>
                                        setDeclineNotesByKey((prev) => ({
                                          ...prev,
                                          [entry.key]: e.target.value,
                                        }))
                                      }
                                      placeholder={
                                        isAr
                                          ? 'ملاحظة قصيرة اختيارية عند رفض التعديل (تُحفظ دون حذف المشروع القائم)...'
                                          : 'Optional short decline note (saved without affecting the live listing)...'
                                      }
                                      className="w-full min-h-[36px] px-3 py-1.5 rounded-lg border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-xs text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24]"
                                    />
                                  </div>

                                  <div className="flex flex-wrap items-center gap-2">
                                    <button
                                      type="button"
                                      disabled={busy || Boolean(deletingBusinessKey)}
                                      onClick={() => handleResolvePendingUpdate(entry, 'approve')}
                                      className="ramsa-btn-tactile min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-50 cursor-pointer"
                                    >
                                      {busy ? (
                                        <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                      ) : (
                                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                      )}
                                      <span>
                                        {isAr ? 'اعتماد ونشر التعديل' : 'Approve Update'}
                                      </span>
                                    </button>
                                    <button
                                      type="button"
                                      disabled={busy || Boolean(deletingBusinessKey)}
                                      onClick={() => handleResolvePendingUpdate(entry, 'decline')}
                                      className="ramsa-btn-tactile min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[#7A1C24]/40 dark:border-[#FCA5A5]/40 bg-[#FFFFFF] dark:bg-[#15120f] text-[#7A1C24] dark:text-[#FCA5A5] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#7A1C24]/10 disabled:opacity-50 cursor-pointer"
                                    >
                                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                                      <span>
                                        {isAr ? 'رفض التعديل وإبقاء القديم' : 'Decline Update'}
                                      </span>
                                    </button>
                                  </div>
                                </div>
                              )}
                            </div>
                          );
                        })()}

                        {hasPendingEdit && !biz.pendingUpdate && !entry.sheetOnly && (
                          <div className="rounded-xl border border-[#D97706]/45 dark:border-[#F59E0B]/45 bg-[#D97706]/8 dark:bg-[#F59E0B]/10 p-3.5 space-y-2.5">
                            <p className="text-xs font-semibold text-[#B45309] dark:text-[#FBBF24]">
                              {isAr
                                ? 'يوجد وسم تعديل قيد المراجعة لهذا المشروع دون تفاصيل إضافية.'
                                : 'This listing has a pending edit flag awaiting moderator confirmation.'}
                            </p>
                            <div className="flex flex-wrap items-center gap-2">
                              <button
                                type="button"
                                disabled={busy || Boolean(deletingBusinessKey)}
                                onClick={() => handleResolvePendingUpdate(entry, 'approve')}
                                className="ramsa-btn-tactile min-h-[36px] px-3.5 py-1.5 rounded-lg bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-50 cursor-pointer"
                              >
                                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                                <span>{isAr ? 'اعتماد وإبقاء النشر' : 'Approve & Clear Flag'}</span>
                              </button>
                              <button
                                type="button"
                                disabled={busy || Boolean(deletingBusinessKey)}
                                onClick={() => handleResolvePendingUpdate(entry, 'decline')}
                                className="ramsa-btn-tactile min-h-[36px] px-3.5 py-1.5 rounded-lg border border-[#7A1C24]/40 dark:border-[#FCA5A5]/40 bg-[#FFFFFF] dark:bg-[#15120f] text-[#7A1C24] dark:text-[#FCA5A5] text-xs font-semibold inline-flex items-center gap-1.5 hover:bg-[#7A1C24]/10 disabled:opacity-50 cursor-pointer"
                              >
                                <XCircle className="w-3.5 h-3.5 shrink-0" />
                                <span>{isAr ? 'رفض وإبقاء القديم' : 'Decline Edit'}</span>
                              </button>
                            </div>
                          </div>
                        )}

                        {(isDeclined || (isVerified && !hasPendingEdit)) && biz.declineNote && (
                          <div className="rounded-lg bg-[#7A1C24]/6 dark:bg-[#450A0A]/35 border border-[#7A1C24]/25 dark:border-[#7F1D1D] px-3 py-2 text-xs text-[#1C1917] dark:text-[#f5efe6]">
                            <span className="font-bold text-[#7A1C24] dark:text-[#FCA5A5]">
                              {isVerified
                                ? isAr
                                  ? 'ملاحظة رفض التعديل الأخير: '
                                  : 'Last Edit Decline Note: '
                                : isAr
                                  ? 'ملاحظة الرفض: '
                                  : 'Decline Note: '}
                            </span>
                            <span>{biz.declineNote}</span>
                          </div>
                        )}
                      </div>

                      <div className="space-y-2.5 pt-3 border-t border-[#E6E2DC] dark:border-[#26211c]">
                        {!entry.sheetOnly && isPending && (
                          <div>
                            <label
                              htmlFor={`decline-note-${entry.key}`}
                              className="sr-only"
                            >
                              {isAr
                                ? 'ملاحظة رفض اختيارية'
                                : 'Optional decline note for applicant'}
                            </label>
                            <input
                              id={`decline-note-${entry.key}`}
                              type="text"
                              maxLength={200}
                              value={declineNoteVal}
                              onChange={(e) =>
                                setDeclineNotesByKey((prev) => ({
                                  ...prev,
                                  [entry.key]: e.target.value,
                                }))
                              }
                              placeholder={
                                isAr
                                  ? 'ملاحظة قصيرة اختيارية عند الرفض (تظهر للمتقدم)...'
                                  : 'Optional short decline note (shown to applicant if declined)...'
                              }
                              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-xs text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24]"
                            />
                          </div>
                        )}

                        <div className="flex flex-wrap items-center justify-between gap-2.5">
                          <span className="text-[11px] text-[#57534E] dark:text-[#b8aea4] tabular-nums">
                            {formatShortDate(biz.createdAt, isAr)}
                          </span>

                          {confirmDeleteBusinessKey === entry.key ? (
                            <div
                              role="alertdialog"
                              aria-label={
                                isAr
                                  ? `تأكيد حذف ${displayName}`
                                  : `Confirm deletion of ${displayName}`
                              }
                              className="flex flex-wrap items-center gap-2"
                            >
                              <span className="text-xs font-semibold text-[#7A1C24] dark:text-[#FCA5A5]">
                                {isAr ? 'حذف نهائي؟' : 'Delete permanently?'}
                              </span>
                              <button
                                type="button"
                                disabled={deletingBusinessKey === entry.key}
                                onClick={() => {
                                  onPlayClick();
                                  setConfirmDeleteBusinessKey(null);
                                }}
                                className="min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6] cursor-pointer"
                              >
                                {isAr ? 'إلغاء' : 'Cancel'}
                              </button>
                              <button
                                type="button"
                                disabled={deletingBusinessKey === entry.key}
                                onClick={() => handleConfirmDeleteBusiness(entry)}
                                className="ramsa-btn-tactile min-h-[40px] px-3.5 py-1.5 rounded-xl bg-[#7A1C24] dark:bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-60 cursor-pointer"
                              >
                                {deletingBusinessKey === entry.key ? (
                                  <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                ) : (
                                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span>
                                  {isAr ? 'تأكيد الحذف' : 'Confirm Delete'}
                                </span>
                              </button>
                            </div>
                          ) : (
                            <div className="flex flex-wrap items-center gap-2">
                              {entry.sheetOnly ? (
                                <span className="text-xs font-semibold text-[#57534E] dark:text-[#b8aea4]">
                                  {isAr ? 'معتمد عبر سجل الظفرة' : 'Verified via Archive Sheet'}
                                </span>
                              ) : isPending ? (
                                <>
                                  <button
                                    type="button"
                                    disabled={busy || Boolean(deletingBusinessKey)}
                                    onClick={() =>
                                      handleUpdateBusinessStatus(entry, 'verified', 'approve')
                                    }
                                    className="ramsa-btn-tactile min-h-[40px] px-4 py-1.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-50 cursor-pointer"
                                  >
                                    {busy ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                    ) : (
                                      <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                    )}
                                    <span>{isAr ? 'اعتماد / توثيق' : 'Approve / Verify'}</span>
                                  </button>

                                  <button
                                    type="button"
                                    disabled={busy || Boolean(deletingBusinessKey)}
                                    onClick={() =>
                                      handleUpdateBusinessStatus(entry, 'declined', 'decline')
                                    }
                                    className="ramsa-btn-tactile min-h-[40px] px-4 py-1.5 rounded-xl bg-[#7A1C24] dark:bg-[#B91C1C] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-50 cursor-pointer"
                                  >
                                    {busy ? (
                                      <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                    ) : (
                                      <XCircle className="w-3.5 h-3.5 shrink-0" />
                                    )}
                                    <span>{isAr ? 'رفض الطلب' : 'Decline'}</span>
                                  </button>
                                </>
                              ) : isVerified ? (
                                <button
                                  type="button"
                                  disabled={busy || Boolean(deletingBusinessKey)}
                                  onClick={() =>
                                    handleUpdateBusinessStatus(entry, 'declined', 'revoke')
                                  }
                                  className="ramsa-btn-tactile min-h-[40px] px-4 py-1.5 rounded-xl border border-[#7A1C24]/40 dark:border-[#e56b55]/45 bg-[#FFFFFF] dark:bg-[#15120f] text-[#7A1C24] dark:text-[#FCA5A5] hover:bg-[#7A1C24] hover:text-white text-xs font-semibold inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                                >
                                  {busy ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                  ) : (
                                    <ShieldOff className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>{isAr ? 'إلغاء التوثيق' : 'Revoke Verification'}</span>
                                </button>
                              ) : (
                                <button
                                  type="button"
                                  disabled={busy || Boolean(deletingBusinessKey)}
                                  onClick={() =>
                                    handleUpdateBusinessStatus(entry, 'verified', 'approve')
                                  }
                                  className="ramsa-btn-tactile min-h-[40px] px-4 py-1.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5 hover:opacity-95 disabled:opacity-50 cursor-pointer"
                                >
                                  {busy ? (
                                    <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                                  ) : (
                                    <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
                                  )}
                                  <span>{isAr ? 'اعتماد / توثيق' : 'Approve / Verify'}</span>
                                </button>
                              )}

                              <button
                                type="button"
                                disabled={busy || Boolean(deletingBusinessKey) || editSaving}
                                onClick={() => openEditListingModal(entry)}
                                className="ramsa-btn-tactile min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#9C6631]/45 dark:border-[#D4A36A]/45 bg-[#FFFFFF] dark:bg-[#15120f] text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:bg-[#9C6631]/10 dark:hover:bg-[#D4A36A]/10 transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                              >
                                <Pencil className="w-3.5 h-3.5 shrink-0" />
                                <span>{isAr ? 'تعديل المشروع' : 'Edit Listing'}</span>
                              </button>

                              <button
                                type="button"
                                disabled={busy || Boolean(deletingBusinessKey) || editSaving}
                                onClick={() => {
                                  onPlayClick();
                                  setConfirmDeleteBusinessKey(entry.key);
                                }}
                                className="min-h-[40px] px-3.5 py-1.5 rounded-xl border border-[#7A1C24]/35 dark:border-[#e56b55]/40 bg-[#FFFFFF] dark:bg-[#15120f] text-xs font-semibold text-[#7A1C24] dark:text-[#FCA5A5] hover:bg-[#7A1C24] hover:text-white transition-colors inline-flex items-center gap-1.5 disabled:opacity-50 cursor-pointer"
                              >
                                <Trash2 className="w-3.5 h-3.5 shrink-0" />
                                <span>{isAr ? 'حذف المشروع' : 'Delete Business'}</span>
                              </button>
                            </div>
                          )}
                        </div>
                      </div>
                    </article>
                  );
                })}
              </div>
            )}
          </div>
          <SaduTrimDivider compact animate={false} />
        </section>
      )}

      {/* Direct Moderator Edit Listing Modal */}
      {editingEntry &&
        typeof document !== 'undefined' &&
        createPortal(
          <div
            role="presentation"
            dir={isAr ? 'rtl' : 'ltr'}
            lang={lang}
            onClick={(e) => {
              if (e.target === e.currentTarget && !editSaving) {
                setEditingEntry(null);
                setEditError(null);
              }
            }}
            className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/55 backdrop-blur-xs overflow-y-auto"
          >
            <div
              role="dialog"
              aria-modal="true"
              aria-labelledby="moderator-edit-listing-title"
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-2xl max-h-[92vh] flex flex-col rounded-2xl bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] shadow-2xl overflow-hidden text-[#1C1917] dark:text-[#f5efe6]"
            >
              <SaduTrimDivider compact animate={false} />

              <div className="p-4 sm:p-6 bg-[#FAF9F6] dark:bg-[#0d0b09] border-b border-[#E6E2DC] dark:border-[#26211c] flex items-start justify-between gap-3 shrink-0">
                <div className="min-w-0">
                  <p className="text-[11px] font-semibold uppercase tracking-[0.18em] text-[#9C6631] dark:text-[#D4A36A]">
                    {isAr ? 'تعديل مباشر من المشرف' : 'MODERATOR DIRECT LISTING EDIT'}
                  </p>
                  <h2
                    id="moderator-edit-listing-title"
                    className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#f5efe6] mt-0.5 truncate"
                  >
                    {isAr
                      ? `تعديل: ${editingEntry.business.businessName}`
                      : `Edit Listing: ${editingEntry.business.businessName}`}
                  </h2>
                  {editingEntry.business.submissionId && (
                    <span
                      dir="ltr"
                      className="inline-block mt-1 font-mono text-[11px] font-bold px-2 py-0.5 rounded-md bg-[#FFFFFF] dark:bg-[#15120f] border border-[#E6E2DC] dark:border-[#26211c] text-[#9C6631] dark:text-[#D4A36A]"
                    >
                      {editingEntry.business.submissionId}
                    </span>
                  )}
                </div>

                <button
                  type="button"
                  disabled={editSaving}
                  onClick={() => {
                    onPlayClick();
                    setEditingEntry(null);
                    setEditError(null);
                  }}
                  aria-label={isAr ? 'إغلاق' : 'Close dialog'}
                  className="min-h-[36px] min-w-[36px] rounded-lg border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-[#57534E] dark:text-[#b8aea4] hover:border-[#7A1C24] flex items-center justify-center cursor-pointer shrink-0"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form
                onSubmit={handleSaveModeratorBusinessEdit}
                noValidate
                className="p-4 sm:p-6 space-y-4 overflow-y-auto"
              >
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                  <div className="space-y-1">
                    <label
                      htmlFor="mod-edit-business-name"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6]"
                    >
                      {isAr ? 'اسم المشروع / الورشة *' : 'Business / Workshop Name *'}
                    </label>
                    <input
                      id="mod-edit-business-name"
                      type="text"
                      required
                      maxLength={120}
                      value={editBusinessName}
                      onChange={(e) => setEditBusinessName(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="mod-edit-arabic-name"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6]"
                    >
                      {isAr ? 'الاسم بالعربية (اختياري)' : 'Arabic Name (Optional)'}
                    </label>
                    <input
                      id="mod-edit-arabic-name"
                      type="text"
                      dir="rtl"
                      maxLength={120}
                      value={editArabicName}
                      onChange={(e) => setEditArabicName(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="mod-edit-family-owner"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6]"
                    >
                      {isAr ? 'اسم الأسرة / الحرفي (اختياري)' : 'Family / Maker Name (Optional)'}
                    </label>
                    <input
                      id="mod-edit-family-owner"
                      type="text"
                      maxLength={100}
                      value={editFamilyOwner}
                      onChange={(e) => setEditFamilyOwner(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24]"
                    />
                  </div>

                  <div className="space-y-1">
                    <label
                      htmlFor="mod-edit-town"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6]"
                    >
                      {isAr ? 'المدينة / الواحة في الظفرة *' : 'Al Dhafra Town / Oasis *'}
                    </label>
                    <select
                      id="mod-edit-town"
                      value={editTown}
                      onChange={(e) => setEditTown(e.target.value)}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24]"
                    >
                      {!(AL_DHAFRA_TOWNS as readonly string[]).includes(editTown) &&
                        editTown.trim().length > 0 && (
                          <option value={editTown}>{editTown}</option>
                        )}
                      {AL_DHAFRA_TOWNS.map((t) => (
                        <option key={t} value={t}>
                          {isAr ? AL_DHAFRA_TOWN_AR[t] || t : t}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label
                      htmlFor="mod-edit-category"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6]"
                    >
                      {isAr ? 'التخصص الحرفي أو الإنتاجي *' : 'Craft or Harvest Specialty *'}
                    </label>
                    <select
                      id="mod-edit-category"
                      value={editCategory}
                      onChange={(e) => setEditCategory(e.target.value as BusinessCategory)}
                      className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24]"
                    >
                      {BUSINESS_CATEGORIES.map((c) => (
                        <option key={c} value={c}>
                          {isAr ? BUSINESS_CATEGORY_AR[c] || c : c}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="sm:col-span-2 space-y-1">
                    <label
                      htmlFor="mod-edit-offerings"
                      className="block text-xs font-semibold text-[#1C1917] dark:text-[#f5efe6]"
                    >
                      {isAr ? 'ما الذي يقدمه هذا المشروع؟ *' : 'What This Business Offers *'}
                    </label>
                    <textarea
                      id="mod-edit-offerings"
                      required
                      rows={3}
                      maxLength={600}
                      value={editOfferings}
                      onChange={(e) => setEditOfferings(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24] resize-y"
                    />
                  </div>
                </div>

                {/* Contact Channels */}
                <div className="rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] p-3.5 space-y-3">
                  <p className="text-xs font-bold text-[#1C1917] dark:text-[#f5efe6]">
                    {isAr
                      ? 'قنوات التواصل المفعّلة (اختر قناة واحدة على الأقل) *'
                      : 'Active Contact Channels (Select at least one) *'}
                  </p>

                  <div className="flex flex-wrap gap-2">
                    <button
                      type="button"
                      onClick={() => handleToggleEditChannel('phone')}
                      aria-pressed={editSelectedChannels.phone}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        editSelectedChannels.phone
                          ? 'bg-[#7A1C24] dark:bg-[#9C323D] border-[#7A1C24] text-white'
                          : 'bg-[#FFFFFF] dark:bg-[#15120f] border-[#E6E2DC] dark:border-[#26211c] text-[#57534E] dark:text-[#b8aea4]'
                      }`}
                    >
                      <PhoneCall className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAr ? 'الهاتف' : 'Phone'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleEditChannel('whatsapp')}
                      aria-pressed={editSelectedChannels.whatsapp}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        editSelectedChannels.whatsapp
                          ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] text-white'
                          : 'bg-[#FFFFFF] dark:bg-[#15120f] border-[#E6E2DC] dark:border-[#26211c] text-[#57534E] dark:text-[#b8aea4]'
                      }`}
                    >
                      <MessageCircle className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAr ? 'واتساب' : 'WhatsApp'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleEditChannel('website')}
                      aria-pressed={editSelectedChannels.website}
                      className={`min-h-[38px] px-3 py-1.5 rounded-xl border text-xs font-semibold inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        editSelectedChannels.website
                          ? 'bg-[#9C6631] dark:bg-[#D4A36A] border-[#9C6631] text-white dark:text-[#0d0b09]'
                          : 'bg-[#FFFFFF] dark:bg-[#15120f] border-[#E6E2DC] dark:border-[#26211c] text-[#57534E] dark:text-[#b8aea4]'
                      }`}
                    >
                      <Globe className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAr ? 'الموقع الإلكتروني' : 'Website'}</span>
                    </button>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    {editSelectedChannels.phone && (
                      <div className="space-y-1">
                        <label
                          htmlFor="mod-edit-phone"
                          className="block text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4]"
                        >
                          {isAr ? 'رقم الهاتف *' : 'Phone Number *'}
                        </label>
                        <input
                          id="mod-edit-phone"
                          type="tel"
                          dir="ltr"
                          value={editPhoneInput}
                          onChange={(e) => setEditPhoneInput(e.target.value)}
                          placeholder="+971 50 555 0192"
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24]"
                        />
                      </div>
                    )}

                    {editSelectedChannels.whatsapp && (
                      <div className="space-y-1">
                        <label
                          htmlFor="mod-edit-whatsapp"
                          className="block text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4]"
                        >
                          {isAr ? 'رقم واتساب *' : 'WhatsApp Number *'}
                        </label>
                        <input
                          id="mod-edit-whatsapp"
                          type="tel"
                          dir="ltr"
                          value={editWhatsappInput}
                          onChange={(e) => setEditWhatsappInput(e.target.value)}
                          placeholder="+971 50 555 0192"
                          className="w-full min-h-[40px] px-3 py-1.5 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#1E4632]"
                        />
                      </div>
                    )}

                    {editSelectedChannels.website && (
                      <div className="sm:col-span-2 space-y-1">
                        <label
                          htmlFor="mod-edit-website"
                          className="block text-[11px] font-semibold text-[#57534E] dark:text-[#b8aea4]"
                        >
                          {isAr ? 'رابط الموقع الإلكتروني *' : 'Website URL *'}
                        </label>
                        <div className="relative">
                          <ExternalLink className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] absolute top-1/2 -translate-y-1/2 start-3 pointer-events-none" />
                          <input
                            id="mod-edit-website"
                            type="url"
                            dir="ltr"
                            value={editWebsiteInput}
                            onChange={(e) => setEditWebsiteInput(e.target.value)}
                            placeholder="https://example.ae"
                            className="w-full min-h-[40px] ps-9 pe-3 py-1.5 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] text-sm text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#9C6631]"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                </div>

                {/* Products & Numeric-Only AED Pricing */}
                <div className="rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] p-3.5 space-y-3">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <p className="text-xs font-bold text-[#1C1917] dark:text-[#f5efe6]">
                      {isAr
                        ? 'المنتجات والأسعار (بالدرهم الإماراتي — أرقام فقط) *'
                        : 'Products & Prices (Numeric AED Only) *'}
                    </p>
                    <button
                      type="button"
                      onClick={handleAddEditProductRow}
                      className="min-h-[34px] px-3 py-1 rounded-xl border border-[#1E4632]/40 dark:border-[#7CD4A6]/40 bg-[#FFFFFF] dark:bg-[#15120f] text-[#1E4632] dark:text-[#7CD4A6] text-xs font-semibold inline-flex items-center gap-1 hover:bg-[#1E4632]/10 cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5 shrink-0" />
                      <span>{isAr ? 'إضافة منتج' : 'Add Product'}</span>
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {editProductRows.map((row, idx) => (
                      <div
                        key={`mod-edit-prod-${idx}`}
                        className="rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FFFFFF] dark:bg-[#15120f] p-2.5 space-y-2"
                      >
                        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2 items-center">
                          <div className="sm:col-span-7">
                            <input
                              type="text"
                              maxLength={140}
                              value={row.name}
                              onChange={(e) =>
                                handleUpdateEditProductRow(idx, 'name', e.target.value)
                              }
                              aria-label={isAr ? `اسم المنتج ${idx + 1}` : `Product ${idx + 1} name`}
                              placeholder={
                                isAr ? 'مثال: تمر خلاص ليوا (1 كجم)' : 'e.g. Liwa Khalas Dates (1 kg)'
                              }
                              className="w-full min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] text-xs text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#7A1C24]"
                            />
                          </div>

                          <div className="sm:col-span-4 relative flex items-center">
                            <input
                              type="text"
                              inputMode="decimal"
                              dir="ltr"
                              maxLength={18}
                              value={row.price}
                              onChange={(e) =>
                                handleUpdateEditProductRow(idx, 'price', e.target.value)
                              }
                              aria-label={
                                isAr
                                  ? `سعر المنتج ${idx + 1} بالدرهم`
                                  : `Product ${idx + 1} price in AED`
                              }
                              placeholder="0"
                              className="w-full min-h-[38px] ps-3 pe-14 py-1.5 rounded-lg border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] text-xs font-semibold tabular-nums text-[#1C1917] dark:text-[#f5efe6] focus:outline-none focus:border-[#1E4632]"
                            />
                            <span className="absolute end-2.5 text-[11px] font-bold text-[#1E4632] dark:text-[#7CD4A6] pointer-events-none">
                              {isAr ? 'درهم' : 'AED'}
                            </span>
                          </div>

                          <div className="sm:col-span-1 flex justify-end">
                            <button
                              type="button"
                              onClick={() => handleRemoveEditProductRow(idx)}
                              aria-label={isAr ? `حذف المنتج ${idx + 1}` : `Remove product ${idx + 1}`}
                              className="min-h-[36px] min-w-[36px] rounded-lg border border-[#E6E2DC] dark:border-[#26211c] text-[#7A1C24] dark:text-[#FCA5A5] hover:bg-[#7A1C24]/10 flex items-center justify-center cursor-pointer"
                            >
                              <Trash2 className="w-3.5 h-3.5" />
                            </button>
                          </div>
                        </div>

                        <div className="flex flex-wrap items-center gap-2 pt-0.5">
                          {row.image ? (
                            <div className="inline-flex items-center gap-2 rounded-lg border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] px-2 py-1">
                              <img
                                src={row.image}
                                alt={row.name || `Product ${idx + 1}`}
                                referrerPolicy="no-referrer"
                                className="w-8 h-8 rounded object-cover"
                              />
                              <button
                                type="button"
                                onClick={() => handleRemoveEditProductPhoto(idx)}
                                className="text-[11px] font-semibold text-[#7A1C24] dark:text-[#FCA5A5] hover:underline cursor-pointer"
                              >
                                {isAr ? 'إزالة الصورة' : 'Remove photo'}
                              </button>
                            </div>
                          ) : (
                            <label className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-[#9C6631] dark:text-[#D4A36A] hover:underline cursor-pointer">
                              {editCompressingRowIdx === idx ? (
                                <Loader2 className="w-3.5 h-3.5 animate-spin shrink-0" />
                              ) : (
                                <ImagePlus className="w-3.5 h-3.5 shrink-0" />
                              )}
                              <span>
                                {isAr ? 'إرفاق صورة للمنتج (اختياري)' : 'Attach product photo (optional)'}
                              </span>
                              <input
                                type="file"
                                accept="image/*"
                                className="sr-only"
                                disabled={editCompressingRowIdx !== null}
                                onChange={(e) => handleEditProductPhotoSelected(idx, e)}
                              />
                            </label>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                </div>

                {/* Existing Gallery Photos (Preserve or remove) */}
                {editPhotos.length > 0 && (
                  <div className="rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-[#FAF9F6] dark:bg-[#0d0b09] p-3.5 space-y-2">
                    <p className="text-xs font-bold text-[#1C1917] dark:text-[#f5efe6]">
                      {isAr ? 'صور المعرض الحالية' : 'Current Gallery Photos'}
                    </p>
                    <div className="flex flex-wrap gap-2">
                      {editPhotos.map((photoUrl, pIdx) => (
                        <div
                          key={`mod-edit-gallery-${pIdx}`}
                          className="relative rounded-lg border border-[#E6E2DC] dark:border-[#26211c] overflow-hidden"
                        >
                          <img
                            src={photoUrl}
                            alt={`Gallery ${pIdx + 1}`}
                            referrerPolicy="no-referrer"
                            className="w-16 h-12 object-cover"
                          />
                          <button
                            type="button"
                            onClick={() => {
                              onPlayClick();
                              setEditPhotos((prev) => prev.filter((_, i) => i !== pIdx));
                            }}
                            aria-label={isAr ? 'حذف الصورة' : 'Remove gallery photo'}
                            className="absolute top-0.5 end-0.5 w-5 h-5 rounded-full bg-[#1C1917]/80 text-white flex items-center justify-center cursor-pointer"
                          >
                            <X className="w-3 h-3" />
                          </button>
                        </div>
                      ))}
                    </div>
                  </div>
                )}

                {editError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[#7A1C24]/40 dark:border-[#FCA5A5]/40 bg-[#7A1C24]/10 dark:bg-[#450A0A]/60 px-3.5 py-2.5 text-xs font-medium text-[#7A1C24] dark:text-[#FCA5A5]"
                  >
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                    <span>{editError}</span>
                  </div>
                )}

                <div className="flex flex-wrap items-center justify-end gap-2.5 pt-2 border-t border-[#E6E2DC] dark:border-[#26211c]">
                  <button
                    type="button"
                    disabled={editSaving}
                    onClick={() => {
                      onPlayClick();
                      setEditingEntry(null);
                      setEditError(null);
                    }}
                    className="min-h-[42px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#26211c] bg-transparent text-xs sm:text-sm font-semibold text-[#57534E] dark:text-[#b8aea4] hover:border-[#9C6631] disabled:opacity-50 cursor-pointer"
                  >
                    {isAr ? 'إلغاء' : 'Cancel'}
                  </button>

                  <button
                    type="submit"
                    disabled={editSaving || editCompressingRowIdx !== null}
                    className="ramsa-btn-tactile min-h-[42px] px-5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-60 cursor-pointer"
                  >
                    {editSaving ? (
                      <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                    ) : (
                      <Check className="w-4 h-4 shrink-0" />
                    )}
                    <span>{isAr ? 'حفظ التعديلات' : 'Save Changes'}</span>
                  </button>
                </div>
              </form>

              <SaduTrimDivider compact animate={false} />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
};
