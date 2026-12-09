import React, { useState } from 'react';
import { Check, Copy, Handshake, Mail, Send, ShieldCheck, Store } from 'lucide-react';
import type { Lang } from '../i18n/translations';
import { PrivacyPolicyModal } from './PrivacyPolicyModal';
import { SaduTrimDivider } from './SaduTrimDivider';

interface SiteFooterProps {
  lang: Lang;
  logoSrc: string;
  onScrollHome: () => void;
  onNavigateYouth: () => void;
  onNavigatePostBusiness: () => void;
  onNavigateKeepRamsa: () => void;
  onPlayClick: () => void;
}

const RAMSA_CONTACT_EMAIL = 'connect.ramsa@gmail.com';

export const SiteFooter: React.FC<SiteFooterProps> = ({
  lang,
  logoSrc,
  onScrollHome,
  onNavigateYouth,
  onNavigatePostBusiness,
  onNavigateKeepRamsa,
  onPlayClick,
}) => {
  const [copiedEmail, setCopiedEmail] = useState(false);
  const [privacyModalOpen, setPrivacyModalOpen] = useState(false);
  const isAr = lang === 'ar';

  const handleCopyEmail = async () => {
    onPlayClick();
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(RAMSA_CONTACT_EMAIL);
        setCopiedEmail(true);
        window.setTimeout(() => setCopiedEmail(false), 2200);
      }
    } catch {
      setCopiedEmail(false);
    }
  };

  return (
    <>
      <footer
        aria-label={isAr ? 'تذييل صفحة رمسة' : 'Ramsa site footer'}
        className="print:hidden relative z-10 mt-14 bg-[#FFFFFF] dark:bg-[#131B24] border-t border-[#E6E2DC] dark:border-[#24313F] text-[#1C1917] dark:text-[#EDEAE4] pb-24 sm:pb-24"
      >
        <SaduTrimDivider compact animate={false} />

        <div className="max-w-6xl mx-auto px-4 sm:px-6 pt-8 sm:pt-10 pb-2">
          <div className="grid grid-cols-1 gap-8 md:grid-cols-3 md:gap-10 items-start">
            {/* Brand & Heritage Note */}
            <div className="min-w-0 space-y-3">
              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onScrollHome();
                }}
                aria-label={isAr ? 'رمسة — العودة إلى الأعلى' : 'Ramsa — Back to top'}
                className="inline-flex items-center bg-transparent border-0 p-0 focus-visible:outline-2 focus-visible:outline-[#1E4632] cursor-pointer"
              >
                <img
                  src={logoSrc}
                  alt={isAr ? 'شعار رمسة' : 'Ramsa'}
                  className="block h-9 sm:h-10 w-auto max-w-[148px] bg-transparent object-contain select-none"
                />
              </button>

              <p className="text-xs sm:text-sm leading-relaxed text-[#57534E] dark:text-[#9BA8B5] max-w-md">
                {isAr
                  ? 'نحتفي بالحرف التراثية الحيّة والأسواق الشعبية والأسر الإماراتية المنتجة في ليوا ومنطقة الظفرة، ونحفظ قصصها الأصيلة للأجيال القادمة.'
                  : 'Celebrating Al Dhafra’s living craftsmanship, traditional souqs, and Emirati family makers across Liwa and the western oases.'}
              </p>

              <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                {isAr
                  ? 'الظفرة وليوا · الإمارات العربية المتحدة'
                  : 'Al Dhafra & Liwa · United Arab Emirates'}
              </p>
            </div>

            {/* Quick Links */}
            <div className="min-w-0 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7A1C24] dark:text-[#E2858D]">
                {isAr ? 'روابط سريعة' : 'Quick Links'}
              </h2>
              <ul className="space-y-2.5 text-sm">
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      onNavigateYouth();
                    }}
                    className="w-full flex items-center justify-start gap-2.5 text-left rtl:text-right text-[#57534E] dark:text-[#9BA8B5] hover:text-[#7A1C24] dark:hover:text-[#E2858D] font-medium transition-colors cursor-pointer"
                  >
                    <Handshake className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                    <span className="whitespace-nowrap">{isAr ? 'شباب رمسة' : 'Ramsa Youth'}</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      onNavigatePostBusiness();
                    }}
                    className="w-full flex items-center justify-start gap-2.5 text-left rtl:text-right text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1E4632] dark:hover:text-[#7CD4A6] font-medium transition-colors cursor-pointer"
                  >
                    <Store className="w-4 h-4 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                    <span className="whitespace-nowrap">{isAr ? 'أضف مشروع أسرتك' : 'Post Business'}</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      onNavigateKeepRamsa();
                    }}
                    className="w-full flex items-center justify-start gap-2.5 text-left rtl:text-right text-[#57534E] dark:text-[#9BA8B5] hover:text-[#1E4632] dark:hover:text-[#7CD4A6] font-medium transition-colors cursor-pointer"
                  >
                    <Send className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                    <span className="whitespace-nowrap">{isAr ? 'واصل الرمسة' : 'Keep the Ramsa Going'}</span>
                  </button>
                </li>
                <li>
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      setPrivacyModalOpen(true);
                    }}
                    className="w-full flex items-center justify-start gap-2.5 text-left rtl:text-right text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] font-semibold hover:underline underline-offset-2 transition-colors cursor-pointer"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span className="whitespace-nowrap">{isAr ? 'سياسة الخصوصية' : 'Privacy Policy'}</span>
                  </button>
                </li>
              </ul>
            </div>

            {/* Connect / Contact */}
            <div className="min-w-0 space-y-3">
              <h2 className="text-xs font-bold uppercase tracking-[0.16em] text-[#7A1C24] dark:text-[#E2858D]">
                {isAr ? 'تواصل مع رمسة' : 'Connect with Ramsa'}
              </h2>
              <p className="text-xs sm:text-sm leading-relaxed text-[#57534E] dark:text-[#9BA8B5]">
                {isAr
                  ? 'نرحب بأسئلتكم، أو مقترحات التعاون، أو طلبات تحديث وحذف السجلات والبيانات عبر البريد الرسمي لفريق رمسة:'
                  : 'We welcome questions, community collaborations, or listing and data removal requests via our official team email:'}
              </p>

              <div className="w-full rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-3 flex flex-wrap items-center justify-between gap-2.5">
                <a
                  href={`mailto:${RAMSA_CONTACT_EMAIL}`}
                  dir="ltr"
                  onClick={() => onPlayClick()}
                  className="inline-flex items-center gap-2 text-sm md:text-[12.5px] lg:text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:text-[#7A1C24] dark:hover:text-[#E2858D] transition-colors whitespace-nowrap min-w-0"
                >
                  <Mail className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                  <span>{RAMSA_CONTACT_EMAIL}</span>
                </a>

                <button
                  type="button"
                  onClick={handleCopyEmail}
                  className="ramsa-btn-tactile min-h-[34px] px-3 py-1 rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A] inline-flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  {copiedEmail ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                      <span className="text-[#1E4632] dark:text-[#7CD4A6]">
                        {isAr ? 'تم النسخ' : 'Copied!'}
                      </span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                      <span>{isAr ? 'نسخ البريد' : 'Copy Email'}</span>
                    </>
                  )}
                </button>
              </div>

              <button
                type="button"
                onClick={() => {
                  onPlayClick();
                  onNavigateKeepRamsa();
                }}
                className="ramsa-btn-tactile w-full sm:w-auto min-h-[42px] px-4 md:px-3.5 lg:px-5 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm md:text-[12.5px] lg:text-sm font-semibold inline-flex items-center justify-center gap-2 whitespace-nowrap hover:opacity-95 cursor-pointer"
              >
                <Send className="w-3.5 h-3.5 shrink-0" />
                <span>
                  {isAr
                    ? 'افتح قسم «واصل الرمسة»'
                    : 'Open Keep the Ramsa Going'}
                </span>
              </button>
            </div>
          </div>

          {/* Copyright Bar */}
          <div className="mt-8 pt-5 border-t border-[#E6E2DC] dark:border-[#24313F] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#57534E] dark:text-[#9BA8B5]">
            <p className="font-medium text-center sm:text-start">
              {isAr
                ? '© 2026 رمسة (Ramsa). جميع الحقوق محفوظة.'
                : '© 2026 Ramsa (رمسة). All rights reserved.'}
            </p>
            <p className="text-[11px] text-center sm:text-end">
              {isAr
                ? 'منصة التراث والأسواق الشعبية في الظفرة'
                : 'Al Dhafra Traditional Souq & Heritage Platform'}
            </p>
          </div>
        </div>
      </footer>

      <PrivacyPolicyModal
        isOpen={privacyModalOpen}
        lang={lang}
        onClose={() => setPrivacyModalOpen(false)}
        onPlayClick={onPlayClick}
      />
    </>
  );
};
