import type {
  BusinessCategory,
  CraftId,
  CraftStory,
  RegionalDestination,
  WoolThread,
} from '../types';

export const HERO_IMAGE_URL = '/src/assets/images/hero_emirati_niqab_weaver_1796118886134.jpg';

export const WOOL_THREADS: Record<string, WoolThread> = {
  crimson: {
    id: 'crimson',
    name: 'Sadu Crimson',
    arabicName: 'أحمر السدو',
    hex: '#7A1C24',
    darkHex: '#C95E68',
    textOnSwatch: '#FFFFFF',
    meaning: 'Dyed desert crimson representing warmth, hospitality, and the family tent.',
  },
  black: {
    id: 'black',
    name: 'Desert Black',
    arabicName: 'أسود الصوف',
    hex: '#1C1917',
    darkHex: '#131B24',
    textOnSwatch: '#F4F1EA',
    meaning: 'Natural dark camel and goat hair grounding the geometric spine of the weave.',
  },
  white: {
    id: 'white',
    name: 'Alabaster Wool',
    arabicName: 'أبيض طبيعي',
    hex: '#F4F1EA',
    darkHex: '#EDEAE4',
    textOnSwatch: '#1C1917',
    meaning: 'Unbleached sheep fleece bringing crisp contrast to diamonds and ridges.',
  },
  terracotta: {
    id: 'terracotta',
    name: 'Liwa Terracotta',
    arabicName: 'طين ليوا',
    hex: '#A64B2A',
    darkHex: '#C87654',
    textOnSwatch: '#FFFFFF',
    meaning: 'Sun-baked dune ochre inspired by the tall red sands surrounding Liwa Oasis.',
  },
};

export const PALM_LORE: { titleEn: string; titleAr: string; bodyEn: string; bodyAr: string }[] = [
  {
    titleEn: 'Tadbeer — Seasonal Palm Care',
    titleAr: 'التدبير — رعاية النخيل الموسمية',
    bodyEn:
      'Every spring in Liwa, families climb the palm crown to pollinate female blossoms by hand so summer Khalas and Dabbas clusters ripen evenly in the warm desert breeze.',
    bodyAr:
      'في كل ربيع بليوا، يعتني أهالي المزارع بتلقيح النخيل يدويًا لتنضج عذوق الخلاص والدباس في نسيم الصيف الدافئ.',
  },
  {
    titleEn: 'Arish — Living Palm Architecture',
    titleAr: 'العريش — عمارة سعف النخيل',
    bodyEn:
      'Bound date-palm fronds (jireed) form shaded summer courtyards that let cooling breezes pass through while sheltering family looms and clay Kharas jars from midday sun.',
    bodyAr:
      'تُبنى بيوت العريش من جريد النخل لتسمح بمرور النسيم العليل وتظلّل أنوال السدو وجرار الخرس الفخارية.',
  },
  {
    titleEn: 'Al-Nakhla — The Generous Tree',
    titleAr: 'النخلة — الشجرة المباركة',
    bodyEn:
      'From sweet dates and dark dibs syrup to braided Khoos baskets and lifah coffee filters, every single part of the Liwa palm sustains the household.',
    bodyAr:
      'من التمر اللذيذ والدبس الغني إلى سلال الخوص ومصافي القهوة من الليف، كل جزء في نخلة ليوا ينبض بالخير والبركة.',
  },
];

export { CRAFT_STORIES, CRAFT_LIST } from './craftStoriesData';
export { CRAFT_HERITAGE_ENRICHMENT } from './craftHeritageEnrichment';

