import React, { useEffect, useState } from 'react';
import { Check, Lock, MousePointer, Smartphone } from 'lucide-react';
import type { Lang } from '../i18n/translations';
import type { CraftCursorId } from '../types';
import {
  CRAFT_CURSOR_OPTIONS,
  buildCursorDataUri,
  getCraftCursorOption,
} from '../utils/craftCursors';
import { SaduTrimDivider } from './SaduTrimDivider';

interface HeritageCursorStudioProps {
  lang: Lang;
  earnedCount: number;
  activeCursor: CraftCursorId;
  onSelectCursor: (cursorId: CraftCursorId) => void;
  onPlayClick: () => void;
}

export const HeritageCursorStudio: React.FC<HeritageCursorStudioProps> = ({
  lang,
  earnedCount,
  activeCursor,
  onSelectCursor,
  onPlayClick,
}) => {
  const requiredCount = 4;
  const isUnlocked = earnedCount >= requiredCount;
  const remainingCount = Math.max(0, requiredCount - earnedCount);
  const progressPct = Math.min(100, Math.round((earnedCount / requiredCount) * 100));

  const [isTouchDevice, setIsTouchDevice] = useState(false);

  useEffect(() => {
    if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return;
    const mq = window.matchMedia('(hover: none), (pointer: coarse)');
    const update = () => setIsTouchDevice(mq.matches);
    update();
    if (typeof mq.addEventListener === 'function') {
      mq.addEventListener('change', update);
      return () => mq.removeEventListener('change', update);
    }
    return undefined;
  }, []);

  if (!isUnlocked) {
    return (
      <section
        id="craft-cursor-studio-section"
        aria-labelledby="cursor-studio-locked-heading"
        className="print:hidden rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden"
      >
        <div className="p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="w-12 h-12 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#1E4632] dark:text-[#7CD4A6]" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                {lang === 'ar'
                  ? 'المستوى ٤ / ١٢ · استوديو مؤشر الحرف التراثية'
                  : '4 / 12 MILESTONE · HERITAGE CRAFT CURSOR STUDIO'}
              </p>
              <h2
                id="cursor-studio-locked-heading"
                className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]"
              >
                {lang === 'ar' ? 'تخصيص مؤشر الحرف التراثية' : 'Custom Heritage Craft Cursor'}
              </h2>
              <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                {lang === 'ar'
                  ? `أكملت ${earnedCount} من أصل ${requiredCount} ورش تراثية. افتح ${remainingCount} أوسمة إضافية لفتح استوديو المؤشرات التراثية (الدلة، معيّن السدو الهندسي، سلة الخوص، والمبخرة) وتطبيقها في أنحاء رمسة.`
                  : `You have completed ${earnedCount} of ${requiredCount} starter workshops. Unlock ${remainingCount} more ${
                      remainingCount === 1 ? 'badge' : 'badges'
                    } to customize your pointer across Ramsa with Emirati Dallah, Al-Sadu Diamond, Khoos Basket, and Mabkhara designs.`}
              </p>
            </div>
          </div>

          <div className="w-full md:w-64 space-y-2 shrink-0">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#57534E] dark:text-[#9BA8B5]">
                {lang === 'ar' ? 'التقدم نحو المؤشر' : 'Cursor Studio Progress'}
              </span>
              <span className="tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
                {earnedCount} / {requiredCount}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#1E4632] dark:bg-[#266346] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] tabular-nums">
              {lang === 'ar'
                ? `متبقي ${remainingCount} أوسمة لفتح المؤشر التراثي`
                : `${remainingCount} ${remainingCount === 1 ? 'milestone' : 'milestones'} remaining to unlock`}
            </p>
          </div>
        </div>
        <SaduTrimDivider compact />
      </section>
    );
  }

  const selectedOption = getCraftCursorOption(activeCursor);

  return (
    <section
      id="craft-cursor-studio-section"
      aria-labelledby="cursor-studio-unlocked-heading"
      className="print:hidden scroll-mt-20 rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#1E4632]/40 dark:border-[#266346]/60 overflow-hidden"
    >
      <div className="p-5 sm:p-7 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1E4632] dark:text-[#7CD4A6]">
              {lang === 'ar'
                ? 'المستوى الأول مفتوح · ٤ / ١٢'
                : 'TIER 1 UNLOCKED · 4 / 12 EXPLORER REWARD'}
            </p>
            <h2
              id="cursor-studio-unlocked-heading"
              className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]"
            >
              {lang === 'ar' ? 'استوديو مؤشر الحرف التراثية' : 'Heritage Craft Cursor Studio'}
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] leading-relaxed max-w-2xl">
              {lang === 'ar'
                ? 'اختر رمزاً تراثياً إماراتياً ليصبح مؤشر الفأرة الخاص بك في جميع صفحات رمسة (مع حفظ اختيارك تلقائياً).'
                : 'Personalize your website cursor across all Ramsa pages with minimalist Emirati craft designs. Your choice is saved automatically.'}
            </p>
          </div>

          <div className="inline-flex items-center gap-3 px-4 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] max-w-full overflow-hidden shrink-0">
            <img
              src={buildCursorDataUri(selectedOption.svgMarkup)}
              alt={lang === 'ar' ? selectedOption.titleAr : selectedOption.titleEn}
              className="w-7 h-7 object-contain shrink-0 select-none"
            />
            <div className="text-xs min-w-0">
              <p className="text-[11px] font-semibold uppercase tracking-[0.12em] text-[#9C6631] dark:text-[#D4A36A]">
                {lang === 'ar' ? 'المؤشر النشط' : 'Active Emblem'}
              </p>
              <p className="font-semibold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                {lang === 'ar' ? selectedOption.titleAr : selectedOption.titleEn}
              </p>
            </div>
          </div>
        </div>

        {/* Touch-screen reward indicator when mouse cursor isn't shown */}
        {isTouchDevice && (
          <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#9C6631]/35 dark:border-[#D4A36A]/35 px-4 py-3 flex items-center gap-3">
            <Smartphone className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
            <p className="text-xs text-[#1C1917] dark:text-[#EDEAE4] leading-relaxed">
              {lang === 'ar'
                ? 'تتصفح عبر شاشة لمسية — تم تفعيل شارة الحرفة المختارة كمؤشر رفيق لك أسفل الشاشة أثناء استكشاف رمسة، ويظهر كمؤشر فأرة على الحاسوب.'
                : 'Touch device detected — your selected craft emblem appears as an active explorer badge across Ramsa, and as a custom pointer on desktop.'}
            </p>
          </div>
        )}

        {/* 5 Cursor Options Grid */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
          {CRAFT_CURSOR_OPTIONS.map((option) => {
            const isSelected = activeCursor === option.id;
            return (
              <button
                key={option.id}
                type="button"
                aria-pressed={isSelected}
                onClick={() => {
                  onPlayClick();
                  onSelectCursor(option.id);
                }}
                className={`ramsa-btn-tactile text-start p-3.5 rounded-xl border flex flex-col sm:flex-col items-stretch justify-between gap-3 transition-colors cursor-pointer ${
                  isSelected
                    ? 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#1E4632] dark:border-[#7CD4A6] ring-1 ring-[#1E4632]/30 dark:ring-[#7CD4A6]/30'
                    : 'bg-[#FAF9F6]/65 dark:bg-[#0B1117]/65 border-[#E6E2DC] dark:border-[#24313F] hover:border-[#9C6631] dark:hover:border-[#D4A36A]'
                }`}
              >
                <div className="flex items-center justify-between gap-2 w-full">
                  <div className="w-14 h-14 sm:w-12 sm:h-12 rounded-lg bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] flex items-center justify-center shrink-0">
                    <img
                      src={buildCursorDataUri(option.svgMarkup)}
                      alt={lang === 'ar' ? option.titleAr : option.titleEn}
                      className="w-8 h-8 sm:w-7 sm:h-7 object-contain select-none"
                    />
                  </div>
                  {isSelected ? (
                    <span className="inline-flex items-center gap-1 text-[11px] font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                      <Check className="w-3.5 h-3.5 shrink-0" />
                      <span>{lang === 'ar' ? 'نشط' : 'Active'}</span>
                    </span>
                  ) : (
                    <MousePointer className="w-3.5 h-3.5 text-[#57534E]/60 dark:text-[#9BA8B5]/60 shrink-0 hidden sm:block" />
                  )}
                </div>

                <div className="space-y-0.5 flex-1 min-w-0 w-full">
                  <p className="text-xs sm:text-sm font-bold text-[#1C1917] dark:text-[#EDEAE4] leading-snug break-words">
                    {lang === 'ar' ? option.titleAr : option.titleEn}
                  </p>
                  <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] leading-snug break-words">
                    {lang === 'ar' ? option.subtitleAr : option.subtitleEn}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </div>
      <SaduTrimDivider compact />
    </section>
  );
};
