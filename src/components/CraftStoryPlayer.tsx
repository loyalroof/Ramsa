import React, { useMemo, useState } from 'react';
import { Loader2, Maximize2, Minimize2, Pause, Play, RotateCcw } from 'lucide-react';
import { UI_COPY, type Lang } from '../i18n/translations';
import type { CraftId, CraftStory } from '../types';
import type { CraftNarrationController } from '../hooks/useCraftNarration';

interface CraftStoryPlayerProps {
  craft: CraftStory;
  lang: Lang;
  narration: CraftNarrationController;
  onPlayClick: () => void;
}

const FOCUS_ORIGIN_BY_CRAFT: Record<CraftId, string> = {
  'al-sadu': '62% 74%',
  khoos: '50% 55%',
  'liwa-dates': '50% 58%',
  kharas: '50% 55%',
  dallah: '48% 50%',
  tallie: '52% 58%',
  bukhoor: '50% 52%',
  'al-burqa': '50% 52%',
  'al-qirba': '48% 54%',
  falconry: '48% 50%',
  mukhallat: '52% 52%',
  'al-mandoos': '50% 52%',
};

const SCENE_LABELS = {
  en: ['01 Origins', '02 Craft', '03 Wisdom'],
  ar: ['٠١ الجذور', '٠٢ الصنعة', '٠٣ الحكمة'],
};

function formatTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const totalSec = Math.floor(seconds);
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${mins}:${secs.toString().padStart(2, '0')}`;
}

export const CraftStoryPlayer: React.FC<CraftStoryPlayerProps> = ({
  craft,
  lang,
  narration,
  onPlayClick,
}) => {
  const [expanded, setExpanded] = useState(false);
  const copy = UI_COPY[lang];

  const isAudioPlaying = narration.isPlaying;
  const focusOrigin = FOCUS_ORIGIN_BY_CRAFT[craft.id] || '50% 50%';
  const captionText = narration.scenes[narration.sceneIdx] || narration.scenes[0];

  const sceneTransform = useMemo(() => {
    if (!isAudioPlaying) {
      return craft.id === 'al-sadu' ? 'scale(1.18)' : 'scale(1.03)';
    }
    if (narration.sceneIdx === 0) return 'scale(1.26) translate3d(-2%, -1.5%, 0)';
    if (narration.sceneIdx === 1) return 'scale(1.34) translate3d(2%, -2%, 0)';
    return 'scale(1.22) translate3d(0%, 1.5%, 0)';
  }, [craft.id, isAudioPlaying, narration.sceneIdx]);

  return (
    <div
      className={`relative h-full flex flex-col bg-[#14191F] overflow-hidden transition-[min-height] duration-300 ${
        expanded ? 'min-h-[420px] sm:min-h-[480px]' : 'min-h-[310px] sm:min-h-[370px]'
      }`}
    >
      {/* Pure Craft Visual Stage */}
      <div className="relative flex-1 min-h-[260px] overflow-hidden">
        <img
          src={craft.imageUrl}
          alt={lang === 'ar' ? craft.arabicTitle : craft.title}
          referrerPolicy="no-referrer"
          style={{
            transformOrigin: focusOrigin,
            transform: sceneTransform,
            objectPosition: craft.id === 'al-sadu' ? '60% 74%' : 'center',
          }}
          className="w-full h-full object-cover transition-transform duration-[4600ms] ease-out"
        />

        {/* Subtle bottom scrim for readable captions & story chapters */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 h-44 bg-gradient-to-t from-[#0B1117]/90 via-[#0B1117]/40 to-transparent"
        />

        {/* Expand Toggle */}
        <div className="absolute top-3 end-3">
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              setExpanded((prev) => !prev);
            }}
            aria-label={expanded ? 'Shrink story view' : 'Expand story view'}
            className="ramsa-btn-tactile min-h-[34px] min-w-[34px] px-2 rounded-lg bg-[#0B1117]/75 backdrop-blur-xs border border-[#F4F1EA]/20 text-[#F4F1EA] hover:border-[#D4A36A] inline-flex items-center justify-center transition-colors"
          >
            {expanded ? <Minimize2 className="w-3.5 h-3.5" /> : <Maximize2 className="w-3.5 h-3.5" />}
          </button>
        </div>

        {/* Bottom Captions, Chapter Selector & Synced Progress */}
        <div className="absolute bottom-3 inset-x-3 space-y-2">
          {isAudioPlaying && (
            <div className="rounded-xl bg-[#0B1117]/84 backdrop-blur-sm border border-[#D4A36A]/30 px-3.5 py-2.5 shadow-sm max-h-28 overflow-y-auto">
              <p className="text-xs sm:text-[13px] leading-relaxed text-[#F4F1EA]">
                {captionText}
              </p>
            </div>
          )}

          {/* Interactive 3-Scene Chapter Bar */}
          <div className="grid grid-cols-3 gap-1.5">
            {SCENE_LABELS[lang].map((label, idx) => {
              const active =
                idx === narration.sceneIdx && (narration.isPlaying || narration.progressPct > 0);
              return (
                <button
                  key={label}
                  type="button"
                  onClick={() => {
                    onPlayClick();
                    narration.selectScene(idx);
                  }}
                  className={`ramsa-btn-tactile py-1 px-2 rounded-md text-[10px] font-semibold tracking-wide transition-colors text-center truncate ${
                    active
                      ? 'bg-[#7A1C24] text-white border border-[#D4A36A]/60'
                      : 'bg-[#0B1117]/70 text-[#EDEAE4]/80 border border-[#F4F1EA]/15 hover:border-[#D4A36A]/50'
                  }`}
                >
                  {label}
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-2">
            <div dir="ltr" className="relative flex-1 h-4 flex items-center">
              <div className="w-full h-1.5 rounded-full bg-[#F4F1EA]/20 overflow-hidden">
                <div
                  className="h-full bg-[#D4A36A] transition-all duration-150"
                  style={{
                    width: `${
                      narration.isPlaying ? Math.max(2, narration.progressPct) : narration.progressPct
                    }%`,
                  }}
                />
              </div>
              <input
                type="range"
                min={0}
                max={narration.duration > 0 ? narration.duration : 100}
                step={0.1}
                value={narration.duration > 0 ? narration.currentTime : 0}
                disabled={narration.duration <= 0}
                onChange={(e) => {
                  const val = Number(e.target.value);
                  if (Number.isFinite(val)) {
                    narration.seekToTime(val);
                  }
                }}
                aria-label={lang === 'ar' ? 'شريط التقدم الصوتي' : 'Maker story audio progress'}
                className="absolute inset-0 w-full h-full opacity-0 cursor-pointer disabled:cursor-default"
              />
            </div>
            <span
              dir="ltr"
              className="text-[11px] font-medium tabular-nums text-[#EDEAE4]/90 shrink-0"
            >
              {formatTime(narration.currentTime)} / {formatTime(narration.duration)}
            </span>
          </div>
        </div>
      </div>

      {/* Direct "Listen to the Maker's Story" Controls on the Video Stage */}
      <div className="p-3.5 sm:p-4 bg-[#131B24] border-t border-[#24313F] space-y-2">
        <div className="flex items-center justify-between gap-2">
          <button
            type="button"
            onClick={() => {
              onPlayClick();
              void narration.togglePlayPause();
            }}
            aria-pressed={isAudioPlaying}
            className="ramsa-btn-tactile flex-1 min-h-[44px] px-4 py-2 rounded-xl bg-[#7A1C24] hover:bg-[#8E232D] text-white text-xs sm:text-sm font-semibold inline-flex items-center justify-center gap-2 transition-colors"
          >
            {narration.isLoading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin shrink-0" />
                <span>{copy.loadingVoiceBtn}</span>
              </>
            ) : isAudioPlaying ? (
              <>
                <Pause className="w-4 h-4 shrink-0" />
                <span>{copy.pauseStoryBtn}</span>
              </>
            ) : (
              <>
                <Play className="w-4 h-4 shrink-0" />
                <span>{copy.listenStoryBtn}</span>
              </>
            )}
          </button>

          {(isAudioPlaying || narration.currentTime > 0) && !narration.isLoading && (
            <button
              type="button"
              onClick={() => {
                onPlayClick();
                void narration.restart();
              }}
              aria-label={lang === 'ar' ? 'إعادة القصة' : 'Replay maker story'}
              className="ramsa-btn-tactile min-h-[44px] min-w-[44px] px-3 rounded-xl border border-[#24313F] bg-[#0B1117] text-[#EDEAE4] hover:border-[#D4A36A] inline-flex items-center justify-center transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>

        {narration.audioError && (
          <p className="text-[11px] text-[#E2858D] leading-snug text-center">
            {narration.audioError}
          </p>
        )}
      </div>
    </div>
  );
};
