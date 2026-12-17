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
  ['date palm farm', 'مزرعة نخيل'],
  ['date farm', 'مزرعة نخيل'],
  ['palm grove', 'واحة نخيل'],
  ['khalas dates', 'تمور خلاص'],
  ['dabbas dates', 'تمور دباس'],
  ['fardh dates', 'تمور فرض'],
  ['zamly dates', 'تمور زاملي'],
  ["bou ma'an dates", 'تمور بومعان'],
  ['bou maan dates', 'تمور بومعان'],
  ['um al duhn dates', 'تمور أم الدهن'],
  ['nabtat saif dates', 'تمور نبتة سيف'],
  ['marzaban dates', 'تمور مرزبان'],
  ['liwa dates', 'تمور ليوا'],
  ['arabic coffee', 'قهوة عربية'],
  ['emirati coffee', 'قهوة إماراتية'],
  ['gift box', 'صندوق هدايا'],
  ['wooden chest', 'صندوق خشبي'],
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

  // Emirati Date Varieties (Proper Names)
  ['um al duhn', 'أم الدهن'],
  ['umm al duhn', 'أم الدهن'],
  ['nabtat saif', 'نبتة سيف'],
  ["bou ma'an", 'بومعان'],
  ['bou ma’an', 'بومعان'],
  ['bou maan', 'بومعان'],
  ['bu maan', 'بومعان'],
  ['bou narenja', 'بونارنجة'],
  ['khalas', 'خلاص'],
  ['dabbas', 'دباس'],
  ['zamly', 'زاملي'],
  ['zamli', 'زاملي'],
  ['marzaban', 'مرزبان'],
  ['fardh', 'فرض'],
  ['shishi', 'شيشي'],
  ['khunaizi', 'خنيزي'],
  ['khadrawi', 'خضراوي'],
  ['lulu', 'لولو'],
  ['barhi', 'برحي'],
  ['jabri', 'جبري'],
  ['hilali', 'هلالي'],
  ['sallani', 'صلاني'],
  ['majnaz', 'مجناز'],
  ['medjool', 'مجدول'],
  ['naghal', 'نغال'],
  ['ruziz', 'رزيز'],
  ['khasab', 'خصاب'],
  ['maktoomi', 'مكتومي'],
  ['hatimi', 'حاتمي'],
  ['sultana', 'سلطانة'],
  ['sukkari', 'سكري'],
  ['sagai', 'صقعي'],
  ['ajwa', 'عجوة'],
  ['rutab', 'رطب'],
  ['bisr', 'بسر'],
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
  ['clay pottery', 'فخار'],
  ['clay', 'فخار'],
  ['pottery', 'فخار'],
  ['ceramic', 'خزف'],
  ['wooden', 'خشبي'],
  ['wood', 'خشب'],
  ['palm', 'نخيل'],

  // Measurement Units & Packaging (Translated, never transliterated)
  ['half kilo', 'نصف كيلو'],
  ['quarter kilo', 'ربع كيلو'],
  ['2 kilos', 'كيلوين'],
  ['kilos', 'كيلو'],
  ['kilo', 'كيلو'],
  ['half liter', 'نصف لتر'],
  ['liters', 'لترات'],
  ['liter', 'لتر'],
  ['half tolah', 'نصف تولة'],
  ['quarter tolah', 'ربع تولة'],
  ['tolah', 'تولة'],
  ['boxes', 'علب'],
  ['box', 'علبة'],
  ['crates', 'صناديق'],
  ['crate', 'صندوق'],
  ['bags', 'أكياس'],
  ['bag', 'كيس'],
  ['pieces', 'حبات'],
  ['piece', 'حبة'],
  ['dozen', 'درزن'],
  ['bundles', 'حزم'],
  ['bundle', 'حزمة'],
  ['jars', 'جرار'],
  ['jar', 'مرطبان'],
  ['bottles', 'زجاجات'],
  ['bottle', 'زجاجة'],
  ['packs', 'عبوات'],
  ['pack', 'عبوة'],
  ['baskets', 'سلال'],
  ['basket', 'سلة'],
  ['tray', 'صينية'],
  ['plate', 'طبق'],
  ['cup', 'كوب'],
  ['kg', 'كجم'],
  ['gm', 'جم'],
  ['ml', 'مل'],
  ['lb', 'رطل'],
  ['g', 'جم'],
  ['l', 'لتر'],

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
  ['farms', 'مزارع'],
  ['farm', 'مزرعة'],
  ['oasis', 'واحة'],
  ['family', 'عائلة'],
  ['collective', 'تجمع'],
  ['makers', 'صنّاع'],
  ['maker', 'صانع'],
  ['souq', 'سوق'],
  ['market', 'سوق'],
  ['fresh', 'طازج'],
  ['chilled', 'مبرد'],
  ['organic', 'عضوي'],
  ['natural', 'طبيعي'],
  ['pure', 'صافي'],
  ['royal', 'ملكي'],
  ['luxury', 'فاخر'],
  ['premium', 'فاخر'],
  ['spiced', 'مبهر'],
  ['roasted', 'محمص'],
  ['stuffed', 'محشي'],
  ['woven', 'منسوج'],
  ['carved', 'منقوش'],
  ['studded', 'مرصع'],
  ['with almonds', 'باللوز'],
  ['with sesame', 'بالسمسم'],
  ['with cardamom', 'بالهيل'],
  ['with saffron', 'بالزعفران'],
  ['with date syrup', 'بالدبس'],
  ['perfume', 'عطر'],
  ['fragrance', 'عطر'],
  ['incense', 'بخور'],
  ['oil', 'دهن'],
  ['embroidery', 'تطريز'],
  ['weaving', 'نسيج'],
  ['mat', 'حصيرة'],
  ['rug', 'سجادة'],
  ['runner', 'مفرش'],
  ['cushion', 'وسادة'],
  ['pillow', 'وسادة'],
  ['tent', 'خيمة'],
  ['chest', 'مندوس'],
  ['pot', 'جرة'],
  ['pots', 'جرار'],
  ['set', 'طقم'],
  ['pair', 'زوج'],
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

  // Connectors
  ['and', 'و'],
  ['with', 'مع'],
  ['from', 'من'],
  ['for', 'لـ'],
  ['in', 'في'],
  ['of', ''],
];

