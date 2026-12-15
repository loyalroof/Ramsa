import React, { useEffect, useState } from 'react';
import { WifiOff, X } from 'lucide-react';
import type { Lang } from '../i18n/translations';

interface OfflineIndicatorProps {
  isOnline: boolean;
  lang: Lang;
}

export const OfflineIndicator: React.FC<OfflineIndicatorProps> = ({ isOnline, lang }) => {
  const [dismissed, setDismissed] = useState(false);

  useEffect(() => {
    if (isOnline) {
      setDismissed(false);
    }
  }, [isOnline]);

  if (isOnline || dismissed) return null;

  const isAr = lang === 'ar';

  return (
    <div
      role="status"
      aria-live="polite"
      dir={isAr ? 'rtl' : 'ltr'}
      className="print:hidden fixed bottom-[68px] sm:bottom-[72px] start-3 sm:start-4 z-30 flex items-center gap-2 rounded-full border border-[#9C6631]/40 bg-[#FAF9F6]/95 px-3 py-1.5 text-[11px] font-medium text-[#7A1C24] shadow-sm backdrop-blur-md dark:border-[#D4A36A]/45 dark:bg-[#15120f]/95 dark:text-[#D4A36A] max-w-[calc(100vw-88px)]"
    >
      <WifiOff className="h-3.5 w-3.5 shrink-0 text-[#9C6631] dark:text-[#D4A36A]" aria-hidden="true" />
      <span className="truncate">
        {isAr
          ? 'وضع عدم الاتصال — الحرف والألعاب والشارات متاحة'
          : 'Offline mode · Crafts, badges & mini-games ready'}
      </span>
      <button
        type="button"
        onClick={() => setDismissed(true)}
        aria-label={isAr ? 'إخفاء تنبيه عدم الاتصال' : 'Dismiss offline notice'}
        className="ms-0.5 rounded-full p-0.5 text-[#57534E] transition-colors hover:text-[#7A1C24] dark:text-[#b8aea4] dark:hover:text-[#f5efe6] cursor-pointer"
      >
        <X className="h-3 w-3" />
      </button>
    </div>
  );
};
