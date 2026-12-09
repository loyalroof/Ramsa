const URL_OR_DOMAIN_RE =
  /(https?:\/\/|www\.|\b[a-z0-9-]+\.(com|net|org|ae|io|co|me|info|biz|xyz|tv|app|dev|uk|us|sa|qa)\b|wa\.me\/|t\.me\/|bit\.ly\/|linktr\.ee\/)/i;

const EMAIL_RE = /[a-z0-9._%+-]+@[a-z0-9.-]+\.[a-z]{2,}/i;
const HANDLE_OR_SOCIAL_RE =
  /(^|\s)@[a-z0-9_.]{2,}|\b(whatsapp|snapchat|instagram|insta|tiktok|telegram|twitter|facebook)\b/i;
const ARABIC_CONTACT_RE =
  /(واتساب|واتس|سناب|انستقرام|انستا|تيك توك|تيليجرام|تلقرام|رقمي|اتصل بي|تواصل معي على الخاص)/;
const PHONE_DIGITS_RE = /(?:\+?\d[\d\s\-().]{6,}\d)/;

const BLOCKED_WORDS_EN_RE =
  /\b(fuck|shit|bitch|asshole|bastard|dick|cunt|slut|whore|idiot|stupid|moron|hate|kill|porn|nude|sex|scam|spam)\b/i;

const BLOCKED_WORDS_AR_RE =
  /(كلب|حمار|غبي|أحمق|احمق|حقير|تافه|لعنة|يلعن|كس|طيز|عاهرة|قحبة|شرموطة|زق|خرا|ابن ال|متخلف|انقلع)/;

export type YouthTextValidationResult =
  | { ok: true; cleanText: string }
  | { ok: false; reasonEn: string; reasonAr: string };

export function validateStructuredYouthText(
  rawText: string,
  maxLength = 240,
  minLength = 8
): YouthTextValidationResult {
  const cleanText = rawText.replace(/\s+/g, ' ').trim();

  if (cleanText.length < minLength) {
    return {
      ok: false,
      reasonEn: `Please write at least ${minLength} characters so visitors and ambassadors can understand clearly.`,
      reasonAr: `يرجى كتابة ${minLength} حرفاً على الأقل ليتمكن الزوار والسفراء من الفهم بوضوح.`,
    };
  }

  if (cleanText.length > maxLength) {
    return {
      ok: false,
      reasonEn: `Please keep your message under ${maxLength} characters.`,
      reasonAr: `يرجى اختصار النص لأقل من ${maxLength} حرفاً.`,
    };
  }

  if (
    URL_OR_DOMAIN_RE.test(cleanText) ||
    EMAIL_RE.test(cleanText) ||
    HANDLE_OR_SOCIAL_RE.test(cleanText) ||
    ARABIC_CONTACT_RE.test(cleanText) ||
    PHONE_DIGITS_RE.test(cleanText)
  ) {
    return {
      ok: false,
      reasonEn:
        'External links, phone numbers, emails, and social handles are not permitted here for community safety.',
      reasonAr:
        'الروابط الخارجية وأرقام الهواتف والبريد الإلكتروني وحسابات التواصل غير مسموح بها هنا حفاظاً على سلامة المجتمع.',
    };
  }

  if (BLOCKED_WORDS_EN_RE.test(cleanText) || BLOCKED_WORDS_AR_RE.test(cleanText)) {
    return {
      ok: false,
      reasonEn: 'Please keep your message respectful and family-friendly.',
      reasonAr: 'يرجى استخدام لغة مهذبة ومناسبة لجميع أفراد العائلة.',
    };
  }

  return { ok: true, cleanText };
}

export function sanitizeYouthRequesterName(rawName: string, fallback = 'Souq Visitor'): string {
  const clean = rawName.replace(/\s+/g, ' ').trim().slice(0, 32);
  if (!clean) return fallback;
  if (
    URL_OR_DOMAIN_RE.test(clean) ||
    EMAIL_RE.test(clean) ||
    HANDLE_OR_SOCIAL_RE.test(clean) ||
    PHONE_DIGITS_RE.test(clean) ||
    BLOCKED_WORDS_EN_RE.test(clean) ||
    BLOCKED_WORDS_AR_RE.test(clean)
  ) {
    return fallback;
  }
  return clean;
}
