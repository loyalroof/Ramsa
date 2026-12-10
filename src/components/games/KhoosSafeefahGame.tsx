import React, { useEffect, useRef, useState } from 'react';
import { Check, Droplets, RotateCcw } from 'lucide-react';
import { HeritageExplorerBadge } from '../SaduTrimDivider';
import { clientToSvgPoint, pointDistance, type CraftGameProps } from './gameUtils';

type WeaveState = 'over' | 'under';
type KhoosPhase = 'soak' | 'weave' | 'rim' | 'done';

interface TierSpec {
  id: number;
  nameEn: string;
  nameAr: string;
  stripEn: string;
  stripAr: string;
  hex: string;
  stripeHex: string;
  pattern: WeaveState[];
}

const SAFEEFAH_TIERS: TierSpec[] = [
  {
    id: 0,
    nameEn: 'Tier 1 · Natural Tabby Base',
    nameAr: 'الصف ١ · ضفيرة الأساس الطبيعية',
    stripEn: 'Natural Sun-Buff Frond',
    stripAr: 'خوص طبيعي منقوع',
    hex: '#D2BE96',
    stripeHex: '#9C8458',
    pattern: ['over', 'under', 'over', 'under', 'over'],
  },
  {
    id: 1,
    nameEn: 'Tier 2 · Crimson Staggered Chevron',
    nameAr: 'الصف ٢ · النقشة العنابية المتخالفة',
    stripEn: 'Madder Crimson Frond',
    stripAr: 'خوص مصبوغ بالعنابي',
    hex: '#7A1C24',
    stripeHex: '#A83842',
    pattern: ['under', 'over', 'under', 'over', 'under'],
  },
  {
    id: 2,
    nameEn: 'Tier 3 · Oasis Double-Rib Lock',
    nameAr: 'الصف ٣ · عقدة الواحة الخضراء',
    stripEn: 'Palm-Green Frond',
    stripAr: 'خوص أخضر نباتي',
    hex: '#1E4632',
    stripeHex: '#357354',
    pattern: ['over', 'over', 'under', 'over', 'over'],
  },
  {
    id: 3,
    nameEn: 'Tier 4 · Terracotta Crown Border',
    nameAr: 'الصف ٤ · حزام الحافة التراثي',
    stripEn: 'Liwa Ochre Frond',
    stripAr: 'خوص بني دافئ',
    hex: '#9C6631',
    stripeHex: '#C88D50',
    pattern: ['under', 'over', 'over', 'over', 'under'],
  },
];

const RIB_X = [92, 146, 200, 254, 308];
const LOOM_VB_W = 400;
const LOOM_VB_H = 220;
const SOAK_VB_W = 360;
const SOAK_VB_H = 160;
const RIM_VB_W = 320;
const RIM_VB_H = 190;

const RIM_EYELETS = [
  { id: 0, x: 74, y: 66 },
  { id: 1, x: 130, y: 58 },
  { id: 2, x: 190, y: 58 },
  { id: 3, x: 246, y: 66 },
];

