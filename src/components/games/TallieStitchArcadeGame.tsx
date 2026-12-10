import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Play, RotateCcw, Timer } from 'lucide-react';
import { HeritageExplorerBadge } from '../SaduTrimDivider';
import { clientToSvgPoint, pointDistance, type CraftGameProps } from './gameUtils';

type ArcadeStatus = 'ready' | 'playing' | 'won' | 'timeout';
type SpoolId = 'crimson' | 'silver' | 'gold' | 'rose';

interface SpoolMeta {
  id: SpoolId;
  en: string;
  ar: string;
  hex: string;
  x: number;
  y: number;
}

const SPOOLS: SpoolMeta[] = [
  { id: 'crimson', en: 'Crimson', ar: 'عنابي', hex: '#7A1C24', x: 70, y: 42 },
  { id: 'silver', en: 'Silver', ar: 'فضي', hex: '#CBD5E1', x: 150, y: 42 },
  { id: 'gold', en: 'Gold', ar: 'ذهبي', hex: '#D4A36A', x: 230, y: 42 },
  { id: 'rose', en: 'Rose', ar: 'وردي', hex: '#A33640', x: 310, y: 42 },
];

const SPOOL_BY_ID: Record<SpoolId, SpoolMeta> = {
  crimson: SPOOLS[0],
  silver: SPOOLS[1],
  gold: SPOOLS[2],
  rose: SPOOLS[3],
};

const PATTERN_ROUNDS: SpoolId[][] = [
  ['crimson', 'silver', 'gold', 'crimson'],
  ['gold', 'silver', 'crimson', 'gold'],
  ['rose', 'gold', 'silver', 'rose'],
  ['crimson', 'gold', 'rose', 'silver'],
  ['silver', 'crimson', 'gold', 'rose'],
];

const SLOT_POSITIONS = [
  { x: 96, y: 154 },
  { x: 158, y: 154 },
  { x: 222, y: 154 },
  { x: 284, y: 154 },
];

const ROUND_SECONDS = 45;
const VB_W = 380;
const VB_H = 210;

