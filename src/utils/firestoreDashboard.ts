import { getApp, getApps, initializeApp, type FirebaseApp } from 'firebase/app';
import {
  addDoc,
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  getDocsFromServer,
  getFirestore,
  increment,
  limit,
  onSnapshot,
  orderBy,
  query,
  runTransaction,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  type DocumentSnapshot,
  type Firestore,
  type Timestamp,
} from 'firebase/firestore';
import { deleteBusinessStorageImages } from './businessMedia';
import type {
  BusinessCategory,
  BusinessContactChannels,
  BusinessProduct,
  BusinessStatusLookupResult,
  BusinessVerificationStatus,
  CertificateRecipient,
  CraftId,
  DashboardState,
  FamilyBusiness,
  HeritageMemory,
  MakerInteractionStats,
  MemoryCraftTag,
  MilestoneTier,
  MilestoneUnlockCounts,
  PendingBusinessUpdate,
  PreviousApprovedBusinessData,
  ScanLog,
  VisitorSignup,
  YouthAmbassador,
  YouthCertificateRequestRecord,
  YouthHelpRequest,
  YouthHeritageIconId,
  YouthRedemptionRecord,
  YouthRequestCategory,
  YouthRequestStatus,
  YouthSchoolLevel,
  YouthSubmission,
  YouthSubmissionStatus,
  YouthSubmissionType,
} from '../types';
import { sanitizeContactChannels } from './bilingualText';
import {
  doesBusinessMatchLookupQuery,
  generateBusinessSubmissionId,
  isValidSellerPasscode,
  normalizeCheckStatusBucket,
  normalizeSellerPasscode,
  normalizeSellerSubmissionId,
  normalizeVerificationStatus,
} from './businessStatus';
import {
  buildCertificateSyncKey,
  normalizeCertificateDisplayName,
  resolveLockedCertificateName,
} from './localProgress';

const firebaseConfig = {
  apiKey: process.env.FIREBASE_API_KEY || import.meta.env.FIREBASE_API_KEY,
  authDomain: 'ramsa-live.firebaseapp.com',
  projectId: 'ramsa-live',
  storageBucket: 'ramsa-live.firebasestorage.app',
  messagingSenderId: '201191588258',
  appId: '1:201191588258:web:9bf78551107c00972832fb',
};

const DASHBOARD_COLLECTION = 'ramsa_dashboard';
const DASHBOARD_DOC_ID = 'metrics';
const SIGNUPS_COLLECTION = 'ramsa_community_signups';
const SCANS_COLLECTION = 'ramsa_recent_scans';
const MAKERS_COLLECTION = 'ramsa_verified_makers';
const CERTIFICATES_COLLECTION = 'certificates';
const MEMORIES_COLLECTION = 'memories';
export const YOUTH_AMBASSADORS_COLLECTION = 'ramsa_youth_ambassadors';
export const YOUTH_REQUESTS_COLLECTION = 'ramsa_youth_requests';
export const YOUTH_SUBMISSIONS_COLLECTION = 'ramsa_youth_submissions';
export const YOUTH_REDEMPTIONS_COLLECTION = 'ramsa_youth_redemptions';
export const YOUTH_CERTIFICATE_REQUESTS_COLLECTION = 'ramsa_certificate_requests';
export const YOUTH_VOLUNTEERING_COIN_COST = 1000;
export const YOUTH_CERTIFICATE_MIN_HOURS = 10;
export const MAX_WEEKLY_YOUTH_SUBMISSIONS = 3;

const VALID_MEMORY_CRAFT_TAGS: MemoryCraftTag[] = [
  'Al-Sadu',
  'Khoos',
  'Arabic Coffee',
  'Liwa Dates',
  'Tallie',
  'Al-Mandoos',
  'Bukhoor & Mabkhara',
  'General Heritage',
];

const VALID_MAKERS_CATEGORIES: BusinessCategory[] = [
  'Al-Sadu & Textiles',
  'Dates & Date Pots',
  'Khoos Palm Craft',
  'Tallie Embroidery',
  'Dallah & Majlis',
  'Bukhoor & Oud',
  'Burqa & Leathercraft',
  'Falconry & Desert Gear',
  'Mandoos & Perfumery',
];

const ZERO_CRAFT_SCAN_COUNTS: Record<CraftId, number> = {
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
};

const ZERO_ROUTE_SAVE_COUNTS: Record<string, number> = {
  'al-dhafra-fort': 0,
  'liwa-date-farms': 0,
  'sir-bani-yas': 0,
  'al-mirfa': 0,
  'dalma-island': 0,
  'madinat-zayed-souq': 0,
  'moreeb-dune': 0,
};

export interface FirestoreDashboardCounters {
  totalScans: number;
  traditionalSouqScans: number;
  traditionalCraftViews: number;
  totalBadgesEarned: number;
  craftScanCounts: Record<CraftId, number>;
  routeSaveCounts: Record<string, number>;
  makerProfileViews: number;
  makerStats: Record<string, MakerInteractionStats>;
  milestoneUnlockCounts: MilestoneUnlockCounts;
  registeredAmbassadors?: number | null;
}

const CRAFT_STATS_RESET_FLAG = 'craftScanViewsResetV1';

let firestoreInstance: Firestore | null = null;
let initPromise: Promise<Firestore | null> | null = null;
let seedPromise: Promise<void> | null = null;
let cachedCraftResetAtMs: number | null = null;

function isValidApiKey(val: unknown): val is string {
  return typeof val === 'string' && val.trim().length > 0 && val.trim() !== 'MY_FIREBASE_API_KEY';
}

export function normalizeMakerStatKey(rawNameOrId: string): string {
  const normalized = rawNameOrId
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9\u0600-\u06ff]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 64);
  return normalized || 'al-dhafra-maker';
}

function getSafeCount(value: unknown, fallback = 0): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.floor(value))
    : fallback;
}

function resolveIsoTimestamp(value: unknown, fallbackIso?: unknown): string {
  if (typeof fallbackIso === 'string' && fallbackIso.trim().length > 0) {
    return fallbackIso;
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as Timestamp).toDate === 'function'
  ) {
    try {
      return (value as Timestamp).toDate().toISOString();
    } catch {
      // Fallback below
    }
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return value;
  }
  return new Date().toISOString();
}

function resolveOptionalIsoTimestamp(value: unknown, fallbackIso?: unknown): string | undefined {
  if (typeof fallbackIso === 'string' && fallbackIso.trim().length > 0) {
    return fallbackIso.trim();
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as Timestamp).toDate === 'function'
  ) {
    try {
      return (value as Timestamp).toDate().toISOString();
    } catch {
      // Ignore invalid timestamp
    }
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    return value.trim();
  }
  return undefined;
}

function parseSnapshotToCounters(
  raw: Record<string, unknown> | undefined
): FirestoreDashboardCounters | null {
  if (!raw) return null;

  const rawCraftCounts =
    raw.craftScanCounts && typeof raw.craftScanCounts === 'object'
      ? (raw.craftScanCounts as Record<string, unknown>)
      : {};

  const hasResetCompleted = raw[CRAFT_STATS_RESET_FLAG] === true;
  const craftScanCounts = { ...ZERO_CRAFT_SCAN_COUNTS };
  if (hasResetCompleted && rawCraftCounts && typeof rawCraftCounts === 'object') {
    (Object.keys(ZERO_CRAFT_SCAN_COUNTS) as CraftId[]).forEach((id) => {
      craftScanCounts[id] = getSafeCount(rawCraftCounts[id], 0);
    });
  }

  const rawRouteCounts =
    raw.routeSaveCounts && typeof raw.routeSaveCounts === 'object'
      ? (raw.routeSaveCounts as Record<string, unknown>)
      : {};
  const routeSaveCounts: Record<string, number> = { ...ZERO_ROUTE_SAVE_COUNTS };
  for (const [key, val] of Object.entries(rawRouteCounts)) {
    routeSaveCounts[key] = getSafeCount(val, 0);
  }

  const rawMakerStats =
    raw.makerStats && typeof raw.makerStats === 'object'
      ? (raw.makerStats as Record<string, unknown>)
      : {};
  const makerStats: Record<string, MakerInteractionStats> = {};
  for (const [key, entry] of Object.entries(rawMakerStats)) {
    if (!entry || typeof entry !== 'object') continue;
    const item = entry as Record<string, unknown>;
    makerStats[key] = {
      profileViews: getSafeCount(item.profileViews, 0),
    };
  }

  const craftSum = Object.values(craftScanCounts).reduce((sum, count) => sum + count, 0);

  return {
    totalScans: hasResetCompleted ? Math.max(getSafeCount(raw.totalScans, craftSum), craftSum) : 0,
    traditionalSouqScans: hasResetCompleted ? getSafeCount(raw.traditionalSouqScans, 0) : 0,
    traditionalCraftViews: hasResetCompleted
      ? Math.max(getSafeCount(raw.traditionalCraftViews, craftSum), craftSum)
      : 0,
    totalBadgesEarned: getSafeCount(raw.totalBadgesEarned, 0),
    craftScanCounts,
    routeSaveCounts,
    makerProfileViews: getSafeCount(raw.makerProfileViews, 0),
    makerStats,
    milestoneUnlockCounts: {
      tier4: getSafeCount(raw.milestone4Unlocks, 0),
      tier8: getSafeCount(raw.milestone8Unlocks, 0),
      tier12: getSafeCount(raw.milestone12Unlocks, 0),
    },
    registeredAmbassadors:
      typeof raw.registeredAmbassadors === 'number'
        ? getSafeCount(raw.registeredAmbassadors, 0)
        : null,
  };
}

function parseScanDoc(id: string, raw: Record<string, unknown>): ScanLog | null {
  const craftId = typeof raw.craftId === 'string' ? (raw.craftId as CraftId) : null;
  if (!craftId || !(craftId in ZERO_CRAFT_SCAN_COUNTS)) return null;

  return {
    id,
    craftId,
    craftTitle: typeof raw.craftTitle === 'string' && raw.craftTitle.trim() ? raw.craftTitle.trim() : craftId,
    method: raw.method === 'camera' ? 'camera' : 'simulation',
    observedDetails:
      typeof raw.observedDetails === 'string' && raw.observedDetails.trim()
        ? raw.observedDetails.trim()
        : undefined,
    createdAt: resolveIsoTimestamp(raw.createdAt, raw.createdAtIso),
  };
}

function parseFirestoreProducts(rawProducts: unknown): BusinessProduct[] | undefined {
  if (!Array.isArray(rawProducts)) return undefined;
  const parsed: BusinessProduct[] = [];
  for (const item of rawProducts) {
    if (!item || typeof item !== 'object') continue;
    const rec = item as {
      name?: unknown;
      nameEn?: unknown;
      nameAr?: unknown;
      price?: unknown;
      image?: unknown;
    };
    const name = typeof rec.name === 'string' ? rec.name.trim() : '';
    const nameEn =
      typeof rec.nameEn === 'string' && rec.nameEn.trim() ? rec.nameEn.trim() : undefined;
    const nameAr =
      typeof rec.nameAr === 'string' && rec.nameAr.trim() ? rec.nameAr.trim() : undefined;
    const price = typeof rec.price === 'string' ? rec.price.trim() : '';
    const rawImg = typeof rec.image === 'string' ? rec.image.trim() : '';
    const image =
      rawImg.startsWith('https://') ||
      rawImg.startsWith('http://') ||
      rawImg.startsWith('data:image/')
        ? rawImg
        : undefined;
    if (name) {
      parsed.push({
        name,
        ...(nameEn ? { nameEn } : {}),
        ...(nameAr ? { nameAr } : {}),
        price,
        ...(image ? { image } : {}),
      });
    }
  }
  return parsed.length > 0 ? parsed : undefined;
}

function parsePendingBusinessUpdate(
  rawPending: unknown,
  fallbackDoc?: Record<string, unknown>
): PendingBusinessUpdate | undefined {
  if (!rawPending || typeof rawPending !== 'object') return undefined;
  const rec = rawPending as Record<string, unknown>;

  const pickString = (...candidates: unknown[]): string => {
    for (const c of candidates) {
      if (typeof c === 'string' && c.trim().length > 0) return c.trim();
    }
    return '';
  };

  const businessName = pickString(rec.businessName, rec.name, fallbackDoc?.businessName);
  const contact = pickString(rec.contact, fallbackDoc?.contact);
  if (!businessName || !contact) return undefined;

  const rawCategory = pickString(rec.category, rec.specialty, fallbackDoc?.category);
  const category: BusinessCategory = VALID_MAKERS_CATEGORIES.includes(
    rawCategory as BusinessCategory
  )
    ? (rawCategory as BusinessCategory)
    : 'Al-Sadu & Textiles';

  const hasExplicitProducts = Array.isArray(rec.products);
  const products = hasExplicitProducts
    ? parseFirestoreProducts(rec.products)
    : parseFirestoreProducts(fallbackDoc?.products);

  const hasExplicitPhotos = Array.isArray(rec.photos) || Array.isArray(rec.images);
  const photos = hasExplicitPhotos
    ? parseFirestorePhotos(rec.photos, rec.images)
    : parseFirestorePhotos(fallbackDoc?.photos, fallbackDoc?.images);

  const contactChannels =
    rec.contactChannels !== undefined
      ? sanitizeContactChannels(rec.contactChannels)
      : sanitizeContactChannels(fallbackDoc?.contactChannels);

  const arabicNameStr =
    typeof rec.arabicName === 'string'
      ? rec.arabicName.trim()
      : typeof rec.businessNameAr === 'string'
        ? rec.businessNameAr.trim()
        : typeof fallbackDoc?.arabicName === 'string'
          ? fallbackDoc.arabicName.trim()
          : '';

  const familyOwner =
    typeof rec.familyOwner === 'string'
      ? rec.familyOwner.trim()
      : typeof rec.makerName === 'string'
        ? rec.makerName.trim()
        : typeof fallbackDoc?.familyOwner === 'string'
          ? fallbackDoc.familyOwner.trim()
          : '';
  const town = pickString(rec.town, rec.location, fallbackDoc?.town) || 'Al Dhafra';
  const offerings =
    pickString(rec.offerings, rec.description, fallbackDoc?.offerings) || businessName;

  return {
    businessName,
    arabicName: arabicNameStr || undefined,
    familyOwner,
    town,
    category,
    offerings,
    ...(products ? { products } : {}),
    ...(photos ? { photos } : {}),
    contact,
    ...(contactChannels ? { contactChannels } : {}),
    submittedAt:
      typeof rec.submittedAt === 'string' && rec.submittedAt.trim()
        ? rec.submittedAt.trim()
        : new Date().toISOString(),
    language: rec.language === 'ar' ? 'ar' : 'en',
  };
}

function parsePreviousApprovedData(
  rawPrev: unknown
): PreviousApprovedBusinessData | undefined {
  if (!rawPrev || typeof rawPrev !== 'object') return undefined;
  const rec = rawPrev as Record<string, unknown>;
  const businessName = typeof rec.businessName === 'string' ? rec.businessName.trim() : '';
  const contact = typeof rec.contact === 'string' ? rec.contact.trim() : '';
  if (!businessName || !contact) return undefined;

  const rawCategory = typeof rec.category === 'string' ? rec.category.trim() : '';
  const category: BusinessCategory = VALID_MAKERS_CATEGORIES.includes(
    rawCategory as BusinessCategory
  )
    ? (rawCategory as BusinessCategory)
    : 'Al-Sadu & Textiles';

  const products = parseFirestoreProducts(rec.products);
  const photos = parseFirestorePhotos(rec.photos, rec.images);
  const contactChannels = sanitizeContactChannels(rec.contactChannels);

  return {
    businessName,
    arabicName:
      typeof rec.arabicName === 'string' && rec.arabicName.trim()
        ? rec.arabicName.trim()
        : undefined,
    businessNameEn:
      typeof rec.businessNameEn === 'string' && rec.businessNameEn.trim()
        ? rec.businessNameEn.trim()
        : undefined,
    familyOwner: typeof rec.familyOwner === 'string' ? rec.familyOwner.trim() : '',
    familyOwnerAr:
      typeof rec.familyOwnerAr === 'string' && rec.familyOwnerAr.trim()
        ? rec.familyOwnerAr.trim()
        : undefined,
    familyOwnerEn:
      typeof rec.familyOwnerEn === 'string' && rec.familyOwnerEn.trim()
        ? rec.familyOwnerEn.trim()
        : undefined,
    town: typeof rec.town === 'string' && rec.town.trim() ? rec.town.trim() : 'Al Dhafra',
    category,
    offerings:
      typeof rec.offerings === 'string' && rec.offerings.trim()
        ? rec.offerings.trim()
        : businessName,
    offeringsAr:
      typeof rec.offeringsAr === 'string' && rec.offeringsAr.trim()
        ? rec.offeringsAr.trim()
        : undefined,
    offeringsEn:
      typeof rec.offeringsEn === 'string' && rec.offeringsEn.trim()
        ? rec.offeringsEn.trim()
        : undefined,
    ...(products ? { products } : {}),
    ...(photos ? { photos } : {}),
    contact,
    ...(contactChannels ? { contactChannels } : {}),
    language: rec.language === 'ar' ? 'ar' : 'en',
    moderatedAt:
      typeof rec.moderatedAt === 'string' && rec.moderatedAt.trim()
        ? rec.moderatedAt.trim()
        : undefined,
  };
}

function buildPreviousApprovedSnapshot(
  raw: Record<string, unknown>
): PreviousApprovedBusinessData | undefined {
  const businessName = typeof raw.businessName === 'string' ? raw.businessName.trim() : '';
  const contact = typeof raw.contact === 'string' ? raw.contact.trim() : '';
  if (!businessName || !contact) return undefined;

  const rawCategory = typeof raw.category === 'string' ? raw.category.trim() : '';
  const category: BusinessCategory = VALID_MAKERS_CATEGORIES.includes(
    rawCategory as BusinessCategory
  )
    ? (rawCategory as BusinessCategory)
    : 'Al-Sadu & Textiles';

  const products = parseFirestoreProducts(raw.products);
  const photos = parseFirestorePhotos(raw.photos, raw.images);
  const contactChannels = sanitizeContactChannels(raw.contactChannels);

  const snapshot: PreviousApprovedBusinessData = {
    businessName,
    familyOwner: typeof raw.familyOwner === 'string' ? raw.familyOwner.trim() : '',
    town: typeof raw.town === 'string' && raw.town.trim() ? raw.town.trim() : 'Al Dhafra',
    category,
    offerings:
      typeof raw.offerings === 'string' && raw.offerings.trim()
        ? raw.offerings.trim()
        : businessName,
    contact,
    language: raw.language === 'ar' ? 'ar' : 'en',
  };

  if (typeof raw.arabicName === 'string' && raw.arabicName.trim()) {
    snapshot.arabicName = raw.arabicName.trim();
  }
  if (typeof raw.businessNameEn === 'string' && raw.businessNameEn.trim()) {
    snapshot.businessNameEn = raw.businessNameEn.trim();
  }
  if (typeof raw.familyOwnerAr === 'string' && raw.familyOwnerAr.trim()) {
    snapshot.familyOwnerAr = raw.familyOwnerAr.trim();
  }
  if (typeof raw.familyOwnerEn === 'string' && raw.familyOwnerEn.trim()) {
    snapshot.familyOwnerEn = raw.familyOwnerEn.trim();
  }
  if (typeof raw.offeringsAr === 'string' && raw.offeringsAr.trim()) {
    snapshot.offeringsAr = raw.offeringsAr.trim();
  }
  if (typeof raw.offeringsEn === 'string' && raw.offeringsEn.trim()) {
    snapshot.offeringsEn = raw.offeringsEn.trim();
  }
  if (products) snapshot.products = products;
  if (photos) snapshot.photos = photos;
  if (contactChannels) snapshot.contactChannels = contactChannels;
  if (typeof raw.moderatedAtIso === 'string' && raw.moderatedAtIso.trim()) {
    snapshot.moderatedAt = raw.moderatedAtIso.trim();
  }

  return snapshot;
}

function parseFirestorePhotos(rawPhotos: unknown, rawImages?: unknown): string[] | undefined {
  const source = Array.isArray(rawPhotos)
    ? rawPhotos
    : Array.isArray(rawImages)
      ? rawImages
      : null;
  if (!source) return undefined;
  const parsed = source
    .filter((item): item is string => typeof item === 'string')
    .map((item) => item.trim())
    .filter(
      (item) =>
        item.startsWith('https://') ||
        item.startsWith('http://') ||
        item.startsWith('data:image/')
    );
  return parsed.length > 0 ? parsed : undefined;
}

function parseVerifiedMakerDoc(id: string, raw: Record<string, unknown>): FamilyBusiness | null {
  if (
    raw.deleted === true ||
    raw.isDeleted === true ||
    raw.verificationStatus === 'deleted' ||
    raw.status === 'archived' ||
    raw.verificationStatus === 'archived' ||
    raw.archived === true ||
    raw.status === 'deleted' ||
    raw.verified === false
  ) {
    return null;
  }
  const status = normalizeVerificationStatus(
    raw.verificationStatus ?? raw.status,
    raw.verified,
    'verified'
  );
  if (status !== 'verified') return null;

  const businessName = typeof raw.businessName === 'string' ? raw.businessName.trim() : '';
  const contact = typeof raw.contact === 'string' ? raw.contact.trim() : '';
  if (!businessName || !contact) return null;

  const rawCategory = typeof raw.category === 'string' ? raw.category.trim() : '';
  const category: BusinessCategory = VALID_MAKERS_CATEGORIES.includes(rawCategory as BusinessCategory)
    ? (rawCategory as BusinessCategory)
    : 'Al-Sadu & Textiles';

  const products = parseFirestoreProducts(raw.products);
  const photos = parseFirestorePhotos(raw.photos, raw.images);
  const contactChannels = sanitizeContactChannels(raw.contactChannels);

  return {
    id: `fs-maker-${id}`,
    submissionId:
      typeof raw.submissionId === 'string' && raw.submissionId.trim()
        ? raw.submissionId.trim().toUpperCase()
        : undefined,
    businessName,
    arabicName: typeof raw.arabicName === 'string' && raw.arabicName.trim() ? raw.arabicName.trim() : undefined,
    businessNameEn:
      typeof raw.businessNameEn === 'string' && raw.businessNameEn.trim()
        ? raw.businessNameEn.trim()
        : undefined,
    familyOwner:
      typeof raw.familyOwner === 'string'
        ? raw.familyOwner.trim()
        : '',
    familyOwnerAr:
      typeof raw.familyOwnerAr === 'string' && raw.familyOwnerAr.trim()
        ? raw.familyOwnerAr.trim()
        : undefined,
    familyOwnerEn:
      typeof raw.familyOwnerEn === 'string' && raw.familyOwnerEn.trim()
        ? raw.familyOwnerEn.trim()
        : undefined,
    town: typeof raw.town === 'string' && raw.town.trim() ? raw.town.trim() : 'Al Dhafra',
    category,
    offerings:
      typeof raw.offerings === 'string' && raw.offerings.trim()
        ? raw.offerings.trim()
        : businessName,
    offeringsAr:
      typeof raw.offeringsAr === 'string' && raw.offeringsAr.trim()
        ? raw.offeringsAr.trim()
        : undefined,
    offeringsEn:
      typeof raw.offeringsEn === 'string' && raw.offeringsEn.trim()
        ? raw.offeringsEn.trim()
        : undefined,
    products,
    photos,
    contact,
    ...(contactChannels ? { contactChannels } : {}),
    verificationStatus: 'verified',
    verified: true,
    moderatedAt:
      typeof raw.moderatedAtIso === 'string' && raw.moderatedAtIso.trim()
        ? raw.moderatedAtIso.trim()
        : undefined,
    updatedAt: resolveOptionalIsoTimestamp(raw.updatedAt, raw.updatedAtIso),
    createdAt: resolveIsoTimestamp(raw.createdAt, raw.createdAtIso),
  };
}

