import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Hammer, Play, RotateCcw, ShieldCheck, Sparkles, Timer } from 'lucide-react';
import { HeritageExplorerBadge } from '../SaduTrimDivider';
import type { CraftGameProps } from './gameUtils';

type ArcadeStatus = 'ready' | 'playing' | 'won' | 'timeout';

interface StudPosition {
  id: number;
  cx: number;
  cy: number;
  label: string;
}

const STUD_POSITIONS: StudPosition[] = [
  // Upper Lid Border Row
  { id: 0, cx: 72, cy: 46, label: 'Lid Left' },
  { id: 1, cx: 124, cy: 46, label: 'Lid Mid-Left' },
  { id: 2, cx: 236, cy: 46, label: 'Lid Mid-Right' },
  { id: 3, cx: 288, cy: 46, label: 'Lid Right' },

  // Center Rosette Ring
  { id: 4, cx: 154, cy: 84, label: 'Center Left' },
  { id: 5, cx: 206, cy: 84, label: 'Center Right' },
  { id: 6, cx: 180, cy: 58, label: 'Center Top' },
  { id: 7, cx: 180, cy: 110, label: 'Center Bottom' },

  // Lower Base Corner Arch Studs
  { id: 8, cx: 72, cy: 128, label: 'Base Left' },
  { id: 9, cx: 114, cy: 128, label: 'Base Left-In' },
  { id: 10, cx: 246, cy: 128, label: 'Base Right-In' },
  { id: 11, cx: 288, cy: 128, label: 'Base Right' },
];

const TOTAL_STUDS = STUD_POSITIONS.length; // 12
const ROUND_SECONDS = 50;

