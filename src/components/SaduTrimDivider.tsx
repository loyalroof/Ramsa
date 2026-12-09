import React, { useEffect, useId, useState } from 'react';
import type { Lang } from '../i18n/translations';
import { useInViewOnce } from './ScrollReveal';

interface SaduTrimDividerProps {
  className?: string;
  compact?: boolean;
  animate?: boolean;
}

/**
 * Authentic geometric Al-Sadu woven trim divider (crimson, charcoal, alabaster, terracotta).
 * Supports a directional loom-shuttle wipe (LTR in English, RTL in Arabic) when scrolled into view,
 * or renders completely static when `animate={false}` (e.g., top site header).
 */
export const SaduTrimDivider: React.FC<SaduTrimDividerProps> = ({
  className = '',
  compact = false,
  animate = true,
}) => {
  const height = compact ? 14 : 20;
  const rawId = useId();
  const patternId = `sadu-trim-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const { ref, isVisible } = useInViewOnce<HTMLDivElement>({ threshold: 0.1, rootMargin: '0px' });

  const svgClassName = animate
    ? `w-full block sadu-trim-shuttle ${isVisible ? 'sadu-trim-visible' : ''}`
    : 'w-full block';

  return (
    <div
      ref={animate ? ref : undefined}
      className={`w-full overflow-hidden select-none ${className}`}
      aria-hidden="true"
    >
      <svg
        className={svgClassName}
        height={height}
        viewBox="0 0 800 20"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <pattern id={patternId} width="40" height="20" patternUnits="userSpaceOnUse">
            <rect width="40" height="20" className="fill-[#7A1C24] dark:fill-[#8c3b2b]" />
            <rect y="2" width="40" height="2" className="fill-[#F4F1EA] dark:fill-[#f2eadf]" />
            <rect y="16" width="40" height="2" className="fill-[#F4F1EA] dark:fill-[#f2eadf]" />
            <polygon points="0,10 10,4 20,10 10,16" className="fill-[#1C1917] dark:fill-[#1a1412]" />
            <polygon points="10,7 15,10 10,13 5,10" className="fill-[#F4F1EA] dark:fill-[#f2eadf]" />
            <polygon points="20,10 30,4 40,10 30,16" className="fill-[#A64B2A] dark:fill-[#c88a36]" />
            <polygon points="30,7 35,10 30,13 25,10" className="fill-[#1C1917] dark:fill-[#1a1412]" />
          </pattern>
        </defs>
        <rect width="800" height="20" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
};

/**
 * Vertical geometric Al-Sadu woven border strip for the left and right edges of certificates.
 * Strictly geometric Al-Sadu lozenges, stepped bands, and diamond motifs (zero living beings).
 */
export const SaduVerticalBorder: React.FC<{
  className?: string;
}> = ({ className = '' }) => {
  const rawId = useId();
  const patternId = `sadu-vert-${rawId.replace(/[^a-zA-Z0-9_-]/g, '')}`;

  return (
    <div
      className={`overflow-hidden select-none shrink-0 ${className}`}
      aria-hidden="true"
    >
      <svg
        className="w-full h-full block"
        viewBox="0 0 24 400"
        preserveAspectRatio="none"
        fill="none"
      >
        <defs>
          <pattern id={patternId} width="24" height="48" patternUnits="userSpaceOnUse">
            <rect width="24" height="48" className="fill-[#7A1C24] dark:fill-[#8c3b2b]" />
            <rect x="2.5" width="2" height="48" className="fill-[#F4F1EA] dark:fill-[#f2eadf]" />
            <rect x="19.5" width="2" height="48" className="fill-[#F4F1EA] dark:fill-[#f2eadf]" />
            <polygon points="12,0 18,12 12,24 6,12" className="fill-[#1C1917] dark:fill-[#1a1412]" />
            <polygon points="12,6 15,12 12,18 9,12" className="fill-[#F4F1EA] dark:fill-[#f2eadf]" />
            <polygon points="12,24 18,36 12,48 6,36" className="fill-[#A64B2A] dark:fill-[#c88a36]" />
            <polygon points="12,30 15,36 12,42 9,36" className="fill-[#1C1917] dark:fill-[#1a1412]" />
          </pattern>
        </defs>
        <rect width="24" height="400" fill={`url(#${patternId})`} />
      </svg>
    </div>
  );
};

/**
 * Pure geometric octagonal Al-Sadu seal emblem (12/12) for the Cultural & Heritage Certificate.
 * Contains strictly geometric diamonds, octagons, and woven rings—zero people or animals.
 */
