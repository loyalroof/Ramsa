import type { CraftHeritageEnrichment, CraftId } from '../types';

export const CRAFT_HERITAGE_ENRICHMENT: Record<CraftId, CraftHeritageEnrichment> = {
  'al-sadu': {
    contextTitleEn: 'Desert Tent Architecture & Social Storytelling',
    contextTitleAr: 'عمارة بيت الشعر وسرد الحكايات في البادية',
    culturalContextEn:
      'In Al Dhafra, Al-Sadu textiles were never mere ornament—wide woven bands formed the wind-resistant dividing curtains (qata’a) inside Bedouin Bayt al-Sha’ar tents, saddle bags, and camel regalia. Working together beside the ground loom allowed mothers and daughters to pass down tribal motifs, seasonal poetry, and desert navigation symbols.',
    culturalContextAr:
      'في الظفرة لم يكن نسيج السدو للزينة فقط، بل كانت شرائطه العريضة تشكّل «القاطع» الذي يفصل أركان بيت الشعر ويصد الرياح، كما تُصنع منه الخروج وزينة الإبل. واجتماع الأمهات والبنات حول النول الأرضي كان مدرسة لحفظ النقوش والأشعار ورموز البادية.',
    keyTerms: [
      {
        termEn: 'Al-Maghzal',
        termAr: 'المغزل',
        meaningEn: 'Wooden drop spindle used to twist raw sheep wool into strong yarn',
        meaningAr: 'أداة خشبية تقليدية لبرم صوف الغنم وغزله خيوطًا متينة',
      },
      {
        termEn: 'Al-Shajarah & Al-Durs',
        termAr: 'الشجرة والضرس',
        meaningEn: 'Iconic diamond tree and serrated ridge motifs woven down the center',
        meaningAr: 'نقوش هندسية شهيرة تمثل شجرة الصحراء وقمم الرمال المتعاقبة',
      },
    ],
    quiz: [
      {
        id: 'al-sadu-q1',
        questionEn: 'Which natural botanical ingredients traditionally dye Al-Sadu wool crimson and warm brown in Liwa?',
        questionAr: 'ما المواد النباتية الطبيعية التي تُستخدم تقليديًا في صبغ خيوط السدو؟',
        options: [
          { id: 'a', labelEn: 'Pomegranate rind and henna', labelAr: 'قشر الرمان والحناء' },
          { id: 'b', labelEn: 'Cedar bark and sea salt', labelAr: 'لحاء الأرز وملح البحر' },
          { id: 'c', labelEn: 'Olive oil and frankincense', labelAr: 'زيت الزيتون واللبان' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Weavers traditionally prepare earthy reds and warm tones using dried pomegranate rind and henna leaves.',
        explanationAr: 'تستخلص الحرفيات الألوان الترابية والعنابية الدافئة من قشر الرمان المجفف وأوراق الحناء.',
      },
      {
        id: 'al-sadu-q2',
        questionEn: 'What tool is used to spin washed desert sheep wool before stretching it across the ground loom?',
        questionAr: 'ما الأداة التي يُغزل بها صوف الغنم قبل مدّه على النول الأرضي؟',
        options: [
          { id: 'a', labelEn: 'Al-Kajoohah', labelAr: 'الكاجوجة' },
          { id: 'b', labelEn: 'Al-Maghzal (drop spindle)', labelAr: 'المغزل الخشبي' },
          { id: 'c', labelEn: 'Al-Saif', labelAr: 'عود السيف' },
        ],
        correctOptionId: 'b',
        explanationEn: 'Raw washed wool is spun by hand with a wooden drop spindle called al-maghzal.',
        explanationAr: 'يُغزل الصوف المغسول يدويًا بواسطة المغزل الخشبي قبل شدّه على أوتاد النول.',
      },
    ],
  },
  khoos: {
    contextTitleEn: 'Zero-Waste Oasis Living from the Date Palm',
    contextTitleAr: 'الاستدامة الفطرية في واحات الظفرة',
    culturalContextEn:
      'Khoos basketry exemplifies Al Dhafra’s zero-waste oasis craft culture. After seasonal date pruning, tender inner fronds are harvested without harming the palm crown, dried in shade, and braided into breathable containers that protect fresh food and harvested dates from desert heat and dust.',
    culturalContextAr:
      'يجسّد سف الخوص ثقافة الاستدامة الأصيلة في واحات الظفرة؛ إذ تُقطف الخوصات الطرية من قلب النخلة بعد التشذيب دون إضرار بالنخلة، وتُضفر في أوانٍ مسامية تحفظ الطعام والرطب باردًا ونظيفًا بعيدًا عن حرارة الصحراء.',
    keyTerms: [
      {
        termEn: 'Al-Safeefah',
        termAr: 'السفيفة',
        meaningEn: 'Long braided palm-frond ribbon stitched into coils to form baskets and mats',
        meaningAr: 'شريط مضفور طويل من الخوص يُخاط حلزونيًا لصناعة السلال والسرود',
      },
      {
        termEn: 'Sarood & Mejabah',
        termAr: 'السرود والمجبة',
        meaningEn: 'Circular woven dining mat and conical dome cover for household food',
        meaningAr: 'فرش دائري لتقديم الطعام وغطاء مخروطي لحفظ المأكولات',
      },
    ],
    quiz: [
      {
        id: 'khoos-q1',
        questionEn: 'What is the continuous braided strip of palm frond called before it is coiled and stitched?',
        questionAr: 'ماذا يُسمى الشريط المضفور من سعف النخيل قبل لفه وخياطته؟',
        options: [
          { id: 'a', labelEn: 'Safeefah', labelAr: 'السفيفة' },
          { id: 'b', labelEn: 'Kharas', labelAr: 'الخرس' },
          { id: 'c', labelEn: 'Lifah', labelAr: 'الليفة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Fine soaked palm ribbons are braided into long strips called safeefah, then stitched into baskets and mats.',
        explanationAr: 'يُضفر الخوص المنقوع إلى شريط طويل يسمى «السفيفة» ثم يُخاط في سلال وسرود.',
      },
      {
        id: 'khoos-q2',
        questionEn: 'Which woven Khoos piece serves as a conical protective cover for household dishes?',
        questionAr: 'أي قطعة من الخوص تُستخدم غطاءً مخروطيًا لحماية الطعام في البيت الإماراتي؟',
        options: [
          { id: 'a', labelEn: 'Al-Menqala', labelAr: 'المنقلة' },
          { id: 'b', labelEn: 'Al-Mejabah', labelAr: 'المجبة' },
          { id: 'c', labelEn: 'Al-Mandoos', labelAr: 'المندوس' },
        ],
        correctOptionId: 'b',
        explanationEn: 'The conical mejaabah cover shields plates of dates and bread while letting warm air escape.',
        explanationAr: 'تغطي «المجبة» المخروطية أطباق التمر والطعام مع السماح بمرور الهواء بلطف.',
      },
    ],
  },
  'liwa-dates': {
    contextTitleEn: 'Sweet-Water Lenses Beneath the Crescent Dunes',
    contextTitleAr: 'عيون المياه العذبة تحت كثبان قوس ليوا',
    culturalContextEn:
      'Liwa’s sweeping 100-kilometer arc of oases rests atop natural freshwater aquifers trapped below towering Rub’ al Khali dunes. Families track the summer arrival of the Suhail star and distinct ripening stages—from crisp yellow bisr to honey-soft rutab and sun-cured tamr—before welcoming guests with Khalas and Dabbas harvests.',
    culturalContextAr:
      'يمتد قوس واحات ليوا فوق خزانات مياه جوفية عذبة أسفل كثبان الربع الخالي. وتتابع العائلات مواسم الصيف وطلوع سهيل ومراحل نضج الرطب من البسر إلى الرطب ثم التمر المجفف بعناية على الحصر لضيافة أهل الدار والزوار.',
    keyTerms: [
      {
        termEn: 'Tadbeer & Al-Khiraf',
        termAr: 'التدبير والخراف',
        meaningEn: 'Spring hand-pollination of palm blossoms and summer hand-harvesting of ripe fruit',
        meaningAr: 'تلقيح طلع النخل يدويًا في الربيع وقطف الرطب الناضج صيفًا',
      },
      {
        termEn: 'Khalas & Dabbas',
        termAr: 'الخلاص والدباس',
        meaningEn: 'Two signature Liwa date varieties prized for translucent amber sweetness',
        meaningAr: 'من أشهر أصناف تمور ليوا المعروفة بنعومتها ومذاقها العسلي الصافي',
      },
    ],
    quiz: [
      {
        id: 'liwa-dates-q1',
        questionEn: 'What sustains Liwa’s date palm groves amidst the towering sands of Al Dhafra?',
        questionAr: 'ما المصدر الطبيعي الذي يروي بساتين النخيل في واحة ليوا وسط الرمال؟',
        options: [
          { id: 'a', labelEn: 'Freshwater lenses beneath the dunes', labelAr: 'عيون ومخازن المياه العذبة تحت الكثبان' },
          { id: 'b', labelEn: 'Coastal mangrove tides', labelAr: 'مياه المد والجزر الساحلية' },
          { id: 'c', labelEn: 'Mountain snowmelt rivers', labelAr: 'أنهار ذوبان الجليد الجبلية' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Deep freshwater lenses beneath the crescent dunes nourish Liwa’s historic palm wells.',
        explanationAr: 'تستمد مزارع ليوا عذوبتها من خزانات المياه الجوفية العذبة تحت الكثبان.',
      },
      {
        id: 'liwa-dates-q2',
        questionEn: 'Which pair of Emirati date varieties are flagship harvests showcased in Liwa?',
        questionAr: 'ما الصنفان الأشهر من تمور واحة ليوا في الظفرة؟',
        options: [
          { id: 'a', labelEn: 'Khalas and Dabbas', labelAr: 'الخلاص والدباس' },
          { id: 'b', labelEn: 'Oud and Saffron', labelAr: 'العود والزعفران' },
          { id: 'c', labelEn: 'Al-Sheel and Al-Saif', labelAr: 'الشيل والسيف' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Khalas and Dabbas are cherished across the UAE for their clean honeyed flavor and tenderness.',
        explanationAr: 'يُعد تمر الخلاص والدباس من أفخر ما تجود به نخيل ليوا في دولة الإمارات.',
      },
    ],
  },
  kharas: {
    contextTitleEn: 'Desert Madbasa Rooms & Year-Round Nutrition',
    contextTitleAr: 'المدبسة التقليدية وحفظ الغذاء على مدار العام',
    culturalContextEn:
      'In traditional oasis homes, a stone-and-mud room called the madbasa featured ridged channels leading toward a sunken collection pot. Stacked woven date sacks pressed naturally under their own weight in warm summer air, turning surplus harvests into rich, mineral-dense dibs syrup stored in breathable terracotta Kharas jars.',
    culturalContextAr:
      'كانت «المدبسة» غرفة مبنية من الطين والحجر بأرضية محفورة بقنوات تصب في إناء عميق؛ حيث تتراص خصاف التمر فتتعصر بثقلها تحت دفء الصيف ليخرج دبس التمر الغني ويُحفظ التمر المكبوس في جرار الخرس الفخارية المسامية.',
    keyTerms: [
      {
        termEn: 'Al-Madbasa',
        termAr: 'المدبسة',
        meaningEn: 'Traditional ridged stone room where stacked dates press out pure dibs syrup',
        meaningAr: 'غرفة تراثية بقنوات حجرية يُرص فيها التمر لاستخلاص الدبس الصافي',
      },
      {
        termEn: 'Al-Kharas',
        termAr: 'الخرس',
        meaningEn: 'Unglazed wide-bellied clay jar that keeps cured dates cool and naturally preserved',
        meaningAr: 'جرة فخارية مسامية واسعة تحفظ التمر المكبوس باردًا طوال الشتاء',
      },
    ],
    quiz: [
      {
        id: 'kharas-q1',
        questionEn: 'Why were Kharas jars left unglazed on the outside for storing dates?',
        questionAr: 'لماذا تُصنع جرار الخرس من الفخار المسامي غير المطلي؟',
        options: [
          { id: 'a', labelEn: 'Porous clay breathes and keeps dates cool', labelAr: 'لأن الفخار المسامي يتنفس ويحفظ برودة التمر' },
          { id: 'b', labelEn: 'To melt sugar with direct fire', labelAr: 'لإذابة التمر على النار المباشرة' },
          { id: 'c', labelEn: 'To float on Gulf waters', labelAr: 'لتطفو على مياه الخليج' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Unglazed earthenware lets subtle airflow cool the interior naturally before modern refrigeration.',
        explanationAr: 'تسمح مسام الطين بتهوية لطيفة تحفظ برودة التمر وجودته دون الحاجة للتبريد الحديث.',
      },
      {
        id: 'kharas-q2',
        questionEn: 'What rich amber liquid flows from the base of a traditional madbasa pressing room?',
        questionAr: 'ما السائل الكهرماني الغني الذي يتجمع أسفل قنوات المدبسة التقليدية؟',
        options: [
          { id: 'a', labelEn: 'Rosewater', labelAr: 'ماء الورد' },
          { id: 'b', labelEn: 'Date syrup (Dibs)', labelAr: 'دبس التمر الصافي' },
          { id: 'c', labelEn: 'Roasted coffee oil', labelAr: 'زيت القهوة المحمصة' },
        ],
        correctOptionId: 'b',
        explanationEn: 'As stacked dates settle in the madbasa, pure dark amber date syrup (dibs) collects below.',
        explanationAr: 'مع ثقل أكياس التمر في المدبسة، ينساب الدبس الصافي عبر القنوات إلى الإناء السفلي.',
      },
    ],
  },
  dallah: {
    contextTitleEn: 'UNESCO-Recognized Majlis Gahwa Protocol',
    contextTitleAr: 'آداب القهوة العربية وسنع المجلس الإماراتي',
    culturalContextEn:
      'Recognized by UNESCO as Intangible Cultural Heritage, Arabic coffee (Gahwa) in Al Dhafra follows time-honored hospitality etiquette. Beans are lightly roasted to a golden hue, crushed with green cardamom, and strained through palm-fiber lifah inside a brass Dallah—poured with the right hand from eldest guest onward until the guest gently tilts the Finjan.',
    culturalContextAr:
      'تُعد القهوة العربية تراثًا إنسانيًا حيًا في اليونسكو، وتُحمص حبوبها تحميصًا خفيفًا ذهبيًا مع الهيل والزعفران وتُصفى بليف النخل داخل الدلة. وتُصب باليد اليمنى بدءًا من كبير المجلس، ولا يتوقف الصب إلا عندما يهز الضيف فنجانه بلطف.',
    keyTerms: [
      {
        termEn: 'Al-Lifah',
        termAr: 'الليفة',
        meaningEn: 'Natural date-palm trunk fiber placed inside the Dallah spout to filter coffee grounds',
        meaningAr: 'ليف جذع النخيل الذي يُوضع في مصب الدلة لتصفية القهوة والهيل',
      },
      {
        termEn: 'Finjan & Right-Hand Pour',
        termAr: 'الفنجان والسنع',
        meaningEn: 'Handleless cup poured a third full with the right hand as a mark of respect',
        meaningAr: 'فنجان يُصب ثلثه باليد اليمنى تعبيرًا عن الكرم والترحيب بالضيف',
      },
    ],
    quiz: [
      {
        id: 'dallah-q1',
        questionEn: 'What natural palm material is fitted inside the Dallah spout to strain cardamom and coffee grounds?',
        questionAr: 'ما المادة الطبيعية المستخلصة من النخلة لتصفية القهوة داخل مصب الدلة؟',
        options: [
          { id: 'a', labelEn: 'Palm-fiber Lifah', labelAr: 'ليف النخيل' },
          { id: 'b', labelEn: 'Cowrie shell', labelAr: 'صدفة المحار' },
          { id: 'c', labelEn: 'Teak sawdust', labelAr: 'نشارة خشب الساج' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Clean palm-trunk fiber (lifah) acts as a natural strainer inside the curved crescent spout.',
        explanationAr: 'تُوضع «الليفة» المستخلصة من جذع النخلة داخل مصب الدلة لتصفية القهوة والهيل.',
      },
      {
        id: 'dallah-q2',
        questionEn: 'How does a guest politely signal in the Emirati majlis that they have had enough Gahwa?',
        questionAr: 'كيف يعبّر الضيف في المجلس الإماراتي عن اكتفائه من القهوة بأدب؟',
        options: [
          { id: 'a', labelEn: 'By turning the cup upside down', labelAr: 'بقلب الفنجان على الصحن' },
          { id: 'b', labelEn: 'By gently tilting/shaking the Finjan side to side', labelAr: 'بهز الفنجان بلطف يمينًا ويسارًا' },
          { id: 'c', labelEn: 'By placing a date inside the cup', labelAr: 'بوضع تمرة داخل الفنجان' },
        ],
        correctOptionId: 'b',
        explanationEn: 'A gentle side-to-side shake of the Finjan politely tells the host that the guest is satisfied.',
        explanationAr: 'هز الفنجان بلطف هو الإشارة المتعارف عليها في السنع الإماراتي للاكتفاء من القهوة.',
      },
    ],
  },
  tallie: {
    contextTitleEn: 'Rhythmic Bobbin Lace for Celebratory Attire',
    contextTitleAr: 'إيقاع الكاجوجة في زينة الأزياء الإماراتية',
    culturalContextEn:
      'Tallie embroidery brings together six cotton or silk spools paired with metallic silver or gold khousah thread around a tilted dome cushion called the kajoohah. Women work in relaxed neighborhood courtyards, turning overlapping twists into radiant geometric borders for bridal thobes, Eid kandooras, and traditional sirwal cuffs.',
    culturalContextAr:
      'يجمع ضفر التلي ست بكرات من القطن أو الحرير مع خيوط الخوصة الفضية أو الذهبية المبرومة على وسادة الكاجوجة المقوّسة. وتجتمع النساء في الحوي والضحوية لإنتاج شرائط هندسية براقة تزيّن ثياب الأعراس والأعياد وأكمام الكنادير.',
    keyTerms: [
      {
        termEn: 'Al-Kajoohah',
        termAr: 'الكاجوجة',
        meaningEn: 'Metal-framed dome pillow that anchors the Tallie threads while bobbins cross',
        meaningAr: 'الوسادة المقوّسة ذات القاعدة المعدنية التي تُثبت عليها خيوط التلي أثناء الضفر',
      },
      {
        termEn: 'Al-Khousah',
        termAr: 'الخوصة',
        meaningEn: 'Flat shimmering metallic silver or gold ribbon thread braided down the center',
        meaningAr: 'الخيط المعدني الفضي أو الذهبي البراق الذي يتوسط ضفيرة التلي',
      },
    ],
    quiz: [
      {
        id: 'tallie-q1',
        questionEn: 'What is the cushioned metal-framed pillow stand used to braid Tallie called?',
        questionAr: 'ما اسم الوسادة ذات القاعدة المعدنية التي يُضفر عليها التلي الإماراتي؟',
        options: [
          { id: 'a', labelEn: 'Al-Kajoohah', labelAr: 'الكاجوجة' },
          { id: 'b', labelEn: 'Al-Mabkhara', labelAr: 'المبخرة' },
          { id: 'c', labelEn: 'Al-Madbasa', labelAr: 'المدبسة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'The domed kajoohah holds pinned threads taut as the artisan crosses wooden bobbins.',
        explanationAr: 'تُثبّت الخيوط على قبة «الكاجوجة» لتدور حولها البكرات بانتظام ودقة.',
      },
      {
        id: 'tallie-q2',
        questionEn: 'Which shimmering metallic thread gives Tallie its signature bright central gleam?',
        questionAr: 'ما الخيط المعدني الذي يمنح ضفيرة التلي بريقها الفضي أو الذهبي المميز؟',
        options: [
          { id: 'a', labelEn: 'Al-Khousah', labelAr: 'خيط الخوصة' },
          { id: 'b', labelEn: 'Al-Qarat', labelAr: 'القرظ' },
          { id: 'c', labelEn: 'Al-Lifah', labelAr: 'الليفة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Flat silver or gold khousah thread is braided between silk or cotton strands for festive brilliance.',
        explanationAr: 'يتوسط خيط الخوصة الفضي أو الذهبي خيوط الحرير والقطن ليضفي بريقًا احتفاليًا.',
      },
    ],
  },
  bukhoor: {
    contextTitleEn: 'Majlis Scenting & Hospitality Before Departure',
    contextTitleAr: 'تطييب المجلس وتوديع الضيوف بالدخون',
    culturalContextEn:
      'In Emirati households, scenting with Bukhoor marks both arrival and farewell. Families blend pulverized agarwood, musk, ambergris, and Taif rosewater into hand-rolled disks cured in sealed ceramic jars—then pass the clay mabkhara beneath garments and headpieces over glowing ghada wood embers.',
    culturalContextAr:
      'يمثل التطيب بالبخور والدخون في البيوت الإماراتية علامة الترحيب والوداع الكريم؛ حيث تُعجن دقة العود بالمسك والعنبر وماء الورد وتُعتّق في أوانٍ خزفية، ثم تُوضع على جمر الغضا في المبخرة الفخارية لتعطير المجلس والثياب.',
    keyTerms: [
      {
        termEn: 'Al-Mabkhara',
        termAr: 'المبخرة',
        meaningEn: 'Geometric fired-clay incense burner holding desert embers beneath a brass tray',
        meaningAr: 'إناء فخاري منقوش يوضع فيه جمر الغضا لحرق أقراص الدخون والعود',
      },
      {
        termEn: 'Dukhoon vs. Oud',
        termAr: 'الدخون والعود',
        meaningEn: 'Dukhoon blends powdered woods and floral oils; Oud uses pure resinous wood chips',
        meaningAr: 'الدخون أقراص ممزوجة بالعود والعطور، بينما العود رقائق خشب عطري خالص',
      },
    ],
    quiz: [
      {
        id: 'bukhoor-q1',
        questionEn: 'Which traditional desert wood embers are prized for warming Bukhoor slowly without harsh smoke?',
        questionAr: 'ما نوع الحطب الصحراوي المعروف بجمره الهادئ في تبخير الدخون؟',
        options: [
          { id: 'a', labelEn: 'Ghada desert wood embers', labelAr: 'جمر حطب الغضا' },
          { id: 'b', labelEn: 'Wet palm fronds', labelAr: 'سعف النخل الرطب' },
          { id: 'c', labelEn: 'Green acacia leaves', labelAr: 'أوراق السنط الخضراء' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Slow-burning ghada embers release clean, steady warmth that lets aromatic oils blossom gently.',
        explanationAr: 'يتميز جمر الغضا بصفائه وحرارته الهادئة التي تبرز عبق العود والعطور دون دخان حاد.',
      },
      {
        id: 'bukhoor-q2',
        questionEn: 'Why is handmade Emirati Bukhoor rested in cool ceramic jars before burning?',
        questionAr: 'لماذا يُحفظ الدخون المصنوع منزليًا في أوانٍ خزفية باردة لفترة قبل استخدامه؟',
        options: [
          { id: 'a', labelEn: 'So the oud wood and floral oils mature and fuse deeply', labelAr: 'لتتعتّق دقة العود وتتشرب الزيوت العطرية بعمق' },
          { id: 'b', labelEn: 'To turn the mixture into clay', labelAr: 'ليتحول الخليط إلى طين فخاري' },
          { id: 'c', labelEn: 'To remove all fragrance from the wood', labelAr: 'لإزالة الرائحة من الخشب' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Maturing in sealed ceramic vessels lets rosewater, musk, and oud infuse evenly.',
        explanationAr: 'التعتيق في الخزف يمكّن خشب العود من امتصاص المسك وماء الورد فتدوم رائحته طويلًا.',
      },
    ],
  },
  'al-burqa': {
    contextTitleEn: 'Indigo Craftsmanship, Comfort & Desert Glare Protection',
    contextTitleAr: 'حرفة النيلة وحماية العينين من وهج الصحراء',
    culturalContextEn:
      'Beyond its dignified cultural presence, the Emirati Al-Burqa served a practical desert purpose: shielding cheeks and eyelids from fierce sun glare and windblown Al Dhafra sand. Each artisan custom-sizes the cheek wings and carved wooden nose-bridge (al-saif) to fit comfortably while cowrie-shell burnishing seals the stiff indigo cloth.',
    culturalContextAr:
      'إلى جانب ما يرمز إليه البرقع الإماراتي من وقار وحشمة، أدى دورًا عمليًا مهمًا في حماية الوجه والعينين من وهج الشمس وسافي الرمال في الظفرة. وتفصله الحرفية بمقاسات دقيقة مع تثبيت عود السيف وصقل القماش بصدفة المحار.',
    keyTerms: [
      {
        termEn: 'Al-Sheel',
        termAr: 'قماش الشيل',
        meaningEn: 'Stiffened indigo-dyed cotton cloth burnished to a bronze-violet sheen',
        meaningAr: 'قماش قطني مصبوغ بالنيلة ومصقول حتى يكتسب بريقًا برونزيًا لامعًا',
      },
      {
        termEn: 'Al-Saif & Al-Shubuq',
        termAr: 'عود السيف والشبق',
        meaningEn: 'Slender central wooden spine and braided crimson side cords',
        meaningAr: 'العود الخشبي الوسطي الذي يشد البرقع مع الخيوط الجانبية الحمراء',
      },
    ],
    quiz: [
      {
        id: 'al-burqa-q1',
        questionEn: 'What natural tool is rubbed across indigo al-sheel cloth to create its metallic bronze sheen?',
        questionAr: 'ما الأداة الطبيعية التي يُصقل بها قماش الشيل ليأخذ لمعانه الذهبي البرونزي؟',
        options: [
          { id: 'a', labelEn: 'A smooth cowrie shell', labelAr: 'صدفة المحار الملساء' },
          { id: 'b', labelEn: 'A wooden spindle', labelAr: 'المغزل الخشبي' },
          { id: 'c', labelEn: 'Crushed charcoal', labelAr: 'الفحم المطحون' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Artisans hand-burnish the indigo cloth with a smooth cowrie shell until it gleams.',
        explanationAr: 'تصقل الحرفية قماش الشيل يدويًا بصدفة محار ملساء ليظهر بريقه المميز.',
      },
      {
        id: 'al-burqa-q2',
        questionEn: 'What is the slender vertical wooden spine placed down the center of the Emirati Burqa called?',
        questionAr: 'ماذا يُسمى العود الخشبي الرفيع المثبت في منتصف البرقع الإماراتي؟',
        options: [
          { id: 'a', labelEn: 'Al-Saif', labelAr: 'عود السيف' },
          { id: 'b', labelEn: 'Al-Safeefah', labelAr: 'السفيفة' },
          { id: 'c', labelEn: 'Al-Menqala', labelAr: 'المنقلة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'The carved wooden bridge called al-saif gives the Burqa structure and keeps it balanced comfortably.',
        explanationAr: 'يمنح «عود السيف» البرقع قوامه المتوازن ويبقيه ثابتًا ومريحًا على الوجه.',
      },
    ],
  },
  'al-qirba': {
    contextTitleEn: 'Natural Evaporative Cooling on Caravan Trails',
    contextTitleAr: 'تقنية التبريد الطبيعي في قوافل الصحراء',
    culturalContextEn:
      'Across long journeys between Ghayathi, Liwa wells, and coastal ports, Al-Qirba acted as an ingenious desert cooler. Tanning hides with pomegranate rinds and acacia pods preserved natural micro-pores in the leather—so microscopic moisture wicked outward and evaporated in dry desert air, chilling the water inside.',
    culturalContextAr:
      'في الترحال بين غياثي وآبار ليوا والسواحل، كانت القربة الجلدية تبرد الماء بذكاء فطري؛ فالدباغة الطبيعية بقشر الرمان والقرظ تحفظ مسام الجلد الدقيقة التي تسمح بتبخر قطرات طفيفة مع هواء الصحراء فتبرد الماء بالداخل.',
    keyTerms: [
      {
        termEn: 'Qarat & Rumman',
        termAr: 'القرظ وقشر الرمان',
        meaningEn: 'Acacia seed pods and dried pomegranate rinds used for chemical-free leather tanning',
        meaningAr: 'ثمار شجر القرظ وقشر الرمان المجفف لدباغة الجلود بطريقة طبيعية نظيفة',
      },
      {
        termEn: 'Evaporative Cooling',
        termAr: 'التبريد بالتبخر',
        meaningEn: 'Porous tanned hide lets faint surface moisture evaporate, naturally cooling well water',
        meaningAr: 'مسام الجلد المدبوغ تتنفس فيبرد الماء مع مرور نسيم الصحراء الجاف',
      },
    ],
    quiz: [
      {
        id: 'al-qirba-q1',
        questionEn: 'Which botanical duo is used in Al Dhafra to tan and preserve leather for Al-Qirba?',
        questionAr: 'ما المادتان النباتيتان المستخدمتان في دباغة جلد القربة في الظفرة؟',
        options: [
          { id: 'a', labelEn: 'Pomegranate rind and acacia pods (qarat)', labelAr: 'قشر الرمان وعيدان القرظ' },
          { id: 'b', labelEn: 'Saffron and rosewater', labelAr: 'الزعفران وماء الورد' },
          { id: 'c', labelEn: 'Date syrup and indigo', labelAr: 'الدبس والنيلة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Crushed pomegranate rind and desert acacia pods naturally cure and strengthen the leather hide.',
        explanationAr: 'يُدبغ الجلد طبيعيًا في أحواض حجرية بقشر الرمان والقرظ ليكون متينًا وصحيًا لحفظ الماء.',
      },
      {
        id: 'al-qirba-q2',
        questionEn: 'How does Al-Qirba keep drinking water noticeably cool during desert travel?',
        questionAr: 'كيف تحافظ القربة الجلدية على برودة الماء وسط حرارة الصحراء؟',
        options: [
          { id: 'a', labelEn: 'Tiny droplets evaporate gently through porous tanned leather', labelAr: 'بتبخر قطرات دقيقة عبر مسام الجلد المدبوغ في الهواء' },
          { id: 'b', labelEn: 'It is lined with hammered brass plates', labelAr: 'لأنها مبطنة بألواح النحاس' },
          { id: 'c', labelEn: 'It stays sealed airtight like glass', labelAr: 'لأنها تمنع مرور الهواء تمامًا مثل الزجاج' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Gentle evaporation across the outer surface of the porous leather cools the water inside.',
        explanationAr: 'تبخر الرطوبة الخفيفة على السطح الخارجي للجلد يسحب الحرارة ويبرد الماء داخل القربة.',
      },
    ],
  },
  falconry: {
    contextTitleEn: 'Partnership, Patience & Conservation in Al Dhafra',
    contextTitleAr: 'شراكة الصقار والطير وحماية الحياة الفطرية',
    culturalContextEn:
      'Inscribed by UNESCO and championed by the late Sheikh Zayed bin Sultan Al Nahyan, Emirati falconry blends desert skill with deep respect for wildlife conservation. Every piece of gear—the custom-fitted Al-Burqu’ hood and the thick woven Al-Menqala cuff—is crafted to keep the falcon calm, safe, and free from stress.',
    culturalContextAr:
      'تُعد الصقارة تراثًا عالميًا في اليونسكو وأوصى بها المغفور له الشيخ زايد بن سلطان آل نهيان طيب الله ثراه، وهي تجمع بين مهارة البادية والحفاظ على التوازن البيئي. وتُصنع كل أداة—من البرقع المريح إلى المنقلة المنسوجة—لراحة الطير وهدوئه.',
    keyTerms: [
      {
        termEn: 'Al-Burqu’',
        termAr: 'برقع الصقر',
        meaningEn: 'Custom-stitched soft leather hood with beak opening that keeps the falcon calm',
        meaningAr: 'غطاء جلدي طري ومخاط بدقة يهدئ الصقر دون ملامسة عينيه أو منقاره',
      },
      {
        termEn: 'Al-Menqala',
        termAr: 'المنقلة',
        meaningEn: 'Padded woven wool forearm guard protecting the falconer’s arm during perching',
        meaningAr: 'قطعة صوفية سميكة مبطنة يلبسها الصقار على ذراعه ليستقر عليها الطير بأمان',
      },
    ],
    quiz: [
      {
        id: 'falconry-q1',
        questionEn: 'What is the primary purpose of the hand-stitched leather Al-Burqu’ hood?',
        questionAr: 'ما الهدف الرئيسي من وضع البرقع الجلدي على رأس الصقر قبل المقناص؟',
        options: [
          { id: 'a', labelEn: 'To keep the falcon calm by shielding sudden visual distractions', labelAr: 'تهدئة الصقر وحمايته من التوتر والمشتتات البصرية' },
          { id: 'b', labelEn: 'To measure wind speed', labelAr: 'قياس سرعة الرياح في الصحراء' },
          { id: 'c', labelEn: 'To carry drinking water', labelAr: 'حمل ماء الشرب في الرحلة' },
        ],
        correctOptionId: 'a',
        explanationEn: 'A soft, custom-shaped Al-Burqu’ rests lightly over the head so the falcon stays tranquil.',
        explanationAr: 'يُفصّل البرقع من جلد طري ليهدئ الصقر ويحفظ سكينته دون ضغط على عينيه.',
      },
      {
        id: 'falconry-q2',
        questionEn: 'Which thick woven cuff protects the falconer’s forearm where the falcon perches?',
        questionAr: 'ما الأداة المنسوجة التي يرتديها الصقار على ساعده ليقف عليها الصقر؟',
        options: [
          { id: 'a', labelEn: 'Al-Menqala', labelAr: 'المنقلة' },
          { id: 'b', labelEn: 'Al-Qirba', labelAr: 'القربة' },
          { id: 'c', labelEn: 'Al-Sarood', labelAr: 'السرود' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Al-Menqala is a padded woven wool cuff that gives the falcon a steady, comfortable perch.',
        explanationAr: '«المنقلة» المبطنة بالصوف تحمي ساعد الصقار وتوفر موقفًا ثابتًا ومريحًا للطير.',
      },
    ],
  },
  mukhallat: {
    contextTitleEn: 'Pure Botanical Oils & Crystal Tolah Craft',
    contextTitleAr: 'فن الزيوت العطرية النقية في التولة الزجاجية',
    culturalContextEn:
      'Gulf perfumery evolved around concentrated oil attars rather than fleeting alcohol sprays. In Souq Al Attareen, master blenders test how resinous agarwood oil (dehn al oud), Taif rose, crimson saffron, and golden ambergris evolve slowly across hours on warm skin and woven cotton.',
    culturalContextAr:
      'تفرّد العطار الخليجي بصناعة المخلطات الزيتية المركّزة الخالية من الكحول، حيث يوازن العطار بدقة بين دهن العود المعتّق وورد الطايف والزعفران والعنبر لتتفاعل نفحاتها ببطء مع حرارة الجسم وتفوح بأناقة طوال اليوم.',
    keyTerms: [
      {
        termEn: 'Al-Tolah',
        termAr: 'التولة',
        meaningEn: 'Traditional faceted crystal phial and ~12ml unit of pure concentrated perfume oil',
        meaningAr: 'قنينة كريستال تقليدية ووحدة قياس تراثية للعطور الزيتية المركّزة',
      },
      {
        termEn: 'Dehn Al Oud',
        termAr: 'دهن العود',
        meaningEn: 'Distilled aged agarwood oil anchoring Emirati Mukhallat blends',
        meaningAr: 'زيت العود المقطّر المعتّق الذي يشكل القاعدة الأصيلة للمخلطات الإماراتية',
      },
    ],
    quiz: [
      {
        id: 'mukhallat-q1',
        questionEn: 'What distinguishes authentic Emirati Mukhallat from modern alcohol-based perfumes?',
        questionAr: 'بم يتميز المخلط الإماراتي الأصيل عن العطور الحديثة المعتمدة على الكحول؟',
        options: [
          { id: 'a', labelEn: 'It is a concentrated blend of pure botanical oils that warms with skin', labelAr: 'هو مزيج زيتي نقي مركّز يتفاعل ويدوم طويلًا مع دفء الجسم' },
          { id: 'b', labelEn: 'It is burned over ghada embers', labelAr: 'يُحرق فوق جمر الغضا' },
          { id: 'c', labelEn: 'It is woven on a loom', labelAr: 'يُنسج على النول' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Oil-based Mukhallat blends pure oud, rose, saffron, and ambergris without alcohol.',
        explanationAr: 'يعتمد المخلط الإماراتي على الزيوت العطرية النقية مثل دهن العود والورد والزعفران دون كحول.',
      },
      {
        id: 'mukhallat-q2',
        questionEn: 'What is the traditional crystal bottle and classic oil measure used by Gulf perfumers?',
        questionAr: 'ما اسم القنينة التقليدية ووحدة القياس الشهيرة لبيع دهن العود والمخلط؟',
        options: [
          { id: 'a', labelEn: 'Al-Tolah', labelAr: 'التولة' },
          { id: 'b', labelEn: 'Al-Kharas', labelAr: 'الخرس' },
          { id: 'c', labelEn: 'Al-Maghzal', labelAr: 'المغزل' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Perfumers measure and present pure Mukhallat in faceted glass tolah bottles.',
        explanationAr: 'يُحفظ المخلط ويُقدّم تقليديًا في «التولة» الزجاجية ذات الغطاء الممشوق.',
      },
    ],
  },
  'al-mandoos': {
    contextTitleEn: 'Maritime Joinery & Family Dowry Heirlooms',
    contextTitleAr: 'نجارة السواحل وحفظ نفائس العائلة',
    culturalContextEn:
      'Born at the crossroads of Arabian Gulf dhow carpentry and oasis households, the Al-Mandoos chest used naturally aromatic teak and cedar planks that repelled insects and protected silk dresses, jewelry, and deeds. Pierced brass plates and rows of domed studs reinforced the corners so a family chest could endure for generations.',
    culturalContextAr:
      'يجمع المندوس الإماراتي بين مهارة نجارة السفن الساحلية وحياة الواحات؛ إذ يُصنع من خشب الساج والأرز العطري المقاوم للحشرات لحفظ ثياب الزفاف والحلي والوثائق، وتُثبّت زواياه بشرائح النحاس المنقوشة والمسامير القبابية ليدوم عبر الأجيال.',
    keyTerms: [
      {
        termEn: 'Saj & Cedar Wood',
        termAr: 'خشب الساج والأرز',
        meaningEn: 'Naturally aromatic hardwoods prized for moisture resilience and pest protection',
        meaningAr: 'أخشاب عطرية صلبة تحفظ المنسوجات والمجوهرات من الرطوبة والحشرات',
      },
      {
        termEn: 'Domed Brass Studs',
        termAr: 'المسامير القبابية النحاسية',
        meaningEn: 'Hand-hammered brass rivets reinforcing chest joints in geometric patterns',
        meaningAr: 'مسامير نحاسية بارزة تُدق يدويًا في صفوف هندسية لتقوية زوايا المندوس',
      },
    ],
    quiz: [
      {
        id: 'al-mandoos-q1',
        questionEn: 'Why were Al-Mandoos chests traditionally built from seasoned teak or cedar wood?',
        questionAr: 'لماذا كان يُصنع المندوس الإماراتي تقليديًا من خشب الساج أو الأرز المعتّق؟',
        options: [
          { id: 'a', labelEn: 'Their natural aroma and density help protect heirlooms and fabrics', labelAr: 'لصلابته ورائحته العطرية التي تحفظ الثياب والنفائس من الآفات' },
          { id: 'b', labelEn: 'Because the wood dissolves in water', labelAr: 'لأن الخشب يذوب في الماء' },
          { id: 'c', labelEn: 'To weave palm baskets inside', labelAr: 'لنسج سلال الخوص بداخله' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Seasoned teak and cedar resist humidity and naturally safeguard fine garments and keepsakes.',
        explanationAr: 'يقاوم خشب الساج والأرز الرطوبة وتساعد زيوته الطبيعية على حفظ الأقمشة والذكريات.',
      },
      {
        id: 'al-mandoos-q2',
        questionEn: 'Which metalwork details strengthen the corners and decorate the front of an Al-Mandoos chest?',
        questionAr: 'ما الزخارف المعدنية التي تقوّي زوايا المندوس وتزيّن واجهته؟',
        options: [
          { id: 'a', labelEn: 'Pierced brass strips and domed brass studs', labelAr: 'شرائط النحاس المنقوشة والمسامير القبابية' },
          { id: 'b', labelEn: 'Indigo cotton cords', labelAr: 'خيوط النيلة القطنية' },
          { id: 'c', labelEn: 'Dried palm-fiber lifah', labelAr: 'ليف النخيل المجفف' },
        ],
        correctOptionId: 'a',
        explanationEn: 'Joiners clad the chest in pierced brass bands fastened with hand-hammered domed studs.',
        explanationAr: 'تُثبّت شرائط النحاس المزخرفة بصفوف من المسامير القبابية المطروقة يدويًا.',
      },
    ],
  },
};
