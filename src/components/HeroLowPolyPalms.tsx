import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';

interface HeroLowPolyPalmsProps {
  night: boolean;
  parallax: { x: number; y: number };
}

interface FrondPivotData {
  pivot: THREE.Group;
  baseRx: number;
  baseRy: number;
  baseRz: number;
  phase: number;
  amp: number;
}

interface PalmTreeRig {
  root: THREE.Group;
  fronds: FrondPivotData[];
  side: -1 | 1;
  isCompanion: boolean;
  basePhase: number;
}

function detectSoftwareWebGL(gl: WebGLRenderingContext | WebGL2RenderingContext | null): boolean {
  if (!gl) return false;
  try {
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    if (!ext) return false;
    const renderer = String(gl.getParameter(ext.UNMASKED_RENDERER_WEBGL) || '');
    return /swiftshader|llvmpipe|softpipe|mesa|software/i.test(renderer);
  } catch {
    return false;
  }
}

/**
 * Builds a crisp, V-folded, serrated low-poly date palm frond mesh extending along +Z
 * from the crown collar (z = 0) outward and gracefully arching downward.
 * Non-indexed triangles ensure razor-sharp planar light/shadow facets with flatShading.
 */
function createLowPolyFrondGeometry(
  length: number,
  maxWidth: number,
  archHeight: number,
  tipDrop: number,
  segments = 7
): THREE.BufferGeometry {
  const spineX: number[] = [];
  const spineY: number[] = [];
  const spineZ: number[] = [];
  const wingW: number[] = [];
  const foldDrop: number[] = [];

  for (let i = 0; i <= segments; i++) {
    const t = i / segments;
    const z = t * length;
    const y = Math.sin(t * Math.PI * 0.84) * archHeight - Math.pow(t, 2.08) * tipDrop;
    const widthProfile =
      t === 0
        ? 0.05
        : t === 1
          ? 0.0
          : Math.sin(Math.pow(t, 0.7) * Math.PI) * (0.86 + 0.14 * ((i % 2) * 2 - 1));

    spineX.push(0);
    spineY.push(y);
    spineZ.push(z);
    wingW.push(Math.max(0, widthProfile * maxWidth));
    foldDrop.push(0.065 + t * 0.115);
  }

  const verts: number[] = [];
  const pushTri = (
    ax: number,
    ay: number,
    az: number,
    bx: number,
    by: number,
    bz: number,
    cx: number,
    cy: number,
    cz: number
  ) => {
    verts.push(ax, ay, az, bx, by, bz, cx, cy, cz);
  };

  for (let i = 0; i < segments; i++) {
    const cx0 = spineX[i];
    const cy0 = spineY[i];
    const cz0 = spineZ[i];
    const w0 = wingW[i];
    const d0 = foldDrop[i];

    const cx1 = spineX[i + 1];
    const cy1 = spineY[i + 1];
    const cz1 = spineZ[i + 1];
    const w1 = wingW[i + 1];
    const d1 = foldDrop[i + 1];

    const rx0 = cx0 + w0;
    const ry0 = cy0 - d0 * (w0 > 0.01 ? 1 : 0);
    const rx1 = cx1 + w1;
    const ry1 = cy1 - d1 * (w1 > 0.01 ? 1 : 0);

    const lx0 = cx0 - w0;
    const ly0 = cy0 - d0 * (w0 > 0.01 ? 1 : 0);
    const lx1 = cx1 - w1;
    const ly1 = cy1 - d1 * (w1 > 0.01 ? 1 : 0);

    if (i === segments - 1) {
      pushTri(cx0, cy0, cz0, rx0, ry0, cz0, cx1, cy1, cz1);
      pushTri(cx0, cy0, cz0, cx1, cy1, cz1, lx0, ly0, cz0);
    } else {
      pushTri(cx0, cy0, cz0, rx0, ry0, cz0, rx1, ry1, cz1);
      pushTri(cx0, cy0, cz0, rx1, ry1, cz1, cx1, cy1, cz1);
      pushTri(cx0, cy0, cz0, cx1, cy1, cz1, lx1, ly1, cz1);
      pushTri(cx0, cy0, cz0, lx1, ly1, cz1, lx0, ly0, cz0);
    }
  }

  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(verts, 3));
  geo.computeVertexNormals();
  return geo;
}

