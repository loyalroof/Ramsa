import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  RotateCcw,
  Sparkles,
  Sun,
} from 'lucide-react';
import { WOOL_THREADS } from '../data/heritageData';
import type { Lang } from '../i18n/translations';
import type { CraftId, CraftStory, WoolColorId } from '../types';
import { HeritageExplorerBadge } from './SaduTrimDivider';
import { AlBurqaStudioGame } from './games/AlBurqaStudioGame';
import { AlMandoosChestArcadeGame } from './games/AlMandoosChestArcadeGame';
import { AlQirbaArcadeGame } from './games/AlQirbaArcadeGame';
import { BukhoorGatherArcadeGame } from './games/BukhoorGatherArcadeGame';
import { DallahBrewPourGame } from './games/DallahBrewPourGame';
import { FalconryGearArcadeGame } from './games/FalconryGearArcadeGame';
import { KhoosSafeefahGame } from './games/KhoosSafeefahGame';
import { MukhallatTimingArcadeGame } from './games/MukhallatTimingArcadeGame';
import { TallieStitchArcadeGame } from './games/TallieStitchArcadeGame';

interface CraftMiniGamesProps {
  craft: CraftStory;
  lang: Lang;
  onLoomTap: (stepIndex: number) => void;
  onPlayClick: () => void;
  onBadgeEarned: (craftId: CraftId) => void;
}

const WOOL_OPTIONS: WoolColorId[] = ['crimson', 'black', 'white', 'terracotta'];

