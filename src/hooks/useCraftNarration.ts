import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { Lang } from '../i18n/translations';
import type { CraftStory } from '../types';
import {
  DEFAULT_CRAFT_AUDIO_URL,
  getCachedVersionedAudioUrl,
  getCraftAudioUrl,
  resolveVersionedAudioUrl,
} from '../data/craftAudio';

interface UseCraftNarrationArgs {
  craft: CraftStory;
  lang: Lang;
  isMuted: boolean;
}

export interface CraftNarrationController {
  audioUrl: string;
  isPlaying: boolean;
  isLoading: boolean;
  currentTime: number;
  duration: number;
  progressPct: number;
  sceneIdx: number;
  activeStoryScene: number | null;
  scenes: string[];
  audioError: string | null;
  togglePlayPause: () => Promise<void>;
  stop: () => void;
  restart: () => Promise<void>;
  seekToTime: (seconds: number) => void;
  seekToPct: (pct: number) => void;
  selectScene: (idx: number) => void;
}

export function useCraftNarration({
  craft,
  lang,
  isMuted,
}: UseCraftNarrationArgs): CraftNarrationController {
  const paragraphs = useMemo(
    () => (lang === 'ar' ? craft.storyParagraphsAr : craft.storyParagraphs),
    [craft, lang]
  );
  const quote = lang === 'ar' ? craft.heritageQuoteAr : craft.heritageQuote;
  const scenes = useMemo(() => [...paragraphs, `“${quote}”`], [paragraphs, quote]);

  const primaryAudioUrl = useMemo(
    () => getCraftAudioUrl(craft.id, lang, craft.audioUrl),
    [craft.id, craft.audioUrl, lang]
  );

  const [activeAudioUrl, setActiveAudioUrl] = useState<string>(primaryAudioUrl);
  const [isPlaying, setIsPlaying] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [sceneIdx, setSceneIdx] = useState(0);
  const [audioError, setAudioError] = useState<string | null>(null);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const usedFallbackRef = useRef(false);
  const pendingPlayRef = useRef(false);
  const mountedRef = useRef(true);
  const isMutedRef = useRef(isMuted);
  const langRef = useRef(lang);
  isMutedRef.current = isMuted;
  langRef.current = lang;

  const computeSceneIdx = useCallback((pct: number): number => {
    if (pct < 38) return 0;
    if (pct < 76) return 1;
    return 2;
  }, []);

  const progressPct = useMemo(() => {
    if (!duration || !Number.isFinite(duration) || duration <= 0) return 0;
    return Math.min(100, Math.max(0, (currentTime / duration) * 100));
  }, [currentTime, duration]);

  const teardownAudio = useCallback(() => {
    const audio = audioRef.current;
    if (!audio) return;
    audio.onloadedmetadata = null;
    audio.onloadeddata = null;
    audio.ondurationchange = null;
    audio.oncanplay = null;
    audio.oncanplaythrough = null;
    audio.onplaying = null;
    audio.onpause = null;
    audio.onwaiting = null;
    audio.onstalled = null;
    audio.ontimeupdate = null;
    audio.onended = null;
    audio.onerror = null;
    try {
      audio.pause();
      audio.currentTime = 0;
      audio.removeAttribute('src');
      audio.load();
    } catch {
      // Ignore cleanup errors
    }
    audioRef.current = null;
  }, []);

  const stop = useCallback(() => {
    pendingPlayRef.current = false;
    const audio = audioRef.current;
    if (audio) {
      try {
        audio.pause();
        audio.currentTime = 0;
      } catch {
        // Non-blocking pause/reset
      }
    }
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    setSceneIdx(0);
  }, []);

  // Load and attach listeners whenever the active craft or language changes
  useEffect(() => {
    mountedRef.current = true;
    let effectCancelled = false;
    pendingPlayRef.current = false;
    teardownAudio();
    usedFallbackRef.current = false;
    setActiveAudioUrl(primaryAudioUrl);
    setIsPlaying(false);
    setIsLoading(false);
    setCurrentTime(0);
    setDuration(0);
    setSceneIdx(0);
    setAudioError(null);

    const createAndBindAudio = (srcUrl: string) => {
      if (effectCancelled || !mountedRef.current) return;

      const audio = new Audio();
      audio.preload = 'auto';
      audio.muted = isMutedRef.current;
      audio.src = srcUrl;
      audioRef.current = audio;

      const syncDuration = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        if (Number.isFinite(audio.duration) && audio.duration > 0) {
          setDuration(audio.duration);
        }
      };

      audio.onloadedmetadata = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        syncDuration();
        setIsLoading(false);
      };

      audio.onloadeddata = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        syncDuration();
        setIsLoading(false);
      };

      audio.ondurationchange = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        syncDuration();
      };

      audio.oncanplay = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        syncDuration();
        setIsLoading(false);
      };

      audio.oncanplaythrough = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        syncDuration();
        setIsLoading(false);
      };

      audio.onplaying = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        syncDuration();
        setIsPlaying(true);
        setIsLoading(false);
      };

      audio.onpause = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        if (!audio.ended) {
          setIsPlaying(false);
          setIsLoading(false);
        }
      };

      audio.onwaiting = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        if (!audio.paused && !audio.ended) {
          setIsLoading(true);
        }
      };

      audio.onstalled = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        if (!audio.paused && !audio.ended && audio.readyState < 3) {
          setIsLoading(true);
        }
      };

      audio.ontimeupdate = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        const t = audio.currentTime || 0;
        const d = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : 0;
        setCurrentTime(t);
        if (d > 0) {
          setDuration(d);
          setSceneIdx(computeSceneIdx((t / d) * 100));
        }
      };

      audio.onended = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        setIsPlaying(false);
        setIsLoading(false);
        setCurrentTime(0);
        setSceneIdx(0);
        try {
          audio.currentTime = 0;
        } catch {
          // Ignore reset error
        }
      };

      audio.onerror = () => {
        if (!mountedRef.current || audioRef.current !== audio) return;
        const baseUrl = srcUrl.split('?')[0];
        if (!usedFallbackRef.current && baseUrl !== DEFAULT_CRAFT_AUDIO_URL) {
          usedFallbackRef.current = true;
          teardownAudio();
          const fallbackSrc = getCachedVersionedAudioUrl(DEFAULT_CRAFT_AUDIO_URL) || DEFAULT_CRAFT_AUDIO_URL;
          setActiveAudioUrl(fallbackSrc);
          createAndBindAudio(fallbackSrc);
          return;
        }
        setIsPlaying(false);
        setIsLoading(false);
        setAudioError(
          langRef.current === 'ar'
            ? 'تعذّر تحميل ملف الصوت الخاص بهذه الحرفة حالياً.'
            : 'Maker story audio file could not be loaded.'
        );
      };

      if (pendingPlayRef.current && !isMutedRef.current) {
        pendingPlayRef.current = false;
        audio.muted = false;
        setIsLoading(true);
        audio
          .play()
          .then(() => {
            if (mountedRef.current && audioRef.current === audio) {
              setIsPlaying(true);
              setIsLoading(false);
            }
          })
          .catch(() => {
            if (mountedRef.current && audioRef.current === audio) {
              setIsPlaying(false);
              setIsLoading(false);
            }
          });
      }
    };

    const cachedVersioned = getCachedVersionedAudioUrl(primaryAudioUrl);
    if (cachedVersioned) {
      setActiveAudioUrl(cachedVersioned);
      createAndBindAudio(cachedVersioned);
    } else {
      void resolveVersionedAudioUrl(primaryAudioUrl).then((resolvedUrl) => {
        if (effectCancelled || !mountedRef.current) return;
        setActiveAudioUrl(resolvedUrl);
        createAndBindAudio(resolvedUrl);
      });
    }

    return () => {
      effectCancelled = true;
      mountedRef.current = false;
      pendingPlayRef.current = false;
      teardownAudio();
    };
  }, [computeSceneIdx, primaryAudioUrl, teardownAudio]);

  // Stop any playing MP3 immediately when the user taps the top mute button
  useEffect(() => {
    if (audioRef.current) {
      audioRef.current.muted = isMuted;
    }
    if (isMuted) {
      stop();
    }
  }, [isMuted, stop]);

  const togglePlayPause = useCallback(async () => {
    const audio = audioRef.current;

    if (isPlaying && audio) {
      try {
        audio.pause();
      } catch {
        // Ignore pause error
      }
      setIsPlaying(false);
      setIsLoading(false);
      return;
    }

    if (isMutedRef.current) {
      setAudioError(
        lang === 'ar'
          ? 'الصوت مكتوم — اضغط على أيقونة الصوت في الأعلى للاستماع.'
          : 'Audio is muted — tap the top speaker button to listen.'
      );
      return;
    }

    if (!audio) {
      pendingPlayRef.current = true;
      setIsLoading(true);
      return;
    }

    setAudioError(null);
    setIsLoading(true);
    try {
      audio.muted = false;
      await audio.play();
      if (mountedRef.current && audioRef.current === audio) {
        setIsPlaying(true);
        setIsLoading(false);
      }
    } catch (err: unknown) {
      const name = (err as { name?: string })?.name;
      if (name === 'AbortError') return;
      if (mountedRef.current) {
        setIsPlaying(false);
        setIsLoading(false);
        if (name === 'NotAllowedError') {
          setAudioError(
            lang === 'ar'
              ? 'اضغط مرة أخرى لتشغيل الصوت.'
              : 'Tap again to start audio playback.'
          );
        }
      }
    }
  }, [isPlaying, lang]);

  const restart = useCallback(async () => {
    const audio = audioRef.current;
    if (isMutedRef.current) {
      setAudioError(
        lang === 'ar'
          ? 'الصوت مكتوم — اضغط على أيقونة الصوت في الأعلى للاستماع.'
          : 'Audio is muted — tap the top speaker button to listen.'
      );
      return;
    }
    if (!audio) {
      pendingPlayRef.current = true;
      setIsLoading(true);
      return;
    }
    setAudioError(null);
    setIsLoading(true);
    try {
      audio.currentTime = 0;
      setCurrentTime(0);
      setSceneIdx(0);
      audio.muted = false;
      await audio.play();
      if (mountedRef.current && audioRef.current === audio) {
        setIsPlaying(true);
        setIsLoading(false);
      }
    } catch {
      if (mountedRef.current) {
        setIsPlaying(false);
        setIsLoading(false);
      }
    }
  }, [lang]);

  const seekToTime = useCallback(
    (seconds: number) => {
      const audio = audioRef.current;
      if (!audio) return;
      const total = Number.isFinite(audio.duration) && audio.duration > 0 ? audio.duration : duration;
      if (!total || total <= 0) return;
      const clamped = Math.min(total, Math.max(0, seconds));
      try {
        audio.currentTime = clamped;
      } catch {
        return;
      }
      setCurrentTime(clamped);
      setSceneIdx(computeSceneIdx((clamped / total) * 100));
    },
    [computeSceneIdx, duration]
  );

  const seekToPct = useCallback(
    (pct: number) => {
      const total =
        audioRef.current && Number.isFinite(audioRef.current.duration) && audioRef.current.duration > 0
          ? audioRef.current.duration
          : duration;
      if (!total || total <= 0) return;
      const clampedPct = Math.min(100, Math.max(0, pct));
      seekToTime((clampedPct / 100) * total);
    },
    [duration, seekToTime]
  );

  const selectScene = useCallback(
    (idx: number) => {
      const safeIdx = Math.max(0, Math.min(scenes.length - 1, idx));
      setSceneIdx(safeIdx);
      const targetPct = safeIdx === 0 ? 2 : safeIdx === 1 ? 42 : 80;
      seekToPct(targetPct);
    },
    [scenes.length, seekToPct]
  );

  return {
    audioUrl: activeAudioUrl,
    isPlaying,
    isLoading,
    currentTime,
    duration,
    progressPct,
    sceneIdx,
    activeStoryScene: isPlaying || currentTime > 0 ? sceneIdx : null,
    scenes,
    audioError,
    togglePlayPause,
    stop,
    restart,
    seekToTime,
    seekToPct,
    selectScene,
  };
}
