import { CRAFT_LIST, REGIONAL_DESTINATIONS } from '../data/heritageData';
import type { CraftCursorId, CraftId, MilestoneTier } from '../types';

export interface LocalUserProgress {
  earnedBadgeIds: CraftId[];
  savedCraftIds: CraftId[];
  exploredCraftIds?: CraftId[];
  savedRouteIds: string[];
  savedBusinessIds?: string[];
  unlockedMilestones?: MilestoneTier[];
  craftCursor?: CraftCursorId;
  certificateDisplayName?: string;
  certificateClaimedAt?: string;
  certificateNameLocked?: boolean;
  certificateConsentAgreed?: boolean;
  lastSyncedCertificateKey?: string;
}

const STORAGE_KEY = 'ramsa_device_progress_v1';
const CERT_DEVICE_ID_KEY = 'ramsa_cert_device_id_v1';

export const CERTIFICATE_NAME_MAX_LENGTH = 80;

export function normalizeCertificateDisplayName(
  rawName: string | undefined | null,
  fallback: string = 'Al Dhafra Cultural Explorer'
): string {
  const collapsed = typeof rawName === 'string' ? rawName.replace(/\s+/g, ' ').trim() : '';
  const bounded = collapsed.slice(0, CERTIFICATE_NAME_MAX_LENGTH).trim();
  return bounded || fallback;
}

export function buildCertificateSyncKey(recordId: string, displayName: string): string {
  const cleanId = recordId.trim();
  const normalizedName = normalizeCertificateDisplayName(displayName, '').toLowerCase();
  return `${cleanId}|${normalizedName}`;
}

export function resolveLockedCertificateName(params: {
  isLocked: boolean;
  lockedName?: string | null;
  candidateName?: string | null;
  fallback: string;
}): string {
  if (params.isLocked && params.lockedName && params.lockedName.trim()) {
    return normalizeCertificateDisplayName(params.lockedName, params.fallback);
  }
  return normalizeCertificateDisplayName(
    params.candidateName ?? params.lockedName,
    params.fallback
  );
}

const VALID_CRAFT_ID_SET = new Set<string>(CRAFT_LIST.map((c) => c.id));
const VALID_ROUTE_ID_SET = new Set<string>(REGIONAL_DESTINATIONS.map((d) => d.id));
const VALID_MILESTONE_TIERS = new Set<number>([4, 8, 12]);
const VALID_CURSOR_SET = new Set<string>(['default', 'dallah', 'al-sadu', 'khoos', 'mabkhara']);

function sanitizeCraftIds(input: unknown): CraftId[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<CraftId>();
  const result: CraftId[] = [];
  for (const item of input) {
    if (typeof item === 'string' && VALID_CRAFT_ID_SET.has(item)) {
      const id = item as CraftId;
      if (!seen.has(id)) {
        seen.add(id);
        result.push(id);
      }
    }
  }
  return result;
}

function sanitizeRouteIds(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of input) {
    if (typeof item !== 'string') continue;
    const normalized = item === 'liwa-farms' ? 'liwa-date-farms' : item.trim();
    if (!normalized) continue;
    if (VALID_ROUTE_ID_SET.has(normalized) && !seen.has(normalized)) {
      seen.add(normalized);
      result.push(normalized);
    }
  }
  return result;
}

function sanitizeStringIds(input: unknown): string[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<string>();
  const result: string[] = [];
  for (const item of input) {
    if (typeof item !== 'string') continue;
    const clean = item.trim();
    if (clean && !seen.has(clean)) {
      seen.add(clean);
      result.push(clean);
    }
  }
  return result;
}

function sanitizeMilestones(input: unknown): MilestoneTier[] {
  if (!Array.isArray(input)) return [];
  const seen = new Set<MilestoneTier>();
  const result: MilestoneTier[] = [];
  for (const item of input) {
    if (typeof item === 'number' && VALID_MILESTONE_TIERS.has(item)) {
      const tier = item as MilestoneTier;
      if (!seen.has(tier)) {
        seen.add(tier);
        result.push(tier);
      }
    }
  }
  return result.sort((a, b) => a - b);
}