export const SaduGeometricSeal: React.FC<{
  size?: number;
  label?: string;
}> = ({ size = 96, label = '12/12' }) => {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 120 120"
      fill="none"
      className="select-none shrink-0"
      aria-hidden="true"
    >
      <circle
        cx="60"
        cy="60"
        r="54"
        className="fill-[#FAF9F6] dark:fill-[#0B1117] stroke-[#7A1C24] dark:stroke-[#D4A36A]"
        strokeWidth="2.5"
      />
      <circle
        cx="60"
        cy="60"
        r="47"
        className="stroke-[#9C6631] dark:stroke-[#D4A36A]"
        strokeWidth="1.2"
        strokeDasharray="4 3"
      />
      <rect
        x="26"
        y="26"
        width="68"
        height="68"
        className="stroke-[#7A1C24] dark:stroke-[#E2858D]"
        strokeWidth="1.8"
        fill="none"
      />
      <rect
        x="26"
        y="26"
        width="68"
        height="68"
        transform="rotate(45 60 60)"
        className="stroke-[#1E4632] dark:stroke-[#7CD4A6]"
        strokeWidth="1.8"
        fill="none"
      />
      <polygon
        points="60,20 96,60 60,100 24,60"
        className="fill-[#7A1C24]/10 dark:fill-[#D4A36A]/15 stroke-[#9C6631] dark:stroke-[#D4A36A]"
        strokeWidth="1.2"
      />
      <circle
        cx="60"
        cy="60"
        r="24"
        className="fill-[#7A1C24] dark:fill-[#A33640] stroke-[#F4F1EA] dark:stroke-[#D4A36A]"
        strokeWidth="1.5"
      />
      <text
        x="60"
        y="64"
        textAnchor="middle"
        className="fill-[#FAF9F6] font-bold"
        style={{ fontSize: '14px', fontFamily: '"Playfair Display", Georgia, serif' }}
      >
        {label}
      </text>
    </svg>
  );
};

/**
 * Liwa Date Palm botanical silhouette with optional interactive breeze sway.
 */