function parseCertificateDoc(
  id: string,
  raw: Record<string, unknown>
): CertificateRecipient | null {
  const displayName = normalizeCertificateDisplayName(
    typeof raw.displayName === 'string' ? raw.displayName : '',
    ''
  );
  if (!displayName) return null;

  const milestonesCompleted = getSafeCount(raw.milestonesCompleted, 12);
  const totalMilestones = getSafeCount(raw.totalMilestones, 12) || 12;

  return {
    id,
    displayName,
    completionDateIso: resolveIsoTimestamp(raw.createdAt ?? raw.updatedAt, raw.completionDateIso),
    milestoneStatus:
      typeof raw.milestoneStatus === 'string' && raw.milestoneStatus.trim()
        ? raw.milestoneStatus.trim()
        : `${milestonesCompleted}/${totalMilestones} Completed`,
    milestonesCompleted,
    totalMilestones,
    exploredCraftsCount: getSafeCount(raw.exploredCraftsCount, 12),
    savedRoutesCount: getSafeCount(raw.savedRoutesCount, 0),
    language: raw.language === 'ar' ? 'ar' : 'en',
    theme: raw.theme === 'dark' ? 'dark' : 'light',
    consentGiven: typeof raw.consentGiven === 'boolean' ? raw.consentGiven : true,
  };
}

function parseMemoryDoc(id: string, raw: Record<string, unknown>): HeritageMemory | null {
  if (raw.approved !== true) return null;
  const reports = getSafeCount(raw.reports, 0);
  if (reports >= 3) return null;

  const text = typeof raw.text === 'string' ? raw.text.trim() : '';
  if (!text) return null;

  const rawTag = typeof raw.craftTag === 'string' ? raw.craftTag.trim() : '';
  const craftTag: MemoryCraftTag = VALID_MEMORY_CRAFT_TAGS.includes(rawTag as MemoryCraftTag)
    ? (rawTag as MemoryCraftTag)
    : 'General Heritage';

  const authorName =
    typeof raw.authorName === 'string' && raw.authorName.trim()
      ? raw.authorName.trim()
      : 'Anonymous Elder / Visitor';

  const town =
    typeof raw.town === 'string' && raw.town.trim() ? raw.town.trim() : 'Liwa Oasis';

  return {
    id,
    authorName,
    town,
    craftTag,
    language: raw.language === 'ar' ? 'ar' : 'en',
    text,
    hearts: getSafeCount(raw.hearts, 0),
    reports,
    approved: true,
    createdAt: resolveIsoTimestamp(raw.createdAt, raw.createdAtIso),
  };
}

