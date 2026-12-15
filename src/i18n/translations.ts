export type Lang = 'en' | 'ar';

export const UI_COPY: Record<
  Lang,
  {
    brandEn: string;
    brandAr: string;
    visitorTab: string;
    visitorTabShort: string;
    souqTab: string;
    souqTabShort: string;
    topSavedLabel: string;
    myRouteTab: string;
    myRouteTabShort: string;
    mySavedTitle: string;
    mySavedDesc: string;
    savedCraftsTitle: string;
    savedCraftsEmpty: string;
    saveCraftBtn: string;
    savedCraftBtn: string;
    openCraftStoryBtn: string;
    removeCraftBtn: string;
    listenStoryBtn: string;
    pauseStoryBtn: string;
    loadingVoiceBtn: string;
    myBadgesTab: string;
    myBadgesTabShort: string;
    youthTab: string;
    youthTabShort: string;
    dashboardTab: string;
    dashboardTabShort: string;
    myBadgesTitle: string;
    myBadgesDesc: string;
    headerKeepRamsa: string;
    headerKeepRamsaShort: string;
    headerPostFamilyBtn: string;
    headerPostFamilyBtnShort: string;
    headerScanBtn: string;
    headerScanBtnShort: string;
    headerMenuLabel: string;
    headerMenuCloseLabel: string;
    headerMoreShort: string;
    daytime: string;
    daytimeShort: string;
    nightMode: string;
    nightModeShort: string;
    muteLabel: string;
    unmuteLabel: string;
    heroOverline: string;
    heroSubline: string;
    heroTitle: string;
    heroArabicTag: string;
    heroDesc: string;
    scanBtn: string;
    keepRamsaQuickBtn: string;
    exploreNowQuickBtn: string;
    exploreCraftsLabel: string;
    openCraftPageHint: string;
    breezeBtnOn: string;
    breezeBtnOff: string;
    oasisWisdomTitle: string;
    tapPalmHint: string;
    backToFestival: string;
    switchTreasure: string;
    readyBoothOverline: string;
    readyBoothTitle: string;
    readyBoothDesc: string;
    previewBtn: string;
    exploreOverline: string;
    exploreTitle: string;
    exploreDesc: string;
    myRouteLabel: string;
    stopsSavedSingle: string;
    stopsSavedPlural: string;
    saveToRoute: string;
    savedToRoute: string;
    openInMaps: string;
    openFullRouteMaps: string;
    viewSavedRouteBtn: string;
    savedRouteDrawerTitle: string;
    savedRouteEmpty: string;
    startingPoint: string;
    removeStop: string;
    keepRamsaOverline: string;
    keepRamsaTitle: string;
    keepRamsaDesc: string;
    keepRamsaNote: string;
    fullName: string;
    contactLabel: string;
    interestsPrompt: string;
    submitConnect: string;
    submittingConnect: string;
    dashOverline: string;
    dashTitle: string;
    dashDesc: string;
    refreshBtn: string;
    backVisitorBtn: string;
    metricScans: string;
    metricRoutes: string;
    metricBusinesses: string;
    metricCraftViews: string;
    metricRamsaYouth: string;
    metricYouthTasksCompleted: string;
    craftBreakdownOverline: string;
    craftBreakdownTitle: string;
    savedStopsTitle: string;
    badgeEarnedTitle: string;
    resetActivity: string;
    scrollToPlay: string;
  }