const AR_TO_EN_PHRASES: Array<[string, string]> = [
  // Multi-word Towns, Crafts & Dates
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
  ['تمور زاملي', 'Zamly Dates'],
  ['تمر زاملي', 'Zamly Dates'],
  ['تمور بومعان', "Bou Ma'an Dates"],
  ['تمر بومعان', "Bou Ma'an Dates"],
  ['تمور أم الدهن', 'Um Al Duhn Dates'],
  ['تمر أم الدهن', 'Um Al Duhn Dates'],
  ['تمور نبتة سيف', 'Nabtat Saif Dates'],
  ['تمر نبتة سيف', 'Nabtat Saif Dates'],
  ['تمور مرزبان', 'Marzaban Dates'],
  ['تمر مرزبان', 'Marzaban Dates'],
  ['تمور فرض', 'Fardh Dates'],
  ['تمر فرض', 'Fardh Dates'],
  ['تمور ليوا', 'Liwa Dates'],
  ['تمر ليوا', 'Liwa Dates'],
  ['قهوة عربية', 'Arabic Coffee'],
  ['قهوة إماراتية', 'Emirati Coffee'],
  ['قهوة اماراتية', 'Emirati Coffee'],
  ['صندوق هدايا', 'Gift Box'],
  ['صندوق خشبي', 'Wooden Chest'],
  ['عسل سدر', 'Sidr Honey'],
  ['ماء ورد', 'Rosewater'],
  ['صناعة يدوية', 'Handmade'],
  ['منسوج يدويًا', 'Handwoven'],
  ['منسوج يدويا', 'Handwoven'],
  ['مجدول يدويًا', 'Hand-braided'],
  ['مجدول يدويا', 'Hand-braided'],

  // Emirati Date Varieties (Proper Names - cleanly transliterated)
  ['أم الدهن', 'Um Al Duhn'],
  ['ام الدهن', 'Um Al Duhn'],
  ['نبتة سيف', 'Nabtat Saif'],
  ['نبته سيف', 'Nabtat Saif'],
  ['بو معان', "Bou Ma'an"],
  ['أبو معان', "Bou Ma'an"],
  ['ابو معان', "Bou Ma'an"],
  ['بومعان', "Bou Ma'an"],
  ['بو نارنجة', 'Bou Narenja'],
  ['بونارنجة', 'Bou Narenja'],
  ['الخلاص', 'Khalas'],
  ['خلاص', 'Khalas'],
  ['الدباس', 'Dabbas'],
  ['دباس', 'Dabbas'],
  ['الزاملي', 'Zamly'],
  ['زاملي', 'Zamly'],
  ['المرزبان', 'Marzaban'],
  ['مرزبان', 'Marzaban'],
  ['الفرض', 'Fardh'],
  ['فرض', 'Fardh'],
  ['الشيشي', 'Shishi'],
  ['شيشي', 'Shishi'],
  ['الخنيزي', 'Khunaizi'],
  ['خنيزي', 'Khunaizi'],
  ['الخضراوي', 'Khadrawi'],
  ['خضراوي', 'Khadrawi'],
  ['اللولو', 'Lulu'],
  ['لولو', 'Lulu'],
  ['البرحي', 'Barhi'],
  ['برحي', 'Barhi'],
  ['الجبري', 'Jabri'],
  ['جبري', 'Jabri'],
  ['الهلالي', 'Hilali'],
  ['هلالي', 'Hilali'],
  ['الصلاني', 'Sallani'],
  ['صلاني', 'Sallani'],
  ['المجناز', 'Majnaz'],
  ['مجناز', 'Majnaz'],
  ['المجدول', 'Medjool'],
  ['مجدول', 'Medjool'],
  ['النغال', 'Naghal'],
  ['نغال', 'Naghal'],
  ['الرزيز', 'Ruziz'],
  ['رزيز', 'Ruziz'],
  ['الخصاب', 'Khasab'],
  ['خصاب', 'Khasab'],
  ['مكتومي', 'Maktoomi'],
  ['حاتمي', 'Hatimi'],
  ['سلطانة', 'Sultana'],
  ['سكري', 'Sukkari'],
  ['صقعي', 'Sagai'],
  ['عجوة', 'Ajwa'],
  ['رطب', 'Rutab'],
  ['بسر', 'Bisr'],

  // Measurement Units & Packaging (Translated, NEVER transliterated)
  ['نصف كيلو غرام', '500g'],
  ['نصف كيلو جرام', '500g'],
  ['نصف كيلوغرام', '500g'],
  ['نصف كيلوجرام', '500g'],
  ['نصف كيلو', 'Half Kilo'],
  ['نص كيلو', 'Half Kilo'],
  ['ربع كيلو', 'Quarter Kilo'],
  ['كيلو غرام', 'kg'],
  ['كيلو جرام', 'kg'],
  ['كيلوغرام', 'kg'],
  ['كيلوجرام', 'kg'],
  ['كيلوين', '2 Kilos'],
  ['كيلو', 'Kilo'],
  ['كجم', 'kg'],
  ['كغ', 'kg'],
  ['نصف لتر', 'Half Liter'],
  ['لترات', 'Liters'],
  ['لتر', 'Liter'],
  ['غرامات', 'g'],
  ['جرامات', 'g'],
  ['غرام', 'g'],
  ['جرام', 'g'],
  ['جم', 'g'],
  ['مليلتر', 'ml'],
  ['ملل', 'ml'],
  ['ملي', 'ml'],
  ['مل', 'ml'],
  ['رطل', 'lb'],
  ['نصف تولة', 'Half Tolah'],
  ['ربع تولة', 'Quarter Tolah'],
  ['تولة', 'Tolah'],
  ['توله', 'Tolah'],
  ['علب', 'Boxes'],
  ['علبة', 'Box'],
  ['علبه', 'Box'],
  ['صناديق', 'Crates'],
  ['صندوق', 'Crate'],
  ['أكياس', 'Bags'],
  ['اكياس', 'Bags'],
  ['كيس', 'Bag'],
  ['حبتين', '2 Pieces'],
  ['حبات', 'Pieces'],
  ['حبة', 'Piece'],
  ['حبه', 'Piece'],
  ['قطع', 'Pieces'],
  ['قطعة', 'Piece'],
  ['قطعه', 'Piece'],
  ['درزن', 'Dozen'],
  ['حزم', 'Bundles'],
  ['حزمة', 'Bundle'],
  ['حزمه', 'Bundle'],
  ['سلال', 'Baskets'],
  ['سلة', 'Basket'],
  ['سله', 'Basket'],
  ['جرار', 'Jars'],
  ['مرطبان', 'Jar'],
  ['زجاجات', 'Bottles'],
  ['زجاجة', 'Bottle'],
  ['زجاجه', 'Bottle'],
  ['عبوات', 'Packs'],
  ['عبوة', 'Pack'],
  ['عبوه', 'Pack'],
  ['صينية', 'Tray'],
  ['صينيه', 'Tray'],
  ['طبق', 'Plate'],
  ['صحن', 'Plate'],
  ['كوب', 'Cup'],

  // Towns & Regions
  ['الظفرة', 'Al Dhafra'],
  ['المرفأ', 'Al Mirfa'],
  ['السلع', 'Al Sila'],
  ['مزيرعة', "Mezaira'a"],
  ['أبوظبي', 'Abu Dhabi'],
  ['ابوظبي', 'Abu Dhabi'],
  ['غياثي', 'Ghayathi'],
  ['ليوا', 'Liwa'],
  ['الإمارات', 'UAE'],
  ['الامارات', 'UAE'],

  // Crafts & Heritage Items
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
  ['تمور', 'Dates'],
  ['تمر', 'Dates'],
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

  // Product Nouns & Qualifiers
  ['تقليدي', 'Traditional'],
  ['تقليدية', 'Traditional'],
  ['تراثي', 'Heritage'],
  ['تراثية', 'Heritage'],
  ['أصيل', 'Authentic'],
  ['أصيلة', 'Authentic'],
  ['إماراتي', 'Emirati'],
  ['إماراتية', 'Emirati'],
  ['اماراتي', 'Emirati'],
  ['اماراتية', 'Emirati'],
  ['حرفي', 'Artisan'],
  ['ورشة', 'Workshop'],
  ['بيت', 'House'],
  ['مزارع', 'Farms'],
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
  ['مبرد', 'Chilled'],
  ['مبردة', 'Chilled'],
  ['عضوي', 'Organic'],
  ['عضوية', 'Organic'],
  ['طبيعي', 'Natural'],
  ['طبيعية', 'Natural'],
  ['صافي', 'Pure'],
  ['صافية', 'Pure'],
  ['ملكي', 'Royal'],
  ['ملكية', 'Royal'],
  ['فاخر', 'Premium'],
  ['فاخرة', 'Premium'],
  ['محمص', 'Roasted'],
  ['محشي', 'Stuffed'],
  ['محشوة', 'Stuffed'],
  ['باللوز', 'with Almonds'],
  ['بالسمسم', 'with Sesame'],
  ['بالهيل', 'with Cardamom'],
  ['بالزعفران', 'with Saffron'],
  ['بالدبس', 'with Date Syrup'],
  ['منسوج', 'Woven'],
  ['منسوجة', 'Woven'],
  ['منقوش', 'Carved'],
  ['تطريز', 'Embroidery'],
  ['نسيج', 'Weaving'],
  ['حصيرة', 'Mat'],
  ['سجادة', 'Rug'],
  ['وسادة', 'Cushion'],
  ['خيمة', 'Tent'],
  ['جرة', 'Pot'],
  ['طقم', 'Set'],
  ['صغير', 'Small'],
  ['صغيرة', 'Small'],
  ['وسط', 'Medium'],
  ['متوسط', 'Medium'],
  ['متوسطة', 'Medium'],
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

  // Connectors
  ['و', 'and'],
  ['مع', 'with'],
  ['من', 'from'],
  ['في', 'in'],
];

