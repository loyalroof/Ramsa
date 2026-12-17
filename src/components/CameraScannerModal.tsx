import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Camera,
  RefreshCw,
  SwitchCamera,
  Upload,
} from 'lucide-react';
import { CRAFT_LIST } from '../data/heritageData';
import type { Lang } from '../i18n/translations';
import type { CraftId, IdentifyCraftResponse } from '../types';
import { SaduTrimDivider } from './SaduTrimDivider';
import { ScrollReveal } from './ScrollReveal';
import { isNetworkOffline } from '../hooks/useOnlineStatus';

interface CameraScannerModalProps {
  isOpen: boolean;
  lang?: Lang;
  onClose: () => void;
  onResult: (result: IdentifyCraftResponse) => void;
  onSelectCraftFallback?: (craftId: CraftId) => void;
  onPlayClick: () => void;
}

/**
 * Downscales any selected or captured image on an offscreen canvas (max 1024px)
 * so large mobile photos upload quickly, while preserving transparent PNG backgrounds
 * and falling back gracefully if the browser cannot decode a custom format locally.
 */
function compressDataUrl(sourceDataUrl: string, maxDimension = 896): Promise<string> {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      let { width, height } = img;
      if (!width || !height) {
        resolve(sourceDataUrl);
        return;
      }
      if (width > maxDimension || height > maxDimension) {
        if (width >= height) {
          height = Math.round((height * maxDimension) / width);
          width = maxDimension;
        } else {
          width = Math.round((width * maxDimension) / height);
          height = maxDimension;
        }
      }
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) {
        resolve(sourceDataUrl);
        return;
      }
      ctx.fillStyle = '#FAF9F6';
      ctx.fillRect(0, 0, width, height);
      ctx.drawImage(img, 0, 0, width, height);
      resolve(canvas.toDataURL('image/jpeg', 0.82));
    };
    img.onerror = () => {
      resolve(sourceDataUrl);
    };
    img.src = sourceDataUrl;
  });
}

function extractMimeType(dataUrl: string, fallback = 'image/jpeg'): string {
  const match = dataUrl.match(/^data:(image\/[a-zA-Z0-9+.-]+);base64,/);
  return match?.[1] || fallback;
}

