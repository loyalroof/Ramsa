import type { BusinessVerificationStatus, FamilyBusiness } from '../types';

const SUBMISSION_ID_CHARS = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
const ARABIC_INDIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

export function generateBusinessSubmissionId(): string {
  let code = '';
  for (let i = 0; i < 4; i++) {
    const idx = Math.floor(Math.random() * SUBMISSION_ID_CHARS.length);
    code += SUBMISSION_ID_CHARS[idx];
  }
  return `RAMSA-${code}`;
}

export function normalizeVerificationStatus(
  rawStatus: unknown,
  verifiedFlag?: unknown,
  fallbackIfMissing: BusinessVerificationStatus = 'pending'
): BusinessVerificationStatus {
  if (typeof rawStatus === 'string' && rawStatus.trim().length > 0) {
    const cleaned = rawStatus.trim().toLowerCase();
    if (cleaned === 'archived' || cleaned === 'deleted') return 'declined';
  }

  if (verifiedFlag === false) {
    if (typeof rawStatus === 'string' && rawStatus.trim().toLowerCase() === 'pending') {
      return 'pending';
    }
    return 'declined';
  }

  if (typeof rawStatus === 'string' && rawStatus.trim().length > 0) {
    const cleaned = rawStatus.trim().toLowerCase();
    if (cleaned === 'verified' || cleaned === 'approved') return 'verified';
    if (cleaned === 'declined' || cleaned === 'rejected' || cleaned === 'revoked') return 'declined';
    if (cleaned === 'unverified') return 'unverified';
    if (cleaned === 'pending' || cleaned === 'pending_review') return 'pending';
  }

  if (verifiedFlag === true) return 'verified';
  return fallbackIfMissing;
}

export function normalizeCheckStatusBucket(
  rawStatus: unknown,
  verifiedFlag?: unknown
): 'verified' | 'pending' | 'declined' {
  if (typeof rawStatus === 'string') {
    const cleaned = rawStatus.trim().toLowerCase();
    if (cleaned === 'archived' || cleaned === 'deleted') return 'declined';
  }
  const status = normalizeVerificationStatus(rawStatus, verifiedFlag, 'pending');
  if (status === 'verified' && verifiedFlag !== false) return 'verified';
  if (status === 'declined' || status === 'unverified') return 'declined';
  return 'pending';
}

export function isVerifiedFamilyBusiness(
  biz: Pick<FamilyBusiness, 'verificationStatus' | 'verified'> & {
    status?: unknown;
    archived?: unknown;
    isDeleted?: unknown;
    deleted?: unknown;
  }
): boolean {
  if (biz.verified === false) return false;
  const raw = biz as Record<string, unknown>;
  if (
    raw.status === 'archived' ||
    raw.verificationStatus === 'archived' ||
    raw.archived === true ||
    raw.deleted === true ||
    raw.isDeleted === true
  ) {
    return false;
  }
  return biz.verificationStatus === 'verified';
}

export function toWesternDigits(raw: string): string {
  let out = raw;
  for (let i = 0; i < 10; i++) {
    out = out.split(ARABIC_INDIC_DIGITS[i]).join(String(i));
  }
  return out;
}

export function normalizePhoneDigits(raw: string): string {
  const western = toWesternDigits(raw || '');
  const digits = western.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.startsWith('00971')) return digits.slice(2);
  if (digits.startsWith('05') && digits.length === 10) return `971${digits.slice(1)}`;
  if (digits.startsWith('5') && digits.length === 9) return `971${digits}`;
  return digits;
}

export function doesBusinessMatchLookupQuery(
  biz: Pick<FamilyBusiness, 'submissionId' | 'contact' | 'contactChannels' | 'id'>,
  rawQuery: string
): boolean {
  const trimmed = rawQuery.trim();
  if (!trimmed) return false;

  const upperQuery = toWesternDigits(trimmed).toUpperCase().replace(/\s+/g, '');
  const subId = (biz.submissionId || '').trim().toUpperCase();

  if (subId) {
    if (subId === upperQuery) return true;
    const shortCode = subId.replace(/^RAMSA-/, '');
    if (upperQuery.length >= 4 && !upperQuery.includes('-') && shortCode === upperQuery) {
      return true;
    }
  }

  const queryDigits = normalizePhoneDigits(trimmed);
  const candidatePhoneStrings = [
    biz.contact || '',
    biz.contactChannels?.phone || '',
    biz.contactChannels?.whatsapp || '',
  ].filter(Boolean);

  for (const phoneStr of candidatePhoneStrings) {
    const contactDigits = normalizePhoneDigits(phoneStr);
    if (queryDigits.length >= 7 && contactDigits.length >= 7) {
      if (contactDigits === queryDigits) return true;
      if (
        queryDigits.length >= 9 &&
        contactDigits.length >= 9 &&
        contactDigits.slice(-9) === queryDigits.slice(-9)
      ) {
        return true;
      }
      if (contactDigits.includes(queryDigits) || queryDigits.includes(contactDigits)) {
        return true;
      }
    }
  }

  // Fallback exact handle match (e.g. @handle)
  const cleanHandle = trimmed.toLowerCase();
  if (cleanHandle.length >= 4 && cleanHandle.startsWith('@')) {
    return (biz.contact || '').toLowerCase().includes(cleanHandle);
  }

  return false;
}

export function normalizeSellerSubmissionId(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  const cleaned = toWesternDigits(raw).trim().toUpperCase().replace(/\s+/g, '');
  if (!cleaned) return '';
  if (cleaned.startsWith('RAMSA-')) return cleaned;
  if (!cleaned.includes('-') && /^[A-Z0-9]{4,8}$/.test(cleaned)) {
    return `RAMSA-${cleaned}`;
  }
  return cleaned;
}

export function normalizeSellerPasscode(raw: unknown): string {
  if (typeof raw !== 'string') return '';
  return toWesternDigits(raw).trim().replace(/\s+/g, '').slice(0, 6);
}

export function isValidSellerPasscode(raw: unknown): boolean {
  const cleaned = normalizeSellerPasscode(raw);
  return cleaned.length >= 4 && cleaned.length <= 6 && !/\s/.test(cleaned);
}

