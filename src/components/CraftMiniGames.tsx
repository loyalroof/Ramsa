import React, { useEffect, useRef, useState } from 'react';
import {
  Check,
  Droplets,
  Flame,
  Hammer,
  Hand,
  RotateCcw,
  Scissors,
  ShieldCheck,
  Sparkles,
  Sun,
  Wind,
} from 'lucide-react';
import { WOOL_THREADS } from '../data/heritageData';
import type { Lang } from '../i18n/translations';
import type { CraftId, CraftStory, WoolColorId } from '../types';
import { HeritageExplorerBadge } from './SaduTrimDivider';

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
/* 2. KHOOS PALM BRAIDING & SAROOD COILING WORKBENCH                          */
/* -------------------------------------------------------------------------- */
const KhoosSaroodGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  type FrondType = 'raw' | 'soaked' | 'crimson' | 'green';
  const [selectedFrond, setSelectedFrond] = useState<FrondType | null>(null);
  const [frondSoaked, setFrondSoaked] = useState(false);
  const [coiledRings, setCoiledRings] = useState<('soaked' | 'crimson' | 'green')[]>([]);
  const [rimStitches, setRimStitches] = useState(0);
  const [msg, setMsg] = useState<string | null>(null);

  const completed = coiledRings.length === 3 && rimStitches >= 4;

  const handleReset = () => {
    onPlayClick();
    setSelectedFrond(null);
    setFrondSoaked(false);
    setCoiledRings([]);
    setRimStitches(0);
    setMsg(null);
  };

  const handleSoakFronds = (fromDrag = false) => {
    if (!fromDrag && selectedFrond !== 'raw') {
      setMsg(
        lang === 'ar'
          ? 'اختر الخوص اليابس أولاً ثم انقعه في حوض الماء ليلين.'
          : 'Select or drag the dry palm fronds into the soaking water basin first.'
      );
      return;
    }
    onLoomTap(1);
    setFrondSoaked(true);
    setSelectedFrond(null);
    setMsg(
      lang === 'ar'
        ? 'تم تليين الخوص! الآن انقل الضفيرة الطبيعية والعنابية والخضراء إلى حلقة السرود.'
        : 'Fronds are supple! Now coil Natural, Crimson, and Palm-Green strips onto the Sarood board.'
    );
  };

  const handlePlaceRing = (type: 'soaked' | 'crimson' | 'green') => {
    if (!frondSoaked) {
      setMsg(lang === 'ar' ? 'انقع الخوص في الماء أولاً!' : 'Soak the dry palm fronds in the water basin first!');
      return;
    }
    const order: ('soaked' | 'crimson' | 'green')[] = ['soaked', 'crimson', 'green'];
    const expected = order[coiledRings.length];
    if (!expected) return;

    if (type === expected) {
      onLoomTap(coiledRings.length + 2);
      setCoiledRings((prev) => [...prev, type]);
      setSelectedFrond(null);
      setMsg(null);
    } else {
      onLoomTap(0);
      setMsg(
        lang === 'ar'
          ? `الحلقة التالية تتطلب: ${expected === 'soaked' ? 'الخوص الطبيعي' : expected === 'crimson' ? 'الخوص العنابي' : 'الخوص الأخضر'}.`
          : `Next ring requires the ${expected === 'soaked' ? 'Natural Safeefah' : expected === 'crimson' ? 'Crimson Frond' : 'Palm-Green Frond'} strip.`
      );
    }
  };

  const handleStitchRim = () => {
    if (coiledRings.length < 3 || completed) return;
    onLoomTap(rimStitches + 1);
    const next = rimStitches + 1;
    setRimStitches(next);
    if (next === 4) {
      onBadgeEarned(craft.id);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'طاولة سف الخوص التفاعلية' : 'INTERACTIVE KHOOS COILING WORKBENCH'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
            {lang === 'ar'
              ? 'اسحب أو انقل الخوص إلى حوض النقع، ثم لفّ الحلقات الثلاث على قرص السرود، واخِط الحافة ٤ غرز.'
              : 'Soak dry palm fronds in the water basin, coil all 3 safeefah rings onto the Sarood mat, then pull 4 rim stitches.'}
          </p>
        </div>
        {(frondSoaked || coiledRings.length > 0) && (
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

      {/* Material Palette */}
      <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
        {[
          {
            id: 'raw' as const,
            en: 'Dry Palm Fronds',
            ar: 'خوص جاف',
            color: '#D8CDB8',
            disabled: frondSoaked,
          },
          {
            id: 'soaked' as const,
            en: 'Natural Safeefah',
            ar: 'سفيفة طبيعية',
            color: '#C6B392',
            disabled: !frondSoaked || coiledRings.includes('soaked'),
          },
          {
            id: 'crimson' as const,
            en: 'Crimson Frond',
            ar: 'خوص عنابي',
            color: '#7A1C24',
            disabled: !frondSoaked || coiledRings.includes('crimson'),
          },
          {
            id: 'green' as const,
            en: 'Palm-Green Frond',
            ar: 'خوص أخضر',
            color: '#1E4632',
            disabled: !frondSoaked || coiledRings.includes('green'),
          },
        ].map((item) => {
          const isSelected = selectedFrond === item.id;
          return (
            <button
              key={item.id}
              type="button"
              draggable={!item.disabled}
              disabled={item.disabled}
              onDragStart={(e) => {
                e.dataTransfer.setData('text/plain', item.id);
                setSelectedFrond(item.id);
              }}
              onClick={() => {
                onPlayClick();
                setSelectedFrond(isSelected ? null : item.id);
              }}
              className={`min-h-[54px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center gap-2.5 transition-all disabled:opacity-40 ${
                isSelected
                  ? 'border-[#1E4632] dark:border-[#7CD4A6] bg-[#1E4632]/10 dark:bg-[#266346]/20 ring-2 ring-[#1E4632]/30'
                  : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] hover:border-[#9C6631]'
              }`}
            >
              <span className="w-5 h-5 rounded shrink-0 border border-black/15" style={{ backgroundColor: item.color }} />
              <span className="text-[#1C1917] dark:text-[#EDEAE4] text-start leading-tight">
                {lang === 'ar' ? item.ar : item.en}
              </span>
            </button>
          );
        })}
      </div>

      {/* Interactive Soaking Basin + Sarood Mat Drop Targets */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Water Basin */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData('text/plain');
            if (id === 'raw') handleSoakFronds(true);
          }}
          onClick={() => !frondSoaked && handleSoakFronds(false)}
          role="button"
          tabIndex={0}
          onKeyDown={(e) => (e.key === 'Enter' || e.key === ' ') && !frondSoaked && handleSoakFronds(false)}
          className={`md:col-span-4 rounded-xl border-2 border-dashed p-4 flex flex-col items-center justify-center text-center gap-2 cursor-pointer transition-colors ${
            frondSoaked
              ? 'border-[#1E4632]/40 bg-[#1E4632]/8 dark:bg-[#266346]/15'
              : 'border-[#9C6631]/50 bg-[#FAF9F6] dark:bg-[#0B1117] hover:border-[#1E4632]'
          }`}
        >
          <svg viewBox="0 0 80 56" className="w-20 h-14" aria-hidden="true">
            <ellipse cx="40" cy="22" rx="34" ry="12" fill={frondSoaked ? '#266346' : '#8BA7B5'} fillOpacity="0.35" stroke="#9C6631" strokeWidth="2" />
            <path d="M8 22 C10 44, 70 44, 72 22" fill="#C2A482" fillOpacity="0.55" stroke="#9C6631" strokeWidth="2" />
            {frondSoaked && <path d="M22 21 Q40 27 58 21" stroke="#1E4632" strokeWidth="4" strokeLinecap="round" fill="none" />}
          </svg>
          <p className="text-xs font-bold text-[#1C1917] dark:text-[#EDEAE4]">
            {frondSoaked
              ? lang === 'ar'
                ? 'تم نقع الخوص ✓'
                : 'Fronds Soaked ✓'
              : lang === 'ar'
                ? 'حوض الماء (ضع الخوص الجاف هنا)'
                : 'Water Basin (Drop or Tap to Soak)'}
          </p>
        </div>

        {/* Sarood Coiling Loom */}
        <div
          onDragOver={(e) => e.preventDefault()}
          onDrop={(e) => {
            e.preventDefault();
            const id = e.dataTransfer.getData('text/plain');
            if (id === 'soaked' || id === 'crimson' || id === 'green') {
              handlePlaceRing(id);
            }
          }}
          onClick={() => {
            if (selectedFrond === 'soaked' || selectedFrond === 'crimson' || selectedFrond === 'green') {
              handlePlaceRing(selectedFrond);
            }
          }}
          className="md:col-span-8 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 flex flex-col sm:flex-row items-center gap-5"
        >
          <svg viewBox="0 0 180 180" className="w-40 h-40 shrink-0" role="img" aria-label="Sarood mat coiling board">
            <circle cx="90" cy="90" r="82" className="fill-[#EFECE6] dark:fill-[#131B24] stroke-[#D6CFC4] dark:stroke-[#24313F]" strokeWidth="2" strokeDasharray="5 4" />
            {frondSoaked && <circle cx="90" cy="90" r="14" fill="#D8CDB8" stroke="#9C6631" strokeWidth="2" />}
            {coiledRings.length >= 1 && <circle cx="90" cy="90" r="30" fill="none" stroke="#C6B392" strokeWidth="14" />}
            {coiledRings.length >= 2 && <circle cx="90" cy="90" r="48" fill="none" stroke="#7A1C24" strokeWidth="12" strokeDasharray="7 3" />}
            {coiledRings.length >= 3 && <circle cx="90" cy="90" r="64" fill="none" stroke="#1E4632" strokeWidth="11" />}
            {rimStitches > 0 && (
              <circle
                cx="90"
                cy="90"
                r="76"
                fill="none"
                stroke="#9C6631"
                strokeWidth="7"
                strokeDasharray="10 6"
                strokeDashoffset={rimStitches * 12}
                opacity={0.35 + rimStitches * 0.16}
              />
            )}
          </svg>

          <div className="flex-1 space-y-3 text-center sm:text-start">
            <p className="text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] tabular-nums">
              {lang === 'ar'
                ? `الحلقات: ${coiledRings.length}/٣ · غرز الحافة: ${rimStitches}/٤`
                : `Coiled Rings: ${coiledRings.length}/3 · Rim Stitches: ${rimStitches}/4`}
            </p>
            <p className="text-xs text-[#57534E] dark:text-[#9BA8B5]">
              {coiledRings.length < 3
                ? lang === 'ar'
                  ? 'اختر أو اسحب الخوص المنقوع والملوّن إلى قرص السرود بالترتيب: طبيعي ← عنابي ← أخضر.'
                  : 'Drag or select & tap to place strips onto the Sarood mat in order: Natural → Crimson → Palm-Green.'
                : !completed
                  ? lang === 'ar'
                    ? 'الآن اسحب الخيط بإبرة العظم لتثبيت حافة السرود (٤ غرز)!'
                    : 'Now pull the bone needle to stitch and lock the Sarood outer rim (4 stitches)!'
                  : lang === 'ar'
                    ? 'اكتمل سرود الخوص ببراعة!'
                    : 'Your woven Liwa Sarood mat is complete!'}
            </p>
            {coiledRings.length === 3 && !completed && (
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  handleStitchRim();
                }}
                className="min-h-[46px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold active:scale-[0.98] transition-transform"
              >
                {lang === 'ar' ? `خياطة غرزة الحافة (${rimStitches + 1}/٤)` : `Pull Rim Stitch (${rimStitches + 1}/4)`}
              </button>
            )}
          </div>
        </div>
      </div>

      {msg && (
        <p className="text-sm font-medium text-[#7A1C24] dark:text-[#E2858D]" role="status">
          {msg}
        </p>
      )}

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
/* 5. EMIRATI DALLAH: BREW + PLACE LIFAH IN SPOUT + POUR FINJAN W/ RIGHT HAND */
/* -------------------------------------------------------------------------- */
const DallahMajlisGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const [beansAdded, setBeansAdded] = useState(false);
  const [cardamomAdded, setCardamomAdded] = useState(false);
  const [lifahPlaced, setLifahPlaced] = useState(false);
  const [selectedHand, setSelectedHand] = useState<'left' | 'right' | null>(null);
  const [handWarning, setHandWarning] = useState<string | null>(null);
  const [finjanFill, setFinjanFill] = useState(0);
  const [isPouring, setIsPouring] = useState(false);
  const pourIntervalRef = useRef<number | null>(null);
  const badgeAwardedRef = useRef(false);

  const stageBrewDone = beansAdded && cardamomAdded;
  const completed = lifahPlaced && selectedHand === 'right' && finjanFill >= 50;

  const stopPour = () => {
    setIsPouring(false);
    if (pourIntervalRef.current) {
      window.clearInterval(pourIntervalRef.current);
      pourIntervalRef.current = null;
    }
  };

  useEffect(() => {
    if (!isPouring) return;
    window.addEventListener('pointerup', stopPour);
    window.addEventListener('pointercancel', stopPour);
    return () => {
      window.removeEventListener('pointerup', stopPour);
      window.removeEventListener('pointercancel', stopPour);
    };
  }, [isPouring]);

  useEffect(() => {
    return () => {
      if (pourIntervalRef.current) window.clearInterval(pourIntervalRef.current);
    };
  }, []);

  useEffect(() => {
    if (completed) {
      if (pourIntervalRef.current) {
        window.clearInterval(pourIntervalRef.current);
        pourIntervalRef.current = null;
      }
      setIsPouring(false);
      if (!badgeAwardedRef.current) {
        badgeAwardedRef.current = true;
        onBadgeEarned(craft.id);
      }
    }
  }, [completed, craft.id, onBadgeEarned]);

  const startPour = () => {
    if (!lifahPlaced || selectedHand !== 'right' || completed || pourIntervalRef.current) return;
    onLoomTap(3);
    setIsPouring(true);
    pourIntervalRef.current = window.setInterval(() => {
      setFinjanFill((prev) => Math.min(60, prev + 10));
    }, 180);
  };

  const handleReset = () => {
    stopPour();
    onPlayClick();
    badgeAwardedRef.current = false;
    setBeansAdded(false);
    setCardamomAdded(false);
    setLifahPlaced(false);
    setSelectedHand(null);
    setHandWarning(null);
    setFinjanFill(0);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'مجلس القهوة · وضع الليف والصب باليد اليمنى' : 'MAJLIS DALLAH & RIGHT-HAND FINJAN'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
            {lang === 'ar'
              ? 'أضف البن والهيل، ثم اسحب أو ثبّت ليف النخل في مصبّ الدلة، واختر اليد اليمنى لحمل الفنجان وصُبّ القهوة.'
              : 'Add roasted beans and cardamom, place the palm-fiber lifah filter inside the Dallah spout, hold the Finjan with your Right Hand, and tilt-pour!'}
          </p>
        </div>

        {(beansAdded || cardamomAdded || lifahPlaced) && (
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

      {/* Interactive Dallah + Spout Target + Finjan Canvas */}
      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
        <div className="lg:col-span-6 flex flex-col items-center">
          <svg viewBox="0 0 260 175" className="w-full max-w-[280px]" role="img" aria-label="Emirati brass Dallah and Finjan pouring scene">
            {/* Dallah Group (tilts when pouring!) */}
            <g transform={isPouring || completed ? 'translate(18, 6) rotate(-18 140 95)' : ''}>
              <path d="M118 138 H162 L156 92 C164 78, 156 58, 140 58 C124 58, 116 78, 124 92 Z" fill="#C99349" stroke="#7A4A18" strokeWidth="2" />
              <path d="M126 58 L140 30 L154 58 Z" fill="#9C6631" stroke="#7A4A18" strokeWidth="1.5" />
              <path d="M122 86 C90 80, 74 58, 64 46 C78 55, 96 68, 124 73" stroke="#C99349" strokeWidth="8" strokeLinecap="round" fill="none" />
              <path d="M158 70 C182 70, 186 112, 158 122" stroke="#C99349" strokeWidth="6" fill="none" />
              {/* Highlighted Spout Target for Lifah Filter */}
              <circle
                cx="68"
                cy="50"
                r="11"
                fill={lifahPlaced ? '#C6B392' : 'none'}
                stroke={lifahPlaced ? '#1E4632' : '#7A1C24'}
                strokeWidth="2.5"
                strokeDasharray={lifahPlaced ? undefined : '4 2'}
              />
            </g>

            {/* Pouring Stream */}
            {isPouring && (
              <path d="M62 66 Q50 95 46 124" stroke="#B5803B" strokeWidth="3.5" strokeLinecap="round" fill="none" />
            )}

            {/* Finjan Cup held on Left/Right */}
            <g transform="translate(22, 118)">
              <path d="M8 6 H40 L34 32 H14 Z" fill="#EDEAE4" stroke="#7A1C24" strokeWidth="2" />
              {finjanFill > 0 && (
                <path
                  d={`M12 ${30 - Math.round((finjanFill / 60) * 18)} H36 L33 30 H15 Z`}
                  fill="#B5803B"
                />
              )}
              <text x="24" y="45" textAnchor="middle" fontSize="9" fontWeight="bold" className="fill-[#9C6631] dark:fill-[#D4A36A]">
                {selectedHand === 'right'
                  ? lang === 'ar'
                    ? 'اليد اليمنى ✓'
                    : 'Right Hand ✓'
                  : lang === 'ar'
                    ? 'الفنجان'
                    : 'Finjan'}
              </text>
            </g>
          </svg>
        </div>

        {/* Interactive Controls */}
        <div className="lg:col-span-6 space-y-3.5">
          {/* Step A: Beans & Cardamom */}
          <div className="grid grid-cols-2 gap-2.5">
            <button
              type="button"
              disabled={beansAdded}
              onClick={() => {
                onLoomTap(0);
                setBeansAdded(true);
              }}
              className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                beansAdded
                  ? 'bg-[#1E4632]/12 border-[#1E4632]/40 text-[#1E4632] dark:text-[#7CD4A6]'
                  : 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#E6E2DC] dark:border-[#24313F] hover:border-[#9C6631]'
              }`}
            >
              {beansAdded
                ? lang === 'ar'
                  ? 'تمت إضافة البن ✓'
                  : 'Beans Roasted ✓'
                : lang === 'ar'
                  ? '+ أضف البن المحمّص'
                  : '+ Add Lightly Roasted Beans'}
            </button>

            <button
              type="button"
              disabled={cardamomAdded}
              onClick={() => {
                onLoomTap(1);
                setCardamomAdded(true);
              }}
              className={`min-h-[46px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                cardamomAdded
                  ? 'bg-[#1E4632]/12 border-[#1E4632]/40 text-[#1E4632] dark:text-[#7CD4A6]'
                  : 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#E6E2DC] dark:border-[#24313F] hover:border-[#9C6631]'
              }`}
            >
              {cardamomAdded
                ? lang === 'ar'
                  ? 'تمت إضافة الهيل ✓'
                  : 'Cardamom Added ✓'
                : lang === 'ar'
                  ? '+ أضف الهيل المطحون'
                  : '+ Crush & Add Cardamom'}
            </button>
          </div>

          {/* Step B: Drag/Place Palm-Fiber Lifah Filter into Dallah Spout */}
          {stageBrewDone && !lifahPlaced && (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <div
                draggable
                onDragStart={(e) => e.dataTransfer.setData('text/plain', 'lifah')}
                className="min-h-[48px] px-3.5 py-2 rounded-xl border border-[#9C6631] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-bold text-[#1C1917] dark:text-[#EDEAE4] flex items-center justify-center gap-2 cursor-grab"
              >
                <span className="w-4 h-4 rounded-full bg-[#C6B392] border border-[#9C6631] shrink-0" />
                <span>{lang === 'ar' ? 'ليف النخل (اسحبه للمصب)' : 'Palm Lifah Filter (Drag)'}</span>
              </div>

              <button
                type="button"
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  if (e.dataTransfer.getData('text/plain') === 'lifah') {
                    onLoomTap(2);
                    setLifahPlaced(true);
                  }
                }}
                onClick={() => {
                  onLoomTap(2);
                  setLifahPlaced(true);
                }}
                className="min-h-[48px] px-3.5 py-2 rounded-xl border-2 border-dashed border-[#7A1C24] dark:border-[#E2858D] text-xs font-bold text-[#7A1C24] dark:text-[#E2858D] hover:bg-[#7A1C24]/5"
              >
                {lang === 'ar' ? 'ثبّت الليف داخل مصبّ الدلة' : 'Insert Lifah Inside Dallah Spout'}
              </button>
            </div>
          )}

          {/* Step C: Hold Finjan in Right Hand */}
          {lifahPlaced && selectedHand !== 'right' && (
            <div className="space-y-2">
              <p className="text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5]">
                {lang === 'ar' ? 'بأي يد تمسك الفنجان وتقدّمه للضيف؟' : 'Which hand holds the Finjan in the Emirati Majlis?'}
              </p>
              <div className="grid grid-cols-2 gap-2.5">
                <button
                  type="button"
                  onClick={() => {
                    onLoomTap(0);
                    setSelectedHand('left');
                    setHandWarning(
                      lang === 'ar'
                        ? 'في آداب المجلس الإماراتي، يُمسك الفنجان ويُقدّم دائماً باليد اليمنى!'
                        : 'In Emirati majlis etiquette, always hold and offer the Finjan with your Right Hand!'
                    );
                  }}
                  className="min-h-[46px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Hand className="w-4 h-4 -scale-x-100" />
                  <span>{lang === 'ar' ? 'اليد اليسرى' : 'Left Hand'}</span>
                </button>

                <button
                  type="button"
                  onClick={() => {
                    onLoomTap(3);
                    setSelectedHand('right');
                    setHandWarning(null);
                  }}
                  className="min-h-[46px] px-3 py-2 rounded-xl border border-[#1E4632] bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-semibold inline-flex items-center justify-center gap-1.5"
                >
                  <Hand className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'اليد اليمنى' : 'Right Hand'}</span>
                </button>
              </div>
              {handWarning && <p className="text-xs font-medium text-[#7A1C24] dark:text-[#E2858D]">{handWarning}</p>}
            </div>
          )}

          {/* Step D: Press & Hold to Tilt & Pour */}
          {lifahPlaced && selectedHand === 'right' && !completed && (
            <div className="space-y-2">
              <button
                type="button"
                onPointerDown={startPour}
                onPointerUp={stopPour}
                onPointerLeave={stopPour}
                onPointerCancel={stopPour}
                onClick={() => {
                  if (finjanFill < 50) {
                    onLoomTap(3);
                    setFinjanFill((prev) => Math.min(60, prev + 25));
                  }
                }}
                className="min-h-[50px] w-full px-4 py-2.5 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-sm font-bold active:scale-[0.99] touch-none"
              >
                {lang === 'ar'
                  ? `اضغط مع الاستمرار لصبّ القهوة في الفنجان (${Math.min(100, Math.round((finjanFill / 50) * 100))}%)`
                  : `Hold or Tap to Tilt & Pour into Finjan (${Math.min(100, Math.round((finjanFill / 50) * 100))}%)`}
              </button>
            </div>
          )}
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
/* 6. TALLIE EMBROIDERY: BOBBIN CROSSING ON KAJOOHAH + SLEEVE STITCHING       */
/* -------------------------------------------------------------------------- */
const TallieEmbroideryGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  type BobbinColor = 'crimson' | 'silver' | 'gold' | 'crimson2';
  const [bobbins, setBobbins] = useState<BobbinColor[]>(['crimson', 'silver', 'gold', 'crimson2']);
  const [braidRows, setBraidRows] = useState(0);
  const [sleeveStitches, setSleeveStitches] = useState(0);
  const [selectedIdx, setSelectedIdx] = useState<number | null>(null);

  const braidDone = braidRows >= 4;
  const completed = braidDone && sleeveStitches >= 4;

  const handleReset = () => {
    onPlayClick();
    setBobbins(['crimson', 'silver', 'gold', 'crimson2']);
    setBraidRows(0);
    setSleeveStitches(0);
    setSelectedIdx(null);
  };

  const handleSelectBobbin = (idx: number) => {
    if (braidDone) return;
    if (selectedIdx === null) {
      onPlayClick();
      setSelectedIdx(idx);
      return;
    }
    if (selectedIdx === idx) {
      setSelectedIdx(null);
      return;
    }
    // Cross the two bobbins!
    onLoomTap(braidRows);
    const next = [...bobbins];
    const tmp = next[selectedIdx];
    next[selectedIdx] = next[idx];
    next[idx] = tmp;
    setBobbins(next);
    setSelectedIdx(null);
    setBraidRows((r) => r + 1);
  };

  const handleStitchPoint = (ptIdx: number) => {
    if (!braidDone || ptIdx !== sleeveStitches) return;
    onLoomTap(ptIdx + 1);
    const next = sleeveStitches + 1;
    setSleeveStitches(next);
    if (next === 4) {
      onBadgeEarned(craft.id);
    }
  };

  const bobbinHex: Record<BobbinColor, { hex: string; en: string; ar: string }> = {
    crimson: { hex: '#7A1C24', en: 'Crimson Silk', ar: 'حرير عنابي' },
    silver: { hex: '#CBD5E1', en: 'Silver Khousah', ar: 'خوصة فضية' },
    gold: { hex: '#D4A36A', en: 'Bronze Thread', ar: 'خيط برونزي' },
    crimson2: { hex: '#A33640', en: 'Rose Silk', ar: 'حرير وردي' },
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'وسادة الكاجوجة وتطريز التلي' : 'KAJOOHAH BOBBIN BRAIDING & CUFF STITCHING'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
            {!braidDone
              ? lang === 'ar'
                ? 'اضغط على بكرتين لتقاطعهما وضفر خيوط التلي (٤ تقاطعات)، ثم طرّز الشريط على كمّ الثوب.'
                : 'Tap two bobbins in turn to cross and braid them on the Kajoohah dome (4 crosses), then embroider the sleeve cuff!'
              : lang === 'ar'
                ? 'اضغط على نقاط الإبرة الأربع بالترتيب لتثبيت شريط التلي على كمّ الكندورة.'
                : 'Tap the 4 needle points along the Kandoora cuff seam to stitch your Tallie braid!'}
          </p>
        </div>

        {(braidRows > 0 || sleeveStitches > 0) && (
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

      {/* Live Kajoohah Dome + Growing Braid SVG */}
      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-5 flex flex-col items-center">
          <svg viewBox="0 0 220 140" className="w-full max-w-[240px]" aria-label="Kajoohah pillow and Tallie braid">
            {/* Domed Kajoohah Cushion */}
            <path d="M25 128 C25 48, 195 48, 195 128 Z" fill="#7A1C24" stroke="#9C6631" strokeWidth="2.5" />
            <ellipse cx="110" cy="128" rx="85" ry="9" fill="#5A131A" />
            {/* Woven Tallie Strip Growing Down the Center */}
            {Array.from({ length: braidRows }).map((_, r) => {
              const y = 62 + r * 14;
              return (
                <g key={r}>
                  <rect x="92" y={y} width="36" height="12" fill="#EDEAE4" />
                  <line x1="94" y1={y + 2} x2="126" y2={y + 10} stroke="#7A1C24" strokeWidth="2.5" />
                  <line x1="126" y1={y + 2} x2="94" y2={y + 10} stroke="#D4A36A" strokeWidth="2.5" />
                </g>
              );
            })}
            <circle cx="110" cy="56" r="5" fill="#D4A36A" />
          </svg>
        </div>

        <div className="md:col-span-7 space-y-4">
          {!braidDone ? (
            <>
              <div className="flex items-center justify-between text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] tabular-nums">
                <span>{lang === 'ar' ? 'تقاطعات الكاجوجة' : 'Kajoohah Bobbin Crosses'}</span>
                <span>{braidRows} / 4</span>
              </div>
              <div className="grid grid-cols-4 gap-2.5">
                {bobbins.map((color, idx) => {
                  const meta = bobbinHex[color];
                  const isSelected = selectedIdx === idx;
                  return (
                    <button
                      key={`${color}-${idx}`}
                      type="button"
                      onClick={() => handleSelectBobbin(idx)}
                      className={`min-h-[74px] p-2 rounded-xl border flex flex-col items-center justify-center gap-2 transition-all ${
                        isSelected
                          ? 'border-[#1E4632] dark:border-[#7CD4A6] bg-[#1E4632]/10 ring-2 ring-[#1E4632]/30 -translate-y-1'
                          : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#9C6631]'
                      }`}
                    >
                      <span
                        className="w-5 h-9 rounded-full border border-black/20 shadow-xs"
                        style={{ backgroundColor: meta.hex }}
                      />
                      <span className="text-[10px] font-semibold text-center text-[#1C1917] dark:text-[#EDEAE4] leading-tight">
                        {lang === 'ar' ? meta.ar : meta.en}
                      </span>
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            /* Kandoora Sleeve Cuff Embroidery Stitching Stage */
            <div className="space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] tabular-nums">
                <span>{lang === 'ar' ? 'تطريز كمّ الكندورة' : 'Embroider Tallie onto Sleeve Cuff'}</span>
                <span>{sleeveStitches} / 4</span>
              </div>

              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
                <div className="h-3 rounded-full bg-[#EFECE6] dark:bg-[#0B1117] relative overflow-hidden">
                  <div
                    className="h-full bg-gradient-to-r from-[#7A1C24] via-[#CBD5E1] to-[#D4A36A] transition-all"
                    style={{ width: `${(sleeveStitches / 4) * 100}%` }}
                  />
                </div>
                <div className="grid grid-cols-4 gap-2">
                  {[0, 1, 2, 3].map((pt) => {
                    const stitched = pt < sleeveStitches;
                    const activePt = pt === sleeveStitches;
                    return (
                      <button
                        key={pt}
                        type="button"
                        disabled={!activePt}
                        onClick={() => handleStitchPoint(pt)}
                        className={`min-h-[46px] rounded-xl border text-xs font-bold flex items-center justify-center transition-colors ${
                          stitched
                            ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] text-white'
                            : activePt
                              ? 'bg-[#7A1C24] dark:bg-[#A33640] border-[#7A1C24] text-white animate-pulse'
                              : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E]'
                        }`}
                      >
                        {stitched ? <Check className="w-4 h-4" /> : lang === 'ar' ? `غرزة ${pt + 1}` : `Stitch ${pt + 1}`}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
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
/* 7. BUKHOOR & MABKHARA: MEASURE -> KNEAD -> BLEND -> WARM -> SCENT          */
/* -------------------------------------------------------------------------- */
const BukhoorAtelierGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const [stage, setStage] = useState<'measure' | 'knead' | 'blend' | 'warm' | 'scent' | 'done'>('measure');
  const [oudScoops, setOudScoops] = useState(0);
  const [roseSpoons, setRoseSpoons] = useState(0);
  const [muskScoops, setMuskScoops] = useState(0);
  const [measureHint, setMeasureHint] = useState<string | null>(null);

  const [kneadPct, setKneadPct] = useState(0);
  const [discsPressed, setDiscsPressed] = useState(0);
  const [emberOnMabkhara, setEmberOnMabkhara] = useState(false);
  const [discOnEmber, setDiscOnEmber] = useState(false);
  const [scentWafts, setScentWafts] = useState(0);

  const recipeBalanced = oudScoops === 3 && roseSpoons === 2 && muskScoops === 1;

  const handleReset = () => {
    onPlayClick();
    setStage('measure');
    setOudScoops(0);
    setRoseSpoons(0);
    setMuskScoops(0);
    setMeasureHint(null);
    setKneadPct(0);
    setDiscsPressed(0);
    setEmberOnMabkhara(false);
    setDiscOnEmber(false);
    setScentWafts(0);
  };

  const checkMeasurement = () => {
    if (recipeBalanced) {
      onLoomTap(2);
      setMeasureHint(null);
      setStage('knead');
    } else {
      onLoomTap(0);
      setMeasureHint(
        lang === 'ar'
          ? 'اضبط الميزان بدقة: ٣ ملاعق دقّة عود · ملعقتان ماء ورد · ملعقة واحدة لبان ومسك.'
          : 'Adjust the brass scale to match the heritage recipe: 3 Oud · 2 Rosewater · 1 Frankincense & Musk.'
      );
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'دار البخور · وزن وعجن ومزج وتطييب' : 'BUKHOOR ATELIER · MEASURE, KNEAD, BLEND, WARM & SCENT'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
        </div>
        {(oudScoops > 0 || stage !== 'measure') && (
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

      {/* 5-Stage Progress Indicator */}
      <div className="grid grid-cols-5 gap-2 text-center text-[11px] font-semibold">
        {[
          { id: 'measure', en: '1. Measure', ar: '١. الوزن' },
          { id: 'knead', en: '2. Knead', ar: '٢. العجن' },
          { id: 'blend', en: '3. Blend', ar: '٣. الأقراص' },
          { id: 'warm', en: '4. Warm', ar: '٤. الجمر' },
          { id: 'scent', en: '5. Scent', ar: '٥. التطييب' },
        ].map((step, i) => {
          const order = ['measure', 'knead', 'blend', 'warm', 'scent', 'done'];
          const currentIdx = order.indexOf(stage);
          const done = i < currentIdx;
          const active = i === currentIdx;
          return (
            <div
              key={step.id}
              className={`py-2 px-1 rounded-xl border ${
                done
                  ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] text-white'
                  : active
                    ? 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#9C6631] dark:border-[#D4A36A] text-[#7A1C24] dark:text-[#E2858D]'
                    : 'bg-[#FAF9F6]/60 dark:bg-[#0B1117]/60 border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5]'
              }`}
            >
              {lang === 'ar' ? step.ar : step.en}
            </div>
          );
        })}
      </div>

      {/* Stage 1: Exact Brass Scale Measurement */}
      {stage === 'measure' && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 space-y-4">
          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
            {lang === 'ar'
              ? 'قم بوزن الخلطة التراثية بدقة: ٣ عود · ٢ ماء ورد · ١ مسك ولبان'
              : 'Measure the exact heritage ratio: 3 Aged Oud · 2 Rosewater · 1 Frankincense & Musk'}
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            {[
              {
                en: 'Aged Oud Wood',
                ar: 'دقّة العود المعتّق',
                target: 3,
                val: oudScoops,
                setVal: setOudScoops,
                color: '#5A3A28',
              },
              {
                en: 'Taif Rosewater',
                ar: 'ماء الورد',
                target: 2,
                val: roseSpoons,
                setVal: setRoseSpoons,
                color: '#7A1C24',
              },
              {
                en: 'Frankincense & Musk',
                ar: 'اللبان والمسك',
                target: 1,
                val: muskScoops,
                setVal: setMuskScoops,
                color: '#9C6631',
              },
            ].map((ing) => (
              <div
                key={ing.en}
                className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                    {lang === 'ar' ? ing.ar : ing.en}
                  </span>
                  <span className="text-xs font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
                    {ing.val} / {ing.target}
                  </span>
                </div>
                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      ing.setVal((v) => Math.max(0, v - 1));
                    }}
                    className="min-h-[42px] min-w-[42px] rounded-lg border border-[#E6E2DC] dark:border-[#24313F] text-base font-bold"
                    aria-label={`Decrease ${ing.en}`}
                  >
                    −
                  </button>
                  <div className="w-8 h-8 rounded-full border border-black/15" style={{ backgroundColor: ing.color, opacity: 0.4 + Math.min(0.6, ing.val * 0.2) }} />
                  <button
                    type="button"
                    onClick={() => {
                      onLoomTap(ing.val);
                      ing.setVal((v) => Math.min(5, v + 1));
                    }}
                    className="min-h-[42px] min-w-[42px] rounded-lg bg-[#1E4632] dark:bg-[#266346] text-white text-base font-bold"
                    aria-label={`Increase ${ing.en}`}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          {measureHint && <p className="text-sm font-medium text-[#7A1C24] dark:text-[#E2858D]">{measureHint}</p>}

          <button
            type="button"
            onClick={checkMeasurement}
            className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold"
          >
            {lang === 'ar' ? 'تأكيد الوزن والانتقال للعجن' : 'Confirm Recipe Balance & Proceed to Kneading'}
          </button>
        </div>
      )}

      {/* Stage 2: Tactile Kneading Bowl */}
      {stage === 'knead' && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 flex flex-col items-center text-center gap-4">
          <svg viewBox="0 0 140 90" className="w-40 h-24" aria-hidden="true">
            <path d="M16 30 H124 L108 78 H32 Z" fill="#C88255" stroke="#7A3E1D" strokeWidth="2.5" />
            <ellipse
              cx="70"
              cy="32"
              rx={32 + (kneadPct / 100) * 8}
              ry={12 - (kneadPct / 100) * 2}
              fill={kneadPct >= 60 ? '#4E2A1A' : '#7A4A28'}
            />
          </svg>
          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] tabular-nums">
            {lang === 'ar' ? `عجن عجينة البخور: ${kneadPct}%` : `Knead Oud & Rosewater Paste: ${kneadPct}%`}
          </p>
          <button
            type="button"
            onClick={() => {
              onLoomTap(kneadPct / 25);
              const next = Math.min(100, kneadPct + 25);
              setKneadPct(next);
              if (next >= 100) setStage('blend');
            }}
            className="min-h-[50px] px-6 py-3 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-sm font-bold active:scale-[0.97] transition-transform"
          >
            {lang === 'ar' ? 'اعجن المزيج بيدك الآن' : 'Knead & Fold Bukhoor Dough'}
          </button>
        </div>
      )}

      {/* Stage 3: Blend & Shape 3 Bukhoor Discs */}
      {stage === 'blend' && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 flex flex-col items-center text-center gap-4">
          <div className="flex items-center gap-4">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className={`w-14 h-14 rounded-full border-2 flex items-center justify-center transition-all ${
                  idx < discsPressed
                    ? 'bg-[#4E2A1A] border-[#D4A36A] scale-105'
                    : 'bg-[#EFECE6] dark:bg-[#131B24] border-dashed border-[#9C6631]'
                }`}
              >
                {idx < discsPressed && <Check className="w-5 h-5 text-[#D4A36A]" />}
              </div>
            ))}
          </div>
          <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] tabular-nums">
            {lang === 'ar' ? `تشكيل أقراص البخور (${discsPressed}/٣)` : `Blend & Press Bukhoor Discs (${discsPressed}/3)`}
          </p>
          <button
            type="button"
            onClick={() => {
              onLoomTap(discsPressed + 1);
              const next = discsPressed + 1;
              setDiscsPressed(next);
              if (next >= 3) setStage('warm');
            }}
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold"
          >
            {lang === 'ar' ? 'اكبس قرص بخور جديد' : 'Press Round Bukhoor Disc'}
          </button>
        </div>
      )}

      {/* Stage 4 & 5: Warm Ember on Mabkhara + Waft Smoke */}
      {(stage === 'warm' || stage === 'scent') && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 flex flex-col items-center text-center gap-4">
          <svg viewBox="0 0 120 120" className="w-36 h-36" aria-label="Clay Mabkhara burner">
            <path d="M26 62 H94 L84 80 H36 Z" fill="#C87654" stroke="#7A3E1D" strokeWidth="2" />
            <path d="M44 80 L38 108 H82 L76 80 Z" fill="#9C6631" stroke="#7A3E1D" strokeWidth="2" />
            {emberOnMabkhara && <circle cx="60" cy="59" r="9" fill="#B83227" />}
            {discOnEmber && <ellipse cx="60" cy="54" rx="10" ry="4" fill="#3B1E12" stroke="#D4A36A" strokeWidth="1" />}
            {stage === 'scent' && (
              <>
                <path d="M48 44 C42 32, 54 24, 48 12" stroke="#9C6631" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity={0.3 + scentWafts * 0.22} />
                <path d="M60 42 C54 28, 66 20, 60 8" stroke="#7A1C24" strokeWidth="3" strokeLinecap="round" fill="none" opacity={0.3 + scentWafts * 0.22} />
                <path d="M72 44 C66 32, 78 24, 72 12" stroke="#9C6631" strokeWidth="2.5" strokeLinecap="round" fill="none" opacity={0.3 + scentWafts * 0.22} />
              </>
            )}
          </svg>

          {stage === 'warm' && (
            <div className="flex flex-wrap justify-center gap-3">
              <button
                type="button"
                disabled={emberOnMabkhara}
                onClick={() => {
                  onLoomTap(2);
                  setEmberOnMabkhara(true);
                }}
                className="min-h-[46px] px-4 py-2 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-xs sm:text-sm font-semibold inline-flex items-center gap-1.5 disabled:opacity-45"
              >
                <Flame className="w-4 h-4" />
                <span>{emberOnMabkhara ? (lang === 'ar' ? 'الجمر جاهز ✓' : 'Ember Placed ✓') : lang === 'ar' ? 'ضع الجمر بالملقط' : 'Place Warm Ember'}</span>
              </button>

              <button
                type="button"
                disabled={!emberOnMabkhara || discOnEmber}
                onClick={() => {
                  onLoomTap(3);
                  setDiscOnEmber(true);
                  setStage('scent');
                }}
                className="min-h-[46px] px-4 py-2 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-xs sm:text-sm font-semibold disabled:opacity-45"
              >
                {lang === 'ar' ? 'ضع قرص البخور فوق الجمر' : 'Place Bukhoor Disc on Ember'}
              </button>
            </div>
          )}

          {stage === 'scent' && (
            <div className="space-y-2">
              <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] tabular-nums">
                {lang === 'ar' ? `تطييب المجلس (${scentWafts}/٣)` : `Scent the Majlis (${scentWafts}/3 Wafts)`}
              </p>
              <button
                type="button"
                onClick={() => {
                  onLoomTap(scentWafts + 1);
                  const next = scentWafts + 1;
                  setScentWafts(next);
                  if (next >= 3) {
                    setStage('done');
                    onBadgeEarned(craft.id);
                  }
                }}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center gap-2"
              >
                <Wind className="w-4 h-4" />
                <span>{lang === 'ar' ? 'طيّب المجلس بالدخان العطر' : 'Waft Fragrant Smoke Across Majlis'}</span>
              </button>
            </div>
          )}
        </div>
      )}

      {stage === 'done' && (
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
/* 8. AL-BURQA: CUT AL-SHEEL -> FIT SAIF & SHUBUQ -> COWRIE BURNISH SHEEN     */
/* -------------------------------------------------------------------------- */
const AlBurqaGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const [stage, setStage] = useState<'cut' | 'fit' | 'burnish' | 'done'>('cut');
  const [cutLines, setCutLines] = useState<number>(0);
  const [saifPlaced, setSaifPlaced] = useState(false);
  const [cordsTied, setCordsTied] = useState(false);
  const [burnishStrokes, setBurnishStrokes] = useState(0);

  const handleReset = () => {
    onPlayClick();
    setStage('cut');
    setCutLines(0);
    setSaifPlaced(false);
    setCordsTied(false);
    setBurnishStrokes(0);
  };

  const handleCut = () => {
    onLoomTap(cutLines + 1);
    const next = cutLines + 1;
    setCutLines(next);
    if (next >= 3) {
      setStage('fit');
    }
  };

  const handlePlaceSaif = () => {
    if (saifPlaced) return;
    onLoomTap(2);
    setSaifPlaced(true);
    if (cordsTied) setStage('burnish');
  };

  const handleTieCords = () => {
    if (cordsTied) return;
    onLoomTap(3);
    setCordsTied(true);
    if (saifPlaced) setStage('burnish');
  };

  const handleBurnish = () => {
    if (stage !== 'burnish') return;
    onLoomTap(burnishStrokes + 1);
    const next = burnishStrokes + 1;
    setBurnishStrokes(next);
    if (next >= 4) {
      setStage('done');
      onBadgeEarned(craft.id);
    }
  };

  const sheenOpacity = 0.08 + (burnishStrokes / 4) * 0.65;

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'مشغل البرقع التراثي · القص والتثبيت والصقل' : 'ATELIER AL-BURQA · CUT, ALIGN SAIF & BURNISH'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
            {stage === 'cut'
              ? lang === 'ar'
                ? '١) قصّ خطوط قماش الشيل المصبوغ بالنيلة لتشكيل البرقع الإماراتي (٣ قصّات).'
                : '1) Cut the 3 tailoring contours on the stiffened indigo al-sheel cotton sheet.'
              : stage === 'fit'
                ? lang === 'ar'
                  ? '٢) ثبّت عود «السيف» الخشبي في المنتصف واربط خيوط «الشبق» العنابية على الجانبين.'
                  : '2) Seat the carved wooden al-saif bridge vertically and tie the crimson al-shubuq cords.'
                : stage === 'burnish'
                  ? lang === 'ar'
                    ? '٣) اصقل قماش الشيل بالصدفة الملساء (٤ مسحات) ليظهر بريقه المعدني الفريد!'
                    : '3) Burnish the indigo cloth with the smooth cowrie shell (4 strokes) to bring out its classic metallic sheen!'
                  : lang === 'ar'
                    ? 'اكتمل البرقع الإماراتي ببريقه التراثي الأصيل!'
                    : 'Your hand-burnished Emirati Al-Burqa is complete!'}
          </p>
        </div>

        {(cutLines > 0 || stage !== 'cut') && (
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

      {/* Interactive Burqa Workbench SVG */}
      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 flex flex-col items-center gap-4">
        <svg viewBox="0 0 360 190" className="w-full max-w-md" role="img" aria-label="Interactive Emirati Al-Burqa crafting bench">
          <defs>
            <linearGradient id="indigoMetallicSheen" x1="0%" y1="0%" x2="100%" y2="100%">
              <stop offset="0%" stopColor="#1B2540" />
              <stop offset="45%" stopColor="#8C5E35" stopOpacity={sheenOpacity} />
              <stop offset="75%" stopColor="#2A3B63" />
              <stop offset="100%" stopColor="#151D33" />
            </linearGradient>
          </defs>

          {/* Linen worktable */}
          <rect x="14" y="14" width="332" height="162" rx="14" className="fill-[#EFECE6] dark:fill-[#131B24] stroke-[#D6CFC4] dark:stroke-[#24313F]" strokeWidth="1.5" />

          {/* Raw cloth before full cut or tailored Al-Burqa */}
          {cutLines < 3 ? (
            <g>
              <rect x="64" y="38" width="232" height="114" rx="8" fill="#22304D" stroke="#9C6631" strokeWidth="1.5" />
              {/* Dotted tailoring lines revealing step by step */}
              <path
                d="M64 62 L180 42 L296 62"
                fill="none"
                stroke={cutLines >= 1 ? '#7CD4A6' : '#EDEAE4'}
                strokeWidth="2.5"
                strokeDasharray={cutLines >= 1 ? 'none' : '6 5'}
              />
              <ellipse
                cx="126"
                cy="84"
                rx="32"
                ry="16"
                fill={cutLines >= 2 ? '#EFECE6' : 'none'}
                stroke={cutLines >= 2 ? '#7CD4A6' : '#EDEAE4'}
                strokeWidth="2"
                strokeDasharray={cutLines >= 2 ? 'none' : '5 4'}
              />
              <ellipse
                cx="234"
                cy="84"
                rx="32"
                ry="16"
                fill={cutLines >= 3 ? '#EFECE6' : 'none'}
                stroke={cutLines >= 3 ? '#7CD4A6' : '#EDEAE4'}
                strokeWidth="2"
                strokeDasharray={cutLines >= 3 ? 'none' : '5 4'}
              />
            </g>
          ) : (
            <g>
              {/* Crimson braided Al-Shubuq side cords */}
              {cordsTied && (
                <g stroke="#7A1C24" strokeWidth="3.5" strokeLinecap="round" fill="none">
                  <path d="M68 68 C40 92, 34 128, 52 152" />
                  <path d="M292 68 C320 92, 326 128, 308 152" />
                  <circle cx="52" cy="152" r="4" fill="#7A1C24" />
                  <circle cx="308" cy="152" r="4" fill="#7A1C24" />
                </g>
              )}

              {/* Tailored Indigo Al-Sheel Burqa Body */}
              <path
                d="M68 66 L176 42 L184 42 L292 66 L282 140 L184 134 L176 134 L78 140 Z"
                fill={burnishStrokes > 0 ? 'url(#indigoMetallicSheen)' : '#22304D'}
                stroke="#9C6631"
                strokeWidth="2"
              />

              {/* Eye Openings */}
              <path d="M88 76 Q124 62 158 76 Q156 98 124 98 Q92 98 88 76 Z" className="fill-[#EFECE6] dark:fill-[#131B24]" stroke="#9C6631" strokeWidth="1.5" />
              <path d="M202 76 Q236 62 272 76 Q268 98 236 98 Q204 98 202 76 Z" className="fill-[#EFECE6] dark:fill-[#131B24]" stroke="#9C6631" strokeWidth="1.5" />

              {/* Central wooden Al-Saif spine */}
              {saifPlaced && (
                <g>
                  <rect x="174" y="34" width="12" height="114" rx="5" fill="#6E4726" stroke="#D4A36A" strokeWidth="1.5" />
                  <line x1="180" y1="44" x2="180" y2="138" stroke="#D4A36A" strokeWidth="1.5" strokeDasharray="4 4" />
                </g>
              )}

              {/* Burnish luster highlight strokes */}
              {burnishStrokes > 0 && (
                <g opacity={0.35 + burnishStrokes * 0.15}>
                  <path d="M96 116 L154 108" stroke="#D4A36A" strokeWidth="2.5" strokeLinecap="round" />
                  <path d="M206 108 L264 116" stroke="#D4A36A" strokeWidth="2.5" strokeLinecap="round" />
                </g>
              )}
            </g>
          )}
        </svg>

        {stage === 'cut' && (
          <button
            type="button"
            onClick={handleCut}
            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#243252] text-white text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95 active:scale-[0.98]"
          >
            <Scissors className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'ar'
                ? `قصّ قماش الشيل (${cutLines}/٣)`
                : `Cut Indigo Al-Sheel Pattern (${cutLines}/3)`}
            </span>
          </button>
        )}

        {stage === 'fit' && (
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={saifPlaced}
              onClick={handlePlaceSaif}
              className="min-h-[46px] px-4 py-2 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-xs sm:text-sm font-semibold disabled:opacity-45"
            >
              {saifPlaced
                ? lang === 'ar'
                  ? 'تم تثبيت عود السيف ✓'
                  : 'Wooden Saif Bridge Seated ✓'
                : lang === 'ar'
                  ? 'ثبّت عود السيف الخشبي'
                  : 'Align Wooden Saif Bridge'}
            </button>
            <button
              type="button"
              disabled={cordsTied}
              onClick={handleTieCords}
              className="min-h-[46px] px-4 py-2 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-xs sm:text-sm font-semibold disabled:opacity-45"
            >
              {cordsTied
                ? lang === 'ar'
                  ? 'تم ربط خيوط الشبق ✓'
                  : 'Al-Shubuq Cords Tied ✓'
                : lang === 'ar'
                  ? 'اربط خيوط الشبق العنابية'
                  : 'Tie Crimson Al-Shubuq Cords'}
            </button>
          </div>
        )}

        {stage === 'burnish' && (
          <button
            type="button"
            onClick={handleBurnish}
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.98]"
          >
            <Sparkles className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'ar'
                ? `اصقل البرقع بالصدفة (${burnishStrokes}/٤)`
                : `Burnish Cloth with Cowrie Shell (${burnishStrokes}/4)`}
            </span>
          </button>
        )}
      </div>

      {stage === 'done' && (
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
/* 9. AL-QIRBA: CURE HIDE WITH BOTANICALS -> SEW SEAMS -> TIE & CHILL WATER   */
/* -------------------------------------------------------------------------- */
const AlQirbaGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const [curedSteps, setCuredSteps] = useState<string[]>([]);
  const [stitches, setStitches] = useState(0);
  const [strapTied, setStrapTied] = useState(false);
  const [waterFilled, setWaterFilled] = useState(false);
  const [hint, setHint] = useState<string | null>(null);

  const botanicals = [
    { id: 'rumman', en: 'Pomegranate Rind (Rumman)', ar: 'قشر الرمان المدقوق', color: '#7A1C24' },
    { id: 'qarat', en: 'Acacia Bark (Qarat)', ar: 'لحاء القرظ الصحراوي', color: '#8C522B' },
    { id: 'salt', en: 'Natural Desert Salt', ar: 'ملح صخري طبيعي', color: '#D6CFC4' },
  ];

  const hideCured = curedSteps.length === 3;
  const seamSewn = stitches >= 5;
  const completed = waterFilled;

  const handleReset = () => {
    onPlayClick();
    setCuredSteps([]);
    setStitches(0);
    setStrapTied(false);
    setWaterFilled(false);
    setHint(null);
  };

  const handleCure = (id: string) => {
    if (hideCured) return;
    const expected = botanicals[curedSteps.length];
    if (id === expected.id) {
      onLoomTap(curedSteps.length + 1);
      setCuredSteps((prev) => [...prev, id]);
      setHint(null);
    } else {
      onLoomTap(0);
      setHint(
        lang === 'ar'
          ? `الخطوة التالية للدباغة: ${expected.ar}.`
          : `Next botanical tanning step: ${expected.en}.`
      );
    }
  };

  const handleSew = () => {
    if (!hideCured || seamSewn) return;
    onLoomTap(stitches + 1);
    setStitches((s) => s + 1);
  };

  const handleTieStrap = () => {
    if (!seamSewn || strapTied) return;
    onLoomTap(3);
    setStrapTied(true);
  };

  const handleFillWater = () => {
    if (!strapTied || waterFilled) return;
    onLoomTap(4);
    setWaterFilled(true);
    onBadgeEarned(craft.id);
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'مدبغة القربة الصحراوية · دباغة وخياطة وتبريد' : 'DESERT TANNERY BENCH · CURE, SEW & FILL QIRBA'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
            {!hideCured
              ? lang === 'ar'
                ? '١) ادبغ الجلد بالترتيب: قشر الرمان ← لحاء القرظ ← الملح الطبيعي.'
                : '1) Cure the raw desert hide in order: Pomegranate Rind → Acacia Bark → Desert Salt.'
              : !seamSewn
                ? lang === 'ar'
                  ? '٢) خِط حواف القربة بخيط الكتان المشمّع (٥ غرز محكمة).'
                  : '2) Pull 5 watertight waxed-linen stitches along the Qirba seam.'
                : lang === 'ar'
                  ? '٣) اربط حزام الحمل الجلدي ثم املأ القربة بماء البئر البارد!'
                  : '3) Tie the leather shoulder strap, then pour cool well water to seal the Qirba!'}
          </p>
        </div>

        {(curedSteps.length > 0 || stitches > 0) && (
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

      {/* Interactive Qirba Canvas */}
      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 flex flex-col items-center gap-4">
        <svg viewBox="0 0 340 160" className="w-full max-w-md" role="img" aria-label="Desert leather Qirba waterskin">
          {/* Leather shoulder strap */}
          {strapTied && (
            <path
              d="M78 74 C120 22, 220 22, 278 62"
              fill="none"
              stroke="#5E351A"
              strokeWidth="5"
              strokeLinecap="round"
            />
          )}

          {/* Qirba Hide Silhouette */}
          <path
            d="M54 92 C42 126, 78 148, 134 146 C198 144, 248 118, 272 78 L296 60 L282 46 L256 64 C216 46, 114 48, 54 92 Z"
            fill={waterFilled ? '#6E3B1E' : hideCured ? '#9C5C34' : '#D5C3AA'}
            stroke="#5E351A"
            strokeWidth="2.5"
          />

          {/* Watertight seam line + individual stitch ticks */}
          <path
            d="M70 124 C124 140, 200 130, 258 84"
            fill="none"
            stroke="#EDEAE4"
            strokeOpacity="0.35"
            strokeWidth="2"
            strokeDasharray="4 4"
          />
          {Array.from({ length: stitches }).map((_, i) => {
            const x = 82 + i * 38;
            const y = 128 - i * 8;
            return (
              <line
                key={i}
                x1={x - 4}
                y1={y - 6}
                x2={x + 4}
                y2={y + 6}
                stroke="#EDEAE4"
                strokeWidth="2.8"
                strokeLinecap="round"
              />
            );
          })}

          {/* Cool water droplets beading on surface when filled */}
          {waterFilled && (
            <g>
              <path d="M135 84 C139 91, 141 96, 135 101 C129 96, 131 91, 135 84 Z" fill="#8BA7B5" />
              <path d="M180 78 C184 85, 186 90, 180 95 C174 90, 176 85, 180 78 Z" fill="#8BA7B5" />
              <path d="M214 90 C217 95, 219 99, 214 103 C209 99, 211 95, 214 90 Z" fill="#8BA7B5" />
            </g>
          )}
        </svg>

        {!hideCured && (
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5 w-full">
            {botanicals.map((item) => {
              const applied = curedSteps.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  disabled={applied}
                  onClick={() => handleCure(item.id)}
                  className={`min-h-[48px] px-3 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-2 transition-colors ${
                    applied
                      ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] text-white'
                      : 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#E6E2DC] dark:border-[#24313F] text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631]'
                  }`}
                >
                  <span className="w-3.5 h-3.5 rounded-full border border-black/15 shrink-0" style={{ backgroundColor: item.color }} />
                  <span>{lang === 'ar' ? item.ar : item.en}</span>
                </button>
              );
            })}
          </div>
        )}

        {hideCured && !seamSewn && (
          <button
            type="button"
            onClick={handleSew}
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-sm font-semibold active:scale-[0.98]"
          >
            {lang === 'ar'
              ? `خياطة حافة القربة (${stitches}/٥)`
              : `Pull Watertight Linen Stitch (${stitches}/5)`}
          </button>
        )}

        {seamSewn && !completed && (
          <div className="flex flex-wrap justify-center gap-3">
            <button
              type="button"
              disabled={strapTied}
              onClick={handleTieStrap}
              className="min-h-[46px] px-4 py-2 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-xs sm:text-sm font-semibold disabled:opacity-45"
            >
              {strapTied
                ? lang === 'ar'
                  ? 'حزام الحمل مثبت ✓'
                  : 'Leather Strap Tied ✓'
                : lang === 'ar'
                  ? 'اربط حزام الحمل الجلدي'
                  : 'Tie Leather Carrying Strap'}
            </button>
            <button
              type="button"
              disabled={!strapTied}
              onClick={handleFillWater}
              className="min-h-[46px] px-5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 disabled:opacity-45"
            >
              <Droplets className="w-4 h-4 shrink-0" />
              <span>{lang === 'ar' ? 'املأها بماء البئر البارد' : 'Pour Cool Well Water'}</span>
            </button>
          </div>
        )}

        {hint && (
          <p className="text-xs sm:text-sm font-medium text-[#7A1C24] dark:text-[#E2858D]" role="status">
            {hint}
          </p>
        )}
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
/* 10. FALCONRY GEAR: MOLD BURQU' HOOD -> BRAID STRINGS -> WEAVE MENQALA CUFF */
/* -------------------------------------------------------------------------- */
const FalconryGearGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const [hoodSeams, setHoodSeams] = useState(0);
  const [braidPulls, setBraidPulls] = useState(0);
  const [menqalaBands, setMenqalaBands] = useState<string[]>([]);

  const hoodDone = hoodSeams >= 3;
  const braidDone = braidPulls >= 4;
  const completed = menqalaBands.length >= 3;

  const handleReset = () => {
    onPlayClick();
    setHoodSeams(0);
    setBraidPulls(0);
    setMenqalaBands([]);
  };

  const handleStitchHood = () => {
    if (hoodDone) return;
    onLoomTap(hoodSeams + 1);
    setHoodSeams((s) => s + 1);
  };

  const handleBraidPull = (side: 'left' | 'right') => {
    if (!hoodDone || braidDone) return;
    const expectedSide = braidPulls % 2 === 0 ? 'left' : 'right';
    if (side === expectedSide) {
      onLoomTap(braidPulls + 1);
      setBraidPulls((p) => p + 1);
    } else {
      onLoomTap(0);
    }
  };

  const handleWeaveMenqala = (colorHex: string) => {
    if (!braidDone || completed) return;
    onLoomTap(menqalaBands.length + 1);
    const next = [...menqalaBands, colorHex];
    setMenqalaBands(next);
    if (next.length >= 3) {
      onBadgeEarned(craft.id);
    }
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'ورشة الصقارة · البرقع والضفائر والمنقلة' : 'FALCONRY SADDLERY · BURQU’ HOOD & MENQALA CUFF'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
            {!hoodDone
              ? lang === 'ar'
                ? '١) خِط ٣ غرز متقنة لتشكيل برقع الصقر الجلدي الطري.'
                : '1) Saddle-stitch 3 leather seams to mold the falcon’s Burqu’ hood.'
              : !braidDone
                ? lang === 'ar'
                  ? '٢) ضفّر أربطة الشدّ بالتناوب (يسار ثم يمين) ٤ مرات.'
                  : '2) Alternate Left and Right leather drawstrings (4 pulls) to braid the hood braces.'
                : lang === 'ar'
                  ? '٣) اختر ٣ صفوف من الصوف الملون لنسج منقلة ساعد الصقار!'
                  : '3) Weave 3 padded wool stripes onto the Al-Menqala falconer arm cuff!'}
          </p>
        </div>

        {(hoodSeams > 0 || braidPulls > 0 || menqalaBands.length > 0) && (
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

      {/* Live Falcon Hood & Menqala Display */}
      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        <div className="md:col-span-6 flex justify-center">
          <svg viewBox="0 0 260 150" className="w-full max-w-[270px]" role="img" aria-label="Falconry Burqu hood and Al-Menqala arm cuff">
            {/* Molded Burqu' Falcon Hood on left */}
            <path d="M74 22 L68 38 H80 Z" fill="#9C6631" />
            <path
              d="M36 104 C36 56, 54 38, 74 38 C94 38, 112 56, 112 104 Z"
              fill={hoodSeams >= 1 ? '#6E3B23' : '#C8B8A2'}
              stroke="#4E2A1A"
              strokeWidth="2"
            />
            {hoodSeams >= 2 && (
              <path d="M56 104 C56 80, 92 80, 92 104" fill="#1C1917" stroke="#D4A36A" strokeWidth="1.5" />
            )}
            {hoodSeams >= 3 && (
              <path d="M44 74 C60 56, 88 56, 104 74" fill="none" stroke="#EDEAE4" strokeWidth="2" strokeDasharray="4 3" />
            )}
            <rect x="32" y="102" width="84" height="10" rx="4" fill="#7A1C24" />
            {braidPulls > 0 && (
              <g stroke="#1C1917" strokeWidth="2.5" strokeLinecap="round">
                <path d={`M42 112 L${28 - braidPulls * 2} 138`} />
                <path d={`M106 112 L${120 + braidPulls * 2} 138`} />
              </g>
            )}

            {/* Woven Al-Menqala Resting Cuff on right */}
            <rect x="148" y="42" width="90" height="82" rx="18" fill="#DED8CE" stroke="#9C6631" strokeWidth="2" />
            {menqalaBands.map((hex, i) => (
              <rect
                key={i}
                x="154"
                y={52 + i * 21}
                width="78"
                height="15"
                rx="4"
                fill={hex}
              />
            ))}
            <circle cx="193" cy="83" r="4" fill="#EDEAE4" />
          </svg>
        </div>

        <div className="md:col-span-6 space-y-4">
          {!hoodDone && (
            <button
              type="button"
              onClick={handleStitchHood}
              className="min-h-[48px] w-full px-5 py-2.5 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-sm font-semibold active:scale-[0.98]"
            >
              {lang === 'ar'
                ? `خياطة غرزة البرقع (${hoodSeams}/٣)`
                : `Stitch Leather Hood Seam (${hoodSeams}/3)`}
            </button>
          )}

          {hoodDone && !braidDone && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] tabular-nums">
                {lang === 'ar'
                  ? `ضفيرة الأربطة (${braidPulls}/٤) — اضغط: ${braidPulls % 2 === 0 ? 'اليسار' : 'اليمين'}`
                  : `Drawstring Braid (${braidPulls}/4) — Next pull: ${braidPulls % 2 === 0 ? 'Left Brace' : 'Right Brace'}`}
              </p>
              <div className="grid grid-cols-2 gap-3">
                <button
                  type="button"
                  onClick={() => handleBraidPull('left')}
                  className={`min-h-[48px] rounded-xl border text-xs sm:text-sm font-semibold ${
                    braidPulls % 2 === 0
                      ? 'bg-[#1E4632] text-white border-[#1E4632]'
                      : 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E]'
                  }`}
                >
                  {lang === 'ar' ? 'شدّ الخيط الأيسر' : 'Pull Left Brace'}
                </button>
                <button
                  type="button"
                  onClick={() => handleBraidPull('right')}
                  className={`min-h-[48px] rounded-xl border text-xs sm:text-sm font-semibold ${
                    braidPulls % 2 === 1
                      ? 'bg-[#1E4632] text-white border-[#1E4632]'
                      : 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#E6E2DC] dark:border-[#24313F] text-[#57534E]'
                  }`}
                >
                  {lang === 'ar' ? 'شدّ الخيط الأيمن' : 'Pull Right Brace'}
                </button>
              </div>
            </div>
          )}

          {braidDone && !completed && (
            <div className="space-y-2.5">
              <p className="text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] tabular-nums">
                {lang === 'ar'
                  ? `نسج صوف المنقلة المبطّنة (${menqalaBands.length}/٣)`
                  : `Weave Padded Al-Menqala Wool (${menqalaBands.length}/3)`}
              </p>
              <div className="grid grid-cols-3 gap-2">
                {[
                  { hex: '#7A1C24', en: 'Crimson', ar: 'عنابي' },
                  { hex: '#A64B2A', en: 'Terracotta', ar: 'طيني' },
                  { hex: '#1C1917', en: 'Charcoal', ar: 'أسود' },
                ].map((band) => (
                  <button
                    key={band.hex}
                    type="button"
                    onClick={() => handleWeaveMenqala(band.hex)}
                    className="min-h-[46px] px-2 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold flex items-center justify-center gap-1.5 hover:border-[#7A1C24]"
                  >
                    <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: band.hex }} />
                    <span>{lang === 'ar' ? band.ar : band.en}</span>
                  </button>
                ))}
              </div>
            </div>
          )}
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
/* 11. EMIRATI MUKHALLAT: MEASURE OUD, ROSE, SAFFRON & AMBER INTO TOLAH       */
/* -------------------------------------------------------------------------- */
const MukhallatBlendingGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const [oudDrops, setOudDrops] = useState(0);
  const [roseDrops, setRoseDrops] = useState(0);
  const [saffronDrops, setSaffronDrops] = useState(0);
  const [amberDrops, setAmberDrops] = useState(0);
  const [swirlCount, setSwirlCount] = useState(0);
  const [hint, setHint] = useState<string | null>(null);

  const balanced = oudDrops === 3 && roseDrops === 2 && saffronDrops === 2 && amberDrops === 1;
  const totalDrops = oudDrops + roseDrops + saffronDrops + amberDrops;
  const completed = balanced && swirlCount >= 3;

  const handleReset = () => {
    onPlayClick();
    setOudDrops(0);
    setRoseDrops(0);
    setSaffronDrops(0);
    setAmberDrops(0);
    setSwirlCount(0);
    setHint(null);
  };

  const handleSwirl = () => {
    if (!balanced) {
      onLoomTap(0);
      setHint(
        lang === 'ar'
          ? 'تأكّد من ميزان التولة التراثية أولاً: ٣ عود · ٢ ورد · ٢ زعفران · ١ عنبر.'
          : 'Match the classic heritage balance first: 3 Aged Oud · 2 Taif Rose · 2 Saffron · 1 Ambergris.'
      );
      return;
    }
    if (completed) return;
    onLoomTap(swirlCount + 1);
    const next = swirlCount + 1;
    setSwirlCount(next);
    setHint(null);
    if (next >= 3) {
      onBadgeEarned(craft.id);
    }
  };

  const essences = [
    {
      en: 'Aged Oud Oil',
      ar: 'دهن العود المعتّق',
      target: 3,
      val: oudDrops,
      setVal: setOudDrops,
      hex: '#5E351A',
    },
    {
      en: 'Taif Rose Essence',
      ar: 'خلاصة الورد الطائفي',
      target: 2,
      val: roseDrops,
      setVal: setRoseDrops,
      hex: '#7A1C24',
    },
    {
      en: 'Saffron Threads Oil',
      ar: 'زيت الزعفران الأحمر',
      target: 2,
      val: saffronDrops,
      setVal: setSaffronDrops,
      hex: '#B85424',
    },
    {
      en: 'Golden Ambergris',
      ar: 'العنبر الدافئ',
      target: 1,
      val: amberDrops,
      setVal: setAmberDrops,
      hex: '#9C6631',
    },
  ];

  const fillHeight = Math.min(54, Math.round((totalDrops / 8) * 54));

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'سوق العطارين · تقطير ومزج التولة التراثية' : 'SOUQ AL ATTAREEN · DISTILL & BALANCE TOLAH BOTTLE'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
            {lang === 'ar'
              ? 'قطّر الزيوت بالقطّارة داخل التولة الزجاجية (٣ عود · ٢ ورد · ٢ زعفران · ١ عنبر)، ثم دوّر التولة ٣ مرات لمزج العطر.'
              : 'Measure drops into the glass tolah bottle (3 Oud · 2 Rose · 2 Saffron · 1 Amber), then swirl 3 times to marry the scent.'}
          </p>
        </div>

        {totalDrops > 0 && (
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

      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
        {/* Live Cut-Glass Crystal Tolah Bottle */}
        <div className="md:col-span-4 flex flex-col items-center gap-3">
          <svg
            viewBox="0 0 140 160"
            className={`w-36 h-40 transition-transform duration-300 ${swirlCount > 0 ? 'rotate-2' : ''}`}
            role="img"
            aria-label="Crystal tolah perfume bottle"
          >
            {/* Glass stopper wand */}
            <rect x="64" y="16" width="12" height="22" rx="3" fill="#CBD5E1" stroke="#57534E" strokeWidth="1.5" />
            <rect x="55" y="38" width="30" height="12" rx="3" fill="#9C6631" stroke="#1C1917" strokeWidth="1.5" />
            {/* Faceted Crystal Body */}
            <path
              d="M38 66 L55 50 H85 L102 66 V134 C102 140, 96 144, 90 144 H50 C44 144, 38 140, 38 134 Z"
              fill="#FFFFFF"
              fillOpacity="0.85"
              stroke="#9C6631"
              strokeWidth="2"
            />
            {/* Rising Amber-Oud Elixir inside bottle */}
            {fillHeight > 0 && (
              <rect
                x="42"
                y={140 - fillHeight}
                width="56"
                height={fillHeight}
                rx="4"
                fill={balanced ? '#9C4E1A' : '#7A4A28'}
              />
            )}
            <polygon points="70,74 80,86 70,98 60,86" fill="none" stroke="#9C6631" strokeWidth="1.5" />
          </svg>

          <p className="text-xs font-semibold tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar'
              ? `القطرات داخل التولة: ${totalDrops}/٨`
              : `Drops in Tolah: ${totalDrops}/8`}
          </p>
        </div>

        {/* Pipette Controls */}
        <div className="md:col-span-8 space-y-3">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {essences.map((ess) => (
              <div
                key={ess.en}
                className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3.5 space-y-2.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2 min-w-0">
                    <span className="w-3.5 h-3.5 rounded-full shrink-0" style={{ backgroundColor: ess.hex }} />
                    <span className="text-xs font-bold text-[#1C1917] dark:text-[#EDEAE4] truncate">
                      {lang === 'ar' ? ess.ar : ess.en}
                    </span>
                  </div>
                  <span className="text-xs font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A] shrink-0">
                    {ess.val} / {ess.target}
                  </span>
                </div>

                <div className="flex items-center justify-between gap-2">
                  <button
                    type="button"
                    disabled={completed || ess.val <= 0}
                    onClick={() => {
                      onPlayClick();
                      ess.setVal((v) => Math.max(0, v - 1));
                    }}
                    className="min-h-[40px] min-w-[40px] rounded-lg border border-[#E6E2DC] dark:border-[#24313F] font-bold disabled:opacity-40"
                    aria-label={`Remove drop of ${ess.en}`}
                  >
                    −
                  </button>
                  <span className="text-[11px] font-medium text-[#57534E] dark:text-[#9BA8B5]">
                    {lang === 'ar' ? 'قطّارة الزيت' : 'Glass Pipette'}
                  </span>
                  <button
                    type="button"
                    disabled={completed || ess.val >= 4}
                    onClick={() => {
                      onLoomTap(ess.val);
                      ess.setVal((v) => Math.min(4, v + 1));
                    }}
                    className="min-h-[40px] min-w-[40px] rounded-lg bg-[#1E4632] dark:bg-[#266346] text-white font-bold disabled:opacity-40"
                    aria-label={`Add drop of ${ess.en}`}
                  >
                    +
                  </button>
                </div>
              </div>
            ))}
          </div>

          {hint && (
            <p className="text-xs sm:text-sm font-medium text-[#7A1C24] dark:text-[#E2858D]" role="status">
              {hint}
            </p>
          )}

          {!completed && (
            <button
              type="button"
              onClick={handleSwirl}
              className={`min-h-[46px] w-full px-5 py-2.5 rounded-xl text-sm font-semibold transition-colors ${
                balanced
                  ? 'bg-[#7A1C24] dark:bg-[#A33640] text-white'
                  : 'bg-[#EFECE6] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5]'
              }`}
            >
              {balanced
                ? lang === 'ar'
                  ? `دوّر التولة لمزج المخلط (${swirlCount}/٣)`
                  : `Seal & Swirl Crystal Tolah (${swirlCount}/3)`
                : lang === 'ar'
                  ? 'تحقق من توازن المخلط لمزج العطر'
                  : 'Check Scent Balance & Swirl'}
            </button>
          )}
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
/* 12. AL-MANDOOS: SAND WOOD PANELS -> FIT BRASS STRIPS -> HAMMER STUDS       */
/* -------------------------------------------------------------------------- */
const AlMandoosChestGame: React.FC<CraftMiniGamesProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const [sandedPanels, setSandedPanels] = useState(0);
  const [brassStrips, setBrassStrips] = useState(0);
  const [studsHammered, setStudsHammered] = useState(0);

  const woodSmooth = sandedPanels >= 3;
  const stripsAligned = brassStrips >= 3;
  const completed = studsHammered >= 6;

  const handleReset = () => {
    onPlayClick();
    setSandedPanels(0);
    setBrassStrips(0);
    setStudsHammered(0);
  };

  const handleSand = () => {
    if (woodSmooth) return;
    onLoomTap(sandedPanels + 1);
    setSandedPanels((p) => p + 1);
  };

  const handleAlignStrip = () => {
    if (!woodSmooth || stripsAligned) return;
    onLoomTap(brassStrips + 2);
    setBrassStrips((s) => s + 1);
  };

  const handleHammerStud = () => {
    if (!stripsAligned || completed) return;
    onLoomTap(studsHammered);
    const next = studsHammered + 1;
    setStudsHammered(next);
    if (next >= 6) {
      onBadgeEarned(craft.id);
    }
  };

  const studPositions = [
    { cx: 88, cy: 76 },
    { cx: 146, cy: 76 },
    { cx: 214, cy: 76 },
    { cx: 272, cy: 76 },
    { cx: 112, cy: 132 },
    { cx: 248, cy: 132 },
  ];

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar' ? 'ورشة نجارة المندوس · الصقل والتطريق' : 'HERITAGE JOINERY · SAND CEDAR, INLAY BRASS & STUD'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
            {!woodSmooth
              ? lang === 'ar'
                ? '١) اصقل ألواح خشب الساج والأرز المعتّق (٣ ألواح) لتنعيم السطح.'
                : '1) Sand the 3 seasoned teak & cedar panels smooth before inlay.'
              : !stripsAligned
                ? lang === 'ar'
                  ? '٢) ثبّت شرائط النحاس المزخرفة والقفل المركزي (٣ قطع).'
                  : '2) Align the 3 geometric brass reinforcement strips and front clasp.'
                : lang === 'ar'
                  ? '٣) دقّ المسامير النحاسية القبابية في مواضعها (٦ مسامير)!'
                  : '3) Hammer the 6 decorative domed brass studs flush into the chest!'}
          </p>
        </div>

        {(sandedPanels > 0 || brassStrips > 0 || studsHammered > 0) && (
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

      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 flex flex-col items-center gap-4">
        <svg viewBox="0 0 360 170" className="w-full max-w-md" role="img" aria-label="Carved Cedar Al-Mandoos chest workbench">
          {/* Chest feet */}
          <rect x="64" y="140" width="24" height="14" rx="3" fill="#4E2A1A" />
          <rect x="272" y="140" width="24" height="14" rx="3" fill="#4E2A1A" />

          {/* Main Cedar Body & Lid */}
          <rect
            x="56"
            y="36"
            width="248"
            height="108"
            rx="6"
            fill={woodSmooth ? '#6E3B23' : '#966A4A'}
            stroke="#4E2A1A"
            strokeWidth="2.5"
          />
          <line x1="56" y1="64" x2="304" y2="64" stroke="#4E2A1A" strokeWidth="2.5" />

          {/* Wood Grain Sanding Progress */}
          {sandedPanels < 3 && (
            <g stroke="#4E2A1A" strokeOpacity="0.35" strokeWidth="1.5" strokeDasharray="8 6">
              <line x1="74" y1="50" x2="286" y2="50" />
              <line x1="74" y1="98" x2="286" y2="98" />
              <line x1="74" y1="126" x2="286" y2="126" />
            </g>
          )}

          {/* Geometric Brass Strips */}
          {brassStrips >= 1 && <rect x="56" y="60" width="248" height="10" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />}
          {brassStrips >= 2 && (
            <>
              <rect x="56" y="36" width="26" height="20" rx="2" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
              <rect x="278" y="36" width="26" height="20" rx="2" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
              <rect x="116" y="70" width="12" height="74" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
              <rect x="232" y="70" width="12" height="74" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
            </>
          )}
          {brassStrips >= 3 && (
            <g>
              <path d="M168 44 H192 V92 C192 102, 168 102, 168 92 Z" fill="#C99652" stroke="#5E3E14" strokeWidth="1.5" />
              <circle cx="180" cy="84" r="6" fill="#4E2A1A" />
            </g>
          )}

          {/* Hammered Domed Brass Studs */}
          {studPositions.map((pos, idx) => {
            const hammered = idx < studsHammered;
            return (
              <circle
                key={idx}
                cx={pos.cx}
                cy={pos.cy}
                r={hammered ? 5.5 : 4}
                fill={hammered ? '#D4A36A' : 'none'}
                stroke={hammered ? '#5E3E14' : '#D4A36A'}
                strokeOpacity={hammered ? 1 : 0.45}
                strokeWidth="1.5"
              />
            );
          })}
        </svg>

        {!woodSmooth && (
          <button
            type="button"
            onClick={handleSand}
            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.98]"
          >
            <ShieldCheck className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'ar'
                ? `صقل ألواح الخشب (${sandedPanels}/٣)`
                : `Sand Seasoned Cedar Panel (${sandedPanels}/3)`}
            </span>
          </button>
        )}

        {woodSmooth && !stripsAligned && (
          <button
            type="button"
            onClick={handleAlignStrip}
            className="min-h-[48px] px-5 py-2.5 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-sm font-semibold active:scale-[0.98]"
          >
            {lang === 'ar'
              ? `تثبيت شريط النحاس المزخرف (${brassStrips}/٣)`
              : `Align Geometric Brass Inlay (${brassStrips}/3)`}
          </button>
        )}

        {stripsAligned && !completed && (
          <button
            type="button"
            onClick={handleHammerStud}
            className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center gap-2 active:scale-[0.98]"
          >
            <Hammer className="w-4 h-4 shrink-0" />
            <span>
              {lang === 'ar'
                ? `دقّ مسمار النحاس (${studsHammered}/٦)`
                : `Hammer Brass Stud (${studsHammered}/6)`}
            </span>
          </button>
        )}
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

export const CraftMiniGames: React.FC<CraftMiniGamesProps> = (props) => {
  return (
    <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-5 sm:p-7">
      {props.craft.id === 'al-sadu' && <AlSaduComplexGame {...props} />}
      {props.craft.id === 'khoos' && <KhoosSaroodGame {...props} />}
      {props.craft.id === 'liwa-dates' && <LiwaDatesGradingGame {...props} />}
      {props.craft.id === 'kharas' && <KharasDibsGame {...props} />}
      {props.craft.id === 'dallah' && <DallahMajlisGame {...props} />}
      {props.craft.id === 'tallie' && <TallieEmbroideryGame {...props} />}
      {props.craft.id === 'bukhoor' && <BukhoorAtelierGame {...props} />}
      {props.craft.id === 'al-burqa' && <AlBurqaGame {...props} />}
      {props.craft.id === 'al-qirba' && <AlQirbaGame {...props} />}
      {props.craft.id === 'falconry' && <FalconryGearGame {...props} />}
      {props.craft.id === 'mukhallat' && <MukhallatBlendingGame {...props} />}
      {props.craft.id === 'al-mandoos' && <AlMandoosChestGame {...props} />}
    </div>
  );
};