export const REGIONAL_DESTINATIONS: RegionalDestination[] = [
  {
    id: 'al-dhafra-fort',
    title: 'Al Dhafra Fort & Interactive Museum',
    arabicTitle: 'حصن الظفرة والمتحف التفاعلي',
    regionTag: 'Desert Gateway · Family Heritage & Galleries',
    regionTagAr: 'بوابة الصحراء · التراث العائلي والمعارض',
    distanceFromLiwa: '45 km from Mezaira’a',
    distanceFromLiwaAr: '٤٥ كم من مزيرعة',
    driveDuration: '~35 min drive',
    driveDurationAr: '~٣٥ دقيقة بالسيارة',
    mapsQuery: 'Al Dhafra Fort, Al Dhafra, Abu Dhabi, UAE',
    description:
      'Explore a traditional mudbrick desert fort featuring 10 interactive English and Arabic galleries on Al Dhafra’s history, sunlit courtyard arches, and panoramic upper watchtower views.',
    descriptionAr:
      'استكشف حصنًا صحراويًا تقليديًا من الطين يضم ١٠ معارض تفاعلية بالعربية والإنجليزية حول تاريخ الظفرة، مع عقود الساحة المظلّلة وإطلالات أبراج المراقبة.',
    familyHighlight: '10 interactive bilingual galleries, sunlit courtyard arches & upper watchtower views',
    familyHighlightAr: '١٠ معارض تفاعلية ثنائية اللغة، عقود الساحة وإطلالات برج المراقبة',
    imageUrl: '/src/assets/images/dest_fort_empty_1796657380113.jpg',
    mapX: 655,
    mapY: 130,
    mapRegionType: 'desert',
  },
  {
    id: 'madinat-zayed-souq',
    title: 'Madinat Zayed Traditional Souq',
    arabicTitle: 'سوق مدينة زايد التراثي',
    regionTag: 'Central Al Dhafra · Living Crafts & Artisan Courtyards',
    regionTagAr: 'قلب الظفرة · الحرف الحية وساحات الأسر المنتجة',
    distanceFromLiwa: '55 km north of Liwa',
    distanceFromLiwaAr: '٥٥ كم شمال ليوا',
    driveDuration: '~40 min drive',
    driveDurationAr: '~٤٠ دقيقة بالسيارة',
    mapsQuery: 'Madinat Zayed Traditional Souq, Al Dhafra, Abu Dhabi, UAE',
    description:
      'Discover shaded market arches and palm-frond canopies at the heart of Al Dhafra showcasing geometric Al-Sadu wool textiles, Khoos palm baskets, brass dallah pots, Tallie trim, and bukhoor burners.',
    descriptionAr:
      'تعرّف إلى عقود السوق التراثية المظلّلة بسعف النخيل في قلب الظفرة حيث تتجلّى منسوجات السدو وسلال الخوص ودلال القهوة النحاسية والتلي ومباخر البخور.',
    familyHighlight: 'Traditional arches, Al-Sadu textiles, Khoos baskets, brass dallah & bukhoor crafts',
    familyHighlightAr: 'العقود التراثية، نسيج السدو، سلال الخوص، الدلة النحاسية والبخور',
    imageUrl: '/src/assets/images/dest_souq_crafts_empty_1796657382072.jpg',
    mapX: 540,
    mapY: 178,
    mapRegionType: 'oasis',
  },
  {
    id: 'liwa-date-farms',
    title: 'Liwa Oasis & Historic Forts',
    arabicTitle: 'واحة ليوا والحصون التاريخية',
    regionTag: 'Mezaira’a · Date Groves & Desert Watchtowers',
    regionTagAr: 'مزيرعة · مزارع النخيل وأبراج الصحراء',
    distanceFromLiwa: '12 km from Traditional Souq',
    distanceFromLiwaAr: '١٢ كم من السوق التراثي',
    driveDuration: '~15 min drive',
    driveDurationAr: '~١٥ دقيقة بالسيارة',
    mapsQuery: 'Mezairaa Fort and Liwa Oasis Date Farms, Al Dhafra, UAE',
    description:
      'Wander through lush green date palm groves, traditional falaj water channels, restored mudbrick forts, and golden sand dunes alongside Khoos palm-frond weaving heritage.',
    descriptionAr:
      'تجوّل بين بساتين النخيل الوارفة وقنوات الفلج التقليدية والحصون الطينية المرمّمة والكثبان الذهبية إلى جانب تراث سف الخوص الأصيل.',
    familyHighlight: 'Shaded date groves, falaj water channels, mudbrick forts & Khoos palm weaving',
    familyHighlightAr: 'مزارع النخيل المظلّلة، قنوات الفلج، الحصون الطينية وسف الخوص',
    imageUrl: '/src/assets/images/dest_liwa_empty_1796657380609.jpg',
    mapX: 420,
    mapY: 252,
    mapRegionType: 'oasis',
  },
  {
    id: 'moreeb-dune',
    title: 'Moreeb Dune & Empty Quarter Stargazing',
    arabicTitle: 'تل مرعب وتأمل نجوم الربع الخالي',
    regionTag: 'South of Liwa · Towering Dunes & Family Picnics',
    regionTagAr: 'جنوب ليوا · كثبان شاهقة ونزهات عائلية',
    distanceFromLiwa: '38 km south of Mezaira’a',
    distanceFromLiwaAr: '٣٨ كم جنوب مزيرعة',
    driveDuration: '~35 min drive',
    driveDurationAr: '~٣٥ دقيقة بالسيارة',
    mapsQuery: 'Tal Moreeb Dune, Liwa, Al Dhafra, UAE',
    description:
      'Behold the sweeping, untouched golden sand dune ridges of Tel Moreeb rising above the Rub’ al Khali—an unforgettable landscape for tranquil family picnics and clear dark-sky stargazing.',
    descriptionAr:
      'تأمّل قمم الكثبان الرملية الذهبية الممتدة في تل مرعب بالربع الخالي؛ مشهد صحراوي خالص يجمع بين النزهات العائلية الهادئة وتأمل النجوم في السماء الصافية.',
    familyHighlight: 'Untouched golden dune ridges, tranquil desert vistas & dark-sky stargazing',
    familyHighlightAr: 'كثبان ذهبية صافية، إطلالات صحراوية هادئة وتأمل النجوم ليلًا',
    imageUrl: '/src/assets/images/dest_moreeb_empty_1796657382916.jpg',
    mapX: 465,
    mapY: 326,
    mapRegionType: 'desert',
  },
  {
    id: 'al-mirfa',
    title: 'Al Mugheirah Bay & Mangrove Boardwalks',
    arabicTitle: 'خليج المغيرة وممرات أشجار القرم',
    regionTag: 'Al Mirfa Coast · Waterfront & Mangrove Trail',
    regionTagAr: 'ساحل المرفأ · الواجهة البحرية ومسار القرم',
    distanceFromLiwa: '118 km north of Liwa',
    distanceFromLiwaAr: '١١٨ كم شمال ليوا',
    driveDuration: '~1 hr 15 min drive',
    driveDurationAr: '~ساعة و١٥ دقيقة بالسيارة',
    mapsQuery: 'Al Mugheirah Bay, Al Mirfa, Al Dhafra, UAE',
    description:
      'Stroll a family-friendly wooden boardwalk winding through emerald mangrove waters, calm shorelines, and traditional wooden dhows moored along the peaceful Al Mirfa coast at sunset.',
    descriptionAr:
      'تنزّه على الممرات الخشبية وسط مياه القرم الخضراء والشواطئ الهادئة ومرافئ السفن الخشبية التقليدية الراسية عند الغروب على ساحل المرفأ.',
    familyHighlight: 'Wooden mangrove boardwalks, calm shorelines & sunset wooden dhow harbors',
    familyHighlightAr: 'ممرات القرم الخشبية، الشواطئ الهادئة وموانئ السفن التقليدية عند الغروب',
    imageUrl: '/src/assets/images/dest_mugheirah_boardwalk_1796657382369.jpg',
    mapX: 475,
    mapY: 92,
    mapRegionType: 'coast',
  },
  {
    id: 'sir-bani-yas',
    title: 'Sir Bani Yas Island Nature Reserve',
    arabicTitle: 'محمية جزيرة صير بني ياس الطبيعية',
    regionTag: 'Offshore Nature Sanctuary · Salt-Dome Hills & Mangroves',
    regionTagAr: 'محمية طبيعية بحرية · تلال الملح وأشجار القرم',
    distanceFromLiwa: '195 km northwest of Liwa',
    distanceFromLiwaAr: '١٩٥ كم شمال غرب ليوا',
    driveDuration: '~2 hr drive & ferry',
    driveDurationAr: '~ساعتان بالسيارة والعبارة',
    mapsQuery: 'Sir Bani Yas Island, Al Dhafra, Abu Dhabi, UAE',
    description:
      'Take a short ferry ride to a tranquil Arabian Gulf island sanctuary shaped by sculpted coastal salt-dome hills, turquoise shorelines, native ghaf trees, and green coastal mangroves.',
    descriptionAr:
      'رحلة بحرية قصيرة بالعبارة إلى جزيرة طبيعية هادئة تمتاز بتلال الملح المنحوتة وشواطئها الفيروزية وأشجار الغاف والقرم الساحلية.',
    familyHighlight: 'Turquoise Gulf shoreline, salt-dome hills, native ghaf trees & coastal flora',
    familyHighlightAr: 'شاطئ فيروزي هادئ، تلال الملح الطبيعية وأشجار الغاف والقرم',
    imageUrl: '/src/assets/images/dest_sir_bani_empty_1796657381156.jpg',
    mapX: 240,
    mapY: 112,
    mapRegionType: 'island',
  },
  {
    id: 'dalma-island',
    title: 'Dalma Island Historic Pearl Trail',
    arabicTitle: 'مسار اللؤلؤ التاريخي في جزيرة دلما',
    regionTag: 'Offshore Gulf Island · Maritime & Pearling Heritage',
    regionTagAr: 'جزيرة خليجية · تراث الغوص وصيد اللؤلؤ',
    distanceFromLiwa: '215 km northwest of Liwa',
    distanceFromLiwaAr: '٢١٥ كم شمال غرب ليوا',
    driveDuration: '~2 hr 15 min + ferry',
    driveDurationAr: '~ساعتان و١٥ دقيقة + عبارة',
    mapsQuery: 'Dalma Island Museum, Al Dhafra, Abu Dhabi, UAE',
    description:
      'Enjoy a scenic family ferry trip to one of the UAE’s oldest inhabited islands, featuring the historic coral-stone Al Meraikhi pearl merchant house, carved wooden doors, and calm Gulf waters.',
    descriptionAr:
      'رحلة بحرية عائلية بالعبارة إلى واحدة من أقدم الجزر المأهولة في الإمارات، حيث بيت المريخي المرجاني التاريخي والأبواب الخشبية المنقوشة ومياه الخليج الهادئة.',
    familyHighlight: 'Coral-stone Al Meraikhi House, carved wooden doors & maritime heritage',
    familyHighlightAr: 'بيت المريخي المرجاني، الأبواب الخشبية المنقوشة والتراث البحري',
    imageUrl: '/src/assets/images/dest_dalma_island_1796656741681.jpg',
    mapX: 150,
    mapY: 58,
    mapRegionType: 'island',
  },
];

