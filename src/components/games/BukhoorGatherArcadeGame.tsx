import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Play, RotateCcw, Timer } from 'lucide-react';
import { HeritageExplorerBadge } from '../SaduTrimDivider';
import { clientToSvgPoint, pointDistance, type CraftGameProps } from './gameUtils';

type ArcadeStatus = 'ready' | 'playing' | 'won' | 'timeout';
type AromaticId = 'oud' | 'rose' | 'amber';
type TokenKind = AromaticId | 'ash' | 'twig';

interface AromaticSpec {
  id: AromaticId;
  en: string;
  ar: string;
  target: number;
  hex: string;
}

// Unmistakable separation: Taif Rose is a luminous floral petal rose (#D84C7B),
// distinctly separated in both hue (cool floral pink) and value (light/luminous)
// from deep desert crimson (#7A1C24 / charcoal ember #8F1D26).
const AROMATICS: AromaticSpec[] = [
  { id: 'oud', en: 'Aged Oud', ar: 'دقة العود', target: 3, hex: '#5E351A' },
  { id: 'rose', en: 'Taif Rose', ar: 'ورد طائفي', target: 3, hex: '#D84C7B' },
  { id: 'amber', en: 'Golden Amber', ar: 'عنبر ذهبي', target: 3, hex: '#D4A36A' },
];

const TOKEN_LABELS: Record<TokenKind, { en: string; ar: string; hex: string }> = {
  oud: { en: 'Oud', ar: 'عود', hex: '#5E351A' },
  rose: { en: 'Rose', ar: 'ورد', hex: '#D84C7B' },
  amber: { en: 'Amber', ar: 'عنبر', hex: '#D4A36A' },
  ash: { en: 'Cold Ash', ar: 'رماد', hex: '#78716C' },
  twig: { en: 'Dry Twig', ar: 'غصن جاف', hex: '#948675' },
};

interface ArenaSlot {
  slotIdx: number;
  x: number;
  y: number;
  kind: TokenKind;
  gen: number;
}

const ARENA_COORDS = [
  { x: 64, y: 54 },
  { x: 64, y: 158 },
  { x: 190, y: 36 },
  { x: 316, y: 54 },
  { x: 316, y: 158 },
  { x: 190, y: 184 },
];

const MABKHARA_CENTER = { x: 190, y: 112 };
const ROUND_SECONDS = 40;
const VB_W = 380;
const VB_H = 220;

function pickNextKind(counts: Record<AromaticId, number>, slotIdx: number, gen: number): TokenKind {
  const needed = AROMATICS.filter((a) => counts[a.id] < a.target).map((a) => a.id);
  const seed = (slotIdx * 7 + gen * 13) % 10;
  // ~70% needed aromatics, ~30% unwanted distractors
  if (needed.length > 0 && seed < 7) {
    return needed[(slotIdx + gen) % needed.length];
  }
  return seed % 2 === 0 ? 'ash' : 'twig';
}