function isBrowserOffline(): boolean {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

async function resolveApiKey(): Promise<string> {
  if (isValidApiKey(firebaseConfig.apiKey)) {
    return firebaseConfig.apiKey.trim();
  }
  if (isBrowserOffline()) {
    return '';
  }
  try {
    const res = await fetch('/api/firebase-config', { cache: 'no-store' });
    if (!res.ok) return '';
    const data = (await res.json().catch(() => null)) as { apiKey?: unknown } | null;
    return isValidApiKey(data?.apiKey) ? data.apiKey.trim() : '';
  } catch {
    return '';
  }
}

let firebaseAppInstance: FirebaseApp | null = null;
let firebaseAppInitPromise: Promise<FirebaseApp | null> | null = null;

export async function getFirebaseAppClient(): Promise<FirebaseApp | null> {
  if (isBrowserOffline()) return null;
  if (firebaseAppInstance) return firebaseAppInstance;
  if (getApps().length > 0) {
    firebaseAppInstance = getApp();
    return firebaseAppInstance;
  }
  if (firebaseAppInitPromise) return firebaseAppInitPromise;

  firebaseAppInitPromise = (async () => {
    try {
      const apiKey = await resolveApiKey();
      if (!apiKey) {
        return null;
      }

      const app: FirebaseApp =
        getApps().length > 0
          ? getApp()
          : initializeApp({
              ...firebaseConfig,
              apiKey,
            });
      firebaseAppInstance = app;
      return app;
    } catch (err) {
      console.warn('Firebase app initialization skipped:', err);
      return null;
    } finally {
      firebaseAppInitPromise = null;
    }
  })();

  return firebaseAppInitPromise;
}

async function getFirestoreClient(): Promise<Firestore | null> {
  if (isBrowserOffline()) return null;
  if (firestoreInstance) return firestoreInstance;
  if (initPromise) return initPromise;

  initPromise = (async () => {
    try {
      const app = await getFirebaseAppClient();
      if (!app) {
        return null;
      }

      const db = getFirestore(app);
      firestoreInstance = db;
      return db;
    } catch (err) {
      console.warn('Firestore initialization skipped; using local fallback:', err);
      return null;
    } finally {
      initPromise = null;
    }
  })();

  return initPromise;
}

function extractTimestampMs(value: unknown, fallbackIso?: unknown): number | null {
  if (
    value &&
    typeof value === 'object' &&
    'toMillis' in value &&
    typeof (value as Timestamp).toMillis === 'function'
  ) {
    try {
      const ms = (value as Timestamp).toMillis();
      if (Number.isFinite(ms)) return ms;
    } catch {
      // Fallback below
    }
  }
  if (
    value &&
    typeof value === 'object' &&
    'toDate' in value &&
    typeof (value as Timestamp).toDate === 'function'
  ) {
    try {
      const ms = (value as Timestamp).toDate().getTime();
      if (Number.isFinite(ms)) return ms;
    } catch {
      // Fallback below
    }
  }
  if (typeof fallbackIso === 'string' && fallbackIso.trim().length > 0) {
    const ms = Date.parse(fallbackIso);
    if (Number.isFinite(ms)) return ms;
  }
  if (typeof value === 'string' && value.trim().length > 0) {
    const ms = Date.parse(value);
    if (Number.isFinite(ms)) return ms;
  }
  return null;
}

function isScanAfterReset(raw: Record<string, unknown>, hasPendingWrites: boolean): boolean {
  if (hasPendingWrites || !raw.createdAt) {
    return true;
  }
  if (cachedCraftResetAtMs === null) {
    return false;
  }
  const docMs = extractTimestampMs(raw.createdAt, raw.createdAtIso);
  if (docMs === null) return false;
  return docMs >= cachedCraftResetAtMs;
}

async function cleanupPreResetScanDocs(db: Firestore, resetAtMs: number): Promise<void> {
  try {
    const q = query(collection(db, SCANS_COLLECTION), limit(100));
    const snapshot = await getDocsFromServer(q).catch(() => getDocs(q));
    const deleteTasks: Promise<void>[] = [];
    for (const d of snapshot.docs) {
      const raw = d.data() as Record<string, unknown>;
      const docMs = extractTimestampMs(raw.createdAt, raw.createdAtIso);
      if (docMs !== null && docMs < resetAtMs) {
        deleteTasks.push(deleteDoc(d.ref).catch(() => {}));
      }
    }
    if (deleteTasks.length > 0) {
      await Promise.all(deleteTasks);
    }
  } catch {
    // Non-blocking cleanup; post-reset timestamp filter already hides pre-reset scan docs
  }
}

async function ensureDashboardDocSeeded(db: Firestore): Promise<void> {
  if (isBrowserOffline()) return;
  if (seedPromise) return seedPromise;

  seedPromise = (async () => {
    try {
      const docRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
      const outcome = await runTransaction(db, async (tx) => {
        const existing = await tx.get(docRef);
        const resetIso = new Date().toISOString();
        if (!existing.exists()) {
          tx.set(docRef, {
            totalScans: 0,
            traditionalSouqScans: 0,
            traditionalCraftViews: 0,
            totalBadgesEarned: 0,
            craftScanCounts: ZERO_CRAFT_SCAN_COUNTS,
            routeSaveCounts: ZERO_ROUTE_SAVE_COUNTS,
            makerProfileViews: 0,
            milestone4Unlocks: 0,
            milestone8Unlocks: 0,
            milestone12Unlocks: 0,
            makerStats: {},
            [CRAFT_STATS_RESET_FLAG]: true,
            craftScanViewsResetAt: serverTimestamp(),
            craftScanViewsResetAtIso: resetIso,
            updatedAt: serverTimestamp(),
          });
          return { didReset: true, existingResetMs: null as number | null };
        }

        const data = existing.data() as Record<string, unknown>;
        if (data[CRAFT_STATS_RESET_FLAG] === true) {
          return {
            didReset: false,
            existingResetMs: extractTimestampMs(
              data.craftScanViewsResetAt,
              data.craftScanViewsResetAtIso
            ),
          };
        }

        tx.set(
          docRef,
          {
            totalScans: 0,
            traditionalSouqScans: 0,
            traditionalCraftViews: 0,
            craftScanCounts: { ...ZERO_CRAFT_SCAN_COUNTS },
            [CRAFT_STATS_RESET_FLAG]: true,
            craftScanViewsResetAt: serverTimestamp(),
            craftScanViewsResetAtIso: resetIso,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        return { didReset: true, existingResetMs: null as number | null };
      });

      if (outcome.existingResetMs !== null) {
        cachedCraftResetAtMs = outcome.existingResetMs;
      } else {
        const refreshed = await getDocFromServer(docRef).catch(() => getDoc(docRef));
        const refreshedData = refreshed.exists()
          ? (refreshed.data() as Record<string, unknown>)
          : undefined;
        cachedCraftResetAtMs =
          extractTimestampMs(
            refreshedData?.craftScanViewsResetAt,
            refreshedData?.craftScanViewsResetAtIso
          ) ?? Date.now();
      }

      if (outcome.didReset && cachedCraftResetAtMs !== null) {
        void cleanupPreResetScanDocs(db, cachedCraftResetAtMs);
      }
    } catch (err) {
      console.warn('Firestore initial counter seed skipped:', err);
      seedPromise = null;
    }
  })();

  return seedPromise;
}

export async function fetchDashboardCountersFromServer(): Promise<FirestoreDashboardCounters | null> {
  try {
    const db = await getFirestoreClient();
    if (!db) return null;
    await ensureDashboardDocSeeded(db);
    const docRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
    const snapshot = await getDocFromServer(docRef);
    if (!snapshot.exists()) {
      return {
        totalScans: 0,
        traditionalSouqScans: 0,
        traditionalCraftViews: 0,
        totalBadgesEarned: 0,
        craftScanCounts: { ...ZERO_CRAFT_SCAN_COUNTS },
        routeSaveCounts: { ...ZERO_ROUTE_SAVE_COUNTS },
        makerProfileViews: 0,
        makerStats: {},
        milestoneUnlockCounts: {
          tier4: 0,
          tier8: 0,
          tier12: 0,
        },
      };
    }
    return parseSnapshotToCounters(snapshot.data() as Record<string, unknown>);
  } catch (err) {
    console.warn('Unable to fetch Firestore dashboard counters from server; using fallback:', err);
    return {
      totalScans: 0,
      traditionalSouqScans: 0,
      traditionalCraftViews: 0,
      totalBadgesEarned: 0,
      craftScanCounts: { ...ZERO_CRAFT_SCAN_COUNTS },
      routeSaveCounts: { ...ZERO_ROUTE_SAVE_COUNTS },
      makerProfileViews: 0,
      makerStats: {},
      milestoneUnlockCounts: {
        tier4: 0,
        tier8: 0,
        tier12: 0,
      },
    };
  }
}

export async function fetchRecentScansFromServer(): Promise<ScanLog[] | null> {
  try {
    const db = await getFirestoreClient();
    if (!db) return null;
    await ensureDashboardDocSeeded(db);
    const q = query(
      collection(db, SCANS_COLLECTION),
      orderBy('createdAt', 'desc'),
      limit(15)
    );
    const snapshot = await getDocsFromServer(q);
    return snapshot.docs
      .filter((d) => isScanAfterReset(d.data() as Record<string, unknown>, false))
      .map((d) => parseScanDoc(d.id, d.data() as Record<string, unknown>))
      .filter((item): item is ScanLog => item !== null);
  } catch (err) {
    console.warn('Unable to fetch Firestore recent scans from server; using fallback:', err);
    return null;
  }
}

export function subscribeToDashboardCounters(
  onUpdate: (counters: FirestoreDashboardCounters) => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      await ensureDashboardDocSeeded(db);
      if (cancelled) return;

      const docRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
      unsubscribeSnapshot = onSnapshot(
        docRef,
        (snapshot) => {
          if (cancelled) return;
          if (!snapshot.exists()) {
            onUpdate({
              totalScans: 0,
              traditionalSouqScans: 0,
              traditionalCraftViews: 0,
              totalBadgesEarned: 0,
              craftScanCounts: { ...ZERO_CRAFT_SCAN_COUNTS },
              routeSaveCounts: { ...ZERO_ROUTE_SAVE_COUNTS },
              makerProfileViews: 0,
              makerStats: {},
              milestoneUnlockCounts: {
                tier4: 0,
                tier8: 0,
                tier12: 0,
              },
            });
            return;
          }
          const parsed = parseSnapshotToCounters(snapshot.data() as Record<string, unknown>);
          if (parsed) {
            onUpdate(parsed);
          }
        },
        (err) => {
          console.warn('Firestore live dashboard listener paused; falling back to local state:', err);
        }
      );
    } catch (err) {
      console.warn('Unable to attach Firestore live dashboard subscription:', err);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export function subscribeToRecentScans(onUpdate: (scans: ScanLog[]) => void): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      await ensureDashboardDocSeeded(db);
      if (cancelled) return;

      const q = query(
        collection(db, SCANS_COLLECTION),
        orderBy('createdAt', 'desc'),
        limit(15)
      );
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .filter((d) =>
              isScanAfterReset(
                d.data() as Record<string, unknown>,
                d.metadata.hasPendingWrites
              )
            )
            .map((d) => parseScanDoc(d.id, d.data() as Record<string, unknown>))
            .filter((item): item is ScanLog => item !== null);
          onUpdate(parsed);
        },
        (err) => {
          console.warn('Firestore recent scans listener paused; using fallback:', err);
        }
      );
    } catch (err) {
      console.warn('Unable to subscribe to Firestore recent scans:', err);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export async function fetchVerifiedMakersFromFirestore(): Promise<FamilyBusiness[] | null> {
  try {
    const db = await getFirestoreClient();
    if (!db) return null;
    const q = query(collection(db, MAKERS_COLLECTION), limit(200));
    const snapshot = await getDocsFromServer(q);
    return snapshot.docs
      .map((d) => parseVerifiedMakerDoc(d.id, d.data() as Record<string, unknown>))
      .filter((item): item is FamilyBusiness => item !== null);
  } catch {
    return null;
  }
}

export function subscribeToVerifiedMakers(
  onUpdate: (makers: FamilyBusiness[]) => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(collection(db, MAKERS_COLLECTION), limit(200));
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .map((d) => parseVerifiedMakerDoc(d.id, d.data() as Record<string, unknown>))
            .filter((item): item is FamilyBusiness => item !== null);
          onUpdate(parsed);
        },
        () => {
          // Non-blocking if collection is empty or unused
        }
      );
    } catch {
      // Non-blocking
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export async function recordVerifiedMakerInFirestore(payload: {
  businessName: string;
  arabicName?: string;
  businessNameEn?: string;
  familyOwner: string;
  familyOwnerAr?: string;
  familyOwnerEn?: string;
  town: string;
  category: BusinessCategory;
  offerings: string;
  offeringsAr?: string;
  offeringsEn?: string;
  products?: BusinessProduct[];
  photos?: string[];
  contact: string;
  contactChannels?: BusinessContactChannels;
  submissionId?: string;
  privacyConsent?: boolean;
  privacyPolicyVersion?: string;
  consentTimestamp?: string;
  language?: 'en' | 'ar';
  sellerPasscode?: string;
}): Promise<{ docId: string; submissionId: string } | null> {
  const submissionId =
    typeof payload.submissionId === 'string' && payload.submissionId.trim()
      ? payload.submissionId.trim().toUpperCase()
      : generateBusinessSubmissionId();

  const cleanProducts = parseFirestoreProducts(payload.products) || [];
  const cleanPhotos = parseFirestorePhotos(payload.photos) || [];
  const cleanChannels = sanitizeContactChannels(payload.contactChannels);
  const cleanSellerPasscode = normalizeSellerPasscode(payload.sellerPasscode);

  try {
    const db = await getFirestoreClient();
    if (!db) return null;
    const docRef = await addDoc(collection(db, MAKERS_COLLECTION), {
      submissionId,
      businessName: payload.businessName.trim(),
      arabicName: payload.arabicName?.trim() || '',
      ...(payload.businessNameEn?.trim() ? { businessNameEn: payload.businessNameEn.trim() } : {}),
      familyOwner: payload.familyOwner.trim(),
      ...(payload.familyOwnerAr?.trim() ? { familyOwnerAr: payload.familyOwnerAr.trim() } : {}),
      ...(payload.familyOwnerEn?.trim() ? { familyOwnerEn: payload.familyOwnerEn.trim() } : {}),
      town: payload.town.trim() || 'Al Dhafra',
      category: payload.category,
      offerings: payload.offerings.trim(),
      ...(payload.offeringsAr?.trim() ? { offeringsAr: payload.offeringsAr.trim() } : {}),
      ...(payload.offeringsEn?.trim() ? { offeringsEn: payload.offeringsEn.trim() } : {}),
      products: cleanProducts,
      photos: cleanPhotos,
      contact: payload.contact.trim(),
      ...(cleanChannels ? { contactChannels: cleanChannels } : {}),
      ...(isValidSellerPasscode(cleanSellerPasscode) ? { sellerPasscode: cleanSellerPasscode } : {}),
      verificationStatus: 'pending',
      verified: false,
      declineNote: '',
      privacyConsent: Boolean(payload.privacyConsent),
      privacyPolicyVersion: payload.privacyPolicyVersion || '1.0',
      consentTimestamp: payload.consentTimestamp || new Date().toISOString(),
      language: payload.language === 'ar' ? 'ar' : 'en',
      createdAtIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
    return { docId: docRef.id, submissionId };
  } catch (err) {
    console.warn('Firestore maker write skipped; sheet/server flow kept:', err);
    return null;
  }
}

function sortCertificatesNewestFirst(items: CertificateRecipient[]): CertificateRecipient[] {
  return [...items].sort((a, b) => {
    const tA = new Date(a.completionDateIso).getTime() || 0;
    const tB = new Date(b.completionDateIso).getTime() || 0;
    return tB - tA;
  });
}

export async function fetchCertificatesFromServer(): Promise<CertificateRecipient[] | null> {
  try {
    const db = await getFirestoreClient();
    if (!db) return null;
    const q = query(collection(db, CERTIFICATES_COLLECTION), limit(100));
    const snapshot = await getDocsFromServer(q);
    const parsed = snapshot.docs
      .map((d) => parseCertificateDoc(d.id, d.data() as Record<string, unknown>))
      .filter((item): item is CertificateRecipient => item !== null);
    return sortCertificatesNewestFirst(parsed);
  } catch (err) {
    console.warn('Unable to fetch Firestore certificates; using fallback:', err);
    return null;
  }
}

export function subscribeToCertificates(
  onUpdate: (recipients: CertificateRecipient[]) => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(collection(db, CERTIFICATES_COLLECTION), limit(100));
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .map((d) => parseCertificateDoc(d.id, d.data() as Record<string, unknown>))
            .filter((item): item is CertificateRecipient => item !== null);
          onUpdate(sortCertificatesNewestFirst(parsed));
        },
        (err) => {
          console.warn('Firestore certificates listener paused; using fallback:', err);
        }
      );
    } catch (err) {
      console.warn('Unable to subscribe to Firestore certificates:', err);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export async function recordTraditionalCraftScanInFirestore(
  craftId: CraftId,
  scanMeta?: {
    craftTitle?: string;
    observedDetails?: string;
  }
): Promise<void> {
  try {
    const db = await getFirestoreClient();
    if (!db) return;
    await ensureDashboardDocSeeded(db);

    const docRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
    const tasks: Promise<unknown>[] = [
      setDoc(
        docRef,
        {
          traditionalSouqScans: increment(1),
          traditionalCraftViews: increment(1),
          totalScans: increment(1),
          craftScanCounts: {
            [craftId]: increment(1),
          },
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
    ];

    if (scanMeta?.craftTitle) {
      tasks.push(
        addDoc(collection(db, SCANS_COLLECTION), {
          craftId,
          craftTitle: scanMeta.craftTitle,
          method: 'camera',
          ...(scanMeta.observedDetails ? { observedDetails: scanMeta.observedDetails } : {}),
          createdAtIso: new Date().toISOString(),
          createdAt: serverTimestamp(),
        })
      );
    }

    await Promise.all(tasks);
  } catch (err) {
    console.warn('Firestore craft scan increment skipped; local state kept:', err);
  }
}

export async function recordCraftCardViewInFirestore(
  craftId: CraftId,
  viewMeta?: {
    craftTitle?: string;
    observedDetails?: string;
  }
): Promise<void> {
  try {
    const db = await getFirestoreClient();
    if (!db) return;
    await ensureDashboardDocSeeded(db);

    const docRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
    const tasks: Promise<unknown>[] = [
      setDoc(
        docRef,
        {
          traditionalCraftViews: increment(1),
          craftScanCounts: {
            [craftId]: increment(1),
          },
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      ),
    ];

    if (viewMeta?.craftTitle) {
      tasks.push(
        addDoc(collection(db, SCANS_COLLECTION), {
          craftId,
          craftTitle: viewMeta.craftTitle,
          method: 'simulation',
          ...(viewMeta.observedDetails ? { observedDetails: viewMeta.observedDetails } : {}),
          createdAtIso: new Date().toISOString(),
          createdAt: serverTimestamp(),
        })
      );
    }

    await Promise.all(tasks);
  } catch (err) {
    console.warn('Firestore craft view increment skipped; local state kept:', err);
  }
}

export async function incrementCraftScanInFirestore(
  craftId: CraftId,
  _makerName?: string,
  scanMeta?: {
    craftTitle?: string;
    method?: 'camera' | 'simulation';
    observedDetails?: string;
  }
): Promise<void> {
  if (scanMeta?.method === 'camera') {
    await recordTraditionalCraftScanInFirestore(craftId, scanMeta);
  } else {
    await recordCraftCardViewInFirestore(craftId, scanMeta);
  }
}

export async function recordCommunitySignupInFirestore(payload: {
  name: string;
  contact: string;
  interests: string[];
  sourceCraft?: string;
  privacyConsent?: boolean;
  privacyPolicyVersion?: string;
  consentTimestamp?: string;
  language?: 'en' | 'ar';
}): Promise<void> {
  try {
    const db = await getFirestoreClient();
    if (!db) return;
    await ensureDashboardDocSeeded(db);

    await addDoc(collection(db, SIGNUPS_COLLECTION), {
      name: payload.name.trim(),
      contact: payload.contact.trim(),
      interests: payload.interests,
      ...(payload.sourceCraft ? { sourceCraft: payload.sourceCraft.trim() } : {}),
      privacyConsent: Boolean(payload.privacyConsent),
      privacyPolicyVersion: payload.privacyPolicyVersion || '1.0',
      consentTimestamp: payload.consentTimestamp || new Date().toISOString(),
      language: payload.language === 'ar' ? 'ar' : 'en',
      createdAtIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
  } catch (err) {
    console.warn('Firestore community signup write skipped; local/sheet flow kept:', err);
  }
}

export async function incrementMakerProfileViewInFirestore(
  makerNameOrId: string
): Promise<void> {
  try {
    const db = await getFirestoreClient();
    if (!db) return;
    await ensureDashboardDocSeeded(db);

    const docRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
    const makerKey = normalizeMakerStatKey(makerNameOrId);

    await setDoc(
      docRef,
      {
        makerProfileViews: increment(1),
        makerStats: {
          [makerKey]: {
            profileViews: increment(1),
          },
        },
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore maker profile view increment skipped; local state kept:', err);
  }
}

export async function updateRouteSaveCountInFirestore(
  destinationId: string,
  saved: boolean
): Promise<Record<string, number> | null> {
  try {
    const db = await getFirestoreClient();
    if (!db) return null;
    await ensureDashboardDocSeeded(db);
    const docRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);

    try {
      const updatedCounts = await runTransaction(db, async (tx) => {
        const snapshot = await tx.get(docRef);
        const rawData = snapshot.exists()
          ? (snapshot.data() as Record<string, unknown>)
          : {};
        const rawRouteCounts =
          rawData.routeSaveCounts && typeof rawData.routeSaveCounts === 'object'
            ? (rawData.routeSaveCounts as Record<string, unknown>)
            : {};

        const nextRouteCounts: Record<string, number> = { ...ZERO_ROUTE_SAVE_COUNTS };
        for (const [key, val] of Object.entries(rawRouteCounts)) {
          nextRouteCounts[key] = getSafeCount(val, 0);
        }

        const currentCount = getSafeCount(rawRouteCounts[destinationId], 0);
        nextRouteCounts[destinationId] = Math.max(0, currentCount + (saved ? 1 : -1));

        if (!snapshot.exists()) {
          tx.set(docRef, {
            totalScans: 0,
            traditionalSouqScans: 0,
            traditionalCraftViews: 0,
            totalBadgesEarned: 0,
            craftScanCounts: ZERO_CRAFT_SCAN_COUNTS,
            routeSaveCounts: nextRouteCounts,
            makerProfileViews: 0,
            milestone4Unlocks: 0,
            milestone8Unlocks: 0,
            milestone12Unlocks: 0,
            makerStats: {},
            [CRAFT_STATS_RESET_FLAG]: true,
            craftScanViewsResetAt: serverTimestamp(),
            craftScanViewsResetAtIso: new Date().toISOString(),
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(
            docRef,
            {
              routeSaveCounts: nextRouteCounts,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }

        return nextRouteCounts;
      });

      return updatedCounts;
    } catch (txErr) {
      console.warn('Firestore route save transaction fallback to setDoc:', txErr);
      await setDoc(
        docRef,
        {
          routeSaveCounts: {
            [destinationId]: increment(saved ? 1 : -1),
          },
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      return null;
    }
  } catch (err) {
    console.warn('Firestore route save update skipped; local state kept:', err);
    return null;
  }
}

export async function updateCraftBookmarkInFirestore(
  craftId: CraftId,
  saved: boolean
): Promise<void> {
  try {
    const db = await getFirestoreClient();
    if (!db) return;
    await ensureDashboardDocSeeded(db);

    const docRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
    await setDoc(
      docRef,
      {
        craftSaveCounts: {
          [craftId]: increment(saved ? 1 : -1),
        },
        totalBookmarks: increment(saved ? 1 : -1),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore craft bookmark write skipped; local state kept:', err);
  }
}

export async function incrementBadgeEarnedInFirestore(): Promise<void> {
  try {
    const db = await getFirestoreClient();
    if (!db) return;
    await ensureDashboardDocSeeded(db);

    const docRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
    await setDoc(
      docRef,
      {
        totalBadgesEarned: increment(1),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn('Firestore badge increment skipped; local state kept:', err);
  }
}

export async function incrementMilestoneUnlockInFirestore(
  tier: MilestoneTier
): Promise<void> {
  try {
    const db = await getFirestoreClient();
    if (!db) return;
    await ensureDashboardDocSeeded(db);

    const fieldName =
      tier === 4
        ? 'milestone4Unlocks'
        : tier === 8
          ? 'milestone8Unlocks'
          : 'milestone12Unlocks';

    const docRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
    await setDoc(
      docRef,
      {
        [fieldName]: increment(1),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
  } catch (err) {
    console.warn(`Firestore milestone ${tier} increment skipped; local state kept:`, err);
  }
}

export async function recordCertificateRecipientInFirestore(payload: {
  recordId: string;
  displayName: string;
  completionDateIso: string;
  savedRoutesCount: number;
  language: 'en' | 'ar';
  theme: 'light' | 'dark';
  consentGiven?: boolean;
}): Promise<boolean> {
  try {
    const db = await getFirestoreClient();
    if (!db) return false;
    await ensureDashboardDocSeeded(db);

    const cleanName = normalizeCertificateDisplayName(
      payload.displayName,
      'Al Dhafra Cultural Explorer'
    );
    const docRef = doc(db, CERTIFICATES_COLLECTION, payload.recordId);

    await setDoc(
      docRef,
      {
        displayName: cleanName,
        certificateTitle: 'Certificate of Cultural & Heritage Exploration',
        milestoneStatus: '12/12 Completed',
        milestonesCompleted: 12,
        totalMilestones: 12,
        exploredCraftsCount: 12,
        savedRoutesCount: Math.max(0, Math.floor(payload.savedRoutesCount)),
        language: payload.language,
        theme: payload.theme,
        completionDateIso: payload.completionDateIso,
        consentGiven: payload.consentGiven ?? true,
        consentAgreedAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Firestore certificate recipient write skipped; local progress kept:', err);
    return false;
  }
}

export function mergeFirestoreCountersIntoDashboard(
  base: DashboardState,
  counters: FirestoreDashboardCounters | null,
  liveScans: ScanLog[] | null = null,
  liveCertificates: CertificateRecipient[] | null = null,
  youthStats?: {
    ramsaYouthCount?: number | null;
    totalTasksCompleted?: number | null;
    totalVolunteeringHours?: number | null;
  }
): DashboardState {
  const resolvedYouthCount =
    typeof youthStats?.ramsaYouthCount === 'number' && Number.isFinite(youthStats.ramsaYouthCount)
      ? Math.max(0, Math.floor(youthStats.ramsaYouthCount))
      : typeof counters?.registeredAmbassadors === 'number' &&
          Number.isFinite(counters.registeredAmbassadors)
        ? Math.max(0, Math.floor(counters.registeredAmbassadors))
        : Math.max(0, Math.floor(base.ramsaYouthCount ?? 0));

  const resolvedYouthTasksCompleted =
    typeof youthStats?.totalTasksCompleted === 'number' &&
    Number.isFinite(youthStats.totalTasksCompleted)
      ? Math.max(0, Math.floor(youthStats.totalTasksCompleted))
      : Math.max(0, Math.floor(base.totalYouthTasksCompleted ?? 0));

  const resolvedVolunteeringHours =
    typeof youthStats?.totalVolunteeringHours === 'number' &&
    Number.isFinite(youthStats.totalVolunteeringHours)
      ? Math.max(0, Math.floor(youthStats.totalVolunteeringHours))
      : Math.max(0, Math.floor(base.totalVolunteeringHours ?? 0));

  return {
    ...base,
    ...(counters
      ? {
          totalScans: counters.totalScans,
          traditionalSouqScans: counters.traditionalSouqScans,
          traditionalCraftViews: counters.traditionalCraftViews,
          totalBadgesEarned: counters.totalBadgesEarned,
          craftScanCounts: {
            ...base.craftScanCounts,
            ...counters.craftScanCounts,
          },
          routeSaveCounts: {
            ...base.routeSaveCounts,
            ...counters.routeSaveCounts,
          },
          makerProfileViews: counters.makerProfileViews,
          milestoneUnlockCounts: counters.milestoneUnlockCounts,
          makerStats: {
            ...(base.makerStats || {}),
            ...counters.makerStats,
          },
        }
      : {}),
    ramsaYouthCount: resolvedYouthCount,
    totalYouthTasksCompleted: resolvedYouthTasksCompleted,
    totalVolunteeringHours: resolvedVolunteeringHours,
    ...(liveScans !== null ? { recentScans: liveScans } : {}),
    ...(liveCertificates !== null ? { certificateRecipients: liveCertificates } : {}),
  };
}

export function subscribeToApprovedMemories(
  onUpdate: (memories: HeritageMemory[]) => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(
        collection(db, MEMORIES_COLLECTION),
        orderBy('createdAt', 'desc'),
        limit(60)
      );
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .map((d) => parseMemoryDoc(d.id, d.data() as Record<string, unknown>))
            .filter((item): item is HeritageMemory => item !== null);
          onUpdate(parsed);
        },
        (err) => {
          console.warn('Firestore memories listener paused; using fallback:', err);
        }
      );
    } catch (err) {
      console.warn('Unable to subscribe to Firestore memories:', err);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export async function createApprovedMemoryInFirestore(payload: {
  authorName: string;
  town: string;
  craftTag: MemoryCraftTag;
  language: 'ar' | 'en';
  text: string;
  privacyConsent?: boolean;
  privacyPolicyVersion?: string;
  consentTimestamp?: string;
  consentLanguage?: 'en' | 'ar';
}): Promise<string | null> {
  try {
    const db = await getFirestoreClient();
    if (!db) return null;

    const cleanTag: MemoryCraftTag = VALID_MEMORY_CRAFT_TAGS.includes(payload.craftTag)
      ? payload.craftTag
      : 'General Heritage';

    const docRef = await addDoc(collection(db, MEMORIES_COLLECTION), {
      authorName: payload.authorName.trim() || 'Anonymous Elder / Visitor',
      town: payload.town.trim() || 'Liwa Oasis',
      craftTag: cleanTag,
      language: payload.language === 'ar' ? 'ar' : 'en',
      text: payload.text.trim(),
      approved: true,
      hearts: 0,
      reports: 0,
      privacyConsent: Boolean(payload.privacyConsent),
      privacyPolicyVersion: payload.privacyPolicyVersion || '1.0',
      consentTimestamp: payload.consentTimestamp || new Date().toISOString(),
      consentLanguage: payload.consentLanguage === 'ar' ? 'ar' : 'en',
      createdAtIso: new Date().toISOString(),
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (err) {
    console.warn('Unable to create approved memory in Firestore:', err);
    return null;
  }
}

export async function incrementMemoryHeartInFirestore(memoryId: string): Promise<boolean> {
  try {
    const db = await getFirestoreClient();
    if (!db) return false;
    const docRef = doc(db, MEMORIES_COLLECTION, memoryId);
    await setDoc(
      docRef,
      {
        hearts: increment(1),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Unable to increment memory heart in Firestore:', err);
    return false;
  }
}

export async function reportMemoryInFirestore(
  memoryId: string
): Promise<{ ok: boolean; reports: number; hidden: boolean }> {
  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, reports: 0, hidden: false };
    const docRef = doc(db, MEMORIES_COLLECTION, memoryId);

    const outcome = await runTransaction(db, async (tx) => {
      const snap = await tx.get(docRef);
      if (!snap.exists()) {
        return { ok: false, reports: 0, hidden: false };
      }
      const data = snap.data() as Record<string, unknown>;
      const nextReports = getSafeCount(data.reports, 0) + 1;
      const shouldHide = nextReports >= 3;

      tx.set(
        docRef,
        {
          reports: nextReports,
          ...(shouldHide ? { approved: false, hiddenAt: serverTimestamp() } : {}),
        },
        { merge: true }
      );

      return { ok: true, reports: nextReports, hidden: shouldHide };
    });

    return outcome;
  } catch (err) {
    console.warn('Unable to report memory in Firestore:', err);
    return { ok: false, reports: 0, hidden: false };
  }
}

const VALID_YOUTH_HERITAGE_ICONS: YouthHeritageIconId[] = [
  'sadu-star',
  'brass-dallah',
  'palm-frond',
  'desert-dune',
  'heritage-lantern',
  'woven-loom',
];

const VALID_YOUTH_SCHOOL_LEVELS: YouthSchoolLevel[] = [
  'middle-school',
  'high-school',
  'university',
  'community-youth',
];

const VALID_YOUTH_REQUEST_CATEGORIES: YouthRequestCategory[] = [
  'craft-info',
  'souq-navigation',
  'maker-story',
  'general-guide',
];

const VALID_YOUTH_REQUEST_STATUSES: YouthRequestStatus[] = [
  'pending_review',
  'open',
  'answered',
  'rejected',
  'flagged',
];
const VALID_YOUTH_SUBMISSION_STATUSES: YouthSubmissionStatus[] = [
  'pending_review',
  'pending',
  'approved',
  'rejected',
  'flagged',
];

export function normalizeNumericPin(rawPin: unknown): string {
  if (typeof rawPin === 'number' && Number.isFinite(rawPin)) {
    return String(Math.floor(rawPin)).slice(0, 4);
  }
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  let normalized = String(rawPin || '').trim();
  for (let i = 0; i < 10; i++) {
    normalized = normalized.split(arabicDigits[i]).join(String(i));
  }
  return normalized.replace(/\D/g, '').slice(0, 4);
}

export function normalizeYouthAmbassadorId(rawId: string): string {
  const arabicDigits = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];
  let normalized = String(rawId || '').trim();
  for (let i = 0; i < 10; i++) {
    normalized = normalized.split(arabicDigits[i]).join(String(i));
  }
  const cleaned = normalized.toUpperCase().replace(/[^A-Z0-9-]/g, '');
  if (/^RY-\d{4}$/.test(cleaned)) return cleaned;
  const digits = cleaned.replace(/\D/g, '').slice(0, 4);
  if (digits.length === 4) return `RY-${digits}`;
  return cleaned;
}

function parseYouthAmbassadorDoc(
  id: string,
  raw: Record<string, unknown>,
  includePrivate = false
): YouthAmbassador | null {
  if (
    raw.deleted === true ||
    raw.isDeleted === true ||
    raw.status === 'deleted'
  ) {
    return null;
  }
  const displayName = typeof raw.displayName === 'string' ? raw.displayName.trim() : '';
  if (!displayName) return null;

  const rawIcon = typeof raw.heritageIcon === 'string' ? raw.heritageIcon.trim() : '';
  const heritageIcon: YouthHeritageIconId = VALID_YOUTH_HERITAGE_ICONS.includes(
    rawIcon as YouthHeritageIconId
  )
    ? (rawIcon as YouthHeritageIconId)
    : 'sadu-star';

  const rawLevel = typeof raw.schoolLevel === 'string' ? raw.schoolLevel.trim() : '';
  const schoolLevel: YouthSchoolLevel = VALID_YOUTH_SCHOOL_LEVELS.includes(
    rawLevel as YouthSchoolLevel
  )
    ? (rawLevel as YouthSchoolLevel)
    : 'high-school';

  const rawClaimed =
    raw.claimedTaskCycles && typeof raw.claimedTaskCycles === 'object'
      ? (raw.claimedTaskCycles as Record<string, unknown>)
      : {};
  const claimedTaskCycles: Record<string, string> = {};
  for (const [key, val] of Object.entries(rawClaimed)) {
    if (typeof val === 'string' && val.trim().length > 0) {
      claimedTaskCycles[key] = val.trim();
    }
  }

  const rawWeekly =
    raw.weeklySubmissions && typeof raw.weeklySubmissions === 'object'
      ? (raw.weeklySubmissions as Record<string, unknown>)
      : {};
  const weeklySubmissions: Record<string, number> = {};
  for (const [key, val] of Object.entries(rawWeekly)) {
    weeklySubmissions[key] = getSafeCount(val, 0);
  }

  const rawEmail =
    includePrivate && typeof raw.email === 'string' && raw.email.trim()
      ? raw.email.trim()
      : undefined;

  const rawPin =
    typeof raw.pin === 'string'
      ? raw.pin.trim()
      : typeof raw.pin === 'number' && Number.isFinite(raw.pin)
        ? String(raw.pin).trim()
        : '';

  const rawCertDisplayName =
    typeof raw.certificateDisplayName === 'string'
      ? normalizeCertificateDisplayName(raw.certificateDisplayName, '')
      : '';
  const certificateNameLocked = Boolean(
    raw.certificateNameLocked || raw.certificateNameKey || rawCertDisplayName
  );
  const certificateClaimedAt = resolveOptionalIsoTimestamp(
    raw.certificateClaimedAt,
    raw.certificateClaimedAtIso
  );

  return {
    docId: id,
    ambassadorId:
      typeof raw.ambassadorId === 'string' && raw.ambassadorId.trim()
        ? normalizeYouthAmbassadorId(raw.ambassadorId)
        : normalizeYouthAmbassadorId(id),
    displayName,
    ...(rawEmail ? { email: rawEmail } : {}),
    schoolLevel,
    heritageIcon,
    pin: includePrivate ? rawPin : '',
    coins: getSafeCount(raw.coins, 0),
    tasksCompleted: getSafeCount(raw.tasksCompleted, 0),
    volunteeringHours: getSafeCount(raw.volunteeringHours, 0),
    ...(rawCertDisplayName ? { certificateDisplayName: rawCertDisplayName } : {}),
    ...(certificateNameLocked ? { certificateNameLocked: true } : {}),
    ...(certificateClaimedAt ? { certificateClaimedAt } : {}),
    claimedTaskCycles,
    weeklySubmissions,
    createdAt: resolveIsoTimestamp(raw.createdAt, raw.createdAtIso),
    updatedAt: resolveIsoTimestamp(raw.updatedAt, raw.updatedAtIso),
  };
}

export async function createYouthAmbassadorInFirestore(payload: {
  displayName: string;
  email: string;
  schoolLevel: YouthSchoolLevel;
  pin: string;
  heritageIcon: YouthHeritageIconId;
}): Promise<{ ok: true; ambassador: YouthAmbassador } | { ok: false; reason: 'invalid' | 'unavailable' }> {
  const cleanName = payload.displayName.trim().slice(0, 48);
  const cleanEmail = payload.email.trim().toLowerCase().slice(0, 120);
  const cleanPin = payload.pin.trim();
  if (
    !cleanName ||
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail) ||
    !/^\d{4}$/.test(cleanPin)
  ) {
    return { ok: false, reason: 'invalid' };
  }

  const safeLevel: YouthSchoolLevel = VALID_YOUTH_SCHOOL_LEVELS.includes(payload.schoolLevel)
    ? payload.schoolLevel
    : 'high-school';
  const safeIcon: YouthHeritageIconId = VALID_YOUTH_HERITAGE_ICONS.includes(payload.heritageIcon)
    ? payload.heritageIcon
    : 'sadu-star';

  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, reason: 'unavailable' };

    let chosenId = '';
    for (let attempt = 0; attempt < 8; attempt++) {
      const num = Math.floor(1000 + Math.random() * 9000);
      const candidateId = `RY-${num}`;
      const existing = await getDocFromServer(doc(db, YOUTH_AMBASSADORS_COLLECTION, candidateId));
      if (!existing.exists()) {
        chosenId = candidateId;
        break;
      }
    }
    if (!chosenId) {
      const fallbackDigits = String(Date.now()).slice(-4);
      chosenId = `RY-${fallbackDigits}`;
    }

    const metricsRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
    const metricsSnap = await getDocFromServer(metricsRef);
    const needsPreCount =
      !metricsSnap.exists() || typeof metricsSnap.data()?.registeredAmbassadors !== 'number';
    let preExistingCount = 0;
    if (needsPreCount) {
      preExistingCount = await countActiveYouthAmbassadorsFromServer(db);
    }

    const nowIso = new Date().toISOString();
    const docRef = doc(db, YOUTH_AMBASSADORS_COLLECTION, chosenId);

    await runTransaction(db, async (tx) => {
      const mSnap = await tx.get(metricsRef);
      tx.set(
        docRef,
        {
          ambassadorId: chosenId,
          displayName: cleanName,
          email: cleanEmail,
          schoolLevel: safeLevel,
          heritageIcon: safeIcon,
          pin: cleanPin,
          coins: 0,
          tasksCompleted: 0,
          volunteeringHours: 0,
          claimedTaskCycles: {},
          weeklySubmissions: {},
          createdAtIso: nowIso,
          updatedAtIso: nowIso,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      const mData = mSnap.exists() ? (mSnap.data() as Record<string, unknown>) : {};
      const currentRegistered =
        mSnap.exists() && typeof mData.registeredAmbassadors === 'number'
          ? getSafeCount(mData.registeredAmbassadors, 0)
          : preExistingCount;

      if (!mSnap.exists()) {
        tx.set(metricsRef, {
          totalScans: 0,
          traditionalSouqScans: 0,
          traditionalCraftViews: 0,
          totalBadgesEarned: 0,
          craftScanCounts: ZERO_CRAFT_SCAN_COUNTS,
          routeSaveCounts: ZERO_ROUTE_SAVE_COUNTS,
          makerProfileViews: 0,
          milestone4Unlocks: 0,
          milestone8Unlocks: 0,
          milestone12Unlocks: 0,
          makerStats: {},
          registeredAmbassadors: currentRegistered + 1,
          [CRAFT_STATS_RESET_FLAG]: true,
          craftScanViewsResetAt: serverTimestamp(),
          craftScanViewsResetAtIso: new Date().toISOString(),
          updatedAt: serverTimestamp(),
        });
      } else {
        tx.set(
          metricsRef,
          {
            registeredAmbassadors: currentRegistered + 1,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    });

    return {
      ok: true,
      ambassador: {
        docId: chosenId,
        ambassadorId: chosenId,
        displayName: cleanName,
        email: cleanEmail,
        schoolLevel: safeLevel,
        heritageIcon: safeIcon,
        pin: cleanPin,
        coins: 0,
        tasksCompleted: 0,
        volunteeringHours: 0,
        claimedTaskCycles: {},
        weeklySubmissions: {},
        createdAt: nowIso,
        updatedAt: nowIso,
      },
    };
  } catch (err) {
    console.warn('Unable to create Ramsa Youth Ambassador in Firestore:', err);
    return { ok: false, reason: 'unavailable' };
  }
}

export async function deleteYouthAmbassadorInFirestore(payload: {
  docId?: string;
  ambassadorId: string;
  displayName?: string;
  sessionPin?: string;
  confirmIdentifier: string;
  confirmPin: string;
}): Promise<
  | { ok: true; registeredAmbassadors: number | null; localFallback?: boolean }
  | {
      ok: false;
      reason: 'invalid-credentials' | 'not-found' | 'unavailable';
      errorMessage?: string;
    }
> {
  const rawAmbassadorId = payload.ambassadorId.trim();
  const normalizedTargetId = normalizeYouthAmbassadorId(rawAmbassadorId);
  const cleanDocId = typeof payload.docId === 'string' ? payload.docId.trim() : '';
  const cleanDisplayName = typeof payload.displayName === 'string' ? payload.displayName.trim() : '';
  const cleanSessionPin = normalizeNumericPin(payload.sessionPin);
  const cleanIdentifier = payload.confirmIdentifier.trim();
  const cleanPin = normalizeNumericPin(payload.confirmPin);

  if (!cleanIdentifier || !/^\d{4}$/.test(cleanPin)) {
    return { ok: false, reason: 'invalid-credentials' };
  }

  const matchesLocalIdentity = () => {
    const normalizedInput = normalizeYouthAmbassadorId(cleanIdentifier);
    const idMatch =
      (rawAmbassadorId.length > 0 &&
        cleanIdentifier.toLowerCase() === rawAmbassadorId.toLowerCase()) ||
      (cleanDocId.length > 0 &&
        cleanIdentifier.toLowerCase() === cleanDocId.toLowerCase()) ||
      (/^RY-\d{4}$/.test(normalizedInput) &&
        /^RY-\d{4}$/.test(normalizedTargetId) &&
        normalizedInput === normalizedTargetId) ||
      (cleanDisplayName.length > 0 &&
        cleanIdentifier.toLowerCase() === cleanDisplayName.toLowerCase());
    const pinMatch = cleanSessionPin.length > 0 && cleanSessionPin === cleanPin;
    return idMatch && pinMatch;
  };

  try {
    if (isBrowserOffline()) {
      return { ok: false, reason: 'unavailable' };
    }
    const db = await getFirestoreClient();
    if (!db) {
      if (!matchesLocalIdentity()) {
        return { ok: false, reason: 'invalid-credentials' };
      }
      return { ok: true, registeredAmbassadors: null, localFallback: true };
    }

    const candidateDocIds = Array.from(
      new Set(
        [cleanDocId, normalizedTargetId, rawAmbassadorId, rawAmbassadorId.toLowerCase()].filter(
          (val) => val.length > 0
        )
      )
    );

    let foundSnap: DocumentSnapshot | null = null;
    for (const candidateId of candidateDocIds) {
      const ref = doc(db, YOUTH_AMBASSADORS_COLLECTION, candidateId);
      try {
        const snap = await getDocFromServer(ref);
        if (snap.exists()) {
          foundSnap = snap;
          break;
        }
      } catch (serverReadErr) {
        console.warn(
          `Server lookup failed for ambassador doc "${candidateId}", falling back to getDoc:`,
          serverReadErr
        );
        try {
          const snap = await getDoc(ref);
          if (snap.exists()) {
            foundSnap = snap;
            break;
          }
        } catch (cacheReadErr) {
          console.warn(`Cache lookup failed for ambassador doc "${candidateId}":`, cacheReadErr);
        }
      }
    }

    if (!foundSnap && normalizedTargetId) {
      try {
        const byFieldQuery = query(
          collection(db, YOUTH_AMBASSADORS_COLLECTION),
          where('ambassadorId', '==', normalizedTargetId),
          limit(5)
        );
        const qSnap = await getDocs(byFieldQuery);
        if (!qSnap.empty) {
          foundSnap = qSnap.docs[0];
        }
      } catch (fieldQueryErr) {
        console.warn('Ambassador field query lookup failed, trying collection scan:', fieldQueryErr);
      }
    }

    if (!foundSnap) {
      try {
        const allSnap = await getDocs(
          query(collection(db, YOUTH_AMBASSADORS_COLLECTION), limit(100))
        );
        const inputLower = cleanIdentifier.toLowerCase();
        const inputNorm = normalizeYouthAmbassadorId(cleanIdentifier);
        const matched = allSnap.docs.find((d) => {
          const data = (d.data() || {}) as Record<string, unknown>;
          const docAmbId =
            typeof data.ambassadorId === 'string' && data.ambassadorId.trim()
              ? data.ambassadorId.trim()
              : d.id;
          const docAmbNorm = normalizeYouthAmbassadorId(docAmbId);
          const docNameLower =
            typeof data.displayName === 'string' ? data.displayName.trim().toLowerCase() : '';

          if (normalizedTargetId && docAmbNorm === normalizedTargetId) return true;
          if (rawAmbassadorId && docAmbId.toLowerCase() === rawAmbassadorId.toLowerCase()) {
            return true;
          }
          if (docAmbId.toLowerCase() === inputLower || d.id.toLowerCase() === inputLower) {
            return true;
          }
          if (/^RY-\d{4}$/.test(inputNorm) && docAmbNorm === inputNorm) return true;
          if (docNameLower && docNameLower === inputLower) return true;
          return false;
        });
        if (matched) {
          foundSnap = matched;
        }
      } catch (scanErr) {
        console.warn('Ambassador collection scan lookup failed:', scanErr);
      }
    }

    if (!foundSnap || !foundSnap.exists()) {
      if (matchesLocalIdentity()) {
        console.warn(
          'Ambassador document was not found in Firestore; clearing local session fallback:',
          normalizedTargetId
        );
        return { ok: true, registeredAmbassadors: null, localFallback: true };
      }
      console.error('Ambassador document not found in Firestore for deletion:', {
        ambassadorId: normalizedTargetId,
        docId: cleanDocId,
      });
      return { ok: false, reason: 'not-found' };
    }

    const rawData = (foundSnap.data() || {}) as Record<string, unknown>;
    if (
      rawData.deleted === true ||
      rawData.isDeleted === true ||
      rawData.status === 'deleted'
    ) {
      if (matchesLocalIdentity()) {
        return { ok: true, registeredAmbassadors: null, localFallback: true };
      }
      return { ok: false, reason: 'not-found' };
    }
    const docAmbassadorId =
      typeof rawData.ambassadorId === 'string' && rawData.ambassadorId.trim()
        ? rawData.ambassadorId.trim()
        : foundSnap.id;
    const docDisplayName =
      typeof rawData.displayName === 'string' ? rawData.displayName.trim() : '';
    const docPin = normalizeNumericPin(rawData.pin);

    const normalizedInputId = normalizeYouthAmbassadorId(cleanIdentifier);
    const normalizedDocId = normalizeYouthAmbassadorId(docAmbassadorId);
    const inputLower = cleanIdentifier.toLowerCase();

    const identifierMatches =
      inputLower === docAmbassadorId.toLowerCase() ||
      inputLower === foundSnap.id.toLowerCase() ||
      (/^RY-\d{4}$/.test(normalizedInputId) && normalizedInputId === normalizedDocId) ||
      (docDisplayName.length > 0 && inputLower === docDisplayName.toLowerCase());

    const expectedPin = docPin || cleanSessionPin;
    if (!identifierMatches || !expectedPin || expectedPin !== cleanPin) {
      return { ok: false, reason: 'invalid-credentials' };
    }

    try {
      await deleteDoc(foundSnap.ref);
    } catch (delErr) {
      console.warn(
        'deleteDoc failed on ambassador doc (likely Firestore delete permission disabled in rules); performing tombstone wipe:',
        delErr
      );
      const tombstonePayload = {
        deleted: true,
        isDeleted: true,
        status: 'deleted',
        displayName: '',
        ambassadorId: '',
        email: '',
        pin: '',
        schoolLevel: '',
        heritageIcon: '',
        coins: 0,
        tasksCompleted: 0,
        volunteeringHours: 0,
        claimedTaskCycles: {},
        weeklySubmissions: {},
        deletedAtIso: new Date().toISOString(),
        deletedAt: serverTimestamp(),
        updatedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(foundSnap.ref, tombstonePayload, { merge: false });
    }

    let nextRegistered: number | null = null;
    const metricsRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
    const metricsPreSnap = await getDoc(metricsRef).catch(() => null);
    const needsFallbackCount =
      !metricsPreSnap ||
      !metricsPreSnap.exists() ||
      typeof metricsPreSnap.data()?.registeredAmbassadors !== 'number' ||
      !Number.isFinite(metricsPreSnap.data()?.registeredAmbassadors);
    const remainingActiveCount = needsFallbackCount
      ? await countActiveYouthAmbassadorsFromServer(db).catch(() => null)
      : null;

    try {
      nextRegistered = await runTransaction(db, async (tx) => {
        const mSnap = await tx.get(metricsRef);
        const mData = mSnap.exists() ? (mSnap.data() as Record<string, unknown>) : {};
        const hasNumericCount =
          mSnap.exists() &&
          typeof mData.registeredAmbassadors === 'number' &&
          Number.isFinite(mData.registeredAmbassadors);

        const decremented = hasNumericCount
          ? Math.max(0, Math.floor(mData.registeredAmbassadors as number) - 1)
          : Math.max(0, remainingActiveCount ?? 0);

        if (!mSnap.exists()) {
          tx.set(metricsRef, {
            totalScans: 0,
            traditionalSouqScans: 0,
            traditionalCraftViews: 0,
            totalBadgesEarned: 0,
            craftScanCounts: ZERO_CRAFT_SCAN_COUNTS,
            routeSaveCounts: ZERO_ROUTE_SAVE_COUNTS,
            makerProfileViews: 0,
            milestone4Unlocks: 0,
            milestone8Unlocks: 0,
            milestone12Unlocks: 0,
            makerStats: {},
            registeredAmbassadors: decremented,
            [CRAFT_STATS_RESET_FLAG]: true,
            craftScanViewsResetAt: serverTimestamp(),
            craftScanViewsResetAtIso: new Date().toISOString(),
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(
            metricsRef,
            {
              registeredAmbassadors: decremented,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }

        return decremented;
      });
    } catch (counterTxErr) {
      const counterErrMsg =
        counterTxErr instanceof Error ? counterTxErr.message : String(counterTxErr);
      console.error(
        'Error decrementing registeredAmbassadors in transaction after deleteDoc:',
        counterErrMsg,
        counterTxErr
      );
      try {
        const mSnap = await getDoc(metricsRef);
        const mData = mSnap.exists() ? (mSnap.data() as Record<string, unknown>) : {};
        const currentRegistered =
          mSnap.exists() && typeof mData.registeredAmbassadors === 'number'
            ? getSafeCount(mData.registeredAmbassadors, 0)
            : 1;
        const decremented = Math.max(0, currentRegistered - 1);
        await setDoc(
          metricsRef,
          {
            registeredAmbassadors: decremented,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        nextRegistered = decremented;
      } catch (counterFallbackErr) {
        const fbMsg =
          counterFallbackErr instanceof Error
            ? counterFallbackErr.message
            : String(counterFallbackErr);
        console.error(
          'Fallback registeredAmbassadors decrement also failed:',
          fbMsg,
          counterFallbackErr
        );
      }
    }

    return { ok: true, registeredAmbassadors: nextRegistered };
  } catch (err) {
    const errorMessage = err instanceof Error ? err.message : String(err);
    console.error('Unable to delete Ramsa Youth Ambassador in Firestore:', errorMessage, err);
    return { ok: false, reason: 'unavailable', errorMessage };
  }
}

export async function loginYouthAmbassadorInFirestore(
  rawAmbassadorId: string,
  rawPin: string
): Promise<
  | { ok: true; ambassador: YouthAmbassador }
  | { ok: false; reason: 'not-found' | 'invalid-pin' | 'unavailable' }
> {
  const ambassadorId = normalizeYouthAmbassadorId(rawAmbassadorId);
  const pin = rawPin.trim();
  if (!/^RY-\d{4}$/.test(ambassadorId)) {
    return { ok: false, reason: 'not-found' };
  }
  if (!/^\d{4}$/.test(pin)) {
    return { ok: false, reason: 'invalid-pin' };
  }

  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, reason: 'unavailable' };

    const docRef = doc(db, YOUTH_AMBASSADORS_COLLECTION, ambassadorId);
    const snapshot = await getDocFromServer(docRef);
    if (!snapshot.exists()) {
      return { ok: false, reason: 'not-found' };
    }

    const parsed = parseYouthAmbassadorDoc(
      snapshot.id,
      snapshot.data() as Record<string, unknown>,
      true
    );
    if (!parsed) {
      return { ok: false, reason: 'not-found' };
    }
    if (parsed.pin !== pin) {
      return { ok: false, reason: 'invalid-pin' };
    }

    return { ok: true, ambassador: parsed };
  } catch (err) {
    console.warn('Unable to log in Ramsa Youth Ambassador from Firestore:', err);
    return { ok: false, reason: 'unavailable' };
  }
}

export async function claimYouthTaskInFirestore(payload: {
  ambassadorId: string;
  cycleKey: string;
  coinReward: number;
}): Promise<
  | { ok: true; ambassador: YouthAmbassador }
  | { ok: false; reason: 'already-claimed' | 'not-found' | 'unavailable' }
> {
  const ambassadorId = normalizeYouthAmbassadorId(payload.ambassadorId);
  const reward = Math.max(0, Math.floor(payload.coinReward));
  const cycleKey = payload.cycleKey.trim();
  if (!/^RY-\d{4}$/.test(ambassadorId) || !cycleKey || reward <= 0) {
    return { ok: false, reason: 'not-found' };
  }

  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, reason: 'unavailable' };

    const docRef = doc(db, YOUTH_AMBASSADORS_COLLECTION, ambassadorId);
    const snapshot = await getDocFromServer(docRef);
    if (!snapshot.exists()) {
      return { ok: false, reason: 'not-found' };
    }

    const existing = parseYouthAmbassadorDoc(
      snapshot.id,
      snapshot.data() as Record<string, unknown>,
      true
    );
    if (!existing) {
      return { ok: false, reason: 'not-found' };
    }
    if (existing.claimedTaskCycles[cycleKey]) {
      return { ok: false, reason: 'already-claimed' };
    }

    const nowIso = new Date().toISOString();
    await setDoc(
      docRef,
      {
        coins: increment(reward),
        tasksCompleted: increment(1),
        claimedTaskCycles: {
          [cycleKey]: nowIso,
        },
        updatedAtIso: nowIso,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    const updatedSnap = await getDocFromServer(docRef);
    const updatedAmbassador = updatedSnap.exists()
      ? parseYouthAmbassadorDoc(updatedSnap.id, updatedSnap.data() as Record<string, unknown>, true)
      : null;

    return {
      ok: true,
      ambassador: updatedAmbassador ?? {
        ...existing,
        coins: existing.coins + reward,
        tasksCompleted: existing.tasksCompleted + 1,
        claimedTaskCycles: {
          ...existing.claimedTaskCycles,
          [cycleKey]: nowIso,
        },
        updatedAt: nowIso,
      },
    };
  } catch (err) {
    console.warn('Unable to claim Ramsa Youth task in Firestore:', err);
    return { ok: false, reason: 'unavailable' };
  }
}

export function subscribeToYouthLeaderboard(
  onUpdate: (ambassadors: YouthAmbassador[]) => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(
        collection(db, YOUTH_AMBASSADORS_COLLECTION),
        orderBy('coins', 'desc'),
        limit(50)
      );
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .map((d) => parseYouthAmbassadorDoc(d.id, d.data() as Record<string, unknown>, false))
            .filter((item): item is YouthAmbassador => item !== null)
            .sort((a, b) => {
              if (b.coins !== a.coins) return b.coins - a.coins;
              if (b.tasksCompleted !== a.tasksCompleted) return b.tasksCompleted - a.tasksCompleted;
              return a.ambassadorId.localeCompare(b.ambassadorId);
            });
          onUpdate(parsed);
        },
        (err) => {
          console.warn('Firestore Ramsa Youth leaderboard listener paused:', err);
          if (!cancelled) onUpdate([]);
        }
      );
    } catch (err) {
      console.warn('Unable to subscribe to Ramsa Youth leaderboard:', err);
      if (!cancelled) onUpdate([]);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export interface YouthPlatformStats {
  activeCount: number;
  totalTasksCompleted: number;
  totalVolunteeringHours: number;
}

function summarizeActiveYouthDocs(
  docs: Array<{ id: string; data: () => unknown }>
): YouthPlatformStats {
  let activeCount = 0;
  let totalTasksCompleted = 0;
  let totalVolunteeringHours = 0;
  for (const d of docs) {
    const parsed = parseYouthAmbassadorDoc(d.id, d.data() as Record<string, unknown>, false);
    if (!parsed) continue;
    activeCount += 1;
    totalTasksCompleted += getSafeCount(parsed.tasksCompleted, 0);
    totalVolunteeringHours += getSafeCount(parsed.volunteeringHours, 0);
  }
  return {
    activeCount: Math.max(0, activeCount),
    totalTasksCompleted: Math.max(0, totalTasksCompleted),
    totalVolunteeringHours: Math.max(0, totalVolunteeringHours),
  };
}

async function countActiveYouthAmbassadorsFromServer(db: Firestore): Promise<number> {
  const snapshot = await getDocsFromServer(
    query(collection(db, YOUTH_AMBASSADORS_COLLECTION), limit(500))
  );
  return summarizeActiveYouthDocs(snapshot.docs).activeCount;
}

export async function fetchActiveYouthStatsFromServer(): Promise<YouthPlatformStats | null> {
  try {
    const db = await getFirestoreClient();
    if (!db) return null;
    const q = query(collection(db, YOUTH_AMBASSADORS_COLLECTION), limit(500));
    const snapshot = await getDocsFromServer(q).catch(() => getDocs(q));
    return summarizeActiveYouthDocs(snapshot.docs);
  } catch (err) {
    console.warn('Unable to fetch active Youth Ambassadors stats from server:', err);
    return null;
  }
}

export async function fetchActiveYouthAmbassadorsCountFromServer(): Promise<number | null> {
  const stats = await fetchActiveYouthStatsFromServer();
  return stats ? stats.activeCount : null;
}

export function subscribeToActiveYouthStats(
  onUpdate: (stats: YouthPlatformStats) => void,
  onError?: (err: unknown) => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(collection(db, YOUTH_AMBASSADORS_COLLECTION), limit(500));
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          onUpdate(summarizeActiveYouthDocs(snapshot.docs));
        },
        (err) => {
          console.warn('Firestore active Youth Ambassadors stats listener paused:', err);
          if (!cancelled) onError?.(err);
        }
      );
    } catch (err) {
      console.warn('Unable to subscribe to active Youth Ambassadors stats:', err);
      if (!cancelled) onError?.(err);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export function subscribeToActiveYouthAmbassadorsCount(
  onUpdate: (count: number) => void
): () => void {
  return subscribeToActiveYouthStats((stats) => {
    onUpdate(stats.activeCount);
  });
}

function parseYouthHelpRequestDoc(
  id: string,
  raw: Record<string, unknown>
): YouthHelpRequest | null {
  const questionText = typeof raw.questionText === 'string' ? raw.questionText.trim() : '';
  if (!questionText) return null;

  const rawCategory = typeof raw.category === 'string' ? raw.category.trim() : '';
  const category: YouthRequestCategory = VALID_YOUTH_REQUEST_CATEGORIES.includes(
    rawCategory as YouthRequestCategory
  )
    ? (rawCategory as YouthRequestCategory)
    : 'general-guide';

  const rawStatus = typeof raw.status === 'string' ? raw.status.trim() : '';
  const status: YouthRequestStatus = VALID_YOUTH_REQUEST_STATUSES.includes(
    rawStatus as YouthRequestStatus
  )
    ? (rawStatus as YouthRequestStatus)
    : 'pending_review';

  return {
    id,
    category,
    questionText,
    requesterName:
      typeof raw.requesterName === 'string' && raw.requesterName.trim()
        ? raw.requesterName.trim()
        : 'Souq Visitor',
    language: raw.language === 'ar' ? 'ar' : 'en',
    status,
    flagsCount: getSafeCount(raw.flagsCount, 0),
    approvedResponseCount: getSafeCount(raw.approvedResponseCount, 0),
    createdAt: resolveIsoTimestamp(raw.createdAt, raw.createdAtIso),
    updatedAt: resolveIsoTimestamp(raw.updatedAt, raw.updatedAtIso),
  };
}

export async function createYouthHelpRequestInFirestore(payload: {
  category: YouthRequestCategory;
  questionText: string;
  requesterName: string;
  language: 'en' | 'ar';
}): Promise<string | null> {
  try {
    const db = await getFirestoreClient();
    if (!db) return null;

    const category: YouthRequestCategory = VALID_YOUTH_REQUEST_CATEGORIES.includes(payload.category)
      ? payload.category
      : 'general-guide';
    const nowIso = new Date().toISOString();

    const docRef = await addDoc(collection(db, YOUTH_REQUESTS_COLLECTION), {
      category,
      questionText: payload.questionText.trim(),
      requesterName: payload.requesterName.trim() || 'Souq Visitor',
      language: payload.language === 'ar' ? 'ar' : 'en',
      status: 'pending_review',
      flagsCount: 0,
      approvedResponseCount: 0,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (err) {
    console.warn('Unable to create Youth help request in Firestore:', err);
    return null;
  }
}

export function subscribeToYouthHelpRequests(
  onUpdate: (requests: YouthHelpRequest[]) => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(
        collection(db, YOUTH_REQUESTS_COLLECTION),
        orderBy('createdAt', 'desc'),
        limit(60)
      );
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .map((d) => parseYouthHelpRequestDoc(d.id, d.data() as Record<string, unknown>))
            .filter((item): item is YouthHelpRequest => item !== null);
          onUpdate(parsed);
        },
        (err) => {
          console.warn('Firestore Youth requests listener paused:', err);
          if (!cancelled) onUpdate([]);
        }
      );
    } catch (err) {
      console.warn('Unable to subscribe to Youth requests:', err);
      if (!cancelled) onUpdate([]);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export async function flagYouthRequestInFirestore(requestId: string): Promise<boolean> {
  try {
    const db = await getFirestoreClient();
    if (!db) return false;
    const nowIso = new Date().toISOString();
    await setDoc(
      doc(db, YOUTH_REQUESTS_COLLECTION, requestId),
      {
        status: 'flagged',
        flagsCount: increment(1),
        flaggedAtIso: nowIso,
        updatedAtIso: nowIso,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Unable to flag Youth help request:', err);
    return false;
  }
}

export async function moderateYouthRequestInFirestore(payload: {
  requestId: string;
  action: 'approve' | 'dismiss-flag' | 'reject';
}): Promise<boolean> {
  try {
    const db = await getFirestoreClient();
    if (!db) return false;
    const docRef = doc(db, YOUTH_REQUESTS_COLLECTION, payload.requestId);
    const snap = await getDocFromServer(docRef);
    if (!snap.exists()) return false;
    const parsed = parseYouthHelpRequestDoc(snap.id, snap.data() as Record<string, unknown>);
    const nowIso = new Date().toISOString();

    if (payload.action === 'approve' || payload.action === 'dismiss-flag') {
      await setDoc(
        docRef,
        {
          status: parsed && parsed.approvedResponseCount > 0 ? 'answered' : 'open',
          flagsCount: 0,
          moderatedBy: 'moderator',
          moderatedAtIso: nowIso,
          updatedAtIso: nowIso,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    } else {
      await setDoc(
        docRef,
        {
          status: 'rejected',
          moderatedBy: 'moderator',
          moderatedAtIso: nowIso,
          updatedAtIso: nowIso,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }
    return true;
  } catch (err) {
    console.warn('Unable to moderate Youth help request:', err);
    return false;
  }
}

function parseYouthSubmissionDoc(
  id: string,
  raw: Record<string, unknown>
): YouthSubmission | null {
  const responseText = typeof raw.responseText === 'string' ? raw.responseText.trim() : '';
  const ambassadorId =
    typeof raw.ambassadorId === 'string' && raw.ambassadorId.trim()
      ? normalizeYouthAmbassadorId(raw.ambassadorId)
      : '';
  if (!responseText || !ambassadorId) return null;

  const rawIcon = typeof raw.ambassadorIcon === 'string' ? raw.ambassadorIcon.trim() : '';
  const ambassadorIcon: YouthHeritageIconId = VALID_YOUTH_HERITAGE_ICONS.includes(
    rawIcon as YouthHeritageIconId
  )
    ? (rawIcon as YouthHeritageIconId)
    : 'sadu-star';

  const rawStatus = typeof raw.status === 'string' ? raw.status.trim() : '';
  const status: YouthSubmissionStatus = VALID_YOUTH_SUBMISSION_STATUSES.includes(
    rawStatus as YouthSubmissionStatus
  )
    ? (rawStatus as YouthSubmissionStatus)
    : 'pending_review';

  const submissionType: YouthSubmissionType =
    raw.submissionType === 'request-response'
      ? 'request-response'
      : raw.submissionType === 'verified-tip'
        ? 'verified-tip'
        : 'heritage-contribution';

  const rawCategory = typeof raw.requestCategory === 'string' ? raw.requestCategory.trim() : '';
  const requestCategory = VALID_YOUTH_REQUEST_CATEGORIES.includes(
    rawCategory as YouthRequestCategory
  )
    ? (rawCategory as YouthRequestCategory)
    : undefined;

  const rawCraftId = typeof raw.craftId === 'string' ? (raw.craftId as CraftId) : undefined;
  const craftId = rawCraftId && rawCraftId in ZERO_CRAFT_SCAN_COUNTS ? rawCraftId : undefined;

  return {
    id,
    ambassadorId,
    ambassadorName:
      typeof raw.ambassadorName === 'string' && raw.ambassadorName.trim()
        ? raw.ambassadorName.trim()
        : ambassadorId,
    ambassadorIcon,
    submissionType,
    ...(typeof raw.requestId === 'string' && raw.requestId.trim()
      ? { requestId: raw.requestId.trim() }
      : {}),
    ...(requestCategory ? { requestCategory } : {}),
    ...(typeof raw.requestExcerpt === 'string' && raw.requestExcerpt.trim()
      ? { requestExcerpt: raw.requestExcerpt.trim() }
      : {}),
    ...(craftId ? { craftId } : {}),
    ...(typeof raw.cycleKey === 'string' && raw.cycleKey.trim()
      ? { cycleKey: raw.cycleKey.trim() }
      : {}),
    responseText,
    weekKey: typeof raw.weekKey === 'string' && raw.weekKey.trim() ? raw.weekKey.trim() : '',
    coinReward: getSafeCount(raw.coinReward, 100) || 100,
    status,
    flagsCount: getSafeCount(raw.flagsCount, 0),
    coinsAwarded: raw.coinsAwarded === true,
    createdAt: resolveIsoTimestamp(raw.createdAt, raw.createdAtIso),
    updatedAt: resolveIsoTimestamp(raw.updatedAt, raw.updatedAtIso),
  };
}

export async function submitYouthContributionInFirestore(payload: {
  ambassadorId: string;
  submissionType: YouthSubmissionType;
  requestId?: string;
  requestCategory?: YouthRequestCategory;
  requestExcerpt?: string;
  craftId?: CraftId;
  cycleKey?: string;
  responseText: string;
  weekKey: string;
  coinReward?: number;
}): Promise<
  | { ok: true; submissionId: string; ambassador: YouthAmbassador }
  | { ok: false; reason: 'weekly-limit-reached' | 'not-found' | 'unavailable'; weeklyCount?: number }
> {
  const ambassadorId = normalizeYouthAmbassadorId(payload.ambassadorId);
  const weekKey = payload.weekKey.trim();
  const reward = Math.max(50, Math.min(120, Math.floor(payload.coinReward ?? 100)));

  if (!/^RY-\d{4}$/.test(ambassadorId) || !weekKey) {
    return { ok: false, reason: 'not-found' };
  }

  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, reason: 'unavailable' };

    const ambRef = doc(db, YOUTH_AMBASSADORS_COLLECTION, ambassadorId);
    const ambSnap = await getDocFromServer(ambRef);
    if (!ambSnap.exists()) {
      return { ok: false, reason: 'not-found' };
    }

    const ambassador = parseYouthAmbassadorDoc(
      ambSnap.id,
      ambSnap.data() as Record<string, unknown>,
      true
    );
    if (!ambassador) {
      return { ok: false, reason: 'not-found' };
    }

    const isWeeklyCappedType = payload.submissionType === 'verified-tip';
    const currentWeeklyCount = getSafeCount(ambassador.weeklySubmissions?.[weekKey], 0);
    if (isWeeklyCappedType && currentWeeklyCount >= MAX_WEEKLY_YOUTH_SUBMISSIONS) {
      return {
        ok: false,
        reason: 'weekly-limit-reached',
        weeklyCount: currentWeeklyCount,
      };
    }

    const nowIso = new Date().toISOString();
    const subRef = await addDoc(collection(db, YOUTH_SUBMISSIONS_COLLECTION), {
      ambassadorId,
      ambassadorName: ambassador.displayName,
      ambassadorIcon: ambassador.heritageIcon,
      submissionType: payload.submissionType,
      ...(payload.requestId ? { requestId: payload.requestId } : {}),
      ...(payload.requestCategory ? { requestCategory: payload.requestCategory } : {}),
      ...(payload.requestExcerpt ? { requestExcerpt: payload.requestExcerpt.slice(0, 140) } : {}),
      ...(payload.craftId ? { craftId: payload.craftId } : {}),
      ...(payload.cycleKey ? { cycleKey: payload.cycleKey.trim() } : {}),
      responseText: payload.responseText.trim(),
      weekKey,
      coinReward: reward,
      status: 'pending_review',
      flagsCount: 0,
      coinsAwarded: false,
      createdAtIso: nowIso,
      updatedAtIso: nowIso,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (isWeeklyCappedType) {
      await setDoc(
        ambRef,
        {
          weeklySubmissions: {
            [weekKey]: increment(1),
          },
          updatedAtIso: nowIso,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
    }

    const updatedSnap = await getDocFromServer(ambRef);
    const updatedAmbassador = updatedSnap.exists()
      ? parseYouthAmbassadorDoc(updatedSnap.id, updatedSnap.data() as Record<string, unknown>, true)
      : null;

    return {
      ok: true,
      submissionId: subRef.id,
      ambassador: updatedAmbassador ?? {
        ...ambassador,
        ...(isWeeklyCappedType
          ? {
              weeklySubmissions: {
                ...(ambassador.weeklySubmissions || {}),
                [weekKey]: currentWeeklyCount + 1,
              },
            }
          : {}),
        updatedAt: nowIso,
      },
    };
  } catch (err) {
    console.warn('Unable to submit Youth contribution in Firestore:', err);
    return { ok: false, reason: 'unavailable' };
  }
}

export function subscribeToYouthSubmissions(
  onUpdate: (submissions: YouthSubmission[]) => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(
        collection(db, YOUTH_SUBMISSIONS_COLLECTION),
        orderBy('createdAt', 'desc'),
        limit(80)
      );
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .map((d) => parseYouthSubmissionDoc(d.id, d.data() as Record<string, unknown>))
            .filter((item): item is YouthSubmission => item !== null);
          onUpdate(parsed);
        },
        (err) => {
          console.warn('Firestore Youth submissions listener paused:', err);
          if (!cancelled) onUpdate([]);
        }
      );
    } catch (err) {
      console.warn('Unable to subscribe to Youth submissions:', err);
      if (!cancelled) onUpdate([]);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export async function flagYouthSubmissionInFirestore(submissionId: string): Promise<boolean> {
  try {
    const db = await getFirestoreClient();
    if (!db) return false;
    const nowIso = new Date().toISOString();
    await setDoc(
      doc(db, YOUTH_SUBMISSIONS_COLLECTION, submissionId),
      {
        status: 'flagged',
        flagsCount: increment(1),
        flaggedAtIso: nowIso,
        updatedAtIso: nowIso,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Unable to flag Youth submission:', err);
    return false;
  }
}

export async function moderateYouthSubmissionInFirestore(payload: {
  submissionId: string;
  action: 'approve' | 'reject' | 'dismiss-flag';
}): Promise<{ ok: boolean; coinsAwardedNow: number }> {
  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, coinsAwardedNow: 0 };

    const subRef = doc(db, YOUTH_SUBMISSIONS_COLLECTION, payload.submissionId);
    const subSnap = await getDocFromServer(subRef);
    if (!subSnap.exists()) return { ok: false, coinsAwardedNow: 0 };

    const existing = parseYouthSubmissionDoc(subSnap.id, subSnap.data() as Record<string, unknown>);
    if (!existing) return { ok: false, coinsAwardedNow: 0 };

    const nowIso = new Date().toISOString();

    if (payload.action === 'approve') {
      const shouldAwardCoins = !existing.coinsAwarded;
      await setDoc(
        subRef,
        {
          status: 'approved',
          coinsAwarded: true,
          moderatedBy: 'moderator',
          moderatedAtIso: nowIso,
          updatedAtIso: nowIso,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      if (shouldAwardCoins) {
        await setDoc(
          doc(db, YOUTH_AMBASSADORS_COLLECTION, existing.ambassadorId),
          {
            coins: increment(existing.coinReward),
            tasksCompleted: increment(1),
            ...(existing.cycleKey
              ? {
                  claimedTaskCycles: {
                    [existing.cycleKey]: nowIso,
                  },
                }
              : {}),
            updatedAtIso: nowIso,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }

      if (existing.requestId) {
        await setDoc(
          doc(db, YOUTH_REQUESTS_COLLECTION, existing.requestId),
          {
            status: 'answered',
            approvedResponseCount: increment(1),
            updatedAtIso: nowIso,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }

      return { ok: true, coinsAwardedNow: shouldAwardCoins ? existing.coinReward : 0 };
    }

    if (payload.action === 'reject') {
      await setDoc(
        subRef,
        {
          status: 'rejected',
          moderatedBy: 'moderator',
          moderatedAtIso: nowIso,
          updatedAtIso: nowIso,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      return { ok: true, coinsAwardedNow: 0 };
    }

    // dismiss-flag
    await setDoc(
      subRef,
      {
        status: existing.coinsAwarded ? 'approved' : 'pending_review',
        flagsCount: 0,
        moderatedBy: 'moderator',
        moderatedAtIso: nowIso,
        updatedAtIso: nowIso,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return { ok: true, coinsAwardedNow: 0 };
  } catch (err) {
    console.warn('Unable to moderate Youth submission:', err);
    return { ok: false, coinsAwardedNow: 0 };
  }
}

function parseYouthRedemptionDoc(
  id: string,
  raw: Record<string, unknown>
): YouthRedemptionRecord | null {
  const ambassadorId =
    typeof raw.ambassadorId === 'string' && raw.ambassadorId.trim()
      ? normalizeYouthAmbassadorId(raw.ambassadorId)
      : '';
  const rewardTitle = typeof raw.rewardTitle === 'string' ? raw.rewardTitle.trim() : '';
  if (!ambassadorId || !rewardTitle) return null;

  return {
    id,
    ambassadorId,
    ambassadorName:
      typeof raw.ambassadorName === 'string' && raw.ambassadorName.trim()
        ? raw.ambassadorName.trim()
        : ambassadorId,
    redemptionType: 'volunteering-hours',
    rewardTitle,
    hoursCredited: getSafeCount(raw.hoursCredited, 1) || 1,
    coinsSpent: getSafeCount(raw.coinsSpent, 0),
    status: 'logged',
    createdAt: resolveIsoTimestamp(raw.createdAt, raw.createdAtIso),
  };
}

export async function redeemYouthVolunteeringHoursInFirestore(payload: {
  ambassadorId: string;
  coinsCost: number;
  hoursToCredit: number;
  rewardTitle: string;
}): Promise<
  | { ok: true; redemptionId: string; ambassador: YouthAmbassador }
  | { ok: false; reason: 'insufficient-coins' | 'not-found' | 'invalid' | 'unavailable' }
> {
  const ambassadorId = normalizeYouthAmbassadorId(payload.ambassadorId);
  const coinsCost = Math.floor(payload.coinsCost);
  const hoursToCredit = Math.floor(payload.hoursToCredit);
  const rewardTitle = payload.rewardTitle.trim();

  if (!/^RY-\d{4}$/.test(ambassadorId) || coinsCost <= 0 || hoursToCredit <= 0 || !rewardTitle) {
    return { ok: false, reason: 'invalid' };
  }

  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, reason: 'unavailable' };

    const ambRef = doc(db, YOUTH_AMBASSADORS_COLLECTION, ambassadorId);
    const redemptionRef = doc(collection(db, YOUTH_REDEMPTIONS_COLLECTION));
    const nowIso = new Date().toISOString();

    const outcome = await runTransaction(db, async (tx) => {
      const ambSnap = await tx.get(ambRef);
      if (!ambSnap.exists()) {
        return { ok: false as const, reason: 'not-found' as const };
      }

      const existing = parseYouthAmbassadorDoc(
        ambSnap.id,
        ambSnap.data() as Record<string, unknown>,
        true
      );
      if (!existing) {
        return { ok: false as const, reason: 'not-found' as const };
      }

      if (existing.coins < coinsCost) {
        return { ok: false as const, reason: 'insufficient-coins' as const };
      }

      const nextCoins = existing.coins - coinsCost;
      const nextHours = (existing.volunteeringHours ?? 0) + hoursToCredit;

      tx.set(
        ambRef,
        {
          coins: nextCoins,
          volunteeringHours: nextHours,
          updatedAtIso: nowIso,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      tx.set(redemptionRef, {
        ambassadorId,
        ambassadorName: existing.displayName,
        redemptionType: 'volunteering-hours',
        rewardTitle,
        hoursCredited: hoursToCredit,
        coinsSpent: coinsCost,
        status: 'logged',
        createdAtIso: nowIso,
        createdAt: serverTimestamp(),
      });

      return {
        ok: true as const,
        redemptionId: redemptionRef.id,
        ambassador: {
          ...existing,
          coins: nextCoins,
          volunteeringHours: nextHours,
          updatedAt: nowIso,
        },
      };
    });

    return outcome;
  } catch (err) {
    console.warn('Unable to redeem Youth volunteering hours in Firestore:', err);
    return { ok: false, reason: 'unavailable' };
  }
}

export function subscribeToYouthRedemptions(
  ambassadorId: string,
  onUpdate: (records: YouthRedemptionRecord[]) => void
): () => void {
  const normalizedId = normalizeYouthAmbassadorId(ambassadorId);
  if (!/^RY-\d{4}$/.test(normalizedId)) {
    onUpdate([]);
    return () => {};
  }

  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(
        collection(db, YOUTH_REDEMPTIONS_COLLECTION),
        orderBy('createdAt', 'desc'),
        limit(60)
      );
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .map((d) => parseYouthRedemptionDoc(d.id, d.data() as Record<string, unknown>))
            .filter(
              (item): item is YouthRedemptionRecord =>
                item !== null && item.ambassadorId === normalizedId
            );
          onUpdate(parsed);
        },
        (err) => {
          console.warn('Firestore Youth redemptions listener paused:', err);
          if (!cancelled) onUpdate([]);
        }
      );
    } catch (err) {
      console.warn('Unable to subscribe to Youth redemptions:', err);
      if (!cancelled) onUpdate([]);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

function parseYouthCertificateRequestDoc(
  id: string,
  raw: Record<string, unknown>
): YouthCertificateRequestRecord | null {
  const ambassadorId =
    typeof raw.ambassadorId === 'string' && raw.ambassadorId.trim()
      ? normalizeYouthAmbassadorId(raw.ambassadorId)
      : '';
  const displayName = normalizeCertificateDisplayName(
    typeof raw.displayName === 'string' ? raw.displayName : '',
    ''
  );
  if (!ambassadorId || !displayName) return null;

  const certificateNameLocked = Boolean(
    raw.certificateNameLocked ?? raw.certificateNameKey ?? displayName
  );
  const certificateNameKey =
    typeof raw.certificateNameKey === 'string' && raw.certificateNameKey.trim()
      ? raw.certificateNameKey.trim()
      : buildCertificateSyncKey(ambassadorId, displayName);
  const lockedAt = resolveOptionalIsoTimestamp(raw.lockedAt, raw.lockedAtIso);

  return {
    id,
    ambassadorId,
    displayName,
    email: typeof raw.email === 'string' ? raw.email.trim() : '',
    volunteeringHours: getSafeCount(raw.volunteeringHours, 1) || 1,
    status: raw.status === 'issued' ? 'issued' : 'pending',
    certificateNameLocked,
    certificateNameKey,
    ...(lockedAt ? { lockedAt } : {}),
    createdAt: resolveIsoTimestamp(raw.createdAt, raw.createdAtIso),
  };
}

export async function requestYouthCertificateInFirestore(payload: {
  ambassadorId: string;
  recipientName?: string;
}): Promise<
  | { ok: true; request: YouthCertificateRequestRecord }
  | { ok: false; reason: 'insufficient-hours' | 'not-found' | 'unavailable' }
> {
  const ambassadorId = normalizeYouthAmbassadorId(payload.ambassadorId);
  if (!/^RY-\d{4}$/.test(ambassadorId)) {
    return { ok: false, reason: 'not-found' };
  }

  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, reason: 'unavailable' };

    const ambRef = doc(db, YOUTH_AMBASSADORS_COLLECTION, ambassadorId);
    const ambSnap = await getDocFromServer(ambRef);
    if (!ambSnap.exists()) {
      return { ok: false, reason: 'not-found' };
    }

    const existing = parseYouthAmbassadorDoc(
      ambSnap.id,
      ambSnap.data() as Record<string, unknown>,
      true
    );
    if (!existing) {
      return { ok: false, reason: 'not-found' };
    }

    const hours = existing.volunteeringHours ?? 0;
    if (hours < YOUTH_CERTIFICATE_MIN_HOURS) {
      return { ok: false, reason: 'insufficient-hours' };
    }

    // Check legacy certificate requests if ambassador doc doesn't yet carry the lock
    let legacyLockedName: string | undefined;
    let legacyLockedAt: string | undefined;
    if (!existing.certificateNameLocked || !existing.certificateDisplayName) {
      try {
        const reqQuery = query(
          collection(db, YOUTH_CERTIFICATE_REQUESTS_COLLECTION),
          orderBy('createdAt', 'desc'),
          limit(40)
        );
        const reqSnap = await getDocsFromServer(reqQuery).catch(() => getDocs(reqQuery));
        const priorForAmbassador = reqSnap.docs
          .map((d) =>
            parseYouthCertificateRequestDoc(d.id, d.data() as Record<string, unknown>)
          )
          .filter(
            (item): item is YouthCertificateRequestRecord =>
              item !== null && item.ambassadorId === existing.ambassadorId
          )
          .sort(
            (a, b) => (Date.parse(a.createdAt) || 0) - (Date.parse(b.createdAt) || 0)
          );
        if (priorForAmbassador.length > 0) {
          legacyLockedName = priorForAmbassador[0].displayName;
          legacyLockedAt = priorForAmbassador[0].lockedAt || priorForAmbassador[0].createdAt;
        }
      } catch {
        // Non-blocking fallback when prior request lookup is unavailable
      }
    }

    const nowIso = new Date().toISOString();
    const alreadyLocked = Boolean(
      existing.certificateNameLocked ||
        existing.certificateDisplayName ||
        legacyLockedName
    );
    const lockedName = resolveLockedCertificateName({
      isLocked: alreadyLocked,
      lockedName: existing.certificateDisplayName || legacyLockedName,
      candidateName: payload.recipientName || existing.displayName,
      fallback: existing.displayName,
    });
    const lockedAtIso = existing.certificateClaimedAt || legacyLockedAt || nowIso;
    const certificateNameKey = buildCertificateSyncKey(existing.ambassadorId, lockedName);

    const docRef = await addDoc(collection(db, YOUTH_CERTIFICATE_REQUESTS_COLLECTION), {
      ambassadorId: existing.ambassadorId,
      displayName: lockedName,
      email: existing.email || '',
      volunteeringHours: hours,
      status: 'pending',
      certificateNameLocked: true,
      certificateNameKey,
      lockedAtIso,
      createdAtIso: nowIso,
      createdAt: serverTimestamp(),
    });

    if (!existing.certificateNameLocked || !existing.certificateDisplayName) {
      try {
        await setDoc(
          ambRef,
          {
            certificateDisplayName: lockedName,
            certificateNameLocked: true,
            certificateClaimedAt: lockedAtIso,
            certificateNameKey,
            updatedAtIso: nowIso,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch {
        // Non-blocking: request document itself already records the locked recipient name
      }
    }

    return {
      ok: true,
      request: {
        id: docRef.id,
        ambassadorId: existing.ambassadorId,
        displayName: lockedName,
        email: existing.email || '',
        volunteeringHours: hours,
        status: 'pending',
        certificateNameLocked: true,
        certificateNameKey,
        lockedAt: lockedAtIso,
        createdAt: nowIso,
      },
    };
  } catch (err) {
    console.warn('Unable to submit Youth volunteering certificate request in Firestore:', err);
    return { ok: false, reason: 'unavailable' };
  }
}

export function subscribeToYouthCertificateRequests(
  ambassadorId: string,
  onUpdate: (requests: YouthCertificateRequestRecord[]) => void
): () => void {
  const normalizedId = normalizeYouthAmbassadorId(ambassadorId);
  if (!/^RY-\d{4}$/.test(normalizedId)) {
    onUpdate([]);
    return () => {};
  }

  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(
        collection(db, YOUTH_CERTIFICATE_REQUESTS_COLLECTION),
        orderBy('createdAt', 'desc'),
        limit(40)
      );
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .map((d) =>
              parseYouthCertificateRequestDoc(d.id, d.data() as Record<string, unknown>)
            )
            .filter(
              (item): item is YouthCertificateRequestRecord =>
                item !== null && item.ambassadorId === normalizedId
            );
          onUpdate(parsed);
        },
        (err) => {
          console.warn('Firestore Youth certificate requests listener paused:', err);
          if (!cancelled) onUpdate([]);
        }
      );
    } catch (err) {
      console.warn('Unable to subscribe to Youth certificate requests:', err);
      if (!cancelled) onUpdate([]);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

function parseAnyMakerDocForModerator(
  id: string,
  raw: Record<string, unknown>
): FamilyBusiness | null {
  if (
    raw.deleted === true ||
    raw.isDeleted === true ||
    raw.verificationStatus === 'deleted' ||
    raw.status === 'archived' ||
    raw.verificationStatus === 'archived' ||
    raw.archived === true ||
    raw.status === 'deleted'
  ) {
    return null;
  }
  const businessName = typeof raw.businessName === 'string' ? raw.businessName.trim() : '';
  const contact = typeof raw.contact === 'string' ? raw.contact.trim() : '';
  if (!businessName || !contact) return null;

  const rawCategory = typeof raw.category === 'string' ? raw.category.trim() : '';
  const category: BusinessCategory = VALID_MAKERS_CATEGORIES.includes(rawCategory as BusinessCategory)
    ? (rawCategory as BusinessCategory)
    : 'Al-Sadu & Textiles';

  const verificationStatus = normalizeVerificationStatus(
    raw.verificationStatus ?? raw.status,
    raw.verified,
    'verified'
  );
  const verified =
    typeof raw.verified === 'boolean' ? raw.verified : verificationStatus === 'verified';

  const products = parseFirestoreProducts(raw.products);
  const photos = parseFirestorePhotos(raw.photos, raw.images);
  const contactChannels = sanitizeContactChannels(raw.contactChannels);
  const rawHasNonNullPending =
    raw.pendingUpdate != null && typeof raw.pendingUpdate === 'object';
  const pendingUpdate = parsePendingBusinessUpdate(raw.pendingUpdate, raw);
  const previousApprovedData = parsePreviousApprovedData(raw.previousApprovedData);
  const hasPendingUpdate = Boolean(
    raw.hasPendingUpdate === true ||
      (raw.hasPendingUpdate !== false && rawHasNonNullPending && pendingUpdate)
  );

  return {
    id: `fs-maker-${id}`,
    submissionId:
      typeof raw.submissionId === 'string' && raw.submissionId.trim()
        ? raw.submissionId.trim().toUpperCase()
        : undefined,
    businessName,
    arabicName:
      typeof raw.arabicName === 'string' && raw.arabicName.trim()
        ? raw.arabicName.trim()
        : undefined,
    businessNameEn:
      typeof raw.businessNameEn === 'string' && raw.businessNameEn.trim()
        ? raw.businessNameEn.trim()
        : undefined,
    familyOwner:
      typeof raw.familyOwner === 'string'
        ? raw.familyOwner.trim()
        : '',
    familyOwnerAr:
      typeof raw.familyOwnerAr === 'string' && raw.familyOwnerAr.trim()
        ? raw.familyOwnerAr.trim()
        : undefined,
    familyOwnerEn:
      typeof raw.familyOwnerEn === 'string' && raw.familyOwnerEn.trim()
        ? raw.familyOwnerEn.trim()
        : undefined,
    town: typeof raw.town === 'string' && raw.town.trim() ? raw.town.trim() : 'Al Dhafra',
    category,
    offerings:
      typeof raw.offerings === 'string' && raw.offerings.trim()
        ? raw.offerings.trim()
        : businessName,
    offeringsAr:
      typeof raw.offeringsAr === 'string' && raw.offeringsAr.trim()
        ? raw.offeringsAr.trim()
        : undefined,
    offeringsEn:
      typeof raw.offeringsEn === 'string' && raw.offeringsEn.trim()
        ? raw.offeringsEn.trim()
        : undefined,
    products,
    photos,
    contact,
    ...(contactChannels ? { contactChannels } : {}),
    verificationStatus,
    verified,
    hasPendingUpdate,
    pendingUpdate,
    ...(previousApprovedData ? { previousApprovedData } : {}),
    declineNote:
      typeof raw.declineNote === 'string' && raw.declineNote.trim()
        ? raw.declineNote.trim()
        : undefined,
    moderatedAt:
      typeof raw.moderatedAtIso === 'string' && raw.moderatedAtIso.trim()
        ? raw.moderatedAtIso.trim()
        : undefined,
    updatedAt: resolveOptionalIsoTimestamp(raw.updatedAt, raw.updatedAtIso),
    createdAt: resolveIsoTimestamp(raw.createdAt, raw.createdAtIso),
  };
}

export function subscribeToAllMakersForModerator(
  onUpdate: (makers: FamilyBusiness[]) => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(collection(db, MAKERS_COLLECTION), limit(200));
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .map((d) => parseAnyMakerDocForModerator(d.id, d.data() as Record<string, unknown>))
            .filter((item): item is FamilyBusiness => item !== null)
            .sort(
              (a, b) =>
                (new Date(b.createdAt).getTime() || 0) -
                (new Date(a.createdAt).getTime() || 0)
            );
          onUpdate(parsed);
        },
        (err) => {
          console.warn('Firestore moderator makers listener paused; preserving current list:', err);
        }
      );
    } catch (err) {
      console.warn('Unable to subscribe to moderator makers:', err);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export async function setMakerVerificationStatusInFirestore(
  makerIdOrDocId: string,
  nextStatus: BusinessVerificationStatus,
  options?: { declineNote?: string; submissionId?: string }
): Promise<boolean> {
  const cleanDocId = makerIdOrDocId.replace(/^fs-maker-/, '').trim();
  const cleanSubId =
    typeof options?.submissionId === 'string'
      ? options.submissionId.trim().toUpperCase()
      : '';
  if (!cleanDocId && !cleanSubId) return false;
  try {
    const db = await getFirestoreClient();
    if (!db) return false;
    await ensureDashboardDocSeeded(db);

    let makerRef = cleanDocId ? doc(db, MAKERS_COLLECTION, cleanDocId) : null;
    if ((!makerRef || !(await getDoc(makerRef)).exists()) && cleanSubId) {
      const matched = await findMakerSnapshotBySubmissionId(db, cleanSubId);
      if (matched) {
        makerRef = matched.ref;
      }
    }
    if (!makerRef) return false;

    const metricsRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);

    // Pre-read metrics to determine if ramsa_verified_makers counter needs baseline initialization
    let fallbackVerifiedCount = 0;
    try {
      const metricsSnapPre = await getDoc(metricsRef);
      const hasNumericCounter =
        metricsSnapPre.exists() &&
        typeof metricsSnapPre.data()?.ramsa_verified_makers === 'number' &&
        Number.isFinite(metricsSnapPre.data()?.ramsa_verified_makers);
      if (!hasNumericCounter) {
        const allMakersSnap = await getDocs(query(collection(db, MAKERS_COLLECTION), limit(200)));
        fallbackVerifiedCount = allMakersSnap.docs
          .map((d) => parseVerifiedMakerDoc(d.id, d.data() as Record<string, unknown>))
          .filter((item): item is FamilyBusiness => item !== null).length;
      }
    } catch {
      fallbackVerifiedCount = 0;
    }

    const nowIso = new Date().toISOString();
    const cleanNote =
      nextStatus === 'verified'
        ? ''
        : typeof options?.declineNote === 'string'
          ? options.declineNote.trim().slice(0, 280)
          : '';

    await runTransaction(db, async (tx) => {
      const prevSnap = await tx.get(makerRef);
      const metricsSnap = await tx.get(metricsRef);

      const prevData = prevSnap.exists()
        ? (prevSnap.data() as Record<string, unknown>)
        : {};
      const wasVerified =
        prevSnap.exists() &&
        prevData.verified !== false &&
        normalizeVerificationStatus(
          prevData.verificationStatus ?? prevData.status,
          prevData.verified,
          'verified'
        ) === 'verified';

      const prevApproved = parsePreviousApprovedData(prevData.previousApprovedData);

      if (nextStatus === 'declined' && prevApproved) {
        const restorePayload: Record<string, unknown> = {
          businessName: prevApproved.businessName,
          arabicName: prevApproved.arabicName || '',
          familyOwner: prevApproved.familyOwner,
          town: prevApproved.town,
          category: prevApproved.category,
          offerings: prevApproved.offerings,
          products: Array.isArray(prevApproved.products) ? prevApproved.products : [],
          contact: prevApproved.contact,
          contactChannels: prevApproved.contactChannels
            ? prevApproved.contactChannels
            : deleteField(),
          language: prevApproved.language || 'en',
          businessNameEn: prevApproved.businessNameEn || deleteField(),
          familyOwnerAr: prevApproved.familyOwnerAr || deleteField(),
          familyOwnerEn: prevApproved.familyOwnerEn || deleteField(),
          offeringsAr: prevApproved.offeringsAr || deleteField(),
          offeringsEn: prevApproved.offeringsEn || deleteField(),
          status: 'approved',
          verificationStatus: 'verified',
          verified: true,
          hasPendingUpdate: false,
          pendingUpdate: deleteField(),
          previousApprovedData: deleteField(),
          declineNote: cleanNote,
          moderatedBy: 'moderator',
          moderatedAtIso: nowIso,
          updatedAt: serverTimestamp(),
        };
        if (Array.isArray(prevApproved.photos)) {
          restorePayload.photos = prevApproved.photos;
        }
        tx.set(makerRef, restorePayload, { merge: true });

        const delta = !wasVerified ? 1 : 0;
        if (delta !== 0) {
          const mData = metricsSnap.exists()
            ? (metricsSnap.data() as Record<string, unknown>)
            : {};
          const currentCounter =
            typeof mData.ramsa_verified_makers === 'number' &&
            Number.isFinite(mData.ramsa_verified_makers)
              ? Math.max(0, Math.floor(mData.ramsa_verified_makers))
              : fallbackVerifiedCount;
          tx.set(
            metricsRef,
            {
              ramsa_verified_makers: Math.max(0, currentCounter + delta),
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }
        return;
      }

      const willBeVerified = nextStatus === 'verified';
      const delta = !wasVerified && willBeVerified ? 1 : wasVerified && !willBeVerified ? -1 : 0;

      tx.set(
        makerRef,
        {
          status: willBeVerified ? 'approved' : nextStatus,
          verificationStatus: nextStatus,
          verified: willBeVerified,
          hasPendingUpdate: false,
          pendingUpdate: deleteField(),
          previousApprovedData: deleteField(),
          declineNote: cleanNote,
          moderatedBy: 'moderator',
          moderatedAtIso: nowIso,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );

      if (delta !== 0) {
        const mData = metricsSnap.exists() ? (metricsSnap.data() as Record<string, unknown>) : {};
        const currentCounter =
          typeof mData.ramsa_verified_makers === 'number' &&
          Number.isFinite(mData.ramsa_verified_makers)
            ? Math.max(0, Math.floor(mData.ramsa_verified_makers))
            : fallbackVerifiedCount;
        tx.set(
          metricsRef,
          {
            ramsa_verified_makers: Math.max(0, currentCounter + delta),
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      }
    });

    return true;
  } catch (err) {
    console.warn('Unable to update maker verification status in Firestore:', err);
    return false;
  }
}

function collectMakerImageUrls(data: Record<string, unknown>): string[] {
  const urls: string[] = [];
  const pushFromArray = (arr: unknown) => {
    if (!Array.isArray(arr)) return;
    for (const item of arr) {
      if (typeof item === 'string' && item.trim()) {
        urls.push(item.trim());
      } else if (item && typeof item === 'object') {
        const img = (item as { image?: unknown }).image;
        if (typeof img === 'string' && img.trim()) {
          urls.push(img.trim());
        }
      }
    }
  };

  pushFromArray(data.photos);
  pushFromArray(data.images);
  pushFromArray(data.products);

  if (data.pendingUpdate && typeof data.pendingUpdate === 'object') {
    const upd = data.pendingUpdate as Record<string, unknown>;
    pushFromArray(upd.photos);
    pushFromArray(upd.images);
    pushFromArray(upd.products);
  }

  return Array.from(new Set(urls));
}

export interface DeleteMakerResult {
  ok: boolean;
  deletedFromFirestore: boolean;
  errorCode?: string;
  errorMessage?: string;
  archived?: boolean;
}

export async function deleteMakerFromFirestore(
  makerIdOrDocId: string
): Promise<DeleteMakerResult> {
  const rawId = makerIdOrDocId.trim();
  const cleanDocId = rawId.replace(/^fs-maker-/, '').trim();
  if (
    !cleanDocId ||
    cleanDocId.startsWith('biz-') ||
    cleanDocId.startsWith('sheet-maker-')
  ) {
    return { ok: true, deletedFromFirestore: false };
  }

  try {
    if (isBrowserOffline()) {
      return { ok: false, deletedFromFirestore: false, errorCode: 'offline' };
    }
    const db = await getFirestoreClient();
    if (!db) {
      return { ok: true, deletedFromFirestore: false };
    }

    const makerRef = doc(db, MAKERS_COLLECTION, cleanDocId);
    const metricsRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);

    let snap: DocumentSnapshot | null = null;
    try {
      snap = await getDocFromServer(makerRef);
    } catch (readErr: unknown) {
      const readCode = (readErr as { code?: string })?.code;
      const readMsg = (readErr as { message?: string })?.message;
      if (readCode === 'permission-denied') {
        console.error('[Firestore Delete] getDoc permission-denied:', {
          code: readCode,
          message: readMsg,
          docId: cleanDocId,
          error: readErr,
        });
        return { ok: false, deletedFromFirestore: false, errorCode: readCode, errorMessage: readMsg };
      }
      try {
        snap = await getDoc(makerRef);
      } catch (cacheErr: unknown) {
        const cacheCode = (cacheErr as { code?: string })?.code;
        const cacheMsg = (cacheErr as { message?: string })?.message;
        console.error('[Firestore Delete] getDoc cache error:', {
          code: cacheCode,
          message: cacheMsg,
          docId: cleanDocId,
          error: cacheErr,
        });
        return {
          ok: false,
          deletedFromFirestore: false,
          errorCode: cacheCode || readCode || 'network-error',
          errorMessage: cacheMsg || readMsg,
        };
      }
    }

    if (!snap || !snap.exists()) {
      return { ok: true, deletedFromFirestore: false };
    }

    const data = snap.data() as Record<string, unknown>;
    const alreadyDeleted =
      data.deleted === true ||
      data.isDeleted === true ||
      data.verificationStatus === 'deleted' ||
      data.status === 'archived' ||
      data.verificationStatus === 'archived' ||
      data.archived === true;
    if (alreadyDeleted) {
      return { ok: true, deletedFromFirestore: false, archived: true };
    }

    const wasVerified =
      data.verified !== false &&
      data.status !== 'archived' &&
      data.verificationStatus !== 'archived' &&
      data.archived !== true &&
      normalizeVerificationStatus(data.verificationStatus ?? data.status, data.verified, 'verified') ===
        'verified';

    const docSubId =
      typeof data.submissionId === 'string' && data.submissionId.trim()
        ? data.submissionId.trim().toUpperCase()
        : undefined;
    const imageUrls = collectMakerImageUrls(data);
    await deleteBusinessStorageImages(docSubId, imageUrls).catch(() => {});

    let deletedDirectly = false;
    let archivedFallback = false;

    try {
      await deleteDoc(makerRef);
      deletedDirectly = true;
    } catch (delErr: unknown) {
      const delCode = (delErr as { code?: string })?.code || '';
      const delMsg = (delErr as { message?: string })?.message || '';

      if (delCode === 'permission-denied' || delCode.toLowerCase().includes('permission')) {
        console.warn(
          `[Firestore Delete Fallback] deleteDoc denied for doc ${cleanDocId} (${delCode}: ${delMsg}). Marking business document as archived:`
        );
        try {
          await updateDoc(makerRef, {
            status: 'archived',
            archivedAt: serverTimestamp(),
            verificationStatus: 'archived',
            archived: true,
            deleted: true,
            isDeleted: true,
            verified: false,
            updatedAt: serverTimestamp(),
          });
          deletedDirectly = false;
          archivedFallback = true;
        } catch (updateErr: unknown) {
          const updateCode = (updateErr as { code?: string })?.code || '';
          const updateMsg = (updateErr as { message?: string })?.message || '';
          console.error('[Firestore Delete Fallback updateDoc error]:', {
            code: updateCode,
            message: updateMsg,
            docId: cleanDocId,
            error: updateErr,
          });
          try {
            await setDoc(
              makerRef,
              {
                status: 'archived',
                archivedAt: serverTimestamp(),
                verificationStatus: 'archived',
                archived: true,
                deleted: true,
                isDeleted: true,
                verified: false,
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
            deletedDirectly = false;
            archivedFallback = true;
          } catch (mergeErr: unknown) {
            const mergeCode = (mergeErr as { code?: string })?.code || '';
            const mergeMsg = (mergeErr as { message?: string })?.message || '';
            console.error('[Firestore Delete Fallback setDoc merge error]:', {
              code: mergeCode,
              message: mergeMsg,
              docId: cleanDocId,
              error: mergeErr,
            });
            return {
              ok: false,
              deletedFromFirestore: false,
              errorCode: mergeCode || updateCode || delCode,
              errorMessage: mergeMsg || updateMsg || delMsg,
            };
          }
        }
      } else {
        console.error('[Firestore Delete] deleteDoc error in deleteMakerFromFirestore:', {
          code: delCode,
          message: delMsg,
          docId: cleanDocId,
          error: delErr,
        });
        return {
          ok: false,
          deletedFromFirestore: false,
          errorCode: delCode || 'delete-failed',
          errorMessage: delMsg,
        };
      }
    }

    if (wasVerified) {
      try {
        await runTransaction(db, async (tx) => {
          const metricsSnap = await tx.get(metricsRef);
          if (!metricsSnap.exists()) return;
          const mData = metricsSnap.data() as Record<string, unknown>;
          if (
            typeof mData.ramsa_verified_makers === 'number' &&
            Number.isFinite(mData.ramsa_verified_makers)
          ) {
            const currentCounter = Math.max(0, Math.floor(mData.ramsa_verified_makers));
            tx.set(
              metricsRef,
              {
                ramsa_verified_makers: Math.max(0, currentCounter - 1),
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          }
        });
      } catch (counterErr) {
        console.warn('Unable to decrement ramsa_verified_makers after deleteDoc/archive:', counterErr);
      }
    }

    return {
      ok: true,
      deletedFromFirestore: deletedDirectly,
      archived: archivedFallback,
    };
  } catch (err: unknown) {
    const errCode = (err as { code?: string })?.code || 'unknown';
    const errMsg = (err as { message?: string })?.message || '';
    console.error('[Firestore Delete] Unable to delete business from Firestore:', {
      code: errCode,
      message: errMsg,
      docId: cleanDocId,
      error: err,
    });
    return { ok: false, deletedFromFirestore: false, errorCode: errCode, errorMessage: errMsg };
  }
}

export interface DeleteMakerBySubmissionIdResult {
  ok: boolean;
  deletedDocsCount: number;
  businessKeys: string[];
  errorCode?: string;
  errorMessage?: string;
  archived?: boolean;
}

export async function deleteMakerBySubmissionIdFromFirestore(
  submissionId: string
): Promise<DeleteMakerBySubmissionIdResult> {
  const cleanSubId = submissionId.trim().toUpperCase();
  if (!cleanSubId) {
    return { ok: false, deletedDocsCount: 0, businessKeys: [], errorCode: 'invalid-id' };
  }

  try {
    if (isBrowserOffline()) {
      return { ok: false, deletedDocsCount: 0, businessKeys: [], errorCode: 'offline' };
    }
    const db = await getFirestoreClient();
    if (!db) {
      return { ok: true, deletedDocsCount: 0, businessKeys: [] };
    }

    let matchingDocs: DocumentSnapshot[] = [];
    try {
      const exactQuery = query(
        collection(db, MAKERS_COLLECTION),
        where('submissionId', '==', cleanSubId),
        limit(10)
      );
      const exactSnap = await getDocsFromServer(exactQuery).catch(() => getDocs(exactQuery));
      matchingDocs = exactSnap.docs;
    } catch {
      matchingDocs = [];
    }

    if (matchingDocs.length === 0) {
      const scanQuery = query(collection(db, MAKERS_COLLECTION), limit(200));
      const scanSnap = await getDocsFromServer(scanQuery).catch(() => getDocs(scanQuery));
      matchingDocs = scanSnap.docs.filter((d) => {
        const data = d.data() as Record<string, unknown>;
        if (
          data.deleted === true ||
          data.isDeleted === true ||
          data.verificationStatus === 'deleted' ||
          data.status === 'archived' ||
          data.verificationStatus === 'archived' ||
          data.archived === true
        ) {
          return false;
        }
        const docSubId =
          typeof data.submissionId === 'string' ? data.submissionId.trim().toUpperCase() : '';
        return docSubId === cleanSubId;
      });
    }

    if (matchingDocs.length === 0) {
      return { ok: true, deletedDocsCount: 0, businessKeys: [] };
    }

    let deletedDocsCount = 0;
    let verifiedDelta = 0;
    let anyArchivedFallback = false;
    const businessKeys: string[] = [];

    for (const d of matchingDocs) {
      const data = (d.data() || {}) as Record<string, unknown>;
      if (
        data.deleted === true ||
        data.isDeleted === true ||
        data.verificationStatus === 'deleted' ||
        data.status === 'archived' ||
        data.verificationStatus === 'archived' ||
        data.archived === true
      ) {
        continue;
      }

      const bName = typeof data.businessName === 'string' ? data.businessName.trim().toLowerCase() : '';
      const bContact = typeof data.contact === 'string' ? data.contact.trim().toLowerCase() : '';
      if (bName && bContact) {
        businessKeys.push(`${bName}|${bContact}`);
      }

      const wasVerified =
        data.verified !== false &&
        data.status !== 'archived' &&
        data.verificationStatus !== 'archived' &&
        data.archived !== true &&
        normalizeVerificationStatus(data.verificationStatus ?? data.status, data.verified, 'verified') ===
          'verified';

      const imageUrls = collectMakerImageUrls(data);
      await deleteBusinessStorageImages(cleanSubId, imageUrls).catch(() => {});

      try {
        await deleteDoc(d.ref);
        deletedDocsCount += 1;
        if (wasVerified) verifiedDelta += 1;
      } catch (delErr: unknown) {
        const delCode = (delErr as { code?: string })?.code || '';
        const delMsg = (delErr as { message?: string })?.message || '';

        if (delCode === 'permission-denied' || delCode.toLowerCase().includes('permission')) {
          console.warn(
            `[Firestore Delete Fallback] deleteDoc denied for doc ${d.id} (${delCode}: ${delMsg}). Marking business document as archived:`
          );
          try {
            await updateDoc(d.ref, {
              status: 'archived',
              archivedAt: serverTimestamp(),
              verificationStatus: 'archived',
              archived: true,
              deleted: true,
              isDeleted: true,
              verified: false,
              updatedAt: serverTimestamp(),
            });
            deletedDocsCount += 1;
            anyArchivedFallback = true;
            if (wasVerified) verifiedDelta += 1;
          } catch (updateErr: unknown) {
            const updateCode = (updateErr as { code?: string })?.code || '';
            const updateMsg = (updateErr as { message?: string })?.message || '';
            console.error('[Firestore Delete Fallback updateDoc error by submissionId]:', {
              code: updateCode,
              message: updateMsg,
              docId: d.id,
              error: updateErr,
            });
            try {
              await setDoc(
                d.ref,
                {
                  status: 'archived',
                  archivedAt: serverTimestamp(),
                  verificationStatus: 'archived',
                  archived: true,
                  deleted: true,
                  isDeleted: true,
                  verified: false,
                  updatedAt: serverTimestamp(),
                },
                { merge: true }
              );
              deletedDocsCount += 1;
              anyArchivedFallback = true;
              if (wasVerified) verifiedDelta += 1;
            } catch (mergeErr: unknown) {
              const mergeCode = (mergeErr as { code?: string })?.code || '';
              const mergeMsg = (mergeErr as { message?: string })?.message || '';
              console.error('[Firestore Delete Fallback setDoc merge error by submissionId]:', {
                code: mergeCode,
                message: mergeMsg,
                docId: d.id,
                error: mergeErr,
              });
              return {
                ok: false,
                deletedDocsCount,
                businessKeys,
                errorCode: mergeCode || updateCode || delCode,
                errorMessage: mergeMsg || updateMsg || delMsg,
              };
            }
          }
        } else {
          console.error('[Firestore Delete] deleteDoc error in deleteMakerBySubmissionIdFromFirestore:', {
            code: delCode,
            message: delMsg,
            docId: d.id,
            submissionId: cleanSubId,
            error: delErr,
          });
          return {
            ok: false,
            deletedDocsCount,
            businessKeys,
            errorCode: delCode || 'delete-failed',
            errorMessage: delMsg,
          };
        }
      }
    }

    if (verifiedDelta > 0) {
      try {
        const metricsRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
        await runTransaction(db, async (tx) => {
          const metricsSnap = await tx.get(metricsRef);
          if (!metricsSnap.exists()) return;
          const mData = metricsSnap.data() as Record<string, unknown>;
          if (
            typeof mData.ramsa_verified_makers === 'number' &&
            Number.isFinite(mData.ramsa_verified_makers)
          ) {
            const currentCounter = Math.max(0, Math.floor(mData.ramsa_verified_makers));
            tx.set(
              metricsRef,
              {
                ramsa_verified_makers: Math.max(0, currentCounter - verifiedDelta),
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          }
        });
      } catch (counterErr) {
        console.warn('Unable to decrement ramsa_verified_makers after owner deletion/archival:', counterErr);
      }
    }

    return {
      ok: true,
      deletedDocsCount,
      businessKeys,
      archived: anyArchivedFallback,
    };
  } catch (err: unknown) {
    const errCode = (err as { code?: string })?.code || 'unknown';
    const errMsg = (err as { message?: string })?.message || '';
    console.error('[Firestore Delete] Unable to delete business by submissionId in Firestore:', {
      code: errCode,
      message: errMsg,
      submissionId: cleanSubId,
      error: err,
    });
    return { ok: false, deletedDocsCount: 0, businessKeys: [], errorCode: errCode, errorMessage: errMsg };
  }
}

function isPlainObjectForFirestore(value: unknown): value is Record<string, unknown> {
  if (value === null || typeof value !== 'object' || Array.isArray(value)) {
    return false;
  }
  const proto = Object.getPrototypeOf(value);
  return proto === Object.prototype || proto === null;
}

function stripUndefinedForFirestore<T>(value: T): T {
  if (Array.isArray(value)) {
    return value
      .filter((item) => item !== undefined)
      .map((item) => stripUndefinedForFirestore(item)) as unknown as T;
  }
  if (isPlainObjectForFirestore(value)) {
    const cleaned: Record<string, unknown> = {};
    for (const [key, val] of Object.entries(value)) {
      if (val !== undefined) {
        cleaned[key] = stripUndefinedForFirestore(val);
      }
    }
    return cleaned as T;
  }
  return value;
}

export async function submitMakerUpdateInFirestore(payload: {
  submissionId: string;
  businessName: string;
  arabicName?: string;
  businessNameEn?: string;
  familyOwner: string;
  familyOwnerAr?: string;
  familyOwnerEn?: string;
  town: string;
  category: BusinessCategory;
  offerings: string;
  offeringsAr?: string;
  offeringsEn?: string;
  products?: BusinessProduct[];
  photos?: string[];
  contact: string;
  contactChannels?: BusinessContactChannels;
  language?: 'en' | 'ar';
}): Promise<{
  ok: boolean;
  mode: 'pending_update' | 'direct_pending' | 'not_found';
  movedFromApproved?: boolean;
  docId?: string;
  updatedAt?: string;
}> {
  const cleanSubId = payload.submissionId.trim().toUpperCase();
  if (!cleanSubId) return { ok: false, mode: 'not_found' };

  const cleanProducts = parseFirestoreProducts(payload.products) || [];
  const cleanPhotos = parseFirestorePhotos(payload.photos);
  const cleanChannels = sanitizeContactChannels(payload.contactChannels);
  const nowIso = new Date().toISOString();

  let firestoreWriteSucceeded = false;
  let primaryDocId: string | undefined;
  let movedFromApproved = false;

  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, mode: 'not_found' };

    const matchingDocs = await findAllMakerSnapshotsBySubmissionId(db, cleanSubId);
    if (matchingDocs.length === 0) {
      const createPayload = stripUndefinedForFirestore({
        submissionId: cleanSubId,
        businessName: payload.businessName.trim(),
        arabicName: payload.arabicName?.trim() || '',
        ...(payload.businessNameEn?.trim() ? { businessNameEn: payload.businessNameEn.trim() } : {}),
        familyOwner: payload.familyOwner.trim(),
        ...(payload.familyOwnerAr?.trim() ? { familyOwnerAr: payload.familyOwnerAr.trim() } : {}),
        ...(payload.familyOwnerEn?.trim() ? { familyOwnerEn: payload.familyOwnerEn.trim() } : {}),
        town: payload.town.trim() || 'Al Dhafra',
        category: payload.category,
        offerings: payload.offerings.trim(),
        ...(payload.offeringsAr?.trim() ? { offeringsAr: payload.offeringsAr.trim() } : {}),
        ...(payload.offeringsEn?.trim() ? { offeringsEn: payload.offeringsEn.trim() } : {}),
        products: cleanProducts,
        photos: cleanPhotos || [],
        contact: payload.contact.trim(),
        ...(cleanChannels ? { contactChannels: cleanChannels } : {}),
        status: 'pending',
        verificationStatus: 'pending',
        verified: false,
        hasPendingUpdate: false,
        declineNote: '',
        language: payload.language === 'ar' ? 'ar' : 'en',
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      const createdRef = await addDoc(collection(db, MAKERS_COLLECTION), createPayload);
      firestoreWriteSucceeded = true;
      primaryDocId = createdRef.id;
      return {
        ok: true,
        mode: 'direct_pending',
        movedFromApproved: false,
        docId: createdRef.id,
        updatedAt: nowIso,
      };
    }

    const primaryDoc = matchingDocs[0];
    primaryDocId = primaryDoc.id;
    const makerRef = doc(db, MAKERS_COLLECTION, primaryDoc.id);
    let verifiedDelta = 0;

    await runTransaction(db, async (tx) => {
      let txVerifiedDelta = 0;
      const snap = await tx.get(makerRef);
      const existingData = (snap.exists() ? snap.data() : primaryDoc.data() || {}) as Record<
        string,
        unknown
      >;

      const existingStatus = normalizeVerificationStatus(
        existingData.verificationStatus ?? existingData.status,
        existingData.verified,
        'pending'
      );
      const wasVerified = existingStatus === 'verified' && existingData.verified !== false;
      if (wasVerified) txVerifiedDelta += 1;

      const existingBackup = parsePreviousApprovedData(existingData.previousApprovedData);
      const rawSnapshotToSave = wasVerified
        ? buildPreviousApprovedSnapshot(existingData)
        : existingStatus === 'pending' && existingBackup
          ? existingBackup
          : undefined;
      const snapshotToSave = rawSnapshotToSave
        ? stripUndefinedForFirestore(rawSnapshotToSave)
        : undefined;

      movedFromApproved = Boolean(snapshotToSave);
      verifiedDelta = txVerifiedDelta;

      const updateFields: Record<string, unknown> = stripUndefinedForFirestore({
        businessName: payload.businessName.trim(),
        arabicName: payload.arabicName?.trim() || '',
        familyOwner: payload.familyOwner.trim(),
        town: payload.town.trim() || 'Al Dhafra',
        category: payload.category,
        offerings: payload.offerings.trim(),
        products: cleanProducts,
        ...(cleanPhotos ? { photos: cleanPhotos } : {}),
        contact: payload.contact.trim(),
        contactChannels: cleanChannels ? cleanChannels : deleteField(),
        language: payload.language === 'ar' ? 'ar' : 'en',
        businessNameEn: payload.businessNameEn?.trim() || deleteField(),
        familyOwnerAr: payload.familyOwnerAr?.trim() || deleteField(),
        familyOwnerEn: payload.familyOwnerEn?.trim() || deleteField(),
        offeringsAr: payload.offeringsAr?.trim() || deleteField(),
        offeringsEn: payload.offeringsEn?.trim() || deleteField(),
        status: 'pending',
        verificationStatus: 'pending',
        verified: false,
        hasPendingUpdate: false,
        pendingUpdate: deleteField(),
        previousApprovedData: snapshotToSave ? snapshotToSave : deleteField(),
        moderatedAtIso: deleteField(),
        declineNote: '',
        updatedAtIso: nowIso,
        updatedAt: serverTimestamp(),
      });

      tx.set(makerRef, updateFields, { merge: true });
    });

    firestoreWriteSucceeded = true;

    // If duplicate docs somehow share this submissionId, prevent stale Verified duplicates from snapping back
    for (const extraDoc of matchingDocs.slice(1)) {
      try {
        const extraData = (extraDoc.data() || {}) as Record<string, unknown>;
        const extraVerified =
          normalizeVerificationStatus(
            extraData.verificationStatus ?? extraData.status,
            extraData.verified,
            'pending'
          ) === 'verified' && extraData.verified !== false;
        if (extraVerified) verifiedDelta += 1;
        await setDoc(
          extraDoc.ref,
          {
            deleted: true,
            isDeleted: true,
            verificationStatus: 'deleted',
            verified: false,
            submissionId: '',
            hasPendingUpdate: false,
            pendingUpdate: deleteField(),
            updatedAtIso: nowIso,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
      } catch {
        // Non-blocking cleanup for secondary duplicates
      }
    }

    if (verifiedDelta > 0) {
      try {
        await ensureDashboardDocSeeded(db);
        const metricsRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
        await runTransaction(db, async (tx) => {
          const metricsSnap = await tx.get(metricsRef);
          if (!metricsSnap.exists()) return;
          const mData = metricsSnap.data() as Record<string, unknown>;
          if (
            typeof mData.ramsa_verified_makers === 'number' &&
            Number.isFinite(mData.ramsa_verified_makers)
          ) {
            const currentCounter = Math.max(0, Math.floor(mData.ramsa_verified_makers));
            tx.set(
              metricsRef,
              {
                ramsa_verified_makers: Math.max(0, currentCounter - verifiedDelta),
                updatedAt: serverTimestamp(),
              },
              { merge: true }
            );
          }
        });
      } catch (counterErr) {
        console.warn('Unable to decrement ramsa_verified_makers on maker edit:', counterErr);
      }
    }

    return {
      ok: true,
      mode: 'direct_pending',
      movedFromApproved,
      docId: primaryDoc.id,
      updatedAt: nowIso,
    };
  } catch (err) {
    if (firestoreWriteSucceeded) {
      console.warn('Non-fatal post-write error after maker update in Firestore:', err);
      return {
        ok: true,
        mode: 'direct_pending',
        movedFromApproved,
        docId: primaryDocId,
        updatedAt: nowIso,
      };
    }
    console.warn('Unable to submit maker update in Firestore:', err);
    return { ok: false, mode: 'not_found' };
  }
}

export async function updateMakerDirectlyByModeratorInFirestore(payload: {
  docId?: string;
  submissionId?: string;
  oldBusinessName?: string;
  oldContact?: string;
  businessName: string;
  arabicName?: string;
  businessNameEn?: string;
  familyOwner: string;
  familyOwnerAr?: string;
  familyOwnerEn?: string;
  town: string;
  category: BusinessCategory;
  offerings: string;
  offeringsAr?: string;
  offeringsEn?: string;
  products?: BusinessProduct[];
  photos?: string[];
  contact: string;
  contactChannels?: BusinessContactChannels;
  language?: 'en' | 'ar';
  fallbackVerificationStatus?: 'verified' | 'pending' | 'declined';
}): Promise<{ ok: boolean; docId?: string; business?: FamilyBusiness }> {
  const cleanDocId = (payload.docId || '').replace(/^fs-maker-/, '').trim();
  const cleanSubId = normalizeSellerSubmissionId(payload.submissionId);
  const cleanProducts = parseFirestoreProducts(payload.products) || [];
  const hasExplicitPhotos = Array.isArray(payload.photos);
  const cleanPhotos = hasExplicitPhotos ? parseFirestorePhotos(payload.photos) || [] : undefined;
  const cleanChannels = sanitizeContactChannels(payload.contactChannels);
  const nowIso = new Date().toISOString();

  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false };

    let targetSnap: DocumentSnapshot | null = null;
    if (cleanDocId && !cleanDocId.startsWith('biz-') && !cleanDocId.startsWith('sheet-maker-')) {
      const ref = doc(db, MAKERS_COLLECTION, cleanDocId);
      const snap = await getDocFromServer(ref).catch(() => getDoc(ref));
      if (snap.exists()) {
        const d = snap.data() as Record<string, unknown>;
        if (d.deleted !== true && d.isDeleted !== true && d.verificationStatus !== 'deleted') {
          targetSnap = snap;
        }
      }
    }

    if (!targetSnap && cleanSubId) {
      const matches = await findAllMakerSnapshotsBySubmissionId(db, cleanSubId);
      if (matches.length > 0) {
        targetSnap = matches[0];
      }
    }

    if (!targetSnap && payload.oldBusinessName && payload.oldContact) {
      const oldNameLower = payload.oldBusinessName.trim().toLowerCase();
      const oldContactLower = payload.oldContact.trim().toLowerCase();
      try {
        const scanSnap = await getDocsFromServer(
          query(collection(db, MAKERS_COLLECTION), limit(200))
        ).catch(() => getDocs(query(collection(db, MAKERS_COLLECTION), limit(200))));
        const keyMatch = scanSnap.docs.find((d) => {
          const raw = d.data() as Record<string, unknown>;
          if (raw.deleted === true || raw.isDeleted === true || raw.verificationStatus === 'deleted') {
            return false;
          }
          const bn = typeof raw.businessName === 'string' ? raw.businessName.trim().toLowerCase() : '';
          const ct = typeof raw.contact === 'string' ? raw.contact.trim().toLowerCase() : '';
          return bn === oldNameLower && ct === oldContactLower;
        });
        if (keyMatch) {
          targetSnap = keyMatch;
        }
      } catch {
        // Ignore scan error
      }
    }

    const existingData = (targetSnap?.data() || {}) as Record<string, unknown>;
    const existingStatus = targetSnap
      ? normalizeCheckStatusBucket(existingData.verificationStatus ?? existingData.status, existingData.verified)
      : payload.fallbackVerificationStatus || 'verified';
    const nextStatus: 'verified' | 'pending' | 'declined' = existingStatus;
    const willBeVerified = nextStatus === 'verified';
    const resolvedSubmissionId =
      (typeof existingData.submissionId === 'string' && existingData.submissionId.trim()
        ? existingData.submissionId.trim().toUpperCase()
        : cleanSubId) || generateBusinessSubmissionId();

    const writePayload: Record<string, unknown> = {
      submissionId: resolvedSubmissionId,
      businessName: payload.businessName.trim(),
      arabicName: payload.arabicName?.trim() || '',
      businessNameEn: payload.businessNameEn?.trim() || deleteField(),
      familyOwner: payload.familyOwner.trim(),
      familyOwnerAr: payload.familyOwnerAr?.trim() || deleteField(),
      familyOwnerEn: payload.familyOwnerEn?.trim() || deleteField(),
      town: payload.town.trim() || 'Al Dhafra',
      category: payload.category,
      offerings: payload.offerings.trim(),
      offeringsAr: payload.offeringsAr?.trim() || deleteField(),
      offeringsEn: payload.offeringsEn?.trim() || deleteField(),
      products: cleanProducts,
      ...(cleanPhotos !== undefined ? { photos: cleanPhotos, images: deleteField() } : {}),
      contact: payload.contact.trim(),
      contactChannels: cleanChannels ? cleanChannels : deleteField(),
      language: payload.language === 'ar' ? 'ar' : 'en',
      status: willBeVerified ? 'approved' : nextStatus,
      verificationStatus: nextStatus,
      verified: willBeVerified,
      hasPendingUpdate: false,
      pendingUpdate: deleteField(),
      previousApprovedData: deleteField(),
      ...(willBeVerified ? { declineNote: '' } : {}),
      moderatedBy: 'moderator',
      moderatedAtIso: nowIso,
      updatedAtIso: nowIso,
      updatedAt: serverTimestamp(),
    };

    let finalDocId = '';
    if (targetSnap) {
      await setDoc(targetSnap.ref, writePayload, { merge: true });
      finalDocId = targetSnap.id;
    } else {
      const createPayload: Record<string, unknown> = {
        submissionId: resolvedSubmissionId,
        businessName: payload.businessName.trim(),
        arabicName: payload.arabicName?.trim() || '',
        ...(payload.businessNameEn?.trim() ? { businessNameEn: payload.businessNameEn.trim() } : {}),
        familyOwner: payload.familyOwner.trim(),
        ...(payload.familyOwnerAr?.trim() ? { familyOwnerAr: payload.familyOwnerAr.trim() } : {}),
        ...(payload.familyOwnerEn?.trim() ? { familyOwnerEn: payload.familyOwnerEn.trim() } : {}),
        town: payload.town.trim() || 'Al Dhafra',
        category: payload.category,
        offerings: payload.offerings.trim(),
        ...(payload.offeringsAr?.trim() ? { offeringsAr: payload.offeringsAr.trim() } : {}),
        ...(payload.offeringsEn?.trim() ? { offeringsEn: payload.offeringsEn.trim() } : {}),
        products: cleanProducts,
        photos: cleanPhotos || [],
        contact: payload.contact.trim(),
        ...(cleanChannels ? { contactChannels: cleanChannels } : {}),
        language: payload.language === 'ar' ? 'ar' : 'en',
        status: willBeVerified ? 'approved' : nextStatus,
        verificationStatus: nextStatus,
        verified: willBeVerified,
        hasPendingUpdate: false,
        declineNote: '',
        moderatedBy: 'moderator',
        moderatedAtIso: nowIso,
        createdAtIso: nowIso,
        updatedAtIso: nowIso,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      const createdRef = await addDoc(collection(db, MAKERS_COLLECTION), createPayload);
      finalDocId = createdRef.id;
    }

    const updatedRef = doc(db, MAKERS_COLLECTION, finalDocId);
    const freshSnap = await getDocFromServer(updatedRef).catch(() => getDoc(updatedRef));
    const parsedFresh = freshSnap.exists()
      ? parseAnyMakerDocForModerator(freshSnap.id, freshSnap.data() as Record<string, unknown>)
      : null;

    const fallbackBusiness: FamilyBusiness = {
      id: `fs-maker-${finalDocId}`,
      submissionId: resolvedSubmissionId,
      businessName: payload.businessName.trim(),
      arabicName: payload.arabicName?.trim() || undefined,
      businessNameEn: payload.businessNameEn?.trim() || undefined,
      familyOwner: payload.familyOwner.trim(),
      familyOwnerAr: payload.familyOwnerAr?.trim() || undefined,
      familyOwnerEn: payload.familyOwnerEn?.trim() || undefined,
      town: payload.town.trim() || 'Al Dhafra',
      category: payload.category,
      offerings: payload.offerings.trim(),
      offeringsAr: payload.offeringsAr?.trim() || undefined,
      offeringsEn: payload.offeringsEn?.trim() || undefined,
      products: cleanProducts.length > 0 ? cleanProducts : undefined,
      photos:
        cleanPhotos !== undefined
          ? cleanPhotos.length > 0
            ? cleanPhotos
            : undefined
          : parseFirestorePhotos(existingData.photos, existingData.images),
      contact: payload.contact.trim(),
      ...(cleanChannels ? { contactChannels: cleanChannels } : {}),
      verificationStatus: nextStatus,
      verified: willBeVerified,
      hasPendingUpdate: false,
      moderatedAt: nowIso,
      updatedAt: nowIso,
      createdAt: resolveIsoTimestamp(existingData.createdAt, existingData.createdAtIso),
      language: payload.language === 'ar' ? 'ar' : 'en',
    };

    return {
      ok: true,
      docId: finalDocId,
      business: parsedFresh || fallbackBusiness,
    };
  } catch (err) {
    console.warn('Unable to directly update maker listing as moderator in Firestore:', err);
    return { ok: false };
  }
}

export async function resolveMakerPendingUpdateInFirestore(
  makerIdOrDocId: string,
  action: 'approve' | 'decline',
  declineNote?: string,
  fallbackSubmissionId?: string
): Promise<boolean> {
  const cleanDocId = makerIdOrDocId.replace(/^fs-maker-/, '').trim();
  const cleanSubId = typeof fallbackSubmissionId === 'string'
    ? fallbackSubmissionId.trim().toUpperCase()
    : '';
  if (!cleanDocId && !cleanSubId) return false;
  try {
    const db = await getFirestoreClient();
    if (!db) return false;

    let makerRef = cleanDocId ? doc(db, MAKERS_COLLECTION, cleanDocId) : null;
    let snap: DocumentSnapshot | null = makerRef
      ? await getDocFromServer(makerRef).catch(() => getDoc(makerRef!))
      : null;

    if ((!snap || !snap.exists()) && cleanSubId) {
      const matched = await findMakerSnapshotBySubmissionId(db, cleanSubId);
      if (matched) {
        snap = matched;
        makerRef = matched.ref;
      }
    }

    if (!snap || !snap.exists() || !makerRef) return false;

    const data = snap.data() as Record<string, unknown>;
    const rawPending =
      data.pendingUpdate && typeof data.pendingUpdate === 'object'
        ? (data.pendingUpdate as Record<string, unknown>)
        : null;
    const pendingUpdate = parsePendingBusinessUpdate(rawPending, data);
    const nowIso = new Date().toISOString();

    if (action === 'approve') {
      if (pendingUpdate && rawPending) {
        const hasExplicitProducts = Array.isArray(rawPending.products);
        const nextProducts = hasExplicitProducts
          ? parseFirestoreProducts(rawPending.products) || []
          : parseFirestoreProducts(data.products) || [];

        const hasExplicitPhotos =
          Array.isArray(rawPending.photos) || Array.isArray(rawPending.images);
        const nextPhotos = hasExplicitPhotos
          ? parseFirestorePhotos(rawPending.photos, rawPending.images) || []
          : undefined;

        const resolvedChannels =
          rawPending.contactChannels !== undefined
            ? sanitizeContactChannels(rawPending.contactChannels)
            : sanitizeContactChannels(data.contactChannels);

        const updatePayload: Record<string, unknown> = {
          businessName: pendingUpdate.businessName,
          arabicName: pendingUpdate.arabicName || '',
          familyOwner: pendingUpdate.familyOwner,
          town: pendingUpdate.town,
          category: pendingUpdate.category,
          offerings: pendingUpdate.offerings,
          products: nextProducts,
          contact: pendingUpdate.contact,
          contactChannels: resolvedChannels ? resolvedChannels : deleteField(),
          language: pendingUpdate.language || (data.language === 'ar' ? 'ar' : 'en'),
          status: 'approved',
          verificationStatus: 'verified',
          verified: true,
          hasPendingUpdate: false,
          pendingUpdate: deleteField(),
          declineNote: '',
          moderatedBy: 'moderator',
          moderatedAtIso: nowIso,
          updatedAt: serverTimestamp(),
          businessNameEn: deleteField(),
          familyOwnerAr: deleteField(),
          familyOwnerEn: deleteField(),
          offeringsAr: deleteField(),
          offeringsEn: deleteField(),
        };

        if (nextPhotos !== undefined) {
          updatePayload.photos = nextPhotos;
          updatePayload.images = deleteField();
        }

        await setDoc(makerRef, updatePayload, { merge: true });
        return true;
      }

      await setDoc(
        makerRef,
        {
          status: 'approved',
          verificationStatus: 'verified',
          verified: true,
          hasPendingUpdate: false,
          pendingUpdate: deleteField(),
          declineNote: '',
          moderatedBy: 'moderator',
          moderatedAtIso: nowIso,
          updatedAt: serverTimestamp(),
        },
        { merge: true }
      );
      return true;
    }

    const cleanNote =
      typeof declineNote === 'string' ? declineNote.trim().slice(0, 280) : '';
    await setDoc(
      makerRef,
      {
        status: 'approved',
        verificationStatus: 'verified',
        verified: true,
        hasPendingUpdate: false,
        pendingUpdate: deleteField(),
        declineNote: cleanNote,
        moderatedBy: 'moderator',
        moderatedAtIso: nowIso,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Unable to resolve pending business update in Firestore:', err);
    return false;
  }
}

export async function lookupFullMakerRecordInFirestore(
  rawQuery: string
): Promise<FamilyBusiness | null> {
  const cleaned = rawQuery.trim();
  if (!cleaned || cleaned.length < 3) return null;
  try {
    const db = await getFirestoreClient();
    if (!db) return null;
    const q = query(collection(db, MAKERS_COLLECTION), limit(200));
    const snapshot = await getDocsFromServer(q).catch(() => getDocs(q));
    const parsed = snapshot.docs
      .map((d) => parseAnyMakerDocForModerator(d.id, d.data() as Record<string, unknown>))
      .filter((item): item is FamilyBusiness => item !== null)
      .sort(
        (a, b) =>
          (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0)
      );
    return parsed.find((biz) => doesBusinessMatchLookupQuery(biz, cleaned)) || null;
  } catch {
    return null;
  }
}

export async function lookupMakerSubmissionStatusInFirestore(
  rawQuery: string
): Promise<BusinessStatusLookupResult | null> {
  const cleaned = rawQuery.trim();
  if (!cleaned || cleaned.length < 3) return null;

  try {
    const db = await getFirestoreClient();
    if (!db) return null;

    const q = query(collection(db, MAKERS_COLLECTION), limit(200));
    let snapshot;
    try {
      snapshot = await getDocsFromServer(q);
    } catch {
      snapshot = await getDocs(q);
    }

    const parsed = snapshot.docs
      .map((d) => parseAnyMakerDocForModerator(d.id, d.data() as Record<string, unknown>))
      .filter((item): item is FamilyBusiness => item !== null)
      .sort(
        (a, b) =>
          (new Date(b.createdAt).getTime() || 0) - (new Date(a.createdAt).getTime() || 0)
      );

    const match = parsed.find((biz) => doesBusinessMatchLookupQuery(biz, cleaned));
    if (!match) return null;

    const bucket = normalizeCheckStatusBucket(match.verificationStatus, match.verified);
    return {
      businessName: match.businessName,
      arabicName: match.arabicName,
      familyOwner: match.familyOwner,
      town: match.town,
      category: match.category,
      offerings: match.offerings,
      products: match.products,
      contact: match.contact,
      ...(match.contactChannels ? { contactChannels: match.contactChannels } : {}),
      submissionId: match.submissionId,
      verificationStatus: bucket,
      verified: bucket === 'verified',
      hasPendingUpdate: Boolean(match.hasPendingUpdate && match.pendingUpdate),
      pendingUpdate: match.pendingUpdate,
      hasPreviousApprovedData: Boolean(match.previousApprovedData),
      declineNote: match.declineNote,
      createdAt: match.createdAt,
      moderatedAt: match.moderatedAt,
      ...(match.updatedAt ? { updatedAt: match.updatedAt } : {}),
    };
  } catch (err) {
    console.warn('Unable to lookup business submission status in Firestore:', err);
    return null;
  }
}

function toBusinessStatusLookupResult(
  match: FamilyBusiness,
  hasSellerPasscode?: boolean
): BusinessStatusLookupResult {
  const bucket = normalizeCheckStatusBucket(match.verificationStatus, match.verified);
  return {
    businessName: match.businessName,
    arabicName: match.arabicName,
    familyOwner: match.familyOwner,
    town: match.town,
    category: match.category,
    offerings: match.offerings,
    products: match.products,
    contact: match.contact,
    ...(match.contactChannels ? { contactChannels: match.contactChannels } : {}),
    submissionId: match.submissionId,
    verificationStatus: bucket,
    verified: bucket === 'verified',
    hasPendingUpdate: Boolean(match.hasPendingUpdate && match.pendingUpdate),
    pendingUpdate: match.pendingUpdate,
    hasPreviousApprovedData: Boolean(match.previousApprovedData),
    declineNote: match.declineNote,
    createdAt: match.createdAt,
    moderatedAt: match.moderatedAt,
    ...(match.updatedAt ? { updatedAt: match.updatedAt } : {}),
    ...(typeof hasSellerPasscode === 'boolean' ? { hasSellerPasscode } : {}),
  };
}

async function findAllMakerSnapshotsBySubmissionId(
  db: Firestore,
  cleanSubId: string
): Promise<DocumentSnapshot[]> {
  const seenIds = new Set<string>();
  const results: DocumentSnapshot[] = [];

  try {
    const exactQuery = query(
      collection(db, MAKERS_COLLECTION),
      where('submissionId', '==', cleanSubId),
      limit(10)
    );
    const exactSnap = await getDocsFromServer(exactQuery).catch(() => getDocs(exactQuery));
    for (const d of exactSnap.docs) {
      const data = d.data() as Record<string, unknown>;
      if (
        data.deleted !== true &&
        data.isDeleted !== true &&
        data.verificationStatus !== 'deleted' &&
        data.status !== 'archived' &&
        data.verificationStatus !== 'archived' &&
        data.archived !== true &&
        !seenIds.has(d.id)
      ) {
        seenIds.add(d.id);
        results.push(d);
      }
    }
    if (results.length > 0) return results;
  } catch {
    // Fallback to scan
  }

  try {
    const scanQuery = query(collection(db, MAKERS_COLLECTION), limit(200));
    const scanSnap = await getDocsFromServer(scanQuery).catch(() => getDocs(scanQuery));
    for (const d of scanSnap.docs) {
      const data = d.data() as Record<string, unknown>;
      if (
        data.deleted === true ||
        data.isDeleted === true ||
        data.verificationStatus === 'deleted' ||
        data.status === 'archived' ||
        data.verificationStatus === 'archived' ||
        data.archived === true
      ) {
        continue;
      }
      const docSubId =
        typeof data.submissionId === 'string'
          ? normalizeSellerSubmissionId(data.submissionId)
          : '';
      if (docSubId === cleanSubId && !seenIds.has(d.id)) {
        seenIds.add(d.id);
        results.push(d);
      }
    }
  } catch {
    // Ignore scan failure
  }
  return results;
}

async function findMakerSnapshotBySubmissionId(
  db: Firestore,
  cleanSubId: string
): Promise<DocumentSnapshot | null> {
  const all = await findAllMakerSnapshotsBySubmissionId(db, cleanSubId);
  return all[0] || null;
}

export type SellerLoginResult =
  | {
      ok: true;
      business: FamilyBusiness;
      statusResult: BusinessStatusLookupResult;
    }
  | {
      ok: false;
      reason: 'legacy-no-passcode';
      business: FamilyBusiness;
      statusResult: BusinessStatusLookupResult;
    }
  | {
      ok: false;
      reason: 'not-found' | 'passcode-required' | 'invalid-passcode' | 'unavailable';
    };

export async function loginSellerInFirestore(
  rawSubmissionId: string,
  rawPasscode?: string
): Promise<SellerLoginResult> {
  const cleanSubId = normalizeSellerSubmissionId(rawSubmissionId);
  if (!cleanSubId || cleanSubId.length < 4) {
    return { ok: false, reason: 'not-found' };
  }

  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, reason: 'unavailable' };

    const matchingDoc = await findMakerSnapshotBySubmissionId(db, cleanSubId);
    if (!matchingDoc) {
      return { ok: false, reason: 'not-found' };
    }

    const raw = (matchingDoc.data() || {}) as Record<string, unknown>;
    const parsed = parseAnyMakerDocForModerator(matchingDoc.id, raw);
    if (!parsed) {
      return { ok: false, reason: 'not-found' };
    }

    const storedPasscode = normalizeSellerPasscode(raw.sellerPasscode);
    if (!storedPasscode) {
      return {
        ok: false,
        reason: 'legacy-no-passcode',
        business: parsed,
        statusResult: toBusinessStatusLookupResult(parsed, false),
      };
    }

    const inputPasscode = normalizeSellerPasscode(rawPasscode);
    if (!inputPasscode) {
      return { ok: false, reason: 'passcode-required' };
    }
    if (storedPasscode !== inputPasscode) {
      return { ok: false, reason: 'invalid-passcode' };
    }

    return {
      ok: true,
      business: parsed,
      statusResult: toBusinessStatusLookupResult(parsed, true),
    };
  } catch (err) {
    console.warn('Unable to authenticate seller in Firestore:', err);
    return { ok: false, reason: 'unavailable' };
  }
}

export type SetLegacySellerPasscodeResult =
  | {
      ok: true;
      business: FamilyBusiness;
      statusResult: BusinessStatusLookupResult;
    }
  | {
      ok: false;
      reason: 'not-found' | 'invalid-passcode' | 'already-has-passcode' | 'unavailable';
    };

export async function setLegacySellerPasscodeInFirestore(
  rawSubmissionId: string,
  rawNewPasscode: string
): Promise<SetLegacySellerPasscodeResult> {
  const cleanSubId = normalizeSellerSubmissionId(rawSubmissionId);
  const cleanPasscode = normalizeSellerPasscode(rawNewPasscode);

  if (!cleanSubId || cleanSubId.length < 4) {
    return { ok: false, reason: 'not-found' };
  }
  if (!isValidSellerPasscode(cleanPasscode)) {
    return { ok: false, reason: 'invalid-passcode' };
  }

  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, reason: 'unavailable' };

    const matchingDoc = await findMakerSnapshotBySubmissionId(db, cleanSubId);
    if (!matchingDoc) {
      return { ok: false, reason: 'not-found' };
    }

    const raw = (matchingDoc.data() || {}) as Record<string, unknown>;
    const existingPasscode = normalizeSellerPasscode(raw.sellerPasscode);
    if (existingPasscode) {
      return { ok: false, reason: 'already-has-passcode' };
    }

    await setDoc(
      matchingDoc.ref,
      {
        sellerPasscode: cleanPasscode,
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );

    const parsed = parseAnyMakerDocForModerator(matchingDoc.id, raw);
    if (!parsed) {
      return { ok: false, reason: 'not-found' };
    }

    return {
      ok: true,
      business: parsed,
      statusResult: toBusinessStatusLookupResult(parsed, true),
    };
  } catch (err) {
    console.warn('Unable to set legacy seller passcode in Firestore:', err);
    return { ok: false, reason: 'unavailable' };
  }
}

export function subscribeToAllYouthAmbassadorsForModerator(
  onUpdate: (ambassadors: YouthAmbassador[]) => void,
  onStatusChange?: (snapshotOk: boolean) => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(collection(db, YOUTH_AMBASSADORS_COLLECTION), limit(200));
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .map((d) => parseYouthAmbassadorDoc(d.id, d.data() as Record<string, unknown>, false))
            .filter((item): item is YouthAmbassador => item !== null)
            .sort((a, b) => {
              if (b.coins !== a.coins) return b.coins - a.coins;
              return a.ambassadorId.localeCompare(b.ambassadorId);
            });
          onStatusChange?.(true);
          onUpdate(parsed);
        },
        (err) => {
          console.warn('Firestore moderator Youth ambassadors listener paused:', err);
          if (!cancelled) {
            onStatusChange?.(false);
            onUpdate([]);
          }
        }
      );
    } catch (err) {
      console.warn('Unable to subscribe to moderator Youth ambassadors:', err);
      if (!cancelled) {
        onStatusChange?.(false);
        onUpdate([]);
      }
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export async function terminateYouthAmbassadorByModeratorInFirestore(payload: {
  docId?: string;
  ambassadorId: string;
}): Promise<{ ok: boolean; registeredAmbassadors: number | null }> {
  const rawAmbassadorId = payload.ambassadorId.trim();
  const normalizedTargetId = normalizeYouthAmbassadorId(rawAmbassadorId);
  const cleanDocId = typeof payload.docId === 'string' ? payload.docId.trim() : '';

  try {
    const db = await getFirestoreClient();
    if (!db) return { ok: false, registeredAmbassadors: null };

    const candidateDocIds = Array.from(
      new Set(
        [cleanDocId, normalizedTargetId, rawAmbassadorId].filter((val) => val.length > 0)
      )
    );

    let foundSnap: DocumentSnapshot | null = null;
    for (const candidateId of candidateDocIds) {
      const ref = doc(db, YOUTH_AMBASSADORS_COLLECTION, candidateId);
      try {
        const snap = await getDocFromServer(ref);
        if (snap.exists()) {
          foundSnap = snap;
          break;
        }
      } catch {
        try {
          const snap = await getDoc(ref);
          if (snap.exists()) {
            foundSnap = snap;
            break;
          }
        } catch {
          // Continue
        }
      }
    }

    if (!foundSnap && normalizedTargetId) {
      try {
        const qSnap = await getDocs(
          query(
            collection(db, YOUTH_AMBASSADORS_COLLECTION),
            where('ambassadorId', '==', normalizedTargetId),
            limit(5)
          )
        );
        if (!qSnap.empty) {
          foundSnap = qSnap.docs[0];
        }
      } catch {
        // Ignore query error
      }
    }

    if (!foundSnap || !foundSnap.exists()) {
      return { ok: false, registeredAmbassadors: null };
    }

    const foundData = (foundSnap.data() || {}) as Record<string, unknown>;
    if (
      foundData.deleted === true ||
      foundData.isDeleted === true ||
      foundData.status === 'deleted'
    ) {
      return { ok: false, registeredAmbassadors: null };
    }

    try {
      await deleteDoc(foundSnap.ref);
    } catch {
      const tombstonePayload = {
        deleted: true,
        isDeleted: true,
        status: 'deleted',
        displayName: '',
        ambassadorId: '',
        email: '',
        pin: '',
        schoolLevel: '',
        heritageIcon: '',
        coins: 0,
        tasksCompleted: 0,
        volunteeringHours: 0,
        claimedTaskCycles: {},
        weeklySubmissions: {},
        deletedBy: 'moderator',
        deletedAtIso: new Date().toISOString(),
        deletedAt: serverTimestamp(),
        updatedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      };
      await setDoc(foundSnap.ref, tombstonePayload, { merge: false });
    }

    let nextRegistered: number | null = null;
    const metricsRef = doc(db, DASHBOARD_COLLECTION, DASHBOARD_DOC_ID);
    const metricsPreSnap = await getDoc(metricsRef).catch(() => null);
    const needsFallbackCount =
      !metricsPreSnap ||
      !metricsPreSnap.exists() ||
      typeof metricsPreSnap.data()?.registeredAmbassadors !== 'number' ||
      !Number.isFinite(metricsPreSnap.data()?.registeredAmbassadors);
    const remainingActiveCount = needsFallbackCount
      ? await countActiveYouthAmbassadorsFromServer(db).catch(() => null)
      : null;

    try {
      nextRegistered = await runTransaction(db, async (tx) => {
        const mSnap = await tx.get(metricsRef);
        const mData = mSnap.exists() ? (mSnap.data() as Record<string, unknown>) : {};
        const hasNumericCount =
          mSnap.exists() &&
          typeof mData.registeredAmbassadors === 'number' &&
          Number.isFinite(mData.registeredAmbassadors);

        const decremented = hasNumericCount
          ? Math.max(0, Math.floor(mData.registeredAmbassadors as number) - 1)
          : Math.max(0, remainingActiveCount ?? 0);

        if (!mSnap.exists()) {
          tx.set(metricsRef, {
            totalScans: 0,
            traditionalSouqScans: 0,
            traditionalCraftViews: 0,
            totalBadgesEarned: 0,
            craftScanCounts: ZERO_CRAFT_SCAN_COUNTS,
            routeSaveCounts: ZERO_ROUTE_SAVE_COUNTS,
            makerProfileViews: 0,
            milestone4Unlocks: 0,
            milestone8Unlocks: 0,
            milestone12Unlocks: 0,
            makerStats: {},
            registeredAmbassadors: decremented,
            [CRAFT_STATS_RESET_FLAG]: true,
            craftScanViewsResetAt: serverTimestamp(),
            craftScanViewsResetAtIso: new Date().toISOString(),
            updatedAt: serverTimestamp(),
          });
        } else {
          tx.set(
            metricsRef,
            {
              registeredAmbassadors: decremented,
              updatedAt: serverTimestamp(),
            },
            { merge: true }
          );
        }

        return decremented;
      });
    } catch {
      try {
        const mSnap = await getDoc(metricsRef);
        const mData = mSnap.exists() ? (mSnap.data() as Record<string, unknown>) : {};
        const currentRegistered =
          mSnap.exists() && typeof mData.registeredAmbassadors === 'number'
            ? getSafeCount(mData.registeredAmbassadors, 0)
            : 1;
        const decremented = Math.max(0, currentRegistered - 1);
        await setDoc(
          metricsRef,
          {
            registeredAmbassadors: decremented,
            updatedAt: serverTimestamp(),
          },
          { merge: true }
        );
        nextRegistered = decremented;
      } catch {
        // Non-blocking
      }
    }

    return { ok: true, registeredAmbassadors: nextRegistered };
  } catch (err) {
    console.warn('Unable to terminate Youth Ambassador as moderator:', err);
    return { ok: false, registeredAmbassadors: null };
  }
}

function parseCommunitySignupDoc(
  id: string,
  raw: Record<string, unknown>
): VisitorSignup | null {
  const name = typeof raw.name === 'string' ? raw.name.trim() : '';
  const contact = typeof raw.contact === 'string' ? raw.contact.trim() : '';
  if (!name || !contact) return null;

  const interests = Array.isArray(raw.interests)
    ? raw.interests.filter((item): item is string => typeof item === 'string' && item.trim().length > 0)
    : [];

  const rawModStatus =
    typeof raw.moderationStatus === 'string' ? raw.moderationStatus.trim().toLowerCase() : '';
  const moderationStatus: 'pending' | 'approved' | 'rejected' =
    rawModStatus === 'approved'
      ? 'approved'
      : rawModStatus === 'rejected'
        ? 'rejected'
        : 'pending';

  return {
    id: `fs-signup-${id}`,
    name,
    contact,
    interests,
    createdAt: resolveIsoTimestamp(raw.createdAt, raw.createdAtIso),
    ...(typeof raw.sourceCraft === 'string' && raw.sourceCraft.trim()
      ? { sourceCraft: raw.sourceCraft.trim() }
      : {}),
    moderationStatus,
    language: raw.language === 'ar' ? 'ar' : 'en',
  };
}

export function subscribeToCommunityMessagesForModerator(
  onUpdate: (messages: VisitorSignup[]) => void
): () => void {
  let cancelled = false;
  let unsubscribeSnapshot: (() => void) | null = null;

  const startSubscription = async () => {
    try {
      const db = await getFirestoreClient();
      if (!db || cancelled) return;

      const q = query(
        collection(db, SIGNUPS_COLLECTION),
        orderBy('createdAt', 'desc'),
        limit(80)
      );
      unsubscribeSnapshot = onSnapshot(
        q,
        (snapshot) => {
          if (cancelled) return;
          const parsed = snapshot.docs
            .map((d) => parseCommunitySignupDoc(d.id, d.data() as Record<string, unknown>))
            .filter((item): item is VisitorSignup => item !== null);
          onUpdate(parsed);
        },
        () => {
          if (!cancelled) onUpdate([]);
        }
      );
    } catch {
      if (!cancelled) onUpdate([]);
    }
  };

  void startSubscription();

  return () => {
    cancelled = true;
    if (unsubscribeSnapshot) {
      unsubscribeSnapshot();
      unsubscribeSnapshot = null;
    }
  };
}

export async function moderateCommunitySignupInFirestore(payload: {
  signupId: string;
  action: 'approve' | 'reject';
}): Promise<boolean> {
  const cleanId = payload.signupId.replace(/^fs-signup-/, '').trim();
  if (!cleanId) return false;
  try {
    const db = await getFirestoreClient();
    if (!db) return false;
    await setDoc(
      doc(db, SIGNUPS_COLLECTION, cleanId),
      {
        moderationStatus: payload.action === 'approve' ? 'approved' : 'rejected',
        moderatedBy: 'moderator',
        moderatedAtIso: new Date().toISOString(),
        updatedAt: serverTimestamp(),
      },
      { merge: true }
    );
    return true;
  } catch (err) {
    console.warn('Unable to moderate community message in Firestore:', err);
    return false;
  }
}