export function getOrCreateCertificateRecordId(): string {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return `cert-${Date.now().toString(36)}`;
    }
    const existing = window.localStorage.getItem(CERT_DEVICE_ID_KEY);
    if (existing && existing.trim().length >= 6) {
      return existing.trim();
    }
    const randomPart =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID().replace(/-/g, '').slice(0, 12)
        : `${Date.now().toString(36)}${Math.random().toString(36).slice(2, 8)}`;
    const nextId = `cert-${randomPart}`;
    window.localStorage.setItem(CERT_DEVICE_ID_KEY, nextId);
    return nextId;
  } catch {
    return `cert-${Date.now().toString(36)}`;
  }
}

export function loadLocalUserProgress(): LocalUserProgress | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return null;
    }
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (raw === null) {
      return null;
    }
    const parsed = JSON.parse(raw) as Partial<LocalUserProgress> | null;
    if (!parsed || typeof parsed !== 'object') {
      return null;
    }
    return {
      earnedBadgeIds: sanitizeCraftIds(parsed.earnedBadgeIds),
      savedCraftIds: sanitizeCraftIds(parsed.savedCraftIds),
      exploredCraftIds: sanitizeCraftIds(parsed.exploredCraftIds),
      savedRouteIds: sanitizeRouteIds(parsed.savedRouteIds),
      savedBusinessIds: sanitizeStringIds(parsed.savedBusinessIds),
      unlockedMilestones: sanitizeMilestones(parsed.unlockedMilestones),
      craftCursor:
        typeof parsed.craftCursor === 'string' && VALID_CURSOR_SET.has(parsed.craftCursor)
          ? (parsed.craftCursor as CraftCursorId)
          : 'default',
      certificateDisplayName:
        typeof parsed.certificateDisplayName === 'string' &&
        normalizeCertificateDisplayName(parsed.certificateDisplayName, '')
          ? normalizeCertificateDisplayName(parsed.certificateDisplayName, '')
          : undefined,
      certificateClaimedAt:
        typeof parsed.certificateClaimedAt === 'string' && parsed.certificateClaimedAt.trim()
          ? parsed.certificateClaimedAt.trim()
          : undefined,
      certificateNameLocked: Boolean(
        parsed.certificateNameLocked || parsed.lastSyncedCertificateKey
      ),
      certificateConsentAgreed: Boolean(
        parsed.certificateConsentAgreed ||
          parsed.certificateNameLocked ||
          parsed.lastSyncedCertificateKey
      ),
      lastSyncedCertificateKey:
        typeof parsed.lastSyncedCertificateKey === 'string' && parsed.lastSyncedCertificateKey.trim()
          ? parsed.lastSyncedCertificateKey.trim()
          : undefined,
    };
  } catch {
    // Gracefully handle blocked storage, privacy mode, or malformed JSON
    return null;
  }
}