export const BukhoorGatherArcadeGame: React.FC<CraftGameProps> = ({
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
  const [counts, setCounts] = useState<Record<AromaticId, number>>({ oud: 0, rose: 0, amber: 0 });
  const countsRef = useRef(counts);
  countsRef.current = counts;

  const [score, setScore] = useState(0);
  const [combo, setCombo] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const [slots, setSlots] = useState<ArenaSlot[]>(() =>
    ARENA_COORDS.map((pos, idx) => ({
      slotIdx: idx,
      x: pos.x,
      y: pos.y,
      kind: idx % 3 === 0 ? 'oud' : idx % 3 === 1 ? 'rose' : idx === 2 ? 'amber' : 'ash',
      gen: idx + 1,
    }))
  );

  const [draggingSlotIdx, setDraggingSlotIdx] = useState<number | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);

  const totalTarget = AROMATICS.reduce((acc, a) => acc + a.target, 0);
  const totalCollected = counts.oud + counts.rose + counts.amber;

  const resetState = useCallback(
    (nextStatus: ArcadeStatus, silent = false) => {
      if (!silent) onPlayClick();
      badgeAwardedRef.current = false;
      const freshCounts: Record<AromaticId, number> = { oud: 0, rose: 0, amber: 0 };
      countsRef.current = freshCounts;
      setStatus(nextStatus);
      setTimeLeft(ROUND_SECONDS);
      setCounts(freshCounts);
      setScore(0);
      setCombo(0);
      setFeedback(null);
      setDraggingSlotIdx(null);
      setDragPos(null);
      setSlots(
        ARENA_COORDS.map((pos, idx) => ({
          slotIdx: idx,
          x: pos.x,
          y: pos.y,
          kind: idx === 0 ? 'oud' : idx === 1 ? 'rose' : idx === 2 ? 'amber' : idx === 3 ? 'ash' : idx === 4 ? 'oud' : 'twig',
          gen: idx + 1,
        }))
      );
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
      setDraggingSlotIdx(null);
      setDragPos(null);
    }
  }, [status, timeLeft]);

  // Periodic gentle rotation of 1-2 board tokens so the tray feels lively & never stalls
  useEffect(() => {
    if (status !== 'playing') return;
    const id = window.setInterval(() => {
      setSlots((prev) => {
        const rotateIdx = Math.floor(Math.random() * prev.length);
        if (rotateIdx === draggingSlotIdx) return prev;
        return prev.map((s) =>
          s.slotIdx === rotateIdx
            ? { ...s, gen: s.gen + 1, kind: pickNextKind(countsRef.current, s.slotIdx, s.gen + 1) }
            : s
        );
      });
    }, 2400);
    return () => window.clearInterval(id);
  }, [status, draggingSlotIdx]);

  const collectSlot = useCallback(
    (slotIdx: number) => {
      if (status !== 'playing') return;
      const slot = slots.find((s) => s.slotIdx === slotIdx);
      if (!slot) return;

      const kind = slot.kind;
      const isGood = kind === 'oud' || kind === 'rose' || kind === 'amber';

      if (isGood) {
        const spec = AROMATICS.find((a) => a.id === kind)!;
        const currCount = countsRef.current[kind];
        if (currCount >= spec.target) {
          onLoomTap(0);
          setFeedback({
            ok: false,
            text:
              lang === 'ar'
                ? `اكتمل ${spec.ar} — اجمع باقي المكونات المطلوبة!`
                : `${spec.en} is already full — gather the remaining ingredients!`,
          });
        } else {
          const nextCounts = { ...countsRef.current, [kind]: currCount + 1 };
          countsRef.current = nextCounts;
          setCounts(nextCounts);

          const nextCombo = combo + 1;
          const pts = 100 + Math.min(4, nextCombo - 1) * 20;
          setCombo(nextCombo);
          setScore((s) => s + pts);
          onLoomTap(nextCombo);

          const nextTotal = nextCounts.oud + nextCounts.rose + nextCounts.amber;
          setFeedback({
            ok: true,
            text:
              lang === 'ar'
                ? `أُضيف ${spec.ar} إلى المبخرة! +${pts} نقطة`
                : `Added ${spec.en} to Mabkhara! +${pts} pts`,
          });

          if (nextTotal >= totalTarget) {
            const timeBonus = timeLeft * 15;
            setScore((s) => s + timeBonus);
            setStatus('won');
            setDraggingSlotIdx(null);
            setDragPos(null);
            if (!badgeAwardedRef.current) {
              badgeAwardedRef.current = true;
              onBadgeEarned(craft.id);
            }
            return;
          }
        }
      } else {
        onLoomTap(0);
        setCombo(0);
        setFeedback({
          ok: false,
          text:
            lang === 'ar'
              ? 'هذا العنصر يفسد رائحة البخور — اجمع العود والورد والعنبر فقط!'
              : 'Skip ash & dry twigs — gather only pure Oud, Taif Rose & Amber!',
        });
      }

      // Respawn this slot with a fresh token
      setSlots((prev) =>
        prev.map((s) =>
          s.slotIdx === slotIdx
            ? { ...s, gen: s.gen + 1, kind: pickNextKind(countsRef.current, s.slotIdx, s.gen + 1) }
            : s
        )
      );
    },
    [status, slots, combo, timeLeft, totalTarget, craft.id, lang, onLoomTap, onBadgeEarned]
  );

  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (draggingSlotIdx === null || status !== 'playing') return;
    const pt = clientToSvgPoint(svgRef.current, e.clientX, e.clientY, VB_W, VB_H);
    setDragPos(pt);

    if (pointDistance(pt, MABKHARA_CENTER) <= 38) {
      const idx = draggingSlotIdx;
      setDraggingSlotIdx(null);
      setDragPos(null);
      collectSlot(idx);
    }
  };

  const handleSvgPointerUp = () => {
    if (draggingSlotIdx === null) return;
    const slot = slots.find((s) => s.slotIdx === draggingSlotIdx);
    // Tap-release near its own position also tosses it smoothly into the Mabkhara
    if (slot && dragPos && pointDistance(dragPos, { x: slot.x, y: slot.y }) <= 26) {
      const idx = draggingSlotIdx;
      setDraggingSlotIdx(null);
      setDragPos(null);
      collectSlot(idx);
      return;
    }
    setDraggingSlotIdx(null);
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
              ? 'لعبة البخور السريعة · تجميع العود والورد والعنبر'
              : 'BUKHOOR GATHER ARCADE · FILL THE MABKHARA'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1 max-w-2xl">
            {lang === 'ar'
              ? 'اضغط أو اسحب حبات العود والورد الطائفي والعنبر داخل المبخرة الفخارية، وتجنب الرماد والأغصان الجافة قبل نفاد الوقت.'
              : 'Tap or drag Aged Oud, Taif Rose, and Golden Amber into the clay Mabkhara—avoid ash & dry twigs—before time runs out!'}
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

      {/* HUD + Target Recipe Counters */}
      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-3.5 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-3 text-xs font-semibold">
          <div className="flex items-center gap-4 tabular-nums">
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'المكوّنات:' : 'Gathered:'}{' '}
              <strong className="text-[#1E4632] dark:text-[#7CD4A6]">
                {totalCollected}/{totalTarget}
              </strong>
            </span>
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'النقاط:' : 'Score:'}{' '}
              <strong className="text-[#9C6631] dark:text-[#D4A36A]">{score}</strong>
            </span>
            {combo >= 2 && (
              <span className="text-[#7A1C24] dark:text-[#E2858D]">
                {combo}x {lang === 'ar' ? 'تتابع' : 'Combo'}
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
              backgroundColor: timeLeft <= 8 ? '#7A1C24' : '#9C6631',
            }}
          />
        </div>

        <div className="grid grid-cols-3 gap-2">
          {AROMATICS.map((a) => {
            const count = counts[a.id];
            const full = count >= a.target;
            return (
              <div
                key={a.id}
                className={`rounded-lg border px-2.5 py-2 flex items-center justify-between gap-1.5 text-xs font-semibold ${
                  full
                    ? 'border-[#1E4632]/40 bg-[#1E4632]/10 text-[#1E4632] dark:text-[#7CD4A6]'
                    : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-[#1C1917] dark:text-[#EDEAE4]'
                }`}
              >
                <div className="flex items-center gap-1.5 min-w-0">
                  <span
                    className="w-3.5 h-3.5 rounded-full shrink-0 border border-white/70 shadow-xs"
                    style={{ backgroundColor: a.hex }}
                  />
                  <span className="truncate">{lang === 'ar' ? a.ar : a.en}</span>
                </div>
                <span className="tabular-nums shrink-0 font-bold">
                  {count}/{a.target}
                </span>
              </div>
            );
          })}
        </div>
      </div>

      {/* Main Arena */}
      {(status === 'ready' || status === 'playing') && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-5 space-y-3">
          {status === 'ready' ? (
            <div className="py-6 flex flex-col items-center text-center gap-4">
              <svg viewBox="0 0 120 110" className="w-28 h-24" aria-hidden="true">
                <path d="M26 56 H94 L84 74 H36 Z" fill="#C87654" stroke="#7A3E1D" strokeWidth="2" />
                <path d="M44 74 L38 100 H82 L76 74 Z" fill="#9C6631" stroke="#7A3E1D" strokeWidth="2" />
                {/* Charcoal ember in deep crimson */}
                <circle cx="60" cy="53" r="9" fill="#8F1D26" stroke="#5C1017" strokeWidth="1.5" />
                <circle cx="60" cy="53" r="4.5" fill="#E03A2B" opacity="0.9" />
                <path d="M48 38 C42 26, 54 18, 48 8" stroke="#9C6631" strokeWidth="2.4" strokeLinecap="round" fill="none" />
                {/* Taif Rose smoke plume in distinct luminous petal rose (#D84C7B) */}
                <path d="M60 36 C54 24, 66 16, 60 6" stroke="#D84C7B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                <path d="M72 38 C66 26, 78 18, 72 8" stroke="#D4A36A" strokeWidth="2.4" strokeLinecap="round" fill="none" />
              </svg>
              <p className="text-sm font-medium text-[#1C1917] dark:text-[#EDEAE4] max-w-md">
                {lang === 'ar'
                  ? 'اجمع ٣ عود + ٣ ورد طائفي + ٣ عنبر داخل المبخرة خلال ٤٠ ثانية (بإمكانك السحب أو الضغط المباشر).'
                  : 'Gather 3 Oud + 3 Taif Rose + 3 Golden Amber into the Mabkhara within 40 seconds by tapping or dragging!'}
              </p>
              <button
                type="button"
                onClick={() => resetState('playing')}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-bold inline-flex items-center gap-2 hover:opacity-95"
              >
                <Play className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'ابدأ جمع البخور (٤٠ ثانية)' : 'Start Gathering (40s)'}</span>
              </button>
            </div>
          ) : (
            <>
              <div dir="ltr" className="flex justify-center">
                <svg
                  ref={svgRef}
                  viewBox={`0 0 ${VB_W} ${VB_H}`}
                  onPointerMove={handleSvgPointerMove}
                  onPointerUp={handleSvgPointerUp}
                  onPointerCancel={() => {
                    setDraggingSlotIdx(null);
                    setDragPos(null);
                  }}
                  className="w-full max-w-[540px] aspect-[380/220] rounded-xl border border-[#E6E2DC] dark:border-[#24313F] touch-none select-none"
                  role="img"
                  aria-label="Clay Mabkhara surrounded by fragrant Bukhoor ingredients"
                >
                  <rect width={VB_W} height={VB_H} className="fill-[#EFECE6] dark:fill-[#131B24]" />

                  {/* Drop Target Ring around Mabkhara */}
                  <circle
                    cx={MABKHARA_CENTER.x}
                    cy={MABKHARA_CENTER.y}
                    r="44"
                    fill="#9C6631"
                    fillOpacity="0.08"
                    stroke="#9C6631"
                    strokeOpacity={draggingSlotIdx !== null ? 0.85 : 0.35}
                    strokeWidth="2"
                    strokeDasharray="5 4"
                  />

                  {/* Clay Mabkhara Burner */}
                  <g>
                    <path d="M158 108 H222 L212 128 H168 Z" fill="#C87654" stroke="#7A3E1D" strokeWidth="2" />
                    <path d="M174 128 L168 156 H212 L206 128 Z" fill="#9C6631" stroke="#7A3E1D" strokeWidth="2" />

                    {/* Charcoal ember in deep crimson with hot center, clearly distinct from petal rose */}
                    <circle cx="190" cy="105" r="9" fill="#8F1D26" stroke="#5C1017" strokeWidth="1.5" />
                    <circle cx="190" cy="105" r="4.5" fill="#E03A2B" opacity="0.9" />

                    {/* Aromatic smoke curls proportional to progress */}
                    {totalCollected > 0 && (
                      <g opacity={Math.min(0.95, 0.25 + (totalCollected / totalTarget) * 0.7)}>
                        {/* Earthy Oud smoke wisp */}
                        <path d="M176 90 C170 78, 182 70, 176 58" stroke="#9C6631" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                        {/* Luminous Taif Rose smoke wisp (#D84C7B) */}
                        <path d="M190 88 C184 74, 196 66, 190 54" stroke="#D84C7B" strokeWidth="2.8" strokeLinecap="round" fill="none" />
                        {/* Golden Amber smoke wisp */}
                        <path d="M204 90 C198 78, 210 70, 204 58" stroke="#D4A36A" strokeWidth="2.5" strokeLinecap="round" fill="none" />
                      </g>
                    )}
                  </g>

                  {/* 6 Interactive Aromatic Tokens */}
                  {slots.map((slot) => {
                    const isDragged = draggingSlotIdx === slot.slotIdx;
                    const meta = TOKEN_LABELS[slot.kind];
                    const isDistractor = slot.kind === 'ash' || slot.kind === 'twig';
                    const isRose = slot.kind === 'rose';
                    const px = isDragged && dragPos ? dragPos.x : slot.x;
                    const py = isDragged && dragPos ? dragPos.y : slot.y;

                    return (
                      <g
                        key={slot.slotIdx}
                        transform={`translate(${px}, ${py})`}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          svgRef.current?.setPointerCapture?.(e.pointerId);
                          onPlayClick();
                          setDraggingSlotIdx(slot.slotIdx);
                          setDragPos(clientToSvgPoint(svgRef.current, e.clientX, e.clientY, VB_W, VB_H));
                        }}
                        className="cursor-grab active:cursor-grabbing"
                      >
                        <circle cx="0" cy="0" r="28" fill="transparent" />
                        <circle
                          cx="0"
                          cy="0"
                          r="22"
                          fill={meta.hex}
                          stroke={isDistractor ? '#94A3B8' : '#FAF9F6'}
                          strokeWidth="2"
                          strokeDasharray={isDistractor ? '3 3' : undefined}
                        />

                        {/* Distinct botanical petal ring for Taif Rose */}
                        {isRose && (
                          <circle
                            cx="0"
                            cy="0"
                            r="17"
                            fill="none"
                            stroke="#FFFFFF"
                            strokeWidth="1"
                            strokeOpacity="0.4"
                            strokeDasharray="3 2"
                          />
                        )}

                        <text
                          x="0"
                          y="4"
                          textAnchor="middle"
                          fontSize="9.5"
                          fontWeight="bold"
                          fill={slot.kind === 'amber' ? '#1C1917' : '#FAF9F6'}
                          pointerEvents="none"
                        >
                          {isDistractor ? '✕' : lang === 'ar' ? meta.ar : meta.en}
                        </text>
                        {isDistractor && (
                          <text
                            x="0"
                            y="33"
                            textAnchor="middle"
                            fontSize="8.5"
                            fontWeight="bold"
                            className="fill-[#57534E] dark:fill-[#9BA8B5]"
                            pointerEvents="none"
                          >
                            {lang === 'ar' ? meta.ar : meta.en}
                          </text>
                        )}
                      </g>
                    );
                  })}
                </svg>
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
                      ? 'فاحت رائحة البخور في المجلس!'
                      : 'Mabkhara Blended & Fragrant!'
                    : lang === 'ar'
                      ? 'انتهى الوقت! أعد جمع البخور'
                      : "Time's Up!"}
                </h4>
                <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
                  {status === 'won'
                    ? lang === 'ar'
                      ? 'جمعت جميع حبات العود والورد والعنبر قبل نفاد الوقت.'
                      : 'You gathered every pure Oud, Taif Rose, and Golden Amber piece before the timer ended.'
                    : lang === 'ar'
                      ? 'أعد المحاولة لتجميع المكونات التسعة قبل انتهاء الثواني الأربعين.'
                      : 'Try another quick 40-second round to gather all 9 aromatic pieces.'}
                </p>
              </div>
              {status === 'won' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                  <Check className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'مزيج مثالي' : 'Clean Blend'}</span>
                </span>
              )}
            </div>

            <div className="grid grid-cols-3 gap-3 text-center">
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'المكونات' : 'Aromatics'}
                </p>
                <p className="text-lg font-bold tabular-nums text-[#1E4632] dark:text-[#7CD4A6]">
                  {totalCollected}/{totalTarget}
                </p>
              </div>
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'الوقت المتبقي' : 'Time Left'}
                </p>
                <p className="text-lg font-bold tabular-nums text-[#1C1917] dark:text-[#EDEAE4]">
                  {timeLeft}s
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
                className="min-h-[46px] px-5 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-bold inline-flex items-center gap-2 hover:opacity-95"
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
