// Web Audio API Oasis Breeze synthesizer:
// - AudioContext with AudioBufferSourceNode (loop = true) and GainNode.
// - Zero gap looping with sample-accurate loop wrapping.
// - Resumes AudioContext on user interaction.
// - Scales GainNode gain smoothly from a maximum of 0.4 (when the Liwa Oasis date palm div is centered in viewport)
//   down to 0.0 as user scrolls away, using gain.setTargetAtTime(targetGain, audioContext.currentTime, 0.08).

let breezeAudioCtx: AudioContext | null = null;
let breezeSourceNode: AudioBufferSourceNode | null = null;
let breezeGainNode: GainNode | null = null;
let breezeAudioBuffer: AudioBuffer | null = null;
let isBreezeActive = false;
let isAudioMuted = false;
let scrollListenerAttached = false;

function getAudioContext(): AudioContext | null {
  if (typeof window === 'undefined') return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;

  if (!breezeAudioCtx || breezeAudioCtx.state === 'closed') {
    breezeAudioCtx = new AudioCtx();
  }
  return breezeAudioCtx;
}

/**
 * Synthesizes a seamless 6-second organic desert oasis breeze into an AudioBuffer.
 * Pre-filters brown/pink noise with sinusoidal wind gust modulation and crossfaded loop endpoints.
 */
function getBreezeBuffer(ctx: AudioContext): AudioBuffer {
  if (breezeAudioBuffer) return breezeAudioBuffer;

  const sampleRate = ctx.sampleRate;
  const duration = 6.0;
  const numSamples = Math.floor(sampleRate * duration);
  const crossfadeLen = Math.floor(sampleRate * 0.6); // 0.6s loop boundary crossfade
  const rawSamples = new Float32Array(numSamples + crossfadeLen);

  let b0 = 0;
  let b1 = 0;
  let b2 = 0;
  let b3 = 0;

  for (let i = 0; i < rawSamples.length; i++) {
    const white = Math.random() * 2 - 1;
    b0 = 0.992 * b0 + white * 0.045;
    b1 = 0.965 * b1 + white * 0.085;
    b2 = 0.89 * b2 + white * 0.22;
    b3 = 0.68 * b3 + white * 0.35;
    const pinkBrown = (b0 + b1 * 0.8 + b2 * 0.5 + b3 * 0.25) * 0.42;

    const t = i / sampleRate;
    const gust =
      0.72 +
      0.22 * Math.sin(2 * Math.PI * 0.17 * t) +
      0.14 * Math.sin(2 * Math.PI * 0.31 * t + 1.2) +
      0.08 * Math.sin(2 * Math.PI * 0.08 * t + 2.4);

    rawSamples[i] = pinkBrown * gust;
  }

  const finalSamples = new Float32Array(numSamples);
  for (let i = 0; i < numSamples; i++) {
    finalSamples[i] = rawSamples[i];
  }
  // Crossfade end into start for 100% gapless looping
  for (let i = 0; i < crossfadeLen; i++) {
    const factor = i / crossfadeLen;
    finalSamples[i] = finalSamples[i] * factor + rawSamples[numSamples + i] * (1 - factor);
  }

  // Peak normalize to 0.85
  let maxAbs = 0;
  for (let i = 0; i < numSamples; i++) {
    const abs = Math.abs(finalSamples[i]);
    if (abs > maxAbs) maxAbs = abs;
  }
  const scale = maxAbs > 0 ? 0.85 / maxAbs : 1.0;
  for (let i = 0; i < numSamples; i++) {
    finalSamples[i] *= scale;
  }

  const buffer = ctx.createBuffer(1, numSamples, sampleRate);
  buffer.copyToChannel(finalSamples, 0);
  breezeAudioBuffer = buffer;
  return breezeAudioBuffer;
}

/**
 * Computes target gain [0.0, 0.4] based on how centered the Liwa Oasis date palm div is in the viewport.
 */
export function computeTargetGain(): number {
  if (typeof window === 'undefined' || typeof document === 'undefined') return 0;
  const palmSection = document.getElementById('liwa-date-palm-section');
  if (!palmSection) return 0.4;

  const rect = palmSection.getBoundingClientRect();
  const vh = window.innerHeight || document.documentElement.clientHeight || 800;

  const divCenter = rect.top + rect.height / 2;
  const viewportCenter = vh / 2;
  const distFromCenter = Math.abs(divCenter - viewportCenter);

  // Sweet spot around center where gain is at maximum 0.4
  const sweetSpot = vh * 0.14; // within ~110px of viewport center
  const maxDistance = vh * 0.65; // section moved out of view

  if (distFromCenter <= sweetSpot) {
    return 0.4;
  }

  if (distFromCenter >= maxDistance) {
    return 0.0;
  }

  const progress = (distFromCenter - sweetSpot) / (maxDistance - sweetSpot);
  const targetGain = 0.4 * (1 - progress);
  return Math.max(0, Math.min(0.4, targetGain));
}

function updateGainFromScroll(): void {
  if (!isBreezeActive || isAudioMuted || !breezeGainNode || !breezeAudioCtx) return;

  try {
    const targetGain = computeTargetGain();
    const now = breezeAudioCtx.currentTime;
    breezeGainNode.gain.setTargetAtTime(targetGain, now, 0.08);
  } catch {}
}

/**
 * Main toggle for Oasis Breeze audio via Web Audio API.
 */
export function setOasisBreezeActive(active: boolean, muted: boolean): void {
  isBreezeActive = active;
  isAudioMuted = muted;

  const ctx = getAudioContext();

  if (!active || muted || !ctx) {
    if (breezeGainNode && ctx) {
      try {
        const now = ctx.currentTime;
        breezeGainNode.gain.setTargetAtTime(0.0, now, 0.08);
      } catch {}
    }
    if (breezeSourceNode) {
      const sourceToStop = breezeSourceNode;
      setTimeout(() => {
        try {
          sourceToStop.stop();
          sourceToStop.disconnect();
        } catch {}
      }, 160);
      breezeSourceNode = null;
      breezeGainNode = null;
    }
    if (scrollListenerAttached && typeof window !== 'undefined') {
      window.removeEventListener('scroll', updateGainFromScroll);
      window.removeEventListener('resize', updateGainFromScroll);
      scrollListenerAttached = false;
    }
    return;
  }

  // User clicked 'Feel Liwa Oasis breeze' (active & not muted)
  // 1. Resume AudioContext if suspended
  if (ctx.state === 'suspended') {
    void ctx.resume().catch(() => {});
  }

  // 2. Start the looping buffer source if not already running
  if (!breezeSourceNode) {
    try {
      const buffer = getBreezeBuffer(ctx);
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.loop = true;

      const gain = ctx.createGain();
      const now = ctx.currentTime;
      const initialTargetGain = computeTargetGain();

      gain.gain.setValueAtTime(0.0001, now);
      gain.gain.setTargetAtTime(initialTargetGain, now, 0.08);

      source.connect(gain);
      gain.connect(ctx.destination);

      source.start(now);
      breezeSourceNode = source;
      breezeGainNode = gain;
    } catch {}
  } else if (breezeGainNode) {
    try {
      const now = ctx.currentTime;
      const targetGain = computeTargetGain();
      breezeGainNode.gain.setTargetAtTime(targetGain, now, 0.08);
    } catch {}
  }

  // 3. Attach scroll listener for seamless gain adjustment
  if (!scrollListenerAttached && typeof window !== 'undefined') {
    window.addEventListener('scroll', updateGainFromScroll, { passive: true });
    window.addEventListener('resize', updateGainFromScroll, { passive: true });
    scrollListenerAttached = true;
  }
}