export function saveLocalUserProgress(progress: LocalUserProgress): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) {
      return;
    }
    const cleanBusinessIds = sanitizeStringIds(progress.savedBusinessIds);
    const cleanExploredCraftIds = sanitizeCraftIds(progress.exploredCraftIds);
    const cleanPayload: LocalUserProgress = {
      earnedBadgeIds: sanitizeCraftIds(progress.earnedBadgeIds),
      savedCraftIds: sanitizeCraftIds(progress.savedCraftIds),
      ...(cleanExploredCraftIds.length > 0 ? { exploredCraftIds: cleanExploredCraftIds } : {}),
      savedRouteIds: sanitizeRouteIds(progress.savedRouteIds),
      ...(cleanBusinessIds.length > 0 ? { savedBusinessIds: cleanBusinessIds } : {}),
      ...(progress.unlockedMilestones && progress.unlockedMilestones.length > 0
        ? { unlockedMilestones: sanitizeMilestones(progress.unlockedMilestones) }
        : {}),
      ...(progress.craftCursor && VALID_CURSOR_SET.has(progress.craftCursor)
        ? { craftCursor: progress.craftCursor }
        : {}),
      ...(normalizeCertificateDisplayName(progress.certificateDisplayName, '')
        ? {
            certificateDisplayName: normalizeCertificateDisplayName(
              progress.certificateDisplayName,
              ''
            ),
          }
        : {}),
      ...(progress.certificateClaimedAt?.trim()
        ? { certificateClaimedAt: progress.certificateClaimedAt.trim() }
        : {}),
      ...(progress.certificateNameLocked || progress.lastSyncedCertificateKey
        ? { certificateNameLocked: true }
        : {}),
      ...(progress.certificateConsentAgreed ? { certificateConsentAgreed: true } : {}),
      ...(progress.lastSyncedCertificateKey?.trim()
        ? { lastSyncedCertificateKey: progress.lastSyncedCertificateKey.trim() }
        : {}),
    };
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(cleanPayload));
  } catch {
    // Gracefully ignore storage quota exceeded or blocked storage errors
  }
}

export const LOCAL_PROGRESS_STORAGE_KEY = STORAGE_KEY;
export const MY_BUSINESS_SUBMISSIONS_KEY = 'ramsa_my_business_submissions';

export interface CachedBusinessSubmission {
  submissionId: string;
  businessName: string;
  arabicName?: string;
  submittedAt: string;
}

export function loadCachedBusinessSubmissions(): CachedBusinessSubmission[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(MY_BUSINESS_SUBMISSIONS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    const byId = new Map<string, CachedBusinessSubmission>();
    for (const item of parsed) {
      if (!item || typeof item !== 'object') continue;
      const record = item as Partial<CachedBusinessSubmission>;
      const submissionId =
        typeof record.submissionId === 'string'
          ? record.submissionId.trim().toUpperCase()
          : '';
      const businessName =
        typeof record.businessName === 'string' ? record.businessName.trim() : '';
      if (!submissionId || !businessName) continue;
      const arabicName =
        typeof record.arabicName === 'string' && record.arabicName.trim()
          ? record.arabicName.trim()
          : undefined;
      const submittedAt =
        typeof record.submittedAt === 'string' && record.submittedAt.trim()
          ? record.submittedAt.trim()
          : new Date(0).toISOString();
      const existing = byId.get(submissionId);
      if (
        !existing ||
        new Date(submittedAt).getTime() >= new Date(existing.submittedAt).getTime()
      ) {
        byId.set(submissionId, {
          submissionId,
          businessName,
          ...(arabicName ? { arabicName } : {}),
          submittedAt,
        });
      }
    }
    return Array.from(byId.values()).sort(
      (a, b) =>
        (new Date(b.submittedAt).getTime() || 0) - (new Date(a.submittedAt).getTime() || 0)
    );
  } catch {
    return [];
  }
}

export function saveCachedBusinessSubmission(
  entry: CachedBusinessSubmission
): CachedBusinessSubmission[] {
  const cleanId = entry.submissionId.trim().toUpperCase();
  const cleanName = entry.businessName.trim();
  const cleanArabic = entry.arabicName?.trim() || undefined;
  const submittedAt = entry.submittedAt?.trim() || new Date().toISOString();
  if (!cleanId || !cleanName) return loadCachedBusinessSubmissions();

  const existing = loadCachedBusinessSubmissions().filter(
    (item) => item.submissionId !== cleanId
  );
  const next: CachedBusinessSubmission[] = [
    {
      submissionId: cleanId,
      businessName: cleanName,
      ...(cleanArabic ? { arabicName: cleanArabic } : {}),
      submittedAt,
    },
    ...existing,
  ].slice(0, 20);

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(MY_BUSINESS_SUBMISSIONS_KEY, JSON.stringify(next));
    }
  } catch {
    // Gracefully ignore storage quota or privacy mode errors
  }

  return next;
}

