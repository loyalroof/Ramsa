import React from 'react';
import ramsaLogoImg from '../assets/images/ramsa_logo.png';
import craftSaduImg from '../assets/images/craft_al_sadu_1796079464656.jpg';
import craftKhoosImg from '../assets/images/craft_khoos_basket_1796079464991.jpg';
import craftDatesImg from '../assets/images/craft_liwa_dates_dallah_1796079465927.jpg';
import craftBukhoorImg from '../assets/images/craft_bukhoor_mabkhara_1796080186535.jpg';
import type { Lang } from '../i18n/translations';

interface HeroHeritageIllustrationProps {
  lang?: Lang;
  onScanClick?: () => void;
}

interface RoseClusterProps {
  cx: number;
  cy: number;
  scale?: number;
  rotate?: number;
}

const DarkRedRose: React.FC<RoseClusterProps> = ({ cx, cy, scale = 1, rotate = 0 }) => (
  <g transform={`translate(${cx}, ${cy}) rotate(${rotate}) scale(${scale})`}>
    <path
      d="M0,-20 C11,-22 20,-12 18,-2 C22,8 14,19 2,18 C-9,22 -20,14 -18,2 C-22,-9 -12,-21 0,-20 Z"
      fill="url(#ramsaRoseOuter)"
      stroke="#3f1015"
      strokeWidth="0.6"
    />
    <path
      d="M-12,-8 C-6,-17 8,-17 13,-7 C17,2 11,13 0,14 C-11,13 -16,2 -12,-8 Z"
      fill="url(#ramsaRoseMid)"
    />
    <path
      d="M-13,3 C-14,-6 -4,-13 5,-10 C13,-7 14,5 6,11 C-2,16 -12,11 -13,3 Z"
      fill="#8b1e24"
      fillOpacity="0.88"
    />
    <path
      d="M-9,-3 C-5,-10 5,-10 9,-2 C11,4 6,10 -1,9 C-7,9 -11,3 -9,-3 Z"
      fill="#6e262c"
      stroke="#a8363e"
      strokeOpacity="0.45"
      strokeWidth="0.7"
    />
    <path
      d="M-5,-1 C-3,-6 4,-6 6,-1 C7,3 3,7 -2,6 C-5,5 -7,2 -5,-1 Z"
      fill="#4c1318"
    />
    <path
      d="M-3,-2 C0,-5 4,-3 4,0 C4,3 0,4 -2,2"
      fill="none"
      stroke="#a8363e"
      strokeOpacity="0.7"
      strokeWidth="1"
      strokeLinecap="round"
    />
    <circle cx="0.5" cy="0" r="1.8" fill="#360c10" />
  </g>
);

const RoseBud: React.FC<RoseClusterProps> = ({ cx, cy, scale = 1, rotate = 0 }) => (
  <g transform={`translate(${cx}, ${cy}) rotate(${rotate}) scale(${scale})`}>
    <path
      d="M-5,6 Q0,13 5,6 Q2,9 0,14 Q-2,9 -5,6 Z"
      fill="#4c6955"
    />
    <path
      d="M-6,4 C-8,-5 -3,-12 0,-13 C3,-12 8,-5 6,4 C3,8 -3,8 -6,4 Z"
      fill="#6e262c"
      stroke="#3f1015"
      strokeWidth="0.5"
    />
    <path
      d="M-3,3 C-4,-4 -1,-10 1,-11 C4,-8 5,-1 3,4 Z"
      fill="#8b1e24"
    />
    <path
      d="M-1,-8 Q2,-4 1,2"
      fill="none"
      stroke="#b0434a"
      strokeOpacity="0.55"
      strokeWidth="0.8"
      strokeLinecap="round"
    />
  </g>
);

const SageLeaf: React.FC<{ x: number; y: number; rotate?: number; scale?: number; tone?: 'dark' | 'mid' | 'light' }> = ({
  x,
  y,
  rotate = 0,
  scale = 1,
  tone = 'mid',
}) => {
  const fill = tone === 'dark' ? '#486652' : tone === 'light' ? '#70907a' : '#5c7c66';
  return (
    <g transform={`translate(${x}, ${y}) rotate(${rotate}) scale(${scale})`}>
      <path
        d="M0,0 C7,-6 18,-6 24,0 C18,6 7,6 0,0 Z"
        fill={fill}
        stroke="#395241"
        strokeOpacity="0.45"
        strokeWidth="0.5"
      />
      <path
        d="M1,0 Q12,-0.6 22,0"
        fill="none"
        stroke="#9bb8a3"
        strokeOpacity="0.5"
        strokeWidth="0.6"
        strokeLinecap="round"
      />
    </g>
  );
};

