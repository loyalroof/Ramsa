import React, { useCallback, useEffect, useRef, useState } from 'react';
import { Check, Play, RotateCcw, ShieldCheck, Sparkles, Timer } from 'lucide-react';
import { HeritageExplorerBadge } from '../SaduTrimDivider';
import type { CraftGameProps } from './gameUtils';

type ArcadeStatus = 'ready' | 'playing' | 'won' | 'timeout';

interface GearItemSpec {
  id: string;
  enTitle: string;
  arTitle: string;
  enSub: string;
  arSub: string;
  steps: {
    en: string;
    ar: string;
    icon: string;
  }[];
}

const GEAR_ITEMS: GearItemSpec[] = [
  {
    id: 'burqu',
    enTitle: 'Al-Burqu’ (Molded Leather Hood)',
    arTitle: 'البرقع الجلدي المتقن',
    enSub: 'Saddle-stitch supple desert leather & braid drawstrings',
    arSub: 'خياطة الجلد الطري وتضفير أربطة الشد الخلفية',
    steps: [
      { en: 'Mold Supple Leather Cheek', ar: 'تشكيل خدّي الجلد المعالج', icon: 'leather' },
      { en: 'Saddle-Stitch Eye Bridge', ar: 'خياطة جسر العيون بدرزة مزدوجة', icon: 'stitch' },
      { en: 'Braid Rawhide Drawstrings', ar: 'تضفير أربطة الشد الخلفية', icon: 'braid' },
    ],
  },
  {
    id: 'menqala',
    enTitle: 'Al-Menqala (Padded Arm Gauntlet)',
    arTitle: 'المنقلة (واقي الساعد المبطن)',
    enSub: 'Layer thick camel leather, weave wool bands & fasten brass buckles',
    arSub: 'تبطنين الجلد المقوى ونسج صوف الصدمات وتثبيت الإبزيم',
    steps: [
      { en: 'Layer Padded Leather Core', ar: 'تبطين طبقة الجلد السميك', icon: 'pad' },
      { en: 'Weave Protective Wool Bands', ar: 'نسج صفوف الصوف الماص للصدمات', icon: 'wool' },
      { en: 'Snap Antique Brass Buckle', ar: 'تثبيت إبزيم النحاس المحفور', icon: 'buckle' },
    ],
  },
  {
    id: 'sabooq',
    enTitle: 'Al-Sabooq & Mursil (Braided Swivel Straps)',
    arTitle: 'السبوق والمرسل النحاسي',
    enSub: 'Braid twin leather jesses & attach polished brass swivel ring',
    arSub: 'جدل حبال السبوق المزدوجة وتثبيت حلقة التدوير النحاسية',
    steps: [
      { en: 'Cut Tanned Leather Thongs', ar: 'قص سيور الجلد المدبوغ', icon: 'thongs' },
      { en: 'Braid 4-Strand Round Jess', ar: 'جدل حبال السبوق الرباعية', icon: 'braid' },
      { en: 'Lock Antique Brass Swivel', ar: 'قفل حلقة التدوير النحاسية الحرة', icon: 'swivel' },
    ],
  },
];

const ROUND_SECONDS = 50;

