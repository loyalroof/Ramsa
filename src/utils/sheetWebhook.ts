import {
  AL_DHAFRA_TOWN_AR,
  BUSINESS_CATEGORIES,
  BUSINESS_CATEGORY_AR,
} from '../data/heritageData';
import type { BusinessCategory, BusinessProduct, FamilyBusiness } from '../types';

export const GOOGLE_SHEET_WEBHOOK_URL =
  'https://script.google.com/macros/s/AKfycbyRN3ccp8u80oub5mmoKWJbEIGoOgECnoldoZCbAAEpvQv27LKSpg9iE6kuhlAq4XH2OA/exec';

export interface VisitorWebhookPayload {
  type: 'visitor';
  name: string;
  contact: string;
  interests: string;
  privacyConsent?: boolean;
  privacyPolicyVersion?: string;
  consentTimestamp?: string;
  language?: 'en' | 'ar';
}

export interface MakerWebhookPayload {
  type: 'maker';
  submissionId?: string;
  isUpdate?: boolean;
  updateStatus?: string;
  businessName: string;
  arabicName: string;
  makerName: string;
  contact: string;
  location: string;
  craft: string;
  offerings: string;
  productsSummary?: string;
  products?: BusinessProduct[];
  photoUrls?: string;
  photoCount?: number;
  privacyConsent?: boolean;
  privacyPolicyVersion?: string;
  consentTimestamp?: string;
  language?: 'en' | 'ar';
}

function resolveBusinessCategory(rawCraft: unknown): BusinessCategory {
  const value = typeof rawCraft === 'string' ? rawCraft.trim() : '';
  const exact = BUSINESS_CATEGORIES.find(
    (cat) => cat.toLowerCase() === value.toLowerCase()
  );
  if (exact) return exact;

  const exactArabicMatch = (Object.entries(BUSINESS_CATEGORY_AR) as Array<[BusinessCategory, string]>).find(
    ([, arLabel]) => arLabel === value
  );
  if (exactArabicMatch) return exactArabicMatch[0];

  const lower = value.toLowerCase();
  if (
    lower.includes('date') ||
    lower.includes('kharas') ||
    lower.includes('dibs') ||
    value.includes('تمور') ||
    value.includes('خرس') ||
    value.includes('دبس')
  ) {
    return 'Dates & Date Pots';
  }
  if (lower.includes('khoos') || lower.includes('palm') || value.includes('خوص')) {
    return 'Khoos Palm Craft';
  }
  if (lower.includes('tallie') || value.includes('تلي')) {
    return 'Tallie Embroidery';
  }
  if (
    lower.includes('dallah') ||
    lower.includes('majlis') ||
    lower.includes('coffee') ||
    value.includes('دلة') ||
    value.includes('مجلس')
  ) {
    return 'Dallah & Majlis';
  }
  if (lower.includes('bukhoor') || lower.includes('oud') || value.includes('بخور') || value.includes('عود')) {
    return 'Bukhoor & Oud';
  }
  if (
    lower.includes('burqa') ||
    lower.includes('qirba') ||
    lower.includes('leather') ||
    value.includes('برقع') ||
    value.includes('جلود')
  ) {
    return 'Burqa & Leathercraft';
  }
  if (lower.includes('falcon') || value.includes('صقر') || value.includes('صقار')) {
    return 'Falconry & Desert Gear';
  }
  if (
    lower.includes('mandoos') ||
    lower.includes('mukhallat') ||
    lower.includes('perfum') ||
    value.includes('مندوس') ||
    value.includes('مخلط')
  ) {
    return 'Mandoos & Perfumery';
  }
  return 'Al-Sadu & Textiles';
}

function resolveAlDhafraTown(rawTown: string): string {
  const cleaned = rawTown.trim();
  if (!cleaned) return 'Al Dhafra';

  const arabicMatch = Object.entries(AL_DHAFRA_TOWN_AR).find(
    ([, arLabel]) => arLabel === cleaned || cleaned.includes(arLabel)
  );
  if (arabicMatch) return arabicMatch[0];
  return cleaned;
}

