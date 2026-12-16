import type { BusinessContactChannels } from '../types';
import { toWesternDigits } from './businessStatus';

const ARABIC_SCRIPT_RE = /[\u0600-\u06FF]/;
const LATIN_WORD_RE = /[A-Za-z]/;

export function hasArabicScript(text: string): boolean {
  return ARABIC_SCRIPT_RE.test(text);
}

/**
 * Curated bilingual glossary for Al Dhafra heritage crafts, towns, Emirati family names,
 * dates, perfumery, and marketplace product descriptors.
 * Ordered longest-first at lookup time so multi-word phrases translate accurately.
 */
const EN_TO_AR_PHRASES: Array<[string, string]> = [
  // Towns & Regions
  ['madinat zayed', 'مدينة زايد'],
  ['delma island', 'جزيرة دلما'],
  ['dalma island', 'جزيرة دلما'],
  ['liwa oasis', 'واحة ليوا'],
  ['al dhafra', 'الظفرة'],
  ['al mirfa', 'المرفأ'],
  ['al sila', 'السلع'],
  ['mezairaa', 'مزيرعة'],
  ["mezaira'a", 'مزيرعة'],
  ['mezaira’a', 'مزيرعة'],
  ['abu dhabi', 'أبوظبي'],
  ['ghayathi', 'غياثي'],
  ['liwa', 'ليوا'],
  ['uae', 'الإمارات'],

  // Crafts & Heritage Items
  ['al-sadu', 'السدو'],
  ['al sadu', 'السدو'],
  ['sadu', 'السدو'],
  ['al-mandoos', 'المندوس'],
  ['al mandoos', 'المندوس'],
  ['mandoos', 'المندوس'],
  ['al-burqa', 'البرقع'],
  ['al burqa', 'البرقع'],
  ['burqa', 'البرقع'],
  ['al-qirba', 'القربة'],
  ['al qirba', 'القربة'],
  ['qirba', 'القربة'],
  ['al-burqu', 'البرقع'],
  ['al-menqala', 'المنقلة'],
  ['date-palm frond', 'سعف النخيل'],
  ['date palm frond', 'سعف النخيل'],
  ['palm frond', 'سعف النخيل'],
  ['palm fronds', 'سعف النخيل'],
  ['date syrup', 'دبس التمر'],
  ['date pots', 'جرار الخرس'],
  ['date pot', 'جرة خرس'],
  ['date farm', 'مزرعة نخيل'],
  ['palm grove', 'واحة نخيل'],
  ['khalas dates', 'تمور خلاص'],
  ['dabbas dates', 'تمور دباس'],
  ['fardh dates', 'تمور فرض'],
  ['liwa dates', 'تمور ليوا'],
  ['arabic coffee', 'قهوة عربية'],
  ['emirati coffee', 'قهوة إماراتية'],
  ['gift box', 'صندوق هدايا'],
  ['coffee pot', 'دلة قهوة'],
  ['incense burner', 'مبخرة'],
  ['khoos', 'الخوص'],
  ['tallie', 'التلي'],
  ['talli', 'التلي'],
  ['dallah', 'الدلة'],
  ['finjan', 'فنجان'],
  ['gahwa', 'قهوة'],
  ['bukhoor', 'البخور'],
  ['bakhoor', 'البخور'],
  ['mabkhara', 'مبخرة'],
  ['mukhallat', 'مخلط'],
  ['attar', 'عطر'],
  ['kharas', 'الخرس'],
  ['dibs', 'الدبس'],
  ['sarood', 'سرود'],
  ['mejabah', 'مجبة'],
  ['khalas', 'خلاص'],
  ['dabbas', 'دباس'],
  ['fardh', 'فرض'],
  ['rutab', 'رطب'],
  ['dates', 'تمور'],
  ['date', 'تمر'],
  ['oud', 'عود'],
  ['agarwood', 'خشب العود'],
  ['saffron', 'زعفران'],
  ['sidr honey', 'عسل سدر'],
  ['honey', 'عسل'],
  ['sidr', 'سدر'],
  ['rosewater', 'ماء ورد'],
  ['rose', 'ورد'],
  ['musk', 'مسك'],
  ['amber', 'عنبر'],
  ['falconry', 'صقارة'],
  ['falcon', 'صقر'],
  ['leather', 'جلد'],
  ['brass', 'نحاس'],
  ['copper', 'نحاس'],
  ['silver', 'فضة'],
  ['gold', 'ذهب'],
  ['wool', 'صوف'],
  ['cotton', 'قطن'],
  ['clay', 'فخار'],
  ['pottery', 'فخار'],
  ['ceramic', 'خزف'],
  ['wooden', 'خشبي'],
  ['wood', 'خشب'],
  ['palm', 'نخيل'],

  // Product nouns & qualifiers
  ['handwoven', 'منسوج يدويًا'],
  ['handmade', 'صناعة يدوية'],
  ['hand-braided', 'مجدول يدويًا'],
  ['hand-stitched', 'مخيط يدويًا'],
  ['traditional', 'تقليدي'],
  ['heritage', 'تراثي'],
  ['authentic', 'أصيل'],
  ['emirati', 'إماراتي'],
  ['artisanal', 'حرفي'],
  ['artisan', 'حرفي'],
  ['workshop', 'ورشة'],
  ['house', 'بيت'],
  ['farm', 'مزرعة'],
  ['oasis', 'واحة'],
  ['family', 'عائلة'],
  ['collective', 'تجمع'],
  ['makers', 'صنّاع'],
  ['maker', 'صانع'],
  ['souq', 'سوق'],
  ['market', 'سوق'],
  ['fresh', 'طازج'],
  ['organic', 'عضوي'],
  ['natural', 'طبيعي'],
  ['pure', 'صافي'],
  ['royal', 'ملكي'],
  ['luxury', 'فاخر'],
  ['premium', 'فاخر'],
  ['spiced', 'مبهر'],
  ['roasted', 'محمص'],
  ['woven', 'منسوج'],
  ['carved', 'منقوش'],
  ['studded', 'مرصع'],
  ['perfume', 'عطر'],
  ['fragrance', 'عطر'],
  ['incense', 'بخور'],
  ['oil', 'دهن'],
  ['embroidery', 'تطريز'],
  ['weaving', 'نسيج'],
  ['basket', 'سلة'],
  ['baskets', 'سلال'],
  ['tray', 'صينية'],
  ['mat', 'حصيرة'],
  ['rug', 'سجادة'],
  ['runner', 'مفرش'],
  ['cushion', 'وسادة'],
  ['pillow', 'وسادة'],
  ['tent', 'خيمة'],
  ['chest', 'صندوق'],
  ['box', 'علبة'],
  ['jar', 'مرطبان'],
  ['jars', 'جرار'],
  ['pot', 'جرة'],
  ['pots', 'جرار'],
  ['bottle', 'زجاجة'],
  ['vial', 'تولة'],
  ['tolah', 'تولة'],
  ['set', 'طقم'],
  ['pair', 'زوج'],
  ['piece', 'قطعة'],
  ['pack', 'عبوة'],
  ['bag', 'كيس'],
  ['small', 'صغير'],
  ['medium', 'وسط'],
  ['large', 'كبير'],
  ['mini', 'صغير'],
  ['harvest', 'حصاد'],
  ['seasonal', 'موسمي'],
  ['desert', 'صحراء'],

  // Family Names
  ['al mansoori', 'المنصوري'],
  ['al dhaheri', 'الظاهري'],
  ['al mazrouei', 'المزروعي'],
  ['al qubaisi', 'القبيسي'],
  ['al rumaithi', 'الرميثي'],
  ['al muhairi', 'المهيري'],
  ['al suwaidi', 'السويدي'],
  ['al hameli', 'الهاملي'],
  ['al ketbi', 'الكتبي'],
  ['al neyadi', 'النيادي'],
  ['al ameri', 'العامري'],
  ['al marri', 'المري'],
  ['al shamsi', 'الشامسي'],
  ['al zaabi', 'الزعابي'],
  ['al nahyan', 'آل نهيان'],
  ['al hosani', 'الحوسني'],
  ['al kaabi', 'الكعبي'],
  ['al falasi', 'الفلاسي'],
  ['umm', 'أم'],
  ['abu', 'أبو'],
  ['bint', 'بنت'],
  ['bin', 'بن'],

  // Connectors & Units
  ['and', 'و'],
  ['with', 'مع'],
  ['from', 'من'],
  ['for', 'لـ'],
  ['in', 'في'],
  ['of', ''],
  ['kg', 'كجم'],
  ['gm', 'جم'],
  ['ml', 'مل'],
  ['g', 'جم'],
  ['l', 'لتر'],
];