export const DatePalmAccent: React.FC<{
  className?: string;
  flip?: boolean;
  swaying?: boolean;
}> = ({ className = '', flip = false, swaying = false }) => {
  return (
    <svg
      viewBox="0 0 180 180"
      className={`pointer-events-none select-none ${flip ? '-scale-x-100' : ''} ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <g className={swaying ? 'animate-palm-sway' : ''}>
        <path
          d="M28 178 C36 136, 52 96, 74 64"
          className="stroke-[#1E4632]/25 dark:stroke-[#266346]/40"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <path
          d="M35 156 L42 153 M41 136 L48 133 M48 116 L55 113 M57 96 L64 93 M65 78 L72 76"
          className="stroke-[#9C6631]/30 dark:stroke-[#D4A36A]/35"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M74 64 C54 44, 24 44, 8 62 C26 53, 50 53, 74 64 Z"
          className="fill-[#1E4632]/20 dark:fill-[#266346]/35"
        />
        <path
          d="M74 64 C62 32, 34 18, 12 24 C34 26, 56 40, 74 64 Z"
          className="fill-[#1E4632]/24 dark:fill-[#266346]/40"
        />
        <path
          d="M74 64 C80 30, 102 14, 128 16 C106 24, 88 40, 74 64 Z"
          className="fill-[#1E4632]/24 dark:fill-[#266346]/40"
        />
        <path
          d="M74 64 C98 42, 134 38, 162 56 C136 48, 104 52, 74 64 Z"
          className="fill-[#1E4632]/20 dark:fill-[#266346]/35"
        />
        <path
          d="M74 64 C106 58, 138 74, 154 98 C132 80, 104 68, 74 64 Z"
          className="fill-[#1E4632]/18 dark:fill-[#266346]/30"
        />
        <path
          d="M74 64 C52 64, 30 78, 18 100 C34 82, 54 70, 74 64 Z"
          className="fill-[#1E4632]/18 dark:fill-[#266346]/30"
        />
        <circle cx="70" cy="73" r="3" className="fill-[#9C6631]/35 dark:fill-[#D4A36A]/45" />
        <circle cx="78" cy="74" r="2.5" className="fill-[#9C6631]/35 dark:fill-[#D4A36A]/45" />
      </g>
    </svg>
  );
};

/**
 * Background Al Dhafra Night celestial layer (z-0) so twinkling desert stars
 * and animated shooting stars glide smoothly behind cards and peek through the translucent hero card.
 */
export const AlDhafraNightSky: React.FC = () => {
  const stars = [
    { top: '9%', left: '8%', size: 'w-1.5 h-1.5', color: 'bg-[#EDEAE4]', delay: '0s' },
    { top: '14%', left: '26%', size: 'w-2 h-2', color: 'bg-[#D4A36A]', delay: '0.8s' },
    { top: '18%', left: '44%', size: 'w-1.5 h-1.5', color: 'bg-[#EDEAE4]', delay: '1.6s' },
    { top: '11%', left: '63%', size: 'w-1.5 h-1.5', color: 'bg-[#EDEAE4]', delay: '2.4s' },
    { top: '21%', left: '84%', size: 'w-2 h-2', color: 'bg-[#D4A36A]', delay: '0.4s' },
    { top: '34%', left: '14%', size: 'w-1.5 h-1.5', color: 'bg-[#EDEAE4]', delay: '1.3s' },
    { top: '42%', left: '72%', size: 'w-1.5 h-1.5', color: 'bg-[#D4A36A]', delay: '2.1s' },
    { top: '53%', left: '31%', size: 'w-1.5 h-1.5', color: 'bg-[#EDEAE4]', delay: '0.9s' },
    { top: '61%', left: '88%', size: 'w-2 h-2', color: 'bg-[#EDEAE4]', delay: '2.8s' },
    { top: '74%', left: '19%', size: 'w-1.5 h-1.5', color: 'bg-[#D4A36A]', delay: '1.9s' },
    { top: '81%', left: '57%', size: 'w-1.5 h-1.5', color: 'bg-[#EDEAE4]', delay: '0.5s' },
  ];

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden hidden dark:block"
      style={{ contain: 'strict' }}
      aria-hidden="true"
    >
      {stars.map((s, idx) => (
        <span
          key={idx}
          className={`absolute rounded-full ${s.size} ${s.color} animate-twinkle shadow-[0_0_8px_rgba(237,234,228,0.65)]`}
          style={{ top: s.top, left: s.left, animationDelay: s.delay }}
        />
      ))}

      {/* Foreground diagonal shooting stars gliding across the visible page */}
      <div
        className="absolute top-[12%] right-[8%] w-32 h-[2px] rounded-full bg-gradient-to-l from-transparent via-[#EDEAE4]/85 to-[#D4A36A] shadow-[0_0_10px_rgba(212,163,106,0.75)] animate-shooting-star"
      />
      <div
        className="absolute top-[36%] right-[24%] w-28 h-[2px] rounded-full bg-gradient-to-l from-transparent via-[#EDEAE4]/80 to-[#EDEAE4] shadow-[0_0_10px_rgba(237,234,228,0.7)] animate-shooting-star"
        style={{ animationDelay: '2.4s' }}
      />
      <div
        className="absolute top-[58%] right-[12%] w-36 h-[2px] rounded-full bg-gradient-to-l from-transparent via-[#D4A36A]/80 to-[#EDEAE4] shadow-[0_0_10px_rgba(212,163,106,0.7)] animate-shooting-star"
        style={{ animationDelay: '4.6s' }}
      />
    </div>
  );
};

interface BreezeRipple {
  id: number;
  x: number;
  y: number;
}

/**
 * Interactive daytime "Liwa Morning" ambient background (z-0) with a warm terracotta-bronze
 * sunrise halo, layered Liwa crescent dunes, drifting oasis breeze wisps, floating palm motes,
 * subtle pointer parallax, and tap breeze ripples—strictly free of any yellow/mustard tints.
 */
export const LiwaMorningSky: React.FC<{ breezeActive?: boolean }> = ({ breezeActive = false }) => {
  const [parallax, setParallax] = useState({ x: 0, y: 0 });
  const [ripples, setRipples] = useState<BreezeRipple[]>([]);

  useEffect(() => {
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    if (prefersReducedMotion) return;

    let rafId = 0;
    let active = true;
    const timers = new Set<number>();

    const handlePointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch' || rafId) return;
      rafId = window.requestAnimationFrame(() => {
        if (!active) return;
        const nx = (e.clientX / Math.max(1, window.innerWidth) - 0.5) * 2;
        const ny = (e.clientY / Math.max(1, window.innerHeight) - 0.5) * 2;
        setParallax({ x: nx, y: ny });
        rafId = 0;
      });
    };

    const handlePointerDown = (e: PointerEvent) => {
      if (!active || e.pointerType === 'touch') return;
      const rippleId = Date.now() + Math.random();
      setRipples((prev) => [...prev.slice(-3), { id: rippleId, x: e.clientX, y: e.clientY }]);
      const timerId = window.setTimeout(() => {
        timers.delete(timerId);
        if (active) {
          setRipples((prev) => prev.filter((r) => r.id !== rippleId));
        }
      }, 1200);
      timers.add(timerId);
    };

    window.addEventListener('pointermove', handlePointerMove, { passive: true });
    window.addEventListener('pointerdown', handlePointerDown, { passive: true });
    return () => {
      active = false;
      if (rafId) window.cancelAnimationFrame(rafId);
      timers.forEach((id) => window.clearTimeout(id));
      timers.clear();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerdown', handlePointerDown);
    };
  }, []);

  const motes = [
    { top: '14%', left: '11%', size: 'w-2.5 h-1.5', color: 'bg-[#1E4632]/30', delay: '0s' },
    { top: '22%', left: '34%', size: 'w-2 h-2', color: 'bg-[#9C6631]/30', delay: '1.1s' },
    { top: '16%', left: '66%', size: 'w-3 h-1.5', color: 'bg-[#1E4632]/25', delay: '2.2s' },
    { top: '31%', left: '84%', size: 'w-2 h-2', color: 'bg-[#A64B2A]/28', delay: '0.7s' },
    { top: '46%', left: '16%', size: 'w-2.5 h-1.5', color: 'bg-[#9C6631]/28', delay: '1.8s' },
    { top: '54%', left: '75%', size: 'w-2 h-2', color: 'bg-[#1E4632]/28', delay: '2.9s' },
    { top: '68%', left: '28%', size: 'w-3 h-1.5', color: 'bg-[#A64B2A]/24', delay: '1.4s' },
    { top: '76%', left: '62%', size: 'w-2 h-2', color: 'bg-[#1E4632]/25', delay: '0.4s' },
  ];

  return (
    <div
      className="pointer-events-none fixed inset-0 z-0 overflow-hidden block dark:hidden"
      style={{ contain: 'strict' }}
      aria-hidden="true"
    >
      {/* Warm bronze-terracotta desert sunrise halo (responds smoothly to cursor) */}
      <div
        className="absolute -top-24 right-[-6%] w-[360px] sm:w-[460px] h-[360px] sm:h-[460px] rounded-full transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${parallax.x * -16}px, ${parallax.y * -12}px, 0)`,
        }}
      >
        <div
          className="w-full h-full rounded-full animate-sun-breathe"
          style={{
            background:
              'radial-gradient(circle, rgba(166,75,42,0.16) 0%, rgba(156,102,49,0.10) 42%, rgba(250,249,246,0) 72%)',
          }}
        />
      </div>

      {/* Secondary soft palm-green oasis mist glow on the opposite horizon */}
      <div
        className="absolute top-[28%] -left-24 w-[320px] h-[320px] rounded-full transition-transform duration-500 ease-out"
        style={{
          transform: `translate3d(${parallax.x * 12}px, ${parallax.y * 10}px, 0)`,
          background:
            'radial-gradient(circle, rgba(30,70,50,0.08) 0%, rgba(156,102,49,0.05) 45%, rgba(250,249,246,0) 74%)',
        }}
      />

      {/* Drifting Oasis Breeze Wisps */}
      <svg
        viewBox="0 0 1200 400"
        className={`absolute top-[10%] left-0 w-[125%] h-56 transition-opacity duration-500 ${
          breezeActive ? 'opacity-90' : 'opacity-65'
        } animate-breeze-drift`}
        fill="none"
        preserveAspectRatio="none"
      >
        <path
          d="M-40 120 C 220 70, 440 165, 720 115 C 940 75, 1080 135, 1240 100"
          stroke="#9C6631"
          strokeOpacity="0.14"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <path
          d="M-20 190 C 280 230, 520 140, 820 190 C 1020 225, 1120 160, 1260 175"
          stroke="#1E4632"
          strokeOpacity="0.12"
          strokeWidth="1.5"
          strokeDasharray="10 8"
          strokeLinecap="round"
        />
      </svg>

      {/* Floating Desert Botanical & Sunlight Motes */}
      {motes.map((m, idx) => (
        <span
          key={idx}
          className={`absolute rounded-full ${m.size} ${m.color} animate-mote-float`}
          style={{
            top: m.top,
            left: m.left,
            animationDelay: m.delay,
            animationDuration: breezeActive ? '4.2s' : '6.8s',
          }}
        />
      ))}

      {/* Subtle Interactive Pointer Breeze Ripples */}
      {ripples.map((r) => (
        <span
          key={r.id}
          className="absolute w-24 h-24 rounded-full border border-[#9C6631]/35 bg-[#A64B2A]/5 animate-breeze-ripple"
          style={{ left: r.x, top: r.y }}
        />
      ))}

      {/* Layered Liwa Crescent Dune Horizon Silhouettes along bottom */}
      <svg
        viewBox="0 0 1440 220"
        preserveAspectRatio="none"
        className="absolute bottom-10 left-0 w-full h-36 sm:h-48 transition-transform duration-300 ease-out"
        style={{
          transform: `translate3d(${parallax.x * 10}px, ${parallax.y * 5}px, 0)`,
        }}
        fill="none"
      >
        <path
          d="M0 145 C 240 95, 420 175, 720 128 C 980 86, 1220 155, 1440 112 V 220 H 0 Z"
          fill="#E9E0D4"
          fillOpacity="0.55"
        />
        <path
          d="M0 175 C 310 132, 580 195, 910 152 C 1140 122, 1300 170, 1440 145 V 220 H 0 Z"
          fill="#E1D4C4"
          fillOpacity="0.52"
        />
      </svg>
    </div>
  );
};

