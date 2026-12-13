import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import {
  ArrowRight,
  ChevronDown,
  ChevronUp,
  Eye,
  EyeOff,
  RotateCcw,
  RotateCw,
} from 'lucide-react';
import { SkillDomain } from '../types/learning';
import { usePreferences } from '../context/PreferencesContext';

export interface SkillRadarDatum {
  key: SkillDomain;
  label: string;
  shortLabel: string;
  score: number;
  factSummary: string;
}

interface SkillRadar3DProps {
  skills: SkillRadarDatum[];
  onSelectSkill?: (key: SkillDomain) => void;
}

interface SkillVisualSpec {
  hex: number;
  cssHex: string;
  shapeLabelRu: string;
  shapeLabelEn: string;
}

const SKILL_VISUALS: Record<SkillDomain, SkillVisualSpec> = {
  vocabulary: {
    hex: 0x2563eb,
    cssHex: '#2563EB',
    shapeLabelRu: 'раскрытая книга',
    shapeLabelEn: 'Open Codex',
  },
  grammar: {
    hex: 0x4f46e5,
    cssHex: '#4F46E5',
    shapeLabelRu: 'шестерня',
    shapeLabelEn: 'Precision Gear',
  },
  listening: {
    hex: 0x0284c7,
    cssHex: '#0284C7',
    shapeLabelRu: 'студийные наушники',
    shapeLabelEn: 'Studio Headphones',
  },
  speaking: {
    hex: 0x059669,
    cssHex: '#059669',
    shapeLabelRu: 'студийный микрофон',
    shapeLabelEn: 'Condenser Mic',
  },
  reading: {
    hex: 0xd97706,
    cssHex: '#D97706',
    shapeLabelRu: 'манускрипт и лупа',
    shapeLabelEn: 'Folio & Lens',
  },
  writing: {
    hex: 0xe11d48,
    cssHex: '#E11D48',
    shapeLabelRu: 'перьевой наконечник',
    shapeLabelEn: 'Fountain Pen Nib',
  },
};

const _targetScale = new THREE.Vector3();
const _projWorldPos = new THREE.Vector3();

function detectSoftwareWebGL(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || '');
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createDialTexture(isDark: boolean): THREE.CanvasTexture {
  const canvas = document.createElement('canvas');
  canvas.width = 1024;
  canvas.height = 1024;
  const ctx = canvas.getContext('2d')!;
  const cx = 512;
  const cy = 512;

  ctx.fillStyle = isDark ? '#111827' : '#F1F5F9';
  ctx.fillRect(0, 0, 1024, 1024);

  const radii = [84, 168, 252, 336, 420];
  radii.forEach((r, idx) => {
    ctx.beginPath();
    for (let i = 0; i <= 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      const x = cx + Math.cos(a) * r;
      const y = cy + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.strokeStyle =
      idx === 3 ? (isDark ? '#3B82F6' : '#1D4ED8') : isDark ? '#334155' : '#CBD5E1';
    ctx.lineWidth = idx === 3 ? 3.5 : 2;
    ctx.stroke();
  });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(cx + Math.cos(a) * 435, cy + Math.sin(a) * 435);
    ctx.strokeStyle = isDark ? '#475569' : '#94A3B8';
    ctx.lineWidth = 2;
    ctx.stroke();
  }

  ctx.fillStyle = isDark ? '#94A3B8' : '#475569';
  ctx.font = '600 22px monospace';
  ctx.textAlign = 'center';
  ctx.fillText('20%', cx + 88, cy - 8);
  ctx.fillText('40%', cx + 172, cy - 8);
  ctx.fillText('60%', cx + 256, cy - 8);
  ctx.fillStyle = isDark ? '#60A5FA' : '#1D4ED8';
  ctx.fillText('B2 80%', cx + 340, cy - 8);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createGearShape(teeth = 8, outerR = 0.175, innerR = 0.132, holeR = 0.048): THREE.Shape {
  const shape = new THREE.Shape();
  const step = (Math.PI * 2) / teeth;
  for (let i = 0; i < teeth; i++) {
    const a0 = i * step;
    const a1 = a0 + step * 0.22;
    const a2 = a0 + step * 0.48;
    const a3 = a0 + step * 0.72;
    const p0x = Math.cos(a0) * innerR;
    const p0y = Math.sin(a0) * innerR;
    if (i === 0) shape.moveTo(p0x, p0y);
    else shape.lineTo(p0x, p0y);
    shape.lineTo(Math.cos(a1) * outerR, Math.sin(a1) * outerR);
    shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
    shape.lineTo(Math.cos(a3) * innerR, Math.sin(a3) * innerR);
  }
  shape.closePath();

  const hole = new THREE.Path();
  hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  return shape;
}

function createPenNibShape(): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(0, 0.24);
  shape.lineTo(0.105, 0.05);
  shape.lineTo(0.068, -0.14);
  shape.lineTo(-0.068, -0.14);
  shape.lineTo(-0.105, 0.05);
  shape.closePath();

  const breather = new THREE.Path();
  breather.absarc(0, 0.025, 0.02, 0, Math.PI * 2, true);
  shape.holes.push(breather);
  return shape;
}