const AR_TO_EN_PHRASES: Array<[string, string]> = [
  ['مدينة زايد', 'Madinat Zayed'],
  ['جزيرة دلما', 'Delma Island'],
  ['واحة ليوا', 'Liwa Oasis'],
  ['مزرعة نخيل', 'Date Palm Farm'],
  ['سعف النخيل', 'Palm Fronds'],
  ['دبس التمر', 'Date Syrup'],
  ['تمور خلاص', 'Khalas Dates'],
  ['تمر خلاص', 'Khalas Dates'],
  ['تمور دباس', 'Dabbas Dates'],
  ['تمر دباس', 'Dabbas Dates'],
  ['تمور ليوا', 'Liwa Dates'],
  ['تمر ليوا', 'Liwa Dates'],
  ['قهوة عربية', 'Arabic Coffee'],
  ['قهوة إماراتية', 'Emirati Coffee'],
  ['صندوق هدايا', 'Gift Box'],
  ['عسل سدر', 'Sidr Honey'],
  ['ماء ورد', 'Rosewater'],
  ['صناعة يدوية', 'Handmade'],
  ['منسوج يدويًا', 'Handwoven'],
  ['منسوج يدويا', 'Handwoven'],
  ['مجدول يدويًا', 'Hand-braided'],
  ['الظفرة', 'Al Dhafra'],
  ['المرفأ', 'Al Mirfa'],
  ['السلع', 'Al Sila'],
  ['مزيرعة', "Mezaira'a"],
  ['أبوظبي', 'Abu Dhabi'],
  ['ابوظبي', 'Abu Dhabi'],
  ['غياثي', 'Ghayathi'],
  ['ليوا', 'Liwa'],
  ['الإمارات', 'UAE'],
  ['السدو', 'Al-Sadu'],
  ['سدو', 'Al-Sadu'],
  ['الخوص', 'Khoos'],
  ['خوص', 'Khoos'],
  ['التلي', 'Tallie'],
  ['تلي', 'Tallie'],
  ['الدلة', 'Dallah'],
  ['دلة', 'Dallah'],
  ['فنجان', 'Finjan'],
  ['قهوة', 'Gahwa'],
  ['البخور', 'Bukhoor'],
  ['بخور', 'Bukhoor'],
  ['مبخرة', 'Mabkhara'],
  ['المخلط', 'Mukhallat'],
  ['مخلط', 'Mukhallat'],
  ['عطر', 'Attar'],
  ['الخرس', 'Kharas'],
  ['خرس', 'Kharas'],
  ['الدبس', 'Dibs'],
  ['دبس', 'Dibs'],
  ['سرود', 'Sarood'],
  ['مجبة', 'Mejabah'],
  ['خلاص', 'Khalas'],
  ['دباس', 'Dabbas'],
  ['فرض', 'Fardh'],
  ['رطب', 'Rutab'],
  ['تمور', 'Dates'],
  ['تمر', 'Date'],
  ['عود', 'Oud'],
  ['زعفران', 'Saffron'],
  ['عسل', 'Honey'],
  ['سدر', 'Sidr'],
  ['ورد', 'Rose'],
  ['مسك', 'Musk'],
  ['عنبر', 'Amber'],
  ['صقارة', 'Falconry'],
  ['صقر', 'Falcon'],
  ['البرقع', 'Al-Burqa'],
  ['برقع', 'Burqa'],
  ['القربة', 'Al-Qirba'],
  ['قربة', 'Qirba'],
  ['المندوس', 'Al-Mandoos'],
  ['مندوس', 'Mandoos'],
  ['منقلة', 'Al-Menqala'],
  ['جلد', 'Leather'],
  ['نحاس', 'Brass'],
  ['فضة', 'Silver'],
  ['ذهب', 'Gold'],
  ['صوف', 'Wool'],
  ['قطن', 'Cotton'],
  ['فخار', 'Clay Pottery'],
  ['خشب', 'Wood'],
  ['نخيل', 'Palm'],
  ['تقليدي', 'Traditional'],
  ['تقليدية', 'Traditional'],
  ['تراثي', 'Heritage'],
  ['تراثية', 'Heritage'],
  ['أصيل', 'Authentic'],
  ['أصيلة', 'Authentic'],
  ['إماراتي', 'Emirati'],
  ['إماراتية', 'Emirati'],
  ['حرفي', 'Artisan'],
  ['ورشة', 'Workshop'],
  ['بيت', 'House'],
  ['مزرعة', 'Farm'],
  ['واحة', 'Oasis'],
  ['عائلة', 'Family'],
  ['تجمع', 'Collective'],
  ['صنّاع', 'Makers'],
  ['صناع', 'Makers'],
  ['صانع', 'Maker'],
  ['سوق', 'Souq'],
  ['طازج', 'Fresh'],
  ['طازجة', 'Fresh'],
  ['عضوي', 'Organic'],
  ['طبيعي', 'Natural'],
  ['صافي', 'Pure'],
  ['ملكي', 'Royal'],
  ['فاخر', 'Luxury'],
  ['فاخرة', 'Luxury'],
  ['محمص', 'Roasted'],
  ['منسوج', 'Woven'],
  ['منسوجة', 'Woven'],
  ['منقوش', 'Carved'],
  ['تطريز', 'Embroidery'],
  ['نسيج', 'Weaving'],
  ['سلة', 'Basket'],
  ['سلال', 'Baskets'],
  ['صينية', 'Tray'],
  ['حصيرة', 'Mat'],
  ['سجادة', 'Rug'],
  ['وسادة', 'Cushion'],
  ['خيمة', 'Tent'],
  ['صندوق', 'Chest'],
  ['علبة', 'Box'],
  ['مرطبان', 'Jar'],
  ['جرار', 'Jars'],
  ['جرة', 'Pot'],
  ['زجاجة', 'Bottle'],
  ['تولة', 'Tolah'],
  ['طقم', 'Set'],
  ['قطعة', 'Piece'],
  ['عبوة', 'Pack'],
  ['كيس', 'Bag'],
  ['صغير', 'Small'],
  ['صغيرة', 'Small'],
  ['وسط', 'Medium'],
  ['كبير', 'Large'],
  ['كبيرة', 'Large'],
  ['حصاد', 'Harvest'],
  ['موسمي', 'Seasonal'],
  ['موسمية', 'Seasonal'],
  ['صحراء', 'Desert'],

  // Family Names
  ['المنصوري', 'Al Mansoori'],
  ['الظاهري', 'Al Dhaheri'],
  ['المزروعي', 'Al Mazrouei'],
  ['القبيسي', 'Al Qubaisi'],
  ['الرميثي', 'Al Rumaithi'],
  ['المهيري', 'Al Muhairi'],
  ['السويدي', 'Al Suwaidi'],
  ['الهاملي', 'Al Hameli'],
  ['الكتبي', 'Al Ketbi'],
  ['النيادي', 'Al Neyadi'],
  ['العامري', 'Al Ameri'],
  ['المري', 'Al Marri'],
  ['الشامسي', 'Al Shamsi'],
  ['الزعابي', 'Al Zaabi'],
  ['آل نهيان', 'Al Nahyan'],
  ['الحوسني', 'Al Hosani'],
  ['الكعبي', 'Al Kaabi'],
  ['الفلاسي', 'Al Falasi'],
  ['أم', 'Umm'],
  ['أبو', 'Abu'],
  ['بنت', 'Bint'],
  ['بن', 'Bin'],

  // Connectors & Units
  ['و', 'and'],
  ['مع', 'with'],
  ['من', 'from'],
  ['في', 'in'],
  ['كجم', 'kg'],
  ['جم', 'g'],
  ['مل', 'ml'],
  ['لتر', 'L'],
];