/**
 * Sculpts a complete low-poly 3D date palm tree with curved faceted bark frustum rings,
 * crown collar, hanging faceted date clusters, and 3 concentric tiers of arching fronds.
 */
function buildLowPolyPalmTree(params: {
  side: -1 | 1;
  isCompanion: boolean;
  height: number;
  leanInward: number;
  baseRadius: number;
  topRadius: number;
  trunkMatA: THREE.MeshStandardMaterial;
  trunkMatB: THREE.MeshStandardMaterial;
  frondMats: THREE.MeshStandardMaterial[];
  dateMat: THREE.MeshStandardMaterial;
  disposables: THREE.BufferGeometry[];
  basePhase: number;
}): PalmTreeRig {
  const {
    side,
    isCompanion,
    height,
    leanInward,
    baseRadius,
    topRadius,
    trunkMatA,
    trunkMatB,
    frondMats,
    dateMat,
    disposables,
    basePhase,
  } = params;

  const root = new THREE.Group();
  const inwardDir = -side; // Left (-1) leans +X; Right (+1) leans -X

  // Curved spline path for the slender trunk
  const p0 = new THREE.Vector3(0, 0, 0);
  const p1 = new THREE.Vector3(inwardDir * leanInward * 0.25, height * 0.36, isCompanion ? 0.12 : -0.04);
  const p2 = new THREE.Vector3(inwardDir * leanInward * 0.68, height * 0.74, isCompanion ? 0.22 : 0.04);
  const p3 = new THREE.Vector3(inwardDir * leanInward, height, isCompanion ? 0.25 : 0.08);
  const curve = new THREE.CubicBezierCurve3(p0, p1, p2, p3);

  const trunkSegments = isCompanion ? 9 : 13;
  const upVec = new THREE.Vector3(0, 1, 0);

  for (let i = 0; i < trunkSegments; i++) {
    const t0 = i / trunkSegments;
    const t1 = (i + 1) / trunkSegments;
    const pt0 = curve.getPoint(t0);
    const pt1 = curve.getPoint(t1);
    const segVec = new THREE.Vector3().subVectors(pt1, pt0);
    const segLen = segVec.length();

    const rBot = THREE.MathUtils.lerp(baseRadius, topRadius, t0);
    const rTop = THREE.MathUtils.lerp(baseRadius, topRadius, t1) * 1.18;

    const segGeo = new THREE.CylinderGeometry(rTop, rBot * 0.92, segLen * 1.07, 6, 1, false);
    disposables.push(segGeo);

    const segMesh = new THREE.Mesh(segGeo, i % 2 === 0 ? trunkMatA : trunkMatB);
    segMesh.position.copy(pt0).addScaledVector(segVec, 0.5);
    segMesh.quaternion.setFromUnitVectors(upVec, segVec.clone().normalize());
    segMesh.rotateY((i * Math.PI) / 6 + (side > 0 ? 0.25 : 0));
    root.add(segMesh);
  }

  // Crown base collar
  const crownTop = curve.getPoint(1);
  const endTangent = curve.getTangent(1).normalize();
  const collarGeo = new THREE.CylinderGeometry(topRadius * 1.65, topRadius * 1.05, 0.24, 7, 1);
  disposables.push(collarGeo);
  const collarMesh = new THREE.Mesh(collarGeo, trunkMatB);
  collarMesh.position.copy(crownTop);
  collarMesh.quaternion.setFromUnitVectors(upVec, endTangent);
  root.add(collarMesh);

  // Crown group carrying date clusters and multi-tier fronds
  const crownGroup = new THREE.Group();
  crownGroup.position.copy(crownTop);
  crownGroup.quaternion.setFromUnitVectors(upVec, endTangent);
  root.add(crownGroup);

  // Faceted Date Clusters beneath the fronds
  const clusterCount = isCompanion ? 2 : 3;
  const clusterGeo = new THREE.IcosahedronGeometry(isCompanion ? 0.1 : 0.135, 0);
  clusterGeo.scale(0.85, 1.35, 0.85);
  disposables.push(clusterGeo);

  for (let c = 0; c < clusterCount; c++) {
    const angle = (c / clusterCount) * Math.PI * 1.45 + (side === -1 ? -0.4 : Math.PI - 0.9);
    const cluster = new THREE.Mesh(clusterGeo, dateMat);
    const dist = topRadius * 1.45;
    cluster.position.set(Math.cos(angle) * dist, -0.06, Math.sin(angle) * dist);
    cluster.rotation.set(0.25, angle, 0.18);
    crownGroup.add(cluster);
  }

  // Build shared frond geometries per tier (graceful compact desert crown framing outer edges)
  const frondScale = isCompanion ? 0.68 : 1.0;
  const upperGeo = createLowPolyFrondGeometry(1.15 * frondScale, 0.25 * frondScale, 0.56 * frondScale, 0.34 * frondScale, 7);
  const midGeo = createLowPolyFrondGeometry(1.48 * frondScale, 0.31 * frondScale, 0.58 * frondScale, 0.78 * frondScale, 7);
  const lowerGeo = createLowPolyFrondGeometry(1.26 * frondScale, 0.29 * frondScale, 0.3 * frondScale, 0.86 * frondScale, 7);
  disposables.push(upperGeo, midGeo, lowerGeo);

  const fronds: FrondPivotData[] = [];

  const addTier = (
    count: number,
    geo: THREE.BufferGeometry,
    pitchMin: number,
    pitchMax: number,
    yawOffset: number,
    yOffset: number,
    tierWeight: number
  ) => {
    for (let i = 0; i < count; i++) {
      const pivot = new THREE.Group();
      pivot.position.set(0, yOffset, 0);

      const yaw = (i / count) * Math.PI * 2 + yawOffset + (side > 0 ? 0.32 : 0);
      const pitch = THREE.MathUtils.lerp(pitchMin, pitchMax, (i % 3) / 2);
      const roll = (i % 2 === 0 ? 1 : -1) * 0.14;

      pivot.rotation.order = 'YXZ';
      pivot.rotation.y = yaw;
      pivot.rotation.x = pitch;
      pivot.rotation.z = roll;

      const mat = frondMats[(i + Math.round(tierWeight * 3)) % frondMats.length];
      const mesh = new THREE.Mesh(geo, mat);
      pivot.add(mesh);
      crownGroup.add(pivot);

      fronds.push({
        pivot,
        baseRx: pitch,
        baseRy: yaw,
        baseRz: roll,
        phase: basePhase + i * 0.72 + tierWeight * 1.1,
        amp: 0.036 + tierWeight * 0.014,
      });
    }
  };

  addTier(isCompanion ? 4 : 5, upperGeo, -0.82, -0.6, 0.18, 0.13, 0.7);
  addTier(isCompanion ? 5 : 7, midGeo, -0.36, -0.15, 0.52, 0.07, 1.0);
  addTier(isCompanion ? 4 : 5, lowerGeo, 0.08, 0.28, 0.85, 0.01, 1.15);

  return {
    root,
    fronds,
    side,
    isCompanion,
    basePhase,
  };
}