> = {
  en: {
    brandEn: 'Ramsa',
    brandAr: 'رمسة',
    visitorTab: 'Visitor Experience',
    visitorTabShort: 'Visitor',
    souqTab: 'Al Dhafra Souq',
    souqTabShort: 'Souq',
    topSavedLabel: 'My Saved',
    myRouteTab: 'My Saved',
    myRouteTabShort: 'Saved',
    mySavedTitle: 'My Saved Keepsakes & Routes',
    mySavedDesc:
      'Your saved Al Dhafra crafts and custom Google Maps heritage route, gathered in one place.',
    savedCraftsTitle: 'My Saved Crafts',
    savedCraftsEmpty: 'No crafts saved yet',
    saveCraftBtn: 'Save Craft',
    savedCraftBtn: 'Saved Craft',
    openCraftStoryBtn: 'Open Craft & Game',
    removeCraftBtn: 'Remove',
    listenStoryBtn: "Listen to the Maker's Story",
    pauseStoryBtn: "Pause Maker's Story",
    loadingVoiceBtn: 'Loading Maker Audio...',
    myBadgesTab: 'Badges',
    myBadgesTabShort: 'Badges',
    youthTab: 'Ramsa Youth',
    youthTabShort: 'Youth',
    dashboardTab: 'Ramsa Insights',
    dashboardTabShort: 'Insights',
    myBadgesTitle: 'My Al Dhafra Heritage Badges',
    myBadgesDesc:
      'Each of the 12 Emirati Traditional Souq treasures awards its own distinct heritage badge when you complete its interactive workshop.',
    headerKeepRamsa: 'Keep the Ramsa Going',
    headerKeepRamsaShort: 'Keep the Ramsa Going',
    headerPostFamilyBtn: 'Post Your Family Business',
    headerPostFamilyBtnShort: 'Post Business',
    headerScanBtn: 'Scan Craft',
    headerScanBtnShort: 'Scan',
    headerMenuLabel: 'Open quick navigation menu',
    headerMenuCloseLabel: 'Close quick navigation menu',
    headerMoreShort: 'Menu',
    daytime: 'Liwa Morning',
    daytimeShort: 'Morning',
    nightMode: 'Al Dhafra Night',
    nightModeShort: 'Night',
    muteLabel: 'Mute tactile sounds',
    unmuteLabel: 'Unmute tactile sounds',
    heroOverline: 'AL DHAFRA SOUQS • UAE CULTURAL HERITAGE',
    heroSubline: 'TATWEER HACKATHON (EDITION 2) - COMMUNITY TRACK',
    heroTitle: 'Every Craft Has a Ramsa.',
    heroArabicTag: 'لكل حرفة في الظفرة رمسة وحكاية',
    heroDesc:
      'Welcome to Ramsa, your gateway to Al Dhafra’s living traditions. Explore authentic handicrafts, date groves, coastal pearl trails, and family heritage workshops across Liwa and the western oases.',
    scanBtn: 'Scan Craft or Product',
    keepRamsaQuickBtn: 'Keep the Ramsa Going',
    exploreNowQuickBtn: 'Explore Al Dhafra Now!',
    exploreCraftsLabel: 'Explore All 12 UAE Traditional Souq Treasures & Mini-Games',
    openCraftPageHint: 'Tap to open custom craft page & game →',
    breezeBtnOn: 'Oasis Breeze Active',
    breezeBtnOff: 'Feel Liwa Oasis Breeze',
    oasisWisdomTitle: 'Liwa Oasis Date Palm Lore',
    tapPalmHint: 'Tap palm fronds to reveal another oasis tradition',
    backToFestival: 'Back to Traditional Souq Home',
    switchTreasure: 'Explore Another Souq Treasure',
    readyBoothOverline: '12 INTERACTIVE HERITAGE PAGES',
    readyBoothTitle: 'Choose an Emirati treasure above or scan at a booth',
    readyBoothDesc:
      'Every treasure opens its own dedicated story page, maker audio recording, and bespoke craft mini-game—spanning weaving, date harvesting, leathercraft, falconry, perfumery, and wood joinery.',
    previewBtn: 'Open Al-Sadu Loom Page',
    exploreOverline: 'BEYOND THE TRADITIONAL SOUQ · AL DHAFRA',
    exploreTitle: 'Explore Al Dhafra',
    exploreDesc:
      'Trace Al Dhafra’s heritage trail across historic forts, date oasis groves, nature reserves, coastal boardwalks, and golden dunes—then save stops to launch turn-by-turn directions in Google Maps.',
    myRouteLabel: 'My Saved Dhafra Routes',
    stopsSavedSingle: 'stop saved',
    stopsSavedPlural: 'stops saved',
    saveToRoute: 'Save to My Dhafra Route',
    savedToRoute: 'Saved to My Dhafra Route',
    openInMaps: 'Open in Google Maps',
    openFullRouteMaps: 'Open Full Route in Google Maps',
    viewSavedRouteBtn: 'View My Saved',
    savedRouteDrawerTitle: 'Your Saved Al Dhafra Route',
    savedRouteEmpty:
      'No stops saved yet. Tap "Save to My Dhafra Route" on any destination below to build your Google Maps itinerary.',
    startingPoint: 'Start: Traditional Souq, Mezaira’a',
    removeStop: 'Remove',
    keepRamsaOverline: 'SELLER & COMMUNITY CONNECT · تواصل مستمر',
    keepRamsaTitle: 'Keep the Ramsa Going',
    keepRamsaDesc:
      'Souq stalls close at sunset, but Al Dhafra’s family looms and palm groves work year-round. Leave your details to receive seasonal updates directly from the makers you met at the Traditional Souq.',
    keepRamsaNote:
      'Direct family producer dispatches · Family-friendly seasonal harvests & craft gatherings',
    fullName: 'Full Name',
    contactLabel: 'Email or Phone Number',
    interestsPrompt: 'What would you like to hear about?',
    submitConnect: 'Keep the Ramsa Going',
    submittingConnect: 'Saving Connection...',
    dashOverline: 'RAMSA LIVE ACTIVITY · نشاط منصة رمسة',
    dashTitle: 'Ramsa Insights',
    dashDesc:
      'Live craft explorations, saved route stops, community signups, family footprint submissions, and certificate milestones happening across Ramsa.',
    refreshBtn: 'Refresh Live Feed',
    backVisitorBtn: 'Back to Visitor View',
    metricScans: 'Craft Scans',
    metricRoutes: 'Saved Route Stops',
    metricBusinesses: 'Family Businesses',
    metricCraftViews: 'Traditional Craft Views',
    metricRamsaYouth: 'Ramsa Youth',
    metricYouthTasksCompleted: 'Youth Tasks Completed',
    craftBreakdownOverline: 'CRAFT INTEREST BREAKDOWN',
    craftBreakdownTitle: 'Craft Views & Route Stops',
    savedStopsTitle: 'Saved Regional Route Stops',
    badgeEarnedTitle: 'Al Dhafra Heritage Explorer',
    resetActivity: 'Reset Craft Game',
    scrollToPlay: 'Scroll to Play',
  },
  ar: {
    brandEn: 'رمسة',
    brandAr: 'Ramsa',
    visitorTab: 'تجربة الزائر',
    visitorTabShort: 'الزائر',
    souqTab: 'سوق الظفرة',
    souqTabShort: 'سوق الظفرة',
    topSavedLabel: 'المحفوظات',
    myRouteTab: 'محفوظاتي',
    myRouteTabShort: 'محفوظاتي',
    mySavedTitle: 'محفوظاتي من الحرف والمسارات',
    mySavedDesc:
      'الحرف الإماراتية التي حفظتها مع محطات مسارك السياحي في الظفرة عبر خرائط جوجل في مكان واحد.',
    savedCraftsTitle: 'الحرف المحفوظة',
    savedCraftsEmpty: 'لم تحفظ أي حرفة بعد',
    saveCraftBtn: 'احفظ الحرفة',
    savedCraftBtn: 'حرفة محفوظة',
    openCraftStoryBtn: 'افتح الحرفة واللعبة',
    removeCraftBtn: 'إزالة',
    listenStoryBtn: 'استمع لقصة الحرفي',
    pauseStoryBtn: 'إيقاف قصة الحرفي',
    loadingVoiceBtn: 'جارٍ تحميل قصة الحرفي...',
    myBadgesTab: 'أوسمة',
    myBadgesTabShort: 'أوسمة',
    youthTab: 'شباب رمسة',
    youthTabShort: 'شباب',
    dashboardTab: 'رؤى رمسة',
    dashboardTabShort: 'رؤى',
    myBadgesTitle: 'أوسمتي التراثية في الظفرة',
    myBadgesDesc:
      'كل كنز من كنوز السوق التراثي الإماراتي الاثني عشر يمنحك وسامًا خاصًا عند إتمام ورشته التفاعلية.',
    headerKeepRamsa: 'واصل الرمسة',
    headerKeepRamsaShort: 'تواصل',
    headerPostFamilyBtn: 'أضف مشروع عائلتك',
    headerPostFamilyBtnShort: 'أضف مشروعك',
    headerScanBtn: 'امسح الحرفة',
    headerScanBtnShort: 'امسح',
    headerMenuLabel: 'فتح قائمة الإجراءات السريعة',
    headerMenuCloseLabel: 'إغلاق قائمة الإجراءات السريعة',
    headerMoreShort: 'القائمة',
    daytime: 'نهار ليوا',
    daytimeShort: 'نهار',
    nightMode: 'ليل الظفرة',
    nightModeShort: 'ليل',
    muteLabel: 'كتم الأصوات التفاعلية',
    unmuteLabel: 'تشغيل الأصوات التفاعلية',
    heroOverline: 'أسواق الظفرة • التراث الثقافي الإماراتي',
    heroSubline: 'هاكاثون تطوير (النسخة الثانية) - مسار المجتمع',
    heroTitle: 'لكل حرفة في الظفرة رمسة.',
    heroArabicTag: 'حكايات السدو والخوص والبرقع والمندوس من قلب الواحة',
    heroDesc:
      'مرحبًا بكم في منصة رمسة، بوابتكم لاستكشاف الحرف التراثية الأصيلة، ومزارع النخيل، ومسارات اللؤلؤ البحري، وورش الأسر المنتجة في واحة ليوا ومنطقة الظفرة.',
    scanBtn: 'امسح الحرفة أو المنتج',
    keepRamsaQuickBtn: 'واصل الرمسة وتواصل معنا',
    exploreNowQuickBtn: 'اكتشف الظفرة الآن!',
    exploreCraftsLabel: 'تصفح جميع كنوز السوق التراثي الإماراتي الـ ١٢ وألعابها التفاعلية',
    openCraftPageHint: 'اضغط لفتح صفحة الحرفة واللعبة ←',
    breezeBtnOn: 'نسيم الواحة نشط',
    breezeBtnOff: 'حرّك نسيم نخيل ليوا',
    oasisWisdomTitle: 'من تراث نخيل واحة ليوا',
    tapPalmHint: 'اضغط على سعف النخيل لاكتشاف حكمة جديدة من الواحة',
    backToFestival: 'العودة إلى السوق التراثي',
    switchTreasure: 'اكتشف كنزًا آخر من السوق التراثي',
    readyBoothOverline: '١٢ صفحة تراثية تفاعلية',
    readyBoothTitle: 'اختر كنزًا إماراتيًا أعلاه أو امسح المنتج',
    readyBoothDesc:
      'كل حرفة تفتح صفحتها الخاصة مع الراوي الصوتي ولعبتها التفاعلية الفريدة؛ من النسيج والدباغة والصقارة إلى مزج العطور وتطريق نحاس المندوس.',
    previewBtn: 'افتح صفحة نسيج السدو',
    exploreOverline: 'ما بعد السوق التراثي · منطقة الظفرة',
    exploreTitle: 'اكتشف منطقة الظفرة',
    exploreDesc:
      'استكشف مسار تراث الظفرة بين الحصون التاريخية ومزارع النخيل والمحميات الطبيعية وممرات القرم والكثبان الذهبية، واحفظ وجهاتك لفتحها مباشرة في خرائط جوجل.',
    myRouteLabel: 'مساري المحفوظ في الظفرة',
    stopsSavedSingle: 'محطة محفوظة',
    stopsSavedPlural: 'محطات محفوظة',
    saveToRoute: 'احفظ في مسار الظفرة',
    savedToRoute: 'تم الحفظ في المسار',
    openInMaps: 'افتح في خرائط جوجل',
    openFullRouteMaps: 'افتح المسار الكامل في خرائط جوجل',
    viewSavedRouteBtn: 'عرض محفوظاتي',
    savedRouteDrawerTitle: 'مسارك المحفوظ في الظفرة',
    savedRouteEmpty:
      'لم تحفظ أي محطة بعد. اضغط على «احفظ في مسار الظفرة» في أي وجهة لبناء رحلتك عبر خرائط جوجل.',
    startingPoint: 'نقطة البداية: السوق التراثي، مزيرعة',
    removeStop: 'إزالة',
    keepRamsaOverline: 'التواصل المستمر مع الأسر المنتجة',
    keepRamsaTitle: 'واصل الرمسة بعد السوق التراثي',
    keepRamsaDesc:
      'تُغلق أجنحة السوق التراثي عند الغروب، لكن أنوال الأسر ومزارع النخيل في الظفرة تعمل طوال العام. اترك بياناتك لتصلك أخبار مواسم الحصاد والحرف مباشرة.',
    keepRamsaNote: 'تواصل مباشر مع الأسر المنتجة · مواسم التمور والزيارات العائلية',
    fullName: 'الاسم الكامل',
    contactLabel: 'البريد الإلكتروني أو رقم الهاتف',
    interestsPrompt: 'ما الذي يهمك متابعته؟',
    submitConnect: 'واصل الرمسة',
    submittingConnect: 'جارٍ الحفظ...',
    dashOverline: 'RAMSA LIVE ACTIVITY · نشاط منصة رمسة',
    dashTitle: 'رؤى رمسة',
    dashDesc:
      'متابعة حية لاستكشاف الحرف، ومحطات المسارات المحفوظة، وتفاعلات الزوار والمجتمع، ومشاركات الأسر المنتجة، وإنجازات الشهادات على منصة رمسة.',
    refreshBtn: 'تحديث البيانات',
    backVisitorBtn: 'العودة لتجربة الزائر',
    metricScans: 'عمليات مسح الحرف',
    metricRoutes: 'محطات المسار المحفوظة',
    metricBusinesses: 'مشاريع الأسر',
    metricCraftViews: 'مشاهدات الحرف التقليدية',
    metricRamsaYouth: 'شباب رمسة',
    metricYouthTasksCompleted: 'مهام الشباب المكتملة',
    craftBreakdownOverline: 'توزيع الاهتمام بالحرف',
    craftBreakdownTitle: 'مشاهدات الحرف والمسارات',
    savedStopsTitle: 'الوجهات المحفوظة في الظفرة',
    badgeEarnedTitle: 'مستكشف تراث الظفرة',
    resetActivity: 'إعادة اللعبة',
    scrollToPlay: 'مرر للأسفل للعب',
  },
};