/* -------------------------------------------------------------------------- */
/* 1. EXTENDED 6-STEP DOUBLE-BAND AL-SADU WEAVING GAME                        */
/* -------------------------------------------------------------------------- */
const AlSaduComplexGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const [wovenSteps, setWovenSteps] = useState<WoolColorId[]>([]);
  const [shuttleBeatNeeded, setShuttleBeatNeeded] = useState(false);
  const [guidanceMsg, setGuidanceMsg] = useState<string | null>(null);
  const [completed, setCompleted] = useState(false);
  const [freeWeaveMode, setFreeWeaveMode] = useState(false);

  const targetSequence = craft.weavingSequence;

  useEffect(() => {
    setWovenSteps([]);
    setShuttleBeatNeeded(false);
    setGuidanceMsg(null);
    setCompleted(false);
    setFreeWeaveMode(false);
  }, [craft.id]);

  const handleTapWool = (colorId: WoolColorId) => {
    if (freeWeaveMode) {
      onLoomTap(wovenSteps.length);
      setWovenSteps((prev) => (prev.length >= 6 ? [colorId] : [...prev, colorId]));
      return;
    }

    if (completed) return;

    if (shuttleBeatNeeded) {
      setGuidanceMsg(
        lang === 'ar'
          ? 'اضغط أولاً على «شدّ المنسج» لتثبيت خيوط الصف الأول قبل الانتقال للصف الثاني.'
          : 'Tap "Beat the Loom Reed" first to tighten Band 1 before weaving Band 2!'
      );
      return;
    }

    const nextIdx = wovenSteps.length;
    const expectedColor = targetSequence[nextIdx];

    if (colorId === expectedColor) {
      onLoomTap(nextIdx);
      const updated = [...wovenSteps, colorId];
      setWovenSteps(updated);
      setGuidanceMsg(null);

      if (updated.length === 3) {
        setShuttleBeatNeeded(true);
      } else if (updated.length === targetSequence.length) {
        setCompleted(true);
        onBadgeEarned(craft.id);
      }
    } else {
      onLoomTap(0);
      const expected = WOOL_THREADS[expectedColor];
      setGuidanceMsg(
        lang === 'ar'
          ? `الخطوة ${nextIdx + 1} تتطلب صوف «${expected.arabicName}» لمطابقة النقشة.`
          : `Step ${nextIdx + 1} requires ${expected.name} (${expected.arabicName}) to align the geometric motif.`
      );
    }
  };

  const handleBeatReed = () => {
    onLoomTap(4);
    setShuttleBeatNeeded(false);
    setGuidanceMsg(null);
  };

  const handleReset = () => {
    onPlayClick();
    setWovenSteps([]);
    setShuttleBeatNeeded(false);
    setGuidanceMsg(null);
    setCompleted(false);
    setFreeWeaveMode(false);
  };

  const craftTitle = lang === 'ar' ? craft.arabicTitle : craft.title;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'نول السدو المتقدّم · ٦ خطوات + شدّ المنسج' : 'GROUND LOOM STUDIO · 6 STRANDS + REED BEAT'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
            {freeWeaveMode
              ? lang === 'ar'
                ? 'وضع النسج الحر: صمّم شريطاً من ٦ خيوط بألوانك المفضلة.'
                : 'Free-Weave Studio: tap any 6 wool strands to design your own double-band Al-Sadu textile.'
              : lang === 'ar'
                ? 'انسج الصف الأول (٣ خيوط)، ثم اضغط «شدّ المنسج» وأكمل الصف الثاني (٣ خيوط) لإتمام نقشة الشجرة والضرس.'
                : 'Weave Band 1 (3 strands), beat the wooden loom reed to tighten the warp, then weave Band 2 (3 strands).'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {completed && !freeWeaveMode && (
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                setFreeWeaveMode(true);
                setWovenSteps([]);
              }}
              className="min-h-[44px] px-3.5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'ar' ? 'وضع النسج الحر' : 'Free-Weave Studio'}</span>
            </button>
          )}
          {wovenSteps.length > 0 && (
            <button
              type="button"
              onClick={handleReset}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] inline-flex items-center gap-1.5"
            >
              <RotateCcw className="w-3.5 h-3.5 shrink-0" />
              <span>{lang === 'ar' ? 'إعادة النول' : 'Reset Loom'}</span>
            </button>
          )}
        </div>
      </div>

      {!freeWeaveMode && (
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5">
          {targetSequence.map((colorId, idx) => {
            const thread = WOOL_THREADS[colorId];
            const isWoven = idx < wovenSteps.length;
            const isCurrent = idx === wovenSteps.length && !completed && !shuttleBeatNeeded;
            return (
              <div
                key={`${colorId}-${idx}`}
                className={`rounded-xl p-2.5 border transition-colors ${
                  isCurrent
                    ? 'border-[#1E4632] dark:border-[#266346] bg-[#FAF9F6] dark:bg-[#0B1117]'
                    : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6]/60 dark:bg-[#0B1117]/60'
                }`}
              >
                <div className="flex items-center justify-between text-[11px] font-semibold text-[#57534E] dark:text-[#9BA8B5] mb-1.5">
                  <span>{lang === 'ar' ? `${idx + 1}` : `Step ${idx + 1}`}</span>
                  {isWoven && <Check className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6]" />}
                </div>
                <div className="flex items-center gap-2">
                  <span
                    className="w-5 h-5 rounded border border-[#1C1917]/20 dark:border-[#EDEAE4]/25 shrink-0"
                    style={{ backgroundColor: thread.hex }}
                  />
                  <span className="text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                    {lang === 'ar' ? thread.arabicName : thread.name.replace('Sadu ', '').replace('Desert ', '').replace('Alabaster ', '').replace('Liwa ', '')}
                  </span>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
        <div className="flex items-center justify-between text-xs text-[#57534E] dark:text-[#9BA8B5]">
          <span>{lang === 'ar' ? 'نسيج النول المزدوج' : 'Double-Band Ground Loom'}</span>
          <span className="tabular-nums font-semibold text-[#9C6631] dark:text-[#D4A36A]">
            {wovenSteps.length} / 6 {lang === 'ar' ? 'خيوط' : 'Strands'}
          </span>
        </div>

        <svg
          viewBox="0 0 600 144"
          className="w-full h-36 rounded-lg overflow-hidden border border-[#E6E2DC] dark:border-[#24313F]"
          role="img"
          aria-label="Double-band Al-Sadu loom canvas"
        >
          <rect width="600" height="144" className="fill-[#EFECE6] dark:fill-[#131B24]" />
          {Array.from({ length: 16 }).map((_, i) => (
            <line
              key={i}
              x1="0"
              y1={8 + i * 8.5}
              x2="600"
              y2={8 + i * 8.5}
              className="stroke-[#D6CFC4] dark:stroke-[#24313F]"
              strokeWidth="1.5"
              strokeDasharray="6 4"
            />
          ))}

          {wovenSteps.map((colorId, idx) => {
            const thread = WOOL_THREADS[colorId];
            const row = Math.floor(idx / 3);
            const col = idx % 3;
            const xOffset = col * 200;
            const yOffset = row * 72;
            return (
              <g key={idx} transform={`translate(${xOffset}, ${yOffset})`}>
                <rect width="200" height="72" fill={thread.hex} />
                <rect y="5" width="200" height="3" fill="#F4F1EA" fillOpacity="0.85" />
                <rect y="64" width="200" height="3" fill="#F4F1EA" fillOpacity="0.85" />
                <polygon points="50,36 78,14 106,36 78,58" fill={colorId === 'white' ? '#7A1C24' : '#F4F1EA'} />
                <polygon points="78,24 94,36 78,48 62,36" fill={colorId === 'black' ? '#A64B2A' : '#1C1917'} />
                <polygon points="128,36 152,16 176,36 152,56" fill={colorId === 'terracotta' ? '#1C1917' : '#A64B2A'} />
                <polygon points="152,26 162,36 152,46 142,36" fill="#F4F1EA" />
              </g>
            );
          })}
        </svg>

        {shuttleBeatNeeded && (
          <button
            type="button"
            onClick={handleBeatReed}
            className="min-h-[48px] w-full px-4 py-2.5 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-sm font-bold transition-transform active:scale-[0.99]"
          >
            {lang === 'ar'
              ? 'اضغط هنا لشدّ خشبة المنسج (المدراة) وإكمال الصف الثاني'
              : 'Tap to Beat the Loom Reed & Tighten Band 1 →'}
          </button>
        )}
      </div>

      {guidanceMsg && (
        <p className="text-sm text-[#7A1C24] dark:text-[#E2858D] font-medium" role="status">
          {guidanceMsg}
        </p>
      )}

      <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
        {WOOL_OPTIONS.map((colorId) => {
          const thread = WOOL_THREADS[colorId];
          return (
            <button
              key={colorId}
              type="button"
              disabled={completed && !freeWeaveMode}
              onClick={() => handleTapWool(colorId)}
              className="min-h-[56px] px-3 py-2.5 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] hover:border-[#1E4632] dark:hover:border-[#266346] active:scale-[0.98] transition-transform flex items-center gap-2.5 text-start disabled:opacity-50"
            >
              <span
                className="w-7 h-7 rounded-lg border border-[#1C1917]/20 dark:border-[#EDEAE4]/25 shrink-0"
                style={{ backgroundColor: thread.hex }}
              />
              <span className="min-w-0">
                <span className="block text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] leading-tight">
                  {lang === 'ar' ? thread.arabicName : thread.name}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {completed && <HeritageExplorerBadge craftId={craft.id} craftTitle={craftTitle} lang={lang} />}
    </div>
  );
};


/* -------------------------------------------------------------------------- */
/* 3. LIWA DATES VISUAL CATEGORIZATION INTO KHOOS BASKETS                     */
/* -------------------------------------------------------------------------- */
interface DateSample {
  id: string;
  variety: 'Khalas' | 'Dabbas' | 'Fardh';
  labelEn: string;
  labelAr: string;
  noteEn: string;
  noteAr: string;
  bodyHex: string;
  highlightHex: string;
  shape: 'plump' | 'round' | 'long';
}

const DATE_SAMPLES: DateSample[] = [
  {
    id: 'd1',
    variety: 'Khalas',
    labelEn: 'Golden-Amber Date',
    labelAr: 'تمر كهرماني عسلي',
    noteEn: 'Translucent honey sheen, soft skin',
    noteAr: 'لون كهرماني لامع وملمس عسلي طري',
    bodyHex: '#B86A28',
    highlightHex: '#E09A52',
    shape: 'plump',
  },
  {
    id: 'd2',
    variety: 'Dabbas',
    labelEn: 'Compact Caramel Date',
    labelAr: 'تمر دائري متماسك',
    noteEn: 'Short rounded Liwa favorite, light brown',
    noteAr: 'حبة قصيرة مستديرة بنية فاتحة محبوبة في ليوا',
    bodyHex: '#8C522B',
    highlightHex: '#BD7E4F',
    shape: 'round',
  },
  {
    id: 'd3',
    variety: 'Fardh',
    labelEn: 'Deep Mahogany Date',
    labelAr: 'تمر عنابي داكن طويل',
    noteEn: 'Oblong dark mahogany fruit, firm bite',
    noteAr: 'حبة مستطيلة بلون عنابي داكن وقوام متماسك',
    bodyHex: '#4F1B1D',
    highlightHex: '#7A2D32',
    shape: 'long',
  },
  {
    id: 'd4',
    variety: 'Khalas',
    labelEn: 'Honey-Cured Khalas',
    labelAr: 'قطف خلاص عسلي',
    noteEn: 'Warm amber skin freshly cured in Liwa',
    noteAr: 'قشرة كهرمانية دافئة نضجت في شمس ليوا',
    bodyHex: '#C2742C',
    highlightHex: '#E3A462',
    shape: 'plump',
  },
  {
    id: 'd5',
    variety: 'Dabbas',
    labelEn: 'Sweet Majlis Dabbas',
    labelAr: 'تمر دباس للمجلس',
    noteEn: 'Rounded nut-brown date served with gahwa',
    noteAr: 'حبة مستديرة حلوة مثالية مع القهوة',
    bodyHex: '#804A26',
    highlightHex: '#B07447',
    shape: 'round',
  },
  {
    id: 'd6',
    variety: 'Fardh',
    labelEn: 'Sun-Darkened Fardh',
    labelAr: 'قطف فرض غني',
    noteEn: 'Elongated deep burgundy-brown date',
    noteAr: 'حبة ممدودة غنية داكنة اللون',
    bodyHex: '#451618',
    highlightHex: '#6F262A',
    shape: 'long',
  },
];

const LiwaDatesGradingGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const [sortedMap, setSortedMap] = useState<Record<'Khalas' | 'Dabbas' | 'Fardh', DateSample[]>>({
    Khalas: [],
    Dabbas: [],
    Fardh: [],
  });
  const [selectedDateId, setSelectedDateId] = useState<string | null>(null);
  const [dragHoverBasket, setDragHoverBasket] = useState<'Khalas' | 'Dabbas' | 'Fardh' | null>(null);
  const [hint, setHint] = useState<string | null>(null);

  const sortedIds = new Set([
    ...sortedMap.Khalas.map((d) => d.id),
    ...sortedMap.Dabbas.map((d) => d.id),
    ...sortedMap.Fardh.map((d) => d.id),
  ]);
  const remainingDates = DATE_SAMPLES.filter((d) => !sortedIds.has(d.id));
  const completed = remainingDates.length === 0;

  const handleReset = () => {
    onPlayClick();
    setSortedMap({ Khalas: [], Dabbas: [], Fardh: [] });
    setSelectedDateId(null);
    setHint(null);
  };

  const placeDateInBasket = (dateId: string, basket: 'Khalas' | 'Dabbas' | 'Fardh') => {
    const item = DATE_SAMPLES.find((d) => d.id === dateId);
    if (!item || sortedIds.has(dateId)) return;

    if (item.variety === basket) {
      onLoomTap(sortedIds.size);
      const nextMap = {
        ...sortedMap,
        [basket]: [...sortedMap[basket], item],
      };
      setSortedMap(nextMap);
      setSelectedDateId(null);
      setHint(null);

      if (sortedIds.size + 1 === DATE_SAMPLES.length) {
        onBadgeEarned(craft.id);
      }
    } else {
      onLoomTap(0);
      setHint(
        lang === 'ar'
          ? `انظر إلى لون الحبة وشكلها: «${item.noteAr}» — تنتمي إلى سلة أخرى.`
          : `Check the fruit shape and color ("${item.noteEn}") — try its matching Liwa basket!`
      );
    }
  };

  const renderDateSvg = (sample: DateSample, small = false) => {
    const size = small ? 'w-7 h-7' : 'w-12 h-12';
    const rx = sample.shape === 'round' ? 11 : sample.shape === 'long' ? 8 : 10;
    const ry = sample.shape === 'round' ? 13 : sample.shape === 'long' ? 17 : 15;
    return (
      <svg viewBox="0 0 44 44" className={`${size} shrink-0`} aria-hidden="true">
        <ellipse cx="22" cy="23" rx={rx} ry={ry} fill={sample.bodyHex} />
        <ellipse cx="18" cy="18" rx={rx * 0.35} ry={ry * 0.45} fill={sample.highlightHex} opacity="0.65" />
        <rect x="20" y="5" width="4" height="4" rx="1" fill="#C6B392" />
      </svg>
    );
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'تصنيف تمور ليوا · اسحب أو انقل إلى السلة' : 'DATE GRADING TABLE · DRAG OR TAP TO CATEGORIZE'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
            {lang === 'ar'
              ? 'اسحب كل حبة تمر (أو اضغط عليها ثم اضغط على سلة الخوص المناسبة) لتصنيف الخلاص والدباس والفرض.'
              : 'Drag each Liwa date (or tap a date then tap its matching woven basket) to categorize Khalas, Dabbas, and Fardh harvests.'}
          </p>
        </div>

        {sortedIds.size > 0 && (
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'إعادة' : 'Reset'}</span>
          </button>
        )}
      </div>

      {/* Harvest Tray with Unsorted Dates */}
      {!completed && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
          <div className="flex items-center justify-between text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5]">
            <span>{lang === 'ar' ? 'حصيرة فرز التمور الطازجة' : 'Unsorted Liwa Harvest Tray'}</span>
            <span className="tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
              {sortedIds.size} / {DATE_SAMPLES.length}
            </span>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-2.5">
            {remainingDates.map((sample) => {
              const selected = selectedDateId === sample.id;
              return (
                <button
                  key={sample.id}
                  type="button"
                  draggable
                  onDragStart={(e) => {
                    e.dataTransfer.setData('text/plain', sample.id);
                    setSelectedDateId(sample.id);
                  }}
                  onClick={() => {
                    onPlayClick();
                    setSelectedDateId(selected ? null : sample.id);
                  }}
                  className={`p-3 rounded-xl border text-start flex items-center gap-3 transition-all cursor-grab active:cursor-grabbing ${
                    selected
                      ? 'border-[#1E4632] dark:border-[#7CD4A6] bg-[#1E4632]/8 dark:bg-[#266346]/20 ring-2 ring-[#1E4632]/30'
                      : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#9C6631]'
                  }`}
                >
                  {renderDateSvg(sample)}
                  <div className="min-w-0">
                    <p className="text-xs font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                      {lang === 'ar' ? sample.labelAr : sample.labelEn}
                    </p>
                    <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] leading-snug mt-0.5">
                      {lang === 'ar' ? sample.noteAr : sample.noteEn}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {hint && (
        <p className="text-sm font-medium text-[#7A1C24] dark:text-[#E2858D]" role="status">
          {hint}
        </p>
      )}

      {/* 3 Interactive Woven Khoos Baskets */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
        {(
          [
            {
              id: 'Khalas' as const,
              titleEn: 'Khalas Basket',
              titleAr: 'سلة تمور الخلاص',
              cueEn: 'Honey-amber · Soft skin',
              cueAr: 'كهرماني لامع · طري',
              rimColor: '#B86A28',
            },
            {
              id: 'Dabbas' as const,
              titleEn: 'Dabbas Basket',
              titleAr: 'سلة تمور الدباس',
              cueEn: 'Rounded · Light caramel',
              cueAr: 'دائري · بني فاتح',
              rimColor: '#8C522B',
            },
            {
              id: 'Fardh' as const,
              titleEn: 'Fardh Basket',
              titleAr: 'سلة تمور الفرض',
              cueEn: 'Oblong · Deep mahogany',
              cueAr: 'مستطيل · عنابي داكن',
              rimColor: '#5A1F24',
            },
          ] as const
        ).map((basket) => {
          const items = sortedMap[basket.id];
          const isHovered = dragHoverBasket === basket.id;
          return (
            <button
              key={basket.id}
              type="button"
              onDragOver={(e) => {
                e.preventDefault();
                setDragHoverBasket(basket.id);
              }}
              onDragLeave={() => setDragHoverBasket(null)}
              onDrop={(e) => {
                e.preventDefault();
                setDragHoverBasket(null);
                const dateId = e.dataTransfer.getData('text/plain');
                if (dateId) placeDateInBasket(dateId, basket.id);
              }}
              onClick={() => {
                if (selectedDateId) {
                  placeDateInBasket(selectedDateId, basket.id);
                } else {
                  onPlayClick();
                }
              }}
              className={`rounded-2xl border-2 p-4 flex flex-col items-center text-center gap-2.5 transition-all ${
                isHovered || selectedDateId
                  ? 'border-dashed border-[#1E4632] dark:border-[#7CD4A6] bg-[#1E4632]/6 dark:bg-[#266346]/15'
                  : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117]'
              }`}
            >
              {/* Woven Basket SVG + Sorted Dates inside */}
              <div className="relative flex items-center justify-center">
                <svg viewBox="0 0 110 72" className="w-28 h-18" aria-hidden="true">
                  <path d="M14 24 H96 L86 64 H24 Z" fill="#C6B392" stroke="#9C6631" strokeWidth="2" />
                  <rect x="10" y="18" width="90" height="8" rx="4" fill={basket.rimColor} />
                  <line x1="22" y1="36" x2="88" y2="36" stroke="#9C6631" strokeWidth="1.5" strokeDasharray="5 3" />
                  <line x1="26" y1="50" x2="84" y2="50" stroke="#9C6631" strokeWidth="1.5" strokeDasharray="5 3" />
                </svg>
                {items.length > 0 && (
                  <div className="absolute -top-1 flex items-center gap-1">
                    {items.map((d) => (
                      <span key={d.id}>{renderDateSvg(d, true)}</span>
                    ))}
                  </div>
                )}
              </div>

              <div>
                <p className="text-sm font-bold text-[#7A1C24] dark:text-[#E2858D]">
                  {lang === 'ar' ? basket.titleAr : basket.titleEn}
                </p>
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? basket.cueAr : basket.cueEn}
                </p>
                <p className="text-xs font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6] mt-1">
                  {items.length} / 2
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {completed && (
        <HeritageExplorerBadge
          craftId={craft.id}
          craftTitle={lang === 'ar' ? craft.arabicTitle : craft.title}
          lang={lang}
        />
      )}
    </div>
  );
};

/* -------------------------------------------------------------------------- */
/* 4. CLAY DATE POTS (KHARAS) & DIBS: SUN-DRY -> PACK KHARAS -> POUR DIBS     */
/* -------------------------------------------------------------------------- */
const KharasDibsGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const [freshCrateCount, setFreshCrateCount] = useState(3);
  const [sunMatDates, setSunMatDates] = useState(0);
  const [sunCurePct, setSunCurePct] = useState(0);
  const [kharasDates, setKharasDates] = useState(0);
  const [sealedWithLifah, setSealedWithLifah] = useState(false);
  const [weightedStone, setWeightedStone] = useState(false);
  const [dibsPct, setDibsPct] = useState(0);
  const [heldItem, setHeldItem] = useState<'fresh' | 'cured' | null>(null);

  const badgeAwardedRef = useRef(false);
  const sunCured = sunMatDates === 3 && sunCurePct >= 100;
  const potPacked = kharasDates === 3;
  const completed = dibsPct >= 100;

  useEffect(() => {
    if (completed && !badgeAwardedRef.current) {
      badgeAwardedRef.current = true;
      onBadgeEarned(craft.id);
    }
  }, [completed, craft.id, onBadgeEarned]);

  const handleReset = () => {
    onPlayClick();
    badgeAwardedRef.current = false;
    setFreshCrateCount(3);
    setSunMatDates(0);
    setSunCurePct(0);
    setKharasDates(0);
    setSealedWithLifah(false);
    setWeightedStone(false);
    setDibsPct(0);
    setHeldItem(null);
  };

  const moveFreshToSunMat = () => {
    if (freshCrateCount <= 0) return;
    onLoomTap(sunMatDates);
    setFreshCrateCount((c) => c - 1);
    setSunMatDates((d) => d + 1);
    setHeldItem(null);
  };

  const handleSunTurn = () => {
    if (sunMatDates < 3 || sunCured) return;
    onLoomTap(2);
    setSunCurePct((p) => Math.min(100, p + 34));
  };

  const moveCuredToKharas = () => {
    if (!sunCured || kharasDates >= 3) return;
    onLoomTap(kharasDates + 1);
    setKharasDates((k) => k + 1);
    setHeldItem(null);
  };

  const handlePourDibs = () => {
    if (!weightedStone || completed) return;
    onLoomTap(4);
    setDibsPct((p) => Math.min(100, p + 34));
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'لعبة الخرس والمدبسة · تجفيف وتعبئة وعصر' : 'SUN-CURING & CLAY KHARAS GAME'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
            {lang === 'ar'
              ? '١) انقل التمر الطازج إلى حصيرة الشمس وجفّفه. ٢) انقل التمر المجفف إلى جرة الخرس الفخارية. ٣) أغلقه بالليف وثقل المدبسة، ثم املأ جرة الدبس!'
              : '1) Move fresh dates onto the desert sun mat and cure them in the sun. 2) Move sun-cured dates into the clay Kharas pot. 3) Seal, weight, and pour amber dibs!'}
          </p>
        </div>
        {(freshCrateCount < 3 || sunCurePct > 0) && (
          <button
            type="button"
            onClick={handleReset}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] inline-flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>{lang === 'ar' ? 'إعادة' : 'Reset'}</span>
          </button>
        )}
      </div>

      {/* Interactive 3-Station Courtyard */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
        {/* Station 1: Fresh Harvest Crate */}
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 flex flex-col justify-between gap-3">
          <div>
            <p className="text-xs font-bold uppercase tracking-wider text-[#9C6631] dark:text-[#D4A36A]">
              {lang === 'ar' ? '١. سلة التمر الطازج' : '1. Fresh Harvest Crate'}
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] mt-1">
              {freshCrateCount > 0
                ? lang === 'ar'
                  ? `متبقٍ ${freshCrateCount} دفعات — اسحبها أو اخترها لنشرها تحت الشمس.`
                  : `${freshCrateCount} fresh batches ready to move onto the sun mat.`
                : lang === 'ar'
                  ? 'تم نقل جميع التمور إلى الشمس ✓'
                  : 'All dates moved to the sun mat ✓'}
            </p>
          </div>

          <div className="flex items-center justify-center gap-2 py-2">
            {Array.from({ length: freshCrateCount }).map((_, idx) => (
              <button
                key={idx}
                type="button"
                draggable
                onDragStart={(e) => {
                  e.dataTransfer.setData('text/plain', 'fresh-date');
                  setHeldItem('fresh');
                }}
                onClick={() => {
                  onPlayClick();
                  setHeldItem('fresh');
                }}
                className={`p-2 rounded-xl border transition-all cursor-grab active:cursor-grabbing ${
                  heldItem === 'fresh'
                    ? 'border-[#1E4632] bg-[#1E4632]/10 ring-2 ring-[#1E4632]/30'
                    : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24]'
                }`}
                aria-label="Fresh date batch"
              >
                <svg viewBox="0 0 36 36" className="w-9 h-9">
                  <ellipse cx="13" cy="18" rx="6" ry="9" fill="#B86A28" />
                  <ellipse cx="23" cy="18" rx="6" ry="9" fill="#A6551E" />
                </svg>
              </button>
            ))}
          </div>
        </div>

        {/* Station 2: Desert Sun-Drying Mat */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.getData('text/plain') === 'fresh-date') {
              moveFreshToSunMat();
            }
          }}
          onClick={() => {
            if (heldItem === 'fresh') moveFreshToSunMat();
          }}
          className={`rounded-xl border-2 p-4 flex flex-col justify-between gap-3 transition-colors ${
            heldItem === 'fresh'
              ? 'border-dashed border-[#9C6631] bg-[#9C6631]/8'
              : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117]'
          }`}
        >
          <div className="flex items-center justify-between gap-2">
            <p className="text-xs font-bold uppercase tracking-wider text-[#9C6631] dark:text-[#D4A36A]">
              {lang === 'ar' ? '٢. حصيرة التجفيف بالشمس' : '2. Desert Sun-Drying Mat'}
            </p>
            <Sun className={`w-4 h-4 ${sunCured ? 'text-[#9C6631] dark:text-[#D4A36A]' : 'text-[#57534E]'}`} />
          </div>

          <div className="rounded-lg bg-[#EFECE6] dark:bg-[#131B24] p-3 flex items-center justify-center gap-2 min-h-[68px]">
            {Array.from({ length: Math.max(0, sunMatDates - kharasDates) }).map((_, i) => (
              <button
                key={i}
                type="button"
                draggable={sunCured}
                onDragStart={(e) => {
                  if (!sunCured) return;
                  e.dataTransfer.setData('text/plain', 'cured-date');
                  setHeldItem('cured');
                }}
                onClick={(e) => {
                  e.stopPropagation();
                  if (sunCured) {
                    onPlayClick();
                    setHeldItem('cured');
                  }
                }}
                className={`p-1.5 rounded-lg border ${
                  sunCured
                    ? 'border-[#9C6631] bg-[#FFFFFF] dark:bg-[#0B1117] cursor-grab'
                    : 'border-transparent'
                }`}
              >
                <svg viewBox="0 0 36 36" className="w-8 h-8">
                  <ellipse cx="13" cy="18" rx="6" ry="9" fill={sunCured ? '#7A3E1D' : '#B86A28'} />
                  <ellipse cx="23" cy="18" rx="6" ry="9" fill={sunCured ? '#6A3217' : '#A6551E'} />
                </svg>
              </button>
            ))}
            {sunMatDates === 0 && (
              <span className="text-xs text-[#57534E] dark:text-[#9BA8B5] text-center">
                {lang === 'ar' ? 'ضع التمر الطازج هنا' : 'Drop or tap to place fresh dates here'}
              </span>
            )}
          </div>

          {sunMatDates === 3 && !sunCured && (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleSunTurn();
              }}
              className="min-h-[42px] w-full px-3 py-2 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-xs font-bold tabular-nums"
            >
              {lang === 'ar' ? `تقليب التمر تحت الشمس (${sunCurePct}%)` : `Turn Dates in Sun (${sunCurePct}%)`}
            </button>
          )}
          {sunCured && kharasDates < 3 && (
            <p className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
              {lang === 'ar'
                ? 'تم التجفيف! اسحب أو انقل التمر الآن إلى جرة الخرس.'
                : 'Sun-cured! Now drag or move dates into the Clay Kharas Pot →'}
            </p>
          )}
        </div>

        {/* Station 3: Fired Clay Kharas Pot & Madbasa Tap */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            if (e.dataTransfer.getData('text/plain') === 'cured-date') {
              moveCuredToKharas();
            }
          }}
          onClick={() => {
            if (heldItem === 'cured') moveCuredToKharas();
          }}
          className={`rounded-xl border-2 p-4 flex flex-col justify-between gap-3 transition-colors ${
            heldItem === 'cured'
              ? 'border-dashed border-[#1E4632] bg-[#1E4632]/8'
              : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117]'
          }`}
        >
          <p className="text-xs font-bold uppercase tracking-wider text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? '٣. جرة الخرس والمدبسة' : '3. Clay Kharas Pot & Dibs'}
          </p>

          <div className="flex items-center justify-center gap-4">
            <svg viewBox="0 0 100 104" className="w-24 h-24" aria-label="Clay Kharas date pot">
              <path d="M30 22 H70 L64 32 C76 42, 78 76, 62 88 H38 C22 76, 24 42, 36 32 Z" fill="#C88255" stroke="#7A3E1D" strokeWidth="2.5" />
              {/* Packed date layers inside Kharas */}
              {kharasDates >= 1 && <ellipse cx="50" cy="76" rx="16" ry="7" fill="#5A2814" />}
              {kharasDates >= 2 && <ellipse cx="50" cy="61" rx="19" ry="8" fill="#6E331B" />}
              {kharasDates >= 3 && <ellipse cx="50" cy="46" rx="16" ry="7" fill="#7A3E1D" />}
              {sealedWithLifah && <rect x="30" y="18" width="40" height="7" rx="3" fill="#C6B392" stroke="#9C6631" strokeWidth="1.5" />}
              {weightedStone && <rect x="35" y="7" width="30" height="10" rx="3" fill="#57534E" stroke="#1C1917" strokeWidth="1.5" />}
            </svg>

            {/* Dibs Pitcher */}
            <svg viewBox="0 0 60 80" className="w-14 h-20" aria-label="Amber dibs pitcher">
              <rect x="16" y="24" width="28" height="44" rx="8" fill="none" stroke="#9C6631" strokeWidth="2.5" />
              {dibsPct > 0 && (
                <rect
                  x="18"
                  y={66 - Math.round((dibsPct / 100) * 38)}
                  width="24"
                  height={Math.round((dibsPct / 100) * 38)}
                  rx="5"
                  fill="#6E2B14"
                />
              )}
              <text x="30" y="78" textAnchor="middle" className="fill-[#9C6631] dark:fill-[#D4A36A]" fontSize="9" fontWeight="bold">
                {dibsPct}%
              </text>
            </svg>
          </div>

          {!potPacked ? (
            <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] text-center tabular-nums">
              {lang === 'ar'
                ? `الطبقات داخل الخرس: ${kharasDates}/٣`
                : `Kharas Layers Packed: ${kharasDates}/3`}
            </p>
          ) : !sealedWithLifah ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onLoomTap(3);
                setSealedWithLifah(true);
              }}
              className="min-h-[42px] w-full px-3 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold"
            >
              {lang === 'ar' ? 'ضع غطاء ليف النخل على الخرس' : 'Place Palm-Fiber Seal'}
            </button>
          ) : !weightedStone ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onLoomTap(4);
                setWeightedStone(true);
              }}
              className="min-h-[42px] w-full px-3 py-2 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-xs font-semibold"
            >
              {lang === 'ar' ? 'ضع ثقل المدبسة الحجري' : 'Set Madbasa Press Stone'}
            </button>
          ) : !completed ? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePourDibs();
              }}
              className="min-h-[42px] w-full px-3 py-2 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-xs font-semibold"
            >
              {lang === 'ar' ? `افتح صنبور الدبس (${dibsPct}%)` : `Open Tap & Collect Dibs (${dibsPct}%)`}
            </button>
          ) : null}
        </div>
      </div>

      {completed && (
        <HeritageExplorerBadge
          craftId={craft.id}
          craftTitle={lang === 'ar' ? craft.arabicTitle : craft.title}
          lang={lang}
        />
      )}
    </div>
  );
};




