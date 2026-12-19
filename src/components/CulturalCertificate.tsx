import React, { useEffect, useRef, useState } from 'react';
import { Check, Copy, Download, Image as ImageIcon, Lock, Printer, Share2 } from 'lucide-react';
import { CRAFT_LIST, REGIONAL_DESTINATIONS } from '../data/heritageData';
import type { Lang } from '../i18n/translations';
import { renderCulturalCertificateCanvas } from '../utils/certificateCanvas';
import {
  CERTIFICATE_NAME_MAX_LENGTH,
  normalizeCertificateDisplayName,
  resolveLockedCertificateName,
} from '../utils/localProgress';
import { SaduGeometricSeal, SaduTrimDivider, SaduVerticalBorder } from './SaduTrimDivider';

export interface VolunteeringCertificateMeta {
  volunteeringHours: number;
  ambassadorId: string;
  referenceId?: string;
}

interface CulturalCertificateProps {
  lang: Lang;
  isNightMode?: boolean;
  earnedCount: number;
  savedRouteIds: string[];
  savedDisplayName?: string;
  claimedAtIso?: string;
  isNameLocked: boolean;
  isCurrentNameSynced: boolean;
  hasConsent?: boolean;
  hideRegistryConsent?: boolean;
  volunteeringMeta?: VolunteeringCertificateMeta;
  onPlayClick: () => void;
  onSaveCertificate: (displayName: string, consentAgreed?: boolean) => Promise<void>;
}

const LayalSignatureSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 220 56"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    {/* Initial flowing L loop and base sweep */}
    <path
      d="M28 11 C22 22, 16 36, 15 43 C14 48, 22 46, 36 39 C44 35, 50 28, 53 26 C50 32, 47 39, 51 40 C55 41, 61 33, 66 28 C64 34, 62 41, 65 44 C67 46, 71 39, 76 30 C77 36, 80 39, 86 35 C92 31, 99 20, 102 12 C99 22, 95 34, 98 38 C101 41, 107 35, 112 31"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* K & B calligraphic initials and flourish */}
    <path
      d="M124 14 C122 23, 120 33, 119 41 M136 18 C131 23, 125 27, 121 29 C126 30, 130 35, 135 39 C139 35, 145 26, 149 17 C146 25, 144 34, 144 39 C149 32, 157 25, 162 27 C165 28, 160 34, 154 35 C161 36, 166 39, 161 42 C156 45, 146 42, 152 38 C159 34, 174 32, 188 30"
      strokeWidth="1.85"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Delicate calligraphic tail underline */}
    <path
      d="M22 48 C68 44, 126 42, 196 39"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeOpacity="0.65"
    />
  </svg>
);

const AbdullahSignatureSvg: React.FC<{ className?: string }> = ({ className = '' }) => (
  <svg
    viewBox="0 0 220 56"
    fill="none"
    className={className}
    aria-hidden="true"
  >
    {/* Sweeping A crest and connected cursive mid-stroke */}
    <path
      d="M20 43 C27 28, 35 15, 42 10 C45 19, 46 31, 47 41 M24 31 C34 28, 46 27, 56 26"
      strokeWidth="2.1"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Flowing rhythmic script body */}
    <path
      d="M58 14 C56 24, 54 35, 57 39 C60 42, 65 37, 68 31 C65 37, 67 41, 72 39 C77 37, 83 28, 86 15 C84 25, 82 35, 85 38 C89 41, 95 33, 100 14 C98 24, 96 34, 99 38 C103 41, 108 35, 113 31 C116 28, 119 35, 124 36 C128 36, 134 28, 138 14 C136 25, 135 34, 137 39"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Trailing K/B flourish */}
    <path
      d="M148 18 C146 26, 145 34, 145 40 M159 20 C154 25, 149 28, 146 30 C151 31, 155 36, 161 38 C168 39, 179 34, 194 29"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
    />
    {/* Crisp baseline pen stroke */}
    <path
      d="M34 46 C86 43, 142 42, 200 37"
      strokeWidth="1.2"
      strokeLinecap="round"
      strokeOpacity="0.65"
    />
  </svg>
);