const SORTED_EN_TO_AR = [...EN_TO_AR_PHRASES].sort((a, b) => b[0].length - a[0].length);
const SORTED_AR_TO_EN = [...AR_TO_EN_PHRASES].sort((a, b) => b[0].length - a[0].length);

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

  // Never run letter-by-letter transliteration on unknown English words;
  // if any untranslated Latin words remain, return the clean original English text.
  if (LATIN_WORD_RE.test(working)) {
    return input;
  }

  working = working.replace(/\uE000(\d+)\uE001/g, (_m, idxStr) => {
    const idx = Number(idxStr);
    return placeholders[idx] ?? '';
  });

  return working.replace(/\s{2,}/g, ' ').replace(/\s+([،.])/g, '$1').trim();
}

function translateArabicToEnglish(input: string): string {
  // Strip diacritics and normalize Arabic-Indic digits before lookup
  const normalized = toWesternDigits(input)
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/،/g, ',');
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

  // Never run letter-by-letter transliteration on unknown Arabic words;
  // if any Arabic script remains untranslated (e.g., full sentences/descriptions offline),
  // return the original text cleanly rather than garbled transliteration or mixed text.
  if (ARABIC_SCRIPT_RE.test(working)) {
    return input;
  }

  working = working.replace(/\uE000(\d+)\uE001/g, (_m, idxStr) => {
    const idx = Number(idxStr);
    return placeholders[idx] ?? '';
  });

  return working.replace(/\s{2,}/g, ' ').replace(/\s+([,.])/g, '$1').trim();
}