/* -------------------------------------------------------------------------- */
/* 9. AL-QIRBA: TIMED ARCADE WATER CARRIER & TANNING BENCH                    */
/* -------------------------------------------------------------------------- */
const AlQirbaGame: React.FC<CraftMiniGamesProps> = (props) => {
  return <AlQirbaArcadeGame {...props} />;
};

/* -------------------------------------------------------------------------- */
/* 10. FALCONRY GEAR: TIMED ARCADE SADDLERY & LEATHER WORKSHOP                */
/* -------------------------------------------------------------------------- */
const FalconryGearGame: React.FC<CraftMiniGamesProps> = (props) => {
  return <FalconryGearArcadeGame {...props} />;
};


/* -------------------------------------------------------------------------- */
/* 12. AL-MANDOOS: TIMED ARCADE BRASS INLAY & STUDDING WORKSHOP               */
/* -------------------------------------------------------------------------- */
const AlMandoosChestGame: React.FC<CraftMiniGamesProps> = (props) => {
  return <AlMandoosChestArcadeGame {...props} />;
};

export const CraftMiniGames: React.FC<CraftMiniGamesProps> = (props) => {
  return (
    <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5 sm:p-7">
      {props.craft.id === 'al-sadu' && <AlSaduComplexGame {...props} />}
      {props.craft.id === 'khoos' && <KhoosSafeefahGame {...props} />}
      {props.craft.id === 'liwa-dates' && <LiwaDatesGradingGame {...props} />}
      {props.craft.id === 'kharas' && <KharasDibsGame {...props} />}
      {props.craft.id === 'dallah' && <DallahBrewPourGame {...props} />}
      {props.craft.id === 'tallie' && <TallieStitchArcadeGame {...props} />}
      {props.craft.id === 'bukhoor' && <BukhoorGatherArcadeGame {...props} />}
      {props.craft.id === 'al-burqa' && <AlBurqaStudioGame {...props} />}
      {props.craft.id === 'al-qirba' && <AlQirbaArcadeGame {...props} />}
      {props.craft.id === 'falconry' && <FalconryGearArcadeGame {...props} />}
      {props.craft.id === 'mukhallat' && <MukhallatTimingArcadeGame {...props} />}
      {props.craft.id === 'al-mandoos' && <AlMandoosChestArcadeGame {...props} />}
    </div>
  );
};