export const CulturalCertificate: React.FC<CulturalCertificateProps> = ({
  lang,
  isNightMode,
  earnedCount,
  savedRouteIds,
  savedDisplayName,
  claimedAtIso,
  isNameLocked,
  isCurrentNameSynced,
  hasConsent,
  hideRegistryConsent = false,
  volunteeringMeta,
  onPlayClick,
  onSaveCertificate,
}) => {
  const isVolunteering = Boolean(volunteeringMeta);
  const volunteeringHours = volunteeringMeta?.volunteeringHours ?? 0;
  const totalMilestones = CRAFT_LIST.length;
  const isUnlocked = isVolunteering
    ? volunteeringHours > 0
    : earnedCount >= totalMilestones;
  const defaultExplorerName = isVolunteering
    ? lang === 'ar'
      ? 'سفير تراث الظفرة'
      : 'Al Dhafra Youth Ambassador'
    : lang === 'ar'
      ? 'مستكشف تراث الظفرة'
      : 'Al Dhafra Cultural Explorer';
  const fileBaseName = isVolunteering
    ? 'Ramsa-Volunteering-Certificate'
    : 'Ramsa-Heritage-Certificate';

  const [nameInput, setNameInput] = useState<string>(savedDisplayName || '');
  const [consentChecked, setConsentChecked] = useState<boolean>(() =>
    Boolean(hasConsent || isNameLocked || isCurrentNameSynced)
  );
  const [saving, setSaving] = useState(false);
  const [saveNotice, setSaveNotice] = useState<{
    type: 'warning' | 'success';
    text: string;
  } | null>(null);
  const [copyingPng, setCopyingPng] = useState(false);
  const [sharingCert, setSharingCert] = useState(false);
  const [copiedPng, setCopiedPng] = useState(false);
  const [shareToast, setShareToast] = useState<{
    tone: 'success' | 'info';
    text: string;
  } | null>(null);
  const [pngPreviewUrl, setPngPreviewUrl] = useState<string | null>(null);
  const [pngDownloadUrl, setPngDownloadUrl] = useState<string | null>(null);

  const sheetRef = useRef<HTMLElement | null>(null);
  const pngBlobUrlRef = useRef<string | null>(null);
  const shareToastTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);

  useEffect(() => {
    if (savedDisplayName && (isNameLocked || !nameInput)) {
      setNameInput(savedDisplayName);
    }
  }, [savedDisplayName, isNameLocked, nameInput]);

  useEffect(() => {
    if (isNameLocked || isCurrentNameSynced || hasConsent) {
      setConsentChecked(true);
    }
  }, [isNameLocked, isCurrentNameSynced, hasConsent]);

  useEffect(() => {
    setPngPreviewUrl(null);
  }, [nameInput, savedDisplayName, lang, isNightMode]);

  useEffect(() => {
    return () => {
      if (pngBlobUrlRef.current) {
        URL.revokeObjectURL(pngBlobUrlRef.current);
      }
      if (shareToastTimerRef.current !== null) {
        window.clearTimeout(shareToastTimerRef.current);
      }
      if (copiedTimerRef.current !== null) {
        window.clearTimeout(copiedTimerRef.current);
      }
    };
  }, []);

  const resolvedDisplayName = resolveLockedCertificateName({
    isLocked: isNameLocked,
    lockedName: savedDisplayName,
    candidateName: nameInput,
    fallback: defaultExplorerName,
  });
  const resolvedDateIso = claimedAtIso || new Date().toISOString();
  const formattedDate = (() => {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-AE' : 'en-GB', {
        year: 'numeric',
        month: 'long',
        day: 'numeric',
      }).format(new Date(resolvedDateIso));
    } catch {
      return resolvedDateIso.slice(0, 10);
    }
  })();

  const savedRouteTitles = REGIONAL_DESTINATIONS.filter((d) =>
    savedRouteIds.includes(d.id)
  ).map((d) => (lang === 'ar' ? d.arabicTitle : d.title));

  const remainingCount = Math.max(0, totalMilestones - earnedCount);
  const progressPct = Math.min(100, Math.round((earnedCount / totalMilestones) * 100));

  if (!isUnlocked) {
    return (
      <section
        id="heritage-certificate-section"
        aria-labelledby="certificate-locked-heading"
        className="print:hidden rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden"
      >
        <div className="p-5 sm:p-8 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-start gap-4 max-w-2xl">
            <div className="w-12 h-12 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] flex items-center justify-center shrink-0">
              <Lock className="w-5 h-5 text-[#7A1C24] dark:text-[#E2858D]" />
            </div>
            <div className="space-y-1.5">
              <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                {lang === 'ar'
                  ? 'المستوى ١٢ / ١٢ · شهادة مقفلة حاليًا'
                  : '12 / 12 MILESTONE · STRICTLY LOCKED UNTIL COMPLETION'}
              </p>
              <h2
                id="certificate-locked-heading"
                className="font-editorial text-xl sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]"
              >
                {lang === 'ar'
                  ? 'شهادة الاستكشاف الثقافي والتراثي'
                  : 'Certificate of Cultural & Heritage Exploration'}
              </h2>
              <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] leading-relaxed">
                {lang === 'ar'
                  ? `أكملت ${earnedCount} من أصل ${totalMilestones} ورش تراثية. أتمم الورش الـ ${remainingCount} المتبقية لفتح شهادتك المنسوجة بنقوش السدو وإضافتها إلى سجل رمسة.`
                  : `You have completed ${earnedCount} of ${totalMilestones} craft workshops. Finish the remaining ${remainingCount} ${
                      remainingCount === 1 ? 'workshop' : 'workshops'
                    } to unlock your Al-Sadu framed certificate and record your achievement.`}
              </p>
            </div>
          </div>

          <div className="w-full md:w-64 space-y-2 shrink-0">
            <div className="flex items-center justify-between text-xs font-semibold">
              <span className="text-[#57534E] dark:text-[#9BA8B5]">
                {lang === 'ar' ? 'التقدم نحو الشهادة' : 'Certificate Progress'}
              </span>
              <span className="tabular-nums text-[#7A1C24] dark:text-[#E2858D]">
                {earnedCount} / {totalMilestones}
              </span>
            </div>
            <div className="h-2.5 w-full rounded-full bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden">
              <div
                className="h-full rounded-full bg-[#7A1C24] dark:bg-[#C95E68] transition-all duration-500"
                style={{ width: `${progressPct}%` }}
              />
            </div>
            <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] tabular-nums">
              {lang === 'ar'
                ? `متبقٍ ${remainingCount} أوسمة لفتح الشهادة`
                : `${remainingCount} ${remainingCount === 1 ? 'milestone' : 'milestones'} remaining to unlock`}
            </p>
          </div>
        </div>
        <SaduTrimDivider compact />
      </section>
    );
  }

  const alreadyLockedOrSynced =
    isNameLocked ||
    (isCurrentNameSynced &&
      normalizeCertificateDisplayName(savedDisplayName, defaultExplorerName).toLowerCase() ===
        normalizeCertificateDisplayName(resolvedDisplayName, defaultExplorerName).toLowerCase());

  const handleSaveName = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    onPlayClick();
    setSaveNotice(null);
    if (alreadyLockedOrSynced) {
      setSaveNotice({
        type: 'success',
        text:
          lang === 'ar'
            ? 'تم تثبيت الاسم على الشهادة وحفظه بشكل دائم في السجل.'
            : 'Certificate name is permanently locked and recorded in the registry.',
      });
      return;
    }

    if (!consentChecked) {
      setSaveNotice({
        type: 'warning',
        text:
          lang === 'ar'
            ? 'يرجى تحديد خانة الموافقة لإظهار اسمك في قسم الحاصلين على الشهادات في رؤى رمسة.'
            : 'Please check the box to agree to displaying your name in the Certificate Recipients section on Ramsa Insights.',
      });
      return;
    }

    setSaving(true);
    try {
      await onSaveCertificate(resolvedDisplayName, true);
      setSaveNotice({
        type: 'success',
        text:
          lang === 'ar'
            ? 'تم تثبيت الاسم وحفظ الشهادة بنجاح في سجل الحاصلين على الشهادات.'
            : 'Certificate name locked and saved to the Ramsa Certificate Recipients registry.',
      });
    } finally {
      setSaving(false);
    }
  };

  const [printingPdf, setPrintingPdf] = useState(false);
  const [pdfDownloadUrl, setPdfDownloadUrl] = useState<string | null>(null);
  const [pdfStatusMessage, setPdfStatusMessage] = useState<string | null>(null);

  const [certificatePreviewImg, setCertificatePreviewImg] = useState<string | null>(null);

  const handlePrintCertificate = async () => {
    onPlayClick();
    if (!alreadyLockedOrSynced) {
      if (consentChecked) {
        await onSaveCertificate(resolvedDisplayName, true);
      } else {
        await onSaveCertificate(resolvedDisplayName, false);
      }
    }

    const sheetEl =
      sheetRef.current ??
      (document.querySelector('.ramsa-certificate-print-sheet') as HTMLElement | null);
    if (!sheetEl) {
      window.print();
      return;
    }

    setPrintingPdf(true);
    setPdfStatusMessage(lang === 'ar' ? 'جارٍ تجهيز وتصدير ملف PDF...' : 'Generating PDF certificate...');
    setPdfDownloadUrl(null);
    setCertificatePreviewImg(null);

    try {
      const html2canvas = (await import('html2canvas')).default;
      const { jsPDF } = await import('jspdf');

      const canvas = await html2canvas(sheetEl, {
        scale: 2,
        useCORS: true,
        backgroundColor: '#FAF9F6',
        logging: false,
      });

      const imgData = canvas.toDataURL('image/jpeg', 0.92);
      setCertificatePreviewImg(imgData);

      const pdf = new jsPDF({
        orientation: canvas.width > canvas.height ? 'landscape' : 'portrait',
        unit: 'mm',
        format: 'a4',
      });

      const pdfWidth = pdf.internal.pageSize.getWidth();
      const pdfHeight = pdf.internal.pageSize.getHeight();
      const imgWidth = canvas.width;
      const imgHeight = canvas.height;
      const ratio = Math.min(pdfWidth / imgWidth, pdfHeight / imgHeight);
      const finalW = imgWidth * ratio;
      const finalH = imgHeight * ratio;
      const marginX = (pdfWidth - finalW) / 2;
      const marginY = (pdfHeight - finalH) / 2;

      pdf.addImage(imgData, 'JPEG', marginX, marginY, finalW, finalH);

      const pdfBlob = pdf.output('blob');
      const blobUrl = URL.createObjectURL(pdfBlob);
      setPdfDownloadUrl(blobUrl);

      try {
        pdf.save(`${fileBaseName}.pdf`);
      } catch {
        // Sandboxed environment block catch
      }

      const tempLink = document.createElement('a');
      tempLink.href = blobUrl;
      tempLink.download = `${fileBaseName}.pdf`;
      document.body.appendChild(tempLink);
      tempLink.click();
      document.body.removeChild(tempLink);

      setPdfStatusMessage(
        lang === 'ar'
          ? 'تم إنشاء الشهادة بنجاح! نظرًا لأن المعاينة محاطة بنظام حماية (Sandbox)، يمكنك النقر بزر الماوس الأيمن (أو الضغط مطولًا) على معاينة الشهادة أدناه لحفظها كصورة أو استخدم زر التحميل المباشر.'
          : 'Certificate generated successfully! Because sandboxed previews block automatic file downloads, you can right-click or long-press the certificate preview image below to save it directly, or use the download link.'
      );
    } catch (err) {
      console.warn('PDF export fallback triggered:', err);
      setPdfStatusMessage(
        lang === 'ar'
          ? 'تعذر إنشاء ملف PDF تلقائيًا، جارٍ فتح نافذة الطباعة...'
          : 'Automatic PDF export blocked by sandbox; opening print preview...'
      );
      window.print();
    } finally {
      setPrintingPdf(false);
    }
  };

  const triggerShareToast = (tone: 'success' | 'info', text: string) => {
    setShareToast({ tone, text });
    if (shareToastTimerRef.current !== null) {
      window.clearTimeout(shareToastTimerRef.current);
    }
    shareToastTimerRef.current = window.setTimeout(() => {
      setShareToast(null);
    }, 5000);
  };

  const buildCertificateSummaryText = () => {
    if (isVolunteering) {
      const refLine = volunteeringMeta?.referenceId
        ? `\n${lang === 'ar' ? 'المرجع' : 'Reference'}: ${volunteeringMeta.referenceId}`
        : '';
      const idLine = volunteeringMeta?.ambassadorId
        ? `\n${lang === 'ar' ? 'رقم السفير' : 'Ambassador ID'}: ${volunteeringMeta.ambassadorId}`
        : '';
      return lang === 'ar'
        ? `شهادة التطوع التراثي المعتمدة — منصة رمسة (الظفرة)\nالمستفيد: ${resolvedDisplayName}\nساعات التطوع المعتمدة: ${volunteeringHours} ساعة تطوع${idLine}${refLine}\nالتاريخ: ${formattedDate}`
        : `Certificate of Verified Heritage Volunteering — Ramsa (Al Dhafra)\nRecipient: ${resolvedDisplayName}\nVerified Volunteering Hours: ${volunteeringHours} ${
            volunteeringHours === 1 ? 'Hour' : 'Hours'
          }${idLine}${refLine}\nDate: ${formattedDate}`;
    }

    const craftNames = CRAFT_LIST.map((c) =>
      lang === 'ar' ? c.shortLabelAr : c.shortLabel
    ).join(' · ');

    return lang === 'ar'
      ? `شهادة الاستكشاف الثقافي والتراثي — منصة رمسة (الظفرة)\nالمستكشف: ${resolvedDisplayName}\nالإنجاز: إتمام ١٢ / ١٢ من ورش الحرف التراثية في السوق التراثي الإماراتي\nالتاريخ: ${formattedDate}\nالحرف المستكشفة: ${craftNames}`
      : `Certificate of Cultural & Heritage Exploration — Ramsa (Al Dhafra)\nRecipient: ${resolvedDisplayName}\nAchievement: 12 / 12 Al Dhafra Traditional Souq Heritage Milestones Completed\nDate: ${formattedDate}\nExplored Traditions: ${craftNames}`;
  };

  const buildCertificatePng = async () => {
    const nightActive =
      typeof isNightMode === 'boolean'
        ? isNightMode
        : typeof document !== 'undefined' &&
          document.documentElement.classList.contains('dark');

    const craftLabels = CRAFT_LIST.map((c) =>
      lang === 'ar' ? c.shortLabelAr : c.shortLabel
    );

    const rendered = await renderCulturalCertificateCanvas({
      lang,
      isNightMode: nightActive,
      displayName: resolvedDisplayName,
      formattedDate,
      savedRouteCount: savedRouteTitles.length,
      craftLabels,
      mode: isVolunteering ? 'volunteering' : 'cultural',
      volunteeringHours: volunteeringMeta?.volunteeringHours,
      ambassadorId: volunteeringMeta?.ambassadorId,
      referenceId: volunteeringMeta?.referenceId,
    });

    if (rendered.blob) {
      const objectUrl = URL.createObjectURL(rendered.blob);
      if (pngBlobUrlRef.current) {
        URL.revokeObjectURL(pngBlobUrlRef.current);
      }
      pngBlobUrlRef.current = objectUrl;
      setPngDownloadUrl(objectUrl);
    } else {
      setPngDownloadUrl(rendered.dataUrl);
    }

    return rendered;
  };

  const fallbackCopySummaryWithPreview = async (
    summaryText: string,
    previewDataUrl?: string | null
  ) => {
    if (previewDataUrl) {
      setPngPreviewUrl(previewDataUrl);
    }

    let textCopied = false;
    try {
      if (typeof navigator !== 'undefined' && navigator.clipboard?.writeText) {
        await navigator.clipboard.writeText(summaryText);
        textCopied = true;
      }
    } catch {
      textCopied = false;
    }

    if (textCopied) {
      triggerShareToast(
        'info',
        lang === 'ar'
          ? 'نسخ الصور أو المشاركة المباشرة مقيد في نافذة المعاينة — تم نسخ ملخص الشهادة النصي، وصورة الشهادة (PNG) جاهزة للحفظ أدناه.'
          : 'Image clipboard or native share is restricted in this preview — certificate text summary copied instead, and your high-resolution PNG certificate is ready to save below.'
      );
    } else {
      triggerShareToast(
        'info',
        lang === 'ar'
          ? 'نسخ الحافظة محظور في هذا المتصفح — يمكنك تنزيل أو حفظ صورة الشهادة (PNG) مباشرة من المعاينة أدناه.'
          : 'Clipboard access is restricted here — use the direct PNG download or save the certificate image preview below.'
      );
    }
  };

  const handleCopyCertificatePng = async () => {
    onPlayClick();
    setCopyingPng(true);

    try {
      if (!alreadyLockedOrSynced) {
        await onSaveCertificate(resolvedDisplayName, consentChecked);
      }

      const summaryText = buildCertificateSummaryText();
      const { dataUrl, blob } = await buildCertificatePng();

      if (
        blob &&
        typeof ClipboardItem !== 'undefined' &&
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.write === 'function'
      ) {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ]);
          setCopiedPng(true);
          if (copiedTimerRef.current !== null) {
            window.clearTimeout(copiedTimerRef.current);
          }
          copiedTimerRef.current = window.setTimeout(() => setCopiedPng(false), 3000);
          setPngPreviewUrl(dataUrl);
          triggerShareToast(
            'success',
            lang === 'ar'
              ? 'تم نسخ صورة الشهادة (PNG) بدقة عالية إلى الحافظة!'
              : 'High-resolution Certificate PNG copied to clipboard!'
          );
          return;
        } catch {
          // ClipboardItem blocked in sandboxed iframe or unsupported MIME type — fall back cleanly
        }
      }

      await fallbackCopySummaryWithPreview(summaryText, dataUrl);
    } catch {
      const summaryText = buildCertificateSummaryText();
      await fallbackCopySummaryWithPreview(summaryText, null);
    } finally {
      setCopyingPng(false);
    }
  };

  const handleShareCertificate = async () => {
    onPlayClick();
    setSharingCert(true);

    try {
      if (!alreadyLockedOrSynced) {
        await onSaveCertificate(resolvedDisplayName, consentChecked);
      }

      const summaryText = buildCertificateSummaryText();
      const { dataUrl, blob } = await buildCertificatePng();
      const shareTitle = isVolunteering
        ? lang === 'ar'
          ? 'شهادة التطوع التراثي المعتمدة — رمسة'
          : 'Certificate of Verified Heritage Volunteering — Ramsa'
        : lang === 'ar'
          ? 'شهادة الاستكشاف الثقافي والتراثي — رمسة'
          : 'Certificate of Cultural & Heritage Exploration — Ramsa';

      if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
        try {
          if (blob && typeof File === 'function') {
            const pngFile = new File([blob], `${fileBaseName}.png`, {
              type: 'image/png',
            });
            if (
              typeof navigator.canShare === 'function' &&
              navigator.canShare({ files: [pngFile] })
            ) {
              await navigator.share({
                title: shareTitle,
                text: summaryText,
                files: [pngFile],
              });
              triggerShareToast(
                'success',
                lang === 'ar'
                  ? 'تمت مشاركة صورة الشهادة بنجاح!'
                  : 'Certificate PNG shared!'
              );
              return;
            }
          }
        } catch (err) {
          if (err instanceof Error && err.name === 'AbortError') {
            return;
          }
        }
      }

      // Desktop / iframe fallback: try copying PNG to clipboard first, otherwise copy text + show saveable PNG
      if (
        blob &&
        typeof ClipboardItem !== 'undefined' &&
        typeof navigator !== 'undefined' &&
        navigator.clipboard &&
        typeof navigator.clipboard.write === 'function'
      ) {
        try {
          await navigator.clipboard.write([
            new ClipboardItem({ 'image/png': blob }),
          ]);
          setCopiedPng(true);
          if (copiedTimerRef.current !== null) {
            window.clearTimeout(copiedTimerRef.current);
          }
          copiedTimerRef.current = window.setTimeout(() => setCopiedPng(false), 3000);
          setPngPreviewUrl(dataUrl);
          triggerShareToast(
            'success',
            lang === 'ar'
              ? 'تم نسخ صورة الشهادة (PNG) إلى الحافظة لمشاركتها مباشرة، كما يمكنك حفظها أدناه!'
              : 'Certificate PNG copied to clipboard for easy sharing, and previewed below!'
          );
          return;
        } catch {
          // Fall through to summary copy + PNG preview
        }
      }

      await fallbackCopySummaryWithPreview(summaryText, dataUrl);
    } catch {
      const summaryText = buildCertificateSummaryText();
      await fallbackCopySummaryWithPreview(summaryText, null);
    } finally {
      setSharingCert(false);
    }
  };

  return (
    <section
      id="heritage-certificate-section"
      aria-labelledby="certificate-unlocked-heading"
      className="space-y-4"
    >
      {/* Certificate Controls Bar (hidden when printing) */}
      <div className="print:hidden rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#1E4632]/40 dark:border-[#266346]/60 p-5 sm:p-6 space-y-4">
        <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
          <div className="space-y-1">
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#1E4632] dark:text-[#7CD4A6]">
              {isVolunteering
                ? lang === 'ar'
                  ? 'تم التحقق من ساعات التطوع · شهادة صادرة'
                  : 'VERIFIED VOLUNTEERING · CERTIFICATE ISSUED'
                : lang === 'ar'
                  ? 'تهانينا · اكتملت جميع الأوسمة ١٢ / ١٢'
                  : '12 / 12 MILESTONES COMPLETE · CERTIFICATE UNLOCKED'}
            </p>
            <h2
              id="certificate-unlocked-heading"
              className="font-editorial text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D]"
            >
              {isVolunteering
                ? lang === 'ar'
                  ? 'شهادة التطوع التراثي المعتمدة'
                  : 'Your Verified Volunteering Certificate'
                : lang === 'ar'
                  ? 'خصص شهادتك التراثية واطبعها'
                  : 'Personalize & Export Your Heritage Certificate'}
            </h2>
            <p className="text-xs sm:text-sm text-[#57534E] dark:text-[#9BA8B5]">
              {isVolunteering
                ? lang === 'ar'
                  ? 'تم إصدار شهادتك وتثبيت الاسم نهائيًا. يمكنك الطباعة أو حفظها بصيغة PDF أو نسخها ومشاركتها كصورة PNG.'
                  : 'Your certificate is issued with a permanently locked recipient name. Print as PDF, or copy and share as PNG.'
                : lang === 'ar'
                  ? 'أدخل اسمك كما تود ظهوره على شهادة الاستكشاف الثقافي والتراثي ثم احفظه أو اطبع الشهادة أو انسخها كصورة PNG.'
                  : 'Confirm your display name below, record your certificate in the community registry, print as PDF, or copy and share as PNG.'}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              disabled={printingPdf}
              onClick={handlePrintCertificate}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl bg-[#7A1C24] dark:bg-[#A33640] text-white text-xs sm:text-sm font-semibold inline-flex items-center gap-2 hover:opacity-95 disabled:opacity-65 cursor-pointer"
            >
              <Printer className="w-4 h-4 shrink-0" />
              <span>
                {printingPdf
                  ? lang === 'ar'
                    ? 'جارٍ تجهيز PDF...'
                    : 'Generating PDF...'
                  : lang === 'ar'
                    ? 'طباعة / حفظ PDF'
                    : 'Print / Save as PDF'}
              </span>
            </button>

            <button
              type="button"
              disabled={copyingPng || sharingCert}
              onClick={handleCopyCertificatePng}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A] disabled:opacity-65 inline-flex items-center gap-2 cursor-pointer"
            >
              {copiedPng ? (
                <>
                  <Check className="w-4 h-4 text-[#1E4632] dark:text-[#7CD4A6] shrink-0" />
                  <span>
                    {lang === 'ar' ? 'تم نسخ الشهادة PNG' : 'Certificate PNG Copied'}
                  </span>
                </>
              ) : (
                <>
                  <ImageIcon className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                  <Copy className="w-3.5 h-3.5 text-[#57534E] dark:text-[#9BA8B5] shrink-0 hidden sm:inline" />
                  <span>
                    {copyingPng
                      ? lang === 'ar'
                        ? 'جارٍ تجهيز PNG...'
                        : 'Rendering PNG...'
                      : lang === 'ar'
                        ? 'نسخ الشهادة PNG'
                        : 'Copy Certificate PNG'}
                  </span>
                </>
              )}
            </button>

            <button
              type="button"
              disabled={copyingPng || sharingCert}
              onClick={handleShareCertificate}
              className="ramsa-btn-tactile min-h-[44px] px-4 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#9C6631] dark:hover:border-[#D4A36A] disabled:opacity-65 inline-flex items-center gap-2 cursor-pointer"
            >
              <Share2 className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
              <span>
                {sharingCert
                  ? lang === 'ar'
                    ? 'جارٍ المشاركة...'
                    : 'Preparing Share...'
                  : lang === 'ar'
                    ? 'مشاركة الشهادة'
                    : 'Share Certificate'}
              </span>
            </button>
          </div>
        </div>

        <form
          onSubmit={handleSaveName}
          className="pt-3 border-t border-[#E6E2DC] dark:border-[#24313F] flex flex-col sm:flex-row sm:items-start gap-3"
        >
          <div className="flex-1 space-y-1.5">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <label
                htmlFor="ramsa-certificate-name"
                className="block text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4]"
              >
                {lang === 'ar' ? 'الاسم الظاهر على الشهادة' : 'Display Name on Certificate'}
              </label>
              {isNameLocked && (
                <span className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                  <Lock className="w-3 h-3 shrink-0" />
                  <span>{lang === 'ar' ? 'الاسم مثبّت نهائيًا' : 'Name Permanently Locked'}</span>
                </span>
              )}
            </div>
            <input
              id="ramsa-certificate-name"
              type="text"
              maxLength={CERTIFICATE_NAME_MAX_LENGTH}
              value={isNameLocked ? resolvedDisplayName : nameInput}
              readOnly={isNameLocked}
              disabled={isNameLocked || saving}
              onChange={(e) => {
                if (isNameLocked) return;
                setNameInput(e.target.value);
                setSaveNotice(null);
              }}
              placeholder={defaultExplorerName}
              className={`w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-sm font-medium text-[#1C1917] dark:text-[#EDEAE4] focus:outline-none focus:border-[#7A1C24] dark:focus:border-[#D4A36A] ${
                isNameLocked ? 'opacity-80 cursor-not-allowed bg-[#F4F1EA]/70 dark:bg-[#0B1117]/60' : ''
              }`}
            />
            <p className="text-[11px] sm:text-xs text-[#9C6631] dark:text-[#D4A36A] leading-relaxed">
              {isNameLocked
                ? lang === 'ar'
                  ? 'ملاحظة: تم تثبيت اسمك على الشهادة وحفظه بشكل دائم ولا يمكن تعديله مرة أخرى.'
                  : 'Note: Your certificate display name has been confirmed and permanently locked.'
                : lang === 'ar'
                  ? 'ملاحظة: يمكنك تعديل الاسم على الشهادة مرة واحدة فقط. يرجى التأكد من صحة الكتابة قبل التأكيد.'
                  : 'Note: You can set your certificate name only once—please verify spelling before confirming.'}
            </p>

            {/* Required Consent Checkbox for Ramsa Insights Certificate Recipients */}
            {!hideRegistryConsent && (
              <div className="pt-2 flex items-start gap-2.5">
                <input
                  id="ramsa-certificate-consent"
                  type="checkbox"
                  checked={isNameLocked || alreadyLockedOrSynced ? true : consentChecked}
                  disabled={isNameLocked || alreadyLockedOrSynced || saving}
                  onChange={(e) => {
                    if (isNameLocked || alreadyLockedOrSynced) return;
                    setConsentChecked(e.target.checked);
                    setSaveNotice(null);
                  }}
                  className="mt-0.5 h-4 w-4 rounded border-[#E6E2DC] dark:border-[#24313F] text-[#1E4632] focus:ring-[#1E4632] dark:focus:ring-[#7CD4A6] accent-[#1E4632] cursor-pointer shrink-0 disabled:cursor-not-allowed"
                />
                <label
                  htmlFor="ramsa-certificate-consent"
                  className={`text-xs leading-relaxed select-none ${
                    isNameLocked || alreadyLockedOrSynced
                      ? 'text-[#57534E] dark:text-[#9BA8B5] cursor-default'
                      : 'text-[#1C1917] dark:text-[#EDEAE4] cursor-pointer font-medium'
                  }`}
                >
                  {lang === 'ar'
                    ? 'أوافق على إظهار اسمي في قسم الحاصلين على الشهادات في رؤى رمسة.'
                    : 'I agree to have my display name featured in the Certificate Recipients section on Ramsa Insights.'}
                </label>
              </div>
            )}
          </div>

          <button
            type="submit"
            disabled={saving || isNameLocked}
            className="ramsa-btn-tactile min-h-[44px] sm:mt-6 px-5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 hover:opacity-95 disabled:opacity-65 disabled:cursor-not-allowed shrink-0"
          >
            {isNameLocked ? (
              <Lock className="w-4 h-4 shrink-0" />
            ) : alreadyLockedOrSynced ? (
              <Check className="w-4 h-4 shrink-0" />
            ) : null}
            <span>
              {saving
                ? lang === 'ar'
                  ? 'جارٍ الحفظ...'
                  : 'Recording...'
                : isNameLocked
                  ? lang === 'ar'
                    ? 'تم تثبيت الاسم وحفظه'
                    : 'Name Locked · Saved'
                  : alreadyLockedOrSynced
                    ? lang === 'ar'
                      ? 'محفوظ في السجل'
                      : 'Saved in Registry'
                    : lang === 'ar'
                      ? 'تأكيد وحفظ الشهادة'
                      : 'Claim & Save Certificate'}
            </span>
          </button>
        </form>

        {saveNotice && (
          <p
            className={`text-xs font-semibold ${
              saveNotice.type === 'warning'
                ? 'text-[#7A1C24] dark:text-[#E2858D]'
                : 'text-[#1E4632] dark:text-[#7CD4A6]'
            }`}
          >
            {saveNotice.text}
          </p>
        )}

        {shareToast && (
          <div
            role="status"
            className={`rounded-xl px-4 py-2.5 flex items-center gap-2 text-xs font-semibold border ${
              shareToast.tone === 'success'
                ? 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#1E4632]/40 dark:border-[#7CD4A6]/45 text-[#1E4632] dark:text-[#7CD4A6]'
                : 'bg-[#FAF9F6] dark:bg-[#0B1117] border-[#9C6631]/45 dark:border-[#D4A36A]/50 text-[#9C6631] dark:text-[#D4A36A]'
            }`}
          >
            <Check className="w-4 h-4 shrink-0" />
            <span>{shareToast.text}</span>
          </div>
        )}

        {pngPreviewUrl && (
          <div className="pt-3 border-t border-[#E6E2DC] dark:border-[#24313F] space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs">
              <p className="font-semibold text-[#1E4632] dark:text-[#7CD4A6]">
                {lang === 'ar'
                  ? 'صورة الشهادة عالية الدقة (PNG) — انقر بزر الماوس الأيمن أو اضغط مطولًا للحفظ، أو نزّل الملف مباشرة:'
                  : 'High-Resolution Certificate PNG — right-click or long-press image to save, or download directly:'}
              </p>
              {pngDownloadUrl && (
                <a
                  href={pngDownloadUrl}
                  download={`${fileBaseName}.png`}
                  className="ramsa-btn-tactile px-3.5 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white font-semibold inline-flex items-center gap-1.5 shrink-0 self-start sm:self-auto"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>{lang === 'ar' ? 'حفظ الصورة (PNG)' : 'Save PNG Image'}</span>
                </a>
              )}
            </div>

            <div className="overflow-hidden rounded-lg border border-[#E6E2DC] dark:border-[#24313F]">
              <img
                src={pngPreviewUrl}
                alt={
                  lang === 'ar'
                    ? 'معاينة شهادة رمسة بصيغة PNG'
                    : 'Ramsa Heritage Certificate PNG Preview'
                }
                className="w-full h-auto object-contain max-h-[360px]"
              />
            </div>
          </div>
        )}

        {pdfStatusMessage && (
          <div className="pt-3 border-t border-[#E6E2DC] dark:border-[#24313F] space-y-3">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-xs">
              <p className="font-semibold text-[#7A1C24] dark:text-[#E2858D]">{pdfStatusMessage}</p>
              {pdfDownloadUrl && (
                <a
                  href={pdfDownloadUrl}
                  download={`${fileBaseName}.pdf`}
                  className="ramsa-btn-tactile px-4 py-2 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white font-semibold inline-flex items-center gap-1.5 shrink-0"
                >
                  <span>{lang === 'ar' ? '⬇ تنزيل ملف PDF مباشرة' : '⬇ Direct PDF Download'}</span>
                </a>
              )}
            </div>

            {certificatePreviewImg && (
              <div className="rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] p-3 space-y-2">
                <p className="text-[11px] font-semibold text-[#57534E] dark:text-[#9BA8B5]">
                  {lang === 'ar'
                    ? 'معاينة الشهادة القابلة للحفظ (انقر بزر الماوس الأيمن أو اضغط مطولًا لحفظ الصورة):'
                    : 'Saveable Certificate Preview (Right-click or long-press image to save directly):'}
                </p>
                <div className="overflow-x-auto rounded-lg border border-[#E6E2DC] dark:border-[#24313F] bg-white">
                  <img
                    src={certificatePreviewImg}
                    alt={lang === 'ar' ? 'معاينة شهادة الاستكشاف التراثي' : 'Heritage Certificate Preview'}
                    className="w-full h-auto object-contain max-h-[360px]"
                  />
                </div>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Printable Certificate Sheet — Strictly Geometric Al-Sadu Framing & Typography (Zero Living Beings) */}
      <article
        ref={sheetRef}
        aria-label={
          isVolunteering
            ? lang === 'ar'
              ? 'شهادة التطوع التراثي المعتمدة'
              : 'Certificate of Verified Heritage Volunteering'
            : lang === 'ar'
              ? 'شهادة الاستكشاف الثقافي والتراثي'
              : 'Certificate of Cultural & Heritage Exploration'
        }
        className="ramsa-certificate-print-sheet relative rounded-2xl bg-[#FAF9F6] dark:bg-[#0E161E] border-2 border-[#9C6631]/55 dark:border-[#D4A36A]/55 overflow-hidden shadow-sm"
      >
        {/* Top Woven Al-Sadu Geometric Border */}
        <SaduTrimDivider animate={false} />

        {/* Middle Band with Left & Right Vertical Al-Sadu Weaving Borders */}
        <div className="flex items-stretch">
          <SaduVerticalBorder className="w-3.5 sm:w-5" />

          <div className="flex-1 min-w-0 p-5 sm:p-10 md:p-12">
            <div className="relative border border-[#9C6631]/40 dark:border-[#D4A36A]/40 p-5 sm:p-8 md:p-10 bg-[#FFFFFF]/80 dark:bg-[#131B24]/85 space-y-7">
              {/* Geometric Corner Diamond Ornaments */}
              <span
                aria-hidden="true"
                className="hidden sm:block absolute top-2.5 start-2.5 w-2.5 h-2.5 rotate-45 border border-[#7A1C24]/50 dark:border-[#D4A36A]/60"
              />
              <span
                aria-hidden="true"
                className="hidden sm:block absolute top-2.5 end-2.5 w-2.5 h-2.5 rotate-45 border border-[#7A1C24]/50 dark:border-[#D4A36A]/60"
              />
              <span
                aria-hidden="true"
                className="hidden sm:block absolute bottom-2.5 start-2.5 w-2.5 h-2.5 rotate-45 border border-[#7A1C24]/50 dark:border-[#D4A36A]/60"
              />
              <span
                aria-hidden="true"
                className="hidden sm:block absolute bottom-2.5 end-2.5 w-2.5 h-2.5 rotate-45 border border-[#7A1C24]/50 dark:border-[#D4A36A]/60"
              />

              {/* Certificate Header */}
              <div className="text-center space-y-2.5">
                <p className="text-[11px] sm:text-xs font-semibold uppercase tracking-[0.22em] text-[#9C6631] dark:text-[#D4A36A]">
                  {isVolunteering
                    ? lang === 'ar'
                      ? 'رمسة · برنامج سفراء الشباب والتطوع التراثي'
                      : 'RAMSA · YOUTH AMBASSADOR VOLUNTEERING PROGRAM'
                    : lang === 'ar'
                      ? 'رمسة · الاستكشاف الثقافي والتراثي في الظفرة'
                      : 'RAMSA · AL DHAFRA HERITAGE & SOUQ PLATFORM'}
                </p>
                <h3 className="font-editorial text-2xl sm:text-4xl font-bold text-[#7A1C24] dark:text-[#E2858D] leading-tight [text-wrap:balance]">
                  {isVolunteering
                    ? lang === 'ar'
                      ? 'شهادة التطوع التراثي المعتمدة'
                      : 'Certificate of Verified Heritage Volunteering'
                    : lang === 'ar'
                      ? 'شهادة الاستكشاف الثقافي والتراثي'
                      : 'Certificate of Cultural & Heritage Exploration'}
                </h3>
                <div className="w-28 h-[1px] mx-auto bg-[#9C6631]/45 dark:bg-[#D4A36A]/45" />
              </div>

              {/* Recipient Display Name & Recognition Copy */}
              <div className="text-center space-y-4 max-w-2xl mx-auto">
                <p className="text-xs sm:text-sm uppercase tracking-[0.16em] text-[#57534E] dark:text-[#9BA8B5]">
                  {isVolunteering
                    ? lang === 'ar'
                      ? 'تُمنح هذه الشهادة تقديرًا لإسهامات التطوع التراثي إلى'
                      : 'Presented in recognition of volunteering service to'
                    : lang === 'ar'
                      ? 'تُمنح هذه الشهادة تقديرًا لـ'
                      : 'Presented in recognition of cultural exploration to'}
                </p>

                <div className="py-2 border-b border-[#E6E2DC] dark:border-[#24313F]">
                  <p className="font-editorial text-3xl sm:text-4xl font-bold text-[#1C1917] dark:text-[#EDEAE4] [text-wrap:balance]">
                    {resolvedDisplayName}
                  </p>
                </div>

                <p className="text-sm sm:text-base leading-relaxed text-[#1C1917]/90 dark:text-[#EDEAE4]/90">
                  {isVolunteering
                    ? lang === 'ar'
                      ? `تقديرًا لإتمام ${volunteeringHours} ساعة تطوع معتمدة ضمن برنامج سفراء شباب رمسة، والمشاركة الفاعلة في صون التراث الحي لمنطقة الظفرة ودعم السوق التراثي الإماراتي ومجتمع الأسر المنتجة.`
                      : `for completing ${volunteeringHours} verified volunteering ${
                          volunteeringHours === 1 ? 'hour' : 'hours'
                        } as a Ramsa Youth Ambassador, actively preserving Al Dhafra’s living heritage and supporting the Traditional UAE Souq community and local family businesses.`
                    : lang === 'ar'
                      ? 'لإتمام جميع الورش الحرفية التفاعلية الاثنتي عشرة بنجاح، واستكشاف مسارات منطقة الظفرة والتراث الحي المتوارث في السوق التراثي الإماراتي ومجتمع الأسر المنتجة.'
                      : 'for completing all twelve interactive Traditional UAE Souq craft workshops and exploring Al Dhafra’s living heritage, regional cultural routes, and community craft traditions.'}
                </p>
              </div>

              {/* Metadata Grid */}
              <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 py-4 border-y border-[#E6E2DC] dark:border-[#24313F] text-center">
                {isVolunteering ? (
                  <>
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
                        {lang === 'ar' ? 'تاريخ الإصدار' : 'Issue Date'}
                      </p>
                      <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] tabular-nums">
                        {formattedDate}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
                        {lang === 'ar' ? 'ساعات التطوع المعتمدة' : 'Volunteering Hours'}
                      </p>
                      <p className="text-sm font-bold text-[#1E4632] dark:text-[#7CD4A6] tabular-nums">
                        {lang === 'ar'
                          ? `${volunteeringHours} ساعة تطوع معتمدة`
                          : `${volunteeringHours} Verified ${
                              volunteeringHours === 1 ? 'Hour' : 'Hours'
                            }`}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
                        {lang === 'ar' ? 'رقم السفير / المرجع' : 'Ambassador / Ref'}
                      </p>
                      <p className="text-sm font-semibold text-[#9C6631] dark:text-[#D4A36A] tabular-nums">
                        {volunteeringMeta?.referenceId
                          ? `${volunteeringMeta.ambassadorId} · ${volunteeringMeta.referenceId
                              .slice(0, 8)
                              .toUpperCase()}`
                          : volunteeringMeta?.ambassadorId ||
                            (lang === 'ar' ? 'الظفرة · رمسة' : 'Al Dhafra · Ramsa')}
                      </p>
                    </div>
                  </>
                ) : (
                  <>
                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
                        {lang === 'ar' ? 'تاريخ الإتمام' : 'Completion Date'}
                      </p>
                      <p className="text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] tabular-nums">
                        {formattedDate}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
                        {lang === 'ar' ? 'حالة الأوسمة' : 'Milestone Completion'}
                      </p>
                      <p className="text-sm font-bold text-[#1E4632] dark:text-[#7CD4A6] tabular-nums">
                        {lang === 'ar' ? '١٢ / ١٢ أوسمة مكتملة' : '12 / 12 Milestones Completed'}
                      </p>
                    </div>

                    <div className="space-y-1">
                      <p className="text-[11px] font-semibold uppercase tracking-[0.14em] text-[#57534E] dark:text-[#9BA8B5]">
                        {lang === 'ar' ? 'نطاق الاستكشاف' : 'Regional Discovery'}
                      </p>
                      <p className="text-sm font-semibold text-[#9C6631] dark:text-[#D4A36A]">
                        {savedRouteTitles.length > 0
                          ? lang === 'ar'
                            ? `${savedRouteTitles.length} محطات مسار في الظفرة`
                            : `${savedRouteTitles.length} Al Dhafra ${savedRouteTitles.length === 1 ? 'Route Stop' : 'Route Stops'}`
                          : lang === 'ar'
                            ? 'مزيرعة · واحة ليوا · الظفرة'
                            : 'Mezaira’a · Liwa · Al Dhafra'}
                      </p>
                    </div>
                  </>
                )}
              </div>

              {/* Explored / Supported Heritage Highlights (All 12 Traditional Souq Crafts) */}
              <div className="space-y-2.5">
                <p className="text-center text-[11px] font-semibold uppercase tracking-[0.16em] text-[#57534E] dark:text-[#9BA8B5]">
                  {isVolunteering
                    ? lang === 'ar'
                      ? 'الحرف والتقاليد التراثية التي دعمها السفير (١٢ حرفة)'
                      : 'Supported Al Dhafra Heritage Highlights (12 Crafts)'
                    : lang === 'ar'
                      ? 'الحرف والتقاليد التراثية المستكشفة (١٢ حرفة)'
                      : 'Explored Al Dhafra Heritage Highlights (12 Crafts)'}
                </p>
                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-x-4 gap-y-1.5 text-xs text-center text-[#1C1917]/85 dark:text-[#EDEAE4]/85">
                  {CRAFT_LIST.map((craft) => (
                    <div
                      key={craft.id}
                      className="py-1 border-b border-[#E6E2DC]/70 dark:border-[#24313F]/70 font-amiri font-bold"
                    >
                      {lang === 'ar' ? craft.shortLabelAr : craft.shortLabel}
                    </div>
                  ))}
                </div>
              </div>

              {/* Geometric Attestation Footer & Founder / Co-Founder Signatures */}
              <div className="pt-4 flex flex-col sm:flex-row items-center justify-between gap-6">
                <div className="text-center space-y-1 flex-1">
                  <LayalSignatureSvg className="h-11 w-40 mx-auto stroke-[#1C1917] dark:stroke-[#EDEAE4] print:stroke-[#1C1917]" />
                  <div className="w-48 border-t border-[#9C6631]/45 dark:border-[#D4A36A]/45 mx-auto pt-1.5">
                    <span className="font-amiri text-base font-bold text-[#7A1C24] dark:text-[#E2858D] print:text-[#7A1C24]">
                      {lang === 'ar' ? 'ليال خالد بن سرور' : 'Layal Khalid Bin Suror'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] print:text-[#57534E]">
                    {lang === 'ar' ? 'مؤسِّسة منصة رمسة' : 'Founder, Ramsa Platform'}
                  </p>
                </div>

                <div className="shrink-0">
                  <SaduGeometricSeal
                    size={88}
                    label={isVolunteering ? `${volunteeringHours}h` : '12/12'}
                  />
                </div>

                <div className="text-center space-y-1 flex-1">
                  <AbdullahSignatureSvg className="h-11 w-40 mx-auto stroke-[#1C1917] dark:stroke-[#EDEAE4] print:stroke-[#1C1917]" />
                  <div className="w-48 border-t border-[#9C6631]/45 dark:border-[#D4A36A]/45 mx-auto pt-1.5">
                    <span className="font-amiri text-base font-bold text-[#1E4632] dark:text-[#7CD4A6] print:text-[#1E4632]">
                      {lang === 'ar' ? 'عبدالله خالد بن سرور' : 'Abdullah Khaled Binsuror'}
                    </span>
                  </div>
                  <p className="text-[11px] text-[#57534E] dark:text-[#9BA8B5] print:text-[#57534E]">
                    {lang === 'ar'
                      ? 'الشريك المؤسس لمنصة رمسة'
                      : 'Co-Founder, Ramsa Platform'}
                  </p>
                </div>
              </div>
            </div>
          </div>

          <SaduVerticalBorder className="w-3.5 sm:w-5" />
        </div>

        {/* Bottom Woven Al-Sadu Geometric Border */}
        <SaduTrimDivider animate={false} />
      </article>
    </section>
  );
};