/**
 * Crisp sculpted faceted low-poly SVG fallback used ONLY when WebGL context creation fails.
 */
const HeroEdgeFacetedPalmFallback: React.FC<{
  night: boolean;
  flip?: boolean;
  className?: string;
}> = ({ night, flip = false, className = '' }) => {
  const trunkLit = night ? '#3A2D24' : '#A17144';
  const trunkDark = night ? '#1E1612' : '#734E2D';
  const frondLit = night ? '#275743' : '#4C8E5F';
  const frondMid = night ? '#183A2C' : '#2D6744';
  const frondDark = night ? '#0F241C' : '#1E4A32';
  const rim = night ? '#F5E5C7' : '#FFF1D4';
  const dateTone = night ? '#946434' : '#C9853A';

  return (
    <svg
      viewBox="0 0 180 240"
      preserveAspectRatio="xMidYMax meet"
      className={`select-none ${flip ? '-scale-x-100' : ''} ${className}`}
      fill="none"
      aria-hidden="true"
    >
      <polygon points="32,240 42,240 46,204 35,204" fill={trunkLit} />
      <polygon points="32,240 35,204 29,212" fill={trunkDark} />
      <polygon points="35,204 46,204 51,168 40,168" fill={trunkDark} />
      <polygon points="40,168 51,168 57,134 46,134" fill={trunkLit} />
      <polygon points="46,134 57,134 65,102 55,102" fill={trunkDark} />
      <polygon points="55,102 65,102 74,78 65,78" fill={trunkLit} />

      <polygon points="14,240 23,240 28,196 19,196" fill={trunkDark} />
      <polygon points="19,196 28,196 36,154 27,154" fill={trunkLit} />
      <polygon points="27,154 36,154 42,130 34,130" fill={trunkDark} />

      <polygon points="64,84 71,88 67,98 61,91" fill={dateTone} />
      <polygon points="72,85 79,90 74,100 69,92" fill={dateTone} />

      <g className="animate-palm-sway">
        <polygon points="69,78 78,42 114,20 88,48" fill={frondLit} />
        <polygon points="69,78 88,48 114,20 75,80" fill={frondDark} />
        <polygon points="69,78 52,38 22,26 56,50" fill={frondLit} />
        <polygon points="69,78 56,50 22,26 67,80" fill={frondMid} />

        <polygon points="70,79 112,54 158,64 114,66" fill={frondLit} />
        <polygon points="70,79 114,66 158,64 73,82" fill={frondDark} />
        <polygon points="70,80 112,78 152,108 108,88" fill={frondMid} />
        <polygon points="70,80 108,88 152,108 72,83" fill={frondDark} />

        <polygon points="68,80 34,54 4,66 36,64" fill={frondMid} />
        <polygon points="68,80 36,64 4,66 66,82" fill={frondDark} />
        <polygon points="68,81 36,92 12,122 42,98" fill={frondLit} />
        <polygon points="68,81 42,98 12,122 66,84" fill={frondDark} />

        <polyline points="69,78 112,54 158,64" stroke={rim} strokeOpacity={night ? 0.34 : 0.45} strokeWidth="0.9" />
      </g>

      <polygon points="38,130 56,104 86,106 58,116" fill={frondLit} />
      <polygon points="38,130 58,116 86,106 40,132" fill={frondDark} />
      <polygon points="37,130 16,116 -2,128 18,124" fill={frondMid} />
    </svg>
  );
};