const SORTED_EN_TO_AR = [...EN_TO_AR_PHRASES].sort((a, b) => b[0].length - a[0].length);
const SORTED_AR_TO_EN = [...AR_TO_EN_PHRASES].sort((a, b) => b[0].length - a[0].length);

function transliterateLatinWordToArabic(word: string): string {
  const lower = word.toLowerCase();
  if (!lower) return '';
  if (/^\d+$/.test(lower)) return lower;

  let i = 0;
  let out = '';

  // Handle "al-" or "al" prefix nicely when word > 3 chars
  if (lower.startsWith('al-') && lower.length > 3) {
    out += 'ال';
    i = 3;
  }

  while (i < lower.length) {
    const rest = lower.slice(i);
    if (rest.startsWith('tion') || rest.startsWith('sion')) {
      out += 'شن';
      i += 4;
      continue;
    }
    if (rest.startsWith('igh')) {
      out += 'اي';
      i += 3;
      continue;
    }
    if (rest.startsWith('sh')) {
      out += 'ش';
      i += 2;
      continue;
    }
    if (rest.startsWith('kh')) {
      out += 'خ';
      i += 2;
      continue;
    }
    if (rest.startsWith('gh')) {
      out += 'غ';
      i += 2;
      continue;
    }
    if (rest.startsWith('th')) {
      out += 'ث';
      i += 2;
      continue;
    }
    if (rest.startsWith('dh')) {
      out += 'ذ';
      i += 2;
      continue;
    }
    if (rest.startsWith('ch')) {
      out += 'تش';
      i += 2;
      continue;
    }
    if (rest.startsWith('ph')) {
      out += 'ف';
      i += 2;
      continue;
    }
    if (rest.startsWith('oo') || rest.startsWith('ou')) {
      out += 'و';
      i += 2;
      continue;
    }
    if (rest.startsWith('ee') || rest.startsWith('ea')) {
      out += 'ي';
      i += 2;
      continue;
    }
    if (rest.startsWith('ai') || rest.startsWith('ay')) {
      out += 'اي';
      i += 2;
      continue;
    }

    const ch = lower[i];
    const next = lower[i + 1] || '';
    switch (ch) {
      case 'a':
        out += i === 0 ? 'أ' : 'ا';
        break;
      case 'b':
        out += 'ب';
        break;
      case 'c':
        out += next === 'e' || next === 'i' || next === 'y' ? 'س' : 'ك';
        break;
      case 'd':
        out += 'د';
        break;
      case 'e':
        if (i === 0) out += 'إ';
        else if (i < lower.length - 1) out += 'ي';
        break;
      case 'f':
        out += 'ف';
        break;
      case 'g':
        out += 'ج';
        break;
      case 'h':
        out += 'ه';
        break;
      case 'i':
        out += i === 0 ? 'إ' : 'ي';
        break;
      case 'j':
        out += 'ج';
        break;
      case 'k':
        out += 'ك';
        break;
      case 'l':
        out += 'ل';
        break;
      case 'm':
        out += 'م';
        break;
      case 'n':
        out += 'ن';
        break;
      case 'o':
        out += i === 0 ? 'أو' : 'و';
        break;
      case 'p':
        out += 'ب';
        break;
      case 'q':
        out += 'ق';
        break;
      case 'r':
        out += 'ر';
        break;
      case 's':
        out += 'س';
        break;
      case 't':
        out += 'ت';
        break;
      case 'u':
        out += i === 0 ? 'أو' : 'و';
        break;
      case 'v':
        out += 'ف';
        break;
      case 'w':
        out += 'و';
        break;
      case 'x':
        out += 'كس';
        break;
      case 'y':
        out += 'ي';
        break;
      case 'z':
        out += 'ز';
        break;
      case '-':
      case '’':
      case "'":
        break;
      default:
        out += ch;
    }
    i += 1;
  }

  return out || word;
}

