import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Lock, Mail, Share2 } from 'lucide-react';
import { CRAFT_LIST, CRAFT_STORIES } from '../data/heritageData';
import { CRAFT_POSTCARD_PROVERBS } from '../data/craftProverbs';
import type { Lang } from '../i18n/translations';
import type { CraftId } from '../types';
import { renderFamilyPostcardCanvas } from '../utils/postcardCanvas';
import { CraftBadgeArtwork, SaduTrimDivider } from './SaduTrimDivider';

const NOTE_TIERS = [
  {
    rows: 5,
    maxHeightPx: 110,
    boxClass: 'h-[110px]',
    rowClass: 'h-[22px]',
    textClass: 'text-[12.5px] leading-[22px]',
  },
  {
    rows: 6,
    maxHeightPx: 108,
    boxClass: 'h-[108px]',
    rowClass: 'h-[18px]',
    textClass: 'text-[11px] leading-[18px]',
  },
  {
    rows: 7,
    maxHeightPx: 112,
    boxClass: 'h-[112px]',
    rowClass: 'h-[16px]',
    textClass: 'text-[10px] leading-[16px]',
  },
  {
    rows: 8,
    maxHeightPx: 112,
    boxClass: 'h-[112px]',
    rowClass: 'h-[14px]',
    textClass: 'text-[9px] leading-[14px]',
  },
  {
    rows: 9,
    maxHeightPx: 117,
    boxClass: 'h-[117px]',
    rowClass: 'h-[13px]',
    textClass: 'text-[8.5px] leading-[13px]',
  },
] as const;

const PostalAirmailTrim: React.FC = () => (
  <svg
    viewBox="0 0 600 6"
    preserveAspectRatio="none"
    className="w-full h-1.5 block select-none"
    aria-hidden="true"
  >
    {Array.from({ length: 24 }).map((_, i) => {
      const x = i * 26 - 6;
      const cls =
        i % 3 === 0
          ? 'fill-[#7A1C24] dark:fill-[#A33640]'
          : i % 3 === 1
            ? 'fill-[#1E4632] dark:fill-[#2E7D58]'
            : 'fill-[#9C6631] dark:fill-[#D4A36A]';
      return (
        <polygon
          key={i}
          points={`${x + 4},0 ${x + 18},0 ${x + 14},6 ${x},6`}
          className={cls}
        />
      );
    })}
  </svg>
);

const CircularPostmarkSvg: React.FC<{ lang: Lang }> = ({ lang }) => {
  const isAr = lang === 'ar';
  const circleCx = isAr ? 137 : 48;
  const wavePaths = isAr
    ? [
        'M97 30 Q 81 23, 65 30 T 33 30 T 3 30',
        'M95 42 Q 79 35, 63 42 T 31 42 T 3 42',
        'M95 54 Q 79 47, 63 54 T 31 54 T 3 54',
        'M97 66 Q 81 59, 65 66 T 33 66 T 3 66',
      ]
    : [
        'M88 30 Q 104 23, 120 30 T 152 30 T 182 30',
        'M90 42 Q 106 35, 122 42 T 154 42 T 182 42',
        'M90 54 Q 106 47, 122 54 T 154 54 T 182 54',
        'M88 66 Q 104 59, 120 66 T 152 66 T 182 66',
      ];

  return (
    <div className="pointer-events-none select-none flex items-center" aria-hidden="true">
      <svg
        viewBox="0 0 185 96"
        className="w-32 sm:w-40 h-auto text-[#7A1C24]/55 dark:text-[#D4A36A]/65"
        fill="none"
      >
        {/* Tilted Circular Cancellation Stamp */}
        <g transform={`translate(${circleCx} 48) rotate(${isAr ? 8 : -8})`}>
          <circle cx="0" cy="0" r="39" stroke="currentColor" strokeWidth="1.8" />
          <circle cx="0" cy="0" r="28" stroke="currentColor" strokeWidth="1" strokeDasharray="2.5 2" />
          <text
            x="0"
            y="-30"
            textAnchor="middle"
            fill="currentColor"
            fontSize="6.2"
            fontWeight="700"
            letterSpacing="0.5"
          >
            AL DHAFRA SOUQ
          </text>
          <text
            x="0"
            y="35"
            textAnchor="middle"
            fill="currentColor"
            fontSize="6.2"
            fontWeight="700"
            letterSpacing="0.5"
          >
            HERITAGE MAIL
          </text>
          <text
            x="0"
            y="-1"
            textAnchor="middle"
            fill="currentColor"
            fontSize="8"
            fontWeight="700"
          >
            {isAr ? 'ليوا · رمسة' : 'LIWA · RAMSA'}
          </text>
          <text
            x="0"
            y="11"
            textAnchor="middle"
            fill="currentColor"
            fontSize="7"
            fontWeight="600"
          >
            8 / 12
          </text>
        </g>

        {/* Wavy Postal Cancellation Lines Overlapping Stamp Edge */}
        {wavePaths.map((d, idx) => (
          <path
            key={idx}
            d={d}
            stroke="currentColor"
            strokeWidth="1.6"
            strokeLinecap="round"
          />
        ))}
      </svg>
    </div>
  );
};