export const CameraScannerModal: React.FC<CameraScannerModalProps> = ({
  isOpen,
  lang = 'en',
  onClose,
  onResult,
  onSelectCraftFallback,
  onPlayClick,
}) => {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const analyzeAbortRef = useRef<AbortController | null>(null);
  const flipTimerRef = useRef<number | null>(null);
  const switchingCameraRef = useRef(false);
  const activeRequestIdRef = useRef(0);
  const activeDeviceIdRef = useRef<string | null>(null);
  const preferredDeviceIdRef = useRef<string | null>(null);
  const lastDeviceByModeRef = useRef<Partial<Record<'environment' | 'user', string>>>({});

  const [facingMode, setFacingMode] = useState<'environment' | 'user'>('environment');
  const [cameraReady, setCameraReady] = useState(false);
  const [switchingCamera, setSwitchingCamera] = useState(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [analyzing, setAnalyzing] = useState(false);
  const [scanError, setScanError] = useState<string | null>(null);
  const [previewDataUrl, setPreviewDataUrl] = useState<string | null>(null);

  const BackIcon = lang === 'ar' ? ArrowRight : ArrowLeft;

  const isOpenRef = useRef(isOpen);
  isOpenRef.current = isOpen;
  const facingModeRef = useRef(facingMode);
  facingModeRef.current = facingMode;

  const clearFlipCooldown = useCallback(() => {
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }
    switchingCameraRef.current = false;
    setSwitchingCamera(false);
  }, []);

  const stopCamera = useCallback(() => {
    activeRequestIdRef.current += 1;
    if (analyzeAbortRef.current) {
      analyzeAbortRef.current.abort();
      analyzeAbortRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => {
        try {
          track.stop();
        } catch {
          // Ignore track stop errors
        }
      });
      streamRef.current = null;
    }
    const video = videoRef.current;
    if (video) {
      const attachedStream = video.srcObject as MediaStream | null;
      if (attachedStream) {
        attachedStream.getTracks().forEach((track) => {
          try {
            track.stop();
          } catch {
            // Ignore track stop errors
          }
        });
      }
      video.srcObject = null;
    }
    setCameraReady(false);
  }, []);

  const startCamera = useCallback(
    async (mode: 'environment' | 'user', preferredDeviceId: string | null = null) => {
      stopCamera();
      const requestId = ++activeRequestIdRef.current;
      setCameraError(null);

      if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
        clearFlipCooldown();
        setCameraError(
          lang === 'ar'
            ? 'الكاميرا المباشرة غير متاحة في هذا المتصفح. يمكنك رفع صورة الحرفة أدناه.'
            : 'Live camera access is unavailable in this browser. Upload a craft photo below.'
        );
        return;
      }

      const requestVideoStream = async (): Promise<MediaStream> => {
        if (preferredDeviceId) {
          try {
            return await navigator.mediaDevices.getUserMedia({
              video: {
                deviceId: { exact: preferredDeviceId },
                width: { ideal: 1280 },
                height: { ideal: 960 },
              },
              audio: false,
            });
          } catch (err) {
            const errName = (err as { name?: string })?.name;
            if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
              throw err;
            }
          }
        }

        try {
          return await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
              width: { ideal: 1280 },
              height: { ideal: 960 },
            },
            audio: false,
          });
        } catch (err) {
          const errName = (err as { name?: string })?.name;
          if (errName === 'NotAllowedError' || errName === 'PermissionDeniedError') {
            throw err;
          }
          return await navigator.mediaDevices.getUserMedia({
            video: {
              facingMode: { ideal: mode },
            },
            audio: false,
          });
        }
      };

      try {
        const stream = await requestVideoStream();

        if (!isOpenRef.current || requestId !== activeRequestIdRef.current) {
          stream.getTracks().forEach((track) => {
            try {
              track.stop();
            } catch {
              // Ignore track stop errors
            }
          });
          return;
        }

        streamRef.current = stream;
        const activeTrack = stream.getVideoTracks()[0];
        const settings = activeTrack?.getSettings?.();
        const resolvedDeviceId = settings?.deviceId ?? preferredDeviceId ?? null;
        activeDeviceIdRef.current = resolvedDeviceId;
        if (resolvedDeviceId) {
          lastDeviceByModeRef.current[mode] = resolvedDeviceId;
        }

        const video = videoRef.current;
        if (video) {
          video.srcObject = stream;
          await video.play().catch(() => {});
        }
        if (isOpenRef.current && requestId === activeRequestIdRef.current) {
          setCameraReady(true);
        }
      } catch {
        if (isOpenRef.current && requestId === activeRequestIdRef.current) {
          setCameraError(
            lang === 'ar'
              ? 'لم يتم تفعيل الكاميرا. استخدم زر «رفع صورة الحرفة» أدناه لمسح أي صورة محفوظة.'
              : 'Camera access was not enabled. Use Upload Craft Photo below to scan any saved picture.'
          );
        }
      } finally {
        if (requestId === activeRequestIdRef.current) {
          if (flipTimerRef.current !== null) {
            window.clearTimeout(flipTimerRef.current);
          }
          flipTimerRef.current = window.setTimeout(() => {
            flipTimerRef.current = null;
            switchingCameraRef.current = false;
            if (isOpenRef.current) {
              setSwitchingCamera(false);
            }
          }, 250);
        }
      }
    },
    [clearFlipCooldown, lang, stopCamera]
  );

  useEffect(() => {
    if (isOpen) {
      setScanError(null);
      setPreviewDataUrl(null);
      void startCamera(facingMode, preferredDeviceIdRef.current);
    } else {
      stopCamera();
      clearFlipCooldown();
      preferredDeviceIdRef.current = null;
      activeDeviceIdRef.current = null;
      lastDeviceByModeRef.current = {};
      setAnalyzing(false);
      setScanError(null);
      setPreviewDataUrl(null);
    }
    return () => {
      stopCamera();
    };
  }, [isOpen, facingMode, startCamera, stopCamera, clearFlipCooldown]);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        stopCamera();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose, stopCamera]);

  if (!isOpen) return null;

  const analyzeImageDataUrl = async (rawDataUrl: string, originalMime = 'image/jpeg') => {
    if (isNetworkOffline()) {
      setPreviewDataUrl(rawDataUrl);
      setAnalyzing(false);
      setScanError(
        lang === 'ar'
          ? 'أنت غير متصل بالإنترنت حاليًا. يتطلب الفحص الذكي اتصالًا بالإنترنت — يمكنك اختيار أي حرفة مباشرة من القائمة أدناه الآن.'
          : 'You are currently offline. AI photo scanning requires an internet connection — you can choose any craft directly below right now.'
      );
      return;
    }
    if (analyzeAbortRef.current) {
      analyzeAbortRef.current.abort();
    }
    const controller = new AbortController();
    analyzeAbortRef.current = controller;

    setAnalyzing(true);
    setScanError(null);
    setPreviewDataUrl(rawDataUrl);
    try {
      const preparedDataUrl = await compressDataUrl(rawDataUrl, 896);
      if (controller.signal.aborted || !isOpenRef.current) return;
      const mimeType = extractMimeType(preparedDataUrl, originalMime);

      const response = await fetch('/api/identify-craft', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: preparedDataUrl,
          mimeType,
          lang,
        }),
        signal: controller.signal,
      });

      const rawText = await response.text();
      if (controller.signal.aborted || !isOpenRef.current) return;

      let payload: Partial<IdentifyCraftResponse> & { error?: string } = {};
      try {
        payload = JSON.parse(rawText);
      } catch {
        throw new Error(
          response.status === 413
            ? lang === 'ar'
              ? 'الصورة كبيرة جدًا. يرجى اختيار صورة أصغر أو الاقتراب أكثر.'
              : 'The photo is too large. Please try a closer crop or smaller image.'
            : lang === 'ar'
              ? 'تعذرت معالجة الصورة حاليًا. جرّب صورة أخرى أو اضغط على «رجوع».'
              : 'The craft scanner service could not process that photo right now. Please try another photo or tap Back to continue.'
        );
      }

      if (!response.ok) {
        throw new Error(
          payload.error ||
            (lang === 'ar' ? 'تعذّر فحص صورة الحرفة.' : 'Could not inspect the craft photo.')
        );
      }

      const result = payload as IdentifyCraftResponse;
      if (!result.recognized || !result.craftId) {
        setScanError(
          result.observedDetails ||
            (lang === 'ar'
              ? 'لم يتم التعرف على السدو أو الخوص أو التمور أو الخرس أو الدلة أو التلي أو البخور أو البرقع أو القربة أو الصقارة أو المخلط أو المندوس. جرّب الاقتراب بإضاءة أوضح.'
              : 'Could not clearly match Al-Sadu, Khoos, Liwa dates, Kharas, Dallah, Tallie, Bukhoor, Al-Burqa, Al-Qirba, falconry gear, Mukhallat, or Al-Mandoos. Try moving closer in good light.')
        );
        return;
      }

      stopCamera();
      onResult(result);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError' || controller.signal.aborted) {
        return;
      }
      if (isOpenRef.current) {
        setScanError(
          err instanceof Error
            ? err.message
            : lang === 'ar'
              ? 'تعذّر تحليل الصورة الآن.'
              : 'Unable to analyze image right now.'
        );
      }
    } finally {
      if (analyzeAbortRef.current === controller) {
        analyzeAbortRef.current = null;
      }
      if (isOpenRef.current) {
        setAnalyzing(false);
      }
    }
  };

  const handleCaptureFrame = async () => {
    onPlayClick();
    const video = videoRef.current;
    const canvas = canvasRef.current;
    if (!video || !canvas) return;

    // Wait briefly if mobile camera metadata is still finalizing its first frame
    if (video.videoWidth === 0 || video.videoHeight === 0) {
      await video.play().catch(() => {});
      await new Promise((r) => window.setTimeout(r, 260));
    }

    const width = video.videoWidth || video.clientWidth || 640;
    const height = video.videoHeight || video.clientHeight || 480;
    if (video.videoWidth === 0) {
      setScanError(
        lang === 'ar'
          ? 'الكاميرا ما زالت تجهّز الصورة. انتظر لحظة ثم اضغط «التقاط» مجددًا أو ارفع صورة.'
          : 'Camera feed is still warming up. Wait a moment and tap Capture again, or use Upload Craft Photo.'
      );
      return;
    }

    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    ctx.drawImage(video, 0, 0, width, height);
    const dataUrl = canvas.toDataURL('image/jpeg', 0.88);
    analyzeImageDataUrl(dataUrl, 'image/jpeg');
  };

  const handleFlipCamera = async () => {
    if (switchingCameraRef.current || analyzing) return;
    onPlayClick();

    switchingCameraRef.current = true;
    setSwitchingCamera(true);
    if (flipTimerRef.current !== null) {
      window.clearTimeout(flipTimerRef.current);
      flipTimerRef.current = null;
    }

    const nextMode: 'environment' | 'user' =
      facingModeRef.current === 'user' ? 'environment' : 'user';

    let nextDeviceId: string | null = null;
    try {
      if (navigator.mediaDevices?.enumerateDevices) {
        const devices = await navigator.mediaDevices.enumerateDevices();
        if (!isOpenRef.current) {
          clearFlipCooldown();
          return;
        }
        const videoInputs = devices.filter(
          (device) => device.kind === 'videoinput' && Boolean(device.deviceId)
        );

        if (videoInputs.length > 1) {
          const currentId = activeDeviceIdRef.current;
          const rememberedId = lastDeviceByModeRef.current[nextMode];
          const rememberedMatch =
            rememberedId && rememberedId !== currentId
              ? videoInputs.find((d) => d.deviceId === rememberedId)
              : undefined;

          if (rememberedMatch) {
            nextDeviceId = rememberedMatch.deviceId;
          } else {
            const labelPattern =
              nextMode === 'user'
                ? /\b(front|user|selfie)\b/i
                : /\b(back|rear|environment)\b/i;
            const labelMatch = videoInputs.find(
              (d) => d.deviceId !== currentId && labelPattern.test(d.label)
            );
            if (labelMatch) {
              nextDeviceId = labelMatch.deviceId;
            } else {
              const currentIdx = videoInputs.findIndex((d) => d.deviceId === currentId);
              const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % videoInputs.length : 0;
              nextDeviceId = videoInputs[nextIdx].deviceId;
            }
          }
        }
      }
    } catch {
      nextDeviceId = null;
    }

    preferredDeviceIdRef.current = nextDeviceId;
    facingModeRef.current = nextMode;
    setFacingMode((prev) => (prev === 'user' ? 'environment' : 'user'));
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    onPlayClick();

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        analyzeImageDataUrl(reader.result, file.type || 'image/jpeg');
      }
    };
    reader.onerror = () => {
      setScanError(
        lang === 'ar'
          ? 'تعذرت قراءة ملف الصورة. يرجى اختيار صورة أخرى.'
          : 'Unable to read that image file. Please choose another photo.'
      );
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <section
      dir={lang === 'ar' ? 'rtl' : 'ltr'}
      aria-labelledby="scanner-page-title"
      className="space-y-6"
    >
      {/* Main Scanner Card — Flows naturally inside page so mobile & tablet scroll freely */}
      <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] overflow-hidden animate-hero-enter">
        {/* Top Navigation Bar */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 py-3.5 border-b border-[#E6E2DC] dark:border-[#24313F]">
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              stopCamera();
              onClose();
            }}
            className="min-h-[42px] px-3 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] inline-flex items-center gap-1.5 text-xs sm:text-sm font-semibold text-[#1C1917] dark:text-[#EDEAE4] hover:border-[#7A1C24] dark:hover:border-[#E2858D]"
          >
            <BackIcon className="w-4 h-4 shrink-0" />
            <span>{lang === 'ar' ? 'رجوع للرئيسية' : 'Back'}</span>
          </button>

          <div className="text-center min-w-0">
            <p className="text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A] truncate">
              {lang === 'ar' ? 'العدسة التراثية الذكية' : 'HERITAGE VISION SCANNER'}
            </p>
            <h1
              id="scanner-page-title"
              className="font-editorial text-lg sm:text-2xl font-bold text-[#7A1C24] dark:text-[#E2858D] truncate"
            >
              {lang === 'ar' ? 'امسح الحرفة أو المنتج' : 'Scan Craft or Product'}
            </h1>
          </div>

          <div className="w-[72px] sm:w-[92px] flex justify-end">
            {cameraReady && (
              <button
                type="button"
                onClick={handleFlipCamera}
                disabled={switchingCamera || analyzing}
                aria-label={lang === 'ar' ? 'تبديل الكاميرا' : 'Flip camera'}
                className="min-h-[40px] px-2.5 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] text-xs font-semibold text-[#1C1917] dark:text-[#EDEAE4] inline-flex items-center gap-1.5 hover:border-[#9C6631] disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <SwitchCamera className="w-4 h-4 text-[#9C6631] dark:text-[#D4A36A] shrink-0" />
                <span className="hidden sm:inline">
                  {lang === 'ar' ? 'تبديل' : 'Flip'}
                </span>
              </button>
            )}
          </div>
        </div>

        {/* Scanner Body */}
        <div className="p-4 sm:p-6 space-y-4">
          <div className="relative h-56 sm:h-72 max-w-2xl mx-auto w-full rounded-xl overflow-hidden bg-[#1C1917] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] flex items-center justify-center">
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              className={`w-full h-full object-cover ${facingMode === 'user' ? '-scale-x-100' : ''} ${
                cameraReady ? 'opacity-100' : 'opacity-0'
              }`}
            />

            {cameraReady && !analyzing && (
              <button
                type="button"
                onClick={handleFlipCamera}
                disabled={switchingCamera || analyzing}
                aria-label={lang === 'ar' ? 'تبديل الكاميرا الأمامية والخلفية' : 'Flip camera'}
                className="absolute bottom-3 end-3 min-h-[38px] px-3 py-1.5 rounded-xl bg-[#0B1117]/75 hover:bg-[#0B1117]/90 border border-[#F4F1EA]/25 text-[#F4F1EA] text-xs font-semibold inline-flex items-center gap-1.5 backdrop-blur-xs transition-colors disabled:opacity-50 disabled:cursor-not-allowed"
              >
                <SwitchCamera className="w-4 h-4 shrink-0 text-[#D4A36A]" />
                <span>
                  {lang === 'ar'
                    ? facingMode === 'environment'
                      ? 'الكاميرا الأمامية'
                      : 'الكاميرا الخلفية'
                    : facingMode === 'environment'
                      ? 'Flip Camera'
                      : 'Back Camera'}
                </span>
              </button>
            )}

            {!cameraReady && (
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center px-5 text-[#F4F1EA]">
                <Camera className="w-8 h-8 mb-2 text-[#D4A36A]" />
                <p className="text-xs sm:text-sm leading-relaxed text-[#EDEAE4]/90 max-w-md">
                  {cameraError ||
                    (lang === 'ar'
                      ? 'جارٍ تجهيز عدسة الكاميرا...'
                      : 'Initializing camera viewfinder...')}
                </p>
                {cameraError && (
                  <button
                    type="button"
                    onClick={() => {
                      onPlayClick();
                      void startCamera(facingMode, preferredDeviceIdRef.current);
                    }}
                    className="mt-3 min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-semibold bg-[#24313F] text-[#F4F1EA] inline-flex items-center gap-2 hover:bg-[#314254]"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>{lang === 'ar' ? 'إعادة تشغيل الكاميرا' : 'Retry Camera'}</span>
                  </button>
                )}
              </div>
            )}

            <div className="pointer-events-none absolute inset-3 border border-[#F4F1EA]/25 rounded-lg" />

            {analyzing && (
              <div className="absolute inset-0 bg-[#0B1117]/85 flex flex-col items-center justify-center px-6 text-center">
                <div className="w-8 h-8 rounded-full border-2 border-[#D4A36A] border-t-transparent animate-spin mb-3" />
                <p className="text-sm font-medium text-[#EDEAE4]">
                  {lang === 'ar'
                    ? 'جارٍ فحص تفاصيل الحرفة التراثية...'
                    : 'Examining heritage craft details...'}
                </p>
              </div>
            )}
          </div>

          <canvas ref={canvasRef} className="hidden" />

          {/* Primary Action Buttons */}
          <div className="max-w-2xl mx-auto grid grid-cols-1 sm:grid-cols-2 gap-3">
            <button
              type="button"
              disabled={!cameraReady || analyzing}
              onClick={handleCaptureFrame}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#1E4632] dark:bg-[#266346] text-white text-sm font-semibold inline-flex items-center justify-center gap-2 disabled:opacity-45 hover:opacity-95 ramsa-btn-tactile"
            >
              <Camera className="w-4 h-4 shrink-0" />
              <span>{lang === 'ar' ? 'التقاط وتحديد الحرفة' : 'Capture & Identify'}</span>
            </button>

            <button
              type="button"
              disabled={analyzing}
              onClick={() => {
                onPlayClick();
                fileInputRef.current?.click();
              }}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-[#FAF9F6] dark:bg-[#0B1117] border border-[#E6E2DC] dark:border-[#24313F] text-[#1C1917] dark:text-[#EDEAE4] text-sm font-semibold inline-flex items-center justify-center gap-2 hover:bg-[#EFECE6] dark:hover:bg-[#1A2530] ramsa-btn-tactile"
            >
              <Upload className="w-4 h-4 shrink-0" />
              <span>{lang === 'ar' ? 'رفع صورة الحرفة' : 'Upload Craft Photo'}</span>
            </button>
          </div>

          {/* Error / Retry Card with Captured Image Preview */}
          {scanError && (
            <div
              role="alert"
              className="max-w-2xl mx-auto p-4 rounded-xl bg-[#7A1C24]/8 dark:bg-[#E2858D]/12 border border-[#7A1C24]/25 dark:border-[#E2858D]/30 space-y-3"
            >
              <div className="flex flex-col sm:flex-row sm:items-center gap-3">
                {previewDataUrl && (
                  <img
                    src={previewDataUrl}
                    alt={lang === 'ar' ? 'الصورة الملتقطة' : 'Scanned craft preview'}
                    className="w-20 h-20 rounded-lg object-cover border border-[#E6E2DC] dark:border-[#24313F] shrink-0"
                  />
                )}
                <div className="space-y-2 flex-1">
                  <p className="text-xs sm:text-sm text-[#7A1C24] dark:text-[#EDEAE4] leading-relaxed">
                    {scanError}
                  </p>
                  {previewDataUrl && !analyzing && (
                    <button
                      type="button"
                      onClick={() => {
                        onPlayClick();
                        analyzeImageDataUrl(previewDataUrl, extractMimeType(previewDataUrl));
                      }}
                      className="min-h-[38px] px-3.5 py-1.5 rounded-lg bg-[#7A1C24] dark:bg-[#A33640] text-white text-xs font-semibold inline-flex items-center gap-1.5"
                    >
                      <RefreshCw className="w-3.5 h-3.5" />
                      <span>{lang === 'ar' ? 'إعادة تحليل الصورة' : 'Retry Analysis'}</span>
                    </button>
                  )}
                </div>
              </div>
            </div>
          )}

          <p className="max-w-2xl mx-auto text-xs leading-relaxed text-[#57534E] dark:text-[#9BA8B5] text-center">
            {lang === 'ar'
              ? 'يتعرّف على السدو · الخوص · تمور ليوا · الخرس · الدلة · التلي · البخور · البرقع الإماراتي · القربة · الصقارة · المخلط · المندوس.'
              : 'Recognizes Al-Sadu · Khoos · Liwa dates · Kharas · Dallah · Tallie · Bukhoor · Al-Burqa · Al-Qirba · Falconry gear · Mukhallat · Al-Mandoos.'}
          </p>

          <input
            ref={fileInputRef}
            type="file"
            accept="image/*"
            onChange={handleFileUpload}
            className="hidden"
          />
        </div>
        <SaduTrimDivider compact />
      </div>

      {/* Scrollable Direct Craft Selector Below — So visitors can always scroll down & tap any craft directly */}
      {onSelectCraftFallback && (
        <ScrollReveal delayMs={90}>
          <div className="rounded-2xl bg-[#FFFFFF] dark:bg-[#131B24] border border-[#E6E2DC] dark:border-[#24313F] p-4 sm:p-6 space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
                  {lang === 'ar' ? 'أو اختر الحرفة مباشرة' : 'OR CHOOSE ANY EMIRATI TREASURE DIRECTLY'}
                </p>
                <h2 className="font-editorial text-lg sm:text-xl font-bold text-[#7A1C24] dark:text-[#E2858D]">
                  {lang === 'ar'
                    ? 'افتح صفحة الحرفة ولعبتها فورًا'
                    : 'Open Any Craft Story & Mini-Game'}
                </h2>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
              {CRAFT_LIST.map((craft) => (
                <button
                  key={craft.id}
                  type="button"
                  onClick={() => {
                    stopCamera();
                    onSelectCraftFallback(craft.id);
                  }}
                  className="min-h-[60px] px-3 py-2 rounded-xl border border-[#E6E2DC] dark:border-[#24313F] bg-[#FAF9F6] dark:bg-[#0B1117] hover:border-[#7A1C24] dark:hover:border-[#E2858D] text-start ramsa-card-tactile flex items-center gap-3 cursor-pointer"
                >
                  <img
                    src={craft.imageUrl}
                    alt={lang === 'ar' ? craft.shortLabelAr : craft.shortLabel}
                    referrerPolicy="no-referrer"
                    className="w-10 h-10 rounded-lg object-cover shrink-0 border border-[#E6E2DC] dark:border-[#24313F]"
                  />
                  <div className="min-w-0">
                    {lang === 'ar' ? (
                      <>
                        <span className="block font-readex-craft font-normal text-sm text-[#1C1917] dark:text-[#EDEAE4] leading-relaxed">
                          {craft.shortLabelAr}
                        </span>
                        <span className="block font-readex-craft font-normal text-[11px] text-[#9C6631] dark:text-[#D4A36A] leading-relaxed py-0.5 truncate">
                          {craft.gameTitleAr}
                        </span>
                      </>
                    ) : (
                      <>
                        <span className="block font-serif font-medium text-sm text-[#1C1917] dark:text-[#EDEAE4] leading-snug">
                          {craft.shortLabel}
                        </span>
                        <span className="block font-readex-craft font-bold text-[11px] text-[#9C6631] dark:text-[#D4A36A] leading-relaxed py-0.5 truncate">
                          {craft.gameTitle}
                        </span>
                      </>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        </ScrollReveal>
      )}
    </section>
  );
};