const AR_CHAR_MAP: Record<string, string> = {
  ا: 'a',
  أ: 'a',
  إ: 'i',
  آ: 'aa',
  ء: '',
  ؤ: 'w',
  ئ: 'y',
  ب: 'b',
  ت: 't',
  ة: 'a',
  ث: 'th',
  ج: 'j',
  ح: 'h',
  خ: 'kh',
  د: 'd',
  ذ: 'dh',
  ر: 'r',
  ز: 'z',
  س: 's',
  ش: 'sh',
  ص: 's',
  ض: 'd',
  ط: 't',
  ظ: 'dh',
  ع: 'a',
  غ: 'gh',
  ف: 'f',
  ق: 'q',
  ك: 'k',
  ل: 'l',
  م: 'm',
  ن: 'n',
  ه: 'h',
  و: 'w',
  ي: 'y',
  ى: 'a',
};

function transliterateArabicWordToLatin(word: string): string {
  const cleaned = word.replace(/[\u064B-\u065F\u0670]/g, '');
  if (!cleaned) return '';

  let src = cleaned;
  let prefix = '';
  if (src.startsWith('ال') && src.length > 3) {
    prefix = 'Al-';
    src = src.slice(2);
  }

  let out = '';
  for (let i = 0; i < src.length; i++) {
    const ch = src[i];
    if (ch in AR_CHAR_MAP) {
      out += AR_CHAR_MAP[ch];
    } else {
      out += ch;
    }
  }

  const combined = `${prefix}${out}`;
  if (!combined) return word;
  return combined.charAt(0).toUpperCase() + combined.slice(1);
}

