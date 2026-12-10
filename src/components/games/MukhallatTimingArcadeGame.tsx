import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Droplets, Play, RotateCcw, Timer } from 'lucide-react';
import { HeritageExplorerBadge } from '../SaduTrimDivider';
import type { CraftGameProps } from './gameUtils';

type ArcadeStatus = 'ready' | 'playing' | 'won' | 'timeout';

interface EssenceRoundSpec {
  id: string;
  en: string;
  ar: string;
  noteEn: string;
  noteAr: string;
  hex: string;
  minPct: number;
  maxPct: number;
  speed: number; // % per second
  targetDrops: number; // blend target drops to complete this layer
}

const ESSENCE_ROUNDS: EssenceRoundSpec[] = [
  {
    id: 'oud',
    en: 'Aged Cambodian Oud',
    ar: 'دهن العود الكمبودي المعتق',
    noteEn: 'Deep Resinous Base',
    noteAr: 'القاعدة العطرية الأصيلة',
    hex: '#4A2511',
    minPct: 35,
    maxPct: 65,
    speed: 62,
    targetDrops: 2,
  },
  {
    id: 'rose',
    en: 'Taif Mountain Rose',
    ar: 'ورد الطائف الجبلي',
    noteEn: 'Velvety Floral Heart',
    noteAr: 'قلب العطر الزهري',
    hex: '#D23D6D',
    minPct: 38,
    maxPct: 66,
    speed: 70,
    targetDrops: 2,
  },
  {
    id: 'saffron',
    en: 'Liwa Saffron Infusion',
    ar: 'خلاصة زعفران ليوا',
    noteEn: 'Warm Spiced Opening',
    noteAr: 'نفحة الزعفران الدافئة',
    hex: '#C8521A',
    minPct: 30,
    maxPct: 56,
    speed: 76,
    targetDrops: 2,
  },
  {
    id: 'hojari_luban',
    en: 'Omani Royal Hojari Luban',
    ar: 'لبان الحوجري الملكي',
    noteEn: 'Sacred Desert Smoke',
    noteAr: 'اللبان العربي الصافي',
    hex: '#CDBA96',
    minPct: 48,
    maxPct: 74,
    speed: 82,
    targetDrops: 2,
  },
  {
    id: 'sandalwood',
    en: 'Pure Sandalwood Oil',
    ar: 'دهن الصندل الصافي',
    noteEn: 'Creamy Wood Binder',
    noteAr: 'مثبّت الصندل المخملي',
    hex: '#A06836',
    minPct: 36,
    maxPct: 64,
    speed: 86,
    targetDrops: 2,
  },
  {
    id: 'white_musk',
    en: 'Heritage White Musk',
    ar: 'المسك الأبيض الصافي',
    noteEn: 'Silky Pure Fixative',
    noteAr: 'نقاء المسك التراثي',
    hex: '#C5B7A1',
    minPct: 42,
    maxPct: 68,
    speed: 90,
    targetDrops: 2,
  },
  {
    id: 'ambergris',
    en: 'Warm Golden Ambergris',
    ar: 'العنبر الذهبي المعتّق',
    noteEn: 'Marine Amber Crown',
    noteAr: 'تاج العنبر الدافئ',
    hex: '#8C5624',
    minPct: 38,
    maxPct: 60,
    speed: 94,
    targetDrops: 2,
  },
];

const ROUND_SECONDS = 75;
const TOTAL_TARGET_DROPS = ESSENCE_ROUNDS.reduce((sum, r) => sum + r.targetDrops, 0);

