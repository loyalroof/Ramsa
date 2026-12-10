import React, { useEffect, useRef, useState } from 'react';
import { Check, Flame, Hand, RotateCcw } from 'lucide-react';
import { HeritageExplorerBadge } from '../SaduTrimDivider';
import { clientToSvgPoint, pointDistance, type CraftGameProps } from './gameUtils';

type DallahStage = 'brew' | 'etiquette' | 'pour' | 'done';

interface FinjanCupSpec {
  id: number;
  labelEn: string;
  labelAr: string;
  minPct: number;
  maxPct: number;
}

const FINJAN_CUPS: FinjanCupSpec[] = [
  { id: 0, labelEn: 'Elder’s Welcome', labelAr: 'فنجان الضيف الأول', minPct: 45, maxPct: 62 },
  { id: 1, labelEn: 'Cardamom First Pour', labelAr: 'فنجان الهيل', minPct: 38, maxPct: 55 },
  { id: 2, labelEn: 'Saffron Reserve', labelAr: 'فنجان الزعفران', minPct: 52, maxPct: 68 },
  { id: 3, labelEn: 'Majlis Closer', labelAr: 'فنجان ختام المجلس', minPct: 42, maxPct: 58 },
];

const BREW_VB_W = 360;
const BREW_VB_H = 210;