export const FalconryGearArcadeGame: React.FC<CraftGameProps> = ({
  craft,
  lang,
  onLoomTap,
  onPlayClick,
  onBadgeEarned,
}) => {
  const badgeAwardedRef = useRef(false);

  const [status, setStatus] = useState<ArcadeStatus>('ready');
  const [timeLeft, setTimeLeft] = useState(ROUND_SECONDS);
  const [currentGearIdx, setCurrentGearIdx] = useState(0);
  const [currentStepIdx, setCurrentStepIdx] = useState(0); // 0, 1, 2

  const [score, setScore] = useState(0);
  const [feedback, setFeedback] = useState<{ text: string; ok: boolean } | null>(null);

  const resetState = useCallback(
    (nextStatus: ArcadeStatus, silent = false) => {
      if (!silent) onPlayClick();
      badgeAwardedRef.current = false;
      setStatus(nextStatus);
      setTimeLeft(ROUND_SECONDS);
      setCurrentGearIdx(0);
      setCurrentStepIdx(0);
      setScore(0);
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

  // Handle Step Advance
  const handleFastenStep = useCallback(
    (stepNum: number) => {
      if (status !== 'playing') return;
      if (stepNum !== currentStepIdx) return;

      const activeGear = GEAR_ITEMS[currentGearIdx];
      const stepInfo = activeGear.steps[stepNum];
      const nextStep = currentStepIdx + 1;
      const pts = 110;
      setScore((s) => s + pts);
      onLoomTap(currentGearIdx * 3 + stepNum + 1);

      if (nextStep >= 3) {
        // Gear completed!
        const nextGear = currentGearIdx + 1;
        if (nextGear >= GEAR_ITEMS.length) {
          // All 3 gear items completed!
          const timeBonus = timeLeft * 15;
          setScore((s) => s + timeBonus + 250);
          setStatus('won');
          setFeedback({
            ok: true,
            text:
              lang === 'ar'
                ? `مبارك! اكتمل تجهيز عتاد الصقارة الجلدي التراثي بالكامل (+${timeBonus + 250} نقطة إضافية)!`
                : `Master Saddler Victory! All traditional falconry leather gear complete (+${timeBonus + 250} bonus)!`,
          });
          if (!badgeAwardedRef.current) {
            badgeAwardedRef.current = true;
            onBadgeEarned(craft.id);
          }
        } else {
          setCurrentGearIdx(nextGear);
          setCurrentStepIdx(0);
          setFeedback({
            ok: true,
            text:
              lang === 'ar'
                ? `اكتمل ${activeGear.arTitle}! انتقل الآن إلى صياغة ${GEAR_ITEMS[nextGear].arTitle}.`
                : `Finished ${activeGear.enTitle}! Now crafting ${GEAR_ITEMS[nextGear].enTitle}.`,
          });
        }
      } else {
        setCurrentStepIdx(nextStep);
        setFeedback({
          ok: true,
          text:
            lang === 'ar'
              ? `تم تثبيت ${stepInfo.ar}! تابع الخطوة التالية.`
              : `Fastened: ${stepInfo.en}! Proceed to next step.`,
        });
      }
    },
    [status, currentStepIdx, currentGearIdx, timeLeft, lang, onLoomTap, onBadgeEarned, craft.id]
  );

  const timerPct = Math.round((timeLeft / ROUND_SECONDS) * 100);
  const activeGear = GEAR_ITEMS[currentGearIdx] ?? GEAR_ITEMS[0];

  return (
    <div className="space-y-5">
      {/* Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
            {lang === 'ar'
              ? 'تحدي صياغة عتاد الصقارة · حياكة وتثبيت الجلود الطبيعية'
              : 'FALCONRY LEATHER GEAR ARCADE · SADDLERY & FASTENING'}
          </p>
          <h3 className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-1">
            {lang === 'ar' ? craft.gameTitleAr : craft.gameTitle}
          </h3>
          <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1 max-w-2xl">
            {lang === 'ar'
              ? 'اصنع وثبّت القطع الجلدية الثلاث (البرقع، المنقلة، والسبوق مع القفل النحاسي) على طاولة الصقار قبل انتهاء المؤقت! (صناعة يدوية جلدية خالصة).'
              : 'Craft, align, and fasten all 3 traditional leather gear items (Burqu’ hood, Menqala gauntlet, and Sabooq swivel straps) before the 50s timer expires!'}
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
              {lang === 'ar' ? 'القطعة الحالية:' : 'Craft Gear:'}{' '}
              <strong className="text-[#7A1C24] dark:text-[#E2858D]">
                {status === 'won' ? GEAR_ITEMS.length : currentGearIdx + 1}/{GEAR_ITEMS.length}
              </strong>
            </span>
            <span className="text-[#1C1917] dark:text-[#EDEAE4]">
              {lang === 'ar' ? 'الخطوة:' : 'Fasten Step:'}{' '}
              <strong className="text-[#1E4632] dark:text-[#7CD4A6]">
                {status === 'won' ? 3 : currentStepIdx + 1}/3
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
              {/* Distinctive Leather Gear Blueprint SVG (Zero live beings, strictly craft leather) */}
              <svg viewBox="0 0 240 120" className="w-48 h-24" aria-hidden="true">
                {/* Burqu hood on left */}
                <path
                  d="M48 24 L42 36 H54 Z"
                  fill="#9C6631"
                />
                <path
                  d="M24 84 C24 44, 38 32, 48 32 C58 32, 72 44, 72 84 Z"
                  fill="#6E3B23"
                  stroke="#4E2A1A"
                  strokeWidth="2"
                />
                <circle cx="36" cy="68" r="6" fill="#1C1917" stroke="#D4A36A" strokeWidth="1" />
                <circle cx="60" cy="68" r="6" fill="#1C1917" stroke="#D4A36A" strokeWidth="1" />
                {/* Menqala Gauntlet in middle */}
                <rect x="94" y="30" width="60" height="64" rx="14" fill="#DED8CE" stroke="#9C6631" strokeWidth="2" />
                <rect x="98" y="40" width="52" height="10" rx="3" fill="#7A1C24" />
                <rect x="98" y="56" width="52" height="10" rx="3" fill="#A64B2A" />
                <rect x="98" y="72" width="52" height="10" rx="3" fill="#1C1917" />
                {/* Swivel Brass Ring on right */}
                <circle cx="196" cy="50" r="14" fill="none" stroke="#D4A36A" strokeWidth="3" />
                <rect x="193" y="64" width="6" height="24" rx="3" fill="#9C6631" />
                <path d="M190 88 L184 104 M202 88 L208 104" stroke="#4E2A1A" strokeWidth="2.5" strokeLinecap="round" />
              </svg>

              <div className="space-y-1.5 max-w-md">
                <h4 className="font-editorial text-lg font-bold text-[#1C1917] dark:text-[#EDEAE4]">
                  {lang === 'ar' ? 'صنعة الجلود وأدوات الصقارة' : 'Bedouin Falconry Leather Saddlery'}
                </h4>
                <p className="text-sm font-medium text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar'
                    ? 'ركّب وثبّت القطع الثلاث قبل انتهاء الوقت: البرقع الجلدي المشكّل، المنقلة الصوفية السميكة لحماية الساعد، والسبوق المجدول مع قفل التدوير النحاسي.'
                    : 'Craft all 3 essential leather pieces before time runs out: molded Burqu’ hood, padded wool Menqala cuff, and braided Sabooq straps with brass swivel.'}
                </p>
              </div>

              <button
                type="button"
                onClick={() => resetState('playing')}
                className="min-h-[48px] px-6 py-2.5 rounded-xl bg-[#9C6631] dark:bg-[#D4A36A] text-white dark:text-[#0B1117] text-sm font-bold inline-flex items-center gap-2 hover:opacity-95"
              >
                <Play className="w-4 h-4 shrink-0" />
                <span>{lang === 'ar' ? 'ابدأ حياكة العتاد (٥٠ ثانية)' : 'Start Challenge (50s)'}</span>
              </button>
            </div>
          ) : (
            <div className="space-y-5">
              {/* Interactive Leather Craft Workbench SVG */}
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 flex flex-col items-center justify-center">
                <div className="w-full flex items-center justify-between text-xs font-bold text-[#9C6631] dark:text-[#D4A36A] mb-3">
                  <span>{lang === 'ar' ? activeGear.arTitle : activeGear.enTitle}</span>
                  <span className="tabular-nums">
                    {lang === 'ar' ? `الخطوة ${currentStepIdx + 1} من 3` : `Step ${currentStepIdx + 1} of 3`}
                  </span>
                </div>

                <svg
                  viewBox="0 0 320 170"
                  className="w-full max-w-md select-none touch-none"
                  role="img"
                  aria-label="Falconry leather gear craft workbench"
                >
                  {/* Bench wooden grain */}
                  <rect x="10" y="14" width="300" height="142" rx="10" fill="#FAF7F2" stroke="#E6E2DC" strokeWidth="1.5" />
                  <line x1="20" y1="42" x2="300" y2="42" stroke="#E6E2DC" strokeWidth="1" strokeDasharray="6 4" />
                  <line x1="20" y1="92" x2="300" y2="92" stroke="#E6E2DC" strokeWidth="1" strokeDasharray="6 4" />

                  {/* GEAR 1: BURQU' HOOD */}
                  {currentGearIdx === 0 && (
                    <g transform="translate(40, 10)">
                      {/* Top Crest Tuft */}
                      <path
                        d="M120 18 L114 34 H126 Z"
                        fill={currentStepIdx >= 1 ? '#D4A36A' : '#C8B8A2'}
                        stroke="#5E351A"
                        strokeWidth="1.5"
                      />
                      {/* Main Hood Dome */}
                      <path
                        d="M80 110 C80 50, 100 34, 120 34 C140 34, 160 50, 160 110 Z"
                        fill={currentStepIdx >= 1 ? '#6E3B23' : '#D2C3B0'}
                        stroke="#4E2A1A"
                        strokeWidth="2.5"
                      />
                      {/* Left and Right Eyepieces */}
                      <circle
                        cx="100"
                        cy="86"
                        r="11"
                        fill={currentStepIdx >= 1 ? '#1C1917' : '#B8A894'}
                        stroke="#D4A36A"
                        strokeWidth={currentStepIdx >= 1 ? '2' : '1'}
                      />
                      <circle
                        cx="140"
                        cy="86"
                        r="11"
                        fill={currentStepIdx >= 1 ? '#1C1917' : '#B8A894'}
                        stroke="#D4A36A"
                        strokeWidth={currentStepIdx >= 1 ? '2' : '1'}
                      />

                      {/* Saddle Stitch Bridge */}
                      {currentStepIdx >= 1 && (
                        <path
                          d="M92 68 C110 52, 130 52, 148 68"
                          fill="none"
                          stroke="#EDEAE4"
                          strokeWidth="2.8"
                          strokeDasharray="4 3"
                          strokeLinecap="round"
                        />
                      )}

                      {/* Lower Rim Collar Band */}
                      <rect
                        x="76"
                        y="108"
                        width="88"
                        height="12"
                        rx="4"
                        fill={currentStepIdx >= 1 ? '#7A1C24' : '#9E8F7C'}
                      />

                      {/* Braided Drawstring Braces */}
                      {currentStepIdx >= 2 && (
                        <g stroke="#1C1917" strokeWidth="3" strokeLinecap="round">
                          <path d="M86 120 L66 148 M90 120 L76 150" />
                          <path d="M154 120 L174 148 M150 120 L164 150" />
                          <circle cx="66" cy="148" r="3.5" fill="#D4A36A" />
                          <circle cx="174" cy="148" r="3.5" fill="#D4A36A" />
                        </g>
                      )}
                    </g>
                  )}

                  {/* GEAR 2: MENQALA GAUNTLET */}
                  {currentGearIdx === 1 && (
                    <g transform="translate(50, 15)">
                      {/* Padded Leather Gauntlet Base */}
                      <rect
                        x="50"
                        y="20"
                        width="120"
                        height="115"
                        rx="22"
                        fill={currentStepIdx >= 1 ? '#C8B294' : '#E8E2D7'}
                        stroke="#7A4B29"
                        strokeWidth="2.5"
                      />
                      {/* Padded wool grip stripes */}
                      {currentStepIdx >= 1 && (
                        <>
                          <rect x="58" y="32" width="104" height="22" rx="6" fill="#7A1C24" />
                          <rect x="58" y="62" width="104" height="22" rx="6" fill="#A64B2A" />
                          <rect x="58" y="92" width="104" height="22" rx="6" fill="#1C1917" />
                        </>
                      )}
                      {/* Snap Antique Brass Buckle */}
                      {currentStepIdx >= 2 && (
                        <g>
                          <rect x="42" y="65" width="22" height="18" rx="4" fill="#B88342" stroke="#5E3E14" strokeWidth="1.5" />
                          <circle cx="53" cy="74" r="3" fill="#EDEAE4" />
                          <rect x="156" y="65" width="22" height="18" rx="4" fill="#B88342" stroke="#5E3E14" strokeWidth="1.5" />
                          <circle cx="167" cy="74" r="3" fill="#EDEAE4" />
                        </g>
                      )}
                    </g>
                  )}

                  {/* GEAR 3: SABOOQ & SWIVEL */}
                  {currentGearIdx === 2 && (
                    <g transform="translate(60, 15)">
                      {/* Brass Swivel Ring at top */}
                      <circle
                        cx="100"
                        cy="36"
                        r="18"
                        fill="none"
                        stroke="#B88342"
                        strokeWidth={currentStepIdx >= 2 ? '4' : '2'}
                      />
                      <circle cx="100" cy="36" r="10" fill="none" stroke="#5E3E14" strokeWidth="1.5" />
                      {/* Rotating joint collar */}
                      <rect x="94" y="54" width="12" height="16" rx="3" fill="#B88342" stroke="#5E3E14" strokeWidth="1.5" />

                      {/* Twin Braided Leather Jesses */}
                      {currentStepIdx >= 1 && (
                        <g stroke="#6E3B23" strokeWidth="4" strokeLinecap="round">
                          <path d="M96 70 C84 95, 78 115, 68 140" />
                          <path d="M104 70 C116 95, 122 115, 132 140" />
                        </g>
                      )}
                      {/* Leather Fastening loops */}
                      {currentStepIdx >= 2 && (
                        <g>
                          <ellipse cx="68" cy="140" rx="8" ry="6" fill="none" stroke="#4E2A1A" strokeWidth="2.5" />
                          <ellipse cx="132" cy="140" rx="8" ry="6" fill="none" stroke="#4E2A1A" strokeWidth="2.5" />
                        </g>
                      )}
                    </g>
                  )}
                </svg>
              </div>

              {/* 3 Step Action Buttons */}
              <div className="space-y-2">
                <p className="text-xs font-bold text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'خطوات تثبيت وحياكة القطعة:' : 'Craft & Fasten Steps:'}
                </p>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                  {activeGear.steps.map((st, idx) => {
                    const isDone = idx < currentStepIdx;
                    const isCurrent = idx === currentStepIdx;
                    return (
                      <button
                        key={idx}
                        type="button"
                        disabled={!isCurrent}
                        onClick={() => handleFastenStep(idx)}
                        className={`min-h-[50px] px-3.5 py-2.5 rounded-xl border text-xs sm:text-sm font-semibold flex items-center justify-center gap-2 transition-all ${
                          isDone
                            ? 'bg-[#1E4632] dark:bg-[#266346] border-[#1E4632] text-white'
                            : isCurrent
                              ? 'bg-[#7A1C24] dark:bg-[#A33640] border-[#7A1C24] text-white ring-2 ring-[#7A1C24]/30 active:scale-[0.98] shadow-md animate-pulse'
                              : 'bg-[#FFFFFF] dark:bg-[#131B24] border-[#E6E2DC] dark:border-[#24313F] text-[#78716C] dark:text-[#64748B] opacity-50 cursor-not-allowed'
                        }`}
                      >
                        {isDone ? (
                          <Check className="w-4 h-4 shrink-0" />
                        ) : (
                          <Sparkles className="w-4 h-4 shrink-0" />
                        )}
                        <span>{lang === 'ar' ? st.ar : st.en}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Feedback text */}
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
                      ? 'مبارك! أتقنت صياغة عتاد الصقارة الجلدي'
                      : 'Master Falconry Saddler Victory!'
                    : lang === 'ar'
                      ? 'انتهى الوقت! أعد المحاولة'
                      : "Time's Up!"}
                </h4>
                <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
                  {status === 'won'
                    ? lang === 'ar'
                      ? 'أنجزت جميع قطع عتاد الصقارة الجلدية الأصيلة (البرقع، المنقلة، والسبوق المجدول) بدقة وسرعة متناهية.'
                      : 'You handcrafted and fastened all traditional falconry leather gear items before the clock ran out.'
                    : lang === 'ar'
                      ? 'الصبر ودقة الدرزات الجلدية سرّ نجاح الحرفي! اضغط على "العب مرة أخرى" لخوض الجولة من جديد.'
                      : 'Precision saddle stitching takes practice! Tap Play Again to craft another set.'}
                </p>
              </div>

              {status === 'won' && (
                <span className="inline-flex items-center gap-1.5 text-xs font-bold text-[#1E4632] dark:text-[#7CD4A6]">
                  <ShieldCheck className="w-4 h-4" />
                  <span>{lang === 'ar' ? 'سراج خبير معتمد' : 'Master Leather Artisan'}</span>
                </span>
              )}
            </div>

            {/* Score Stats */}
            <div className="grid grid-cols-3 gap-2.5 text-center">
              <div className="rounded-xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-3">
                <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar' ? 'القطع المكتملة' : 'Gear Items'}
                </p>
                <p className="text-base sm:text-lg font-bold tabular-nums text-[#7A1C24] dark:text-[#E2858D]">
                  {status === 'won' ? GEAR_ITEMS.length : currentGearIdx}/{GEAR_ITEMS.length}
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