function buildPillarGeometries(
  key: SkillDomain,
  disposables: Array<{ dispose: () => void }>,
): {
  collarGeo: THREE.BufferGeometry;
  columnGeo: THREE.BufferGeometry;
  capGroup: THREE.Group;
  capAccentMats: THREE.MeshPhysicalMaterial[];
} {
  let collarGeo: THREE.BufferGeometry;
  let columnGeo: THREE.BufferGeometry;
  const capGroup = new THREE.Group();
  const capAccentMats: THREE.MeshPhysicalMaterial[] = [];
  const spec = SKILL_VISUALS[key];

  const makePrimaryMat = (roughness = 0.16, metalness = 0.25) => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: spec.hex,
      roughness,
      metalness,
      clearcoat: 1.0,
    });
    capAccentMats.push(mat);
    disposables.push(mat);
    return mat;
  };

  const makeBrightDetailMat = () => {
    const mat = new THREE.MeshPhysicalMaterial({
      color: 0xf8fafc,
      roughness: 0.22,
      metalness: 0.12,
      clearcoat: 0.7,
    });
    disposables.push(mat);
    return mat;
  };

  if (key === 'vocabulary') {
    // Open Book / Codex Sculpture
    collarGeo = new THREE.CylinderGeometry(0.17, 0.21, 0.09, 6);
    columnGeo = new THREE.CylinderGeometry(0.1, 0.125, 1, 6);
    columnGeo.translate(0, 0.5, 0);

    const coverMat = makePrimaryMat(0.18, 0.22);
    const pageMat = makeBrightDetailMat();

    const spineGeo = new THREE.BoxGeometry(0.045, 0.045, 0.28);
    const pageWingGeo = new THREE.BoxGeometry(0.165, 0.032, 0.26);
    const coverWingGeo = new THREE.BoxGeometry(0.175, 0.018, 0.275);
    const ribbonGeo = new THREE.BoxGeometry(0.025, 0.014, 0.31);

    const spine = new THREE.Mesh(spineGeo, coverMat);
    spine.position.y = -0.02;

    const leftPage = new THREE.Mesh(pageWingGeo, pageMat);
    leftPage.position.set(-0.085, 0.022, 0);
    leftPage.rotation.z = -0.36;

    const rightPage = new THREE.Mesh(pageWingGeo, pageMat);
    rightPage.position.set(0.085, 0.022, 0);
    rightPage.rotation.z = 0.36;

    const leftCover = new THREE.Mesh(coverWingGeo, coverMat);
    leftCover.position.set(-0.088, 0.0, 0);
    leftCover.rotation.z = -0.36;

    const rightCover = new THREE.Mesh(coverWingGeo, coverMat);
    rightCover.position.set(0.088, 0.0, 0);
    rightCover.rotation.z = 0.36;

    const ribbon = new THREE.Mesh(ribbonGeo, coverMat);
    ribbon.position.set(0, 0.018, 0.02);
    ribbon.rotation.x = 0.08;

    capGroup.add(spine, leftCover, rightCover, leftPage, rightPage, ribbon);
    capGroup.rotation.x = 0.24;
    disposables.push(spineGeo, pageWingGeo, coverWingGeo, ribbonGeo);
  } else if (key === 'grammar') {
    // Precision Interlocking Gear
    collarGeo = new THREE.BoxGeometry(0.32, 0.09, 0.32);
    columnGeo = new THREE.BoxGeometry(0.18, 1, 0.18);
    columnGeo.translate(0, 0.5, 0);

    const gearMat = makePrimaryMat(0.14, 0.38);
    const detailMat = makeBrightDetailMat();

    const gearShape = createGearShape(8, 0.165, 0.125, 0.045);
    const gearGeo = new THREE.ExtrudeGeometry(gearShape, {
      depth: 0.045,
      bevelEnabled: true,
      bevelThickness: 0.01,
      bevelSize: 0.008,
      bevelSegments: 2,
    });
    gearGeo.center();

    const gearMesh = new THREE.Mesh(gearGeo, gearMat);
    gearMesh.position.y = 0.04;
    gearMesh.rotation.y = 0.25;

    const coreGeo = new THREE.CylinderGeometry(0.042, 0.042, 0.08, 16);
    coreGeo.rotateX(Math.PI / 2);
    const coreMesh = new THREE.Mesh(coreGeo, detailMat);
    coreMesh.position.y = 0.04;
    coreMesh.rotation.y = 0.25;

    capGroup.add(gearMesh, coreMesh);
    disposables.push(gearGeo, coreGeo);
  } else if (key === 'listening') {
    // Studio Over-Ear Headphones + Acoustic Halo
    collarGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.09, 20);
    columnGeo = new THREE.CylinderGeometry(0.1, 0.12, 1, 20);
    columnGeo.translate(0, 0.5, 0);

    const shellMat = makePrimaryMat(0.14, 0.28);
    const padMat = makeBrightDetailMat();

    const headbandGeo = new THREE.TorusGeometry(0.155, 0.022, 10, 28, Math.PI);
    const headband = new THREE.Mesh(headbandGeo, shellMat);
    headband.position.y = 0.04;

    const cupGeo = new THREE.CylinderGeometry(0.068, 0.068, 0.042, 20);
    cupGeo.rotateZ(Math.PI / 2);

    const padGeo = new THREE.CylinderGeometry(0.072, 0.072, 0.022, 20);
    padGeo.rotateZ(Math.PI / 2);

    const leftCup = new THREE.Mesh(cupGeo, shellMat);
    leftCup.position.set(-0.165, 0.01, 0);
    const leftPad = new THREE.Mesh(padGeo, padMat);
    leftPad.position.set(-0.14, 0.01, 0);

    const rightCup = new THREE.Mesh(cupGeo, shellMat);
    rightCup.position.set(0.165, 0.01, 0);
    const rightPad = new THREE.Mesh(padGeo, padMat);
    rightPad.position.set(0.14, 0.01, 0);

    capGroup.add(headband, leftCup, leftPad, rightCup, rightPad);
    disposables.push(headbandGeo, cupGeo, padGeo);
  } else if (key === 'speaking') {
    // Vintage Condenser Studio Mic + U-Yoke
    collarGeo = new THREE.CylinderGeometry(0.17, 0.21, 0.09, 8);
    columnGeo = new THREE.CylinderGeometry(0.105, 0.125, 1, 8);
    columnGeo.translate(0, 0.5, 0);

    const micMat = makePrimaryMat(0.14, 0.34);
    const grilleMat = makeBrightDetailMat();

    const bodyGeo = new THREE.CylinderGeometry(0.078, 0.068, 0.14, 18);
    const body = new THREE.Mesh(bodyGeo, micMat);
    body.position.y = 0.02;

    const domeGeo = new THREE.SphereGeometry(0.078, 18, 12, 0, Math.PI * 2, 0, Math.PI / 2);
    const dome = new THREE.Mesh(domeGeo, grilleMat);
    dome.position.y = 0.09;

    const ringGeo = new THREE.TorusGeometry(0.08, 0.012, 8, 20);
    const ring = new THREE.Mesh(ringGeo, micMat);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.09;

    const yokeGeo = new THREE.TorusGeometry(0.13, 0.016, 8, 24, Math.PI);
    const yoke = new THREE.Mesh(yokeGeo, micMat);
    yoke.rotation.z = Math.PI;
    yoke.position.y = 0.04;

    const stemGeo = new THREE.CylinderGeometry(0.02, 0.028, 0.08, 12);
    const stem = new THREE.Mesh(stemGeo, micMat);
    stem.position.y = -0.11;

    capGroup.add(body, dome, ring, yoke, stem);
    disposables.push(bodyGeo, domeGeo, ringGeo, yokeGeo, stemGeo);
  } else if (key === 'reading') {
    // Manuscript Folio + Cohesive Optical Magnifier Assembly
    collarGeo = new THREE.CylinderGeometry(0.18, 0.22, 0.09, 4);
    collarGeo.rotateY(Math.PI / 4);
    columnGeo = new THREE.CylinderGeometry(0.115, 0.135, 1, 4);
    columnGeo.rotateY(Math.PI / 4);
    columnGeo.translate(0, 0.5, 0);

    const accentMat = makePrimaryMat(0.16, 0.28);
    const folioMat = makeBrightDetailMat();

    const folioGeo = new THREE.BoxGeometry(0.22, 0.026, 0.27);
    const folio = new THREE.Mesh(folioGeo, folioMat);
    folio.position.set(-0.025, -0.04, 0);
    folio.rotation.set(0.22, 0.12, -0.12);

    const lineGeo = new THREE.BoxGeometry(0.14, 0.01, 0.018);
    const line1 = new THREE.Mesh(lineGeo, accentMat);
    line1.position.set(-0.03, -0.014, -0.055);
    line1.rotation.copy(folio.rotation);
    const line2 = new THREE.Mesh(lineGeo, accentMat);
    line2.position.set(-0.03, -0.024, 0.015);
    line2.rotation.copy(folio.rotation);

    // Unified magnifier sub-group so rim, glass, collar & handle share exact local axes
    const magnifierGroup = new THREE.Group();

    const rimGeo = new THREE.TorusGeometry(0.098, 0.016, 12, 28);
    const rim = new THREE.Mesh(rimGeo, accentMat);

    const lensGlassGeo = new THREE.CylinderGeometry(0.086, 0.086, 0.012, 24);
    lensGlassGeo.rotateX(Math.PI / 2);
    const lensGlassMat = new THREE.MeshPhysicalMaterial({
      color: 0xe0f2fe,
      roughness: 0.05,
      metalness: 0.05,
      transparent: true,
      opacity: 0.45,
      clearcoat: 1.0,
    });
    const lensGlass = new THREE.Mesh(lensGlassGeo, lensGlassMat);

    const lensCollarGeo = new THREE.CylinderGeometry(0.018, 0.021, 0.024, 14);
    const lensCollar = new THREE.Mesh(lensCollarGeo, folioMat);
    lensCollar.position.set(0, -0.112, 0);

    const handleGeo = new THREE.CylinderGeometry(0.015, 0.02, 0.13, 14);
    const handle = new THREE.Mesh(handleGeo, accentMat);
    handle.position.set(0, -0.186, 0);

    const pommelGeo = new THREE.SphereGeometry(0.02, 12, 10);
    const pommel = new THREE.Mesh(pommelGeo, folioMat);
    pommel.position.set(0, -0.252, 0);

    magnifierGroup.add(rim, lensGlass, lensCollar, handle, pommel);
    magnifierGroup.position.set(0.04, 0.135, 0.03);
    magnifierGroup.rotation.set(-0.48, 0.24, -0.52);

    capGroup.add(folio, line1, line2, magnifierGroup);
    disposables.push(
      folioGeo,
      lineGeo,
      rimGeo,
      lensGlassGeo,
      lensGlassMat,
      lensCollarGeo,
      handleGeo,
      pommelGeo,
    );
  } else {
    // writing: Sculpted Fountain Pen Nib + Faceted Inkwell Base
    collarGeo = new THREE.CylinderGeometry(0.17, 0.21, 0.09, 3);
    columnGeo = new THREE.CylinderGeometry(0.08, 0.13, 1, 3);
    columnGeo.translate(0, 0.5, 0);

    const nibMat = makePrimaryMat(0.12, 0.35);
    const inkwellMat = makeBrightDetailMat();

    const inkwellGeo = new THREE.CylinderGeometry(0.105, 0.13, 0.075, 6);
    const inkwell = new THREE.Mesh(inkwellGeo, inkwellMat);
    inkwell.position.y = -0.07;

    const nibShape = createPenNibShape();
    const nibGeo = new THREE.ExtrudeGeometry(nibShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    nibGeo.center();
    const nibMesh = new THREE.Mesh(nibGeo, nibMat);
    nibMesh.position.y = 0.1;

    const collarRingGeo = new THREE.TorusGeometry(0.082, 0.015, 8, 24);
    const collarRing = new THREE.Mesh(collarRingGeo, nibMat);
    collarRing.rotation.x = Math.PI / 2;
    collarRing.position.y = -0.02;

    capGroup.add(inkwell, nibMesh, collarRing);
    disposables.push(inkwellGeo, nibGeo, collarRingGeo);
  }

  disposables.push(collarGeo, columnGeo);
  return { collarGeo, columnGeo, capGroup, capAccentMats };
}