/**
 * Custom editorial architectural SVG illustration for Al Sila Traditional Craft Souq.
 */
export const AlSilaSouqArtwork: React.FC = () => {
  return (
    <div className="relative w-full h-full bg-[#EFECE6] dark:bg-[#0F161D] flex items-center justify-center overflow-hidden">
      <svg
        viewBox="0 0 480 270"
        className="w-full h-full object-cover"
        role="img"
        aria-label="Architectural illustration of Al Sila Traditional Craft Souq limestone arches and Al-Sadu canopies"
      >
        <rect width="480" height="270" className="fill-[#ECE8E1] dark:fill-[#0F161D]" />
        <rect y="205" width="480" height="65" className="fill-[#DED8CE] dark:fill-[#16202B]" />
        <path
          d="M36 205 V108 C36 74 74 58 96 58 C118 58 156 74 156 108 V205 H36 Z"
          className="fill-[#FAF9F6] dark:fill-[#1B2632] stroke-[#C9C1B4] dark:stroke-[#2D3C4C]"
          strokeWidth="2"
        />
        <path
          d="M180 205 V92 C180 54 218 38 240 38 C262 38 300 54 300 92 V205 H180 Z"
          className="fill-[#FAF9F6] dark:fill-[#1B2632] stroke-[#C9C1B4] dark:stroke-[#2D3C4C]"
          strokeWidth="2"
        />
        <path
          d="M324 205 V108 C324 74 362 58 384 58 C406 58 444 74 444 108 V205 H324 Z"
          className="fill-[#FAF9F6] dark:fill-[#1B2632] stroke-[#C9C1B4] dark:stroke-[#2D3C4C]"
          strokeWidth="2"
        />
        <path
          d="M54 205 V116 C54 90 78 78 96 78 C114 78 138 90 138 116 V205 Z"
          className="fill-[#7A1C24]/15 dark:fill-[#E2858D]/15"
        />
        <path
          d="M198 205 V102 C198 72 222 60 240 60 C258 60 282 72 282 102 V205 Z"
          className="fill-[#1E4632]/15 dark:fill-[#266346]/25"
        />
        <path
          d="M342 205 V116 C342 90 366 78 384 78 C402 78 426 90 426 116 V205 Z"
          className="fill-[#9C6631]/15 dark:fill-[#D4A36A]/18"
        />
        <rect x="216" y="108" width="48" height="72" rx="2" className="fill-[#7A1C24] dark:fill-[#A33640]" />
        <polygon points="240,116 254,132 240,148 226,132" className="fill-[#F4F1EA]" />
        <polygon points="240,123 247,132 240,141 233,132" className="fill-[#1C1917]" />
        <polygon points="240,150 254,166 240,180 226,166" className="fill-[#A64B2A]" />
        <ellipse cx="102" cy="215" rx="22" ry="7" className="fill-[#9C6631] dark:fill-[#B57B40]" />
        <path d="M84 215 L88 232 H116 L120 215 Z" className="fill-[#C2A482] dark:fill-[#8F7050]" />
        <ellipse cx="384" cy="215" rx="20" ry="6" className="fill-[#1E4632] dark:fill-[#266346]" />
        <path d="M368 215 L371 230 H397 L400 215 Z" className="fill-[#C2A482] dark:fill-[#8F7050]" />
        <rect x="0" y="18" width="480" height="8" className="fill-[#7A1C24] dark:fill-[#8F2933]" />
        <line x1="0" y1="22" x2="480" y2="22" stroke="#F4F1EA" strokeWidth="1.5" strokeDasharray="8 8" />
      </svg>
    </div>
  );
};