function readStringField(row: Record<string, unknown>, keys: string[]): string {
  for (const key of keys) {
    const val = row[key];
    if (typeof val === 'string' && val.trim().length > 0) {
      return val.trim();
    }
    if (typeof val === 'number') {
      return String(val);
    }
  }
  return '';
}

export async function fetchVerifiedMakersFromSheet(): Promise<FamilyBusiness[] | null> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return null;
  }
  try {
    const res = await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
      method: 'GET',
      cache: 'no-store',
    });
    if (!res.ok) return null;

    const data = (await res.json().catch(() => null)) as {
      makers?: unknown;
    } | null;

    if (!data || !Array.isArray(data.makers)) {
      return null;
    }

    const parsed: FamilyBusiness[] = [];
    data.makers.forEach((rawItem, idx) => {
      if (!rawItem || typeof rawItem !== 'object') return;
      const row = rawItem as Record<string, unknown>;

      // If a status field is returned, strictly allow only Verified rows
      const rawStatus = readStringField(row, ['status', 'Status', 'verificationStatus']);
      if (rawStatus && rawStatus.toLowerCase() !== 'verified') {
        return;
      }

      const businessName = readStringField(row, [
        'businessName',
        'Business Name',
        'Business / Workshop Name',
        'business_name',
        'name',
      ]);
      if (!businessName) return;

      const arabicName = readStringField(row, [
        'arabicName',
        'Arabic Name',
        'arabic_name',
      ]);
      const businessNameEn = readStringField(row, [
        'businessNameEn',
        'Business Name (EN)',
        'englishName',
        'business_name_en',
      ]);
      const familyOwner =
        readStringField(row, [
          'makerName',
          'familyOwner',
          'Maker Name',
          'Family / Maker Name',
          'owner',
        ]) || 'Al Dhafra Family Producer';
      const familyOwnerAr = readStringField(row, [
        'familyOwnerAr',
        'makerNameAr',
        'Maker Name (AR)',
        'Family / Maker Name (AR)',
        'family_owner_ar',
        'maker_name_ar',
      ]);
      const familyOwnerEn = readStringField(row, [
        'familyOwnerEn',
        'makerNameEn',
        'Maker Name (EN)',
        'Family / Maker Name (EN)',
        'family_owner_en',
        'maker_name_en',
      ]);
      const rawTown =
        readStringField(row, [
          'location',
          'town',
          'Location',
          'Al Dhafra Town / Oasis',
          'Town',
        ]) || 'Al Dhafra';
      const town = resolveAlDhafraTown(rawTown);
      const rawCraft = readStringField(row, [
        'craft',
        'category',
        'Craft',
        'Craft or Harvest Specialty',
      ]);
      const offerings =
        readStringField(row, [
          'offerings',
          'Offerings',
          'What Your Family Offers',
          'description',
        ]) || businessName;
      const offeringsAr = readStringField(row, [
        'offeringsAr',
        'Offerings (AR)',
        'What Your Family Offers (AR)',
        'offerings_ar',
      ]);
      const offeringsEn = readStringField(row, [
        'offeringsEn',
        'Offerings (EN)',
        'What Your Family Offers (EN)',
        'offerings_en',
      ]);
      const contact = readStringField(row, [
        'contact',
        'whatsapp',
        'Contact',
        'WhatsApp',
        'Phone, WhatsApp, or Instagram',
      ]);
      const submissionId = readStringField(row, [
        'submissionId',
        'Submission ID',
        'submission_id',
        'refId',
      ]);
      const createdAt =
        readStringField(row, ['createdAt', 'timestamp', 'Timestamp']) ||
        new Date().toISOString();

      let parsedProducts: BusinessProduct[] | undefined;
      const rawProductsField = row.products ?? row.Products;
      if (Array.isArray(rawProductsField)) {
        const cleaned = rawProductsField
          .filter(
            (item): item is { name?: unknown; price?: unknown; image?: unknown } =>
              Boolean(item && typeof item === 'object')
          )
          .map((item) => {
            const rawImg = typeof item.image === 'string' ? item.image.trim() : '';
            const safeImg =
              rawImg.startsWith('https://') ||
              rawImg.startsWith('http://') ||
              rawImg.startsWith('data:image/')
                ? rawImg
                : undefined;
            return {
              name: typeof item.name === 'string' ? item.name.trim() : '',
              price: typeof item.price === 'string' ? item.price.trim() : '',
              ...(safeImg ? { image: safeImg } : {}),
            };
          })
          .filter((item) => item.name.length > 0);
        if (cleaned.length > 0) parsedProducts = cleaned;
      } else {
        const summaryStr = readStringField(row, ['productsSummary', 'Products Summary', 'products_summary']);
        if (summaryStr) {
          const splitItems = summaryStr
            .split(/\s*\|\s*|\n+/)
            .map((part) => part.trim())
            .filter(Boolean)
            .map((part) => {
              const sepIdx = part.lastIndexOf('—');
              const altIdx = sepIdx >= 0 ? sepIdx : part.lastIndexOf(':');
              if (altIdx > 0) {
                return {
                  name: part.slice(0, altIdx).trim(),
                  price: part.slice(altIdx + 1).trim(),
                };
              }
              return { name: part, price: '' };
            })
            .filter((item) => item.name.length > 0);
          if (splitItems.length > 0) parsedProducts = splitItems;
        }
      }

      let parsedPhotos: string[] | undefined;
      const rawPhotosField = row.photos ?? row.Photos ?? row.images ?? row.Images;
      if (Array.isArray(rawPhotosField)) {
        const cleaned = rawPhotosField
          .filter((u): u is string => typeof u === 'string')
          .map((u) => u.trim())
          .filter((u) => u.startsWith('http') || u.startsWith('data:image/'));
        if (cleaned.length > 0) parsedPhotos = cleaned;
      } else {
        const photoUrlsStr = readStringField(row, ['photoUrls', 'Photo URLs', 'photos', 'Photos']);
        if (photoUrlsStr) {
          const cleaned = photoUrlsStr
            .split(/\s*,\s*|\n+/)
            .map((u) => u.trim())
            .filter((u) => u.startsWith('http'));
          if (cleaned.length > 0) parsedPhotos = cleaned;
        }
      }

      parsed.push({
        id: `sheet-maker-${idx}-${businessName.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`,
        ...(submissionId ? { submissionId: submissionId.toUpperCase() } : {}),
        businessName,
        arabicName: arabicName || undefined,
        businessNameEn: businessNameEn || undefined,
        familyOwner,
        familyOwnerAr: familyOwnerAr || undefined,
        familyOwnerEn: familyOwnerEn || undefined,
        town,
        category: resolveBusinessCategory(rawCraft),
        offerings,
        offeringsAr: offeringsAr || undefined,
        offeringsEn: offeringsEn || undefined,
        products: parsedProducts,
        photos: parsedPhotos,
        contact: contact || 'Al Dhafra Heritage Collective',
        verificationStatus: 'verified',
        verified: true,
        createdAt,
      });
    });

    return parsed;
  } catch (err) {
    console.warn('Unable to load verified makers from Google Sheet:', err);
    return null;
  }
}

export async function postToGoogleSheetWebhook(
  payload: VisitorWebhookPayload | MakerWebhookPayload
): Promise<void> {
  if (typeof navigator !== 'undefined' && navigator.onLine === false) {
    return;
  }
  try {
    await fetch(GOOGLE_SHEET_WEBHOOK_URL, {
      method: 'POST',
      mode: 'no-cors',
      headers: {
        'Content-Type': 'text/plain',
      },
      body: JSON.stringify(payload),
    });
  } catch (err) {
    // Non-blocking: local state and backend persistence continue even if external webhook is unreachable
    console.warn('Google Sheet webhook dispatch skipped or blocked:', err);
  }
}
