import React, { useEffect } from 'react';
import { createPortal } from 'react-dom';
import { ShieldCheck, X } from 'lucide-react';
import type { Lang } from '../i18n/translations';
import { RAMSA_PRIVACY_POLICY_VERSION } from '../types';
import { SaduTrimDivider } from './SaduTrimDivider';

interface PrivacyPolicyModalProps {
  isOpen: boolean;
  lang?: Lang;
  onClose: () => void;
  onPlayClick?: () => void;
}

export const PrivacyPolicyModal: React.FC<PrivacyPolicyModalProps> = ({
  isOpen,
  lang = 'en',
  onClose,
  onPlayClick,
}) => {
  useEffect(() => {
    if (!isOpen) return;

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        onPlayClick?.();
        onClose();
      }
    };

    const prevHtmlOverflow = document.documentElement.style.overflow;
    const prevBodyOverflow = document.body.style.overflow;

    document.addEventListener('keydown', handleKeyDown);
    document.documentElement.style.overflow = 'hidden';
    document.body.style.overflow = 'hidden';

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.documentElement.style.overflow = prevHtmlOverflow;
      document.body.style.overflow = prevBodyOverflow;
    };
  }, [isOpen, onClose, onPlayClick]);

  if (!isOpen || typeof document === 'undefined') return null;

  const isAr = lang === 'ar';

  const sections = isAr
    ? [
        {
          title: '١. من نحن والغرض من جمع البيانات',
          body: 'تُعنى منصة «رمسة» (Ramsa) بإبراز الحرف التراثية والأسر المنتجة في منطقة الظفرة. نستخدم البيانات التي تُرسلها حصراً لمراجعة وتوثيق وعرض مشاريع الأسر الحرفية الأصيلة في الدليل («أضف مشروع أسرتك»)، أو لمتابعة استفسارات المجتمع وتنبيهات المواسم التراثية («واصل الرمسة»)، أو لحفظ القصص العائلية والأمثال الشعبية المُراجعة في «ممر الذكريات» («مشاركة ذكرى تراثية»).',
        },
        {
          title: '٢. البيانات التي نجمعها',
          body: 'نجمع فقط المعلومات التي تُدخلها طواعيةً في النموذج (مثل اسم المشروع وتفاصيل الحرفة أو المدينة/الواحة وبيانات التواصل الاختيارية أو الاهتمامات الموسمية، أو نص الذكرى التراثية والكنية/الاسم الأول الاختياري والإمارة)، إضافةً إلى لغة الإرسال ووقت وتاريخ الموافقة. لا نجمع بيانات شخصية حساسة ولا نبيع معلوماتك أو نشاركها مع جهات تسويقية خارجية.',
        },
        {
          title: '٣. الذكريات التراثية (ممر الذكريات)',
          body: 'تخضع القصص العائلية والأمثال الشعبية المشاركة في «ممر الذكريات» لفحص آلي صارم للسلامة والخصوصية لضمان خلوّها من أي بيانات تواصل شخصية أو معلومات تعريفية حساسة، وتُعرض دون معرّفات شخصية (بالكنية أو الاسم الأول الاختياري أو بصيغة مجهولة)، وتُحفظ في Firebase Firestore وتخضع لنظام الإبلاغ المجتمعي والحذف عند الطلب.',
        },
        {
          title: '٤. مكان التخزين والأمان',
          body: 'تُحفظ البيانات بأمان في البنية السحابية لمنصة رمسة (Firebase Firestore وسجلات التحقق الإدارية عبر Google Sheets)، ويقتصر الوصول إليها على فريق منصة رمسة لأغراض المراجعة والتحقق والإشراف المجتمعي فقط.',
        },
        {
          title: '٥. حقوقك وسحب الموافقة (قانون حماية البيانات الإماراتي)',
          body: 'تعمل هذه المنصة وفق مبدأ الموافقة الصريحة المسبقة تماشياً مع المرسوم بقانون اتحادي رقم (45) لسنة 2021 بشأن حماية البيانات الشخصية في دولة الإمارات العربية المتحدة (UAE PDPL). يحق لك سحب موافقتك أو طلب تصحيح أو حذف بيانات مشروعك أو مشاركتك أو ذكراك التراثية في أي وقت عبر مراسلتنا على البريد الإلكتروني connect.ramsa@gmail.com، وسيتم حذف السجل فور طلبك.',
        },
      ]
    : [
        {
          title: '1. Who We Are & Purpose',
          body: 'Ramsa (رمسة) is an Al Dhafra cultural and traditional souq heritage platform. We use details you submit strictly to review, verify, and showcase authentic Al Dhafra family businesses and crafts (“Post Business”), deliver seasonal updates and review community feedback or inquiries (“Keep the Ramsa Going”), or preserve reviewed Al Dhafra family stories and Ramsa sayings (“Share a Heritage Memory”).',
        },
        {
          title: '2. What We Collect',
          body: 'We collect only the information you voluntarily enter into the form (such as family/business details, optional contact info, seasonal interests, or your heritage story, emirate selection, and optional first name or nickname), along with submission language and consent timestamp. We do not collect sensitive personal data and never sell your information to third parties.',
        },
        {
          title: '3. Heritage Memories (Memory Lane)',
          body: 'Publicly shared family stories and Ramsa sayings on Memory Lane are screened for safety and privacy so no personal contact details or sensitive PII are published. They are displayed anonymously or with only an optional first name/nickname without personal identifiers, stored in Firebase Firestore, and subject to community reporting as well as removal or deletion upon request.',
        },
        {
          title: '4. Where Data Is Stored & Security',
          body: 'Submissions are stored securely in Ramsa’s cloud backend (Firebase Firestore and administrative verification sheets) with access restricted strictly to the Ramsa platform team for verification and moderation.',
        },
        {
          title: '5. Your Rights & Withdrawal (UAE PDPL)',
          body: 'Ramsa operates on clear, affirmative opt-in consent in alignment with UAE Federal Decree-Law No. 45 of 2021 on the Protection of Personal Data (PDPL). You may withdraw consent or request correction or deletion of your business listing, submission, or heritage memory at any time by emailing connect.ramsa@gmail.com, upon which your record will be promptly removed.',
        },
      ];

  const handleClose = () => {
    onPlayClick?.();
    onClose();
  };

  return createPortal(
    <div
      role="presentation"
      onClick={(e) => {
        if (e.target === e.currentTarget) {
          handleClose();
        }
      }}
      className="fixed inset-0 z-[9999] w-screen h-screen bg-black/55 backdrop-blur-[2px] flex items-center justify-center p-4"
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="ramsa-privacy-policy-title"
        dir={isAr ? 'rtl' : 'ltr'}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-2xl max-h-[88vh] flex flex-col rounded-2xl bg-[#FAF9F6] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] shadow-2xl overflow-y-auto overscroll-contain text-[#1C1917] dark:text-[#EDEAE4]"
      >
        <SaduTrimDivider />

        {/* Header */}
        <div className="px-5 sm:px-7 py-4 sm:py-5 border-b border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#0B1117] flex items-start justify-between gap-4 shrink-0">
          <div className="space-y-1 min-w-0">
            <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A] inline-flex items-center gap-1.5">
              <ShieldCheck className="w-3.5 h-3.5 shrink-0" />
              <span>
                {isAr
                  ? 'حماية البيانات والخصوصية · دولة الإمارات'
                  : 'DATA PRIVACY · UAE PDPL ALIGNED'}
              </span>
            </p>
            <h2
              id="ramsa-privacy-policy-title"
              className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]"
            >
              {isAr ? 'سياسة الخصوصية — منصة رمسة' : 'Ramsa Privacy Policy'}
            </h2>
          </div>

          <button
            type="button"
            onClick={handleClose}
            aria-label={isAr ? 'إغلاق سياسة الخصوصية' : 'Close Privacy Policy'}
            className="h-9 w-9 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#131B24] text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1C1917] dark:hover:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A] flex items-center justify-center shrink-0 transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Policy Body */}
        <div className="px-5 sm:px-7 py-5 flex-1 min-h-0 overflow-y-auto overscroll-contain space-y-4 text-sm leading-relaxed">
          <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5]">
            {isAr
              ? `الإصدار ${RAMSA_PRIVACY_POLICY_VERSION} — تلتزم منصة رمسة باحترام خصوصيتك وحماية بياناتك عند مشاركة مشروع أسرتك أو الاشتراك في تحديثات المجتمع.`
              : `Version ${RAMSA_PRIVACY_POLICY_VERSION} — Ramsa respects your privacy and handles every submission with transparency under UAE Federal Decree-Law No. 45 of 2021 (PDPL).`}
          </p>

          <div className="space-y-3">
            {sections.map((section) => (
              <section
                key={section.title}
                className="rounded-xl bg-[#FFFFFF] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-1.5"
              >
                <h3 className="text-sm font-bold text-[#7A1C24] dark:text-[#E2858D]">
                  {section.title}
                </h3>
                <p className="text-xs sm:text-sm leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                  {section.body}
                </p>
              </section>
            ))}
          </div>
        </div>

        {/* Footer Action */}
        <div className="px-5 sm:px-7 py-4 border-t border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#0B1117] flex items-center justify-between gap-3 shrink-0">
          <span className="text-[11px] font-medium text-[#57534E] dark:text-[#9BA8B5]">
            {isAr
              ? `الإصدار ${RAMSA_PRIVACY_POLICY_VERSION} · رمسة الظفرة`
              : `Policy v${RAMSA_PRIVACY_POLICY_VERSION} · Ramsa Al Dhafra`}
          </span>
          <button
            type="button"
            onClick={handleClose}
            className="ramsa-btn-tactile min-h-[42px] px-5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold hover:opacity-95 transition-opacity cursor-pointer"
          >
            {isAr ? 'إغلاق' : 'Close'}
          </button>
        </div>
      </div>
    </div>,
    document.body
  );
};