import type { CraftId } from '../types';
import { CRAFT_BADGES } from '../data/heritageData';

/**
 * Custom bespoke Heritage Badge Emblem SVG unique to each of the 7 Emirati crafts.
 */
export const CraftBadgeArtwork: React.FC<{
  craftId: CraftId;
  locked?: boolean;
  size?: number;
}> = ({ craftId, locked = false, size = 76 }) => {
  const opacityClass = locked ? 'opacity-40 grayscale' : '';
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 80 80"
      fill="none"
      className={opacityClass}
      aria-hidden="true"
    >
      {craftId === 'al-sadu' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#7A1C24] dark:fill-[#A33640] stroke-[#9C6631] dark:stroke-[#D4A36A]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="30" stroke="#F4F1EA" strokeWidth="1" strokeDasharray="3 3" />
          <polygon points="40,14 64,40 40,66 16,40" className="fill-[#1C1917] stroke-[#F4F1EA]" strokeWidth="1.5" />
          <polygon points="40,23 55,40 40,57 25,40" className="fill-[#A64B2A] dark:fill-[#D4A36A]" />
          <polygon points="40,31 48,40 40,49 32,40" className="fill-[#F4F1EA]" />
        </>
      )}

      {craftId === 'khoos' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#1E4632] dark:fill-[#266346] stroke-[#D4A36A]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="29" fill="none" stroke="#EDEAE4" strokeWidth="4.5" strokeDasharray="6 3" />
          <circle cx="40" cy="40" r="20" fill="none" stroke="#7A1C24" strokeWidth="4" strokeDasharray="5 2.5" />
          <circle cx="40" cy="40" r="11" fill="#D8CDB8" stroke="#9C6631" strokeWidth="2" />
          <circle cx="40" cy="40" r="4" fill="#1E4632" />
        </>
      )}

      {craftId === 'liwa-dates' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#9C6631] dark:fill-[#7D4E22] stroke-[#EDEAE4]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="31" stroke="#F4F1EA" strokeWidth="1" strokeDasharray="2 3" />
          {/* Three Liwa date fruits (Khalas, Dabbas, Fardh) */}
          <ellipse cx="29" cy="43" rx="7" ry="12" transform="rotate(-18 29 43)" fill="#D49A5A" stroke="#1C1917" strokeWidth="1.2" />
          <ellipse cx="51" cy="43" rx="7" ry="12" transform="rotate(18 51 43)" fill="#5A1F24" stroke="#F4F1EA" strokeWidth="1.2" />
          <ellipse cx="40" cy="39" rx="8" ry="13.5" fill="#B56A2B" stroke="#F4F1EA" strokeWidth="1.5" />
          <path d="M40 24 C36 18, 28 17, 25 21 M40 24 C44 18, 52 17, 55 21" stroke="#1E4632" strokeWidth="2.5" strokeLinecap="round" />
        </>
      )}

      {craftId === 'kharas' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#A64B2A] dark:fill-[#873C20] stroke-[#D4A36A]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="30" stroke="#F4F1EA" strokeWidth="1" strokeDasharray="4 2" />
          {/* Fired clay Kharas pot + amber dibs drop */}
          <path d="M29 25 H51 L48 31 C55 37, 56 54, 46 61 H34 C24 54, 25 37, 32 31 Z" fill="#D99B66" stroke="#1C1917" strokeWidth="1.5" />
          <rect x="28" y="22" width="24" height="4.5" rx="2" fill="#7A1C24" stroke="#F4F1EA" strokeWidth="1" />
          <path d="M40 37 C43.5 42, 45 46, 40 50 C35 46, 36.5 42, 40 37 Z" fill="#5A1F24" />
        </>
      )}

      {craftId === 'dallah' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#1C1917] dark:fill-[#131B24] stroke-[#D4A36A]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="30" stroke="#D4A36A" strokeWidth="1" strokeDasharray="3 3" />
          {/* Emirati brass Dallah silhouette */}
          <path d="M32 58 H48 L46 43 C49 38, 46 31, 40 31 C34 31, 31 38, 34 43 Z" fill="#D4A36A" />
          <path d="M35 31 L40 20 L45 31 Z" fill="#9C6631" />
          <path d="M33 41 C23 39, 20 31, 18 27 C22 30, 27 34, 34 36" stroke="#D4A36A" strokeWidth="3" strokeLinecap="round" fill="none" />
          <path d="M46 36 C54 36, 56 49, 46 53" stroke="#D4A36A" strokeWidth="2.5" fill="none" />
          <circle cx="24" cy="54" r="4.5" fill="#EDEAE4" />
        </>
      )}

      {craftId === 'tallie' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#7A1C24] dark:fill-[#8F2933] stroke-[#EDEAE4]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="30" stroke="#D4A36A" strokeWidth="1.2" />
          {/* Interlocking metallic silver & crimson Tallie braid */}
          <path d="M22 28 L58 52 M58 28 L22 52" stroke="#EDEAE4" strokeWidth="4" strokeLinecap="round" />
          <path d="M22 40 L40 22 L58 40 L40 58 Z" stroke="#D4A36A" strokeWidth="2.5" fill="none" />
          <circle cx="40" cy="40" r="6" fill="#1C1917" stroke="#EDEAE4" strokeWidth="1.5" />
        </>
      )}

      {craftId === 'bukhoor' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#1E4632] dark:fill-[#1A3D2C] stroke-[#D4A36A]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="30" stroke="#EDEAE4" strokeWidth="1" strokeDasharray="3 3" />
          {/* Clay Mabkhara burner + fragrant rising smoke */}
          <path d="M26 39 H54 L49 48 H31 Z" fill="#C87654" stroke="#EDEAE4" strokeWidth="1.2" />
          <path d="M35 48 L32 60 H48 L45 48 Z" fill="#9C6631" stroke="#EDEAE4" strokeWidth="1.2" />
          <path d="M34 33 C31 28, 37 25, 34 19" stroke="#EDEAE4" strokeWidth="2" strokeLinecap="round" fill="none" />
          <path d="M40 32 C37 26, 43 22, 40 16" stroke="#D4A36A" strokeWidth="2.2" strokeLinecap="round" fill="none" />
          <path d="M46 33 C43 28, 49 25, 46 19" stroke="#EDEAE4" strokeWidth="2" strokeLinecap="round" fill="none" />
        </>
      )}

      {craftId === 'al-burqa' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#243252] dark:fill-[#1B2742] stroke-[#D4A36A]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="30" stroke="#EDEAE4" strokeWidth="1" strokeDasharray="3 3" />
          {/* Emirati Al-Burqa silhouette + central wooden Saif bridge + crimson Al-Shubuq cords */}
          <path d="M16 32 L38 25 L42 25 L64 32 L61 52 L41 50 L39 50 L19 52 Z" fill="#172036" stroke="#9C6631" strokeWidth="1.4" />
          <ellipse cx="29" cy="36" rx="7" ry="4" fill="#EDEAE4" />
          <ellipse cx="51" cy="36" rx="7" ry="4" fill="#EDEAE4" />
          <rect x="38" y="21" width="4" height="36" rx="2" fill="#9C6631" stroke="#EDEAE4" strokeWidth="1" />
          <path d="M16 34 C12 42, 14 54, 19 59 M64 34 C68 42, 66 54, 61 59" stroke="#7A1C24" strokeWidth="2.2" strokeLinecap="round" />
        </>
      )}

      {craftId === 'al-qirba' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#7A3E1D] dark:fill-[#5E2F15] stroke-[#D4A36A]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="30" stroke="#EDEAE4" strokeWidth="1" strokeDasharray="4 2" />
          {/* Traditional leather Qirba waterskin + cool water droplet */}
          <path d="M23 34 C17 44, 21 56, 33 58 C46 59, 58 49, 57 38 L62 28 L55 24 L48 31 C38 27, 28 28, 23 34 Z" fill="#A65E32" stroke="#EDEAE4" strokeWidth="1.4" />
          <path d="M26 52 L54 34" stroke="#EDEAE4" strokeWidth="1.4" strokeDasharray="3 2.5" />
          <path d="M39 36 C42 41, 44 45, 39 49 C34 45, 36 41, 39 36 Z" fill="#8BA7B5" stroke="#EDEAE4" strokeWidth="1" />
        </>
      )}

      {craftId === 'falconry' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#7A1C24] dark:fill-[#8F2933] stroke-[#D4A36A]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="30" stroke="#EDEAE4" strokeWidth="1" strokeDasharray="3 3" />
          {/* Molded leather Burqu' falcon hood with top plume */}
          <path d="M40 16 L37 24 H43 Z" fill="#D4A36A" />
          <path d="M25 50 C25 32, 32 25, 40 25 C48 25, 55 32, 55 50 Z" fill="#6E3B23" stroke="#EDEAE4" strokeWidth="1.4" />
          <path d="M35 50 C35 42, 45 42, 45 50" fill="#1C1917" stroke="#D4A36A" strokeWidth="1.2" />
          <rect x="23" y="50" width="34" height="5" rx="2.5" fill="#9C6631" stroke="#EDEAE4" strokeWidth="1" />
          <path d="M27 55 L21 63 M53 55 L59 63" stroke="#EDEAE4" strokeWidth="2" strokeLinecap="round" />
        </>
      )}

      {craftId === 'mukhallat' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#9C6631] dark:fill-[#7D4E22] stroke-[#EDEAE4]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="30" stroke="#D4A36A" strokeWidth="1" strokeDasharray="2 3" />
          {/* Cut-glass Tolah perfume bottle + amber elixir */}
          <rect x="35" y="16" width="10" height="8" rx="2" fill="#EDEAE4" stroke="#1C1917" strokeWidth="1" />
          <rect x="33" y="24" width="14" height="5" rx="1.5" fill="#D4A36A" stroke="#1C1917" strokeWidth="1" />
          <path d="M26 35 L33 29 H47 L54 35 V57 C54 60, 51 62, 48 62 H32 C29 62, 26 60, 26 57 Z" fill="#EDEAE4" fillOpacity="0.92" stroke="#1C1917" strokeWidth="1.4" />
          <rect x="29" y="42" width="22" height="17" rx="2" fill="#9C4A1A" />
          <polygon points="40,34 45,39 40,44 35,39" fill="#7A1C24" />
        </>
      )}

      {craftId === 'al-mandoos' && (
        <>
          <circle cx="40" cy="40" r="37" className="fill-[#1C1917] dark:fill-[#131B24] stroke-[#D4A36A]" strokeWidth="2.5" />
          <circle cx="40" cy="40" r="30" stroke="#D4A36A" strokeWidth="1" strokeDasharray="3 3" />
          {/* Carved Cedar & Brass-Studded Mandoos Chest */}
          <rect x="19" y="28" width="42" height="30" rx="2.5" fill="#6E3B23" stroke="#D4A36A" strokeWidth="1.6" />
          <line x1="19" y1="36" x2="61" y2="36" stroke="#D4A36A" strokeWidth="2" />
          <line x1="30" y1="28" x2="30" y2="58" stroke="#D4A36A" strokeWidth="2" />
          <line x1="50" y1="28" x2="50" y2="58" stroke="#D4A36A" strokeWidth="2" />
          <circle cx="40" cy="39" r="4" fill="#D4A36A" stroke="#1C1917" strokeWidth="1" />
          <circle cx="24" cy="32" r="1.5" fill="#EDEAE4" />
          <circle cx="56" cy="32" r="1.5" fill="#EDEAE4" />
          <circle cx="24" cy="52" r="1.5" fill="#EDEAE4" />
          <circle cx="56" cy="52" r="1.5" fill="#EDEAE4" />
        </>
      )}
    </svg>
  );
};

