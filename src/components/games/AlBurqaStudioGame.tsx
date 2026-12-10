import React, { useEffect, useMemo, useRef, useState } from 'react';
import { Check, PenTool, RotateCcw, Scissors, Sparkles } from 'lucide-react';
import { HeritageExplorerBadge } from '../SaduTrimDivider';
import { clientToSvgPoint, pointDistance, type CraftGameProps } from './gameUtils';

type BurqaStage = 'shape' | 'trace' | 'burnish' | 'done';

interface ContourPin {
  id: 'leftWing' | 'rightWing' | 'leftBrow' | 'rightBrow' | 'leftCheek' | 'rightCheek';
  labelEn: string;
  labelAr: string;
  start: { x: number; y: number };
  target: { x: number; y: number };
}

const CONTOUR_PINS: ContourPin[] = [
  {
    id: 'leftWing',
    labelEn: 'Left Temple Wing',
    labelAr: 'الزاوية اليسرى',
    start: { x: 56, y: 92 },
    target: { x: 76, y: 66 },
  },
  {
    id: 'leftBrow',
    labelEn: 'Left Brow Peak',
    labelAr: 'قوس الحاجب الأيسر',
    start: { x: 146, y: 68 },
    target: { x: 152, y: 48 },
  },
  {
    id: 'rightBrow',
    labelEn: 'Right Brow Peak',
    labelAr: 'قوس الحاجب الأيمن',
    start: { x: 274, y: 68 },
    target: { x: 268, y: 48 },
  },
  {
    id: 'rightWing',
    labelEn: 'Right Temple Wing',
    labelAr: 'الزاوية اليمنى',
    start: { x: 364, y: 92 },
    target: { x: 344, y: 66 },
  },
  {
    id: 'leftCheek',
    labelEn: 'Left Lower Bevel',
    labelAr: 'الحافة السفلية اليسرى',
    start: { x: 72, y: 176 },
    target: { x: 92, y: 158 },
  },
  {
    id: 'rightCheek',
    labelEn: 'Right Lower Bevel',
    labelAr: 'الحافة السفلية اليمنى',
    start: { x: 348, y: 176 },
    target: { x: 328, y: 158 },
  },
];

interface SeamTrack {
  id: 'upper-arch' | 'left-eye' | 'right-eye' | 'lower-edge';
  labelEn: string;
  labelAr: string;
  points: { x: number; y: number }[];
  closed?: boolean;
}

const SEAM_TRACKS: SeamTrack[] = [
  {
    id: 'upper-arch',
    labelEn: 'Upper Brow Seam',
    labelAr: 'خط الحاجب العلوي',
    points: [
      { x: 76, y: 66 },
      { x: 112, y: 56 },
      { x: 152, y: 48 },
      { x: 184, y: 42 },
      { x: 210, y: 38 },
      { x: 236, y: 42 },
      { x: 268, y: 48 },
      { x: 308, y: 56 },
      { x: 344, y: 66 },
    ],
  },
  {
    id: 'left-eye',
    labelEn: 'Left Eye Aperture',
    labelAr: 'فتحة العين اليسرى',
    closed: true,
    points: [
      { x: 100, y: 86 },
      { x: 120, y: 72 },
      { x: 148, y: 70 },
      { x: 174, y: 78 },
      { x: 178, y: 94 },
      { x: 156, y: 104 },
      { x: 124, y: 103 },
      { x: 102, y: 95 },
    ],
  },
  {
    id: 'right-eye',
    labelEn: 'Right Eye Aperture',
    labelAr: 'فتحة العين اليمنى',
    closed: true,
    points: [
      { x: 242, y: 78 },
      { x: 268, y: 70 },
      { x: 298, y: 72 },
      { x: 318, y: 86 },
      { x: 316, y: 96 },
      { x: 294, y: 103 },
      { x: 262, y: 104 },
      { x: 242, y: 94 },
    ],
  },
  {
    id: 'lower-edge',
    labelEn: 'Lower Winged Hem',
    labelAr: 'الحافة السفلية المجنّحة',
    points: [
      { x: 92, y: 158 },
      { x: 124, y: 155 },
      { x: 158, y: 151 },
      { x: 188, y: 148 },
      { x: 210, y: 146 },
      { x: 232, y: 148 },
      { x: 262, y: 151 },
      { x: 296, y: 155 },
      { x: 328, y: 158 },
    ],
  },
];

interface BurnishZone {
  id: string;
  labelEn: string;
  labelAr: string;
  cx: number;
  cy: number;
  rx: number;
  ry: number;
  pathD: string;
}

const BURNISH_ZONES: BurnishZone[] = [
  {
    id: 'left-brow',
    labelEn: 'Left Brow',
    labelAr: 'الحاجب الأيسر',
    cx: 132,
    cy: 58,
    rx: 42,
    ry: 18,
    pathD: 'M76 66 L152 48 L196 42 L196 72 L94 76 Z',
  },
  {
    id: 'right-brow',
    labelEn: 'Right Brow',
    labelAr: 'الحاجب الأيمن',
    cx: 288,
    cy: 58,
    rx: 42,
    ry: 18,
    pathD: 'M224 42 L268 48 L344 66 L326 76 L224 72 Z',
  },
  {
    id: 'left-cheek',
    labelEn: 'Left Wing',
    labelAr: 'الجناح الأيسر',
    cx: 134,
    cy: 126,
    rx: 46,
    ry: 24,
    pathD: 'M82 104 L196 106 L196 147 L92 158 Z',
  },
  {
    id: 'right-cheek',
    labelEn: 'Right Wing',
    labelAr: 'الجناح الأيمن',
    cx: 286,
    cy: 126,
    rx: 46,
    ry: 24,
    pathD: 'M224 106 L338 104 L328 158 L224 147 Z',
  },
  {
    id: 'bridge-skirt',
    labelEn: 'Center Saif Frame',
    labelAr: 'وسط السيف',
    cx: 210,
    cy: 96,
    rx: 28,
    ry: 40,
    pathD: 'M192 40 L228 40 L228 148 L192 148 Z',
  },
  {
    id: 'lower-bevel',
    labelEn: 'Lower Hem Trim',
    labelAr: 'الطرف السفلي',
    cx: 210,
    cy: 148,
    rx: 88,
    ry: 18,
    pathD: 'M98 136 L322 136 L328 158 L210 146 L92 158 Z',
  },
];

