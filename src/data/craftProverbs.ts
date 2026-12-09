import type { CraftId } from '../types';
import { CRAFT_STORIES } from './craftStoriesData';

export interface PostcardProverb {
  id: string;
  en: string;
  ar: string;
}

export const CRAFT_POSTCARD_PROVERBS: Record<CraftId, PostcardProverb[]> = {
  'al-sadu': [
    {
      id: 'al-sadu-1',
      en: CRAFT_STORIES['al-sadu'].heritageQuote,
      ar: CRAFT_STORIES['al-sadu'].heritageQuoteAr,
    },
    {
      id: 'al-sadu-2',
      en: 'A house woven together with patience and family warmth stands strong through every desert wind.',
      ar: 'البيت المنسوج بالصبر والمودة يظل ثابتاً أمام كل ريح.',
    },
    {
      id: 'al-sadu-3',
      en: 'Every thread on the ground loom carries a blessing from elders to the generation that follows.',
      ar: 'كل خيط على نول السدو يحمل بركة الكبار لمن يأتي بعدهم.',
    },
  ],
  khoos: [
    {
      id: 'khoos-1',
      en: CRAFT_STORIES.khoos.heritageQuote,
      ar: CRAFT_STORIES.khoos.heritageQuoteAr,
    },
    {
      id: 'khoos-2',
      en: 'Joined palm fronds hold together tightly—just as a family thrives when every hand helps.',
      ar: 'خوص النخل يشد بعضه بعضاً، مثل الأهل يوم تتكاتف قلوبهم.',
    },
    {
      id: 'khoos-3',
      en: 'In Liwa courtyards, the simplest palm leaf becomes a vessel of generosity and care.',
      ar: 'في حوي ليوا، تصير سعفة النخل البسيطة وعاءً للكرم والبركة.',
    },
  ],
  'liwa-dates': [
    {
      id: 'liwa-dates-1',
      en: CRAFT_STORIES['liwa-dates'].heritageQuote,
      ar: CRAFT_STORIES['liwa-dates'].heritageQuoteAr,
    },
    {
      id: 'liwa-dates-2',
      en: 'Deep roots in Liwa sand yield the sweetest Khalas—honor your roots and cherish your family.',
      ar: 'العرق الأصيل في رمل ليوا يطرح أطيب الخلاص؛ من حفظ أصله طاب ثمره.',
    },
    {
      id: 'liwa-dates-3',
      en: 'Share the harvest first with parents and elders, and abundance stays in the home.',
      ar: 'أول الخير للوالدين والكبار، وبه تدوم البركة في الدار.',
    },
  ],
  kharas: [
    {
      id: 'kharas-1',
      en: CRAFT_STORIES.kharas.heritageQuote,
      ar: CRAFT_STORIES.kharas.heritageQuoteAr,
    },
    {
      id: 'kharas-2',
      en: 'Goodness stored with care in earthen clay sweetens with time, just like family memories.',
      ar: 'الخير المحفوظ بصفاء النية يزداد حلاوة مع السنين مثل ذكريات الأهل.',
    },
    {
      id: 'kharas-3',
      en: 'From humble oasis clay and patient hands flows pure amber dibs for the whole household.',
      ar: 'من طين الواحة والصبر الطويل يصفو الدبس ليفرح به كل من في البيت.',
    },
  ],
  dallah: [
    {
      id: 'dallah-1',
      en: CRAFT_STORIES.dallah.heritageQuote,
      ar: CRAFT_STORIES.dallah.heritageQuoteAr,
    },
    {
      id: 'dallah-2',
      en: 'Warmth in the majlis is measured not by size, but by the open heart beside the Dallah.',
      ar: 'دفء المجلس ليس بكبر مساحته، بل بسعة الصدر وطيب الترحيب عند الدلة.',
    },
    {
      id: 'dallah-3',
      en: 'A single Finjan shared with elders brings wisdom that no book can replace.',
      ar: 'فنجان قهوة بصحبة الكبار يساوي سنيناً من الحكمة والسنع.',
    },
  ],
  tallie: [
    {
      id: 'tallie-1',
      en: CRAFT_STORIES.tallie.heritageQuote,
      ar: CRAFT_STORIES.tallie.heritageQuoteAr,
    },
    {
      id: 'tallie-2',
      en: 'Careful stitches made in quiet hours shine brightest on days of family celebration.',
      ar: 'ما ينضفر بإتقان في ساعات الهدوء، يزهي في أيام الفرح والأعياد.',
    },
    {
      id: 'tallie-3',
      en: 'Like silver and crimson threads on the kajoohah, respect and affection belong woven side by side.',
      ar: 'مثل خيوط الفضة والحرير على الكاجوجة، الاحترام والمحبة يزدانان معاً.',
    },
  ],
  bukhoor: [
    {
      id: 'bukhoor-1',
      en: CRAFT_STORIES.bukhoor.heritageQuote,
      ar: CRAFT_STORIES.bukhoor.heritageQuoteAr,
    },
    {
      id: 'bukhoor-2',
      en: 'Kind words enter a home like gentle oud smoke—soft, lasting, and comforting to the soul.',
      ar: 'الكلمة الطيبة في البيت كنفحة العود؛ هادئة الأثر وتشرح الصدر.',
    },
    {
      id: 'bukhoor-3',
      en: 'Remember the hands that tended the mabkhara and filled our childhood with welcome.',
      ar: 'نذكر بالخير الأيادي التي طيّبت الدار وملأت طفولتنا بالدفء والترحيب.',
    },
  ],
  'al-burqa': [
    {
      id: 'al-burqa-1',
      en: CRAFT_STORIES['al-burqa'].heritageQuote,
      ar: CRAFT_STORIES['al-burqa'].heritageQuoteAr,
    },
    {
      id: 'al-burqa-2',
      en: 'Dignity and grace are passed down quietly through the example of mothers and grandmothers.',
      ar: 'الوقار والسنع إرث أصيل نتعلمه من قدوة أمهاتنا وجداتنا.',
    },
    {
      id: 'al-burqa-3',
      en: 'Patient craftsmanship turns indigo cloth into a gleam as bright as desert sunlight.',
      ar: 'الصبر والإتقان يحوّلان قماش الشيل إلى بريق يضاهي شمس الظفرة.',
    },
  ],
  'al-qirba': [
    {
      id: 'al-qirba-1',
      en: CRAFT_STORIES['al-qirba'].heritageQuote,
      ar: CRAFT_STORIES['al-qirba'].heritageQuoteAr,
    },
    {
      id: 'al-qirba-2',
      en: 'True companions on a long journey are like cool water in the midday sun.',
      ar: 'الرفيق الطيب في السفر الطويل كالماء البارد في قيظ الظهيرة.',
    },
    {
      id: 'al-qirba-3',
      en: 'Honest preparation before setting out keeps the whole caravan calm and steady.',
      ar: 'التجهيز المتقن قبل المسير يحفظ القافلة مطمئنة على طول الدرب.',
    },
  ],
  falconry: [
    {
      id: 'falconry-1',
      en: CRAFT_STORIES.falconry.heritageQuote,
      ar: CRAFT_STORIES.falconry.heritageQuoteAr,
    },
    {
      id: 'falconry-2',
      en: 'Patience and trust build bonds across generations in the wide horizons of Al Dhafra.',
      ar: 'الصبر والثقة يبنيان أصدق الروابط بين الأجيال في رحاب الظفرة.',
    },
    {
      id: 'falconry-3',
      en: 'Steadiness of hand and calm counsel guide every noble endeavor across the sands.',
      ar: 'ثبات اليد وحكمة الرأي هما سر النجاح في كل درب أصيل.',
    },
  ],
  mukhallat: [
    {
      id: 'mukhallat-1',
      en: CRAFT_STORIES.mukhallat.heritageQuote,
      ar: CRAFT_STORIES.mukhallat.heritageQuoteAr,
    },
    {
      id: 'mukhallat-2',
      en: 'Grateful remembrance is a fragrance that never fades from the family heart.',
      ar: 'حفظ الجميل والوفاء للأهل طيبٌ لا يزول أثره من القلب.',
    },
    {
      id: 'mukhallat-3',
      en: 'The finest blends take time—just like every lasting bond within a home.',
      ar: 'أثمن المخلطات تحتاج وقتاً لتعتّق، تماماً كأجمل الروابط العائلية.',
    },
  ],
  'al-mandoos': [
    {
      id: 'al-mandoos-1',
      en: CRAFT_STORIES['al-mandoos'].heritageQuote,
      ar: CRAFT_STORIES['al-mandoos'].heritageQuoteAr,
    },
    {
      id: 'al-mandoos-2',
      en: 'Our greatest family treasures are not objects locked inside wood, but stories told beside it.',
      ar: 'أغلى كنوز البيت ليست ما يُحفظ داخل المندوس، بل الحكايات التي تُروى حوله.',
    },
    {
      id: 'al-mandoos-3',
      en: 'Built of seasoned cedar and bright brass, a home rooted in heritage welcomes tomorrow safely.',
      ar: 'البيت المبني على الأصالة والمودة يحفظ ماضيه ويستقبل غده بأمان.',
    },
  ],
};