export const MukhallatTimingArcadeGame: React.FC<CraftGameProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const badgeAwardedRef = useRef(false);

  const [status, setStatus] = useState<ArcadeStatus>('ready');
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [roundIdx, setRoundIdx] = useState(0);
  const [dropInRound, setDropInRound] = useState(0);
  const [totalDropsDone, setTotalDropsDone] = useState(0);

  const [meterPos, setMeterPos] = useState(18);
  const meterPosRef = useRef(18);
  const meterDirRef = useRef<1 | -1>(1);

  const [score, setScore] = useState(0);
  const [bullseyes, setBullseyes] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const resetState = useCallback(
    (nextStatus: ArcadeStatus, silent = false) => {
      if (!silent) onPlayClick();
      badgeAwardedRef.current = false;
      meterPosRef.current = 18;
      meterDirRef.current = 1;
      setStatus(nextStatus);
      setTimeLeft(ROUND_SECONDS);
      setRoundIdx(0);
      setDropInRound(0);
      setTotalDropsDone(0);
      setMeterPos(18);
      setScore(0);
      setBullseyes(0);
      setFeedback(null);
    },
    [onPlayClick]
  );

  useEffect(() => {
    resetState('ready', true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [craft.id]);

  // Countdown timer
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      setTimeLeft((prev) => Math.max(0, prev - 1));
    }, 1000);
    return () => window.clearInterval(id);
  }, [status]);

  useEffect(() => {
    if (status === 'playing' && timeLeft === 0) {
      setStatus('timeout');
    }
  }, [status, timeLeft]);

  // Smooth oscillating distillation needle
  useEffect(() => {
    if (status !== 'playing') return;
    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;

      const spec = ESSENCE_ROUNDS[roundIdx] ?? ESSENCE_ROUNDS[0];
      // Second drop in a round is slightly more energetic (+10%) for rhythmic variation
      const effectiveSpeed = dropInRound > 0 ? spec.speed * 1.08 : spec.speed;
      let next = meterPosRef.current + meterDirRef.current * effectiveSpeed * dt;

      if (next >= 100) {
        next = 100;
        meterDirRef.current = -1;
      } else if (next <= 0) {
        next = 0;
        meterDirRef.current = 1;
      }

      meterPosRef.current = next;
      setMeterPos(next);
      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [status, roundIdx, dropInRound]);

  const currentSpec = ESSENCE_ROUNDS[roundIdx] ?? ESSENCE_ROUNDS[0];

  const handleDistillTap = useCallback(() => {
    if (status !== 'playing') return;
    const pos = meterPosRef.current;
    const center = (currentSpec.minPct + currentSpec.maxPct) / 2;
    const halfBand = (currentSpec.maxPct - currentSpec.minPct) / 2;

    if (pos >= currentSpec.minPct && pos <= currentSpec.maxPct) {
      const isBullseye = Math.abs(pos - center) <= halfBand * 0.42;
      const pts = isBullseye ? 180 : 110;
      const nextTotalDrops = totalDropsDone + 1;
      setTotalDropsDone(nextTotalDrops);
      setScore((s) => s + pts);
      if (isBullseye) setBullseyes((b) => b + 1);
      onLoomTap(roundIdx + 1);

      const nextDropInRound = dropInRound + 1;
      const layerFinished = nextDropInRound >= currentSpec.targetDrops;

      if (layerFinished) {
        // Current essence layer fully balanced!
        setFeedback({
          ok: true,
          text: isBullseye
            ? lang === 'ar'
              ? `إصابة مثالية في المركز! اكتملت طبقة ${currentSpec.ar} +${pts} نقطة`
              : `Bullseye balance! Layer ${currentSpec.en} complete! +${pts} pts`
            : lang === 'ar'
              ? `توازن متقن! اكتملت طبقة ${currentSpec.ar} +${pts} نقطة`
              : `Clean blend! Layer ${currentSpec.en} complete! +${pts} pts`,
        });

        if (roundIdx + 1 >= ESSENCE_ROUNDS.length) {
          // Finished all 7 layers & all 14 drops!
          const timeBonus = timeLeft * 15;
          setScore((s) => s + timeBonus);
          setStatus('won');
          if (!badgeAwardedRef.current) {
            badgeAwardedRef.current = true;
            onBadgeEarned(craft.id);
          }
        } else {
          setRoundIdx((r) => r + 1);
          setDropInRound(0);
        }
      } else {
        // First drop distilled, waiting for second drop to harmonize layer
        setDropInRound(nextDropInRound);
        setFeedback({
          ok: true,
          text: isBullseye
            ? lang === 'ar'
              ? `قطرة أولى في المركز تماماً! أضف القطرة الثانية لموازنة ${currentSpec.ar}.`
              : `Bullseye drop (1/2)! Infuse 1 more drop to balance ${currentSpec.en}.`
            : lang === 'ar'
              ? `تم تقطير القطرة الأولى بنجاح! أضف القطرة الثانية لموازنة الطبقة.`
              : `First drop clean (1/2)! Distill 1 more drop to harmonize the layer.`,
        });
      }
    } else {
      onLoomTap(0);
      setFeedback({
        ok: false,
        text:
          pos < currentSpec.minPct
            ? lang === 'ar'
              ? 'مبكّر قليلاً — انتظر انزلاق المؤشر داخل النطاق المستهدف!'
              : 'Slightly early — wait for the needle to glide into the target zone!'
            : lang === 'ar'
              ? 'تجاوزت النطاق قليلاً — اضغط بدقة داخل المنطقة المحددة!'
              : 'Slightly past — tap right inside the glowing target zone!',
      });
    }
  }, [
    status,
    currentSpec,
    dropInRound,
    roundIdx,
    totalDropsDone,
    timeLeft,
    craft.id,
    lang,
    onLoomTap,
    onBadgeEarned,
  ]);

  // Keyboard Space/Enter quick distill while playing
  useEffect(() => {
    if (status !== 'playing') return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.code === 'Space' && e.target === document.body) {
        e.preventDefault();
        handleDistillTap();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [status, handleDistillTap]);

  const filledRounds = status === 'won' ? ESSENCE_ROUNDS.length : roundIdx;
  const timerPct = Math.round((timeLeft / ROUND_SECONDS) * 100);
  const inZone = meterPos >= currentSpec.minPct && meterPos <= currentSpec.maxPct;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar'
              ? 'تحدي المخلط التراثي · موازنة التولة وتقطير العطور'
              : 'MUKHALLAT TIMING ARCADE · DISTILL & BALANCE'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1 max-w-2xl">
            {lang === 'ar'
              ? 'اضغط «قطّر الآن» عندما يمر المؤشر داخل النطاق الذهبي لموازنة الزيوت العطرية السبعة (قطرتان لكل طبقة) قبل انتهاء الـ ٧٥ ثانية.'
              : 'Tap "Distill Essence Drop" whenever the gliding needle enters the target blend zone to balance all 7 royal oils (2 drops each) before the 75s timer runs out.'}
          </p>
        </div>

        {status === 'playing' && (
          <button
            type="button"
            onClick={() => resetState('playing')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:border-[#7A1C24] dark:hover:border-[#E2858D] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>{lang === 'ar' ? 'إعادة' : 'Reset'}</span>
          </button>
        )}
      </div>

      {/* HUD Strip */}
      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold">
          <div className="flex items-center gap-3 sm:gap-4 tabular-nums">
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'الطبقة:' : 'Layer:'}{' '}
              <strong className="text-[#7A1C24] dark:text-[#E2858D]">
                {status === 'won' ? ESSENCE_ROUNDS.length : roundIdx + 1}/{ESSENCE_ROUNDS.length}
              </strong>
            </span>
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'القطرات:' : 'Blend:'}{' '}
              <strong className="text-[#1E4632] dark:text-[#7CD4A6]">
                {totalDropsDone}/{TOTAL_TARGET_DROPS}
              </strong>
            </span>
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'النقاط:' : 'Score:'}{' '}
              <strong className="text-[#9C6631] dark:text-[#D4A36A]">{score}</strong>
            </span>
          </div>

          <span
            className={`inline-flex items-center gap-1.5 tabular-nums font-bold ${
              timeLeft <= 10 && status === 'playing'
                ? 'text-[#7A1C24] dark:text-[#E2858D]'
                : 'text-[#1E4632] dark:text-[#7CD4A6]'
            }`}
          >
            <Timer className="w-4 h-4 shrink-0" />
            <span>{timeLeft}s</span>
          </span>
        </div>

        <div className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#131B24] overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{
              width: `${timerPct}%`,
              backgroundColor: timeLeft <= 10 ? '#7A1C24' : '#1E4632',
            }}
          />
        </div>
      </div>

      {/* Main Play Area */}
      {(status === 'ready' || status === 'playing') && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-5">
          {status === 'ready' ? (
            <div className="py-6 flex flex-col items-center text-center gap-4">
              <svg viewBox="0 0 120 120" className="w-28 h-28" aria-hidden="true">
                <rect x="54" y="8" width="12" height="18" rx="3" fill="#CBD5E1" stroke="#57534E" strokeWidth="1.5" />
                <rect x="46" y="26" width="28" height="10" rx="3" fill="#9C6631" stroke="#1C1917" strokeWidth="1.4" />
                <path
                  d="M32 50 L46 36 H74 L88 50 V104 C88 110, 82 114, 76 114 H44 C38 114, 32 110, 32 104 Z"
                  fill="#FFFFFF"
                  stroke="#9C6631"
                  strokeWidth="2"
                />
                <rect x="36" y="70" width="48" height="40" rx="4" fill="#9C6631" fillOpacity="0.85" />
                <circle cx="60" cy="58" r="4" fill="#D23D6D" />
                <circle cx="60" cy="46" r="3" fill="#D4A36A" />
              </svg>
              <div className="space-y-1.5 max-w-md">
                <h4 className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                  {lang === 'ar' ? 'طقس موازنة المخلط الملكي' : 'Royal Mukhallat Balancing Ritual'}
                </h4>
                <p className="text-sm font-medium text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar'
                    ? 'قس واوزن ٧ طبقات أصيلة (العود المعتق، ورد الطائف، الزعفران، اللبان الحوجري، الصندل، المسك الأبيض، والعنبر) بمعدل قطرتين لكل طبقة داخل تولة الكريستال خلال ٧٥ ثانية.'
                    : 'Balance all 7 heritage oils (Aged Oud, Taif Rose, Saffron, Hojari Luban, Sandalwood, White Musk & Ambergris) with 2 drops each inside the crystal Tolah over 75 seconds!'}
                </p>
              </div>
              <button
                type="button"
                onClick={() => resetState('playing')}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-sm font-bold inline-flex items-center gap-2 hover:opacity-95"
              >
                <Play className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'ابدأ تقطير المخلط (٧٥ ثانية)' : 'Start Distilling (75s)'}</span>
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-12 gap-5 items-center">
              {/* Crystal Tolah Bottle Preview */}
              <div className="md:col-span-4 flex flex-col items-center gap-2">
                <svg viewBox="0 0 140 160" className="w-36 h-40" role="img" aria-label="Crystal tolah perfume bottle">
                  <rect x="64" y="10" width="12" height="22" rx="3" fill="#CBD5E1" stroke="#57534E" strokeWidth="1.5" />
                  <rect x="55" y="32" width="30" height="12" rx="3" fill="#9C6631" stroke="#1C1917" strokeWidth="1.5" />
                  <path
                    d="M38 58 L55 44 H85 L102 58 V138 C102 144, 96 148, 90 148 H50 C44 148, 38 144, 38 138 Z"
                    fill="#FFFFFF"
                    fillOpacity="0.9"
                    stroke="#9C6631"
                    strokeWidth="2"
                  />

                  {/* 7 Layer Bands inside Tolah */}
                  {ESSENCE_ROUNDS.map((layer, idx) => {
                    const isFullyDone = idx < filledRounds;
                    const isCurrent = idx === roundIdx && status === 'playing';
                    const isPartial = isCurrent && dropInRound === 1;

                    if (!isFullyDone && !isPartial) return null;

                    const bandY = 138 - (idx + 1) * 11.2;
                    const bandH = 10.4;

                    return (
                      <g key={layer.id}>
                        <rect
                          x="42"
                          y={bandY}
                          width={isPartial ? 28 : 56}
                          height={bandH}
                          rx="2"
                          fill={layer.hex}
                          fillOpacity={isPartial ? 0.75 : 0.95}
                        />
                        {isPartial && (
                          <rect
                            x="70"
                            y={bandY}
                            width="28"
                            height={bandH}
                            rx="2"
                            fill={layer.hex}
                            fillOpacity="0.2"
                            stroke={layer.hex}
                            strokeWidth="1"
                            strokeDasharray="2 2"
                          />
                        )}
                      </g>
                    );
                  })}

                  {/* Faceted Crystal Accent */}
                  <polygon points="70,62 80,72 70,82 60,72" fill="none" stroke="#9C6631" strokeWidth="1.5" />
                </svg>

                <div className="text-center">
                  <p className="text-xs font-semibold tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
                    {lang === 'ar'
                      ? `الطبقات المكتملة: ${filledRounds}/${ESSENCE_ROUNDS.length}`
                      : `Layers Balanced: ${filledRounds}/${ESSENCE_ROUNDS.length}`}
                  </p>
                  <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                    {lang === 'ar'
                      ? `قطرات المخلط: ${totalDropsDone}/${TOTAL_TARGET_DROPS}`
                      : `Total Drops: ${totalDropsDone}/${TOTAL_TARGET_DROPS}`}
                  </p>
                </div>
              </div>

              {/* Active Target Meter & Drop Trigger */}
              <div className="md:col-span-8 space-y-4">
                <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
                  <div className="flex items-center justify-between gap-2 text-xs font-bold">
                    <div className="flex items-center gap-2">
                      <span
                        className="w-3.5 h-3.5 rounded-full shrink-0 border border-[#FAF9F6] shadow-sm"
                        style={{ backgroundColor: currentSpec.hex }}
                      />
                      <div>
                        <span className="text-[#1C1917] dark:text-[#EDEAE4]">
                          {lang === 'ar' ? currentSpec.ar : currentSpec.en}
                        </span>
                        <span className="text-[10px] text-[#9C6631] dark:text-[#D4A36A] block font-normal">
                          {lang === 'ar' ? currentSpec.noteAr : currentSpec.noteEn}
                        </span>
                      </div>
                    </div>
                    <div className="text-right">
                      <span className="inline-block px-2 py-0.5 rounded-full bg-[#1E4632]/10 text-[#1E4632] dark:text-[#7CD4A6] text-[11px] font-bold">
                        {lang === 'ar'
                          ? `قطرة ${dropInRound + 1} من ${currentSpec.targetDrops}`
                          : `Drop ${dropInRound + 1} of ${currentSpec.targetDrops}`}
                      </span>
                      <span className="tabular-nums text-[#57534E] dark:text-[#9BA8B5] block text-[10px] mt-0.5">
                        {lang === 'ar' ? 'نطاق التوازن:' : 'Zone:'} {currentSpec.minPct}%–{currentSpec.maxPct}%
                      </span>
                    </div>
                  </div>

                  {/* Calibration Bar (LTR coordinates) */}
                  <div
                    dir="ltr"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      handleDistillTap();
                    }}
                    className="relative h-12 rounded-xl bg-[#EFECE6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden cursor-pointer touch-none select-none"
                  >
                    {/* Target Blend Zone */}
                    <div
                      className="absolute top-0 bottom-0 bg-[#1E4632]/25 dark:bg-[#266346]/35 border-x-2 border-[#1E4632] dark:border-[#7CD4A6]"
                      style={{
                        left: `${currentSpec.minPct}%`,
                        width: `${currentSpec.maxPct - currentSpec.minPct}%`,
                      }}
                    >
                      {/* Center Bullseye Marker */}
                      <div className="absolute top-0 bottom-0 left-1/2 -translate-x-1/2 w-1.5 bg-[#D4A36A]" />
                    </div>

                    {/* Gliding Distillation Marker */}
                    <div
                      className={`absolute top-1 bottom-1 w-3 -translate-x-1/2 rounded-full transition-colors duration-75 shadow-sm ${
                        inZone
                          ? 'bg-[#1E4632] dark:bg-[#7CD4A6] ring-2 ring-[#FAF9F6]'
                          : 'bg-[#7A1C24] dark:bg-[#E2858D]'
                      }`}
                      style={{ left: `${meterPos}%` }}
                    />
                  </div>
                </div>

                <button
                  type="button"
                  onPointerDown={(e) => {
                    e.preventDefault();
                    handleDistillTap();
                  }}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter' || e.key === ' ') {
                      e.preventDefault();
                      handleDistillTap();
                    }
                  }}
                  className="min-h-[52px] w-full px-5 py-3 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-sm font-bold inline-flex items-center justify-center gap-2 active:scale-[0.98] transition-transform touch-none select-none hover:opacity-95"
                >
                  <Droplets className="w-4 h-4 shrink-0" />
                  <span>
                    {lang === 'ar'
                      ? `قطّر «${currentSpec.ar}» (قطرة ${dropInRound + 1}/${currentSpec.targetDrops})`
                      : `Distill ${currentSpec.en} Drop (${dropInRound + 1}/${currentSpec.targetDrops})`}
                  </span>
                </button>

                {feedback && (
                  <p
                    role="status"
                    className={`text-xs sm:text-sm font-semibold text-center ${
                      feedback.ok
                        ? 'text-[#1E4632] dark:text-[#7CD4A6]'
                        : 'text-[#7A1C24] dark:text-[#E2858D]'
                    }`}
                  >
                    {feedback.text}
                  </p>
                )}

                {/* 7 Essence Target Pills */}
                <div className="grid grid-cols-7 gap-1 text-center text-[10px] sm:text-[11px] font-semibold">
                  {ESSENCE_ROUNDS.map((es, idx) => {
                    const done = idx < filledRounds;
                    const active = idx === roundIdx && status === 'playing';
                    return (
                      <div
                        key={es.id}
                        className={`rounded-lg border py-1.5 px-0.5 truncate flex flex-col items-center gap-0.5 ${
                          done
                            ? 'bg-[#1E4632] border-[#1E4632] text-white'
                            : active
                              ? 'border-[#9C6631] bg-[#FFFFFF] dark:bg-[#131B24] text-[#7A1C24] dark:text-[#E2858D] ring-1 ring-[#9C6631]'
                              : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF]/60 dark:bg-[#131B24]/60 text-[#57534E] dark:text-[#9BA8B5]'
                        }`}
                      >
                        <span className="truncate w-full block">
                          {lang === 'ar' ? es.ar.split(' ')[0] : es.en.split(' ')[0]}
                        </span>
                        <span className="text-[9px] tabular-nums opacity-90">
                          {done ? '✓' : active ? `${dropInRound}/${es.targetDrops}` : `0/${es.targetDrops}`}
                        </span>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {/* Win / Time-Up Summary */}
      {(status === 'won' || status === 'timeout') && (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                  {status === 'won'
                    ? lang === 'ar'
                      ? 'اكتملت تولة المخلط الإماراتي الملكي!'
                      : 'Emirati Mukhallat Balanced!'
                    : lang === 'ar'
                      ? 'انتهى الوقت! أعد التقطير'
                      : "Time's Up!"}
                </h4>
                <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
                  {status === 'won'
                    ? lang === 'ar'
                      ? 'نجحت في تقطير وموازنة جميع الزيوت العطرية السبعة (١٤ قطرة متقنة) في الوقت المحدد.'
                      : 'You balanced all 7 royal botanical layers (14 calibrated drops) inside the crystal Tolah bottle before time ran out.'
                    : lang === 'ar'
                      ? 'أعد المحاولة لإكمال وموازنة الطبقات السبعة قبل انتهاء الثواني الـ ٧٥.'
                      : 'Play another round to distill and balance all 7 essence layers within 75 seconds.'}
                </p>
              </div>
              {status === 'won' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                  <Check className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'توازن ملكي فاخر' : 'Royal Master Blend'}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-4 gap-2.5 text-center">
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'الطبقات' : 'Layers'}
                </p>
                <p className="text-base sm:text-lg font-bold tabular-nums text-[#7A1C24] dark:text-[#E2858D]">
                  {filledRounds}/{ESSENCE_ROUNDS.length}
                </p>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'القطرات' : 'Drops'}
                </p>
                <p className="text-base sm:text-lg font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
                  {totalDropsDone}/{TOTAL_TARGET_DROPS}
                </p>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'إصابات المركز' : 'Bullseyes'}
                </p>
                <p className="text-base sm:text-lg font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
                  {bullseyes}
                </p>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'النقاط' : 'Score'}
                </p>
                <p className="text-base sm:text-lg font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
                  {score}
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => resetState('playing')}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-sm font-bold inline-flex items-center gap-2 hover:opacity-95"
              >
                <RotateCcw className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'العب مرة أخرى' : 'Play Again'}</span>
              </button>
            </div>
          </div>

          {status === 'won' && (
            <HeritageExplorerBadge
              craftId={craft.id}
              craftTitle={lang === 'ar' ? craft.arabicTitle : craft.title}
              lang={lang}
            />
          )}
        </div>
      )}
    </div>
  );
};