function escapeRegExp(str: string): string {
  return str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function translateEnglishToArabic(input: string): string {
  let working = input;
  const placeholders: string[] = [];

  for (const [enPhrase, arPhrase] of SORTED_EN_TO_AR) {
    const pattern = new RegExp(`(?<![A-Za-z])${escapeRegExp(enPhrase)}(?![A-Za-z])`, 'gi');
    working = working.replace(pattern, () => {
      const idx = placeholders.length;
      placeholders.push(arPhrase);
      return `\uE000${idx}\uE001`;
    });
  }

  working = working.replace(/[A-Za-z]+(?:[-'’][A-Za-z]+)*/g, (word) =>
    transliterateLatinWordToArabic(word)
  );

  working = working.replace(/\uE000(\d+)\uE001/g, (_m, idxStr) => {
    const idx = Number(idxStr);
    return placeholders[idx] ?? '';
  });

  // Clean up spacing around "و" or empty "of" removals
  return working.replace(/\s{2,}/g, ' ').replace(/\s+([،.])/g, '$1').trim();
}

function translateArabicToEnglish(input: string): string {
  const normalized = toWesternDigits(input).replace(/،/g, ',');
  let working = normalized;
  const placeholders: string[] = [];

  for (const [arPhrase, enPhrase] of SORTED_AR_TO_EN) {
    const pattern = new RegExp(
      `(?<![\\u0600-\\u06FF])${escapeRegExp(arPhrase)}(?![\\u0600-\\u06FF])`,
      'g'
    );
    working = working.replace(pattern, () => {
      const idx = placeholders.length;
      placeholders.push(enPhrase);
      return `\uE000${idx}\uE001`;
    });
  }

  working = working.replace(/[\u0600-\u06FF]+/g, (word) =>
    transliterateArabicWordToLatin(word)
  );

  working = working.replace(/\uE000(\d+)\uE001/g, (_m, idxStr) => {
    const idx = Number(idxStr);
    return placeholders[idx] ?? '';
  });

  return working.replace(/\s{2,}/g, ' ').replace(/\s+([,.])/g, '$1').trim();
}

/**
 * Synchronous deterministic bilingual translator/transliterator between English and Arabic.
 * Guarantees readable output in both language modes even offline or before API translation completes.
 */
export function translateOrTransliterateText(text: string, targetLang: 'en' | 'ar'): string {
  const trimmed = (text || '').trim();
  if (!trimmed) return '';

  if (targetLang === 'ar') {
    if (!LATIN_WORD_RE.test(trimmed)) {
      return trimmed;
    }
    return translateEnglishToArabic(trimmed) || trimmed;
  }

  if (!ARABIC_SCRIPT_RE.test(trimmed)) {
    return trimmed;
  }
  return translateArabicToEnglish(trimmed) || trimmed;
}

export function extractWhatsappDigits(contact: string): string {
  const western = toWesternDigits(contact || '');
  const digits = western.replace(/[^\d]/g, '');
  if (digits.length < 7) return '';
  if (digits.startsWith('00')) return digits.slice(2);
  if (digits.startsWith('05') && digits.length === 10) return `971${digits.slice(1)}`;
  return digits;
}

export function normalizeWebsiteUrl(rawUrl: string): string | null {
  const trimmed = (rawUrl || '').trim().replace(/[),.;]+$/, '');
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) return trimmed;
  if (/^(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.[a-z]{2,}(?:\/.*)?$/i.test(trimmed)) {
    return `https://${trimmed}`;
  }
  return null;
}

export function extractWebsiteUrl(contact: string): string | null {
  const withoutEmails = (contact || '').replace(/[A-Z0-9._%+-]+@[A-Z0-9.-]+\.[A-Z]{2,}/gi, ' ');
  const fullUrlMatch = withoutEmails.match(/https?:\/\/[^\s,·|]+/i);
  if (fullUrlMatch) {
    return fullUrlMatch[0].replace(/[),.;]+$/, '');
  }
  const domainMatch = withoutEmails.match(
    /(?:www\.)?[a-z0-9-]+(?:\.[a-z0-9-]+)*\.(?:com|ae|net|org|co|shop|store|io|me|info)(?:\/[^\s,·|]*)?/i
  );
  if (domainMatch) {
    const clean = domainMatch[0].replace(/[),.;]+$/, '');
    return clean.startsWith('http') ? clean : `https://${clean}`;
  }
  return null;
}