export function removeCachedBusinessSubmission(
  submissionId: string
): CachedBusinessSubmission[] {
  const cleanId = submissionId.trim().toUpperCase();
  const existing = loadCachedBusinessSubmissions();
  if (!cleanId) return existing;

  const next = existing.filter((item) => item.submissionId !== cleanId);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(MY_BUSINESS_SUBMISSIONS_KEY, JSON.stringify(next));
    }
  } catch {
    // Gracefully ignore storage quota or privacy mode errors
  }

  return next;
}

export function clearAllCachedBusinessSubmissions(): CachedBusinessSubmission[] {
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.removeItem(MY_BUSINESS_SUBMISSIONS_KEY);
    }
  } catch {
    // Gracefully ignore blocked storage
  }
  return [];
}

export const SELLER_SESSION_KEY = 'ramsa_seller_session_v1';

export interface SellerSession {
  submissionId: string;
  passcode: string;
}

export function loadSellerSession(): SellerSession | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(SELLER_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<SellerSession> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const submissionId =
      typeof parsed.submissionId === 'string'
        ? parsed.submissionId.trim().toUpperCase()
        : '';
    const passcode =
      typeof parsed.passcode === 'string' ? parsed.passcode.trim() : '';
    if (!submissionId || passcode.length < 4 || passcode.length > 6 || /\s/.test(passcode)) {
      return null;
    }
    return { submissionId, passcode };
  } catch {
    return null;
  }
}

export function saveSellerSession(session: SellerSession): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const submissionId = session.submissionId.trim().toUpperCase();
    const passcode = session.passcode.trim();
    if (!submissionId || passcode.length < 4 || passcode.length > 6 || /\s/.test(passcode)) {
      return;
    }
    window.localStorage.setItem(
      SELLER_SESSION_KEY,
      JSON.stringify({ submissionId, passcode })
    );
  } catch {
    // Gracefully ignore blocked storage
  }
}

export function clearSellerSession(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(SELLER_SESSION_KEY);
  } catch {
    // Gracefully ignore blocked storage
  }
}

const MEMORY_HEARTS_KEY = 'ramsa_memory_hearts_v1';
const MEMORY_REPORTS_KEY = 'ramsa_memory_reports_v1';

function readIdListFromStorage(storageKey: string): string[] {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return [];
    const raw = window.localStorage.getItem(storageKey);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return Array.from(
      new Set(parsed.filter((item): item is string => typeof item === 'string' && item.trim().length > 0))
    );
  } catch {
    return [];
  }
}

function appendIdToStorage(storageKey: string, id: string): string[] {
  const cleanId = id.trim();
  if (!cleanId) return readIdListFromStorage(storageKey);
  const current = readIdListFromStorage(storageKey);
  if (current.includes(cleanId)) return current;
  const next = [...current, cleanId].slice(-200);
  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      window.localStorage.setItem(storageKey, JSON.stringify(next));
    }
  } catch {
    // Gracefully ignore blocked storage
  }
  return next;
}

export function loadHeartedMemoryIds(): string[] {
  return readIdListFromStorage(MEMORY_HEARTS_KEY);
}

export function markMemoryHearted(memoryId: string): string[] {
  return appendIdToStorage(MEMORY_HEARTS_KEY, memoryId);
}

export function loadReportedMemoryIds(): string[] {
  return readIdListFromStorage(MEMORY_REPORTS_KEY);
}

export function markMemoryReported(memoryId: string): string[] {
  return appendIdToStorage(MEMORY_REPORTS_KEY, memoryId);
}

const YOUTH_SESSION_KEY = 'ramsa_youth_ambassador_session_v1';

export interface YouthAmbassadorSession {
  ambassadorId: string;
  pin: string;
}