export const AlMandoosChestArcadeGame: React.FC<CraftGameProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const badgeAwardedRef = useRef(false);

  const [status, setStatus] = useState<ArcadeStatus>('ready');
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);

  // Inlay and studding progression
  const [cornerBrackets, setCornerBrackets] = useState(false);
  const [centralLockHasp, setCentralLockHasp] = useState(false);
  const [hammeredStudIds, setHammeredStudIds] = useState<number[]>([]);

  const [score, setScore] = useState(0);
  const [lastHammerPos, setLastHammerPos] = useState<{ cx: number; cy: number } | null>(null);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const resetState = useCallback(
    (nextStatus: ArcadeStatus, silent = false) => {
      if (!silent) onPlayClick();
      badgeAwardedRef.current = false;
      setStatus(nextStatus);
      setTimeLeft(ROUND_SECONDS);
      setCornerBrackets(false);
      setCentralLockHasp(false);
      setHammeredStudIds([]);
      setScore(0);
      setLastHammerPos(null);
      setFeedback(null);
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
    }
  }, [status, timeLeft]);

  // Handle Corner Brackets Fit
  const handleFitCornerBrackets = useCallback(() => {
    if (status !== 'playing' || cornerBrackets) return;
    setCornerBrackets(true);
    setScore((s) => s + 120);
    onLoomTap(1);
    setFeedback({
      ok: true,
      text:
        lang === 'ar'
          ? 'تم تثبيت زوايا النحاس الهندسية المقواة! الآن ركّب قفل المندوس المركزي.'
          : 'Geometric brass corner brackets fitted! Now align the central hasp lock.',
    });
  }, [status, cornerBrackets, lang, onLoomTap]);

  // Handle Central Lock Hasp Fit
  const handleFitLockHasp = useCallback(() => {
    if (status !== 'playing' || !cornerBrackets || centralLockHasp) return;
    setCentralLockHasp(true);
    setScore((s) => s + 140);
    onLoomTap(2);
    setFeedback({
      ok: true,
      text:
        lang === 'ar'
          ? 'تم تثبيت القفل النحاسي التراثي! الآن دقّ المسامير القبابية الـ ١٢ في مواضعها الذهبية.'
          : 'Heritage brass lock plate secured! Now hammer all 12 domed brass studs.',
    });
  }, [status, cornerBrackets, centralLockHasp, lang, onLoomTap]);

  // Handle Hammering a Stud
  const handleHammerStud = useCallback(
    (studId?: number) => {
      if (status !== 'playing' || !centralLockHasp) return;
      if (hammeredStudIds.length >= TOTAL_STUDS) return;

      let targetId = studId;
      if (targetId === undefined || hammeredStudIds.includes(targetId)) {
        // Pick next unhammered stud
        const remaining = STUD_POSITIONS.filter((p) => !hammeredStudIds.includes(p.id));
        if (remaining.length === 0) return;
        targetId = remaining[0].id;
      }

      const nextHammered = [...hammeredStudIds, targetId];
      setHammeredStudIds(nextHammered);

      const targetPos = STUD_POSITIONS.find((p) => p.id === targetId);
      if (targetPos) {
        setLastHammerPos({ cx: targetPos.cx, cy: targetPos.cy });
      }

      const pts = 85;
      setScore((s) => s + pts);
      onLoomTap(nextHammered.length + 2);

      if (nextHammered.length >= TOTAL_STUDS) {
        // All studs hammered! Win!
        const timeBonus = timeLeft * 15;
        setScore((s) => s + timeBonus + 250);
        setStatus('won');
        setFeedback({
          ok: true,
          text:
            lang === 'ar'
              ? `اكتمل تزيين المندوس بالمسامير النحاسية القبابية (+${timeBonus + 250} نقطة إضافية)!`
              : `Mandoos Chest completely inlaid & studded (+${timeBonus + 250} bonus)!`,
        });
        if (!badgeAwardedRef.current) {
          badgeAwardedRef.current = true;
          onBadgeEarned(craft.id);
        }
      } else {
        setFeedback({
          ok: true,
          text:
            lang === 'ar'
              ? `دق مسمار نحاسي (${nextHammered.length}/${TOTAL_STUDS})!`
              : `Domed brass stud driven (${nextHammered.length}/${TOTAL_STUDS})!`,
        });
      }
    },
    [status, centralLockHasp, hammeredStudIds, timeLeft, lang, onLoomTap, onBadgeEarned, craft.id]
  );

  const timerPct = Math.round((timeLeft / ROUND_SECONDS) * 100);
  const studsDone = hammeredStudIds.length;

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar'
              ? 'تحدي نجارة وتطعيم المندوس · زخارف نحاسية ومسامير قبابية'
              : 'AL-MANDOOS CHEST ARCADE · BRASS INLAY & STUDDING'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1 max-w-2xl">
            {lang === 'ar'
              ? 'ثبّت الزوايا النحاسية والقفل المركزي، ثم دقّ ١٢ مسماراً قبابياً مذهباً على خشب الأرز قبل نفاد مؤقت الـ ٥٠ ثانية!'
              : 'Fit the brass corner brackets, mount the central hasp lock, and hammer all 12 domed brass studs into the cedar wood before the 50s timer expires!'}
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
              {lang === 'ar' ? 'الزخارف النحاسية:' : 'Inlay:'}{' '}
              <strong className="text-[#7A1C24] dark:text-[#E2858D]">
                {!cornerBrackets ? '0/2' : !centralLockHasp ? '1/2' : '2/2 ✓'}
              </strong>
            </span>
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'المسامير القبابية:' : 'Studs:'}{' '}
              <strong className="text-[#1E4632] dark:text-[#7CD4A6]">
                {studsDone}/{TOTAL_STUDS}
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
              <svg viewBox="0 0 200 120" className="w-44 h-28" aria-hidden="true">
                <rect x="30" y="24" width="140" height="74" rx="4" fill="#6E3B23" stroke="#4E2A1A" strokeWidth="2.5" />
                <line x1="30" y1="46" x2="170" y2="46" stroke="#4E2A1A" strokeWidth="2" />
                <rect x="30" y="44" width="140" height="7" fill="#B88342" />
                <rect x="90" y="38" width="20" height="28" rx="2" fill="#D4A36A" stroke="#5E3E14" strokeWidth="1.2" />
                <circle cx="50" cy="35" r="3.5" fill="#D4A36A" />
                <circle cx="150" cy="35" r="3.5" fill="#D4A36A" />
                <circle cx="50" cy="78" r="3.5" fill="#D4A36A" />
                <circle cx="150" cy="78" r="3.5" fill="#D4A36A" />
              </svg>

              <div className="space-y-1.5 max-w-md">
                <h4 className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                  {lang === 'ar' ? 'حرفة المندوس التراثي الأصيل' : 'Al-Mandoos Chest Artisan Challenge'}
                </h4>
                <p className="text-sm font-medium text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar'
                    ? 'رتّب صفائح النحاس المقوّاة، ثبّت قفل المندوس المركزي، واضغط على النقاط الذهبية لدق المسامير القبابية الـ ١٢ في خشب الأرز قبل انتهاء الـ ٥٠ ثانية!'
                    : 'Fit the brass brackets, mount the front lock plate, and tap the glowing targets to drive all 12 golden domed studs into the seasoned cedar wood!'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => resetState('playing')}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-sm font-bold inline-flex items-center gap-2 hover:opacity-95"
              >
                <Play className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'ابدأ تطعيم المندوس (٥٠ ثانية)' : 'Start Challenge (50s)'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Interactive Al-Mandoos Workbench SVG */}
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 flex flex-col items-center justify-center">
                <svg
                  viewBox="0 0 360 170"
                  className="w-full max-w-md select-none touch-none"
                  role="img"
                  aria-label="Carved Cedar Al-Mandoos chest workbench"
                >
                  <defs>
                    <linearGradient id="mandoosWoodGrad" x1="0%" y1="0%" x2="0%" y2="100%">
                      <stop offset="0%" stopColor="#7E4327" />
                      <stop offset="50%" stopColor="#6E3B23" />
                      <stop offset="100%" stopColor="#532B16" />
                    </linearGradient>
                    <radialGradient id="brassGlow" cx="50%" cy="50%" r="50%">
                      <stop offset="0%" stopColor="#FFF2D6" />
                      <stop offset="70%" stopColor="#D4A36A" />
                      <stop offset="100%" stopColor="#8A5A20" />
                    </radialGradient>
                  </defs>

                  {/* Chest carved feet */}
                  <rect x="64" y="142" width="26" height="14" rx="4" fill="#3D1E0E" stroke="#251208" strokeWidth="1.5" />
                  <rect x="270" y="142" width="26" height="14" rx="4" fill="#3D1E0E" stroke="#251208" strokeWidth="1.5" />

                  {/* Main Cedar Box Body & Lid */}
                  <rect
                    x="56"
                    y="32"
                    width="248"
                    height="114"
                    rx="6"
                    fill="url(#mandoosWoodGrad)"
                    stroke="#3D1E0E"
                    strokeWidth="2.5"
                  />
                  {/* Lid seam */}
                  <line x1="56" y1="58" x2="304" y2="58" stroke="#3D1E0E" strokeWidth="2.5" />

                  {/* Wood grain details */}
                  <line x1="68" y1="44" x2="292" y2="44" stroke="#4E2A1A" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="14 8" />
                  <line x1="68" y1="94" x2="292" y2="94" stroke="#4E2A1A" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="18 10" />
                  <line x1="68" y1="120" x2="292" y2="120" stroke="#4E2A1A" strokeOpacity="0.4" strokeWidth="1.2" strokeDasharray="12 6" />

                  {/* Geometric Brass Binding Strips across lid & corners */}
                  {cornerBrackets && (
                    <g>
                      {/* Horizontal brass band along lid rim */}
                      <rect x="56" y="55" width="248" height="8" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
                      {/* Corner reinforcement plates */}
                      <rect x="56" y="32" width="26" height="23" rx="2" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
                      <rect x="278" y="32" width="26" height="23" rx="2" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
                      <rect x="56" y="123" width="26" height="23" rx="2" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
                      <rect x="278" y="123" width="26" height="23" rx="2" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
                      {/* Twin vertical support brass battens */}
                      <rect x="116" y="63" width="12" height="83" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
                      <rect x="232" y="63" width="12" height="83" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
                    </g>
                  )}

                  {/* Central Floral Brass Hasp Plate (Qofl) */}
                  {centralLockHasp && (
                    <g>
                      <path
                        d="M166 40 H194 V88 C194 98, 166 98, 166 88 Z"
                        fill="#D4A36A"
                        stroke="#5E3E14"
                        strokeWidth="1.5"
                      />
                      <circle cx="180" cy="80" r="5" fill="#3D1E0E" />
                      <circle cx="180" cy="52" r="3.5" fill="#B88342" stroke="#5E3E14" strokeWidth="1" />
                    </g>
                  )}

                  {/* Domed Brass Stud Targets */}
                  {STUD_POSITIONS.map((pos) => {
                    const isHammered = hammeredStudIds.includes(pos.id);
                    const canHammer = centralLockHasp && !isHammered;

                    return (
                      <g
                        key={pos.id}
                        className={canHammer ? 'cursor-pointer' : ''}
                        onClick={() => {
                          if (canHammer) {
                            handleHammerStud(pos.id);
                          }
                        }}
                      >
                        {/* Glow halo when ready */}
                        {canHammer && (
                          <circle
                            cx={pos.cx}
                            cy={pos.cy}
                            r="11"
                            fill="#D4A36A"
                            fillOpacity="0.3"
                            className="animate-ping"
                          />
                        )}

                        {/* Outer stud socket ring */}
                        <circle
                          cx={pos.cx}
                          cy={pos.cy}
                          r={isHammered ? '6.5' : '5'}
                          fill={isHammered ? 'url(#brassGlow)' : '#532B16'}
                          stroke={isHammered ? '#5E3E14' : '#D4A36A'}
                          strokeWidth="1.5"
                          strokeOpacity={isHammered ? 1 : 0.6}
                        />

                        {/* Domed center highlight */}
                        {isHammered && (
                          <circle cx={pos.cx - 1.5} cy={pos.cy - 1.5} r="2" fill="#FFFFFF" fillOpacity="0.8" />
                        )}
                      </g>
                    );
                  })}

                  {/* Sparkle effect on recent hammer strike */}
                  {lastHammerPos && (
                    <circle
                      cx={lastHammerPos.cx}
                      cy={lastHammerPos.cy}
                      r="16"
                      fill="none"
                      stroke="#FFD700"
                      strokeWidth="2"
                      className="animate-ping"
                    />
                  )}
                </svg>

                <span className="text-xs font-semibold text-[#9C6631] dark:text-[#D4A36A] mt-2">
                  {!cornerBrackets
                    ? lang === 'ar'
                      ? 'الخطوة ١: ركّب زوايا وأشرطة النحاس الهندسية المقواة'
                      : 'Step 1: Fit the geometric brass corner & rim bands'
                    : !centralLockHasp
                      ? lang === 'ar'
                        ? 'الخطوة ٢: ثبّت قفل وحلقة المندوس المركزية'
                        : 'Step 2: Mount the central floral brass hasp lock'
                      : lang === 'ar'
                        ? 'الخطوة ٣: اضغط على الدوائر الذهبية أو زر المطرقة لدق المسامير'
                        : 'Step 3: Tap glowing brass sockets or click hammer button!'}
                </span>
              </div>

              {/* Action Controls */}
              <div className="flex flex-col items-center gap-3">
                {!cornerBrackets && (
                  <button
                    type="button"
                    onClick={handleFitCornerBrackets}
                    className="min-h-[50px] w-full max-w-md px-6 py-3 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] hover:opacity-95 shadow-sm"
                  >
                    <ShieldCheck className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'تثبيت الزوايا وأشرطة النحاس الهندسية'
                        : 'Fit Geometric Brass Reinforcement Bands'}
                    </span>
                  </button>
                )}

                {cornerBrackets && !centralLockHasp && (
                  <button
                    type="button"
                    onClick={handleFitLockHasp}
                    className="min-h-[50px] w-full max-w-md px-6 py-3 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] hover:opacity-95 shadow-sm"
                  >
                    <Sparkles className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? 'تثبيت قفل وحلقة المندوس التراثي (القفل المركزي)'
                        : 'Mount Central Floral Brass Lock Plate'}
                    </span>
                  </button>
                )}

                {centralLockHasp && studsDone < TOTAL_STUDS && (
                  <button
                    type="button"
                    onClick={() => handleHammerStud()}
                    className="min-h-[52px] w-full max-w-md px-6 py-3 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-bold flex items-center justify-center gap-2 active:scale-[0.98] hover:opacity-95 shadow-sm animate-pulse"
                  >
                    <Hammer className="w-4 h-4 shrink-0" />
                    <span>
                      {lang === 'ar'
                        ? `دقّ المسمار النحاسي القبابي (${studsDone}/${TOTAL_STUDS})`
                        : `Hammer Domed Brass Stud (${studsDone}/${TOTAL_STUDS})`}
                    </span>
                  </button>
                )}
              </div>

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
                      ? 'مبارك! أتقنت تطعيم وتثبيت مندوس العروس'
                      : 'Master Mandoos Inlay Victory!'
                    : lang === 'ar'
                      ? 'انتهى الوقت! حاول مجدداً'
                      : "Time's Up!"}
                </h4>
                <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
                  {status === 'won'
                    ? lang === 'ar'
                      ? 'نجحت في تثبيت الصفائح وقفل النحاس ودقّ جميع المسامير القبابية الـ ١٢ على خشب الأرز العطري بدقة متناهية.'
                      : 'You fitted the brass plates, locked the central hasp, and hammered all 12 domed brass studs into the aromatic cedar wood in time.'
                    : lang === 'ar'
                      ? 'تنسيق المسامير النحاسية بحاجة لسرعة ودقة! اضغط على "العب مرة أخرى" لتطعيم المندوس من جديد.'
                      : 'Domed brass studding requires swift rhythm! Tap Play Again to craft another heirloom chest.'}
                </p>
              </div>

              {status === 'won' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                  <Check className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'نجار مندوس خبير' : 'Master Mandoos Joiner'}</span>
                </span>
              )}
            </div>

            {/* Score Stats */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'المسامير المثبتة' : 'Studs Hammered'}
                </p>
                <p className="text-base sm:text-lg font-bold tabular-nums text-[#7A1C24] dark:text-[#E2858D]">
                  {studsDone}/{TOTAL_STUDS}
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
