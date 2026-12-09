// Pure Web Audio API tactile sound synthesizer.
// STRICT: No background music, no melodies, no musical loops.
// Subtle tactile taps and pops triggered strictly on direct user interaction.

let sharedAudioCtx: AudioContext | null = null;

function getAudioContext(): AudioContext | null {
  try {
    if (typeof window === 'undefined') return null;
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!AudioCtx) return null;
    if (!sharedAudioCtx || sharedAudioCtx.state === 'closed') {
      sharedAudioCtx = new AudioCtx();
    }
    if (sharedAudioCtx.state === 'suspended') {
      void sharedAudioCtx.resume().catch(() => {});
    }
    return sharedAudioCtx;
  } catch {
    return null;
  }
}

function safeDisconnect(nodes: AudioNode[]): void {
  for (const node of nodes) {
    try {
      node.disconnect();
    } catch {
      // Ignore already disconnected nodes
    }
  }
}

/**
 * Crisp, subtle mechanical click on standard button or tab taps (~32ms).
 */
export function playButtonClick(muted: boolean): void {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(520, now);
    osc.frequency.exponentialRampToValueAtTime(210, now + 0.028);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.045, now + 0.004);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.032);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => safeDisconnect([osc, gain]);

    osc.start(now);
    osc.stop(now + 0.036);
  } catch {
    // Non-blocking audio safeguard
  }
}

/**
 * Gentle tactile wooden loom-reed tap when weaving wool strands (~68ms).
 * Uses low damped wooden percussion resonance — never a musical melody.
 */
export function playLoomTap(muted: boolean, stepIndex = 0): void {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;

    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const baseFreq = 185 + (stepIndex % 3) * 16;

    osc.type = 'sine';
    osc.frequency.setValueAtTime(baseFreq, now);
    osc.frequency.exponentialRampToValueAtTime(92, now + 0.06);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.11, now + 0.005);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.068);

    const bufferSize = Math.max(1, Math.floor(ctx.sampleRate * 0.025));
    const noiseBuffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      output[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(980, now);
    filter.Q.setValueAtTime(1.8, now);

    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.0001, now);
    noiseGain.gain.linearRampToValueAtTime(0.04, now + 0.004);
    noiseGain.gain.exponentialRampToValueAtTime(0.0001, now + 0.026);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => safeDisconnect([osc, gain]);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.onended = () => safeDisconnect([noise, filter, noiseGain]);

    osc.start(now);
    osc.stop(now + 0.072);
    noise.start(now);
    noise.stop(now + 0.028);
  } catch {
    // Non-blocking audio safeguard
  }
}

/**
 * Soft chime-free confirmation pop when saving a route or signing up (~85ms).
 */
export function playConfirmationPop(muted: boolean): void {
  if (muted) return;
  try {
    const ctx = getAudioContext();
    if (!ctx) return;

    const now = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(270, now);
    osc.frequency.exponentialRampToValueAtTime(390, now + 0.045);
    osc.frequency.exponentialRampToValueAtTime(320, now + 0.08);

    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.linearRampToValueAtTime(0.095, now + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.085);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.onended = () => safeDisconnect([osc, gain]);

    osc.start(now);
    osc.stop(now + 0.09);
  } catch {
    // Non-blocking audio safeguard
  }
}

// Delegate oasis breeze audio lifecycle to scroll-aware oasisBreezeAudio controller
export { setOasisBreezeActive } from './oasisBreezeAudio';