export const INTEREST_OPTIONS = [
  { en: 'Seasonal Liwa Date Harvests', ar: 'مواسم حصاد تمور ليوا' },
  { en: 'Handmade Sadu, Khoos & Burqa', ar: 'مشغولات السدو والخوص والبرقع' },
  { en: 'Falconry, Qirba & Mandoos Woodwork', ar: 'أدوات الصقارة والقربة والمندوس' },
  { en: 'Mukhallat Oils & Bukhoor Makers', ar: 'صنّاع المخلطات والعود والبخور' },
] as const;

export const BUSINESS_CATEGORIES: BusinessCategory[] = [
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

export const AL_DHAFRA_TOWNS = [
  'Liwa Oasis',
  'Mezaira’a',
  'Madinat Zayed',
  'Al Mirfa',
  'Al Sila',
  'Ghayathi',
  'Delma Island',
] as const;

export const BUSINESS_CATEGORY_AR: Record<BusinessCategory, string> = {
  'Al-Sadu & Textiles': 'السدو والمنسوجات',
  'Dates & Date Pots': 'التمور وجرار الخرس',
  'Khoos Palm Craft': 'سف الخوص والسلال',
  'Tallie Embroidery': 'تطريز التلي',
  'Dallah & Majlis': 'الدلة والمجلس',
  'Bukhoor & Oud': 'البخور والعود',
  'Burqa & Leathercraft': 'البرقع والجلود',
  'Falconry & Desert Gear': 'الصقارة وعدّة البر',
  'Mandoos & Perfumery': 'المندوس والمخلطات',
};

export const AL_DHAFRA_TOWN_AR: Record<string, string> = {
  'Liwa Oasis': 'واحة ليوا',
  'Mezaira’a': 'مزيرعة',
  'Madinat Zayed': 'مدينة زايد',
  'Al Mirfa': 'المرفأ',
  'Al Sila': 'السلع',
  Ghayathi: 'غياثي',
  'Delma Island': 'جزيرة دلما',
};

export const CRAFT_BADGES: Record<
  CraftId,
  {
    craftId: CraftId;
    title: string;
    arabicTitle: string;
    subtitle: string;
    arabicSubtitle: string;
    description: string;
    arabicDescription: string;
    accentHex: string;
    darkAccentHex: string;
  }
> = {
  'al-sadu': {
    craftId: 'al-sadu',
    title: 'Master Sadu Weaver',
    arabicTitle: 'وسام حائك السدو الأصيل',
    subtitle: 'Ground-Loom Geometric Crest',
    arabicSubtitle: 'شعار الشجرة والضرس الهندسي',
    description: 'Wove both geometric wool bands and tightened the wooden reed on the ground loom.',
    arabicDescription: 'أتمّ نسج صفي السدو وشدّ المدراة الخشبية بدقة على النول الأرضي.',
    accentHex: '#7A1C24',
    darkAccentHex: '#E2858D',
  },
  khoos: {
    craftId: 'khoos',
    title: 'Liwa Palm Braider',
    arabicTitle: 'وسام ضافر خوص ليوا',
    subtitle: 'Concentric Sarood Seal',
    arabicSubtitle: 'ختم السرود الدائري',
    description: 'Soaked palm fronds, braided natural and dyed safeefah strips, and stitched the Sarood rim.',
    arabicDescription: 'نقع سعف النخيل وضفر السفيفة الملوّنة وخاط حافة السرود الدائرية.',
    accentHex: '#1E4632',
    darkAccentHex: '#7CD4A6',
  },
  'liwa-dates': {
    craftId: 'liwa-dates',
    title: 'Oasis Date Grader',
    arabicTitle: 'وسام فرّاز تمور ليوا',
    subtitle: 'Khalas · Dabbas · Fardh Harvest',
    arabicSubtitle: 'حصاد الخلاص والدباس والفرض',
    description: 'Categorized sun-ripened Khalas, Dabbas, and Fardh harvests into their proper Khoos baskets.',
    arabicDescription: 'فرز عذوق الخلاص والدباس والفرض بدقة في سلال الخوص المخصّصة.',
    accentHex: '#9C6631',
    darkAccentHex: '#D4A36A',
  },
  kharas: {
    craftId: 'kharas',
    title: 'Keeper of Kharas & Dibs',
    arabicTitle: 'وسام صانع الخرس والدبس',
    subtitle: 'Sun-Cured Pottery & Madbasa',
    arabicSubtitle: 'جرار الخرس وعسل المدبسة',
    description: 'Sun-dried Liwa dates, packed the clay Kharas jar, weighted the Madbasa, and drew pure dibs.',
    arabicDescription: 'جفّف التمر تحت الشمس ورصّه في جرة الخرس الفخارية واستخلص الدبس الصافي.',
    accentHex: '#A64B2A',
    darkAccentHex: '#D4A36A',
  },
  dallah: {
    craftId: 'dallah',
    title: 'Majlis Dallah Host',
    arabicTitle: 'وسام مضياف الدلة والقهوة',
    subtitle: 'Lifah Spout & Right-Hand Finjan',
    arabicSubtitle: 'مصبّ الليف وفنجان اليمين',
    description: 'Seated the palm lifah filter in the Dallah spout and poured cardamom gahwa with the right hand.',
    arabicDescription: 'ثبّت ليف النخل في مصبّ الدلة وصبّ القهوة باليد اليمنى بآداب المجلس.',
    accentHex: '#9C6631',
    darkAccentHex: '#D4A36A',
  },
  tallie: {
    craftId: 'tallie',
    title: 'Kajoohah Tallie Artisan',
    arabicTitle: 'وسام مبدع التلي والكاجوجة',
    subtitle: 'Metallic Silver & Crimson Braid',
    arabicSubtitle: 'ضفيرة الخوصة الفضية والحرير',
    description: 'Crossed wooden bobbins across the Kajoohah dome and stitched shimmering Tallie onto the sleeve.',
    arabicDescription: 'حرّك بكرات الكاجوجة بمهارة وطرّز شريط التلي اللامع على كمّ الكندورة.',
    accentHex: '#7A1C24',
    darkAccentHex: '#E2858D',
  },
  bukhoor: {
    craftId: 'bukhoor',
    title: 'Guardian of Majlis Bukhoor',
    arabicTitle: 'وسام صانع البخور والمبخرة',
    subtitle: 'Aged Oud, Rosewater & Mabkhara',
    arabicSubtitle: 'العود المعتّق وماء الورد والمبخرة',
    description: 'Measured the traditional recipe, kneaded and pressed discs, and scented the majlis over embers.',
    arabicDescription: 'وزن مكوّنات العود والورد بدقة وعجن الأقراص وطيّب المجلس على جمر المبخرة.',
    accentHex: '#1E4632',
    darkAccentHex: '#7CD4A6',
  },
  'al-burqa': {
    craftId: 'al-burqa',
    title: 'Master of Indigo Al-Burqa',
    arabicTitle: 'وسام صانع البرقع الإماراتي',
    subtitle: 'Al-Sheel Cloth · Saif Bridge · Cowrie Sheen',
    arabicSubtitle: 'الشيل المصقول وعود السيف والشبق',
    description: 'Cut the indigo al-sheel pattern, aligned the wooden saif bridge, tied al-shubuq cords, and burnished its metallic luster.',
    arabicDescription: 'فصّل قماش الشيل وثبّت عود السيف وربط خيوط الشبق وصقل البرقع بالصدفة.',
    accentHex: '#243252',
    darkAccentHex: '#9DB4E0',
  },
  'al-qirba': {
    craftId: 'al-qirba',
    title: 'Desert Qirba Tannery Keeper',
    arabicTitle: 'وسام دابغ وخائط القربة',
    subtitle: 'Botanical Cure · Watertight Seam',
    arabicSubtitle: 'الدباغة النباتية وخياطة الجلد',
    description: 'Cured desert hide with pomegranate rind and acacia bark, stitched watertight seams, and filled cool oasis water.',
    arabicDescription: 'دبغ الجلد بالرمان والقرظ وخاط القربة بإحكام وملأها بالماء العذب البارد.',
    accentHex: '#8C522B',
    darkAccentHex: '#D4A36A',
  },
  falconry: {
    craftId: 'falconry',
    title: 'Al Dhafra Falconry Crafter',
    arabicTitle: 'وسام صانع البرقع والمنقلة',
    subtitle: 'Molded Burqu’ Hood & Menqala Cuff',
    arabicSubtitle: 'برقع الصقر وضفائر المنقلة',
    description: 'Stitched the leather falcon hood, braided quick-release drawstrings, and wove the padded Al-Menqala arm cuff.',
    arabicDescription: 'خاط برقع الصقر وضفر أربطة الجلد ونسج منقلة الصقار الصوفية المبطّنة.',
    accentHex: '#7A1C24',
    darkAccentHex: '#E2858D',
  },
  mukhallat: {
    craftId: 'mukhallat',
    title: 'Souq Al Attareen Mukhallat Nose',
    arabicTitle: 'وسام مزّاج التولة والمخلط',
    subtitle: 'Aged Oud · Saffron · Damask Rose · Amber',
    arabicSubtitle: 'العود والزعفران والورد والعنبر',
    description: 'Measured pure drops of oud, rose, saffron, and ambergris into a crystal tolah bottle to craft a balanced heritage scent.',
    arabicDescription: 'وازن قطرات دهن العود والورد والزعفران والعنبر في التولة الزجاجية بدقّة.',
    accentHex: '#9C6631',
    darkAccentHex: '#D4A36A',
  },
  'al-mandoos': {
    craftId: 'al-mandoos',
    title: 'Master Mandoos Joiner',
    arabicTitle: 'وسام نجّار المندوس والنحاس',
    subtitle: 'Seasoned Cedar & Hammered Brass Studs',
    arabicSubtitle: 'خشب الساج والمسامير القبابية',
    description: 'Sanded seasoned cedar panels smooth, fitted geometric brass strips, and hammered every decorative stud flush.',
    arabicDescription: 'صقل ألواح الخشب وثبّت شرائط النحاس ودقّ المسامير القبابية بإتقان.',
    accentHex: '#A64B2A',
    darkAccentHex: '#D4A36A',
  },
};