/**
 * Custom Al Dhafra Heritage Explorer Badge card shown upon finishing a craft mini-game.
 */
export const HeritageExplorerBadge: React.FC<{
  craftId?: CraftId;
  craftTitle: string;
  lang?: Lang;
}> = ({ craftId = 'al-sadu', craftTitle, lang = 'en' }) => {
  const badge = CRAFT_BADGES[craftId];
  return (
    <div className="flex flex-col sm:flex-row items-center gap-4 p-5 rounded-2xl bg-[#FAF9F6] dark:bg-[#0F161D] border border-[#E6E2DC] dark:border-[#24313F]">
      <div className="shrink-0">
        <CraftBadgeArtwork craftId={craftId} size={76} />
      </div>
      <div className="text-center sm:text-start">
        <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#9C6631] dark:text-[#D4A36A]">
          {lang === 'ar' ? 'تم الحصول على وسام الحرفة' : 'UNIQUE HERITAGE BADGE UNLOCKED'}
        </p>
        <h4 className="font-editorial text-xl font-bold text-[#7A1C24] dark:text-[#E2858D] mt-0.5">
          {lang === 'ar' ? badge.arabicTitle : badge.title}
        </h4>
        <p className="text-xs font-medium text-[#1E4632] dark:text-[#7CD4A6] mt-0.5">
          {lang === 'ar' ? badge.arabicSubtitle : badge.subtitle}
        </p>
        <p className="text-sm text-[#57534E] dark:text-[#9BA8B5] mt-1">
          {lang === 'ar' ? badge.arabicDescription : badge.description}{' '}
          <span className="font-amiri font-bold text-[#1C1917] dark:text-[#EDEAE4]">({craftTitle})</span>
        </p>
      </div>
    </div>
  );
};