const VB_W = 420;
const VB_H = 220;

export const AlBurqaStudioGame: React.FC<CraftGameProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const svgRef = useRef<SVGSVGElement | null>(null);
  const badgeAwardedRef = useRef(false);
  const lastSoundAtRef = useRef(0);

  const [stage, setStage] = useState<BurqaStage>('shape');

  // Stage 1: Contour pin positions + Saif + Left/Right Shubuq cords
  const [pinPositions, setPinPositions] = useState<Record<ContourPin['id'], { x: number; y: number }>>(() =>
    Object.fromEntries(CONTOUR_PINS.map((p) => [p.id, { ...p.start }])) as Record<
      ContourPin['id'],
      { x: number; y: number }
    >
  );
  const [lockedPins, setLockedPins] = useState<Record<ContourPin['id'], boolean>>({
    leftWing: false,
    rightWing: false,
    leftBrow: false,
    rightBrow: false,
    leftCheek: false,
    rightCheek: false,
  });
  const [activePinId, setActivePinId] = useState<ContourPin['id'] | null>(null);

  const [saifPlaced, setSaifPlaced] = useState(false);
  const [leftCordPlaced, setLeftCordPlaced] = useState(false);
  const [rightCordPlaced, setRightCordPlaced] = useState(false);
  const [draggingTool, setDraggingTool] = useState<'saif' | 'leftCord' | 'rightCord' | null>(null);
  const [toolDragPos, setToolDragPos] = useState<{ x: number; y: number } | null>(null);

  // Stage 2: Tracing checkpoints
  const [activeSeamIdx, setActiveSeamIdx] = useState(0);
  const [seamCheckpointIdx, setSeamCheckpointIdx] = useState(0);
  const [isTracingPointer, setIsTracingPointer] = useState(false);
  const [tracePointerPos, setTracePointerPos] = useState<{ x: number; y: number } | null>(null);
  const [traceNotice, setTraceNotice] = useState<string | null>(null);

  // Stage 3: Burnishing zones (0..100 each)
  const [burnishProgress, setBurnishProgress] = useState<Record<string, number>>(() =>
    Object.fromEntries(BURNISH_ZONES.map((z) => [z.id, 0]))
  );
  const [isBurnishing, setIsBurnishing] = useState(false);
  const [cowriePos, setCowriePos] = useState<{ x: number; y: number }>({ x: 210, y: 100 });
  const prevCowriePosRef = useRef<{ x: number; y: number } | null>(null);

  useEffect(() => {
    handleReset(true);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [craft.id]);

  const handleReset = (silent = false) => {
    if (!silent) onPlayClick();
    badgeAwardedRef.current = false;
    setStage('shape');
    setPinPositions(
      Object.fromEntries(CONTOUR_PINS.map((p) => [p.id, { ...p.start }])) as Record<
        ContourPin['id'],
        { x: number; y: number }
      >
    );
    setLockedPins({
      leftWing: false,
      rightWing: false,
      leftBrow: false,
      rightBrow: false,
      leftCheek: false,
      rightCheek: false,
    });
    setActivePinId(null);
    setSaifPlaced(false);
    setLeftCordPlaced(false);
    setRightCordPlaced(false);
    setDraggingTool(null);
    setToolDragPos(null);
    setActiveSeamIdx(0);
    setSeamCheckpointIdx(0);
    setIsTracingPointer(false);
    setTracePointerPos(null);
    setTraceNotice(null);
    setBurnishProgress(Object.fromEntries(BURNISH_ZONES.map((z) => [z.id, 0])));
    setIsBurnishing(false);
    setCowriePos({ x: 210, y: 100 });
    prevCowriePosRef.current = null;
  };

  const lockedPinCount = Object.values(lockedPins).filter(Boolean).length;
  const allPinsLocked = lockedPinCount === CONTOUR_PINS.length;
  const stage1Complete = allPinsLocked && saifPlaced && leftCordPlaced && rightCordPlaced;

  useEffect(() => {
    if (stage === 'shape' && stage1Complete) {
      const timer = window.setTimeout(() => {
        onLoomTap(3);
        setStage('trace');
      }, 360);
      return () => window.clearTimeout(timer);
    }
  }, [stage, stage1Complete, onLoomTap]);

  const throttledSound = (step: number) => {
    const now = Date.now();
    if (now - lastSoundAtRef.current > 180) {
      lastSoundAtRef.current = now;
      onLoomTap(step);
    }
  };

  const burqaBodyPath = useMemo(() => {
    const lw = pinPositions.leftWing;
    const lb = pinPositions.leftBrow;
    const rb = pinPositions.rightBrow;
    const rw = pinPositions.rightWing;
    const rc = pinPositions.rightCheek;
    const lc = pinPositions.leftCheek;
    return `M ${lw.x} ${lw.y} Q ${(lw.x + lb.x) / 2} ${(lw.y + lb.y) / 2 - 4} ${lb.x} ${lb.y} L 204 38 L 216 38 L ${rb.x} ${rb.y} Q ${(rb.x + rw.x) / 2} ${(rb.y + rw.y) / 2 - 4} ${rw.x} ${rw.y} L ${rc.x} ${rc.y} L 216 146 L 204 146 L ${lc.x} ${lc.y} Z`;
  }, [pinPositions]);

  // Stage 1 pointer handlers
  const handleSvgPointerMove = (e: React.PointerEvent<SVGSVGElement>) => {
    const pt = clientToSvgPoint(svgRef.current, e.clientX, e.clientY, VB_W, VB_H);

    if (stage === 'shape') {
      if (activePinId) {
        const pinMeta = CONTOUR_PINS.find((p) => p.id === activePinId);
        if (!pinMeta) return;
        const clamped = {
          x: Math.max(24, Math.min(VB_W - 24, pt.x)),
          y: Math.max(22, Math.min(182, pt.y)),
        };
        if (pointDistance(clamped, pinMeta.target) <= 13) {
          setPinPositions((prev) => ({ ...prev, [activePinId]: { ...pinMeta.target } }));
          setLockedPins((prev) => ({ ...prev, [activePinId]: true }));
          setActivePinId(null);
          onLoomTap(lockedPinCount + 1);
        } else {
          setPinPositions((prev) => ({ ...prev, [activePinId]: clamped }));
        }
        return;
      }

      if (draggingTool) {
        setToolDragPos(pt);
        if (draggingTool === 'saif' && pointDistance(pt, { x: 210, y: 94 }) <= 26) {
          setSaifPlaced(true);
          setDraggingTool(null);
          setToolDragPos(null);
          onLoomTap(4);
        } else if (draggingTool === 'leftCord' && pointDistance(pt, { x: 76, y: 74 }) <= 24) {
          setLeftCordPlaced(true);
          setDraggingTool(null);
          setToolDragPos(null);
          onLoomTap(2);
        } else if (draggingTool === 'rightCord' && pointDistance(pt, { x: 344, y: 74 }) <= 24) {
          setRightCordPlaced(true);
          setDraggingTool(null);
          setToolDragPos(null);
          onLoomTap(3);
        }
        return;
      }
    }

    if (stage === 'trace' && isTracingPointer) {
      setTracePointerPos(pt);
      const track = SEAM_TRACKS[activeSeamIdx];
      if (!track) return;
      const targetPt = track.points[seamCheckpointIdx];
      if (!targetPt) return;

      const dist = pointDistance(pt, targetPt);
      if (dist <= 20) {
        setTraceNotice(null);
        throttledSound(seamCheckpointIdx);
        const nextCheckpoint = seamCheckpointIdx + 1;
        if (nextCheckpoint >= track.points.length) {
          onLoomTap(activeSeamIdx + 2);
          if (activeSeamIdx + 1 >= SEAM_TRACKS.length) {
            setIsTracingPointer(false);
            setTracePointerPos(null);
            setStage('burnish');
          } else {
            setActiveSeamIdx((idx) => idx + 1);
            setSeamCheckpointIdx(0);
            setIsTracingPointer(false);
          }
        } else {
          setSeamCheckpointIdx(nextCheckpoint);
        }
      } else if (dist > 48) {
        setTraceNotice(
          lang === 'ar'
            ? 'اتبع النقاط المتوهجة برفق على طول الحافة.'
            : 'Stay close to the glowing dotted contour guide.'
        );
      }
      return;
    }

    if (stage === 'burnish' && isBurnishing) {
      setCowriePos(pt);
      const prev = prevCowriePosRef.current;
      prevCowriePosRef.current = pt;
      if (!prev) return;

      const travel = pointDistance(prev, pt);
      if (travel < 1.5) return;

      let touchedAnyZone = false;
      setBurnishProgress((prevMap) => {
        const nextMap = { ...prevMap };
        let changed = false;
        for (const zone of BURNISH_ZONES) {
          if ((nextMap[zone.id] ?? 0) >= 100) continue;
          const dx = (pt.x - zone.cx) / (zone.rx + 12);
          const dy = (pt.y - zone.cy) / (zone.ry + 12);
          if (dx * dx + dy * dy <= 1.15) {
            touchedAnyZone = true;
            const gain = Math.min(9, travel * 0.48);
            const updated = Math.min(100, (nextMap[zone.id] ?? 0) + gain);
            if (updated !== nextMap[zone.id]) {
              nextMap[zone.id] = updated;
              changed = true;
            }
          }
        }
        return changed ? nextMap : prevMap;
      });

      if (touchedAnyZone) {
        throttledSound(3);
      }
    }
  };

  const handleSvgPointerUp = () => {
    setActivePinId(null);
    setDraggingTool(null);
    setToolDragPos(null);
    setIsTracingPointer(false);
    setIsBurnishing(false);
    prevCowriePosRef.current = null;
  };

  // Monitor burnish completion
  const totalBurnishPct = useMemo(() => {
    const vals = Object.values(burnishProgress) as number[];
    const sum = vals.reduce((acc, v) => acc + v, 0);
    return Math.round(sum / BURNISH_ZONES.length);
  }, [burnishProgress]);

  const completedBurnishZones = useMemo(
    () => BURNISH_ZONES.filter((z) => (burnishProgress[z.id] ?? 0) >= 100).length,
    [burnishProgress]
  );

  useEffect(() => {
    if (stage === 'burnish' && completedBurnishZones === BURNISH_ZONES.length) {
      setStage('done');
      setIsBurnishing(false);
      if (!badgeAwardedRef.current) {
        badgeAwardedRef.current = true;
        onBadgeEarned(craft.id);
      }
    }
  }, [stage, completedBurnishZones, craft.id, onBadgeEarned]);

  const activeTrack = SEAM_TRACKS[activeSeamIdx];
  const tracedPathD = useMemo(() => {
    if (!activeTrack || seamCheckpointIdx <= 0) return '';
    const pts = activeTrack.points.slice(0, seamCheckpointIdx);
    return pts.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ');
  }, [activeTrack, seamCheckpointIdx]);

  const stageList: { id: BurqaStage; en: string; ar: string }[] = [
    { id: 'shape', en: '1. Shape & Fit', ar: '١. التشكيل والتثبيت' },
    { id: 'trace', en: '2. Trace Seams', ar: '٢. تتبع الحواف' },
    { id: 'burnish', en: '3. Cowrie Burnish', ar: '٣. الصقل بالصدفة' },
  ];

  const currentStageIndex = stage === 'done' ? 3 : stageList.findIndex((s) => s.id === stage);

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar'
              ? 'مرسم البرقع الإماراتي · التشكيل والتتبع والصقل'
              : 'AL-BURQA SCULPTING & BURNISHING STUDIO'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1 max-w-2xl">
            {stage === 'shape'
              ? !allPinsLocked
                ? lang === 'ar'
                  ? 'اسحب نقاط التشكيل الست نحو الحلقات الذهبية لضبط قماش الشيل المصبوغ بالنيلة.'
                  : 'Drag all 6 contour pins into their dotted golden guides to sculpt the stiffened indigo al-sheel silhouette.'
                : lang === 'ar'
                  ? 'الآن اسحب عود السيف الخشبي للمنتصف، واسحب خيطي الشبق العنابيين إلى الجانبين.'
                  : 'Now drag the carved wooden al-saif bridge into the center slot, and drag both crimson al-shubuq cords to the temple rings.'
              : stage === 'trace'
                ? lang === 'ar'
                  ? 'مرّر إصبعك أو المؤشر باستمرار على طول خطوط القصّ الأربعة (الحاجب، العينين، والحافة السفلية).'
                  : 'Press and trace smoothly along all 4 tailoring seams (brow arch, both eye openings, and winged lower hem).'
                : stage === 'burnish'
                  ? lang === 'ar'
                    ? 'افرك سطح البرقع ذهاباً وإياباً بصدفة المحار حتى يكتمل الصقل المعدني البرونزي في المناطق الست.'
                    : 'Rub the smooth cowrie shell back and forth across all 6 indigo zones until every section gleams with bronze-indigo luster.'
                  : lang === 'ar'
                    ? 'اكتمل البرقع الإماراتي المصقول ببريق النيلة الأصيل!'
                    : 'Your sculpted, hand-traced, and cowrie-burnished Emirati Al-Burqa is complete!'}
          </p>
        </div>

        {(stage !== 'shape' || lockedPinCount > 0 || saifPlaced || leftCordPlaced || rightCordPlaced) && (
          <button
            type="button"
            onClick={() => handleReset(false)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#57534E] dark:text-[#9BA8B5] hover:border-[#7A1C24] dark:hover:border-[#E2858D] inline-flex items-center gap-1.5 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="w-3.5 h-3.5 shrink-0" />
            <span>{stage === 'done' ? (lang === 'ar' ? 'إعادة اللعب' : 'Replay Studio') : lang === 'ar' ? 'إعادة' : 'Reset'}</span>
          </button>
        )}
      </div>

      {/* 3-Stage Studio Stepper */}
      <div className="grid grid-cols-3 gap-2.5 text-center text-xs font-semibold">
        {stageList.map((s, idx) => {
          const isDone = idx < currentStageIndex;
          const isActive = idx === currentStageIndex;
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

      {/* Main Drafting & Burnishing Bench */}
      <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-5 space-y-4">
        {/* Live Progress Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#57534E] dark:text-[#9BA8B5]">
          <span className="font-semibold inline-flex items-center gap-1.5">
            {stage === 'shape' && <Scissors className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A]" />}
            {stage === 'trace' && <PenTool className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A]" />}
            {(stage === 'burnish' || stage === 'done') && (
              <Sparkles className="w-3.5 h-3.5 text-[#9C6631] dark:text-[#D4A36A]" />
            )}
            <span>
              {stage === 'shape'
                ? lang === 'ar'
                  ? 'لوح التشكيل الهندسي لقماش الشيل'
                  : 'Indigo Al-Sheel Sculpting Mat'
                : stage === 'trace'
                  ? `${lang === 'ar' ? 'المسار النشط:' : 'Active Seam:'} ${lang === 'ar' ? activeTrack?.labelAr : activeTrack?.labelEn}`
                  : lang === 'ar'
                    ? 'طاولة الصقل بصدفة المحار'
                    : 'Cowrie-Shell Burnishing Block'}
            </span>
          </span>

          <span className="tabular-nums font-bold text-[#9C6631] dark:text-[#D4A36A]">
            {stage === 'shape'
              ? `${lockedPinCount}/6 ${lang === 'ar' ? 'نقاط' : 'Pins'} · ${
                  (saifPlaced ? 1 : 0) + (leftCordPlaced ? 1 : 0) + (rightCordPlaced ? 1 : 0)
                }/3 ${lang === 'ar' ? 'تثبيت' : 'Fittings'}`
              : stage === 'trace'
                ? `${activeSeamIdx}/4 ${lang === 'ar' ? 'حواف' : 'Seams'} · ${seamCheckpointIdx}/${activeTrack?.points.length ?? 0}`
                : `${completedBurnishZones}/6 ${lang === 'ar' ? 'مناطق' : 'Zones'} · ${totalBurnishPct}%`}
          </span>
        </div>

        {/* Interactive SVG Canvas */}
        <div dir="ltr" className="w-full flex flex-col items-center">
          <svg
            ref={svgRef}
            viewBox={`0 0 ${VB_W} ${VB_H}`}
            onPointerMove={handleSvgPointerMove}
            onPointerUp={handleSvgPointerUp}
            onPointerCancel={handleSvgPointerUp}
            className="w-full max-w-[640px] aspect-[420/220] rounded-xl border border-[#E6E2DC] dark:border-[#24313F] touch-none select-none cursor-crosshair"
            role="img"
            aria-label="Al-Burqa sculpting, seam tracing, and cowrie burnishing bench"
          >
            <defs>
              <linearGradient id="burqaTableBg" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#EFECE6" />
                <stop offset="100%" stopColor="#E4DEC9" />
              </linearGradient>
              <linearGradient id="burqaBronzeSheen" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#1D2744" />
                <stop offset="35%" stopColor="#8E5F34" />
                <stop offset="68%" stopColor="#D4A36A" />
                <stop offset="100%" stopColor="#26365E" />
              </linearGradient>
              <pattern id="draftGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                <path d="M 20 0 L 0 0 0 20" fill="none" stroke="#9C6631" strokeOpacity="0.12" strokeWidth="0.8" />
              </pattern>
            </defs>

            {/* Drafting Table Surface */}
            <rect width={VB_W} height={VB_H} className="fill-[#EFECE6] dark:fill-[#131B24]" />
            <rect width={VB_W} height={VB_H} fill="url(#draftGrid)" />

            {/* Center Symmetry Axis */}
            <line
              x1="210"
              y1="14"
              x2="210"
              y2="176"
              stroke="#9C6631"
              strokeOpacity="0.28"
              strokeWidth="1"
              strokeDasharray="4 4"
            />

            {/* Target Ghost Silhouette during Stage 1 */}
            {stage === 'shape' && (
              <path
                d="M 76 66 L 152 48 L 204 38 L 216 38 L 268 48 L 344 66 L 328 158 L 216 146 L 204 146 L 92 158 Z"
                fill="none"
                stroke="#9C6631"
                strokeOpacity="0.45"
                strokeWidth="1.5"
                strokeDasharray="6 4"
              />
            )}

            {/* Indigo Al-Sheel Body */}
            <path
              d={
                stage === 'shape'
                  ? burqaBodyPath
                  : 'M 76 66 Q 114 53 152 48 L 204 38 L 216 38 L 268 48 Q 306 53 344 66 L 328 158 L 216 146 L 204 146 L 92 158 Z'
              }
              fill="#22304D"
              stroke="#9C6631"
              strokeWidth="2"
            />

            {/* Per-zone metallic sheen overlays during Stage 3 & Done */}
            {(stage === 'burnish' || stage === 'done') &&
              BURNISH_ZONES.map((zone) => {
                const pct = burnishProgress[zone.id] ?? 0;
                const opacity = Math.min(0.95, (pct / 100) * 0.92);
                return (
                  <g key={zone.id}>
                    <path d={zone.pathD} fill="url(#burqaBronzeSheen)" opacity={opacity} />
                    {pct < 100 && (
                      <ellipse
                        cx={zone.cx}
                        cy={zone.cy}
                        rx={zone.rx * 0.65}
                        ry={zone.ry * 0.6}
                        fill="none"
                        stroke="#D4A36A"
                        strokeOpacity={0.5}
                        strokeWidth="1.4"
                        strokeDasharray="4 3"
                      />
                    )}
                    {pct >= 100 && (
                      <path
                        d={`M ${zone.cx - 18} ${zone.cy + 4} L ${zone.cx + 18} ${zone.cy - 4}`}
                        stroke="#F4E5C2"
                        strokeOpacity="0.72"
                        strokeWidth="2"
                        strokeLinecap="round"
                      />
                    )}
                  </g>
                );
              })}

            {/* Eye Apertures (cut open after trace or outlined in shape/trace) */}
            <path
              d="M 100 86 Q 138 64 176 80 Q 174 106 138 104 Q 104 102 100 86 Z"
              className={
                stage === 'burnish' || stage === 'done' || activeSeamIdx > 1
                  ? 'fill-[#EFECE6] dark:fill-[#131B24]'
                  : 'fill-[#162036]'
              }
              stroke="#9C6631"
              strokeWidth={stage === 'burnish' || stage === 'done' ? '2' : '1.4'}
              strokeDasharray={stage === 'shape' ? '4 3' : undefined}
            />
            <path
              d="M 244 80 Q 282 64 320 86 Q 316 102 282 104 Q 246 106 244 80 Z"
              className={
                stage === 'burnish' || stage === 'done' || activeSeamIdx > 2
                  ? 'fill-[#EFECE6] dark:fill-[#131B24]'
                  : 'fill-[#162036]'
              }
              stroke="#9C6631"
              strokeWidth={stage === 'burnish' || stage === 'done' ? '2' : '1.4'}
              strokeDasharray={stage === 'shape' ? '4 3' : undefined}
            />

            {/* Wooden Al-Saif Center Bridge */}
            {stage === 'shape' && allPinsLocked && !saifPlaced && (
              <rect
                x="202"
                y="34"
                width="16"
                height="120"
                rx="6"
                fill="none"
                stroke="#D4A36A"
                strokeWidth="2"
                strokeDasharray="5 3"
              />
            )}
            {(saifPlaced || stage !== 'shape') && (
              <g>
                <rect x="203" y="32" width="14" height="122" rx="6" fill="#6E4726" stroke="#D4A36A" strokeWidth="1.6" />
                <line x1="210" y1="42" x2="210" y2="144" stroke="#D4A36A" strokeWidth="1.4" strokeDasharray="4 4" />
              </g>
            )}

            {/* Temple Shubuq Cords */}
            {stage === 'shape' && allPinsLocked && !leftCordPlaced && (
              <circle cx="76" cy="74" r="11" fill="none" stroke="#E2858D" strokeWidth="2" strokeDasharray="3 3" />
            )}
            {stage === 'shape' && allPinsLocked && !rightCordPlaced && (
              <circle cx="344" cy="74" r="11" fill="none" stroke="#E2858D" strokeWidth="2" strokeDasharray="3 3" />
            )}

            {(leftCordPlaced || stage !== 'shape') && (
              <g stroke="#7A1C24" strokeWidth="3.8" strokeLinecap="round" fill="none">
                <path d="M 76 74 C 46 98, 38 136, 56 164" />
                <circle cx="76" cy="74" r="4" fill="#D4A36A" stroke="#7A1C24" strokeWidth="1.5" />
                <circle cx="56" cy="164" r="4" fill="#7A1C24" />
              </g>
            )}
            {(rightCordPlaced || stage !== 'shape') && (
              <g stroke="#7A1C24" strokeWidth="3.8" strokeLinecap="round" fill="none">
                <path d="M 344 74 C 374 98, 382 136, 364 164" />
                <circle cx="344" cy="74" r="4" fill="#D4A36A" stroke="#7A1C24" strokeWidth="1.5" />
                <circle cx="364" cy="164" r="4" fill="#7A1C24" />
              </g>
            )}

            {/* Stage 1 Draggable Contour Pins */}
            {stage === 'shape' &&
              CONTOUR_PINS.map((pin) => {
                const pos = pinPositions[pin.id];
                const locked = lockedPins[pin.id];
                const isDragging = activePinId === pin.id;
                return (
                  <g key={pin.id}>
                    {!locked && (
                      <circle
                        cx={pin.target.x}
                        cy={pin.target.y}
                        r="10"
                        fill="#D4A36A"
                        fillOpacity="0.16"
                        stroke="#D4A36A"
                        strokeWidth="1.8"
                        strokeDasharray="3 3"
                      />
                    )}
                    <g
                      onPointerDown={(e) => {
                        if (locked) return;
                        e.stopPropagation();
                        (e.currentTarget as SVGGElement).setPointerCapture?.(e.pointerId);
                        svgRef.current?.setPointerCapture?.(e.pointerId);
                        onPlayClick();
                        setActivePinId(pin.id);
                      }}
                      className={locked ? 'cursor-default' : 'cursor-grab active:cursor-grabbing'}
                    >
                      {/* Large invisible touch hit-target >= 40px equivalent */}
                      <circle cx={pos.x} cy={pos.y} r="18" fill="transparent" />
                      <circle
                        cx={pos.x}
                        cy={pos.y}
                        r={isDragging ? 9 : 7.5}
                        fill={locked ? '#1E4632' : isDragging ? '#D4A36A' : '#7A1C24'}
                        stroke="#FAF9F6"
                        strokeWidth="2"
                      />
                    </g>
                  </g>
                );
              })}

            {/* Stage 1 Bottom Tool Tray inside SVG when pins locked */}
            {stage === 'shape' && allPinsLocked && (
              <g>
                <rect x="40" y="174" width="340" height="36" rx="10" className="fill-[#FFFFFF]/90 dark:fill-[#0B1117]/90 stroke-[#D6CFC4] dark:stroke-[#24313F]" strokeWidth="1.2" />
                {!saifPlaced && (
                  <g
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      svgRef.current?.setPointerCapture?.(e.pointerId);
                      onPlayClick();
                      setDraggingTool('saif');
                      setToolDragPos(clientToSvgPoint(svgRef.current, e.clientX, e.clientY, VB_W, VB_H));
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect x="52" y="180" width="106" height="24" rx="6" fill="#6E4726" stroke="#D4A36A" strokeWidth="1.4" />
                    <text x="105" y="196" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#FAF9F6">
                      {lang === 'ar' ? 'اسحب عود السيف' : 'Drag Al-Saif'}
                    </text>
                  </g>
                )}
                {!leftCordPlaced && (
                  <g
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      svgRef.current?.setPointerCapture?.(e.pointerId);
                      onPlayClick();
                      setDraggingTool('leftCord');
                      setToolDragPos(clientToSvgPoint(svgRef.current, e.clientX, e.clientY, VB_W, VB_H));
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect x="166" y="180" width="98" height="24" rx="6" fill="#7A1C24" stroke="#E2858D" strokeWidth="1.2" />
                    <text x="215" y="196" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#FAF9F6">
                      {lang === 'ar' ? 'شبق يسار' : 'Left Shubuq'}
                    </text>
                  </g>
                )}
                {!rightCordPlaced && (
                  <g
                    onPointerDown={(e) => {
                      e.stopPropagation();
                      svgRef.current?.setPointerCapture?.(e.pointerId);
                      onPlayClick();
                      setDraggingTool('rightCord');
                      setToolDragPos(clientToSvgPoint(svgRef.current, e.clientX, e.clientY, VB_W, VB_H));
                    }}
                    className="cursor-grab active:cursor-grabbing"
                  >
                    <rect x="272" y="180" width="98" height="24" rx="6" fill="#7A1C24" stroke="#E2858D" strokeWidth="1.2" />
                    <text x="321" y="196" textAnchor="middle" fontSize="9.5" fontWeight="bold" fill="#FAF9F6">
                      {lang === 'ar' ? 'شبق يمين' : 'Right Shubuq'}
                    </text>
                  </g>
                )}
              </g>
            )}

            {/* Floating Dragged Fitting Preview */}
            {stage === 'shape' && draggingTool && toolDragPos && (
              <g pointerEvents="none">
                {draggingTool === 'saif' ? (
                  <rect
                    x={toolDragPos.x - 7}
                    y={toolDragPos.y - 45}
                    width="14"
                    height="90"
                    rx="5"
                    fill="#6E4726"
                    stroke="#D4A36A"
                    strokeWidth="2"
                    opacity="0.9"
                  />
                ) : (
                  <circle
                    cx={toolDragPos.x}
                    cy={toolDragPos.y}
                    r="9"
                    fill="#7A1C24"
                    stroke="#D4A36A"
                    strokeWidth="2"
                  />
                )}
              </g>
            )}

            {/* Stage 2: Completed Seams + Active Trace Checkpoints */}
            {stage === 'trace' && (
              <g>
                {SEAM_TRACKS.map((track, tIdx) => {
                  const isCompletedTrack = tIdx < activeSeamIdx;
                  const isCurrentTrack = tIdx === activeSeamIdx;
                  const fullPath =
                    track.points.map((p, i) => `${i === 0 ? 'M' : 'L'} ${p.x} ${p.y}`).join(' ') +
                    (track.closed ? ' Z' : '');

                  return (
                    <g key={track.id}>
                      <path
                        d={fullPath}
                        fill="none"
                        stroke={isCompletedTrack ? '#7CD4A6' : isCurrentTrack ? '#D4A36A' : '#9C6631'}
                        strokeOpacity={isCompletedTrack ? 0.95 : isCurrentTrack ? 0.55 : 0.22}
                        strokeWidth={isCompletedTrack ? 3 : 2}
                        strokeDasharray={isCompletedTrack ? undefined : '5 4'}
                      />
                    </g>
                  );
                })}

                {tracedPathD && (
                  <path
                    d={tracedPathD}
                    fill="none"
                    stroke="#7CD4A6"
                    strokeWidth="3.5"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                  />
                )}

                {activeTrack &&
                  activeTrack.points.map((pt, idx) => {
                    const done = idx < seamCheckpointIdx;
                    const current = idx === seamCheckpointIdx;
                    return (
                      <g
                        key={idx}
                        onPointerDown={(e) => {
                          if (!current) return;
                          e.stopPropagation();
                          svgRef.current?.setPointerCapture?.(e.pointerId);
                          onPlayClick();
                          setIsTracingPointer(true);
                          setTracePointerPos(pt);
                          setSeamCheckpointIdx(idx + 1);
                          if (idx + 1 >= activeTrack.points.length) {
                            onLoomTap(activeSeamIdx + 2);
                            if (activeSeamIdx + 1 >= SEAM_TRACKS.length) {
                              setIsTracingPointer(false);
                              setStage('burnish');
                            } else {
                              setActiveSeamIdx((s) => s + 1);
                              setSeamCheckpointIdx(0);
                              setIsTracingPointer(false);
                            }
                          }
                        }}
                        className={current ? 'cursor-pointer' : ''}
                      >
                        <circle cx={pt.x} cy={pt.y} r={current ? 18 : 6} fill="transparent" />
                        <circle
                          cx={pt.x}
                          cy={pt.y}
                          r={current ? 7 : done ? 3.5 : 3}
                          fill={done ? '#7CD4A6' : current ? '#D4A36A' : '#FAF9F6'}
                          fillOpacity={done || current ? 1 : 0.45}
                          stroke={current ? '#7A1C24' : 'none'}
                          strokeWidth="2"
                        />
                      </g>
                    );
                  })}

                {isTracingPointer && tracePointerPos && (
                  <circle
                    cx={tracePointerPos.x}
                    cy={tracePointerPos.y}
                    r="11"
                    fill="#D4A36A"
                    fillOpacity="0.35"
                    stroke="#FAF9F6"
                    strokeWidth="1.5"
                    pointerEvents="none"
                  />
                )}

                <text x="210" y="198" textAnchor="middle" fontSize="10.5" fontWeight="600" className="fill-[#57534E] dark:fill-[#9BA8B5]">
                  {lang === 'ar'
                    ? 'اضغط على النقطة الذهبية واسحب ببطء على طول الخط'
                    : 'Press the golden node and trace smoothly along the seam'}
                </text>
              </g>
            )}

            {/* Stage 3: Burnishing Interaction Surface + Cowrie Shell Tool */}
            {stage === 'burnish' && (
              <g
                onPointerDown={(e) => {
                  e.stopPropagation();
                  svgRef.current?.setPointerCapture?.(e.pointerId);
                  const pt = clientToSvgPoint(svgRef.current, e.clientX, e.clientY, VB_W, VB_H);
                  prevCowriePosRef.current = pt;
                  setCowriePos(pt);
                  setIsBurnishing(true);
                  onPlayClick();
                }}
              >
                <rect x="40" y="24" width="340" height="156" fill="transparent" />
                {/* Cowrie Shell Burnishing Tool */}
                <g transform={`translate(${cowriePos.x}, ${cowriePos.y}) rotate(-18)`} pointerEvents="none">
                  <ellipse
                    cx="0"
                    cy="0"
                    rx="15"
                    ry="10"
                    fill="#F4EDE0"
                    stroke="#9C6631"
                    strokeWidth="2"
                  />
                  <line x1="-9" y1="0" x2="9" y2="0" stroke="#7A4A18" strokeWidth="2" strokeLinecap="round" />
                  <path d="M-7 -3 L-5 0 M-3 -3 L-1 0 M1 -3 L3 0 M5 -3 L7 0" stroke="#9C6631" strokeWidth="1" />
                </g>
                <text x="210" y="198" textAnchor="middle" fontSize="10.5" fontWeight="600" className="fill-[#57534E] dark:fill-[#9BA8B5]">
                  {lang === 'ar'
                    ? 'اضغط وحرّك صدفة المحار ذهاباً وإياباً فوق جميع أجزاء البرقع'
                    : 'Press and rub the cowrie shell back & forth across all 6 indigo sections'}
                </text>
              </g>
            )}
          </svg>
        </div>

        {/* Accessible Stage Assist Controls + Live Zone Breakdown */}
        {stage === 'shape' && allPinsLocked && (
          <div className="flex flex-wrap items-center justify-center gap-2.5 pt-1">
            {!saifPlaced && (
              <button
                type="button"
                onClick={() => {
                  onLoomTap(4);
                  setSaifPlaced(true);
                }}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#9C6631] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
              >
                {lang === 'ar' ? 'تثبيت عود السيف في الوسط' : 'Seat Wooden Al-Saif Bridge'}
              </button>
            )}
            {!leftCordPlaced && (
              <button
                type="button"
                onClick={() => {
                  onLoomTap(2);
                  setLeftCordPlaced(true);
                }}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#7A1C24] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#7A1C24] dark:text-[#E2858D]"
              >
                {lang === 'ar' ? 'ربط الشبق الأيسر' : 'Knot Left Al-Shubuq Cord'}
              </button>
            )}
            {!rightCordPlaced && (
              <button
                type="button"
                onClick={() => {
                  onLoomTap(3);
                  setRightCordPlaced(true);
                }}
                className="min-h-[42px] px-3.5 py-2 rounded-xl border border-[#7A1C24] bg-[#FFFFFF] dark:bg-[#131B24] text-xs font-semibold text-[#7A1C24] dark:text-[#E2858D]"
              >
                {lang === 'ar' ? 'ربط الشبق الأيمن' : 'Knot Right Al-Shubuq Cord'}
              </button>
            )}
          </div>
        )}

        {stage === 'trace' && (
          <div className="space-y-2">
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {SEAM_TRACKS.map((track, idx) => {
                const done = idx < activeSeamIdx;
                const active = idx === activeSeamIdx;
                return (
                  <div
                    key={track.id}
                    className={`rounded-lg border px-3 py-2 text-xs font-semibold flex items-center justify-between gap-2 ${
                      done
                        ? 'border-[#1E4632]/40 bg-[#1E4632]/10 text-[#1E4632] dark:text-[#7CD4A6]'
                        : active
                          ? 'border-[#9C6631] bg-[#FFFFFF] dark:bg-[#131B24] text-[#1C1917] dark:text-[#EDEAE4]'
                          : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF]/60 dark:bg-[#131B24]/60 text-[#57534E] dark:text-[#9BA8B5]'
                    }`}
                  >
                    <span className="truncate">{lang === 'ar' ? track.labelAr : track.labelEn}</span>
                    {done ? (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    ) : (
                      <span className="tabular-nums text-[11px]">
                        {active ? `${seamCheckpointIdx}/${track.points.length}` : `0/${track.points.length}`}
                      </span>
                    )}
                  </div>
                );
              })}
            </div>
            {traceNotice && (
              <p className="text-xs font-medium text-[#7A1C24] dark:text-[#E2858D]" role="status">
                {traceNotice}
              </p>
            )}
          </div>
        )}

        {(stage === 'burnish' || stage === 'done') && (
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {BURNISH_ZONES.map((zone) => {
              const pct = Math.round(burnishProgress[zone.id] ?? 0);
              const polished = pct >= 100;
              return (
                <div
                  key={zone.id}
                  className={`rounded-lg border px-3 py-2 space-y-1.5 ${
                    polished
                      ? 'border-[#1E4632]/40 bg-[#1E4632]/10 dark:bg-[#266346]/20'
                      : 'border-[#E6E2DC] dark:border-[#24313F] bg-[#FFFFFF] dark:bg-[#131B24]'
                  }`}
                >
                  <div className="flex items-center justify-between text-xs font-semibold">
                    <span className="text-[#1C1917] dark:text-[#EDEAE4] truncate">
                      {lang === 'ar' ? zone.labelAr : zone.labelEn}
                    </span>
                    <span
                      className={`tabular-nums ${
                        polished ? 'text-[#1E4632] dark:text-[#7CD4A6]' : 'text-[#9C6631] dark:text-[#D4A36A]'
                      }`}
                    >
                      {pct}%
                    </span>
                  </div>
                  <div className="h-1.5 rounded-full bg-[#EFECE6] dark:bg-[#0B1117] overflow-hidden">
                    <div
                      className="h-full rounded-full transition-all duration-100"
                      style={{
                        width: `${pct}%`,
                        backgroundColor: polished ? '#1E4632' : '#9C6631',
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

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
              <span>{lang === 'ar' ? 'صقل برقع جديد' : 'Play Again'}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};