export function parseContactChannelsFromLegacyContact(contact: string): BusinessContactChannels {
  const raw = (contact || '').trim();
  if (!raw) return {};

  const channels: BusinessContactChannels = {};
  const website = extractWebsiteUrl(raw);
  if (website) {
    channels.website = website;
  }

  const phoneMatch = raw.match(/\+?\d[\d\s\-()]{6,}\d/);
  if (phoneMatch) {
    const phoneVal = phoneMatch[0].trim();
    channels.phone = phoneVal;
    if (extractWhatsappDigits(phoneVal)) {
      channels.whatsapp = phoneVal;
    }
  } else if (!website) {
    channels.phone = raw;
  }

  return channels;
}

export function sanitizeContactChannels(
  rawChannels: unknown
): BusinessContactChannels | undefined {
  if (!rawChannels || typeof rawChannels !== 'object') return undefined;
  const rec = rawChannels as Record<string, unknown>;
  const phone = typeof rec.phone === 'string' ? rec.phone.trim().slice(0, 80) : '';
  const whatsapp = typeof rec.whatsapp === 'string' ? rec.whatsapp.trim().slice(0, 80) : '';
  const rawWebsite = typeof rec.website === 'string' ? rec.website.trim().slice(0, 200) : '';
  const website = rawWebsite ? normalizeWebsiteUrl(rawWebsite) || rawWebsite : '';

  const out: BusinessContactChannels = {};
  if (phone) out.phone = phone;
  if (whatsapp) out.whatsapp = whatsapp;
  if (website) out.website = website;

  return Object.keys(out).length > 0 ? out : undefined;
}

export function buildCombinedContactString(channels: BusinessContactChannels): string {
  const parts: string[] = [];
  const seen = new Set<string>();
  for (const val of [channels.phone, channels.whatsapp, channels.website]) {
    const clean = (val || '').trim();
    if (!clean) continue;
    const norm = clean.toLowerCase();
    if (seen.has(norm)) continue;
    seen.add(norm);
    parts.push(clean);
  }
  return parts.join(' · ');
}

export function extractNumericPrice(rawPrice: string): number | null {
  const normalized = toWesternDigits(rawPrice || '')
    .replace(/٫/g, '.')
    .replace(/,/g, '');
  const match = normalized.match(/\d+(?:\.\d+)?/);
  if (!match) return null;
  const num = Number(match[0]);
  return Number.isFinite(num) && num >= 0 ? num : null;
}

export function formatAedAmount(amount: number, isAr: boolean): string {
  const rounded = Math.round(amount * 100) / 100;
  const numStr = Number.isInteger(rounded) ? String(rounded) : rounded.toFixed(2);
  return isAr ? `${numStr} درهم` : `${numStr} AED`;
}