/**
 * Three.js WebGL faceted low-poly 3D date palms framing the left and right edges of the homepage hero.
 * Persists a single lightweight transparent WebGL scene across Day/Night toggles so lighting and
 * faceted materials transition smoothly with zero canvas teardown flicker.
 */
export const HeroLowPolyPalms: React.FC<HeroLowPolyPalmsProps> = ({ night, parallax }) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const nightTargetRef = useRef(night ? 1 : 0);
  const parallaxTargetRef = useRef(parallax);
  const renderOnceRef = useRef<(() => void) | null>(null);

  useEffect(() => {
    nightTargetRef.current = night ? 1 : 0;
    renderOnceRef.current?.();
  }, [night]);

  useEffect(() => {
    parallaxTargetRef.current = parallax;
    renderOnceRef.current?.();
  }, [parallax]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer | null = null;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const gl = renderer.getContext();
    const isSoftwareGl = detectSoftwareWebGL(gl);
    const reducedMotionQuery =
      typeof window !== 'undefined' ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
    let prefersReduced = Boolean(reducedMotionQuery?.matches);

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.setClearColor(0x000000, 0);

    const scene = new THREE.Scene();

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    if (!isSoftwareGl) {
      scene.environment = envTarget.texture;
      scene.environmentIntensity = 0.34;
    }
    roomEnv.dispose();
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(32, 1, 0.1, 60);
    camera.position.set(0, 2.55, 13.4);
    camera.lookAt(0, 2.5, 0);

    const hemiLight = new THREE.HemisphereLight(0xfff5e1, 0xd7b182, 1.15);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight(0xffe6b8, 2.15);
    keyLight.position.set(1.2, 8.5, 6.8);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xf6ecd8, 0.72);
    fillLight.position.set(-2.5, 4.2, 7.2);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0xfff0d4, 0.85);
    rimLight.position.set(0, 4.5, -7.5);
    scene.add(rimLight);

    const trunkMatA = new THREE.MeshStandardMaterial({
      color: 0x9e7044,
      roughness: 0.86,
      metalness: 0.04,
      flatShading: true,
    });
    const trunkMatB = new THREE.MeshStandardMaterial({
      color: 0x7d5532,
      roughness: 0.88,
      metalness: 0.04,
      flatShading: true,
    });
    const frondLitMat = new THREE.MeshStandardMaterial({
      color: 0x4b8c5e,
      roughness: 0.66,
      metalness: 0.06,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    const frondMidMat = new THREE.MeshStandardMaterial({
      color: 0x2e6945,
      roughness: 0.72,
      metalness: 0.05,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    const frondDeepMat = new THREE.MeshStandardMaterial({
      color: 0x1f4c33,
      roughness: 0.76,
      metalness: 0.04,
      flatShading: true,
      side: THREE.DoubleSide,
    });
    const dateMat = new THREE.MeshStandardMaterial({
      color: 0xd48e3d,
      roughness: 0.58,
      metalness: 0.1,
      flatShading: true,
    });

    const disposables: THREE.BufferGeometry[] = [];
    const frondMats = [frondLitMat, frondMidMat, frondDeepMat];

    // Left Edge Cluster (Main + Companion Young Palm)
    const leftMain = buildLowPolyPalmTree({
      side: -1,
      isCompanion: false,
      height: 4.35,
      leanInward: 0.44,
      baseRadius: 0.21,
      topRadius: 0.11,
      trunkMatA,
      trunkMatB,
      frondMats,
      dateMat,
      disposables,
      basePhase: 0.2,
    });
    const leftCompanion = buildLowPolyPalmTree({
      side: -1,
      isCompanion: true,
      height: 2.65,
      leanInward: 0.32,
      baseRadius: 0.145,
      topRadius: 0.08,
      trunkMatA,
      trunkMatB,
      frondMats,
      dateMat,
      disposables,
      basePhase: 1.5,
    });

    // Right Edge Cluster (Asymmetric taller/sweeping main + companion palm)
    const rightMain = buildLowPolyPalmTree({
      side: 1,
      isCompanion: false,
      height: 4.55,
      leanInward: 0.48,
      baseRadius: 0.21,
      topRadius: 0.11,
      trunkMatA,
      trunkMatB,
      frondMats,
      dateMat,
      disposables,
      basePhase: 2.4,
    });
    const rightCompanion = buildLowPolyPalmTree({
      side: 1,
      isCompanion: true,
      height: 2.8,
      leanInward: 0.34,
      baseRadius: 0.145,
      topRadius: 0.08,
      trunkMatA,
      trunkMatB,
      frondMats,
      dateMat,
      disposables,
      basePhase: 3.7,
    });

    const rigs: PalmTreeRig[] = [leftMain, leftCompanion, rightMain, rightCompanion];
    rigs.forEach((rig) => scene.add(rig.root));

    const dayColors = {
      hemiSky: new THREE.Color('#FFF5E1'),
      hemiGround: new THREE.Color('#D7B182'),
      key: new THREE.Color('#FFE6B8'),
      fill: new THREE.Color('#F6ECD8'),
      rim: new THREE.Color('#FFF0D4'),
      trunkA: new THREE.Color('#9E7044'),
      trunkB: new THREE.Color('#7D5532'),
      frondLit: new THREE.Color('#4B8C5E'),
      frondMid: new THREE.Color('#2E6945'),
      frondDeep: new THREE.Color('#1F4C33'),
      date: new THREE.Color('#D48E3D'),
    };
    const nightColors = {
      hemiSky: new THREE.Color('#3E5375'),
      hemiGround: new THREE.Color('#1C1511'),
      key: new THREE.Color('#F6E9D2'),
      fill: new THREE.Color('#9BB5D6'),
      rim: new THREE.Color('#F8E8C8'),
      trunkA: new THREE.Color('#3A2C23'),
      trunkB: new THREE.Color('#231A15'),
      frondLit: new THREE.Color('#285A45'),
      frondMid: new THREE.Color('#1A3D2F'),
      frondDeep: new THREE.Color('#10261E'),
      date: new THREE.Color('#946434'),
    };

    const layoutState = {
      halfWorldW: 10,
      palmScale: 1,
      baseY: -1.45,
      edgeBaseOffset: 0,
      compBaseOffset: 0,
      parallaxFactorPx: 0.1,
      leftPalmScale: 0.56,
      leftBaseY: -1.65,
      leftEdgeBaseOffset: -0.25,
      leftCompBaseOffset: -0.4,
      leftParallaxFactorPx: 0.06,
    };

    const updateSize = () => {
      const w = Math.max(1, container.clientWidth);
      const h = Math.max(1, container.clientHeight);

      const dpr = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2);
      renderer!.setPixelRatio(dpr);
      renderer!.setSize(w, h, false);

      const aspect = w / h;
      camera.aspect = aspect;
      camera.updateProjectionMatrix();

      const vFovRad = THREE.MathUtils.degToRad(camera.fov);
      const visibleH = 2 * camera.position.z * Math.tan(vFovRad / 2);
      const visibleW = visibleH * aspect;
      const halfWorldH = visibleH / 2;
      layoutState.halfWorldW = visibleW / 2;

      const pxPerUnit = h / visibleH;
      const rawPalmUnitsH = 4.95;

      // Pixel-calibrated responsive framing so headline, Arabic subtitle, CTA buttons,
      // and HeroHeritageIllustration remain completely unobstructed on every breakpoint.
      if (w < 640) {
        // Right palm (unchanged)
        const targetHeightPx = THREE.MathUtils.clamp(h * 0.23, 124, 152);
        layoutState.palmScale = targetHeightPx / (rawPalmUnitsH * pxPerUnit);
        layoutState.baseY = camera.position.y - halfWorldH - 14 / pxPerUnit;
        layoutState.edgeBaseOffset = -14 / pxPerUnit;
        layoutState.compBaseOffset = -22 / pxPerUnit;
        layoutState.parallaxFactorPx = 5 / pxPerUnit;

        // Left palm: tucked tighter & lower into the outer bottom-left corner away from px-5 text/CTA
        const leftHeightPx = THREE.MathUtils.clamp(h * 0.14, 76, 92);
        layoutState.leftPalmScale = leftHeightPx / (rawPalmUnitsH * pxPerUnit);
        layoutState.leftBaseY = camera.position.y - halfWorldH - 18 / pxPerUnit;
        layoutState.leftEdgeBaseOffset = -17 / pxPerUnit;
        layoutState.leftCompBaseOffset = -24 / pxPerUnit;
        layoutState.leftParallaxFactorPx = 3 / pxPerUnit;
      } else if (w < 1024) {
        // Right palm (unchanged)
        const targetHeightPx = THREE.MathUtils.clamp(h * 0.34, 170, 210);
        layoutState.palmScale = targetHeightPx / (rawPalmUnitsH * pxPerUnit);
        layoutState.baseY = camera.position.y - halfWorldH - 16 / pxPerUnit;
        layoutState.edgeBaseOffset = -14 / pxPerUnit;
        layoutState.compBaseOffset = -24 / pxPerUnit;
        layoutState.parallaxFactorPx = 8 / pxPerUnit;

        // Left palm: shifted outward & lower outside sm:px-8 text/CTA margin
        const leftHeightPx = THREE.MathUtils.clamp(h * 0.205, 98, 122);
        layoutState.leftPalmScale = leftHeightPx / (rawPalmUnitsH * pxPerUnit);
        layoutState.leftBaseY = camera.position.y - halfWorldH - 22 / pxPerUnit;
        layoutState.leftEdgeBaseOffset = -20 / pxPerUnit;
        layoutState.leftCompBaseOffset = -28 / pxPerUnit;
        layoutState.leftParallaxFactorPx = 4 / pxPerUnit;
      } else {
        // Right palm (unchanged)
        const targetHeightPx = THREE.MathUtils.clamp(h * 0.54, 198, 242);
        layoutState.palmScale = targetHeightPx / (rawPalmUnitsH * pxPerUnit);
        layoutState.baseY = camera.position.y - halfWorldH - 18 / pxPerUnit;
        layoutState.edgeBaseOffset = -16 / pxPerUnit;
        layoutState.compBaseOffset = -26 / pxPerUnit;
        layoutState.parallaxFactorPx = 10 / pxPerUnit;

        // Left palm: shifted further outward & lowered cleanly below Arabic subtitle/copy and left of Scan CTA
        const leftHeightPx = THREE.MathUtils.clamp(h * 0.29, 118, 142);
        layoutState.leftPalmScale = leftHeightPx / (rawPalmUnitsH * pxPerUnit);
        layoutState.leftBaseY = camera.position.y - halfWorldH - 28 / pxPerUnit;
        layoutState.leftEdgeBaseOffset = -21 / pxPerUnit;
        layoutState.leftCompBaseOffset = -30 / pxPerUnit;
        layoutState.leftParallaxFactorPx = 5 / pxPerUnit;
      }
    };

    updateSize();

    let nightMix = nightTargetRef.current;
    let smoothPx = parallaxTargetRef.current.x;
    let smoothPy = parallaxTargetRef.current.y;

    const applyNightMix = (mix: number) => {
      hemiLight.color.lerpColors(dayColors.hemiSky, nightColors.hemiSky, mix);
      hemiLight.groundColor.lerpColors(dayColors.hemiGround, nightColors.hemiGround, mix);
      hemiLight.intensity = THREE.MathUtils.lerp(1.15, 0.9, mix);

      keyLight.color.lerpColors(dayColors.key, nightColors.key, mix);
      keyLight.intensity = THREE.MathUtils.lerp(2.15, 1.55, mix);
      keyLight.position.set(
        THREE.MathUtils.lerp(1.2, 0.4, mix),
        THREE.MathUtils.lerp(8.5, 6.2, mix),
        THREE.MathUtils.lerp(6.8, -4.8, mix)
      );

      fillLight.color.lerpColors(dayColors.fill, nightColors.fill, mix);
      fillLight.intensity = THREE.MathUtils.lerp(0.72, 0.78, mix);

      rimLight.color.lerpColors(dayColors.rim, nightColors.rim, mix);
      rimLight.intensity = THREE.MathUtils.lerp(0.85, 1.35, mix);

      trunkMatA.color.lerpColors(dayColors.trunkA, nightColors.trunkA, mix);
      trunkMatB.color.lerpColors(dayColors.trunkB, nightColors.trunkB, mix);
      frondLitMat.color.lerpColors(dayColors.frondLit, nightColors.frondLit, mix);
      frondMidMat.color.lerpColors(dayColors.frondMid, nightColors.frondMid, mix);
      frondDeepMat.color.lerpColors(dayColors.frondDeep, nightColors.frondDeep, mix);
      dateMat.color.lerpColors(dayColors.date, nightColors.date, mix);

      if (!isSoftwareGl) {
        scene.environmentIntensity = THREE.MathUtils.lerp(0.36, 0.22, mix);
      }
      renderer!.toneMappingExposure = THREE.MathUtils.lerp(1.08, 1.02, mix);
    };

    const applyTransforms = (elapsed: number, activeMotion: boolean) => {
      const {
        halfWorldW,
        palmScale,
        baseY,
        edgeBaseOffset,
        compBaseOffset,
        parallaxFactorPx,
        leftPalmScale,
        leftBaseY,
        leftEdgeBaseOffset,
        leftCompBaseOffset,
        leftParallaxFactorPx,
      } = layoutState;
      const px = activeMotion ? smoothPx : 0;
      const py = activeMotion ? smoothPy : 0;

      for (const rig of rigs) {
        const isLeft = rig.side === -1;
        const activeScale = isLeft ? leftPalmScale : palmScale;
        const activeBaseY = isLeft ? leftBaseY : baseY;
        const activeEdgeOffset = isLeft ? leftEdgeBaseOffset : edgeBaseOffset;
        const activeCompOffset = isLeft ? leftCompBaseOffset : compBaseOffset;
        const activeParallax = isLeft ? leftParallaxFactorPx : parallaxFactorPx;

        const s = rig.isCompanion ? activeScale * 0.85 : activeScale;
        rig.root.scale.setScalar(s);

        const edgeOffset = rig.isCompanion ? activeCompOffset : activeEdgeOffset;
        const baseX = rig.side * (halfWorldW - edgeOffset);
        const depthShift = rig.isCompanion ? activeParallax * 0.65 : activeParallax;

        rig.root.position.set(
          baseX + px * depthShift,
          activeBaseY + (rig.isCompanion ? -0.1 * s : 0) + py * (activeParallax * 0.35),
          rig.isCompanion ? -0.45 : -0.15
        );

        const trunkBreeze = activeMotion
          ? Math.sin(elapsed * 0.85 + rig.basePhase) * 0.015 +
            Math.sin(elapsed * 1.45 + rig.basePhase * 0.6) * 0.006
          : 0;
        rig.root.rotation.z = trunkBreeze;

        for (const f of rig.fronds) {
          if (activeMotion) {
            const gust =
              Math.sin(elapsed * 1.35 + f.phase) * f.amp +
              Math.sin(elapsed * 2.25 + f.phase * 1.4) * (f.amp * 0.35);
            const twist = Math.cos(elapsed * 1.05 + f.phase) * (f.amp * 0.42);
            f.pivot.rotation.x = f.baseRx + gust;
            f.pivot.rotation.y = f.baseRy + twist * 0.52;
            f.pivot.rotation.z = f.baseRz + twist * 0.38;
          } else {
            f.pivot.rotation.x = f.baseRx;
            f.pivot.rotation.y = f.baseRy;
            f.pivot.rotation.z = f.baseRz;
          }
        }
      }
    };

    const clock = new THREE.Clock();
    let rafId = 0;
    let lastDrawTime = 0;
    let disposed = false;

    const renderStaticFrame = () => {
      if (disposed || !renderer) return;
      nightMix = nightTargetRef.current;
      applyNightMix(nightMix);
      applyTransforms(0, false);
      renderer.render(scene, camera);
    };

    renderOnceRef.current = () => {
      if (prefersReduced) {
        renderStaticFrame();
      }
    };

    const animate = (now: number) => {
      if (disposed || !renderer || prefersReduced) return;
      rafId = window.requestAnimationFrame(animate);

      if (isSoftwareGl && now - lastDrawTime < 48) {
        return;
      }
      lastDrawTime = now;

      const delta = Math.min(clock.getDelta(), 0.08);
      const elapsed = clock.getElapsedTime();

      const targetNight = nightTargetRef.current;
      if (Math.abs(nightMix - targetNight) > 0.002) {
        nightMix = THREE.MathUtils.lerp(nightMix, targetNight, Math.min(1, delta * 9.5));
      } else {
        nightMix = targetNight;
      }

      smoothPx = THREE.MathUtils.lerp(smoothPx, parallaxTargetRef.current.x, Math.min(1, delta * 7));
      smoothPy = THREE.MathUtils.lerp(smoothPy, parallaxTargetRef.current.y, Math.min(1, delta * 7));

      applyNightMix(nightMix);
      applyTransforms(elapsed, true);
      renderer.render(scene, camera);
    };

    const startOrStopMotion = () => {
      if (rafId) {
        window.cancelAnimationFrame(rafId);
        rafId = 0;
      }
      if (prefersReduced) {
        renderStaticFrame();
      } else {
        clock.start();
        applyNightMix(nightMix);
        applyTransforms(0, true);
        renderer?.render(scene, camera);
        rafId = window.requestAnimationFrame(animate);
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => {
            updateSize();
            if (prefersReduced) {
              renderStaticFrame();
            }
          })
        : null;
    resizeObserver?.observe(container);

    const handleMotionChange = (e: MediaQueryListEvent) => {
      prefersReduced = e.matches;
      startOrStopMotion();
    };
    reducedMotionQuery?.addEventListener('change', handleMotionChange);

    startOrStopMotion();

    return () => {
      disposed = true;
      renderOnceRef.current = null;
      if (rafId) window.cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      reducedMotionQuery?.removeEventListener('change', handleMotionChange);

      disposables.forEach((g) => g.dispose());
      trunkMatA.dispose();
      trunkMatB.dispose();
      frondLitMat.dispose();
      frondMidMat.dispose();
      frondDeepMat.dispose();
      dateMat.dispose();
      envTarget.dispose();
      renderer?.dispose();
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="pointer-events-none absolute inset-0 overflow-hidden select-none" aria-hidden="true">
        <div
          className="absolute bottom-0 -left-14 sm:-left-12 lg:-left-10 w-20 sm:w-24 lg:w-28 translate-y-4 transition-transform duration-300 ease-out"
          style={{
            transform: `translate3d(${parallax.x * 5}px, ${parallax.y * 2}px, 0)`,
          }}
        >
          <HeroEdgeFacetedPalmFallback night={night} className="w-full h-auto" />
        </div>
        <div
          className="absolute bottom-0 -right-10 sm:-right-7 lg:-right-4 w-32 sm:w-40 lg:w-48 transition-transform duration-300 ease-out"
          style={{
            transform: `translate3d(${parallax.x * 12}px, ${parallax.y * 4}px, 0)`,
          }}
        >
          <HeroEdgeFacetedPalmFallback night={night} flip className="w-full h-auto" />
        </div>
      </div>
    );
  }

  return (
    <div
      ref={containerRef}
      className="pointer-events-none absolute inset-0 overflow-hidden select-none"
      aria-hidden="true"
    >
      <canvas ref={canvasRef} className="block w-full h-full pointer-events-none" />
    </div>
  );
};