interface FamilyHeritagePostcardStudioProps {
  lang: Lang;
  isNightMode: boolean;
  earnedBadgeIds: CraftId[];
  selectedCraftId: CraftId;
  onSelectCraftId: (craftId: CraftId) => void;
  onPlayClick: () => void;
}

export const FamilyHeritagePostcardStudio: React.FC<FamilyHeritagePostcardStudioProps> = ({
  lang,
  isNightMode,
  earnedBadgeIds,
  selectedCraftId,
  onSelectCraftId,
  onPlayClick,
}) => {
  const requiredCount = 8;
  const earnedCount = CRAFT_LIST.filter((c) => earnedBadgeIds.includes(c.id)).length;
  const isUnlocked = earnedCount >= requiredCount;
  const remainingCount = Math.max(0, requiredCount - earnedCount);
  const progressPct = Math.min(100, Math.round((earnedCount / requiredCount) * 100));

  const [proverbIdx, setProverbIdx] = useState(0);
  const [recipientName, setRecipientName] = useState('');
  const [senderName, setSenderName] = useState('');
  const [dedicationNote, setDedicationNote] = useState('');
  const [noteFitTier, setNoteFitTier] = useState(0);
  const [resizeTick, setResizeTick] = useState(0);

  const [generatingImg, setGeneratingImg] = useState(false);
  const [renderedImgUrl, setRenderedImgUrl] = useState<string | null>(null);
  const [downloadBlobUrl, setDownloadBlobUrl] = useState<string | null>(null);
  const [saveFeedback, setSaveFeedback] = useState<string | null>(null);
  const [shareToast, setShareToast] = useState<string | null>(null);

  const blobUrlRef = useRef<string | null>(null);
  const shareToastTimerRef = useRef<number | null>(null);
  const noteTextRef = useRef<HTMLParagraphElement | null>(null);
  const prevFitKeyRef = useRef('');

  useEffect(() => {
    setProverbIdx(0);
    setSaveFeedback(null);
    setRenderedImgUrl(null);
  }, [selectedCraftId]);

  useEffect(() => {
    const handleResize = () => {
      setResizeTick((prev) => prev + 1);
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useLayoutEffect(() => {
    if (!isUnlocked) return;
    const fitKey = `${dedicationNote}|${lang}|${selectedCraftId}|${resizeTick}`;
    if (prevFitKeyRef.current !== fitKey) {
      prevFitKeyRef.current = fitKey;
      if (noteFitTier !== 0) {
        setNoteFitTier(0);
        return;
      }
    }

    const el = noteTextRef.current;
    if (!el) return;
    const currentTier = NOTE_TIERS[noteFitTier];
    if (el.scrollHeight > currentTier.maxHeightPx + 1 && noteFitTier < NOTE_TIERS.length - 1) {
      setNoteFitTier((prev) => Math.min(prev + 1, NOTE_TIERS.length - 1));
    }
  }, [isUnlocked, dedicationNote, lang, selectedCraftId, resizeTick, noteFitTier]);

  useEffect(() => {
    return () => {
      if (blobUrlRef.current) {
        URL.revokeObjectURL(blobUrlRef.current);
      }
      if (shareToastTimerRef.current !== null) {
        window.clearTimeout(shareToastTimerRef.current);
      }
    };
  }, []);

  if (!isUnlocked) {
    return (
      <section
        id="family-postcard-studio-section"
        aria-labelledby="postcard-studio-locked-heading"
        className="print:hidden scroll-mt-20 rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden"
      >
        <div className="p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="w-12 h-12 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#9C6631] dark:text-[#D4A36A]" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                {lang === 'ar'
                  ? 'المستوى ٨ / ١٢ · استوديو البطاقة التراثية للعائلة'
                  : '8 / 12 MILESTONE · FAMILY HERITAGE POSTCARD STUDIO'}
              </p>
              <h2
                id="postcard-studio-locked-heading"
                className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]"
              >
                {lang === 'ar'
                  ? 'استوديو البطاقة التراثية للعائلة'
                  : 'Family Heritage Postcard Studio'}
              </h2>
              <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                {lang === 'ar'
                  ? `أكملت ${earnedCount} من أصل ${requiredCount} ورش تراثية. افتح ${remainingCount} أوسمة إضافية لإنشاء بطاقات رقمية مؤطرة بنقوش السدو مع حكم إماراتية لإهدائها لوالديك وأجدادك وعائلتك.`
                  : `You have completed ${earnedCount} of ${requiredCount} craft workshops. Unlock ${remainingCount} more ${
                      remainingCount === 1 ? 'badge' : 'badges'
                    } to design Al-Sadu framed family heritage postcards with authentic Emirati proverbs to save and share.`}
              </p>
            </div>
          </div>

          <div className="w-full md:w-64 space-y-2 shrink-0">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#57534E] dark:text-[#9BA8B5]">
                {lang === 'ar' ? 'التقدم نحو البطاقة' : 'Postcard Studio Progress'}
              </span>
              <span className="tabular-nums text-[#9C6631] dark:text-[#D4A36A]">
                {earnedCount} / {requiredCount}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#9C6631] dark:bg-[#D4A36A] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] tabular-nums">
              {lang === 'ar'
                ? `متبقي ${remainingCount} أوسمة لفتح استوديو البطاقات`
                : `${remainingCount} ${remainingCount === 1 ? 'milestone' : 'milestones'} remaining to unlock`}
            </p>
          </div>
        </div>
        <SaduTrimDivider compact />
      </section>
    );
  }

  const activeCraft = CRAFT_STORIES[selectedCraftId] || CRAFT_STORIES['al-sadu'];
  const proverbs = CRAFT_POSTCARD_PROVERBS[activeCraft.id] || CRAFT_POSTCARD_PROVERBS['al-sadu'];
  const activeProverb = proverbs[proverbIdx] || proverbs[0];

  const defaultRecipient = lang === 'ar' ? 'عائلتي الحبيبة' : 'Dearest Family';
  const defaultSender = lang === 'ar' ? 'مستكشف تراث الظفرة' : 'Al Dhafra Explorer';
  const defaultNote =
    lang === 'ar'
      ? 'أشارككم من قلب واحة ليوا والظفرة هذه التحية التراثية المحمّلة بالمحبة والتقدير.'
      : 'Sending warm wishes while exploring the living crafts and hospitality of Al Dhafra.';

  const resolvedRecipient = recipientName.trim() || defaultRecipient;
  const resolvedSender = senderName.trim() || defaultSender;
  const resolvedNote = dedicationNote.trim() || defaultNote;

  const craftTitle = lang === 'ar' ? activeCraft.arabicTitle : activeCraft.title;
  const craftSubtitle = lang === 'ar' ? activeCraft.shortLabelAr : activeCraft.shortLabel;
  const proverbText = lang === 'ar' ? activeProverb.ar : activeProverb.en;
  const activeNoteTier = NOTE_TIERS[noteFitTier];

  const showShareToast = (message: string) => {
    setShareToast(message);
    if (shareToastTimerRef.current !== null) {
      window.clearTimeout(shareToastTimerRef.current);
    }
    shareToastTimerRef.current = window.setTimeout(() => {
      setShareToast(null);
    }, 3500);
  };

  const buildPostcardImage = async () => {
    return renderFamilyPostcardCanvas({
      lang,
      isNightMode,
      craftId: activeCraft.id,
      craftTitle,
      craftSubtitle,
      proverbText,
      recipientName: resolvedRecipient,
      senderName: resolvedSender,
      dedicationNote: resolvedNote,
    });
  };

  const handleDownloadPostcard = async () => {
    onPlayClick();
    setGeneratingImg(true);
    setSaveFeedback(null);

    try {
      const { dataUrl, blob } = await buildPostcardImage();
      setRenderedImgUrl(dataUrl);

      const fileHref = blob ? URL.createObjectURL(blob) : dataUrl;
      if (blob) {
        if (blobUrlRef.current) {
          URL.revokeObjectURL(blobUrlRef.current);
        }
        blobUrlRef.current = fileHref;
        setDownloadBlobUrl(fileHref);
      } else {
        setDownloadBlobUrl(dataUrl);
      }

      try {
        const tempLink = document.createElement('a');
        tempLink.href = fileHref;
        tempLink.download = `Ramsa-Family-Postcard-${activeCraft.id}.png`;
        document.body.appendChild(tempLink);
        tempLink.click();
        document.body.removeChild(tempLink);
      } catch {
        // Sandboxed iframe may block automatic downloads; on-page image preview remains ready
      }

      setSaveFeedback(
        lang === 'ar'
          ? 'تم تجهيز البطاقة التراثية بدقة عالية! إذا حظرت نافذة المعاينة التنزيل التلقائي، يمكنك النقر بزر الماوس الأيمن أو الضغط مطولاً على الصورة أدناه لحفظها مباشرة.'
          : 'High-resolution postcard rendered! If preview framing blocks automatic downloads, right-click or long-press the postcard image below to save it directly.'
      );
    } catch {
      setSaveFeedback(
        lang === 'ar'
          ? 'تعذر إنشاء صورة البطاقة، يرجى المحاولة مرة أخرى.'
          : 'Could not render the postcard image. Please try again.'
      );
    } finally {
      setGeneratingImg(false);
    }
  };

  const handleSharePostcard = async () => {
    onPlayClick();
    const shareUrl = typeof window !== 'undefined' ? window.location.href : '';
    const greetingText =
      lang === 'ar'
        ? `بطاقة تراثية من منصة رمسة (${craftTitle})\nإلى: ${resolvedRecipient}\n«${proverbText}»\n${resolvedNote}\nمن: ${resolvedSender}${
            shareUrl ? `\n${shareUrl}` : ''
          }`
        : `Ramsa Family Heritage Postcard (${craftTitle})\nTo: ${resolvedRecipient}\n“${proverbText}”\n${resolvedNote}\nFrom: ${resolvedSender}${
            shareUrl ? `\n${shareUrl}` : ''
          }`;

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        let sharedWithFile = false;
        try {
          const { blob } = await buildPostcardImage();
          if (blob && typeof File === 'function') {
            const file = new File([blob], `Ramsa-Family-Postcard-${activeCraft.id}.png`, {
              type: 'image/png',
            });
            if (typeof navigator.canShare === 'function' && navigator.canShare({ files: [file] })) {
              await navigator.share({
                title:
                  lang === 'ar'
                    ? `بطاقة رمسة التراثية — ${craftTitle}`
                    : `Ramsa Family Postcard — ${craftTitle}`,
                text: greetingText,
                files: [file],
              });
              sharedWithFile = true;
            }
          }
        } catch {
          // Fallback to text + URL share below
        }

        if (!sharedWithFile) {
          await navigator.share({
            title:
              lang === 'ar'
                ? `بطاقة رمسة التراثية — ${craftTitle}`
                : `Ramsa Family Postcard — ${craftTitle}`,
            text: greetingText,
            ...(shareUrl ? { url: shareUrl } : {}),
          });
        }

        showShareToast(
          lang === 'ar' ? 'تمت مشاركة البطاقة التراثية بنجاح!' : 'Heritage postcard shared!'
        );
        return;
      } catch (err) {
        // If user cancelled native share sheet or browser blocked share in iframe, fall back to copy
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(greetingText);
      showShareToast(
        lang === 'ar'
          ? 'تم نسخ نص التهنئة والرابط — الصقه في واتساب أو رسائلك لإرساله!'
          : 'Greeting & link copied — paste it into WhatsApp or Messages to send!'
      );
    } catch {
      showShareToast(
        lang === 'ar'
          ? 'اضغط «حفظ / تنزيل البطاقة» لإرسال الصورة مباشرة إلى عائلتك.'
          : 'Use Download / Save Postcard below to save the image and send it to family.'
      );
    }
  };

  return (
    <section
      id="family-postcard-studio-section"
      aria-labelledby="postcard-studio-unlocked-heading"
      className="print:hidden scroll-mt-20 rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#9C6631]/45 dark:border-[#D4A36A]/50 overflow-hidden"
    >
      <div className="p-5 sm:p-7 space-y-6">
        {/* Studio Header */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
              {lang === 'ar'
                ? 'المستوى الثاني مفتوح · ٨ / ١٢ وسام رائد السوق'
                : 'TIER 2 UNLOCKED · 8 / 12 SOUQ & CRAFT PATHFINDER'}
            </p>
            <h2
              id="postcard-studio-unlocked-heading"
              className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]"
            >
              {lang === 'ar'
                ? 'استوديو البطاقة التراثية للعائلة'
                : 'Family Heritage Postcard Studio'}
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5] leading-relaxed max-w-2xl">
              {lang === 'ar'
                ? 'صمّم بطاقة بريدية تراثية أصيلة لحرفة من الظفرة مع حكمة إماراتية ورسالة شخصية لوالديك أو أجدادك أو عائلتك.'
                : 'Craft an authentic postal-style Al Dhafra heritage postcard pairing any craft with an Emirati proverb and your personal family note.'}
            </p>
          </div>

          <div className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6] shrink-0 self-start lg:self-auto">
            <Mail className="w-4 h-4 shrink-0" />
            <span>{craftSubtitle}</span>
          </div>
        </div>

        {/* Two-Column Studio Workspace: Postcard Preview on Left, Customization Controls on Right */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Left Column: Authentic 3:2 Physical Postal Postcard Preview & Actions */}
          <div className="lg:col-span-7 space-y-4">
            <article
              aria-label={
                lang === 'ar'
                  ? 'معاينة البطاقة البريدية التراثية للعائلة'
                  : 'Family Heritage Postcard Preview'
              }
              className="relative sm:aspect-[3/2] flex flex-col justify-between rounded-lg bg-[#FBF6EC] dark:bg-[#141C24] border border-[#9C6631]/35 dark:border-[#D4A36A]/35 shadow-[0_14px_34px_-12px_rgba(28,25,23,0.22),0_4px_10px_-4px_rgba(28,25,23,0.12)] dark:shadow-[0_18px_40px_-12px_rgba(0,0,0,0.65)] overflow-hidden"
            >
              {/* Subtle Top Airmail-Heritage Trim */}
              <div className="px-3 pt-1.5 shrink-0">
                <PostalAirmailTrim />
              </div>

              {/* Inner Perforated / Dashed Postcard Sheet + Corner Postal Mount Brackets */}
              <div className="relative flex-1 m-2 sm:m-3 border border-dashed border-[#9C6631]/40 dark:border-[#D4A36A]/35 rounded-sm px-3.5 py-3 sm:px-5 sm:py-4 flex flex-col justify-between gap-3">
                {/* Classic Corner Postal Mount Brackets */}
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 start-1.5 w-3 h-3 border-t-2 border-s-2 border-[#9C6631]/55 dark:border-[#D4A36A]/55"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1.5 end-1.5 w-3 h-3 border-t-2 border-e-2 border-[#9C6631]/55 dark:border-[#D4A36A]/55"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1.5 start-1.5 w-3 h-3 border-b-2 border-s-2 border-[#9C6631]/55 dark:border-[#D4A36A]/55"
                />
                <span
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-1.5 end-1.5 w-3 h-3 border-b-2 border-e-2 border-[#9C6631]/55 dark:border-[#D4A36A]/55"
                />

                {/* Top Center POSTCARD · بطاقة بريدية Header */}
                <div className="flex items-center justify-center gap-2.5 pt-0.5 shrink-0">
                  <span className="h-px w-8 sm:w-14 bg-[#9C6631]/35 dark:bg-[#D4A36A]/35" aria-hidden="true" />
                  <span className="text-[10px] sm:text-[11px] font-bold uppercase tracking-[0.22em] text-[#9C6631] dark:text-[#D4A36A] whitespace-nowrap">
                    POSTCARD · بطاقة بريدية
                  </span>
                  <span className="h-px w-8 sm:w-14 bg-[#9C6631]/35 dark:bg-[#D4A36A]/35" aria-hidden="true" />
                </div>

                {/* Split Two-Column Physical Postcard Body */}
                <div className="flex-1 grid grid-cols-1 sm:grid-cols-2 gap-4 sm:gap-0 items-stretch">
                  {/* LEFT HALF (START SIDE): Craft Header, Highlighted Proverb & Stationery Correspondence Lines */}
                  <div className="sm:pe-4 pb-3 sm:pb-0 border-b sm:border-b-0 sm:border-e border-[#9C6631]/30 dark:border-[#D4A36A]/30 flex flex-col justify-between gap-2.5 text-start">
                    <div className="space-y-2">
                      <div>
                        <h3 className="font-editorial text-base sm:text-lg font-bold text-[#7A1C24] dark:text-[#E2858D] leading-snug">
                          {craftTitle}
                        </h3>
                      </div>

                      {/* Highlighted Emirati Heritage Proverb */}
                      <div className="rounded-e-md bg-[#F3EBDC]/90 dark:bg-[#0D141C]/85 border-s-2 border-[#7A1C24] dark:border-[#D4A36A] px-2.5 py-2 space-y-0.5">
                        <p className="text-[9px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                          {lang === 'ar' ? 'حكمة وموروث إماراتي' : 'Emirati Heritage Proverb'}
                        </p>
                        <blockquote className="font-editorial italic text-xs font-semibold leading-snug text-[#1C1917] dark:text-[#EDEAE4]">
                          “{proverbText}”
                        </blockquote>
                      </div>
                    </div>

                    {/* Personal Message Aligned to Ruled Stationery Lines with Auto-Fit */}
                    <div className="relative pt-1">
                      <div className={`relative overflow-hidden ${activeNoteTier.boxClass}`}>
                        <div
                          aria-hidden="true"
                          className="pointer-events-none absolute inset-0 flex flex-col"
                        >
                          {Array.from({ length: activeNoteTier.rows }).map((_, idx) => (
                            <span
                              key={idx}
                              className={`block w-full shrink-0 border-b border-[#9C6631]/25 dark:border-[#D4A36A]/25 ${activeNoteTier.rowClass}`}
                            />
                          ))}
                        </div>
                        <p
                          ref={noteTextRef}
                          className={`relative z-10 text-[#1C1917]/95 dark:text-[#EDEAE4]/95 break-words ${activeNoteTier.textClass}`}
                        >
                          {resolvedNote}
                        </p>
                      </div>
                    </div>
                  </div>

                  {/* RIGHT HALF (END SIDE): Perforated Postage Stamp, Circular Postmark & Ruled Address Lines */}
                  <div className="sm:ps-4 flex flex-col justify-between gap-3">
                    {/* Top Row: Circular Ink Postmark + Wavy Cancellation Lines + Perforated Stamp */}
                    <div className="relative flex items-start justify-end gap-1 pt-0.5 min-h-[104px]">
                      {/* Slightly Tilted Circular Ink Postmark overlapping stamp edge */}
                      <div className="relative z-20 mt-1 shrink-0 -me-6">
                        <CircularPostmarkSvg lang={lang} />
                      </div>

                      {/* Perforated / Serrated Postage Stamp */}
                      <div className="relative z-10 shrink-0 rotate-1 p-1 bg-[#FFFFFF] dark:bg-[#1A2430] border-2 border-dotted border-[#9C6631]/70 dark:border-[#D4A36A]/70 shadow-xs">
                        <div className="border border-[#9C6631]/55 dark:border-[#D4A36A]/55 px-2 py-1.5 flex flex-col items-center gap-1 min-w-[82px]">
                          <CraftBadgeArtwork craftId={activeCraft.id} size={46} />
                          <span className="text-[8px] font-bold tracking-[0.12em] uppercase text-[#1C1917] dark:text-[#EDEAE4] whitespace-nowrap">
                            {lang === 'ar' ? 'الظفرة · الإمارات' : 'AL DHAFRA · UAE'}
                          </span>
                        </div>
                      </div>
                    </div>

                    {/* Bottom Ruled Postal Address Lines */}
                    <div className="space-y-2.5 text-start pt-1">
                      <div className="border-b border-[#9C6631]/40 dark:border-[#D4A36A]/40 pb-1">
                        <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-[#57534E] dark:text-[#9BA8B5]">
                          {lang === 'ar' ? 'إلى:' : 'TO:'}
                        </span>
                        <p className="font-editorial text-sm sm:text-base font-bold text-[#7A1C24] dark:text-[#E2858D] truncate">
                          {resolvedRecipient}
                        </p>
                      </div>

                      <div className="border-b border-[#9C6631]/40 dark:border-[#D4A36A]/40 pb-1">
                        <span className="block text-[9px] font-bold uppercase tracking-[0.16em] text-[#57534E] dark:text-[#9BA8B5]">
                          {lang === 'ar' ? 'من:' : 'FROM:'}
                        </span>
                        <p className="font-editorial text-sm sm:text-base font-bold text-[#1E4632] dark:text-[#7CD4A6] truncate">
                          {resolvedSender}
                        </p>
                      </div>

                      <div className="border-b border-[#9C6631]/40 dark:border-[#D4A36A]/40 pb-1.5 flex items-center justify-end">
                        <span className="px-2 py-0.5 rounded bg-[#F3EBDC] dark:bg-[#0D141C] border border-[#9C6631]/50 dark:border-[#D4A36A]/50 text-[9px] font-bold uppercase tracking-[0.14em] text-[#9C6631] dark:text-[#D4A36A]">
                          {lang === 'ar' ? 'وسام رائد السوق · ٨ / ١٢' : 'SOUQ PATHFINDER · 8 / 12'}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Subtle Bottom Airmail-Heritage Trim */}
              <div className="px-3 pb-1.5 shrink-0">
                <PostalAirmailTrim />
              </div>
            </article>

            {/* Postcard Actions */}
            <div className="flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                disabled={generatingImg}
                onClick={handleDownloadPostcard}
                className="ramsa-btn-tactile min-h-[44px] flex-1 sm:flex-initial px-4 py-2 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-65 cursor-pointer"
              >
                <Download className="w-4 h-4 shrink-0" />
                <span>
                  {generatingImg
                    ? lang === 'ar'
                      ? 'جاري تجهيز البطاقة...'
                      : 'Rendering Postcard...'
                    : lang === 'ar'
                      ? 'تنزيل / حفظ البطاقة'
                      : 'Download / Save Postcard'}
                </span>
              </button>

              <button
                type="button"
                onClick={handleSharePostcard}
                className="ramsa-btn-tactile min-h-[44px] flex-1 sm:flex-initial px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A] inline-flex items-center justify-center gap-2 cursor-pointer"
              >
                <Share2 className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                <Copy className="w-3.5 h-3.5 text-[#57534E] dark:text-[#9BA8B5] shrink-0 hidden sm:inline" />
                <span>
                  {lang === 'ar' ? 'مشاركة / إرسال البطاقة' : 'Share / Send Postcard'}
                </span>
              </button>
            </div>

            {/* Copy / Share Toast Feedback */}
            {shareToast && (
              <div
                role="status"
                className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#1E4632]/40 dark:border-[#7CD4A6]/45 px-4 py-2.5 flex items-center gap-2 text-xs font-semibold text-[#1E4632] dark:text-[#7CD4A6]"
              >
                <Check className="w-4 h-4 shrink-0" />
                <span>{shareToast}</span>
              </div>
            )}

            {/* High-Resolution Canvas / Image Save Fallback Box */}
            {renderedImgUrl && (
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-3.5 space-y-2.5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
                  <p className="font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                    {saveFeedback}
                  </p>
                  {downloadBlobUrl && (
                    <a
                      href={downloadBlobUrl}
                      download={`Ramsa-Family-Postcard-${activeCraft.id}.png`}
                      className="ramsa-btn-tactile px-3.5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white font-semibold inline-flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
                    >
                      <Download className="w-3.5 h-3.5 shrink-0" />
                      <span>{lang === 'ar' ? 'حفظ الصورة (PNG)' : 'Save PNG Image'}</span>
                    </a>
                  )}
                </div>

                <div className="overflow-hidden rounded-lg border border-[#E6E2DC] dark:border-[#24313F]">
                  <img
                    src={renderedImgUrl}
                    alt={
                      lang === 'ar'
                        ? `بطاقة رمسة البريدية التراثية — ${craftTitle}`
                        : `Ramsa Family Heritage Postcard — ${craftTitle}`
                    }
                    className="w-full h-auto object-contain max-h-[340px]"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Right Column: Customization Controls */}
          <div className="lg:col-span-5 space-y-4">
            {/* 1. Craft Selection */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
                {lang === 'ar' ? '١. اختر الحرفة التراثية' : '1. Choose Al Dhafra Craft'}
              </label>
              <div className="flex flex-wrap gap-1.5">
                {CRAFT_LIST.map((craft) => {
                  const isSelected = craft.id === activeCraft.id;
                  const isEarned = earnedBadgeIds.includes(craft.id);
                  return (
                    <button
                      key={craft.id}
                      type="button"
                      aria-pressed={isSelected}
                      onClick={() => {
                        onPlayClick();
                        onSelectCraftId(craft.id);
                      }}
                      className={`ramsa-btn-tactile min-h-[36px] px-2.5 py-1.5 rounded-lg border text-xs font-semibold inline-flex items-center gap-1 transition-colors cursor-pointer ${
                        isSelected
                          ? 'bg-[#7A1C24] dark:bg-[#A33640] text-white border-[#7A1C24] dark:border-[#A33640]'
                          : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#E6E2DC] dark:border-[#24313F] text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A]'
                      }`}
                    >
                      {isEarned && (
                        <Check
                          className={`w-3 h-3 shrink-0 ${
                            isSelected ? 'text-white' : 'text-[#1E4632] dark:text-[#7CD4A6]'
                          }`}
                        />
                      )}
                      <span className="font-amiri">
                        {lang === 'ar' ? craft.shortLabelAr : craft.shortLabel}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 2. Authentic Proverb / Reflection */}
            <div className="space-y-2">
              <label className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4]">
                {lang === 'ar'
                  ? '٢. اختر حكمة أو تأملًا إماراتياً للحرفة'
                  : '2. Select an Emirati Proverb / Reflection'}
              </label>
              <div className="space-y-2">
                {proverbs.map((item, idx) => {
                  const active = idx === proverbIdx;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() => {
                        onPlayClick();
                        setProverbIdx(idx);
                      }}
                      className={`w-full text-start p-3 rounded-xl border text-xs leading-relaxed transition-colors cursor-pointer ${
                        active
                          ? 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#9C6631] dark:border-[#D4A36A] text-[#1C1917] dark:text-[#EDEAE4] font-medium'
                          : 'bg-[#FAF9F6]/60 dark:bg-[#0B1117]/60 border-[#E6E2DC] dark:border-[#24313F] text-[#57534E] dark:text-[#9BA8B5] hover:border-[#9C6631]/60'
                      }`}
                    >
                      “{lang === 'ar' ? item.ar : item.en}”
                    </button>
                  );
                })}
              </div>
            </div>

            {/* 3. Recipient, Sender & Personal Dedication Note */}
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label
                    htmlFor="ramsa-postcard-recipient"
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
                  >
                    {lang === 'ar' ? 'إلى (المُهدى إليه)' : 'To (Recipient)'}
                  </label>
                  <input
                    id="ramsa-postcard-recipient"
                    type="text"
                    maxLength={48}
                    value={recipientName}
                    onChange={(e) => setRecipientName(e.target.value)}
                    placeholder={lang === 'ar' ? 'مثال: أمي / جدي الحبيب' : 'e.g. Grandma Mouza'}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#D4A36A]"
                  />
                </div>

                <div className="space-y-1">
                  <label
                    htmlFor="ramsa-postcard-sender"
                    className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
                  >
                    {lang === 'ar' ? 'من (المُرسِل)' : 'From (Sender)'}
                  </label>
                  <input
                    id="ramsa-postcard-sender"
                    type="text"
                    maxLength={48}
                    value={senderName}
                    onChange={(e) => setSenderName(e.target.value)}
                    placeholder={lang === 'ar' ? 'مثال: ليال / عبدالله' : 'e.g. Layal'}
                    className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#D4A36A]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <div className="flex items-center justify-between text-xs">
                  <label
                    htmlFor="ramsa-postcard-note"
                    className="font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
                  >
                    {lang === 'ar' ? 'رسالة إهداء قصيرة' : 'Personal Dedication Note'}
                  </label>
                  <span className="text-[11px] tabular-nums text-[#57534E] dark:text-[#9BA8B5]">
                    {dedicationNote.length}/180
                  </span>
                </div>
                <textarea
                  id="ramsa-postcard-note"
                  rows={3}
                  maxLength={180}
                  value={dedicationNote}
                  onChange={(e) => setDedicationNote(e.target.value)}
                  placeholder={defaultNote}
                  className="w-full px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-sm text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#D4A36A] resize-none"
                />
              </div>
            </div>
          </div>
        </div>
      </div>
      <SaduTrimDivider compact />
    </section>
  );
};
