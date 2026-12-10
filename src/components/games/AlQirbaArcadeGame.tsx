import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Droplets, Play, RotateCcw, Sparkles, Timer } from 'lucide-react';
import { HeritageExplorerBadge } from '../SaduTrimDivider';
import type { CraftGameProps } from './gameUtils';

type ArcadeStatus = 'ready' | 'playing' | 'won' | 'timeout';

interface BotanicalIngredient {
  id: string;
  en: string;
  ar: string;
  hex: string;
  iconBg: string;
}

const BOTANICALS: BotanicalIngredient[] = [
  { id: 'rumman', en: 'Pomegranate Rind', ar: 'قشر الرمان', hex: '#7A1C24', iconBg: 'bg-[#7A1C24]' },
  { id: 'qarat', en: 'Acacia Pods (Qarat)', ar: 'قرظ السمر', hex: '#9C6631', iconBg: 'bg-[#9C6631]' },
  { id: 'salt', en: 'Desert Rock Salt', ar: 'ملح صخري', hex: '#E2DBD2', iconBg: 'bg-[#D6CFC4]' },
];

const TARGET_QIRBAS = 3;
const ROUND_SECONDS = 50;
const STITCHES_PER_QIRBA = 5;

export const AlQirbaArcadeGame: React.FC<CraftGameProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const badgeAwardedRef = useRef(false);

  const [status, setStatus] = useState<ArcadeStatus>('ready');
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [qirbasCompleted, setQirbasCompleted] = useState(0);

  // Sub-step inside current Qirba: 0 = cure botanicals, 1 = stitch seam, 2 = fill water
  const [cureList, setCureList] = useState<string[]>([]);
  const [stitches, setStitches] = useState(0);
  const [waterLevel, setWaterLevel] = useState(0); // 0 to 100

  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);
  const [heldItem, setHeldItem] = useState<string | null>(null);

  const resetState = useCallback(
    (nextStatus: ArcadeStatus, silent = false) => {
      if (!silent) onPlayClick();
      badgeAwardedRef.current = false;
      setStatus(nextStatus);
      setTimeLeft(ROUND_SECONDS);
      setQirbasCompleted(0);
      setCureList([]);
      setStitches(0);
      setWaterLevel(0);
      setScore(0);
      setFeedback(null);
      setHeldItem(null);
    },
    [onPlayClick]
  );

  useEffect(() => {
    resetState('ready', true);
  }, [craft.id, resetState]);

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
      setHeldItem(null);
    }
  }, [status, timeLeft]);

  // Handle Botanical Application
  const handleApplyBotanical = useCallback(
    (id: string) => {
      if (status !== 'playing') return;
      if (cureList.includes(id)) return;

      const nextCure = [...cureList, id];
      setCureList(nextCure);
      setScore((s) => s + 80);
      onLoomTap(nextCure.length);

      const target = BOTANICALS.find((b) => b.id === id);
      const name = target ? (lang === 'ar' ? target.ar : target.en) : '';

      if (nextCure.length === BOTANICALS.length) {
        setFeedback({
          ok: true,
          text:
            lang === 'ar'
              ? 'تمت دباغة الجلد وتنعيمه! الآن خِط الحواف لمنع تسرب الماء.'
              : 'Hide fully tanned and cured! Now stitch the watertight seams.',
        });
      } else {
        setFeedback({
          ok: true,
          text:
            lang === 'ar'
              ? `أُضيف ${name}! استكمل بقية مواد الدباغة الطبيعية.`
              : `Infused ${name}! Add the remaining tanning elements.`,
        });
      }
      setHeldItem(null);
    },
    [status, cureList, lang, onLoomTap]
  );

  // Handle Single Stitch
  const handleStitch = useCallback(
    (stitchIdx?: number) => {
      if (status !== 'playing' || cureList.length < BOTANICALS.length) return;
      if (stitches >= STITCHES_PER_QIRBA) return;

      const nextStitches = stitchIdx !== undefined ? Math.max(stitches + 1, stitchIdx + 1) : stitches + 1;
      setStitches(nextStitches);
      setScore((s) => s + 70);
      onLoomTap(nextStitches);

      if (nextStitches >= STITCHES_PER_QIRBA) {
        setFeedback({
          ok: true,
          text:
            lang === 'ar'
              ? 'خياطة كتانية محكمة ومقاومة للماء! املأ القربة الآن بماء البئر العذب.'
              : 'Seam watertight and secured! Now fill the Qirba with cool well water.',
        });
      } else {
        setFeedback({
          ok: true,
          text:
            lang === 'ar'
              ? `غرزة متقنة (${nextStitches}/${STITCHES_PER_QIRBA})!`
              : `Clean linen stitch (${nextStitches}/${STITCHES_PER_QIRBA})!`,
        });
      }
    },
    [status, cureList.length, stitches, lang, onLoomTap]
  );

  // Handle Pour Water
  const handlePourWater = useCallback(() => {
    if (status !== 'playing' || stitches < STITCHES_PER_QIRBA) return;

    const nextLevel = Math.min(100, waterLevel + 34);
    setWaterLevel(nextLevel);
    onLoomTap(Math.ceil(nextLevel / 25));

    if (nextLevel >= 100) {
      const nextDone = qirbasCompleted + 1;
      setQirbasCompleted(nextDone);
      const bonus = 250;
      setScore((s) => s + bonus);

      if (nextDone >= TARGET_QIRBAS) {
        // Won the game!
        const timeBonus = timeLeft * 15;
        setScore((s) => s + timeBonus);
        setStatus('won');
        setFeedback({
          ok: true,
          text:
            lang === 'ar'
              ? 'مبارك! تم تجهيز وحفظ ٣ قرب جلدية عذبة بالكامل!'
              : 'Victory! All 3 desert Qirba waterskins prepared & filled!',
        });
        if (!badgeAwardedRef.current) {
          badgeAwardedRef.current = true;
          onBadgeEarned(craft.id);
        }
      } else {
        // Advance to next Qirba
        setCureList([]);
        setStitches(0);
        setWaterLevel(0);
        setFeedback({
          ok: true,
          text:
            lang === 'ar'
              ? `اكتملت القربة (${nextDone}/${TARGET_QIRBAS})! ابدأ بتجهيز القربة التالية.`
              : `Qirba filled (${nextDone}/${TARGET_QIRBAS})! Start crafting the next waterskin.`,
        });
      }
    } else {
      setScore((s) => s + 40);
      setFeedback({
        ok: true,
        text:
          lang === 'ar'
            ? `ماء البئر العذب يملأ القربة (${nextLevel}%)`
            : `Filling fresh oasis water (${nextLevel}%)`,
      });
    }
  }, [status, stitches, waterLevel, qirbasCompleted, timeLeft, lang, onLoomTap, onBadgeEarned, craft.id]);

  const timerPct = Math.round((timeLeft / ROUND_SECONDS) * 100);
  const hideCured = cureList.length >= BOTANICALS.length;
  const seamSewn = stitches >= STITCHES_PER_QIRBA;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar'
              ? 'تحدي قربة الماء الصحراوية · دباغة وخياطة وتعبئة'
              : 'AL-QIRBA WATERSKIN ARCADE · CURE, STITCH & FILL'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1 max-w-2xl">
            {lang === 'ar'
              ? 'جهّز ٣ قرب جلدية صحراوية (ادبغ بالمواد الطبيعية، خِط الحواف المحكمة، واملأها بماء البئر البارد) قبل نفاد المؤقت!'
              : 'Prepare and fill 3 traditional desert leather waterskins (cure hide, stitch watertight seam, pour well water) before the 50s timer expires!'}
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

      {/* HUD Bar */}
      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-3.5 space-y-2">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold">
          <div className="flex items-center gap-3 sm:gap-4 tabular-nums">
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'القرب المكتملة:' : 'Waterskins:'}{' '}
              <strong className="text-[#7A1C24] dark:text-[#E2858D]">
                {status === 'won' ? TARGET_QIRBAS : qirbasCompleted}/{TARGET_QIRBAS}
              </strong>
            </span>
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'المرحلة الحالية:' : 'Stage:'}{' '}
              <strong className="text-[#1E4632] dark:text-[#7CD4A6]">
                {!hideCured
                  ? lang === 'ar'
                    ? `١. دباغة (${cureList.length}/3)`
                    : `1. Cure (${cureList.length}/3)`
                  : !seamSewn
                    ? lang === 'ar'
                      ? `٢. خياطة (${stitches}/${STITCHES_PER_QIRBA})`
                      : `2. Stitch (${stitches}/${STITCHES_PER_QIRBA})`
                    : lang === 'ar'
                      ? `٣. ملء الماء (${waterLevel}%)`
                      : `3. Fill (${waterLevel}%)`}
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

      {/* Main Game Screen */}
      {(status === 'ready' || status === 'playing') && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-5">
          {status === 'ready' ? (
            <div className="py-6 flex flex-col items-center text-center gap-4">
              <svg viewBox="0 0 160 120" className="w-36 h-28" aria-hidden="true">
                <path
                  d="M28 70 C22 92, 46 108, 80 106 C120 104, 142 88, 148 62 L158 50 L148 40 L136 50 C110 38, 54 40, 28 70 Z"
                  fill="#9C5C34"
                  stroke="#5E351A"
                  strokeWidth="2.5"
                />
                <path
                  d="M40 90 C70 102, 114 96, 140 68"
                  fill="none"
                  stroke="#EDEAE4"
                  strokeWidth="2.5"
                  strokeDasharray="4 3"
                />
                <circle cx="80" cy="74" r="5" fill="#8BA7B5" />
                <circle cx="106" cy="68" r="4" fill="#8BA7B5" />
              </svg>

              <div className="space-y-1.5 max-w-md">
                <h4 className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                  {lang === 'ar' ? 'حرفة القربة الصحراوية الأصيلة' : 'Desert Qirba Craft & Fill Challenge'}
                </h4>
                <p className="text-sm font-medium text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar'
                    ? 'في كل قربة: ١) اضغط مواد الدباغة الثلاث (الرمان، القرظ، الملح). ٢) اضغط نقاط الخياطة الكتانية لإحكام الجلد. ٣) اضغط زر ملء الماء العذب!'
                    : 'For each waterskin: 1) Tap the 3 botanical cures (pomegranate, acacia, salt). 2) Tap the 5 stitch points. 3) Pour cool oasis water to 100%!'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => resetState('playing')}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-sm font-bold inline-flex items-center gap-2 hover:opacity-95"
              >
                <Play className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'ابدأ تجهيز القرب (٥٠ ثانية)' : 'Start Challenge (50s)'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Interactive Qirba Workbench SVG */}
              <div
                onDragOver={(e) => e.preventDefault()}
                onDrop={(e) => {
                  e.preventDefault();
                  const item = e.dataTransfer.getData('text/plain');
                  if (item && !cureList.includes(item)) {
                    handleApplyBotanical(item);
                  }
                }}
                className="relative rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 flex flex-col items-center justify-center overflow-hidden"
              >
                {/* Visual Water Level Indicator background aura */}
                {waterLevel > 0 && (
                  <div
                    className="absolute inset-0 bg-[#8BA7B5]/10 pointer-events-none transition-all duration-300"
                    style={{ opacity: waterLevel / 100 }}
                  />
                )}

                <svg
                  viewBox="0 0 340 170"
                  className="w-full max-w-md select-none touch-none"
                  role="img"
                  aria-label="Desert leather Qirba waterskin crafting bench"
                >
                  <defs>
                    <linearGradient id="qirbaLeatherGrad" x1="0%" y1="0%" x2="100%" y2="100%">
                      <stop
                        offset="0%"
                        stopColor={
                          waterLevel >= 100
                            ? '#582E16'
                            : hideCured
                              ? '#8A4C28'
                              : cureList.length === 2
                                ? '#AD6E44'
                                : cureList.length === 1
                                  ? '#C39268'
                                  : '#D9C5AD'
                        }
                      />
                      <stop
                        offset="100%"
                        stopColor={
                          waterLevel >= 100
                            ? '#6E3A1C'
                            : hideCured
                              ? '#A35D33'
                              : cureList.length === 2
                                ? '#C18155'
                                : cureList.length === 1
                                  ? '#D2A781'
                                  : '#E5D6C4'
                        }
                      />
                    </linearGradient>
                  </defs>

                  {/* Carrying leather strap */}
                  <path
                    d="M74 80 C116 26, 218 24, 274 64"
                    fill="none"
                    stroke="#5E351A"
                    strokeWidth={seamSewn ? '5' : '2'}
                    strokeDasharray={seamSewn ? undefined : '5 4'}
                    strokeOpacity={seamSewn ? '1' : '0.4'}
                  />

                  {/* Main Hide Body */}
                  <path
                    d="M52 94 C40 128, 76 150, 134 148 C198 146, 248 120, 274 78 L298 62 L284 48 L258 66 C216 48, 112 50, 52 94 Z"
                    fill="url(#qirbaLeatherGrad)"
                    stroke="#5E351A"
                    strokeWidth="2.5"
                    className="cursor-pointer"
                    onClick={() => {
                      if (heldItem) {
                        handleApplyBotanical(heldItem);
                      }
                    }}
                  />

                  {/* Spout Neck Ring & Cord */}
                  <rect x="282" y="52" width="14" height="12" rx="2" fill="#5E351A" />
                  {waterLevel > 0 && (
                    <path
                      d="M294 56 C310 56, 314 66, 320 74"
                      fill="none"
                      stroke="#8BA7B5"
                      strokeWidth="3"
                      strokeLinecap="round"
                    />
                  )}

                  {/* Seam guide line */}
                  <path
                    d="M68 126 C124 142, 202 132, 260 84"
                    fill="none"
                    stroke="#EDEAE4"
                    strokeOpacity={seamSewn ? '0.7' : '0.35'}
                    strokeWidth="2"
                    strokeDasharray="4 4"
                  />

                  {/* 5 Interactive Stitch Puncture Points */}
                  {Array.from({ length: STITCHES_PER_QIRBA }).map((_, i) => {
                    const x = 82 + i * 38;
                    const y = 130 - i * 9;
                    const isDone = i < stitches;
                    const isNext = hideCured && i === stitches;

                    return (
                      <g
                        key={i}
                        className={isNext ? 'cursor-pointer animate-pulse' : isDone ? '' : 'opacity-40'}
                        onClick={() => {
                          if (hideCured && !seamSewn) {
                            handleStitch(i);
                          }
                        }}
                      >
                        {/* Target pulse ring */}
                        {isNext && (
                          <circle cx={x} cy={y} r="12" fill="#D4A36A" fillOpacity="0.35" className="animate-ping" />
                        )}
                        {/* Stitch hole */}
                        <circle
                          cx={x}
                          cy={y}
                          r={isDone ? '4.5' : '6'}
                          fill={isDone ? '#EDEAE4' : '#FAF9F6'}
                          stroke={isDone ? '#5E351A' : isNext ? '#D4A36A' : '#78716C'}
                          strokeWidth="2"
                        />
                        {/* Needle stitch thread tick */}
                        {isDone && (
                          <line
                            x1={x - 4}
                            y1={y - 6}
                            x2={x + 4}
                            y2={y + 6}
                            stroke="#EDEAE4"
                            strokeWidth="3"
                            strokeLinecap="round"
                          />
                        )}
                      </g>
                    );
                  })}

                  {/* Beaded water condensation droplets */}
                  {waterLevel > 0 && (
                    <g>
                      <circle cx="120" cy="100" r={Math.min(5, 2 + waterLevel * 0.04)} fill="#8BA7B5" />
                      <circle cx="160" cy="94" r={Math.min(6, 2 + waterLevel * 0.05)} fill="#8BA7B5" />
                      <circle cx="200" cy="88" r={Math.min(5, 2 + waterLevel * 0.04)} fill="#8BA7B5" />
                      <circle cx="230" cy="98" r={Math.min(4, 2 + waterLevel * 0.03)} fill="#8BA7B5" />
                      {waterLevel >= 100 && (
                        <>
                          <circle cx="140" cy="116" r="4.5" fill="#8BA7B5" />
                          <circle cx="180" cy="112" r="5" fill="#8BA7B5" />
                        </>
                      )}
                    </g>
                  )}
                </svg>

                {/* Progress message tag */}
                <span className="text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] mt-2">
                  {!hideCured
                    ? lang === 'ar'
                      ? 'الخطوة ١: اضغط مواد الدباغة أو اسحبها إلى الجلد'
                      : 'Step 1: Tap botanical bowls or drag them onto the hide'
                    : !seamSewn
                      ? lang === 'ar'
                        ? 'الخطوة ٢: اضغط نقاط الخياطة لتثبيت خيط الكتان المشمّع'
                        : 'Step 2: Tap the glowing stitch points along the seam'
                      : lang === 'ar'
                        ? 'الخطوة ٣: اسكب ماء البئر حتى امتلاء القربة تماماً'
                        : 'Step 3: Pour cool well water until the Qirba is full!'}
                </span>
              </div>

              {/* Step 1: 3 Botanical Jars */}
              {!hideCured && (
                <div className="space-y-2">
                  <p className="text-xs font-bold text-[#57534E] dark:text-[#9BA8B5]">
                    {lang === 'ar' ? 'مواد الدباغة النباتية الصحراوية:' : 'Desert Botanical Tanning Agents:'}
                  </p>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {BOTANICALS.map((bot) => {
                      const applied = cureList.includes(bot.id);
                      return (
                        <button
                          key={bot.id}
                          type="button"
                          disabled={applied}
                          draggable={!applied}
                          onDragStart={(e) => {
                            e.dataTransfer.setData('text/plain', bot.id);
                            setHeldItem(bot.id);
                          }}
                          onClick={() => handleApplyBotanical(bot.id)}
                          className={`min-h-[48px] px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2.5 transition-all ${
                            applied
                              ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] text-white opacity-85'
                              : 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#E6E2DC] dark:border-[#24313F] text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] active:scale-[0.98] shadow-sm'
                          }`}
                        >
                          <span
                            className="w-4 h-4 rounded-full border border-black/15 shrink-0"
                            style={{ backgroundColor: bot.hex }}
                          />
                          <span>{lang === 'ar' ? bot.ar : bot.en}</span>
                          {applied && <Check className="w-4 h-4 ml-1" />}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}

              {/* Step 2: Stitch Seam Button */}
              {hideCured && !seamSewn && (
                <div className="flex flex-col items-center gap-2">
                  <button
                    type="button"
                    onClick={() => handleStitch()}
                    className="min-h-[50px] w-full max-w-md px-6 py-3 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] hover:opacity-95 shadow-sm"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? `خياطة غرزة الكتان المشمّع (${stitches}/${STITCHES_PER_QIRBA})`
                        : `Pull Watertight Linen Stitch (${stitches}/${STITCHES_PER_QIRBA})`}
                    </span>
                  </button>
                </div>
              )}

              {/* Step 3: Pour Cool Water Button */}
              {seamSewn && (
                <div className="flex flex-col items-center gap-3">
                  <div className="w-full max-w-md h-3 rounded-full bg-[#EFECE6] dark:bg-[#131B24] overflow-hidden border border-[#E6E2DC] dark:border-[#24313F]">
                    <div
                      className="h-full bg-[#8BA7B5] transition-all duration-300"
                      style={{ width: `${waterLevel}%` }}
                    />
                  </div>

                  <button
                    type="button"
                    onClick={handlePourWater}
                    className="min-h-[50px] w-full max-w-md px-6 py-3 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] hover:opacity-95 shadow-sm"
                  >
                    <Droplets className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? `اسكب ماء البئر العذب (${waterLevel}%)`
                        : `Pour Cool Well Water (${waterLevel}%)`}
                    </span>
                  </button>
                </div>
              )}

              {/* Feedback banner */}
              {feedback && (
                <p
                  role="status"
                  className={`text-xs sm:text-sm font-semibold text-center ${
                    feedback.ok ? 'text-[#1E4632] dark:text-[#7CD4A6]' : 'text-[#7A1C24] dark:text-[#E2858D]'
                  }`}
                >
                  {feedback.text}
                </p>
              )}
            </div>
          )}
        </div>
      )}

      {/* Win / Timeout Summary Card */}
      {(status === 'won' || status === 'timeout') && (
        <div className="space-y-4">
          <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <h4 className="font-editorial text-xl font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                  {status === 'won'
                    ? lang === 'ar'
                      ? 'مبارك! أتقنت دباغة وتعبئة القرب الصحراوية'
                      : 'Master Qirba Tanner & Oasis Carrier!'
                    : lang === 'ar'
                      ? 'انتهى الوقت! حاول مجدداً'
                      : "Time's Up!"}
                </h4>
                <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
                  {status === 'won'
                    ? lang === 'ar'
                      ? 'نجحت في دباغة وخياطة وتعبئة ٣ قرب جلدية عذبة قبل نفاد الوقت، وحافظت على تقاليد أهل الصحراء.'
                      : 'You cured, stitched, and filled all 3 authentic desert waterskins before time ran out!'
                    : lang === 'ar'
                      ? 'السرعة والإتقان مهمان في هجير الصحراء! اضغط على "العب مرة أخرى" لبدء جولة جديدة.'
                      : 'Swiftness and airtight craftsmanship are vital in the desert! Tap Play Again to start a new round.'}
                </p>
              </div>

              {status === 'won' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                  <Check className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'صانع قرب خبير' : 'Master Qirba Crafter'}</span>
                </span>
              )}
            </div>

            {/* Score Stats */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'القرب المكتملة' : 'Waterskins'}
                </p>
                <p className="text-base sm:text-lg font-bold tabular-nums text-[#7A1C24] dark:text-[#E2858D]">
                  {status === 'won' ? TARGET_QIRBAS : qirbasCompleted}/{TARGET_QIRBAS}
                </p>
              </div>

              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'الوقت المتبقي' : 'Time Left'}
                </p>
                <p className="text-base sm:text-lg font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
                  {timeLeft}s
                </p>
              </div>

              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'النقاط الكلية' : 'Total Score'}
                </p>
                <p className="text-base sm:text-lg font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
                  {score}
                </p>
              </div>
            </div>

            {/* Play Again Button */}
            <div className="flex justify-end pt-1">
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