export function loadYouthAmbassadorSession(): YouthAmbassadorSession | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(YOUTH_SESSION_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<YouthAmbassadorSession> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const ambassadorId =
      typeof parsed.ambassadorId === 'string' ? parsed.ambassadorId.trim().toUpperCase() : '';
    const pin = typeof parsed.pin === 'string' ? parsed.pin.trim() : '';
    if (!/^RY-\d{4}$/.test(ambassadorId) || !/^\d{4}$/.test(pin)) {
      return null;
    }
    return { ambassadorId, pin };
  } catch {
    return null;
  }
}

export function saveYouthAmbassadorSession(session: YouthAmbassadorSession): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const ambassadorId = session.ambassadorId.trim().toUpperCase();
    const pin = session.pin.trim();
    if (!/^RY-\d{4}$/.test(ambassadorId) || !/^\d{4}$/.test(pin)) return;
    window.localStorage.setItem(YOUTH_SESSION_KEY, JSON.stringify({ ambassadorId, pin }));
  } catch {
    // Gracefully ignore blocked storage
  }
}

export function clearYouthAmbassadorSession(): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.removeItem(YOUTH_SESSION_KEY);
  } catch {
    // Gracefully ignore blocked storage
  }
}

const YOUTH_QUIZ_ATTEMPTS_KEY = 'ramsa_youth_quiz_attempts_v1';

export function loadYouthQuizAttempt(ambassadorId: string | undefined, weekKey: string): string | null {
  if (!ambassadorId || !weekKey) return null;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(YOUTH_QUIZ_ATTEMPTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, string> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const key = `${ambassadorId.trim().toUpperCase()}::${weekKey.trim()}`;
    const value = parsed[key];
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

export function saveYouthQuizAttempt(
  ambassadorId: string | undefined,
  weekKey: string,
  optionId: string
): void {
  if (!ambassadorId || !weekKey || !optionId) return;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const raw = window.localStorage.getItem(YOUTH_QUIZ_ATTEMPTS_KEY);
    const parsed = (raw ? JSON.parse(raw) : {}) as Record<string, string>;
    const safeMap = parsed && typeof parsed === 'object' ? { ...parsed } : {};
    const key = `${ambassadorId.trim().toUpperCase()}::${weekKey.trim()}`;
    if (safeMap[key]) return; // Preserve first weekly attempt lock
    safeMap[key] = optionId.trim();
    window.localStorage.setItem(YOUTH_QUIZ_ATTEMPTS_KEY, JSON.stringify(safeMap));
  } catch {
    // Gracefully ignore blocked storage
  }
}

const YOUTH_FACTCHECK_ATTEMPTS_KEY = 'ramsa_youth_factcheck_attempts_v1';

export function loadYouthFactCheckAttempt(
  ambassadorId: string | undefined,
  dayKey: string
): string | null {
  if (!ambassadorId || !dayKey) return null;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(YOUTH_FACTCHECK_ATTEMPTS_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, string> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const key = `${ambassadorId.trim().toUpperCase()}::${dayKey.trim()}`;
    const value = parsed[key];
    return typeof value === 'string' && value.trim() ? value.trim() : null;
  } catch {
    return null;
  }
}

export function saveYouthFactCheckAttempt(
  ambassadorId: string | undefined,
  dayKey: string,
  optionId: string
): void {
  if (!ambassadorId || !dayKey || !optionId) return;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    const raw = window.localStorage.getItem(YOUTH_FACTCHECK_ATTEMPTS_KEY);
    const parsed = (raw ? JSON.parse(raw) : {}) as Record<string, string>;
    const safeMap = parsed && typeof parsed === 'object' ? { ...parsed } : {};
    const key = `${ambassadorId.trim().toUpperCase()}::${dayKey.trim()}`;
    if (safeMap[key]) return; // Preserve first daily attempt lock
    safeMap[key] = optionId.trim();
    window.localStorage.setItem(YOUTH_FACTCHECK_ATTEMPTS_KEY, JSON.stringify(safeMap));
  } catch {
    // Gracefully ignore blocked storage
  }
}