export function SkillRadar3D({ skills, onSelectSkill }: SkillRadar3DProps) {
  const { theme, pick } = usePreferences();
  const mountRef = useRef<HTMLDivElement | null>(null);
  const floatingLabelRef = useRef<HTMLDivElement | null>(null);

  const [selectedKey, setSelectedKey] = useState<SkillDomain | null>('vocabulary');
  const [hoveredKey, setHoveredKey] = useState<SkillDomain | null>(null);
  const [dockHoveredKey, setDockHoveredKey] = useState<SkillDomain | null>(null);
  const [showTargetShell, setShowTargetShell] = useState(true);
  const [autoRotate, setAutoRotate] = useState(() => {
    if (
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches
    ) {
      return false;
    }
    return true;
  });
  const [hudCollapsed, setHudCollapsed] = useState(false);
  const [webglError, setWebglError] = useState(false);

  const skillsRef = useRef<SkillRadarDatum[]>(skills);
  const selectedKeyRef = useRef<SkillDomain | null>(selectedKey);
  const hoveredKeyRef = useRef<SkillDomain | null>(null);
  const dockHoveredKeyRef = useRef<SkillDomain | null>(null);
  const showTargetRef = useRef<boolean>(showTargetShell);
  const autoRotateRef = useRef<boolean>(autoRotate);
  const themeRef = useRef(theme);
  const resetViewRef = useRef<(() => void) | null>(null);
  const nudgeRenderRef = useRef<(() => void) | null>(null);
  const syncSceneThemeRef = useRef<((isDark: boolean) => void) | null>(null);

  useEffect(() => {
    skillsRef.current = skills;
    nudgeRenderRef.current?.();
  }, [skills]);

  useEffect(() => {
    selectedKeyRef.current = selectedKey;
    nudgeRenderRef.current?.();
  }, [selectedKey]);

  useEffect(() => {
    dockHoveredKeyRef.current = dockHoveredKey;
    nudgeRenderRef.current?.();
  }, [dockHoveredKey]);

  useEffect(() => {
    showTargetRef.current = showTargetShell;
    nudgeRenderRef.current?.();
  }, [showTargetShell]);

  useEffect(() => {
    autoRotateRef.current = autoRotate;
    nudgeRenderRef.current?.();
  }, [autoRotate]);

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const target = e.target;
      if (target instanceof HTMLElement) {
        if (
          target.isContentEditable ||
          target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.closest('input, textarea, select, [contenteditable="true"]')
        ) {
          return;
        }
      }
      if (e.code === 'KeyR' || e.key.toLowerCase() === 'r') {
        e.preventDefault();
        setAutoRotate((r) => !r);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  useEffect(() => {
    themeRef.current = theme;
    syncSceneThemeRef.current?.(theme === 'dark');
    nudgeRenderRef.current?.();
  }, [theme]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const isDarkInit = themeRef.current === 'dark';

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: 'high-performance',
      });
    } catch {
      setWebglError(true);
      return;
    }

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(420, container.clientHeight);
    renderer.setSize(width, height);
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.06;
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.cursor = 'grab';

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglError(true);
    };
    const onContextRestored = () => setWebglError(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(isDarkInit ? 0x0b1120 : 0xf8fafc);
    scene.fog = new THREE.FogExp2(isDarkInit ? 0x0b1120 : 0xf8fafc, 0.028);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    pmremGenerator.dispose();

    const camera = new THREE.PerspectiveCamera(40, width / height, 0.1, 100);
    camera.position.set(0, 5.1, 7.9);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 4.6;
    controls.maxDistance = 12.8;
    controls.minPolarAngle = 0.25;
    controls.maxPolarAngle = Math.PI / 2 - 0.08;
    controls.target.set(0, 0.8, 0);

    const hemi = new THREE.HemisphereLight(
      isDarkInit ? 0xdbeafe : 0xffffff,
      isDarkInit ? 0x1e293b : 0xcbd5e1,
      isDarkInit ? 0.78 : 0.92,
    );
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff7ed, 1.45);
    keyLight.position.set(5, 8, 5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(1024, 1024);
    keyLight.shadow.camera.left = -5;
    keyLight.shadow.camera.right = 5;
    keyLight.shadow.camera.top = 5;
    keyLight.shadow.camera.bottom = -5;
    keyLight.shadow.bias = -0.0005;
    keyLight.shadow.normalBias = 0.02;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xbfdbfe, 0.75);
    rimLight.position.set(-5, 4, -5);
    scene.add(rimLight);

    const disposables: Array<{ dispose: () => void }> = [];

    // 1. Plinth Group
    const plinthGroup = new THREE.Group();
    let currentDialTex = createDialTexture(isDarkInit);
    currentDialTex.anisotropy = renderer.capabilities.getMaxAnisotropy();

    const lowerBaseGeo = new THREE.CylinderGeometry(3.45, 3.65, 0.22, 6);
    const lowerBaseMat = new THREE.MeshStandardMaterial({
      color: isDarkInit ? 0x1e293b : 0xe2e8f0,
      roughness: 0.65,
      metalness: 0.15,
    });
    const lowerBase = new THREE.Mesh(lowerBaseGeo, lowerBaseMat);
    lowerBase.position.y = -0.14;
    lowerBase.receiveShadow = true;
    plinthGroup.add(lowerBase);
    disposables.push(lowerBaseGeo, lowerBaseMat);

    const topPlateGeo = new THREE.CylinderGeometry(3.15, 3.2, 0.06, 6);
    const topPlateMat = new THREE.MeshStandardMaterial({
      map: currentDialTex,
      roughness: 0.45,
      metalness: 0.08,
    });
    const topPlate = new THREE.Mesh(topPlateGeo, topPlateMat);
    topPlate.position.y = 0.0;
    topPlate.receiveShadow = true;
    plinthGroup.add(topPlate);
    disposables.push(topPlateGeo, topPlateMat);

    const hubGeo = new THREE.OctahedronGeometry(0.18, 0);
    const hubMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      metalness: 0.25,
      roughness: 0.15,
      clearcoat: 1.0,
    });
    const hubMesh = new THREE.Mesh(hubGeo, hubMat);
    hubMesh.position.y = 0.18;
    plinthGroup.add(hubMesh);
    disposables.push(hubGeo, hubMat);

    scene.add(plinthGroup);

    // 2. B2 Target 80% Shell Group
    const targetGroup = new THREE.Group();
    const targetPts: THREE.Vector3[] = [];
    const targetRadius = 2.6 * 0.8;
    const targetY = 0.08 + 2.2 * 0.8;
    for (let i = 0; i < 6; i++) {
      const angle = (i / 6) * Math.PI * 2 - Math.PI / 2;
      targetPts.push(
        new THREE.Vector3(Math.cos(angle) * targetRadius, targetY, Math.sin(angle) * targetRadius),
      );
    }
    const targetLoopGeo = new THREE.BufferGeometry().setFromPoints([...targetPts, targetPts[0]]);
    const targetLoopMat = new THREE.LineBasicMaterial({
      color: 0x059669,
      transparent: true,
      opacity: 0.85,
    });
    const targetLoop = new THREE.Line(targetLoopGeo, targetLoopMat);
    targetGroup.add(targetLoop);
    disposables.push(targetLoopGeo, targetLoopMat);

    const targetShellGeo = new THREE.CylinderGeometry(targetRadius, targetRadius, 0.04, 6);
    const targetShellMat = new THREE.MeshStandardMaterial({
      color: 0x059669,
      transparent: true,
      opacity: 0.1,
      roughness: 0.3,
      depthWrite: false,
    });
    const targetDisk = new THREE.Mesh(targetShellGeo, targetShellMat);
    targetDisk.position.y = targetY;
    targetGroup.add(targetDisk);
    disposables.push(targetShellGeo, targetShellMat);
    scene.add(targetGroup);

    // 3. Six Procedural Thematic Sculptures + Accurate Pillar & Vertex Raycast Targets
    const radarGroup = new THREE.Group();
    const maxRadius = 2.6;
    const maxHeight = 2.25;
    const currentScores = skillsRef.current.map((s) => s.score);

    const unitProxyGeo = new THREE.CylinderGeometry(0.28, 0.32, 1, 12);
    unitProxyGeo.translate(0, 0.5, 0);
    const baseDiscGeo = new THREE.CylinderGeometry(0.36, 0.38, 0.08, 16);
    baseDiscGeo.translate(0, 0.04, 0);
    const haloRingGeo = new THREE.RingGeometry(0.28, 0.37, 24);
    haloRingGeo.rotateX(-Math.PI / 2);
    const vertexProxyGeo = new THREE.SphereGeometry(0.26, 8, 8);
    const invisibleMat = new THREE.MeshBasicMaterial({ visible: false });
    disposables.push(unitProxyGeo, baseDiscGeo, haloRingGeo, vertexProxyGeo, invisibleMat);

    interface PillarRig {
      key: SkillDomain;
      group: THREE.Group;
      column: THREE.Mesh;
      capGroup: THREE.Group;
      proxy: THREE.Mesh;
      vertexProxy: THREE.Mesh;
      halo: THREE.Mesh;
      haloMat: THREE.MeshBasicMaterial;
      collarMat: THREE.MeshStandardMaterial;
      columnMat: THREE.MeshPhysicalMaterial;
      capAccentMats: THREE.MeshPhysicalMaterial[];
      baseColor: number;
      angle: number;
      pillarH: number;
    }

    const pillars: PillarRig[] = [];
    const clickableTargets: THREE.Object3D[] = [];

    skillsRef.current.forEach((sk, idx) => {
      const spec = SKILL_VISUALS[sk.key];
      const angle = (idx / 6) * Math.PI * 2 - Math.PI / 2;
      const group = new THREE.Group();
      const baseDist = maxRadius * 0.92;
      group.position.set(Math.cos(angle) * baseDist, 0.04, Math.sin(angle) * baseDist);

      const { collarGeo, columnGeo, capGroup, capAccentMats } = buildPillarGeometries(
        sk.key,
        disposables,
      );

      const collarMat = new THREE.MeshStandardMaterial({
        color: spec.hex,
        roughness: 0.35,
        metalness: 0.35,
      });
      const collar = new THREE.Mesh(collarGeo, collarMat);
      collar.castShadow = !isSoftwareGl;
      collar.userData.skillKey = sk.key;
      collar.layers.enable(1);
      group.add(collar);

      const haloMat = new THREE.MeshBasicMaterial({
        color: spec.hex,
        transparent: true,
        opacity: 0.25,
        side: THREE.DoubleSide,
      });
      const halo = new THREE.Mesh(haloRingGeo, haloMat);
      halo.position.y = 0.005;
      group.add(halo);

      const columnMat = new THREE.MeshPhysicalMaterial({
        color: spec.hex,
        roughness: 0.22,
        metalness: 0.12,
        clearcoat: 0.85,
      });
      const column = new THREE.Mesh(columnGeo, columnMat);
      column.position.y = 0.04;
      column.castShadow = !isSoftwareGl;
      column.userData.skillKey = sk.key;
      column.layers.enable(1);
      group.add(column);

      capGroup.rotation.y = idx * 0.65;
      capGroup.traverse((obj) => {
        obj.userData.skillKey = sk.key;
        obj.layers.enable(1);
      });
      group.add(capGroup);

      const basePad = new THREE.Mesh(baseDiscGeo, invisibleMat);
      basePad.layers.set(1);
      basePad.userData.skillKey = sk.key;
      group.add(basePad);

      const proxy = new THREE.Mesh(unitProxyGeo, invisibleMat);
      proxy.layers.set(1);
      proxy.userData.skillKey = sk.key;
      group.add(proxy);

      // Raycast sphere anchored dynamically to each diamond polygon vertex
      const vertexProxy = new THREE.Mesh(vertexProxyGeo, invisibleMat);
      vertexProxy.layers.set(1);
      vertexProxy.userData.skillKey = sk.key;
      radarGroup.add(vertexProxy);

      clickableTargets.push(basePad, proxy, collar, column, capGroup, vertexProxy);
      disposables.push(collarMat, columnMat, haloMat);
      radarGroup.add(group);
      pillars.push({
        key: sk.key,
        group,
        column,
        capGroup,
        proxy,
        vertexProxy,
        halo,
        haloMat,
        collarMat,
        columnMat,
        capAccentMats,
        baseColor: spec.hex,
        angle,
        pillarH: 0.2,
      });
    });

    // 4. Dynamic Skill Radar Surface Mesh
    const polyPositions = new Float32Array(7 * 3);
    const polyIndices = [0, 1, 2, 0, 2, 3, 0, 3, 4, 0, 4, 5, 0, 5, 6, 0, 6, 1];
    const polyGeo = new THREE.BufferGeometry();
    polyGeo.setAttribute('position', new THREE.BufferAttribute(polyPositions, 3));
    polyGeo.setIndex(polyIndices);
    const polyMat = new THREE.MeshPhysicalMaterial({
      color: 0x3b82f6,
      roughness: 0.22,
      metalness: 0.08,
      clearcoat: 0.9,
      transparent: true,
      opacity: 0.54,
      side: THREE.DoubleSide,
      polygonOffset: true,
      polygonOffsetFactor: -1,
      polygonOffsetUnits: -1,
    });
    const polyMesh = new THREE.Mesh(polyGeo, polyMat);
    radarGroup.add(polyMesh);
    disposables.push(polyGeo, polyMat);

    const rimPositions = new Float32Array(7 * 3);
    const rimGeo = new THREE.BufferGeometry();
    rimGeo.setAttribute('position', new THREE.BufferAttribute(rimPositions, 3));
    const rimMat = new THREE.LineBasicMaterial({ color: isDarkInit ? 0x60a5fa : 0x1e3a8a });
    const rimLine = new THREE.Line(rimGeo, rimMat);
    radarGroup.add(rimLine);
    disposables.push(rimGeo, rimMat);

    scene.add(radarGroup);

    syncSceneThemeRef.current = (isDark: boolean) => {
      scene.background = new THREE.Color(isDark ? 0x0b1120 : 0xf8fafc);
      scene.fog = new THREE.FogExp2(isDark ? 0x0b1120 : 0xf8fafc, 0.028);
      hemi.color.setHex(isDark ? 0xdbeafe : 0xffffff);
      hemi.groundColor.setHex(isDark ? 0x1e293b : 0xcbd5e1);
      hemi.intensity = isDark ? 0.78 : 0.92;
      lowerBaseMat.color.setHex(isDark ? 0x1e293b : 0xe2e8f0);
      rimMat.color.setHex(isDark ? 0x60a5fa : 0x1e3a8a);

      const nextTex = createDialTexture(isDark);
      nextTex.anisotropy = renderer.capabilities.getMaxAnisotropy();
      topPlateMat.map = nextTex;
      topPlateMat.needsUpdate = true;
      currentDialTex.dispose();
      currentDialTex = nextTex;
    };

    const baseColorTmp = new THREE.Color();

    const updateFloatingHoverLabel = () => {
      const labelEl = floatingLabelRef.current;
      if (!labelEl) return;
      const activeHover = hoveredKeyRef.current || dockHoveredKeyRef.current;
      if (!activeHover) {
        labelEl.style.opacity = '0';
        return;
      }
      const rig = pillars.find((p) => p.key === activeHover);
      if (!rig) {
        labelEl.style.opacity = '0';
        return;
      }

      scene.updateMatrixWorld(true);
      _projWorldPos.set(0, rig.pillarH + 0.58, 0);
      rig.group.localToWorld(_projWorldPos);
      _projWorldPos.project(camera);

      if (_projWorldPos.z > 1) {
        labelEl.style.opacity = '0';
        return;
      }

      const w = container.clientWidth;
      const h = container.clientHeight;
      const px = (_projWorldPos.x * 0.5 + 0.5) * w;
      const py = (-_projWorldPos.y * 0.5 + 0.5) * h;

      labelEl.style.transform = `translate3d(${Math.round(px)}px, ${Math.round(py)}px, 0) translate(-50%, -100%)`;
      labelEl.style.opacity = '1';
    };

    const updateDynamicGeometry = (delta: number): boolean => {
      let moving = false;
      const latest = skillsRef.current;
      let sum = 0;
      const activeHover = hoveredKeyRef.current || dockHoveredKeyRef.current;

      for (let i = 0; i < 6; i++) {
        const targetVal = latest[i]?.score ?? 0;
        sum += targetVal;
        const nextVal = THREE.MathUtils.damp(currentScores[i], targetVal, 6.5, delta);
        if (Math.abs(nextVal - targetVal) > 0.05) moving = true;
        currentScores[i] = nextVal;

        const norm = THREE.MathUtils.clamp(nextVal / 100, 0, 1);
        const pillarH = 0.2 + norm * maxHeight;
        const p = pillars[i];
        p.pillarH = pillarH;
        p.column.scale.set(1, pillarH, 1);
        p.capGroup.position.y = pillarH + 0.24;

        // Independent sculpture rotation even when turntable auto-rotate is off
        if (!prefersReducedMotion && !isSoftwareGl) {
          p.capGroup.rotation.y += delta * 0.72;
        }

        // Keep raycast proxy tightly bound to actual visible pillar + sculpture height
        p.proxy.scale.set(1, pillarH + 0.48, 1);

        const isSelected = p.key === selectedKeyRef.current;
        const isHovered = p.key === activeHover;

        baseColorTmp.setHex(p.baseColor);
        if (isHovered) {
          p.columnMat.emissive.setHex(p.baseColor);
          p.columnMat.emissiveIntensity = 0.28;
          p.haloMat.opacity = 0.9;
          p.halo.scale.setScalar(1.2);
        } else if (isSelected) {
          p.columnMat.emissive.setHex(p.baseColor);
          p.columnMat.emissiveIntensity = 0.2;
          p.haloMat.opacity = 0.78;
          p.halo.scale.setScalar(1.14);
        } else {
          p.columnMat.emissive.setHex(0x000000);
          p.columnMat.emissiveIntensity = 0;
          p.haloMat.opacity = 0.22;
          p.halo.scale.setScalar(1);
        }
        p.columnMat.color.copy(baseColorTmp);

        p.capAccentMats.forEach((mat) => {
          mat.color.copy(baseColorTmp);
          mat.emissive.setHex(isHovered || isSelected ? p.baseColor : 0x000000);
          mat.emissiveIntensity = isHovered ? 0.36 : isSelected ? 0.26 : 0;
        });

        _targetScale.setScalar(isHovered ? 1.2 : isSelected ? 1.14 : 1);
        p.capGroup.scale.lerp(_targetScale, 0.22);

        const r = 0.28 + norm * (maxRadius * 0.92 - 0.28);
        const vx = Math.cos(p.angle) * r;
        const vz = Math.sin(p.angle) * r;
        const vy = 0.08 + norm * (maxHeight * 0.78);

        p.vertexProxy.position.set(vx, vy, vz);

        polyPositions[(i + 1) * 3] = vx;
        polyPositions[(i + 1) * 3 + 1] = vy;
        polyPositions[(i + 1) * 3 + 2] = vz;

        rimPositions[i * 3] = vx;
        rimPositions[i * 3 + 1] = vy + 0.015;
        rimPositions[i * 3 + 2] = vz;
      }

      const avgNorm = THREE.MathUtils.clamp(sum / 600, 0, 1);
      polyPositions[0] = 0;
      polyPositions[1] = 0.16 + avgNorm * (maxHeight * 0.88);
      polyPositions[2] = 0;

      rimPositions[18] = rimPositions[0];
      rimPositions[19] = rimPositions[1];
      rimPositions[20] = rimPositions[2];

      polyGeo.attributes.position.needsUpdate = true;
      polyGeo.computeVertexNormals();
      rimGeo.attributes.position.needsUpdate = true;

      targetGroup.visible = showTargetRef.current;
      return moving;
    };

    // Accurate Raycasting (altars + sculptures + radar diamond vertices)
    const raycaster = new THREE.Raycaster();
    raycaster.layers.set(1);
    const pointer = new THREE.Vector2();
    let pointerDownPos: { x: number; y: number } | null = null;

    const pickSkillAtPointer = (clientX: number, clientY: number): SkillDomain | null => {
      const rect = renderer.domElement.getBoundingClientRect();
      if (rect.width <= 0 || rect.height <= 0) return null;
      pointer.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      scene.updateMatrixWorld(true);
      raycaster.setFromCamera(pointer, camera);
      const hits = raycaster.intersectObjects(clickableTargets, true);
      if (hits.length > 0) {
        const hitKey = hits[0].object.userData.skillKey as SkillDomain | undefined;
        return hitKey || null;
      }
      return null;
    };

    const onPointerDown = (ev: PointerEvent) => {
      pointerDownPos = { x: ev.clientX, y: ev.clientY };
    };

    const onPointerMove = (ev: PointerEvent) => {
      const hitKey = pickSkillAtPointer(ev.clientX, ev.clientY);
      if (hitKey !== hoveredKeyRef.current) {
        hoveredKeyRef.current = hitKey;
        setHoveredKey(hitKey);
        renderer.domElement.style.cursor = hitKey ? 'pointer' : 'grab';
        nudgeRenderRef.current?.();
      }
    };

    const onPointerLeave = () => {
      if (hoveredKeyRef.current !== null) {
        hoveredKeyRef.current = null;
        setHoveredKey(null);
        renderer.domElement.style.cursor = 'grab';
        nudgeRenderRef.current?.();
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      if (!pointerDownPos) return;
      const dx = ev.clientX - pointerDownPos.x;
      const dy = ev.clientY - pointerDownPos.y;
      pointerDownPos = null;
      if (Math.hypot(dx, dy) > 6) return;

      const hitKey = pickSkillAtPointer(ev.clientX, ev.clientY);
      setSelectedKey(hitKey ?? null);
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerleave', onPointerLeave);
    renderer.domElement.addEventListener('pointerup', onPointerUp);

    let frameId = 0;
    let disposed = false;
    let renderBusy = false;
    let renderDirty = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          return;
        }
        const state =
          sync && gl.getSyncParameter ? gl.getSyncParameter(sync, gl.SYNC_STATUS) : gl.SIGNALED;
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync && gl.deleteSync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function requestRender() {
      if (disposed) return;
      if (renderBusy) {
        renderDirty = true;
        return;
      }
      renderBusy = true;
      frameId = requestAnimationFrame(() => {
        if (disposed) return;
        renderDirty = false;
        const delta = Math.min(0.05, clock.getDelta());
        if (
          autoRotateRef.current &&
          !isSoftwareGl &&
          !hoveredKeyRef.current &&
          !dockHoveredKeyRef.current
        ) {
          radarGroup.rotation.y += delta * 0.2;
          plinthGroup.rotation.y = radarGroup.rotation.y;
          targetGroup.rotation.y = radarGroup.rotation.y;
        }
        const animating = updateDynamicGeometry(delta);
        const controlsMoving = controls.update();
        renderer.render(scene, camera);
        updateFloatingHoverLabel();

        const done = () => {
          renderBusy = false;
          if (disposed) return;
          const keepSpinningSculptures = !prefersReducedMotion && !isSoftwareGl;
          if (
            renderDirty ||
            animating ||
            controlsMoving ||
            keepSpinningSculptures ||
            (autoRotateRef.current && !isSoftwareGl && !hoveredKeyRef.current)
          ) {
            requestRender();
          }
        };
        if (isSoftwareGl) afterDraw(done);
        else done();
      });
    }

    nudgeRenderRef.current = requestRender;
    resetViewRef.current = () => {
      camera.position.set(0, 5.1, 7.9);
      controls.target.set(0, 0.8, 0);
      radarGroup.rotation.y = 0;
      plinthGroup.rotation.y = 0;
      targetGroup.rotation.y = 0;
      controls.update();
      requestRender();
    };

    controls.addEventListener('change', requestRender);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const w = Math.max(300, Math.round(entry.contentRect.width));
        const h = Math.max(400, Math.round(entry.contentRect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h);
        requestRender();
      }
    });
    resizeObserver.observe(container);

    updateDynamicGeometry(0.016);
    requestRender();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      resizeObserver.disconnect();
      controls.removeEventListener('change', requestRender);
      controls.dispose();
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerleave', onPointerLeave);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      currentDialTex.dispose();
      envTex.dispose();
      disposables.forEach((d) => d.dispose());
      renderer.dispose();
    };
  }, []);

  const activeHoverKey = hoveredKey || dockHoveredKey;
  const cardKey = activeHoverKey || selectedKey;
  const selectedSkill = cardKey ? skills.find((s) => s.key === cardKey) || null : null;
  const selectedSpec = selectedSkill ? SKILL_VISUALS[selectedSkill.key] : null;

  const floatingSkill = activeHoverKey
    ? skills.find((s) => s.key === activeHoverKey) || null
    : null;
  const floatingSpec = floatingSkill ? SKILL_VISUALS[floatingSkill.key] : null;

  if (webglError) {
    return (
      <div className="bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-6 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h3 className="font-display text-lg font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
            {pick('Профиль навыков B2 (2D-резерв)', 'B2 Skill Profile (2D Fallback)')}
          </h3>
          <span className="text-xs font-mono text-[#64748B] dark:text-[#94A3B8]">
            {pick('WebGL недоступен', 'WebGL unavailable')}
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
          {skills.map((s) => (
            <div
              key={s.key}
              className="p-3 bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-lg"
            >
              <div className="flex items-center gap-1.5 text-xs text-[#475569] dark:text-[#94A3B8]">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: SKILL_VISUALS[s.key].cssHex }}
                />
                {s.label}
              </div>
              <div className="font-mono text-xl font-semibold text-[#0F172A] dark:text-[#F1F5F9] tabular-nums mt-1">
                {s.score}%
              </div>
              <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8] mt-0.5">
                {s.factSummary}
              </div>
            </div>
          ))}
        </div>
      </div>
    );
  }

  return (
    <div className="relative bg-[#F8FAFC] dark:bg-[#0B1120] border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl overflow-hidden h-[540px] sm:h-[620px]">
      {/* Isolated WebGL Mount Container */}
      <div ref={mountRef} className="w-full h-full active:cursor-grabbing" />

      {/* 3D Projected Floating Altar Hover Badge (Zero blur over WebGL) */}
      <div
        ref={floatingLabelRef}
        style={{ opacity: 0, left: 0, top: 0 }}
        className="pointer-events-none absolute z-20 transition-opacity duration-150"
      >
        {floatingSkill && floatingSpec && (
          <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-lg bg-white dark:bg-[#111827] border border-[#E2E8F0] dark:border-[#334155] shadow-md text-xs font-medium text-[#0F172A] dark:text-[#F1F5F9] whitespace-nowrap">
            <span
              className="w-2 h-2 rounded-xs shrink-0"
              style={{ backgroundColor: floatingSpec.cssHex }}
            />
            <span>{floatingSkill.shortLabel}</span>
            <span
              className="font-mono font-semibold tabular-nums"
              style={{ color: floatingSpec.cssHex }}
            >
              {floatingSkill.score}%
            </span>
          </div>
        )}
      </div>

      {/* Top-Left Minimal Spec Card (Dismisses cleanly on empty-space click) */}
      {selectedSkill && selectedSpec && (
        <div className="absolute top-4 left-4 z-10 max-w-xs bg-white/95 dark:bg-[#111827]/95 border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl p-3.5 shadow-sm">
          <div className="text-[11px] font-mono text-[#64748B] dark:text-[#94A3B8] tabular-nums">
            {pick('3D-радар готовности · Цель B2 = 80%', '3D Readiness Radar · B2 Target = 80%')}
          </div>
          <div className="mt-1.5 space-y-1">
            <div className="flex items-center justify-between gap-3">
              <span className="inline-flex items-center gap-2 text-sm font-semibold text-[#0F172A] dark:text-[#F1F5F9]">
                <span
                  className="w-2.5 h-2.5 rounded-sm shrink-0"
                  style={{ backgroundColor: selectedSpec.cssHex }}
                />
                {selectedSkill.label}
              </span>
              <span
                className="font-mono text-base font-semibold tabular-nums"
                style={{ color: selectedSpec.cssHex }}
              >
                {selectedSkill.score}%
              </span>
            </div>
            <div className="text-[11px] text-[#64748B] dark:text-[#94A3B8]">
              {pick('Скульптура:', 'Sculpture:')}{' '}
              {pick(selectedSpec.shapeLabelRu, selectedSpec.shapeLabelEn)}
            </div>
            <div className="text-xs text-[#475569] dark:text-[#CBD5E1]">
              {selectedSkill.factSummary}
            </div>
            {onSelectSkill && (
              <button
                onClick={() => onSelectSkill(selectedSkill.key)}
                className="mt-1 inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] dark:text-[#60A5FA] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
              >
                {pick('Открыть тренажёр', 'Open trainer')}
                <ArrowRight className="w-3 h-3" />
              </button>
            )}
          </div>
        </div>
      )}

      {/* Collapsible Bottom Control Dock */}
      <div className="absolute bottom-3 left-1/2 -translate-x-1/2 z-10 w-[min(95%,780px)] flex flex-col items-center">
        <button
          onClick={() => setHudCollapsed((c) => !c)}
          className="inline-flex items-center gap-1 px-3 py-1 text-[11px] font-medium text-[#475569] dark:text-[#94A3B8] bg-white dark:bg-[#111827] border border-b-0 border-[#E2E8F0] dark:border-[#1E293B] rounded-t-lg hover:text-[#0F172A] dark:hover:text-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
        >
          {hudCollapsed ? (
            <>
              <ChevronUp className="w-3 h-3" />
              {pick('Показать управление 3D', 'Show 3D controls')}
            </>
          ) : (
            <>
              <ChevronDown className="w-3 h-3" />
              {pick('Скрыть панель', 'Hide controls')}
            </>
          )}
        </button>

        {!hudCollapsed && (
          <div className="w-full bg-white/95 dark:bg-[#111827]/95 border border-[#E2E8F0] dark:border-[#1E293B] rounded-xl px-3 py-2.5 shadow-sm flex flex-wrap items-center justify-between gap-2">
            <div className="flex flex-wrap items-center gap-1">
              {skills.map((s) => {
                const spec = SKILL_VISUALS[s.key];
                const isActive = s.key === selectedKey;
                return (
                  <button
                    key={s.key}
                    onClick={() => setSelectedKey(s.key)}
                    onMouseEnter={() => setDockHoveredKey(s.key)}
                    onMouseLeave={() =>
                      setDockHoveredKey((prev) => (prev === s.key ? null : prev))
                    }
                    className={`inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      isActive
                        ? 'text-white'
                        : 'text-[#475569] dark:text-[#CBD5E1] hover:bg-[#F1F5F9] dark:hover:bg-[#1E293B] hover:text-[#0F172A] dark:hover:text-[#F1F5F9]'
                    }`}
                    style={isActive ? { backgroundColor: spec.cssHex } : undefined}
                  >
                    <span
                      className="w-2 h-2 rounded-xs shrink-0"
                      style={{ backgroundColor: isActive ? '#FFFFFF' : spec.cssHex }}
                    />
                    {s.shortLabel} · {s.score}%
                  </button>
                );
              })}
            </div>

            <div className="flex items-center gap-1.5 shrink-0">
              <button
                onClick={() => setShowTargetShell((v) => !v)}
                className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  showTargetShell
                    ? 'bg-[#ECFDF5] dark:bg-[#064E3B]/45 border-[#A7F3D0] dark:border-[#059669] text-[#059669] dark:text-[#34D399]'
                    : 'bg-white dark:bg-[#1E293B] border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#94A3B8]'
                }`}
              >
                {showTargetShell ? <Eye className="w-3 h-3" /> : <EyeOff className="w-3 h-3" />}
                B2 (80%)
              </button>
              <div className="relative inline-flex group shrink-0">
                <button
                  type="button"
                  aria-pressed={autoRotate}
                  aria-keyshortcuts="R"
                  onClick={() => setAutoRotate((r) => !r)}
                  className={`inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    autoRotate
                      ? 'bg-[#EFF6FF] dark:bg-[#1E3A8A]/45 border-[#BFDBFE] dark:border-[#1E3A8A] text-[#1D4ED8] dark:text-[#60A5FA]'
                      : 'bg-white dark:bg-[#1E293B] border-[#E2E8F0] dark:border-[#334155] text-[#475569] dark:text-[#94A3B8]'
                  }`}
                >
                  <RotateCw className="w-3 h-3" />
                  {pick('Вращение', 'Rotate')}
                </button>
                <span
                  role="tooltip"
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-full left-1/2 -translate-x-1/2 mb-1.5 px-2 py-0.5 rounded-md text-[11px] font-medium whitespace-nowrap bg-[#0F172A] dark:bg-[#F1F5F9] text-white dark:text-[#0F172A] shadow-md opacity-0 translate-y-0.5 group-hover:opacity-100 group-hover:translate-y-0 group-focus-within:opacity-100 group-focus-within:translate-y-0 transition-all duration-150 z-40"
                >
                  {pick('Нажмите [R]', 'Press [R]')}
                </span>
              </div>
              <button
                onClick={() => resetViewRef.current?.()}
                aria-label={pick('Сбросить камеру', 'Reset camera')}
                className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-[#E2E8F0] dark:border-[#334155] bg-white dark:bg-[#1E293B] text-[#475569] dark:text-[#CBD5E1] hover:text-[#0F172A] dark:hover:text-[#F1F5F9] whitespace-nowrap shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                {pick('Сброс', 'Reset')}
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