export const TallieStitchArcadeGame: React.FC<CraftGameProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const badgeAwardedRef = useRef(false);

  const [status, setStatus] = useState<ArcadeStatus>('ready');
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [roundIdx, setRoundIdx] = useState(0);
  const [slotIdx, setSlotIdx] = useState(0);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [stitchesTotal, setStitchesTotal] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const [draggingSpool, setDraggingSpool] = useState<SpoolId | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);

  const resetState = useCallback(
    (nextStatus: ArcadeStatus, silent = false) => {
      if (!silent) onPlayClick();
      badgeAwardedRef.current = false;
      setStatus(nextStatus);
      setTimeLeft(ROUND_SECONDS);
      setRoundIdx(0);
      setSlotIdx(0);
      setScore(0);
      setStreak(0);
      setStitchesTotal(0);
      setFeedback(null);
      setDraggingSpool(null);
      setDragPos(null);
    },
    [onPlayClick]
  );

  useEffect(() => {
    resetState('ready', true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [craft.id]);

  // Countdown Timer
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
      setDraggingSpool(null);
      setDragPos(null);
    }
  }, [status, timeLeft]);

  const currentPattern = PATTERN_ROUNDS[roundIdx] ?? PATTERN_ROUNDS[0];
  const expectedSpoolId = currentPattern[slotIdx];

  const attemptStitch = useCallback(
    (chosenId: SpoolId) => {
      if (status !== 'playing') return;

      if (chosenId === expectedSpoolId) {
        const nextStreak = streak + 1;
        const pts = 50 + Math.min(4, Math.floor(nextStreak / 2)) * 15;
        onLoomTap(slotIdx + 1);
        setStreak(nextStreak);
        setScore((s) => s + pts);
        setStitchesTotal((t) => t + 1);
        setFeedback({
          ok: true,
          text:
            lang === 'ar'
              ? `غرزة متقنة! +${pts} نقطة`
              : `Clean Kajoohah stitch! +${pts} pts`,
        });

        if (slotIdx + 1 >= currentPattern.length) {
          // Completed a full row!
          if (roundIdx + 1 >= PATTERN_ROUNDS.length) {
            const timeBonus = timeLeft * 15;
            setScore((s) => s + 100 + timeBonus);
            setStatus('won');
            setDraggingSpool(null);
            setDragPos(null);
            if (!badgeAwardedRef.current) {
              badgeAwardedRef.current = true;
              onBadgeEarned(craft.id);
            }
          } else {
            setScore((s) => s + 100);
            setRoundIdx((r) => r + 1);
            setSlotIdx(0);
          }
        } else {
          setSlotIdx((i) => i + 1);
        }
      } else {
        onLoomTap(0);
        setStreak(0);
        const expectedMeta = SPOOL_BY_ID[expectedSpoolId];
        setFeedback({
          ok: false,
          text:
            lang === 'ar'
              ? `اختر بكرة «${expectedMeta.ar}» لمطابقة النقشة`
              : `Match the active slot with ${expectedMeta.en} thread`,
        });
      }
    },
    [status, expectedSpoolId, streak, slotIdx, currentPattern.length, roundIdx, timeLeft, craft.id, lang, onLoomTap, onBadgeEarned]
  );

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingSpool || status !== 'playing') return;
    const pt = clientToSvgPoint(svgRef.current, e.clientX, e.clientY, VB_W, VB_H);
    setDragPos(pt);

    const activeTarget = SLOT_POSITIONS[slotIdx];
    if (activeTarget && pointDistance(pt, activeTarget) <= 24) {
      const spool = draggingSpool;
      setDraggingSpool(null);
      setDragPos(null);
      attemptStitch(spool);
    }
  };

  const handleSvgPointerUp = () => {
    if (!draggingSpool) return;
    // If released without reaching a slot, treat a tap on the spool itself as a quick-stitch!
    if (dragPos) {
      const spoolMeta = SPOOL_BY_ID[draggingSpool];
      if (pointDistance(dragPos, { x: spoolMeta.x, y: spoolMeta.y }) <= 26) {
        const picked = draggingSpool;
        setDraggingSpool(null);
        setDragPos(null);
        attemptStitch(picked);
        return;
      }
    }
    setDraggingSpool(null);
    setDragPos(null);
  };

  const timerPct = Math.round((timeLeft / ROUND_SECONDS) * 100);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar'
              ? 'تحدي التلي السريع · ضفر خيوط الكاجوجة'
              : 'KAJOOHAH ARCADE · FAST PATTERN STITCHING'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1 max-w-2xl">
            {lang === 'ar'
              ? 'اسحب خيط البكرة المطابقة إلى الحلقة المضيئة أو اضغط على اللون الصحيح لإكمال ٥ صفوف تلي قبل انتهاء الوقت.'
              : 'Drag each matching thread spool to the glowing slot—or tap the matching spool—to weave 5 Tallie braid rows before time runs out.'}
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
          <div className="flex items-center gap-4 tabular-nums">
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'الصف:' : 'Row:'}{' '}
              <strong className="text-[#7A1C24] dark:text-[#E2858D]">
                {status === 'won' ? PATTERN_ROUNDS.length : roundIdx + 1}/{PATTERN_ROUNDS.length}
              </strong>
            </span>
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'النقاط:' : 'Score:'}{' '}
              <strong className="text-[#9C6631] dark:text-[#D4A36A]">{score}</strong>
            </span>
            {streak >= 2 && (
              <span className="text-[#1E4632] dark:text-[#7CD4A6]">
                {streak}x {lang === 'ar' ? 'تتابع' : 'Streak'}
              </span>
            )}
          </div>

          <span
            className={`inline-flex items-center gap-1.5 tabular-nums font-bold ${
              timeLeft <= 8 && status === 'playing'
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
              backgroundColor: timeLeft <= 8 ? '#7A1C24' : '#1E4632',
            }}
          />
        </div>
      </div>

      {/* Main Play Arena */}
      {(status === 'ready' || status === 'playing') && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-5 space-y-4">
          {status === 'ready' ? (
            <div className="py-6 flex flex-col items-center text-center gap-4">
              <svg viewBox="0 0 220 110" className="w-48 h-24" aria-hidden="true">
                <path d="M25 98 C25 32, 195 32, 195 98 Z" fill="#7A1C24" stroke="#9C6631" strokeWidth="2.5" />
                <ellipse cx="110" cy="98" rx="85" ry="8" fill="#5A131A" />
                <rect x="92" y="42" width="36" height="44" rx="4" fill="#EDEAE4" />
                <line x1="95" y1="46" x2="125" y2="62" stroke="#7A1C24" strokeWidth="3" />
                <line x1="125" y1="46" x2="95" y2="62" stroke="#D4A36A" strokeWidth="3" />
                <line x1="95" y1="66" x2="125" y2="82" stroke="#CBD5E1" strokeWidth="3" />
                <line x1="125" y1="66" x2="95" y2="82" stroke="#7A1C24" strokeWidth="3" />
              </svg>
              <p className="text-sm font-medium text-[#1C1917] dark:text-[#EDEAE4] max-w-md">
                {lang === 'ar'
                  ? 'لديك ٤٥ ثانية لإكمال ٥ صفوف من التلي الذهبي. اسحب الخيط أو اضغط على البكرة المطابقة لكل غرزة!'
                  : 'You have 45 seconds to weave 5 decorative Tallie rows. Drag or tap the matching thread spool for each stitch slot!'}
              </p>
              <button
                type="button"
                onClick={() => resetState('playing')}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-sm font-bold inline-flex items-center gap-2 hover:opacity-95"
              >
                <Play className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'ابدأ التحدي (٤٥ ثانية)' : 'Start Stitching (45s)'}</span>
              </button>
            </div>
          ) : (
            <>
              {/* Interactive Kajoohah Loom SVG */}
              <div dir="ltr" className="flex justify-center">
                <svg
                  ref={svgRef}
                  viewBox={`0 0 ${VB_W} ${VB_H}`}
                  onPointerMove={handleSvgPointerMove}
                  onPointerUp={handleSvgPointerUp}
                  onPointerCancel={() => {
                    setDraggingSpool(null);
                    setDragPos(null);
                  }}
                  className="w-full max-w-[540px] aspect-[380/210] rounded-xl border border-[#E6E2DC] dark:border-[#24313F] touch-none select-none"
                  role="img"
                  aria-label="Kajoohah Tallie thread-connecting board"
                >
                  <rect width={VB_W} height={VB_H} className="fill-[#EFECE6] dark:fill-[#131B24]" />

                  {/* Kajoohah Cushion Base at Bottom */}
                  <path
                    d="M46 196 C46 112, 334 112, 334 196 Z"
                    fill="#7A1C24"
                    stroke="#9C6631"
                    strokeWidth="2.5"
                  />
                  <ellipse cx="190" cy="196" rx="144" ry="8" fill="#5A131A" />

                  {/* Fabric Band Track across Cushion */}
                  <rect x="66" y="132" width="248" height="44" rx="10" fill="#FAF9F6" stroke="#D4A36A" strokeWidth="1.8" />

                  {/* Top 4 Draggable / Tappable Spools */}
                  {SPOOLS.map((sp) => {
                    const isActiveDrag = draggingSpool === sp.id;
                    return (
                      <g
                        key={sp.id}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          svgRef.current?.setPointerCapture?.(e.pointerId);
                          onPlayClick();
                          setDraggingSpool(sp.id);
                          setDragPos(clientToSvgPoint(svgRef.current, e.clientX, e.clientY, VB_W, VB_H));
                        }}
                        className="cursor-grab active:cursor-grabbing"
                      >
                        <circle cx={sp.x} cy={sp.y} r="28" fill="transparent" />
                        <rect
                          x={sp.x - 16}
                          y={sp.y - 20}
                          width="32"
                          height="40"
                          rx="8"
                          fill={sp.hex}
                          stroke={isActiveDrag ? '#1E4632' : '#9C6631'}
                          strokeWidth={isActiveDrag ? 3 : 2}
                        />
                        <rect x={sp.x - 20} y={sp.y - 23} width="40" height="6" rx="2" fill="#8C6D46" />
                        <rect x={sp.x - 20} y={sp.y + 17} width="40" height="6" rx="2" fill="#8C6D46" />
                        <text
                          x={sp.x}
                          y={sp.y + 34}
                          textAnchor="middle"
                          fontSize="10"
                          fontWeight="bold"
                          className="fill-[#1C1917] dark:fill-[#EDEAE4]"
                        >
                          {lang === 'ar' ? sp.ar : sp.en}
                        </text>
                      </g>
                    );
                  })}

                  {/* 4 Pattern Stitch Slots on Kajoohah Band */}
                  {currentPattern.map((targetId, idx) => {
                    const pos = SLOT_POSITIONS[idx];
                    const targetMeta = SPOOL_BY_ID[targetId];
                    const stitched = idx < slotIdx;
                    const active = idx === slotIdx;

                    return (
                      <g key={idx}>
                        {/* Target Color Cue Ring */}
                        <circle
                          cx={pos.x}
                          cy={pos.y}
                          r={active ? 19 : 16}
                          fill={stitched ? targetMeta.hex : '#EFECE6'}
                          fillOpacity={stitched ? 0.2 : 1}
                          stroke={targetMeta.hex}
                          strokeWidth={active ? 3.5 : 2}
                          strokeDasharray={active ? '4 3' : undefined}
                        />
                        {stitched ? (
                          <g stroke={targetMeta.hex} strokeWidth="3.2" strokeLinecap="round">
                            <line x1={pos.x - 9} y1={pos.y - 9} x2={pos.x + 9} y2={pos.y + 9} />
                            <line x1={pos.x + 9} y1={pos.y - 9} x2={pos.x - 9} y2={pos.y + 9} />
                          </g>
                        ) : (
                          <circle cx={pos.x} cy={pos.y} r="6.5" fill={targetMeta.hex} />
                        )}
                        <text
                          x={pos.x}
                          y={pos.y + 30}
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="bold"
                          fill="#7A1C24"
                        >
                          {active ? (lang === 'ar' ? '← هنا' : 'NEXT') : `${idx + 1}`}
                        </text>
                      </g>
                    );
                  })}

                  {/* Live Dragging Thread Line */}
                  {draggingSpool && dragPos && (
                    <g pointerEvents="none">
                      <line
                        x1={SPOOL_BY_ID[draggingSpool].x}
                        y1={SPOOL_BY_ID[draggingSpool].y + 18}
                        x2={dragPos.x}
                        y2={dragPos.y}
                        stroke={SPOOL_BY_ID[draggingSpool].hex}
                        strokeWidth="4"
                        strokeLinecap="round"
                      />
                      <circle
                        cx={dragPos.x}
                        cy={dragPos.y}
                        r="8"
                        fill={SPOOL_BY_ID[draggingSpool].hex}
                        stroke="#FAF9F6"
                        strokeWidth="2"
                      />
                    </g>
                  )}
                </svg>
              </div>

              {/* Quick Tap Spool Buttons (ideal for fast arcade tapping on phone & keyboard) */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                {SPOOLS.map((sp) => (
                  <button
                    key={sp.id}
                    type="button"
                    onClick={() => attemptStitch(sp.id)}
                    className="min-h-[48px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] hover:border-[#9C6631] active:scale-[0.97] transition-all flex items-center justify-center gap-2 text-xs font-bold text-[#1C1917] dark:text-[#EDEAE4]"
                  >
                    <span
                      className="w-4 h-4 rounded-full border border-black/20 shrink-0"
                      style={{ backgroundColor: sp.hex }}
                    />
                    <span>{lang === 'ar' ? sp.ar : sp.en}</span>
                  </button>
                ))}
              </div>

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
            </>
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
                      ? 'أحسنت! اكتمل شريط التلي الذهبي'
                      : 'Tallie Trim Complete!'
                    : lang === 'ar'
                      ? 'انتهى الوقت! حاول مجدداً'
                      : "Time's Up!"}
                </h4>
                <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
                  {status === 'won'
                    ? lang === 'ar'
                      ? 'تمكنت من ضفر جميع صفوف الكاجوجة بدقة قبل انتهاء العد التنازلي.'
                      : 'You wove all 5 patterned Tallie rows cleanly before the clock ran out.'
                    : lang === 'ar'
                      ? 'انتهت الثواني الـ ٤٥ — أعد المحاولة لإكمال الصفوف الخمسة.'
                      : 'The 45-second timer ended before all 5 rows were completed.'}
                </p>
              </div>
              {status === 'won' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                  <Check className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'فوز متقن' : 'Round Won'}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'الصفوف' : 'Rows Done'}
                </p>
                <p className="text-lg font-bold tabular-nums text-[#7A1C24] dark:text-[#E2858D]">
                  {status === 'won' ? PATTERN_ROUNDS.length : roundIdx}/{PATTERN_ROUNDS.length}
                </p>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'الغرز' : 'Stitches'}
                </p>
                <p className="text-lg font-bold tabular-nums text-[#1C1917] dark:text-[#EDEAE4]">
                  {stitchesTotal}/20
                </p>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'النقاط' : 'Score'}
                </p>
                <p className="text-lg font-bold tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
                  {score}
                </p>
              </div>
            </div>

            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => resetState('playing')}
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-sm font-bold inline-flex items-center gap-2"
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