export const DallahBrewPourGame: React.FC<CraftGameProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const brewSvgRef = useRef<SVGSVGElement | null>(null);
  const badgeAwardedRef = useRef(false);
  const lastSoundAtRef = useRef(0);

  const [stage, setStage] = useState<DallahStage>('brew');

  // Stage 1: Ingredients + Ember Heat + Infusion + Lifah Filter
  const [beansAdded, setBeansAdded] = useState(false);
  const [cardamomAdded, setCardamomAdded] = useState(false);
  const [saffronAdded, setSaffronAdded] = useState(false);
  const [draggingItem, setDraggingItem] = useState<'beans' | 'cardamom' | 'saffron' | 'lifah' | null>(null);
  const [dragPos, setDragPos] = useState<{ x: number; y: number } | null>(null);

  const [emberHeat, setEmberHeat] = useState(25); // 0..100 slider
  const [brewTemp, setBrewTemp] = useState(32); // °C
  const [infusionPct, setInfusionPct] = useState(0); // 0..100
  const [lifahPlaced, setLifahPlaced] = useState(false);

  // Stage 2: Etiquette & Grip Readiness
  const [selectedHand, setSelectedHand] = useState<'left' | 'right' | null>(null);
  const [handNotice, setHandNotice] = useState<string | null>(null);
  const [gripLevel, setGripLevel] = useState(0); // 0..100 slider

  // Stage 3: Multi-Cup Precision Pouring
  const [activeCupIdx, setActiveCupIdx] = useState(0);
  const [cupFills, setCupFills] = useState<number[]>([0, 0, 0, 0]);
  const [cupLocked, setCupLocked] = useState<boolean[]>([false, false, false, false]);
  const [tiltFlow, setTiltFlow] = useState(48); // 20..85 slider controlling pour speed
  const [isPouring, setIsPouring] = useState(false);
  const [pourFeedback, setPourFeedback] = useState<string | null>(null);

  const allIngredientsAdded = beansAdded && cardamomAdded && saffronAdded;
  const infusionDone = infusionPct >= 100;

  useEffect(() => {
    handleReset(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [craft.id]);

  const handleReset = (silent = false) => {
    if (!silent) onPlayClick();
    badgeAwardedRef.current = false;
    setStage('brew');
    setBeansAdded(false);
    setCardamomAdded(false);
    setSaffronAdded(false);
    setDraggingItem(null);
    setDragPos(null);
    setEmberHeat(25);
    setBrewTemp(32);
    setInfusionPct(0);
    setLifahPlaced(false);
    setSelectedHand(null);
    setHandNotice(null);
    setGripLevel(0);
    setActiveCupIdx(0);
    setCupFills([0, 0, 0, 0]);
    setCupLocked([false, false, false, false]);
    setTiltFlow(48);
    setIsPouring(false);
    setPourFeedback(null);
  };

  const brewTempRef = useRef(brewTemp);
  brewTempRef.current = brewTemp;
  const cupFillsRef = useRef(cupFills);
  cupFillsRef.current = cupFills;

  // Clean transition from brew -> etiquette after seating lifah
  useEffect(() => {
    if (stage === 'brew' && lifahPlaced) {
      const timer = window.setTimeout(() => setStage('etiquette'), 360);
      return () => window.clearTimeout(timer);
    }
  }, [stage, lifahPlaced]);

  // Smooth temperature & infusion physics loop during Stage 1
  useEffect(() => {
    if (stage !== 'brew' || !allIngredientsAdded || infusionDone) return;

    let rafId = 0;
    let lastTime = performance.now();

    const step = (now: number) => {
      const dt = Math.min(0.08, (now - lastTime) / 1000);
      lastTime = now;

      const targetTemp = 28 + emberHeat * 0.72; // 28°C to 100°C
      const prevTemp = brewTempRef.current;
      const nextTemp = prevTemp + (targetTemp - prevTemp) * Math.min(1, dt * 1.45);
      brewTempRef.current = nextTemp;
      setBrewTemp(nextTemp);

      // Ideal simmer infusion zone: 72°C - 86°C
      if (nextTemp >= 72 && nextTemp <= 86) {
        setInfusionPct((prevInf) => Math.min(100, prevInf + dt * 11.5));
      } else if (nextTemp > 64 && nextTemp < 72) {
        setInfusionPct((prevInf) => Math.min(100, prevInf + dt * 3.8));
      }

      rafId = window.requestAnimationFrame(step);
    };

    rafId = window.requestAnimationFrame(step);
    return () => window.cancelAnimationFrame(rafId);
  }, [stage, allIngredientsAdded, emberHeat, infusionDone]);

  // Smooth pouring loop during Stage 3
  useEffect(() => {
    if (stage !== 'pour' || !isPouring) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;

      const cupSpec = FINJAN_CUPS[activeCupIdx];
      if (!cupSpec) return;

      const ratePerSec = 14 + (tiltFlow / 100) * 26; // ~19%/s to ~36%/s
      const current = cupFillsRef.current[activeCupIdx] ?? 0;
      const nextVal = Math.min(100, current + ratePerSec * dt);

      if (nextVal > cupSpec.maxPct + 8) {
        setIsPouring(false);
        onLoomTap(0);
        setPourFeedback(
          lang === 'ar'
            ? 'انسكب الفنجان! في المجلس يُصبّ الفنجان إلى منتصفه تقريباً — أفرغه وأعد الصب بهدوء.'
            : 'Overfilled! In the majlis, a Finjan is poured around half-full. Empty & re-pour this cup smoothly.'
        );
        setCupFills((prev) => {
          const resetArr = [...prev];
          resetArr[activeCupIdx] = 0;
          cupFillsRef.current = resetArr;
          return resetArr;
        });
        return;
      }

      setCupFills((prev) => {
        const updated = [...prev];
        updated[activeCupIdx] = nextVal;
        cupFillsRef.current = updated;
        return updated;
      });

      const ts = Date.now();
      if (ts - lastSoundAtRef.current > 240) {
        lastSoundAtRef.current = ts;
        onLoomTap(2);
      }

      rafId = window.requestAnimationFrame(tick);
    };

    rafId = window.requestAnimationFrame(tick);
    return () => window.cancelAnimationFrame(rafId);
  }, [stage, isPouring, activeCupIdx, tiltFlow, lang, onLoomTap]);

  // Check if released cup is cleanly inside target range
  const handleReleasePour = () => {
    if (!isPouring) return;
    setIsPouring(false);

    const cupSpec = FINJAN_CUPS[activeCupIdx];
    const fill = cupFills[activeCupIdx] ?? 0;
    if (!cupSpec) return;

    if (fill >= cupSpec.minPct && fill <= cupSpec.maxPct) {
      onLoomTap(activeCupIdx + 2);
      setPourFeedback(null);
      setCupLocked((prev) => {
        const next = [...prev];
        next[activeCupIdx] = true;
        return next;
      });

      if (activeCupIdx + 1 >= FINJAN_CUPS.length) {
        setStage('done');
        if (!badgeAwardedRef.current) {
          badgeAwardedRef.current = true;
          onBadgeEarned(craft.id);
        }
      } else {
        setActiveCupIdx((idx) => idx + 1);
      }
    } else if (fill < cupSpec.minPct && fill > 0) {
      setPourFeedback(
        lang === 'ar'
          ? `استمر بالضغط قليلاً لرفع مستوى الفنجان إلى النطاق المطلوب (${cupSpec.minPct}%–${cupSpec.maxPct}%).`
          : `Hold a moment longer to reach the Finjan target band (${cupSpec.minPct}%–${cupSpec.maxPct}%).`
      );
    }
  };

  // Dragging ingredients or lifah on Brew SVG
  const handleBrewPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    if (!draggingItem) return;
    const pt = clientToSvgPoint(brewSvgRef.current, e.clientX, e.clientY, BREW_VB_W, BREW_VB_H);
    setDragPos(pt);

    if (draggingItem !== 'lifah') {
      // Dallah mouth target around (180, 56)
      if (pointDistance(pt, { x: 180, y: 56 }) <= 36) {
        if (draggingItem === 'beans') setBeansAdded(true);
        if (draggingItem === 'cardamom') setCardamomAdded(true);
        if (draggingItem === 'saffron') setSaffronAdded(true);
        onLoomTap(1);
        setDraggingItem(null);
        setDragPos(null);
      }
    } else {
      // Spout target around (98, 66)
      if (pointDistance(pt, { x: 98, y: 66 }) <= 26) {
        setLifahPlaced(true);
        setDraggingItem(null);
        setDragPos(null);
        onLoomTap(4);
      }
    }
  };

  const handleBrewPointerUp = () => {
    setDraggingItem(null);
    setDragPos(null);
  };

  const roundedTemp = Math.round(brewTemp);
  const inSweetSpot = roundedTemp >= 72 && roundedTemp <= 86;
  const tooHot = roundedTemp > 86;

  const stepsMeta = [
    { id: 'brew', en: '1. Roast & Steep', ar: '١. التحميص والتخدير' },
    { id: 'etiquette', en: '2. Majlis Grip', ar: '٢. مسكة المجلس' },
    { id: 'pour', en: '3. Pour 4 Finjans', ar: '٣. صبّ ٤ فناجين' },
  ];
  const currentStepIdx = stage === 'done' ? 3 : stepsMeta.findIndex((s) => s.id === stage);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar'
              ? 'مجلس القهوة الإماراتية · التحميص والتخدير والصبّ المتقن'
              : 'EMIRATI DALLAH STUDIO · BREW, STRAIN & POUR'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1 max-w-2xl">
            {stage === 'brew'
              ? !allIngredientsAdded
                ? lang === 'ar'
                  ? 'اسحب البن المحمّص والهيل والزعفران إلى فم الدلة النحاسية.'
                  : 'Drag roasted coffee beans, crushed cardamom, and saffron threads into the brass Dallah.'
                : !infusionDone
                  ? lang === 'ar'
                    ? 'اضبط منزلق الجمر للبقاء في درجة التخدير الهادئة (٧٢–٨٦°م) حتى يكتمل التخمير ١٠٠٪.'
                    : 'Modulate the ember flame slider to hold the simmer zone (72°C–86°C) until aroma infusion reaches 100%.'
                  : lang === 'ar'
                    ? 'اسحب مصفاة ليف النخل داخل مصبّ الدلة لتصفية القهوة.'
                    : 'Drag the palm-fiber lifah filter into the curved Dallah spout to strain the brew.'
              : stage === 'etiquette'
                ? lang === 'ar'
                  ? 'اختر اليد اليمنى وفق آداب المجلس، ثم اسحب مقبض التوازن لتجهيز الدلة للصب.'
                  : 'Select the Right Hand per Emirati majlis custom, then slide the handle grip to poise the Dallah.'
                : stage === 'pour'
                  ? lang === 'ar'
                    ? 'اضبط زاوية الميل، ثم اضغط مع الاستمرار لصبّ كل فنجان ضمن النطاق الذهبي دون امتلاء زائد.'
                    : 'Adjust the tilt flow slider, then press and hold to pour each of the 4 Finjan cups into its target band without overflowing.'
                  : lang === 'ar'
                    ? 'تم تحضير الدلة وصبّ القهوة للضيوف الأربعة بسنع المجلس الأصيل!'
                    : 'All four Majlis Finjans poured cleanly with balanced cardamom and saffron aroma!'}
          </p>
        </div>

        {(beansAdded || cardamomAdded || saffronAdded || stage !== 'brew') && (
          <button
            type="button"
            onClick={() => handleReset(false)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:border-[#7A1C24] dark:hover:border-[#E2858D] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>{stage === 'done' ? (lang === 'ar' ? 'إعادة اللعب' : 'Replay Round') : lang === 'ar' ? 'إعادة' : 'Reset'}</span>
          </button>
        )}
      </div>

      {/* 3-Stage Indicator */}
      <div className="grid grid-cols-3 gap-2.5 text-center text-xs font-semibold">
        {stepsMeta.map((s, idx) => {
          const isDone = idx < currentStepIdx;
          const isActive = idx === currentStepIdx;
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

      {/* STAGE 1: BREW & INFUSE */}
      {stage === 'brew' && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-5 grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
          <div dir="ltr" className="lg:col-span-6 flex flex-col items-center">
            <svg
              ref={brewSvgRef}
              viewBox={`0 0 ${BREW_VB_W} ${BREW_VB_H}`}
              onPointerMove={handleBrewPointerMove}
              onPointerUp={handleBrewPointerUp}
              onPointerCancel={handleBrewPointerUp}
              className="w-full max-w-[380px] aspect-[360/210] rounded-xl border border-[#E6E2DC] dark:border-[#24313F] touch-none select-none"
              role="img"
              aria-label="Emirati brass Dallah over glowing embers"
            >
              <rect width={BREW_VB_W} height={BREW_VB_H} className="fill-[#EFECE6] dark:fill-[#131B24]" />

              {/* Stone Hearth & Embers */}
              <ellipse cx="180" cy="178" rx="76" ry="12" fill="#4E3A2D" />
              <ellipse
                cx="180"
                cy="176"
                rx={32 + (emberHeat / 100) * 28}
                ry={5 + (emberHeat / 100) * 4}
                fill={tooHot ? '#DC2626' : inSweetSpot ? '#D97706' : '#B45309'}
                opacity={0.35 + (emberHeat / 100) * 0.6}
              />

              {/* Brass Dallah Body */}
              <path
                d="M152 162 H208 L200 108 C210 90, 200 66, 180 66 C160 66, 150 90, 160 108 Z"
                fill="#C99349"
                stroke="#7A4A18"
                strokeWidth="2.2"
              />
              {/* Dallah Lid / Finial */}
              <path d="M164 66 L180 34 L196 66 Z" fill="#9C6631" stroke="#7A4A18" strokeWidth="1.6" />
              <circle cx="180" cy="31" r="4" fill="#D4A36A" stroke="#7A4A18" strokeWidth="1.2" />

              {/* Curved Crescent Spout */}
              <path
                d="M158 104 C126 98, 108 76, 96 62 C110 71, 130 84, 160 90"
                stroke="#C99349"
                strokeWidth="9"
                strokeLinecap="round"
                fill="none"
              />
              {/* Dallah Handle */}
              <path
                d="M202 82 C228 82, 232 132, 202 142"
                stroke="#C99349"
                strokeWidth="6.5"
                fill="none"
              />

              {/* Mouth Drop Target when adding ingredients */}
              {!allIngredientsAdded && (
                <circle
                  cx="180"
                  cy="54"
                  r="24"
                  fill="#D4A36A"
                  fillOpacity="0.14"
                  stroke="#9C6631"
                  strokeWidth="1.8"
                  strokeDasharray="4 3"
                />
              )}

              {/* Steam wisps rising based on brewTemp */}
              {allIngredientsAdded && brewTemp >= 55 && (
                <g opacity={Math.min(0.85, (brewTemp - 50) / 45)}>
                  <path d="M100 50 C94 38, 106 30, 100 18" stroke="#D4A36A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
                  <path d="M170 26 C164 16, 174 10, 168 4" stroke="#9C6631" strokeWidth="2" strokeLinecap="round" fill="none" />
                  <path d="M190 26 C184 16, 194 10, 188 4" stroke="#9C6631" strokeWidth="2" strokeLinecap="round" fill="none" />
                </g>
              )}

              {/* Spout Target for Lifah Filter */}
              {infusionDone && (
                <circle
                  cx="98"
                  cy="66"
                  r="12"
                  fill={lifahPlaced ? '#C6B392' : '#D4A36A'}
                  fillOpacity={lifahPlaced ? 0.95 : 0.2}
                  stroke={lifahPlaced ? '#1E4632' : '#7A1C24'}
                  strokeWidth="2.2"
                  strokeDasharray={lifahPlaced ? undefined : '4 3'}
                />
              )}

              {/* Ingredient Badges Seated in Pot */}
              <g>
                <circle cx="290" cy="40" r="14" fill={beansAdded ? '#1E4632' : '#5E351A'} opacity={beansAdded ? 0.25 : 0.9} />
                {!beansAdded && (
                  <g
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      brewSvgRef.current?.setPointerCapture?.(e.pointerId);
                      onPlayClick();
                      setDraggingItem('beans');
                      setDragPos(clientToSvgPoint(brewSvgRef.current, e.clientX, e.clientY, BREW_VB_W, BREW_VB_H));
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect x="242" y="22" width="106" height="34" rx="8" fill="#5E351A" stroke="#D4A36A" strokeWidth="1.5" />
                    <text x="295" y="43" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#FAF9F6">
                      {lang === 'ar' ? 'اسحب البن' : 'Drag Coffee Beans'}
                    </text>
                  </g>
                )}

                {!cardamomAdded && (
                  <g
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      brewSvgRef.current?.setPointerCapture?.(e.pointerId);
                      onPlayClick();
                      setDraggingItem('cardamom');
                      setDragPos(clientToSvgPoint(brewSvgRef.current, e.clientX, e.clientY, BREW_VB_W, BREW_VB_H));
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect x="242" y="64" width="106" height="34" rx="8" fill="#1E4632" stroke="#7CD4A6" strokeWidth="1.5" />
                    <text x="295" y="85" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#FAF9F6">
                      {lang === 'ar' ? 'اسحب الهيل' : 'Drag Cardamom'}
                    </text>
                  </g>
                )}

                {!saffronAdded && (
                  <g
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      brewSvgRef.current?.setPointerCapture?.(e.pointerId);
                      onPlayClick();
                      setDraggingItem('saffron');
                      setDragPos(clientToSvgPoint(brewSvgRef.current, e.clientX, e.clientY, BREW_VB_W, BREW_VB_H));
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect x="242" y="106" width="106" height="34" rx="8" fill="#9C6631" stroke="#F4E5C2" strokeWidth="1.5" />
                    <text x="295" y="127" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#FAF9F6">
                      {lang === 'ar' ? 'اسحب الزعفران' : 'Drag Saffron'}
                    </text>
                  </g>
                )}

                {infusionDone && !lifahPlaced && (
                  <g
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      brewSvgRef.current?.setPointerCapture?.(e.pointerId);
                      onPlayClick();
                      setDraggingItem('lifah');
                      setDragPos(clientToSvgPoint(brewSvgRef.current, e.clientX, e.clientY, BREW_VB_W, BREW_VB_H));
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect x="234" y="64" width="114" height="38" rx="9" fill="#C6B392" stroke="#7A1C24" strokeWidth="1.8" />
                    <text x="291" y="87" textAnchor="middle" fontSize="10" fontWeight="bold" fill="#1C1917">
                      {lang === 'ar' ? 'اسحب الليف للمصب' : 'Drag Lifah to Spout'}
                    </text>
                  </g>
                )}
              </g>

              {/* Floating dragged item */}
              {draggingItem && dragPos && (
                <circle
                  cx={dragPos.x}
                  cy={dragPos.y}
                  r="11"
                  fill={
                    draggingItem === 'beans'
                      ? '#5E351A'
                      : draggingItem === 'cardamom'
                        ? '#1E4632'
                        : draggingItem === 'saffron'
                          ? '#D97706'
                          : '#C6B392'
                  }
                  stroke="#FAF9F6"
                  strokeWidth="2"
                  pointerEvents="none"
                />
              )}
            </svg>
          </div>

          <div className="lg:col-span-6 space-y-4">
            {/* Ingredient Checklist + Tap Fallback */}
            <div className="grid grid-cols-3 gap-2">
              {[
                { key: 'beans', added: beansAdded, set: () => setBeansAdded(true), en: 'Roasted Beans', ar: 'البن المحمّص' },
                { key: 'cardamom', added: cardamomAdded, set: () => setCardamomAdded(true), en: 'Cardamom', ar: 'الهيل المطحون' },
                { key: 'saffron', added: saffronAdded, set: () => setSaffronAdded(true), en: 'Saffron', ar: 'الزعفران' },
              ].map((ing) => (
                <button
                  key={ing.key}
                  type="button"
                  disabled={ing.added}
                  onClick={() => {
                    onLoomTap(1);
                    ing.set();
                  }}
                  className={`min-h-[44px] px-2.5 py-2 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 transition-colors ${
                    ing.added
                      ? 'bg-[#1E4632]/12 border-[#1E4632]/40 text-[#1E4632] dark:text-[#7CD4A6]'
                      : 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#E6E2DC] dark:border-[#24313F] text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631]'
                  }`}
                >
                  {ing.added && <Check className="w-3.5 h-3.5 shrink-0" />}
                  <span className="truncate">{lang === 'ar' ? ing.ar : ing.en}</span>
                </button>
              ))}
            </div>

            {/* Ember Flame Control */}
            <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="inline-flex items-center gap-1.5 text-[#1C1917] dark:text-[#EDEAE4]">
                  <Flame className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A]" />
                  <span>{lang === 'ar' ? 'حرارة جمر الغضا' : 'Ember Flame Control'}</span>
                </span>
                <span className="tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
                  {roundedTemp}°C · {Math.round(infusionPct)}% {lang === 'ar' ? 'تخدير' : 'Steeped'}
                </span>
              </div>

              <input
                dir="ltr"
                type="range"
                min={0}
                max={100}
                value={emberHeat}
                disabled={!allIngredientsAdded || infusionDone}
                onChange={(e) => setEmberHeat(Number(e.target.value))}
                aria-label={lang === 'ar' ? 'ضبط حرارة الجمر' : 'Ember heat slider'}
                className="w-full h-3 rounded-lg accent-[#9C6631] cursor-pointer disabled:opacity-45"
              />

              {/* Temperature & Infusion Bars */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  <span>{lang === 'ar' ? 'نطاق التخدير المثالي: ٧٢–٨٦°م' : 'Target Simmer Zone: 72°C–86°C'}</span>
                  <span className="font-semibold">
                    {!allIngredientsAdded
                      ? lang === 'ar'
                        ? 'أضف المكونات أولاً'
                        : 'Add ingredients first'
                      : infusionDone
                        ? lang === 'ar'
                          ? 'جاهز للتصفية ✓'
                          : 'Brew Ready ✓'
                        : tooHot
                          ? lang === 'ar'
                            ? 'حرارة مرتفعة — خفّض الجمر قليلاً'
                            : 'Too hot — ease ember slider down'
                          : inSweetSpot
                            ? lang === 'ar'
                              ? 'تخدير مثالي...'
                              : 'Steeping cleanly...'
                            : lang === 'ar'
                              ? 'ارفع الحرارة بلطف'
                              : 'Warm up gently'}
                  </span>
                </div>
                <div className="h-2 rounded-full bg-[#EFECE6] dark:bg-[#0B1117] overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-150"
                    style={{
                      width: `${Math.round(infusionPct)}%`,
                      backgroundColor: infusionDone ? '#1E4632' : '#9C6631',
                    }}
                  />
                </div>
              </div>
            </div>

            {infusionDone && !lifahPlaced && (
              <button
                type="button"
                onClick={() => {
                  onLoomTap(4);
                  setLifahPlaced(true);
                }}
                className="min-h-[46px] w-full px-4 py-2 rounded-xl border-2 border-dashed border-[#7A1C24] dark:border-[#E2858D] text-xs font-bold text-[#7A1C24] dark:text-[#E2858D] hover:bg-[#7A1C24]/5"
              >
                {lang === 'ar' ? 'أو اضغط هنا لتثبيت ليف النخل في المصبّ' : 'Or Tap to Seat Lifah Filter in Spout'}
              </button>
            )}
          </div>
        </div>
      )}

      {/* STAGE 2: MAJLIS ETIQUETTE & DALLAH GRIP */}
      {stage === 'etiquette' && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-5 space-y-5">
          <div className="space-y-2.5">
            <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar'
                ? '١) بأي يد يُقدّم الفنجان ويُستلم في المجلس الإماراتي؟'
                : '1) Which hand holds and offers the Finjan in Emirati majlis etiquette?'}
            </p>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => {
                  onLoomTap(0);
                  setSelectedHand('left');
                  setHandNotice(
                    lang === 'ar'
                      ? 'في السنع الإماراتي، يُمسك الفنجان ويُقدّم للضيف باليد اليمنى دائماً.'
                      : 'In Emirati majlis custom, always offer and receive the Finjan with your Right Hand.'
                  );
                }}
                className="min-h-[48px] px-4 py-2.5 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24] text-sm font-semibold inline-flex items-center justify-center gap-2"
              >
                <Hand className="w-4 h-4 -scale-x-100" />
                <span>{lang === 'ar' ? 'اليد اليسرى' : 'Left Hand'}</span>
              </button>
              <button
                type="button"
                onClick={() => {
                  onLoomTap(3);
                  setSelectedHand('right');
                  setHandNotice(null);
                }}
                className={`min-h-[48px] px-4 py-2.5 rounded-xl border text-sm font-semibold inline-flex items-center justify-center gap-2 ${
                  selectedHand === 'right'
                    ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] text-white'
                    : 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#1E4632] text-[#1E4632] dark:text-[#7CD4A6]'
                }`}
              >
                <Hand className="w-4 h-4" />
                <span>{lang === 'ar' ? 'اليد اليمنى ✓' : 'Right Hand ✓'}</span>
              </button>
            </div>
            {handNotice && (
              <p className="text-xs font-medium text-[#7A1C24] dark:text-[#E2858D]" role="status">
                {handNotice}
              </p>
            )}
          </div>

          {selectedHand === 'right' && (
            <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-3">
              <div className="flex items-center justify-between text-xs font-semibold">
                <span className="text-[#1C1917] dark:text-[#EDEAE4]">
                  {lang === 'ar'
                    ? '٢) اسحب مقبض الدلة لتأمين التوازن قبل الصب'
                    : '2) Slide to poise the brass Dallah handle for pouring'}
                </span>
                <span className="tabular-nums text-[#9C6631] dark:text-[#D4A36A]">{gripLevel}%</span>
              </div>
              <input
                dir="ltr"
                type="range"
                min={0}
                max={100}
                value={gripLevel}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  setGripLevel(val);
                  if (val >= 95) {
                    onLoomTap(4);
                    setStage('pour');
                  }
                }}
                aria-label={lang === 'ar' ? 'توازن مقبض الدلة' : 'Dallah handle poise slider'}
                className="w-full h-3 rounded-lg accent-[#1E4632] cursor-pointer"
              />
            </div>
          )}
        </div>
      )}

      {/* STAGE 3 & DONE: MULTI-CUP PRECISION POURING */}
      {(stage === 'pour' || stage === 'done') && (
        <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-5 space-y-5">
          {/* Interactive Dallah + Active Finjan Scene */}
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-center">
            <div dir="ltr" className="lg:col-span-6 flex flex-col items-center">
              <svg
                viewBox="0 0 320 190"
                className="w-full max-w-[360px] aspect-[320/190] rounded-xl border border-[#E6E2DC] dark:border-[#24313F]"
                role="img"
                aria-label="Pouring Emirati gahwa from brass Dallah into porcelain Finjan"
              >
                <rect width="320" height="190" className="fill-[#EFECE6] dark:fill-[#131B24]" />

                {/* Brass Tray Surface */}
                <ellipse cx="140" cy="166" rx="118" ry="12" fill="#9C6631" fillOpacity="0.28" stroke="#9C6631" strokeWidth="1.2" />

                {/* Tilting Dallah */}
                <g
                  transform={
                    isPouring
                      ? `translate(24, 14) rotate(${-16 - Math.round((tiltFlow / 100) * 14)} 190 92)`
                      : 'translate(10, 0)'
                  }
                >
                  <path
                    d="M168 142 H214 L208 94 C216 78, 208 58, 191 58 C174 58, 166 78, 174 94 Z"
                    fill="#C99349"
                    stroke="#7A4A18"
                    strokeWidth="2"
                  />
                  <path d="M176 58 L191 30 L206 58 Z" fill="#9C6631" stroke="#7A4A18" strokeWidth="1.5" />
                  <path
                    d="M172 88 C138 82, 118 60, 106 48 C120 57, 140 70, 174 75"
                    stroke="#C99349"
                    strokeWidth="8"
                    strokeLinecap="round"
                    fill="none"
                  />
                  <path d="M210 72 C234 72, 238 116, 210 126" stroke="#C99349" strokeWidth="6" fill="none" />
                  {/* Seated Lifah in Spout */}
                  <circle cx="110" cy="52" r="7" fill="#C6B392" stroke="#1E4632" strokeWidth="1.5" />
                </g>

                {/* Golden Pouring Stream */}
                {isPouring && (
                  <path
                    d="M 102 68 Q 84 96 80 132"
                    stroke="#B5803B"
                    strokeWidth={2.5 + (tiltFlow / 100) * 2.5}
                    strokeLinecap="round"
                    fill="none"
                  />
                )}

                {/* Active Finjan Cup with Target Band */}
                {(() => {
                  const spec = FINJAN_CUPS[Math.min(activeCupIdx, FINJAN_CUPS.length - 1)];
                  const fill = cupFills[Math.min(activeCupIdx, FINJAN_CUPS.length - 1)] ?? 0;
                  const fillPx = Math.round((fill / 100) * 32);
                  const minY = 152 - Math.round((spec.minPct / 100) * 32);
                  const maxY = 152 - Math.round((spec.maxPct / 100) * 32);
                  return (
                    <g transform="translate(54, 0)">
                      {/* Target Band Highlight */}
                      <rect x="6" y={maxY} width="40" height={Math.max(3, minY - maxY)} fill="#1E4632" fillOpacity="0.18" />
                      {/* Liquid Fill */}
                      {fill > 0 && (
                        <path
                          d={`M ${10 + (1 - fill / 100) * 3} ${152 - fillPx} H ${42 - (1 - fill / 100) * 3} L 38 152 H 14 Z`}
                          fill="#B5803B"
                        />
                      )}
                      {/* Porcelain Cup Outline */}
                      <path d="M4 118 H48 L40 154 H12 Z" fill="none" stroke="#7A1C24" strokeWidth="2.2" />
                      {/* Target Dashed Guide Lines */}
                      <line x1="2" y1={maxY} x2="50" y2={maxY} stroke="#1E4632" strokeWidth="1.4" strokeDasharray="3 2" />
                      <line x1="2" y1={minY} x2="50" y2={minY} stroke="#1E4632" strokeWidth="1.4" strokeDasharray="3 2" />
                      <text x="26" y="176" textAnchor="middle" fontSize="9.5" fontWeight="bold" className="fill-[#9C6631] dark:fill-[#D4A36A]">
                        {Math.round(fill)}% ({spec.minPct}–{spec.maxPct}%)
                      </text>
                    </g>
                  );
                })()}
              </svg>
            </div>

            {/* Pour Controls */}
            <div className="lg:col-span-6 space-y-4">
              {stage === 'pour' && (
                <>
                  <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 space-y-2.5">
                    <div className="flex items-center justify-between text-xs font-semibold">
                      <span className="text-[#1C1917] dark:text-[#EDEAE4]">
                        {lang === 'ar' ? 'سرعة ميلان الدلة' : 'Dallah Tilt Flow Angle'}
                      </span>
                      <span className="tabular-nums text-[#9C6631] dark:text-[#D4A36A]">{tiltFlow}%</span>
                    </div>
                    <input
                      dir="ltr"
                      type="range"
                      min={20}
                      max={85}
                      value={tiltFlow}
                      onChange={(e) => setTiltFlow(Number(e.target.value))}
                      aria-label={lang === 'ar' ? 'سرعة الصب' : 'Pour tilt flow slider'}
                      className="w-full h-3 rounded-lg accent-[#9C6631] cursor-pointer"
                    />
                    <div className="flex justify-between text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                      <span>{lang === 'ar' ? 'صبّ هادئ دقيق' : 'Slow Trickle'}</span>
                      <span>{lang === 'ar' ? 'تدفق متوازن' : 'Steady Pour'}</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    onPointerDown={(e) => {
                      e.preventDefault();
                      e.currentTarget.setPointerCapture?.(e.pointerId);
                      onPlayClick();
                      setPourFeedback(null);
                      setIsPouring(true);
                    }}
                    onPointerUp={handleReleasePour}
                    onPointerCancel={handleReleasePour}
                    onKeyDown={(e) => {
                      if ((e.key === ' ' || e.key === 'Enter') && !isPouring) {
                        e.preventDefault();
                        setIsPouring(true);
                      }
                    }}
                    onKeyUp={(e) => {
                      if (e.key === ' ' || e.key === 'Enter') {
                        e.preventDefault();
                        handleReleasePour();
                      }
                    }}
                    className={`min-h-[54px] w-full px-5 py-3 rounded-xl font-bold text-sm transition-transform touch-none select-none ${
                      isPouring
                        ? 'bg-[#7A1C24] dark:bg-[#A33640] text-white scale-[0.99]'
                        : 'bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117]'
                    }`}
                  >
                    {isPouring
                      ? lang === 'ar'
                        ? `جارٍ الصبّ… ارفع يدك عند ${FINJAN_CUPS[activeCupIdx]?.minPct}–${FINJAN_CUPS[activeCupIdx]?.maxPct}٪`
                        : `Pouring… Release between ${FINJAN_CUPS[activeCupIdx]?.minPct}%–${FINJAN_CUPS[activeCupIdx]?.maxPct}%`
                      : lang === 'ar'
                        ? `اضغط مع الاستمرار لصبّ ${FINJAN_CUPS[activeCupIdx]?.labelAr}`
                        : `Hold to Pour ${FINJAN_CUPS[activeCupIdx]?.labelEn}`}
                  </button>

                  {pourFeedback && (
                    <p className="text-xs sm:text-sm font-medium text-[#7A1C24] dark:text-[#E2858D]" role="status">
                      {pourFeedback}
                    </p>
                  )}
                </>
              )}
            </div>
          </div>

          {/* 4 Finjan Tray Status Cards */}
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
            {FINJAN_CUPS.map((cup, idx) => {
              const fill = Math.round(cupFills[idx] ?? 0);
              const locked = cupLocked[idx];
              const isActive = stage === 'pour' && idx === activeCupIdx;
              return (
                <div
                  key={cup.id}
                  className={`rounded-xl border p-3 space-y-2 ${
                    locked
                      ? 'border-[#1E4632]/40 bg-[#1E4632]/10 dark:bg-[#266346]/20'
                      : isActive
                        ? 'border-[#9C6631] bg-[#FFFFFF] dark:bg-[#131B24]'
                        : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF]/60 dark:bg-[#131B24]/60'
                  }`}
                >
                  <div className="flex items-center justify-between gap-1 text-xs font-semibold">
                    <span className="text-[#1C1917] dark:text-[#EDEAE4] truncate">
                      {lang === 'ar' ? cup.labelAr : cup.labelEn}
                    </span>
                    {locked && <Check className="w-3.5 h-3.5 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />}
                  </div>
                  <div className="flex items-center justify-between text-[11px] tabular-nums text-[#57534E] dark:text-[#9BA8B5]">
                    <span>
                      {lang === 'ar' ? 'المطلوب:' : 'Target:'} {cup.minPct}–{cup.maxPct}%
                    </span>
                    <span className="font-bold text-[#9C6631] dark:text-[#D4A36A]">{fill}%</span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#EFECE6] dark:bg-[#0B1117] overflow-hidden relative">
                    <div
                      className="h-full rounded-full transition-all duration-75"
                      style={{
                        width: `${fill}%`,
                        backgroundColor: locked ? '#1E4632' : '#B5803B',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>
      )}

      {stage === 'done' && (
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
              <span>{lang === 'ar' ? 'تحضير دلة جديدة' : 'Play Again'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