export const HeroHeritageIllustration: React.FC<HeroHeritageIllustrationProps> = ({
  lang,
  onScanClick,
}) => {
  const ariaLabel =
    lang === 'ar'
      ? 'امسح الحرفة أو المنتج — عرض لجهاز لوحي وهاتف ذكي يعرضان واجهة مسح الحرف في منصة رمسة'
      : 'Scan Craft or Product — Tablet and smartphone pair displaying Ramsa’s Scan Craft or Product interface';

  const svgContent = (
    <svg
      viewBox="0 0 560 400"
      role={onScanClick ? undefined : 'img'}
      aria-label={onScanClick ? undefined : ariaLabel}
      aria-hidden={onScanClick ? true : undefined}
      className={`block w-full max-w-full h-auto bg-transparent transition-[filter] duration-200 drop-shadow-[0_14px_26px_rgba(28,25,23,0.14)] dark:drop-shadow-[0_18px_34px_rgba(0,0,0,0.68)] ${
        onScanClick
          ? 'group-hover:drop-shadow-[0_18px_32px_rgba(122,28,36,0.2)] dark:group-hover:drop-shadow-[0_22px_38px_rgba(216,155,72,0.24)]'
          : ''
      }`}
    >
        <defs>
          {/* Metallic device bezel */}
          <linearGradient id="ramsaDeviceBezel" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#342a23" />
            <stop offset="55%" stopColor="#1d1814" />
            <stop offset="100%" stopColor="#110e0c" />
          </linearGradient>

          {/* Woven Khoos palm frond gradient */}
          <linearGradient id="ramsaKhoosPalm" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor="#efe0be" />
            <stop offset="55%" stopColor="#d4b378" />
            <stop offset="100%" stopColor="#9c7a42" />
          </linearGradient>

          {/* Rich dark-red rose gradients */}
          <radialGradient id="ramsaRoseOuter" cx="42%" cy="38%" r="65%">
            <stop offset="0%" stopColor="#8b1e24" />
            <stop offset="60%" stopColor="#6e262c" />
            <stop offset="100%" stopColor="#461318" />
          </radialGradient>
          <radialGradient id="ramsaRoseMid" cx="45%" cy="40%" r="60%">
            <stop offset="0%" stopColor="#9c2930" />
            <stop offset="65%" stopColor="#6e262c" />
            <stop offset="100%" stopColor="#4b151a" />
          </radialGradient>

          {/* Liwa date amber-mahogany gradient */}
          <radialGradient id="ramsaDateGloss" cx="35%" cy="30%" r="70%">
            <stop offset="0%" stopColor="#cc7c32" />
            <stop offset="55%" stopColor="#8f4616" />
            <stop offset="100%" stopColor="#522209" />
          </radialGradient>

          {/* Grounded soft shadows for crafts & overlapping devices */}
          <filter id="ramsaSoftCraftShadow" x="-15%" y="-15%" width="135%" height="135%">
            <feDropShadow dx="0" dy="5" stdDeviation="5" floodColor="#140f0c" floodOpacity="0.26" />
          </filter>
          <filter id="ramsaDeviceLift" x="-12%" y="-12%" width="130%" height="130%">
            <feDropShadow dx="0" dy="8" stdDeviation="7" floodColor="#140f0c" floodOpacity="0.32" />
          </filter>

          {/* Screen Clip Paths */}
          <clipPath id="ramsaTabletScreenClip">
            <rect x="127" y="53" width="190" height="248" rx="9" />
          </clipPath>
          <clipPath id="ramsaPhoneScreenClip">
            <rect x="311" y="135" width="122" height="226" rx="14" />
          </clipPath>

          {/* Sadu Runner Clip Path */}
          <clipPath id="ramsaSaduRunnerClip">
            <rect x="44" y="238" width="472" height="108" rx="4" />
          </clipPath>

          {/* Thumbnail Rounded Clip Paths */}
          <clipPath id="ramsaThumbTab1">
            <rect x="139" y="250" width="14" height="14" rx="2.5" />
          </clipPath>
          <clipPath id="ramsaThumbTab2">
            <rect x="225" y="250" width="14" height="14" rx="2.5" />
          </clipPath>
          <clipPath id="ramsaThumbTab3">
            <rect x="139" y="273" width="14" height="14" rx="2.5" />
          </clipPath>
          <clipPath id="ramsaThumbTab4">
            <rect x="225" y="273" width="14" height="14" rx="2.5" />
          </clipPath>

          <clipPath id="ramsaThumbMob1">
            <rect x="323" y="309" width="11" height="11" rx="2" />
          </clipPath>
          <clipPath id="ramsaThumbMob2">
            <rect x="375" y="309" width="11" height="11" rx="2" />
          </clipPath>
        </defs>

        {/* ============================================================
            1. BASE / UNDERLAY: TEXTURED AL-SADU WOVEN TEXTILE RUNNER
           ============================================================ */}
        <g id="ramsa-sadu-runner" transform="rotate(-3.2 280 292)" filter="url(#ramsaSoftCraftShadow)">
          {/* Left & Right Braided Tassel Fringes */}
          <g stroke="#e8dfd1" strokeWidth="1.5" strokeLinecap="round" opacity="0.88">
            <line x1="28" y1="244" x2="44" y2="244" />
            <line x1="25" y1="252" x2="44" y2="252" />
            <line x1="27" y1="260" x2="44" y2="260" />
            <line x1="24" y1="268" x2="44" y2="268" />
            <line x1="28" y1="276" x2="44" y2="276" />
            <line x1="25" y1="284" x2="44" y2="284" />
            <line x1="27" y1="292" x2="44" y2="292" />
            <line x1="25" y1="300" x2="44" y2="300" />
            <line x1="28" y1="308" x2="44" y2="308" />
            <line x1="25" y1="316" x2="44" y2="316" />
            <line x1="27" y1="324" x2="44" y2="324" />
            <line x1="25" y1="332" x2="44" y2="332" />
            <line x1="28" y1="340" x2="44" y2="340" />

            <line x1="516" y1="244" x2="532" y2="244" />
            <line x1="516" y1="252" x2="535" y2="252" />
            <line x1="516" y1="260" x2="533" y2="260" />
            <line x1="516" y1="268" x2="536" y2="268" />
            <line x1="516" y1="276" x2="532" y2="276" />
            <line x1="516" y1="284" x2="535" y2="284" />
            <line x1="516" y1="292" x2="533" y2="292" />
            <line x1="516" y1="300" x2="535" y2="300" />
            <line x1="516" y1="308" x2="532" y2="308" />
            <line x1="516" y1="316" x2="535" y2="316" />
            <line x1="516" y1="324" x2="533" y2="324" />
            <line x1="516" y1="332" x2="535" y2="332" />
            <line x1="516" y1="340" x2="532" y2="340" />
          </g>

          {/* Main Runner Body */}
          <g clipPath="url(#ramsaSaduRunnerClip)">
            <rect x="44" y="238" width="472" height="108" fill="#6e262c" />
            <rect x="44" y="246" width="472" height="7" fill="#1f1916" />
            <rect x="44" y="253" width="472" height="3.5" fill="#d89b48" />
            <rect x="44" y="256.5" width="472" height="14" fill="#f3ede2" />
            <rect x="44" y="270.5" width="472" height="4" fill="#c86450" />
            <rect x="44" y="274.5" width="472" height="35" fill="#231c18" />
            <rect x="44" y="309.5" width="472" height="4" fill="#c86450" />
            <rect x="44" y="313.5" width="472" height="14" fill="#f3ede2" />
            <rect x="44" y="327.5" width="472" height="3.5" fill="#d89b48" />
            <rect x="44" y="331" width="472" height="7" fill="#1f1916" />

            <path
              d="M44 263.5 L60 258 L76 263.5 L60 269 Z M76 263.5 L92 258 L108 263.5 L92 269 Z M108 263.5 L124 258 L140 263.5 L124 269 Z M428 263.5 L444 258 L460 263.5 L444 269 Z M460 263.5 L476 258 L492 263.5 L476 269 Z M492 263.5 L508 258 L524 263.5 L508 269 Z"
              fill="#6e262c"
            />
            <path
              d="M44 320.5 L60 315 L76 320.5 L60 326 Z M76 320.5 L92 315 L108 320.5 L92 326 Z M108 320.5 L124 315 L140 320.5 L124 326 Z M428 320.5 L444 315 L460 320.5 L444 326 Z M460 320.5 L476 315 L492 320.5 L476 326 Z M492 320.5 L508 315 L524 320.5 L508 326 Z"
              fill="#6e262c"
            />
            <path
              d="M48 292 L66 277 L84 292 L66 307 Z M84 292 L102 277 L120 292 L102 307 Z M440 292 L458 277 L476 292 L458 307 Z M476 292 L494 277 L512 292 L494 307 Z"
              fill="#f3ede2"
            />
            <path
              d="M57 292 L66 284 L75 292 L66 300 Z M93 292 L102 284 L111 292 L102 300 Z M449 292 L458 284 L467 292 L458 300 Z M485 292 L494 284 L503 292 L494 300 Z"
              fill="#8b1e24"
            />

            <line x1="44" y1="242" x2="516" y2="242" stroke="#f5efe6" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="2 3" />
            <line x1="44" y1="342" x2="516" y2="342" stroke="#f5efe6" strokeOpacity="0.22" strokeWidth="1" strokeDasharray="2 3" />
          </g>
          <rect
            x="44"
            y="238"
            width="472"
            height="108"
            rx="4"
            fill="none"
            stroke="#3a251c"
            strokeOpacity="0.45"
            strokeWidth="1"
          />
        </g>

        {/* ============================================================
            2. BACKGROUND PERIMETER FLORAL CLUSTERS (BEHIND DEVICES)
           ============================================================ */}
        <g id="ramsa-floral-top-left" filter="url(#ramsaSoftCraftShadow)">
          <SageLeaf x={115} y={48} rotate={-142} scale={1.15} tone="dark" />
          <SageLeaf x={108} y={64} rotate={-168} scale={1.05} tone="mid" />
          <SageLeaf x={125} y={38} rotate={-110} scale={0.95} tone="light" />
          <SageLeaf x={92} y={84} rotate={165} scale={1.0} tone="dark" />
          <SageLeaf x={135} y={36} rotate={-65} scale={0.9} tone="mid" />

          <path
            d="M120,56 Q96,42 74,40"
            fill="none"
            stroke="#486652"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <RoseBud cx={73} cy={38} scale={0.85} rotate={-48} />
          <RoseBud cx={136} cy={28} scale={0.78} rotate={18} />
          <DarkRedRose cx={102} cy={54} scale={0.96} rotate={-15} />
        </g>

        <g id="ramsa-floral-top-right" filter="url(#ramsaSoftCraftShadow)">
          <SageLeaf x={430} y={134} rotate={-36} scale={1.1} tone="dark" />
          <SageLeaf x={436} y={150} rotate={-8} scale={1.0} tone="mid" />
          <SageLeaf x={418} y={120} rotate={-68} scale={0.95} tone="light" />
          <path
            d="M428,136 Q456,114 474,98"
            fill="none"
            stroke="#486652"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <RoseBud cx={475} cy={97} scale={0.85} rotate={42} />
          <DarkRedRose cx={442} cy={128} scale={0.9} rotate={20} />
        </g>

        {/* ============================================================
            3. TABLET (BACK-LEFT): RESPONSIVE TABLET SCAN CRAFT VIEW
           ============================================================ */}
        <g id="ramsa-mockup-tablet" filter="url(#ramsaDeviceLift)">
          <rect
            x="118"
            y="40"
            width="208"
            height="274"
            rx="16"
            fill="url(#ramsaDeviceBezel)"
            stroke="#615043"
            strokeWidth="1.2"
          />
          <rect
            x="120.5"
            y="42.5"
            width="203"
            height="269"
            rx="14"
            fill="none"
            stroke="#f5efe6"
            strokeOpacity="0.14"
            strokeWidth="0.7"
          />
          <circle cx="222" cy="46.8" r="1.6" fill="#57483c" />
          <circle cx="222" cy="46.8" r="0.7" fill="#d89b48" fillOpacity="0.6" />

          {/* Tablet Screen Content */}
          <g clipPath="url(#ramsaTabletScreenClip)">
            <rect x="127" y="53" width="190" height="248" fill="#FAF9F6" />

            {/* Tablet Top Navbar */}
            <rect x="127" y="53" width="190" height="22" fill="#FFFFFF" />
            <image
              href={ramsaLogoImg}
              x="135"
              y="56"
              width="40"
              height="16"
              preserveAspectRatio="xMinYMid meet"
            />
            <rect x="257" y="59" width="14" height="10" rx="2.2" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.6" />
            <text x="264" y="65.8" textAnchor="middle" fill="#1C1917" fontSize="4.2" fontWeight="600">
              AR
            </text>
            <rect x="274" y="59" width="13" height="10" rx="2.2" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.6" />
            <circle cx="280.5" cy="64" r="1.8" fill="#d89b48" />
            <rect x="290" y="59" width="18" height="10" rx="2.2" fill="#1E4632" />
            <text x="299" y="65.6" textAnchor="middle" fill="#FFFFFF" fontSize="3.9" fontWeight="600">
              Scan
            </text>

            {/* Sadu Woven Trim Strip */}
            <rect x="127" y="75" width="190" height="3.2" fill="#7A1C24" />
            <line x1="127" y1="76.6" x2="317" y2="76.6" stroke="#FAF9F6" strokeWidth="1" strokeDasharray="3 2.5" />
            <line x1="127" y1="78.2" x2="317" y2="78.2" stroke="#d89b48" strokeWidth="0.7" />

            {/* Tablet Main Scanner Card */}
            <rect x="134" y="83" width="176" height="140" rx="6.5" fill="#FFFFFF" stroke="#E6E2DC" strokeWidth="0.9" />
            <line x1="134" y1="107" x2="310" y2="107" stroke="#E6E2DC" strokeWidth="0.7" />

            {/* Back & Title Row */}
            <rect x="140" y="88.5" width="25" height="11.5" rx="3" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.7" />
            <text x="152.5" y="96" textAnchor="middle" fill="#1C1917" fontSize="4.2" fontWeight="600">
              ← Back
            </text>

            <text x="222" y="92.5" textAnchor="middle" fill="#9C6631" fontSize="3.8" fontWeight="700" letterSpacing="0.6">
              HERITAGE VISION SCANNER
            </text>
            <text
              x="222"
              y="102"
              textAnchor="middle"
              fill="#7A1C24"
              fontSize="7"
              fontWeight="700"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Scan Craft or Product
            </text>

            {/* Tablet Dark Viewfinder Frame */}
            <rect x="141" y="112" width="162" height="72" rx="5.5" fill="#1C1917" stroke="#E6E2DC" strokeWidth="0.8" />
            <rect x="146" y="117" width="152" height="62" rx="3.5" fill="none" stroke="#F4F1EA" strokeOpacity="0.22" strokeWidth="0.7" />
            {/* Corner brackets */}
            <g fill="none" stroke="#D4A36A" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round">
              <path d="M150 126 L150 120 L156 120" />
              <path d="M288 120 L294 120 L294 126" />
              <path d="M150 170 L150 176 L156 176" />
              <path d="M288 176 L294 176 L294 170" />
            </g>
            {/* Camera icon inside viewfinder */}
            <rect x="214" y="138" width="16" height="11.5" rx="2.2" fill="none" stroke="#D4A36A" strokeWidth="1.1" />
            <circle cx="222" cy="143.8" r="2.6" fill="none" stroke="#D4A36A" strokeWidth="1" />
            <text x="222" y="159" textAnchor="middle" fill="#EDEAE4" fillOpacity="0.76" fontSize="3.9" fontWeight="500">
              Center handmade craft inside frame
            </text>

            {/* Flip Camera pill */}
            <rect x="249" y="165.5" width="46" height="11.5" rx="3.2" fill="#0B1117" fillOpacity="0.86" stroke="#F4F1EA" strokeOpacity="0.28" strokeWidth="0.6" />
            <circle cx="256" cy="171.2" r="1.6" fill="none" stroke="#D4A36A" strokeWidth="0.7" />
            <text x="260.5" y="172.6" fill="#F4F1EA" fontSize="3.9" fontWeight="600">
              Flip Camera
            </text>

            {/* Capture & Identify and Upload Craft Photo Buttons */}
            <rect x="141" y="190" width="79" height="16.5" rx="4" fill="#1E4632" />
            <text x="180.5" y="200" textAnchor="middle" fill="#FFFFFF" fontSize="4.5" fontWeight="600">
              Capture &amp; Identify
            </text>

            <rect x="224" y="190" width="79" height="16.5" rx="4" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.7" />
            <text x="263.5" y="200" textAnchor="middle" fill="#1C1917" fontSize="4.4" fontWeight="600">
              Upload Craft Photo
            </text>

            {/* Sadu Bottom Accent Strip on Card */}
            <rect x="134" y="219" width="176" height="2.6" fill="#7A1C24" />
            <line x1="134" y1="220.3" x2="310" y2="220.3" stroke="#FAF9F6" strokeWidth="1" strokeDasharray="3 2.5" />

            {/* Tablet Craft Cards Below */}
            <rect x="134" y="228" width="176" height="67" rx="6" fill="#FFFFFF" stroke="#E6E2DC" strokeWidth="0.8" />
            <text x="140" y="236.5" fill="#9C6631" fontSize="3.6" fontWeight="700" letterSpacing="0.4">
              CHOOSE ANY EMIRATI TREASURE
            </text>
            <text
              x="140"
              y="243.5"
              fill="#7A1C24"
              fontSize="5"
              fontWeight="700"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Open Any Craft Story &amp; Mini-Game
            </text>

            {/* 2x2 Craft Grid */}
            <rect x="137" y="247" width="83" height="20" rx="3" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.6" />
            <image href={craftSaduImg} x="139" y="250" width="14" height="14" preserveAspectRatio="xMidYMid slice" clipPath="url(#ramsaThumbTab1)" />
            <text x="156" y="256" fill="#1C1917" fontSize="4.3" fontWeight="600">Al-Sadu</text>
            <text x="156" y="262" fill="#9C6631" fontSize="3.5" fontWeight="700">Weave Loom</text>

            <rect x="223" y="247" width="82" height="20" rx="3" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.6" />
            <image href={craftKhoosImg} x="225" y="250" width="14" height="14" preserveAspectRatio="xMidYMid slice" clipPath="url(#ramsaThumbTab2)" />
            <text x="242" y="256" fill="#1C1917" fontSize="4.3" fontWeight="600">Khoos</text>
            <text x="242" y="262" fill="#9C6631" fontSize="3.5" fontWeight="700">Palm Basket</text>

            <rect x="137" y="270" width="83" height="20" rx="3" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.6" />
            <image href={craftDatesImg} x="139" y="273" width="14" height="14" preserveAspectRatio="xMidYMid slice" clipPath="url(#ramsaThumbTab3)" />
            <text x="156" y="279" fill="#1C1917" fontSize="4.3" fontWeight="600">Liwa Dates</text>
            <text x="156" y="285" fill="#9C6631" fontSize="3.5" fontWeight="700">Date Harvest</text>

            <rect x="223" y="270" width="82" height="20" rx="3" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.6" />
            <image href={craftBukhoorImg} x="225" y="273" width="14" height="14" preserveAspectRatio="xMidYMid slice" clipPath="url(#ramsaThumbTab4)" />
            <text x="242" y="279" fill="#1C1917" fontSize="4.3" fontWeight="600">Bukhoor</text>
            <text x="242" y="285" fill="#9C6631" fontSize="3.5" fontWeight="700">Mabkhara</text>
          </g>

          <rect x="127" y="53" width="190" height="248" rx="9" fill="none" stroke="#362d26" strokeWidth="0.7" />
          {/* Tablet home pill */}
          <rect x="206" y="306.5" width="32" height="2.2" rx="1.1" fill="#f5efe6" fillOpacity="0.26" />
        </g>

        {/* ============================================================
            4. SMARTPHONE (FRONT-RIGHT): COMPACT MOBILE SCAN UI
           ============================================================ */}
        <g id="ramsa-mockup-smartphone" filter="url(#ramsaDeviceLift)">
          {/* Phone metallic frame */}
          <rect
            x="304"
            y="126"
            width="136"
            height="246"
            rx="21"
            fill="url(#ramsaDeviceBezel)"
            stroke="#6a5849"
            strokeWidth="1.2"
          />
          <rect
            x="306.5"
            y="128.5"
            width="131"
            height="241"
            rx="19"
            fill="none"
            stroke="#f5efe6"
            strokeOpacity="0.16"
            strokeWidth="0.7"
          />
          {/* Speaker & sensor */}
          <rect x="358" y="130.5" width="24" height="2.2" rx="1.1" fill="#f5efe6" fillOpacity="0.25" />
          <circle cx="388" cy="131.6" r="1.2" fill="#d89b48" fillOpacity="0.65" />

          {/* Mobile Screen */}
          <g clipPath="url(#ramsaPhoneScreenClip)">
            <rect x="311" y="135" width="122" height="226" fill="#FAF9F6" />

            {/* Mobile Top Header */}
            <rect x="311" y="135" width="122" height="20" fill="#FFFFFF" />
            <image
              href={ramsaLogoImg}
              x="317"
              y="138"
              width="35"
              height="14"
              preserveAspectRatio="xMinYMid meet"
            />
            <rect x="394" y="140" width="13" height="9.5" rx="2.2" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.6" />
            <text x="400.5" y="146.4" textAnchor="middle" fill="#1C1917" fontSize="3.9" fontWeight="600">AR</text>
            <rect x="410" y="140" width="13" height="9.5" rx="2.2" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.6" />
            <circle cx="416.5" cy="144.8" r="1.7" fill="#d89b48" />

            {/* Sadu Woven Strip */}
            <rect x="311" y="155" width="122" height="3" fill="#7A1C24" />
            <line x1="311" y1="156.5" x2="433" y2="156.5" stroke="#FAF9F6" strokeWidth="1" strokeDasharray="3 2.5" />

            {/* Mobile Scanner Card */}
            <rect x="316" y="162" width="112" height="133" rx="6" fill="#FFFFFF" stroke="#E6E2DC" strokeWidth="0.8" />
            <text x="372" y="171.5" textAnchor="middle" fill="#9C6631" fontSize="3.5" fontWeight="700" letterSpacing="0.5">
              HERITAGE VISION SCANNER
            </text>
            <text
              x="372"
              y="180"
              textAnchor="middle"
              fill="#7A1C24"
              fontSize="6.2"
              fontWeight="700"
              style={{ fontFamily: "'Playfair Display', Georgia, serif" }}
            >
              Scan Craft or Product
            </text>

            {/* Dark Viewfinder Box */}
            <rect x="321" y="185" width="102" height="63" rx="5" fill="#1C1917" stroke="#E6E2DC" strokeWidth="0.7" />
            <rect x="325" y="189" width="94" height="55" rx="3" fill="none" stroke="#F4F1EA" strokeOpacity="0.22" strokeWidth="0.6" />
            <g fill="none" stroke="#D4A36A" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
              <path d="M329 196 L329 191 L334 191" />
              <path d="M410 191 L415 191 L415 196" />
              <path d="M329 237 L329 242 L334 242" />
              <path d="M410 242 L415 242 L415 237" />
            </g>
            <rect x="365" y="209" width="14" height="10" rx="2" fill="none" stroke="#D4A36A" strokeWidth="1" />
            <circle cx="372" cy="214" r="2.3" fill="none" stroke="#D4A36A" strokeWidth="0.9" />

            {/* Flip Camera Pill */}
            <rect x="375" y="232" width="43" height="10.5" rx="3" fill="#0B1117" fillOpacity="0.86" stroke="#F4F1EA" strokeOpacity="0.3" strokeWidth="0.6" />
            <circle cx="381" cy="237.2" r="1.5" fill="none" stroke="#D4A36A" strokeWidth="0.7" />
            <text x="385" y="238.6" fill="#F4F1EA" fontSize="3.7" fontWeight="600">Flip Camera</text>

            {/* Stacked Capture & Upload Buttons */}
            <rect x="321" y="253" width="102" height="16" rx="4" fill="#1E4632" />
            <text x="372" y="262.8" textAnchor="middle" fill="#FFFFFF" fontSize="4.6" fontWeight="600">
              Capture &amp; Identify
            </text>

            <rect x="321" y="272" width="102" height="16" rx="4" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.7" />
            <text x="372" y="281.8" textAnchor="middle" fill="#1C1917" fontSize="4.5" fontWeight="600">
              Upload Craft Photo
            </text>

            {/* Compact Craft Selector Preview */}
            <rect x="316" y="299" width="112" height="28" rx="5" fill="#FFFFFF" stroke="#E6E2DC" strokeWidth="0.7" />
            <text x="321" y="305.5" fill="#9C6631" fontSize="3.2" fontWeight="700">CHOOSE A CRAFT DIRECTLY</text>

            <rect x="321" y="307.5" width="49" height="15" rx="2.5" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.5" />
            <image href={craftSaduImg} x="323" y="309" width="11" height="11" preserveAspectRatio="xMidYMid slice" clipPath="url(#ramsaThumbMob1)" />
            <text x="336.5" y="316.5" fill="#1C1917" fontSize="3.8" fontWeight="600">Al-Sadu</text>

            <rect x="373" y="307.5" width="50" height="15" rx="2.5" fill="#FAF9F6" stroke="#E6E2DC" strokeWidth="0.5" />
            <image href={craftKhoosImg} x="375" y="309" width="11" height="11" preserveAspectRatio="xMidYMid slice" clipPath="url(#ramsaThumbMob2)" />
            <text x="388.5" y="316.5" fill="#1C1917" fontSize="3.8" fontWeight="600">Khoos</text>

            {/* Mobile Bottom Navigation Bar */}
            <rect x="311" y="333" width="122" height="28" fill="#FFFFFF" />
            <line x1="311" y1="333" x2="433" y2="333" stroke="#E6E2DC" strokeWidth="0.8" />

            <g fontSize="3.5" fontWeight="600" textAnchor="middle">
              <circle cx="323.5" cy="342" r="2" fill="none" stroke="#7A1C24" strokeWidth="0.9" />
              <text x="323.5" y="350" fill="#7A1C24">Visitor</text>

              <rect x="345" y="340" width="4" height="3.6" rx="0.7" fill="none" stroke="#57534E" strokeWidth="0.8" />
              <text x="347" y="350" fill="#57534E">Souq</text>

              <polygon points="372,339.7 374.2,342 372,344.3 369.8,342" fill="none" stroke="#57534E" strokeWidth="0.8" />
              <text x="372" y="350" fill="#57534E">My Badges</text>

              <g
                transform="translate(394.2, 339.3) scale(0.23)"
                fill="none"
                stroke="#57534E"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <path d="m11 17 2 2a1 1 0 1 0 3-3" />
                <path d="m14 14 2.5 2.5a1 1 0 1 0 3-3l-3.88-3.88a3 3 0 0 0-4.24 0l-.88.88a1 1 0 1 1-3-3l2.81-2.81a5.79 5.79 0 0 1 7.06-.87l.47.28a2 2 0 0 0 1.42.25L21 4" />
                <path d="m21 3 1 11h-2" />
                <path d="M3 3 2 14l6.5 6.5a1 1 0 1 0 3-3" />
                <path d="M3 4h8" />
              </g>
              <text
                x="397"
                y="350"
                fill="#57534E"
                style={lang === 'ar' ? { fontFamily: "'Readex Pro', sans-serif" } : undefined}
              >
                {lang === 'ar' ? 'شباب' : 'Youth'}
              </text>

              <path d="M419 343.8 L419 341.4 M421 343.8 L421 340 M423 343.8 L423 341.8" stroke="#57534E" strokeWidth="0.9" strokeLinecap="round" />
              <text x="421" y="350" fill="#57534E">Insights</text>
            </g>
          </g>

          <rect x="311" y="135" width="122" height="226" rx="14" fill="none" stroke="#362d26" strokeWidth="0.7" />
          {/* Mobile Home Gesture Bar */}
          <rect x="356" y="365" width="32" height="2.2" rx="1.1" fill="#f5efe6" fillOpacity="0.3" />
        </g>

        {/* ============================================================
            5. LEFT HERITAGE CRAFTS: WOVEN KHOOS BASKET + FLORALS
               (Dallah completely removed)
           ============================================================ */}
        {/* Woven Palm-Frond Khoos Basket (Lower-Left) */}
        <g id="ramsa-craft-khoos" filter="url(#ramsaSoftCraftShadow)">
          {/* Basket shadow base */}
          <ellipse cx="72" cy="306" rx="34" ry="7" fill="#2a1d14" fillOpacity="0.24" />
          {/* Woven flared body */}
          <path
            d="M36,256 L108,256 L95,302 C93,307 51,307 49,302 Z"
            fill="url(#ramsaKhoosPalm)"
            stroke="#73552a"
            strokeWidth="0.9"
          />
          {/* Braided rim & side loop handles */}
          <path
            d="M35,257 C28,255 27,264 36,266 M109,257 C116,255 117,264 108,266"
            fill="none"
            stroke="#8a6835"
            strokeWidth="2.6"
            strokeLinecap="round"
          />
          <ellipse cx="72" cy="256" rx="37" ry="6.5" fill="#e6cfa3" stroke="#73552a" strokeWidth="0.9" />
          <ellipse cx="72" cy="256" rx="32" ry="4.2" fill="#8b6735" />

          {/* Dyed crimson & sage Khoos weave strips */}
          <path d="M40,269 Q72,275 104,269" fill="none" stroke="#6e262c" strokeWidth="3.2" />
          <path d="M43,279 Q72,285 101,279" fill="none" stroke="#5c7c66" strokeWidth="2.8" />
          <path d="M46,289 Q72,295 98,289" fill="none" stroke="#6e262c" strokeWidth="2.4" strokeDasharray="4 3" />

          {/* Crisp woven palm-frond crosshatch ridges */}
          <g stroke="#805e2d" strokeOpacity="0.48" strokeWidth="0.8">
            <line x1="52" y1="262" x2="57" y2="303" />
            <line x1="65" y1="262" x2="67" y2="305" />
            <line x1="79" y1="262" x2="77" y2="305" />
            <line x1="92" y1="262" x2="87" y2="303" />
          </g>
        </g>

        {/* Lower-Left Dark-Red Roses & Sage Leaves */}
        <g id="ramsa-floral-bottom-left" filter="url(#ramsaSoftCraftShadow)">
          <SageLeaf x={48} y={322} rotate={-152} scale={1.1} tone="dark" />
          <SageLeaf x={36} y={338} rotate={170} scale={1.15} tone="mid" />
          <SageLeaf x={92} y={336} rotate={24} scale={1.05} tone="light" />
          <SageLeaf x={72} y={348} rotate={118} scale={0.95} tone="dark" />

          <path
            d="M58,325 Q34,344 20,350"
            fill="none"
            stroke="#486652"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <RoseBud cx={21} cy={350} scale={0.85} rotate={-115} />
          <DarkRedRose cx={54} cy={326} scale={0.98} rotate={-18} />
          <DarkRedRose cx={86} cy={340} scale={0.82} rotate={22} />
        </g>

        {/* ============================================================
            6. BOTTOM & RIGHT PERIMETER CRAFTS + DARK-RED FLOWERS
               Liwa Dates + Mabkhara w/ Smoke + Roses
               (Clay Kharas Pot completely removed)
           ============================================================ */}
        {/* Cluster of Liwa Dates (Bottom-Left-of-Phone / Below Tablet) */}
        <g id="ramsa-craft-liwa-dates" filter="url(#ramsaSoftCraftShadow)">
          {/* Palm stalks */}
          <path
            d="M202,324 Q236,322 272,334 M218,326 Q244,335 268,350 M214,327 Q226,346 244,362"
            fill="none"
            stroke="#c89b48"
            strokeWidth="2.1"
            strokeLinecap="round"
          />
          {/* Rich glossy Liwa date fruits clustered neatly below tablet */}
          <g stroke="#441b06" strokeWidth="0.45">
            <ellipse cx="222" cy="336" rx="8.5" ry="5.5" transform="rotate(-18 222 336)" fill="url(#ramsaDateGloss)" />
            <ellipse cx="239" cy="333" rx="9" ry="5.7" transform="rotate(8 239 333)" fill="url(#ramsaDateGloss)" />
            <ellipse cx="256" cy="337" rx="8.8" ry="5.6" transform="rotate(24 256 337)" fill="url(#ramsaDateGloss)" />
            <ellipse cx="272" cy="342" rx="8.5" ry="5.3" transform="rotate(14 272 342)" fill="url(#ramsaDateGloss)" />

            <ellipse cx="229" cy="349" rx="9" ry="5.8" transform="rotate(-8 229 349)" fill="url(#ramsaDateGloss)" />
            <ellipse cx="247" cy="347" rx="9.2" ry="5.8" transform="rotate(16 247 347)" fill="url(#ramsaDateGloss)" />
            <ellipse cx="264" cy="353" rx="8.6" ry="5.5" transform="rotate(-12 264 353)" fill="url(#ramsaDateGloss)" />

            <ellipse cx="238" cy="360" rx="8.5" ry="5.4" transform="rotate(12 238 360)" fill="url(#ramsaDateGloss)" />
            <ellipse cx="255" cy="363" rx="8.8" ry="5.5" transform="rotate(-6 255 363)" fill="url(#ramsaDateGloss)" />
          </g>
          {/* Specular caramel highlights on dates */}
          <g stroke="#f5be78" strokeOpacity="0.55" strokeWidth="1.2" strokeLinecap="round">
            <line x1="219" y1="334" x2="224" y2="332" />
            <line x1="236" y1="331" x2="241" y2="331" />
            <line x1="254" y1="334" x2="259" y2="336" />
            <line x1="226" y1="347" x2="231" y2="346" />
            <line x1="244" y1="345" x2="250" y2="346" />
            <line x1="235" y1="358" x2="240" y2="358" />
          </g>

          {/* Botanical sprig & dark-red rose balancing bottom-center */}
          <SageLeaf x={198} y={338} rotate={-148} scale={0.95} tone="dark" />
          <SageLeaf x={196} y={352} rotate={154} scale={1.0} tone="mid" />
          <SageLeaf x={286} y={356} rotate={18} scale={0.88} tone="light" />
          <DarkRedRose cx={192} cy={345} scale={0.86} rotate={-25} />
        </g>

        {/* Traditional Mabkhara (Bukhoor Incense Burner) + Subtle Rising Smoke Wisps (Lower-Right) */}
        <g id="ramsa-craft-mabkhara" filter="url(#ramsaSoftCraftShadow)">
          {/* Subtle rising bukhoor smoke wisps in open air between smartphone and runner */}
          <g fill="none" strokeLinecap="round">
            <path
              d="M465,260 C458,244 474,232 465,216 C459,204 471,192 464,180"
              stroke="#e9dfd0"
              strokeOpacity="0.54"
              strokeWidth="2"
            />
            <path
              d="M472,258 C479,243 467,230 476,216 C481,206 474,195 479,185"
              stroke="#d89b48"
              strokeOpacity="0.34"
              strokeWidth="1.4"
            />
            <path
              d="M468,260 C465,250 472,241 469,233"
              stroke="#f5efe6"
              strokeOpacity="0.65"
              strokeWidth="1.2"
            />
          </g>

          {/* Pedestal base */}
          <path
            d="M451,318 L485,318 L490,327 L446,327 Z"
            fill="#4d3123"
            stroke="#2b1910"
            strokeWidth="0.8"
          />
          {/* Narrow waist */}
          <path
            d="M460,296 L476,296 L480,318 L456,318 Z"
            fill="#5e3c2a"
            stroke="#2b1910"
            strokeWidth="0.8"
          />
          {/* Flared Mabkhara crown bowl */}
          <path
            d="M443,270 L493,270 L481,296 L455,296 Z"
            fill="#4a2e20"
            stroke="#2b1910"
            strokeWidth="0.9"
          />
          {/* Brass trim & geometric studs */}
          <rect x="441.5" y="268.5" width="53" height="3.8" rx="1.4" fill="url(#ramsaBrassGold)" stroke="#5d3b14" strokeWidth="0.6" />
          <rect x="454.5" y="295" width="27" height="2.8" rx="1.2" fill="url(#ramsaBrassGold)" />
          <rect x="445" y="326" width="46" height="3.2" rx="1.4" fill="url(#ramsaBrassGold)" />

          {/* Glowing dark-amber ember bed & oud chip */}
          <ellipse cx="468" cy="268.5" rx="21" ry="3.2" fill="#2a160c" />
          <ellipse cx="468" cy="268" rx="11.5" ry="2" fill="#c85c2b" fillOpacity="0.88" />
          <circle cx="468" cy="267.5" r="2.2" fill="#f0ad4e" fillOpacity="0.85" />

          {/* Ornate brass mirror-stud diamonds on bowl */}
          <g fill="#d89b48" stroke="#f6d88b" strokeWidth="0.4">
            <polygon points="455,277 459,282 455,287 451,282" />
            <polygon points="468,277 472,282 468,287 464,282" />
            <polygon points="481,277 485,282 481,287 477,282" />
          </g>
        </g>

        {/* Lower-Right Dark-Red Floral Blossoms & Sage Foliage */}
        <g id="ramsa-floral-bottom-right" filter="url(#ramsaSoftCraftShadow)">
          <SageLeaf x={450} y={356} rotate={-150} scale={1.08} tone="dark" />
          <SageLeaf x={502} y={348} rotate={-26} scale={1.15} tone="mid" />
          <SageLeaf x={486} y={362} rotate={20} scale={1.05} tone="light" />
          <SageLeaf x={462} y={370} rotate={145} scale={0.95} tone="dark" />

          <path
            d="M498,346 Q522,336 534,328"
            fill="none"
            stroke="#486652"
            strokeWidth="1.4"
            strokeLinecap="round"
          />
          <RoseBud cx={534} cy={328} scale={0.88} rotate={46} />
          <DarkRedRose cx={502} cy={347} scale={0.96} rotate={18} />
          <DarkRedRose cx={466} cy={357} scale={0.88} rotate={-14} />
        </g>
      </svg>
  );

  if (onScanClick) {
    return (
      <button
        type="button"
        onClick={onScanClick}
        aria-label={ariaLabel}
        title={lang === 'ar' ? 'امسح الحرفة أو المنتج' : 'Scan Craft or Product'}
        className="group block w-full max-w-[540px] lg:max-w-full mx-auto bg-transparent border-0 p-0 text-start select-none cursor-pointer rounded-2xl transition-transform duration-200 ease-out hover:-translate-y-1 hover:scale-[1.015] active:scale-[0.99] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#1E4632] dark:focus-visible:outline-[#d89b48]"
      >
        {svgContent}
      </button>
    );
  }

  return (
    <div className="w-full max-w-[540px] lg:max-w-full mx-auto bg-transparent select-none">
      {svgContent}
    </div>
  );
};