export const KhoosSafeefahGame: React.FC<CraftGameProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const soakSvgRef = useRef<SVGSVGElement | null>(null);
  const loomSvgRef = useRef<SVGSVGElement | null>(null);
  const rimSvgRef = useRef<SVGSVGElement | null>(null);
  const badgeAwardedRef = useRef(false);
  const lastSoundAtRef = useRef(0);

  const [phase, setPhase] = useState<KhoosPhase>('soak');

  // Phase 1: Soak fronds in clay basin
  const [frondPos, setFrondPos] = useState<{ x: number; y: number }>({ x: 74, y: 80 });
  const [draggingFrond, setDraggingFrond] = useState(false);
  const [soakPct, setSoakPct] = useState(0);
  const prevSoakPosRef = useRef<{ x: number; y: number } | null>(null);

  // Phase 2: 4-tier Safeefah weaving loom
  const [activeTierIdx, setActiveTierIdx] = useState(0);
  const [stripThreaded, setStripThreaded] = useState(false);
  const [shuttleX, setShuttleX] = useState(46);
  const [draggingShuttle, setDraggingShuttle] = useState(false);

  // Player's current Over/Under crossing state for the active tier (null = unclasped yet)
  const [crossings, setCrossings] = useState<(WeaveState | null)[]>([null, null, null, null, null]);
  const [combY, setCombY] = useState(32);
  const [draggingComb, setDraggingComb] = useState(false);
  const [packedTiers, setPackedTiers] = useState<TierSpec[]>([]);

  // Phase 3: Stitch the 4 rim eyelets on the basket mouth
  const [rimStitches, setRimStitches] = useState(0);
  const [draggingNeedle, setDraggingNeedle] = useState(false);
  const [needlePos, setNeedlePos] = useState<{ x: number; y: number }>({ x: 46, y: 120 });

  useEffect(() => {
    handleReset(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [craft.id]);

  const handleReset = (silent = false) => {
    if (!silent) onPlayClick();
    badgeAwardedRef.current = false;
    setPhase('soak');
    setFrondPos({ x: 74, y: 80 });
    setDraggingFrond(false);
    setSoakPct(0);
    prevSoakPosRef.current = null;
    setActiveTierIdx(0);
    setStripThreaded(false);
    setShuttleX(46);
    setDraggingShuttle(false);
    setCrossings([null, null, null, null, null]);
    setCombY(32);
    setDraggingComb(false);
    setPackedTiers([]);
    setRimStitches(0);
    setDraggingNeedle(false);
    setNeedlePos({ x: 46, y: 120 });
  };

  const throttledTap = (step: number) => {
    const now = Date.now();
    if (now - lastSoundAtRef.current > 190) {
      lastSoundAtRef.current = now;
      onLoomTap(step);
    }
  };

  // Clean transition from soak -> weave once fronds reach 100%
  useEffect(() => {
    if (phase === 'soak' && soakPct >= 100) {
      setDraggingFrond(false);
      onLoomTap(3);
      const timer = window.setTimeout(() => setPhase('weave'), 320);
      return () => window.clearTimeout(timer);
    }
  }, [phase, soakPct, onLoomTap]);

  // Phase 1: Soaking pointer interactions
  const handleSoakPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingFrond || phase !== 'soak' || soakPct >= 100) return;
    const pt = clientToSvgPoint(soakSvgRef.current, e.clientX, e.clientY, SOAK_VB_W, SOAK_VB_H);
    setFrondPos(pt);

    const prev = prevSoakPosRef.current;
    prevSoakPosRef.current = pt;
    if (!prev) return;

    // Water basin centered at (225, 84) rx=86, ry=46
    const dx = (pt.x - 225) / 86;
    const dy = (pt.y - 84) / 46;
    if (dx * dx + dy * dy <= 1.05) {
      const dist = pointDistance(prev, pt);
      if (dist > 1.5) {
        throttledTap(1);
        setSoakPct((p) => Math.min(100, p + dist * 0.34));
      }
    }
  };

  const activeTier = SAFEEFAH_TIERS[activeTierIdx] ?? SAFEEFAH_TIERS[0];
  const patternMatched = activeTier.pattern.every((target, idx) => crossings[idx] === target);

  // Phase 2: Loom drag shuttle & comb
  const handleLoomPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (phase !== 'weave') return;
    const pt = clientToSvgPoint(loomSvgRef.current, e.clientX, e.clientY, LOOM_VB_W, LOOM_VB_H);

    if (draggingShuttle && !stripThreaded) {
      const nextX = Math.max(46, Math.min(352, pt.x));
      setShuttleX(nextX);
      if (nextX >= 332) {
        setShuttleX(352);
        setDraggingShuttle(false);
        setStripThreaded(true);
        onLoomTap(2);
      }
      return;
    }

    if (draggingComb && patternMatched) {
      const nextY = Math.max(32, Math.min(108, pt.y));
      setCombY(nextY);
      if (nextY >= 98) {
        commitTier();
      }
    }
  };

  const commitTier = () => {
    setDraggingComb(false);
    onLoomTap(activeTierIdx + 2);
    const nextPacked = [...packedTiers, activeTier];
    setPackedTiers(nextPacked);

    if (activeTierIdx + 1 >= SAFEEFAH_TIERS.length) {
      setPhase('rim');
    } else {
      setActiveTierIdx((i) => i + 1);
      setStripThreaded(false);
      setShuttleX(46);
      setCrossings([null, null, null, null, null]);
      setCombY(32);
    }
  };

  const toggleCrossing = (idx: number) => {
    if (!stripThreaded || phase !== 'weave') return;
    onLoomTap(idx);
    setCrossings((prev) => {
      const next = [...prev];
      const curr = next[idx];
      next[idx] = curr === 'over' ? 'under' : 'over';
      return next;
    });
  };

  // Phase 3: Rim Needle Drag
  const handleRimPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingNeedle || phase !== 'rim') return;
    const pt = clientToSvgPoint(rimSvgRef.current, e.clientX, e.clientY, RIM_VB_W, RIM_VB_H);
    setNeedlePos(pt);

    const target = RIM_EYELETS[rimStitches];
    if (target && pointDistance(pt, target) <= 22) {
      const nextStitch = rimStitches + 1;
      setRimStitches(nextStitch);
      onLoomTap(nextStitch + 1);
      if (nextStitch >= RIM_EYELETS.length) {
        setDraggingNeedle(false);
        setPhase('done');
        if (!badgeAwardedRef.current) {
          badgeAwardedRef.current = true;
          onBadgeEarned(craft.id);
        }
      }
    }
  };

  const phaseSteps = [
    { id: 'soak', en: '1. Soak Fronds', ar: '١. نقع الخوص' },
    { id: 'weave', en: '2. Weave 4 Tiers', ar: '٢. نسج ٤ صفوف' },
    { id: 'rim', en: '3. Stitch Rim', ar: '٣. خياطة الحافة' },
  ];
  const currentPhaseIdx = phase === 'done' ? 3 : phaseSteps.findIndex((s) => s.id === phase);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar'
              ? 'ورشة سف الخوص · ضفر وتداخل السفيفة'
              : 'KHOOS PALM BASKETRY · SAFEEFAH WEAVING PUZZLE'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1 max-w-2xl">
            {phase === 'soak'
              ? lang === 'ar'
                ? 'اسحب حزمة الخوص الجاف إلى حوض الماء الفخاري وحرّكها داخله حتى تلين بنسبة ١٠٠٪.'
                : 'Drag the dry palm-frond bundle into the water basin and swish it back and forth until 100% supple.'
              : phase === 'weave'
                ? !stripThreaded
                  ? lang === 'ar'
                    ? `الصف ${activeTierIdx + 1}/٤: اسحب مكوك «${activeTier.stripAr}» أفقياً عبر أعمدة الخوص الخمسة.`
                    : `Tier ${activeTierIdx + 1}/4: Drag the ${activeTier.stripEn} shuttle horizontally across all 5 warp ribs.`
                  : !patternMatched
                    ? lang === 'ar'
                      ? 'اضغط على نقاط التقاطع الخمس لضبط «فوق (▲)» و«تحت (▼)» بما يطابق نمط الصف.'
                      : 'Tap each of the 5 rib crossings to weave OVER (▲) or UNDER (▼) matching the tier blueprint.'
                    : lang === 'ar'
                      ? 'تطابق النمط! اسحب المشط الخشبي للأسفل لتثبيت الصف على السلة.'
                      : 'Pattern aligned! Pull the wooden packing comb downward to lock this Safeefah tier onto the basket.'
                : phase === 'rim'
                  ? lang === 'ar'
                    ? 'اسحب إبرة العظم نحو العُرى الأربع على فم السلة لتثبيت الحافة والمقبضين.'
                    : 'Drag the bone needle through all 4 rim eyelets along the basket mouth to lock the braided rim.'
                  : lang === 'ar'
                    ? 'اكتملت مخرفة الخوص الإماراتية بنقوشها المتداخلة الأصيلة!'
                    : 'Your 4-tier woven Liwa Khoos Palm Basket is complete!'}
          </p>
        </div>

        {(soakPct > 0 || phase !== 'soak') && (
          <button
            type="button"
            onClick={() => handleReset(false)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:border-[#7A1C24] dark:hover:border-[#E2858D] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>{phase === 'done' ? (lang === 'ar' ? 'إعادة النسج' : 'Replay Puzzle') : lang === 'ar' ? 'إعادة' : 'Reset'}</span>
          </button>
        )}
      </div>

      {/* Phase Stepper */}
      <div className="grid grid-cols-3 gap-2.5 text-center text-xs font-semibold">
        {phaseSteps.map((s, idx) => {
          const isDone = idx < currentPhaseIdx;
          const isActive = idx === currentPhaseIdx;
          return (
            <div
              key={s.id}
              className={`py-2.5 px-2 rounded-xl border transition-colors flex items-center justify-center gap-1.5 ${
                isDone
                  ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] text-white'
                  : isActive
                    ? 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#9C6631] dark:border-[#D4A36A] text-[#7A1C24] dark:text-[#E2858D]'
                    : 'bg-[#FAF9F6]/60 dark:bg-[#0B1117]/60 border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5]'
              }`}
            >
              {isDone && <Check className="w-3.5 h-3.5 shrink-0" />}
              <span className="truncate">{lang === 'ar' ? s.ar : s.en}</span>
            </div>
          );
        })}
      </div>

      {/* PHASE 1: SOAK FRONDS IN WATER BASIN */}
      {phase === 'soak' && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 space-y-4">
          <div className="flex items-center justify-between text-xs font-semibold">
            <span className="inline-flex items-center gap-1.5 text-[#1C1917] dark:text-[#EDEAE4]">
              <Droplets className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A]" />
              <span>{lang === 'ar' ? 'حوض نقع الخوص اليابس' : 'Oasis Clay Soaking Basin'}</span>
            </span>
            <span className="tabular-nums font-bold text-[#1E4632] dark:text-[#7CD4A6]">
              {Math.round(soakPct)}% {lang === 'ar' ? 'ليونة' : 'Supple'}
            </span>
          </div>

          <div dir="ltr" className="flex justify-center">
            <svg
              ref={soakSvgRef}
              viewBox={`0 0 ${SOAK_VB_W} ${SOAK_VB_H}`}
              onPointerMove={handleSoakPointerMove}
              onPointerUp={() => {
                setDraggingFrond(false);
                prevSoakPosRef.current = null;
              }}
              onPointerCancel={() => {
                setDraggingFrond(false);
                prevSoakPosRef.current = null;
              }}
              className="w-full max-w-[460px] aspect-[360/160] rounded-xl border border-[#E6E2DC] dark:border-[#24313F] touch-none select-none"
              role="img"
              aria-label="Clay water basin for soaking dry date-palm fronds"
            >
              <rect width={SOAK_VB_W} height={SOAK_VB_H} className="fill-[#EFECE6] dark:fill-[#131B24]" />

              {/* Clay Basin */}
              <ellipse cx="225" cy="84" rx="92" ry="48" fill="#C2A482" stroke="#9C6631" strokeWidth="2.5" />
              <ellipse cx="225" cy="84" rx="78" ry="38" fill="#6F95A8" fillOpacity="0.45" stroke="#5B7E91" strokeWidth="1.5" />
              {/* Water Ripples */}
              {soakPct > 0 && (
                <ellipse
                  cx="225"
                  cy="84"
                  rx={32 + (soakPct / 100) * 32}
                  ry={14 + (soakPct / 100) * 16}
                  fill="none"
                  stroke="#FAF9F6"
                  strokeOpacity="0.55"
                  strokeWidth="1.5"
                />
              )}

              {/* Draggable Frond Bundle */}
              <g
                transform={`translate(${frondPos.x}, ${frondPos.y})`}
                onPointerDown={(e) => {
                  e.stopPropagation();
                  soakSvgRef.current?.setPointerCapture?.(e.pointerId);
                  onPlayClick();
                  const pt = clientToSvgPoint(soakSvgRef.current, e.clientX, e.clientY, SOAK_VB_W, SOAK_VB_H);
                  prevSoakPosRef.current = pt;
                  setDraggingFrond(true);
                }}
                className="cursor-grab active:cursor-grabbing"
              >
                <circle cx="0" cy="0" r="32" fill="transparent" />
                <rect x="-26" y="-12" width="52" height="7" rx="3" fill={soakPct >= 60 ? '#C6B392' : '#E3D9C4'} stroke="#8C6D46" strokeWidth="1.2" transform="rotate(-10)" />
                <rect x="-26" y="-2" width="52" height="7" rx="3" fill={soakPct >= 60 ? '#B9A47E' : '#DDD1B8'} stroke="#8C6D46" strokeWidth="1.2" />
                <rect x="-26" y="8" width="52" height="7" rx="3" fill={soakPct >= 60 ? '#C6B392' : '#E3D9C4'} stroke="#8C6D46" strokeWidth="1.2" transform="rotate(10)" />
                <rect x="-5" y="-14" width="10" height="32" rx="2" fill="#7A1C24" />
              </g>

              <text x="225" y="146" textAnchor="middle" fontSize="10" fontWeight="600" className="fill-[#57534E] dark:fill-[#9BA8B5]">
                {lang === 'ar'
                  ? 'اسحب الخوص داخل الحوض وحرّكه في الماء'
                  : 'Drag bundle into basin & swish in water'}
              </text>
            </svg>
          </div>
        </div>
      )}

      {/* PHASE 2: 4-TIER SAFEEFAH LOOM + GROWING BASKET */}
      {phase === 'weave' && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* Left/Main Weaving Loom */}
          <div className="lg:col-span-8 space-y-3.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#7A1C24] dark:text-[#E2858D]">
                {lang === 'ar' ? activeTier.nameAr : activeTier.nameEn}
              </span>
              <span className="tabular-nums font-semibold text-[#9C6631] dark:text-[#D4A36A]">
                {packedTiers.length} / 4 {lang === 'ar' ? 'صفوف منسوجة' : 'Tiers Packed'}
              </span>
            </div>

            {/* Pattern Blueprint Bar */}
            <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3 space-y-2">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-[#57534E] dark:text-[#9BA8B5]">
                {lang === 'ar' ? 'نمط التداخل المطلوب لهذا الصف:' : 'Target Interlock Pattern for this Tier:'}
              </p>
              <div dir="ltr" className="grid grid-cols-5 gap-2">
                {activeTier.pattern.map((target, idx) => {
                  const matched = crossings[idx] === target;
                  return (
                    <div
                      key={idx}
                      className={`rounded-lg border px-2 py-1.5 text-center text-xs font-bold transition-colors ${
                        matched
                          ? 'border-[#1E4632] bg-[#1E4632]/12 text-[#1E4632] dark:text-[#7CD4A6]'
                          : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-[#1C1917] dark:text-[#EDEAE4]'
                      }`}
                    >
                      <span className="block text-[10px] text-[#57534E] dark:text-[#9BA8B5]">Rib {idx + 1}</span>
                      <span>{target === 'over' ? '▲ OVER' : '▼ UNDER'}</span>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Interactive SVG Weaving Frame */}
            <div dir="ltr">
              <svg
                ref={loomSvgRef}
                viewBox={`0 0 ${LOOM_VB_W} ${LOOM_VB_H}`}
                onPointerMove={handleLoomPointerMove}
                onPointerUp={() => {
                  setDraggingShuttle(false);
                  setDraggingComb(false);
                }}
                onPointerCancel={() => {
                  setDraggingShuttle(false);
                  setDraggingComb(false);
                }}
                className="w-full aspect-[400/220] rounded-xl border border-[#E6E2DC] dark:border-[#24313F] touch-none select-none"
                role="img"
                aria-label="Multi-tier Safeefah palm-frond weaving loom"
              >
                <rect width={LOOM_VB_W} height={LOOM_VB_H} className="fill-[#EFECE6] dark:fill-[#131B24]" />

                {/* Wooden Loom Frame Bars */}
                <rect x="24" y="18" width="352" height="12" rx="4" fill="#7A4A28" />
                <rect x="24" y="192" width="352" height="12" rx="4" fill="#7A4A28" />

                {/* Active Horizontal Strip Track Guide */}
                <rect
                  x="40"
                  y="74"
                  width="320"
                  height="32"
                  rx="6"
                  fill="#9C6631"
                  fillOpacity="0.08"
                  stroke="#9C6631"
                  strokeOpacity="0.35"
                  strokeDasharray="5 4"
                />

                {/* 5 Vertical Warp Palm Ribs (drawn behind OVER strips, in front of UNDER strips) */}
                {RIB_X.map((rx, idx) => (
                  <g key={`rib-back-${idx}`}>
                    <rect x={rx - 10} y="30" width="20" height="162" rx="3" fill="#DECAA4" stroke="#9C8458" strokeWidth="1.4" />
                    <line x1={rx} y1="32" x2={rx} y2="190" stroke="#B79E72" strokeWidth="1.2" strokeDasharray="6 4" />
                  </g>
                ))}

                {/* Previously Packed Tiers Seated Near Bottom of Loom */}
                {packedTiers.map((tier, tIdx) => {
                  const yPos = 176 - tIdx * 14;
                  return (
                    <g key={tier.id}>
                      <rect x="52" y={yPos} width="296" height="11" rx="2" fill={tier.hex} stroke="#1C1917" strokeOpacity="0.2" />
                      {RIB_X.map((rx, rIdx) =>
                        tier.pattern[rIdx] === 'under' ? (
                          <rect key={rIdx} x={rx - 10} y={yPos - 1} width="20" height="13" fill="#DECAA4" stroke="#9C8458" strokeWidth="1" />
                        ) : null
                      )}
                    </g>
                  );
                })}

                {/* Active Threaded Horizontal Strip */}
                {(draggingShuttle || stripThreaded) && (
                  <g>
                    <rect
                      x="46"
                      y="77"
                      width={Math.max(18, shuttleX - 46)}
                      height="26"
                      rx="4"
                      fill={activeTier.hex}
                      stroke={activeTier.stripeHex}
                      strokeWidth="1.5"
                    />
                    <line
                      x1="48"
                      y1="90"
                      x2={Math.max(54, shuttleX - 4)}
                      y2="90"
                      stroke={activeTier.stripeHex}
                      strokeWidth="2"
                      strokeDasharray="6 4"
                    />
                  </g>
                )}

                {/* Rib Crossings — Overlay Vertical Rib when UNDER, or Highlight Ring when Unset */}
                {stripThreaded &&
                  RIB_X.map((rx, idx) => {
                    const state = crossings[idx];
                    const target = activeTier.pattern[idx];
                    const isMatch = state === target;

                    return (
                      <g
                        key={`cross-${idx}`}
                        onPointerDown={(e) => {
                          e.stopPropagation();
                          toggleCrossing(idx);
                        }}
                        className="cursor-pointer"
                      >
                        {/* Vertical rib segment drawn ON TOP if state === 'under' */}
                        {state === 'under' && (
                          <rect
                            x={rx - 11}
                            y="73"
                            width="22"
                            height="34"
                            rx="2"
                            fill="#E3D2B1"
                            stroke="#7A4A28"
                            strokeWidth="1.5"
                          />
                        )}
                        {/* Interactive Hit Target Ring */}
                        <circle cx={rx} cy="90" r="22" fill="transparent" />
                        <rect
                          x={rx - 15}
                          y="73"
                          width="30"
                          height="34"
                          rx="6"
                          fill={state === null ? '#FAF9F6' : 'transparent'}
                          fillOpacity={state === null ? 0.85 : 0}
                          stroke={isMatch ? '#7CD4A6' : state === null ? '#D4A36A' : '#E2858D'}
                          strokeWidth="2"
                        />
                        <text
                          x={rx}
                          y="94"
                          textAnchor="middle"
                          fontSize="11"
                          fontWeight="bold"
                          fill={state === 'under' ? '#1C1917' : '#FAF9F6'}
                          pointerEvents="none"
                        >
                          {state === 'over' ? '▲' : state === 'under' ? '▼' : '?'}
                        </text>
                      </g>
                    );
                  })}

                {/* Draggable Frond Shuttle */}
                {!stripThreaded && (
                  <g
                    transform={`translate(${shuttleX}, 90)`}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      loomSvgRef.current?.setPointerCapture?.(e.pointerId);
                      onPlayClick();
                      setDraggingShuttle(true);
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <circle cx="0" cy="0" r="24" fill="transparent" />
                    <polygon points="-16,-12 18,0 -16,12" fill={activeTier.hex} stroke="#FAF9F6" strokeWidth="2" />
                    <text x="0" y="-18" textAnchor="middle" fontSize="9.5" fontWeight="bold" className="fill-[#7A1C24] dark:fill-[#E2858D]">
                      {lang === 'ar' ? 'اسحب ←' : 'Drag →'}
                    </text>
                  </g>
                )}

                {/* Draggable Wooden Packing Comb when pattern matched */}
                {stripThreaded && patternMatched && (
                  <g
                    transform={`translate(200, ${combY})`}
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      loomSvgRef.current?.setPointerCapture?.(e.pointerId);
                      onPlayClick();
                      setDraggingComb(true);
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect x="-120" y="-12" width="240" height="22" rx="6" fill="#6E4726" stroke="#D4A36A" strokeWidth="1.8" />
                    <text x="0" y="3" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#FAF9F6">
                      {lang === 'ar' ? '↓ اسحب المشط للأسفل لرصّ الصف ↓' : '↓ Pull Wooden Comb Down to Pack Tier ↓'}
                    </text>
                  </g>
                )}
              </svg>
            </div>

            {/* Accessible Crossing Buttons + Comb Assist */}
            {stripThreaded && (
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div dir="ltr" className="flex items-center gap-1.5 flex-wrap">
                  {RIB_X.map((_, idx) => {
                    const st = crossings[idx];
                    return (
                      <button
                        key={idx}
                        type="button"
                        onClick={() => toggleCrossing(idx)}
                        className={`min-h-[40px] px-3 py-1.5 rounded-lg border text-xs font-bold transition-colors ${
                          st === activeTier.pattern[idx]
                            ? 'border-[#1E4632] bg-[#1E4632] text-white'
                            : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-[#1C1917] dark:text-[#EDEAE4]'
                        }`}
                      >
                        {idx + 1}: {st === 'over' ? '▲ Over' : st === 'under' ? '▼ Under' : 'Tap'}
                      </button>
                    );
                  })}
                </div>

                {patternMatched && (
                  <button
                    type="button"
                    onClick={commitTier}
                    className="min-h-[42px] px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs font-bold"
                  >
                    {lang === 'ar' ? 'رصّ الصف في السلة ✓' : 'Pack Tier onto Basket ✓'}
                  </button>
                )}
              </div>
            )}
          </div>

          {/* Right: Live Growing Khoos Basket Preview */}
          <div className="lg:col-span-4 rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 flex flex-col items-center gap-3">
            <p className="text-xs font-bold uppercase tracking-wider text-[#9C6631] dark:text-[#D4A36A] text-center">
              {lang === 'ar' ? 'تكوّن سلة الخوص' : 'Growing Khoos Basket'}
            </p>
            <svg viewBox="0 0 200 180" className="w-44 h-40" role="img" aria-label="Live Khoos palm basket progress">
              {/* Basket Silhouette Frame */}
              <path
                d="M36 52 H164 L144 152 H56 Z"
                className="fill-[#EFECE6] dark:fill-[#0B1117] stroke-[#9C6631]/45"
                strokeWidth="2"
                strokeDasharray="5 4"
              />
              {/* Stacked Woven Safeefah Bands */}
              {packedTiers.map((tier, idx) => {
                const y = 132 - idx * 21;
                const inset = (3 - idx) * 4;
                return (
                  <g key={tier.id}>
                    <rect
                      x={46 + inset}
                      y={y}
                      width={108 - inset * 2}
                      height="18"
                      rx="3"
                      fill={tier.hex}
                      stroke="#1C1917"
                      strokeOpacity="0.2"
                    />
                    <line
                      x1={52 + inset}
                      y1={y + 9}
                      x2={148 - inset}
                      y2={y + 9}
                      stroke={tier.stripeHex}
                      strokeWidth="2"
                      strokeDasharray="6 4"
                    />
                  </g>
                );
              })}
              {/* Base Coil */}
              <ellipse cx="100" cy="154" rx="44" ry="8" fill="#C6B392" stroke="#9C6631" strokeWidth="1.5" />
            </svg>
            <p className="text-xs text-[#57534E] dark:text-[#9BA8B5] text-center">
              {lang === 'ar'
                ? `تم تثبيت ${packedTiers.length} من ٤ صفوف من الخوص المضفور`
                : `${packedTiers.length} of 4 Safeefah bands woven & packed`}
            </p>
          </div>
        </div>
      )}

      {/* PHASE 3 & DONE: RIM BINDING & COMPLETED KHOOS BASKET */}
      {(phase === 'rim' || phase === 'done') && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 flex flex-col items-center gap-4">
          <div className="flex items-center justify-between w-full max-w-md text-xs font-semibold">
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'تثبيت حافة ومقبضي السلة' : 'Bind Basket Rim & Braided Handles'}
            </span>
            <span className="tabular-nums font-bold text-[#9C6631] dark:text-[#D4A36A]">
              {rimStitches} / 4 {lang === 'ar' ? 'غرز' : 'Locks'}
            </span>
          </div>

          <div dir="ltr" className="w-full flex justify-center">
            <svg
              ref={rimSvgRef}
              viewBox={`0 0 ${RIM_VB_W} ${RIM_VB_H}`}
              onPointerMove={handleRimPointerMove}
              onPointerUp={() => setDraggingNeedle(false)}
              onPointerCancel={() => setDraggingNeedle(false)}
              className="w-full max-w-[380px] aspect-[320/190] rounded-xl border border-[#E6E2DC] dark:border-[#24313F] touch-none select-none"
              role="img"
              aria-label="Finished 4-tier woven Khoos palm basket"
            >
              <rect width={RIM_VB_W} height={RIM_VB_H} className="fill-[#EFECE6] dark:fill-[#131B24]" />

              {/* Braided Palm Handles */}
              {rimStitches >= 2 && (
                <path d="M74 62 C64 26, 114 26, 108 60" fill="none" stroke="#9C6631" strokeWidth="6" strokeLinecap="round" />
              )}
              {rimStitches >= 4 && (
                <path d="M246 62 C256 26, 206 26, 212 60" fill="none" stroke="#9C6631" strokeWidth="6" strokeLinecap="round" />
              )}

              {/* Woven 4-Tier Basket Body */}
              {SAFEEFAH_TIERS.map((tier, idx) => {
                const y = 136 - idx * 21;
                const inset = (3 - idx) * 6;
                return (
                  <g key={tier.id}>
                    <rect
                      x={74 + inset}
                      y={y}
                      width={172 - inset * 2}
                      height="20"
                      rx="3"
                      fill={tier.hex}
                      stroke="#1C1917"
                      strokeOpacity="0.2"
                    />
                    <line
                      x1={80 + inset}
                      y1={y + 10}
                      x2={240 - inset}
                      y2={y + 10}
                      stroke={tier.stripeHex}
                      strokeWidth="2.4"
                      strokeDasharray="7 4"
                    />
                  </g>
                );
              })}

              {/* Top Coiled Rim */}
              <rect x="64" y="58" width="192" height="14" rx="7" fill="#C6B392" stroke="#9C6631" strokeWidth="2" />

              {/* Rim Eyelets */}
              {phase === 'rim' &&
                RIM_EYELETS.map((pt, idx) => {
                  const locked = idx < rimStitches;
                  const active = idx === rimStitches;
                  return (
                    <g
                      key={pt.id}
                      onPointerDown={(e) => {
                        if (!active) return;
                        e.stopPropagation();
                        const nextStitch = rimStitches + 1;
                        setRimStitches(nextStitch);
                        onLoomTap(nextStitch + 1);
                        if (nextStitch >= RIM_EYELETS.length) {
                          setPhase('done');
                          if (!badgeAwardedRef.current) {
                            badgeAwardedRef.current = true;
                            onBadgeEarned(craft.id);
                          }
                        }
                      }}
                      className={active ? 'cursor-pointer' : ''}
                    >
                      <circle cx={pt.x} cy={pt.y} r="18" fill="transparent" />
                      <circle
                        cx={pt.x}
                        cy={pt.y}
                        r={active ? 8 : 5.5}
                        fill={locked ? '#1E4632' : active ? '#D4A36A' : '#FAF9F6'}
                        stroke="#7A1C24"
                        strokeWidth="2"
                      />
                    </g>
                  );
                })}

              {/* Draggable Bone Needle */}
              {phase === 'rim' && (
                <g
                  transform={`translate(${needlePos.x}, ${needlePos.y}) rotate(-28)`}
                  onPointerDown={(e) => {
                    e.stopPropagation();
                    rimSvgRef.current?.setPointerCapture?.(e.pointerId);
                    onPlayClick();
                    setDraggingNeedle(true);
                  }}
                  className="cursor-grab active:cursor-grabbing"
                >
                  <circle cx="0" cy="0" r="24" fill="transparent" />
                  <polygon points="-18,-3 18,0 -18,3" fill="#F4EDE0" stroke="#7A1C24" strokeWidth="1.8" />
                  <circle cx="-13" cy="0" r="2" fill="#7A1C24" />
                </g>
              )}
            </svg>
          </div>

          {phase === 'rim' && (
            <button
              type="button"
              onClick={() => {
                const next = rimStitches + 1;
                setRimStitches(next);
                onLoomTap(next + 1);
                if (next >= RIM_EYELETS.length) {
                  setPhase('done');
                  if (!badgeAwardedRef.current) {
                    badgeAwardedRef.current = true;
                    onBadgeEarned(craft.id);
                  }
                }
              }}
              className="min-h-[44px] px-5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold"
            >
              {lang === 'ar'
                ? `اسحب غرزة الحافة (${rimStitches + 1}/٤)`
                : `Stitch Rim Lock (${rimStitches + 1}/4)`}
            </button>
          )}
        </div>
      )}

      {phase === 'done' && (
        <div className="space-y-3">
          <HeritageExplorerBadge
            craftId={craft.id}
            craftTitle={lang === 'ar' ? craft.arabicTitle : craft.title}
            lang={lang}
          />
          <div className="flex justify-end">
            <button
              type="button"
              onClick={() => handleReset(false)}
              className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#7A1C24] dark:hover:border-[#E2858D] inline-flex items-center gap-2"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>{lang === 'ar' ? 'نسج سلة جديدة' : 'Play Again'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