/**
 * Cleans up accidental letter-by-letter unit transliterations (e.g., "Kylw" -> "Kilo")
 * in product names without touching proper Emirati variety names.
 */
export function normalizeProductUnitTranslation(text: string, targetLang: 'en' | 'ar'): string {
  const trimmed = (text || '').trim();
  if (!trimmed || targetLang !== 'en') return trimmed;

  return trimmed
    .replace(/\b(?:ns|nisf)\s+k(?:y|i)l(?:w|o)\b/gi, 'Half Kilo')
    .replace(/\bk(?:y|i)l(?:w|oo)gh?ram\b/gi, 'kg')
    .replace(/\bk(?:y|i)lw\b/gi, 'Kilo')
    .replace(/\b(?:3lbh|albh|olba)\b/gi, 'Box')
    .replace(/\bsndwq\b/gi, 'Crate')
    .replace(/\bkys\b/gi, 'Bag')
    .replace(/\bdrzn\b/gi, 'Dozen')
    .replace(/\bghram\b/gi, 'g');
}

/**
 * Synchronous curated bilingual translator between English and Arabic.
 * Translates known Emirati varieties, heritage crafts, towns, and measurement/packaging units cleanly,
 * and returns the original text cleanly (never garbled letter-by-letter transliteration) when
 * full-sentence translation requires the server Gemini translation endpoint.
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
    return normalizeProductUnitTranslation(trimmed, 'en');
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