const YOUTH_PLATFORM_STATS_CACHE_KEY = 'ramsa_youth_platform_stats_v1';

export interface CachedYouthPlatformStats {
  activeCount: number;
  totalTasksCompleted: number;
  totalVolunteeringHours?: number;
}

export function loadCachedYouthStats(): CachedYouthPlatformStats | null {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(YOUTH_PLATFORM_STATS_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Partial<CachedYouthPlatformStats> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const activeCount =
      typeof parsed.activeCount === 'number' && Number.isFinite(parsed.activeCount)
        ? Math.max(0, Math.floor(parsed.activeCount))
        : 0;
    const totalTasksCompleted =
      typeof parsed.totalTasksCompleted === 'number' &&
      Number.isFinite(parsed.totalTasksCompleted)
        ? Math.max(0, Math.floor(parsed.totalTasksCompleted))
        : 0;
    const totalVolunteeringHours =
      typeof parsed.totalVolunteeringHours === 'number' &&
      Number.isFinite(parsed.totalVolunteeringHours)
        ? Math.max(0, Math.floor(parsed.totalVolunteeringHours))
        : 0;
    return { activeCount, totalTasksCompleted, totalVolunteeringHours };
  } catch {
    return null;
  }
}

export function saveCachedYouthStats(stats: CachedYouthPlatformStats): void {
  try {
    if (typeof window === 'undefined' || !window.localStorage) return;
    window.localStorage.setItem(
      YOUTH_PLATFORM_STATS_CACHE_KEY,
      JSON.stringify({
        activeCount: Math.max(0, Math.floor(stats.activeCount)),
        totalTasksCompleted: Math.max(0, Math.floor(stats.totalTasksCompleted)),
        totalVolunteeringHours: Math.max(0, Math.floor(stats.totalVolunteeringHours ?? 0)),
      })
    );
  } catch {
    // Gracefully ignore blocked storage
  }
}

const YOUTH_VOLUNTEERING_CERT_LOCK_KEY = 'ramsa_youth_volunteering_cert_lock_v1';

export interface VolunteeringCertificateNameLock {
  displayName: string;
  lockedAt: string;
  isLocked: boolean;
  syncKey: string;
}

export function loadVolunteeringCertificateNameLock(
  ambassadorId: string | undefined
): VolunteeringCertificateNameLock | null {
  if (!ambassadorId) return null;
  try {
    if (typeof window === 'undefined' || !window.localStorage) return null;
    const raw = window.localStorage.getItem(YOUTH_VOLUNTEERING_CERT_LOCK_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw) as Record<string, Partial<VolunteeringCertificateNameLock>> | null;
    if (!parsed || typeof parsed !== 'object') return null;
    const key = ambassadorId.trim().toUpperCase();
    const entry = parsed[key];
    if (!entry || typeof entry !== 'object') return null;
    const displayName = normalizeCertificateDisplayName(entry.displayName, '');
    if (!displayName) return null;
    const lockedAt =
      typeof entry.lockedAt === 'string' && entry.lockedAt.trim()
        ? entry.lockedAt.trim()
        : new Date(0).toISOString();
    const syncKey =
      typeof entry.syncKey === 'string' && entry.syncKey.trim()
        ? entry.syncKey.trim()
        : buildCertificateSyncKey(key, displayName);
    return {
      displayName,
      lockedAt,
      isLocked: true,
      syncKey,
    };
  } catch {
    return null;
  }
}

