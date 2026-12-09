import React from 'react';
import type { Lang } from '../i18n/translations';

interface PrivacyConsentCheckboxProps {
  id: string;
  lang?: Lang;
  checked: boolean;
  onChange: (checked: boolean) => void;
  onOpenPolicy: () => void;
}

export const PrivacyConsentCheckbox: React.FC<PrivacyConsentCheckboxProps> = ({
  id,
  lang = 'en',
  checked,
  onChange,
  onOpenPolicy,
}) => {
  const isAr = lang === 'ar';

  return (
    <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] px-3.5 py-3 space-y-1.5">
      <div className="flex items-start gap-2.5">
        <input
          id={id}
          type="checkbox"
          required
          checked={checked}
          onChange={(e) => onChange(e.target.checked)}
          className="mt-0.5 h-4 w-4 rounded border-[#9C6631]/60 dark:border-[#D4A36A]/60 accent-[#1E4632] dark:accent-[#266346] shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-[#1E4632]"
        />
        <div className="text-xs sm:text-sm leading-relaxed text-[#1C1917] dark:text-[#EDEAE4]">
          {isAr ? (
            <>
              <label htmlFor={id} className="cursor-pointer select-none">
                {'لقد قرأت وأوافق على '}
              </label>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onOpenPolicy();
                }}
                className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded cursor-pointer"
              >
                سياسة الخصوصية
              </button>
              <label htmlFor={id} className="cursor-pointer select-none">
                {' الخاصة برمسة'}
              </label>
            </>
          ) : (
            <>
              <label htmlFor={id} className="cursor-pointer select-none">
                {'I have read and agree to Ramsa’s '}
              </label>
              <button
                type="button"
                onClick={(e) => {
                  e.preventDefault();
                  e.stopPropagation();
                  onOpenPolicy();
                }}
                className="font-semibold text-[#1D4ED8] dark:text-[#60A5FA] hover:text-[#1E40AF] dark:hover:text-[#93C5FD] underline underline-offset-2 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] rounded cursor-pointer"
              >
                Privacy Policy
              </button>
            </>
          )}
        </div>
      </div>

      {!checked && (
        <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] ps-6">
          {isAr
            ? 'يرجى تحديد خانة الموافقة أعلاه لتفعيل زر الإرسال.'
            : 'Please tick the consent box above to enable submission.'}
        </p>
      )}
    </div>
  );
};