export function saveVolunteeringCertificateNameLock(
  ambassadorId: string | undefined,
  displayName: string,
  lockedAt?: string
): VolunteeringCertificateNameLock | null {
  if (!ambassadorId) return null;
  const key = ambassadorId.trim().toUpperCase();
  const cleanName = normalizeCertificateDisplayName(displayName, '');
  if (!key || !cleanName) return null;

  const existing = loadVolunteeringCertificateNameLock(key);
  if (existing?.isLocked && existing.displayName) {
    return existing; // Preserve first locked volunteering certificate name
  }

  const nextEntry: VolunteeringCertificateNameLock = {
    displayName: cleanName,
    lockedAt: lockedAt?.trim() || new Date().toISOString(),
    isLocked: true,
    syncKey: buildCertificateSyncKey(key, cleanName),
  };

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(YOUTH_VOLUNTEERING_CERT_LOCK_KEY);
      const parsed = (raw ? JSON.parse(raw) : {}) as Record<
        string,
        VolunteeringCertificateNameLock
      >;
      const safeMap = parsed && typeof parsed === 'object' ? { ...parsed } : {};
      safeMap[key] = nextEntry;
      window.localStorage.setItem(YOUTH_VOLUNTEERING_CERT_LOCK_KEY, JSON.stringify(safeMap));
    }
  } catch {
    // Gracefully ignore blocked storage
  }

  return nextEntry;
}

const YOUTH_VOLUNTEERING_CERT_ISSUED_KEY = 'ramsa_youth_volunteering_cert_issued_v1';

export type IssuedVolunteeringCertTierMap = Record<string, string>;

export function loadIssuedVolunteeringCertTiers(
  ambassadorId: string | undefined
): IssuedVolunteeringCertTierMap {
  if (!ambassadorId) return {};
  try {
    if (typeof window === 'undefined' || !window.localStorage) return {};
    const raw = window.localStorage.getItem(YOUTH_VOLUNTEERING_CERT_ISSUED_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, Record<string, unknown>> | null;
    if (!parsed || typeof parsed !== 'object') return {};
    const key = ambassadorId.trim().toUpperCase();
    const entry = parsed[key];
    if (!entry || typeof entry !== 'object') return {};
    const clean: IssuedVolunteeringCertTierMap = {};
    for (const [tierKey, value] of Object.entries(entry)) {
      if (tierKey.trim() && typeof value === 'string' && value.trim()) {
        clean[tierKey.trim()] = value.trim();
      }
    }
    return clean;
  } catch {
    return {};
  }
}

export function markVolunteeringCertTierIssued(
  ambassadorId: string | undefined,
  hoursTier: number,
  referenceId?: string
): IssuedVolunteeringCertTierMap {
  if (!ambassadorId) return {};
  const key = ambassadorId.trim().toUpperCase();
  const normalizedHours = Math.floor(hoursTier);
  if (!key || !Number.isFinite(normalizedHours) || normalizedHours <= 0) {
    return loadIssuedVolunteeringCertTiers(ambassadorId);
  }
  const tierKey = String(normalizedHours);
  const current = loadIssuedVolunteeringCertTiers(key);
  if (current[tierKey]) {
    return current; // Preserve original one-time issuance marker
  }
  const nextForAmbassador: IssuedVolunteeringCertTierMap = {
    ...current,
    [tierKey]: referenceId?.trim() || new Date().toISOString(),
  };

  try {
    if (typeof window !== 'undefined' && window.localStorage) {
      const raw = window.localStorage.getItem(YOUTH_VOLUNTEERING_CERT_ISSUED_KEY);
      const parsed = (raw ? JSON.parse(raw) : {}) as Record<
        string,
        IssuedVolunteeringCertTierMap
      >;
      const safeMap = parsed && typeof parsed === 'object' ? { ...parsed } : {};
      safeMap[key] = nextForAmbassador;
      window.localStorage.setItem(
        YOUTH_VOLUNTEERING_CERT_ISSUED_KEY,
        JSON.stringify(safeMap)
      );
    }
  } catch {
    // Gracefully ignore blocked storage
  }

  return nextForAmbassador;
}

