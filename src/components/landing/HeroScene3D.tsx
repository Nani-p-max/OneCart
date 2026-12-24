"use client";

import { useEffect, useRef, useState, type JSX } from "react";
import { motion, useReducedMotion } from "framer-motion";
import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { Button, Icon, Pill } from "@/components/ui";

export type HeroSceneMode = "orbit" | "converge" | "explode";

export interface HeroScene3DProps {
  onExploreStage?: () => void;
}

interface StoreCardSpec {
  id: string;
  store: string;
  title: string;
  price: string;
  tintHex: number;
  dotHex: number;
  glyph: "headphones" | "shirt" | "sneaker" | "coat" | "lamp";
}

const STORE_CARDS: StoreCardSpec[] = [
  {
    id: "amazon",
    store: "Amazon",
    title: "Studio Headphones",
    price: "₹24,990",
    tintHex: 0xe6eff7,
    dotHex: 0x3b719f,
    glyph: "headphones",
  },
  {
    id: "myntra",
    store: "Myntra",
    title: "Linen Overshirt",
    price: "₹2,799",
    tintHex: 0xf7e7e2,
    dotHex: 0xc95d42,
    glyph: "shirt",
  },
  {
    id: "flipkart",
    store: "Flipkart",
    title: "Air Zoom Runner",
    price: "₹6,495",
    tintHex: 0xf6ede0,
    dotHex: 0xb8762c,
    glyph: "sneaker",
  },
  {
    id: "zara",
    store: "Zara",
    title: "Wool Blend Coat",
    price: "₹8,990",
    tintHex: 0xe7f1e8,
    dotHex: 0x457c58,
    glyph: "coat",
  },
  {
    id: "ajio",
    store: "Ajio",
    title: "Brass Task Lamp",
    price: "₹3,450",
    tintHex: 0xefeae3,
    dotHex: 0x6f6359,
    glyph: "lamp",
  },
];

const MODE_OPTIONS: { id: HeroSceneMode; label: string }[] = [
  { id: "orbit", label: "Orbit" },
  { id: "converge", label: "Converge" },
  { id: "explode", label: "Explode" },
];

function createRoundedRectShape(width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw, hh);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return shape;
}

function colorStyle(hex: number, alpha = 1): string {
  const c = new THREE.Color(hex);
  const r = Math.round(c.r * 255);
  const g = Math.round(c.g * 255);
  const b = Math.round(c.b * 255);
  return alpha < 1 ? `rgba(${r}, ${g}, ${b}, ${alpha})` : `rgb(${r}, ${g}, ${b})`;
}

function drawRoundedPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r);
  ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

function drawProductGlyph(
  ctx: CanvasRenderingContext2D,
  glyph: StoreCardSpec["glyph"],
  cx: number,
  cy: number
) {
  ctx.save();
  ctx.translate(cx, cy);
  ctx.strokeStyle = colorStyle(0x2a2421);
  ctx.fillStyle = colorStyle(0xfcfaf7);
  ctx.lineWidth = 4;
  ctx.lineCap = "round";
  ctx.lineJoin = "round";

  if (glyph === "headphones") {
    ctx.beginPath();
    ctx.arc(0, 4, 44, Math.PI, 0, false);
    ctx.stroke();

    drawRoundedPath(ctx, -56, -2, 22, 42, 10);
    ctx.fill();
    ctx.stroke();

    drawRoundedPath(ctx, 34, -2, 22, 42, 10);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = colorStyle(0xc95d42);
    ctx.beginPath();
    ctx.arc(-45, 19, 4, 0, Math.PI * 2);
    ctx.arc(45, 19, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (glyph === "shirt") {
    ctx.beginPath();
    ctx.moveTo(-22, -46);
    ctx.lineTo(-54, -28);
    ctx.lineTo(-68, -2);
    ctx.lineTo(-46, 12);
    ctx.lineTo(-36, -6);
    ctx.lineTo(-36, 50);
    ctx.lineTo(36, 50);
    ctx.lineTo(36, -6);
    ctx.lineTo(46, 12);
    ctx.lineTo(68, -2);
    ctx.lineTo(54, -28);
    ctx.lineTo(22, -46);
    ctx.quadraticCurveTo(0, -34, -22, -46);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-22, -46);
    ctx.lineTo(0, -24);
    ctx.lineTo(22, -46);
    ctx.stroke();

    ctx.fillStyle = colorStyle(0xc95d42);
    ctx.beginPath();
    ctx.arc(0, -10, 4, 0, Math.PI * 2);
    ctx.fill();
  } else if (glyph === "sneaker") {
    ctx.beginPath();
    ctx.moveTo(-58, 28);
    ctx.lineTo(56, 28);
    ctx.quadraticCurveTo(64, 28, 60, 14);
    ctx.lineTo(24, 2);
    ctx.lineTo(2, -26);
    ctx.lineTo(-18, -14);
    ctx.lineTo(-34, -24);
    ctx.lineTo(-54, 4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(-56, 18);
    ctx.lineTo(58, 18);
    ctx.stroke();

    ctx.fillStyle = colorStyle(0xc95d42);
    ctx.beginPath();
    ctx.arc(-16, 4, 5, 0, Math.PI * 2);
    ctx.fill();
  } else if (glyph === "coat") {
    ctx.beginPath();
    ctx.moveTo(-20, -48);
    ctx.lineTo(-48, -32);
    ctx.lineTo(-62, 18);
    ctx.lineTo(-42, 22);
    ctx.lineTo(-34, -8);
    ctx.lineTo(-34, 54);
    ctx.lineTo(34, 54);
    ctx.lineTo(34, -8);
    ctx.lineTo(42, 22);
    ctx.lineTo(62, 18);
    ctx.lineTo(48, -32);
    ctx.lineTo(20, -48);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, -38);
    ctx.lineTo(0, 54);
    ctx.stroke();

    ctx.fillStyle = colorStyle(0xc95d42);
    ctx.beginPath();
    ctx.arc(-10, -4, 3.5, 0, Math.PI * 2);
    ctx.arc(-10, 16, 3.5, 0, Math.PI * 2);
    ctx.fill();
  } else {
    ctx.beginPath();
    ctx.moveTo(-28, 48);
    ctx.lineTo(28, 48);
    ctx.moveTo(0, 48);
    ctx.lineTo(-14, 4);
    ctx.lineTo(14, -26);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(4, -38);
    ctx.lineTo(44, -22);
    ctx.lineTo(34, 4);
    ctx.lineTo(-6, -12);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = colorStyle(0xc95d42);
    ctx.beginPath();
    ctx.arc(14, -26, 4.5, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}

function createCardFaceTexture(spec: StoreCardSpec): THREE.CanvasTexture {
  const width = 512;
  const height = 624;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    // Base cotton card face
    drawRoundedPath(ctx, 0, 0, width, height, 34);
    ctx.fillStyle = colorStyle(0xfcfaf7);
    ctx.fill();

    // Subtle hairline inner border
    drawRoundedPath(ctx, 10, 10, width - 20, height - 20, 26);
    ctx.strokeStyle = colorStyle(0xdcd4ca, 0.7);
    ctx.lineWidth = 2;
    ctx.stroke();

    // Store dot + store name header
    ctx.fillStyle = colorStyle(spec.dotHex);
    ctx.beginPath();
    ctx.arc(46, 52, 8, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = colorStyle(0x524841);
    ctx.font = "600 22px system-ui, -apple-system, sans-serif";
    ctx.textBaseline = "middle";
    ctx.fillText(spec.store.toUpperCase(), 66, 53);

    // Pastel product-coded backdrop
    const artX = 32;
    const artY = 86;
    const artW = width - 64;
    const artH = 340;
    drawRoundedPath(ctx, artX, artY, artW, artH, 24);
    ctx.fillStyle = colorStyle(spec.tintHex);
    ctx.fill();

    // Radial sunburst hairlines inside backdrop
    const cx = artX + artW / 2;
    const cy = artY + artH / 2;
    ctx.save();
    drawRoundedPath(ctx, artX, artY, artW, artH, 24);
    ctx.clip();
    ctx.strokeStyle = colorStyle(0x8e8378, 0.25);
    ctx.lineWidth = 1.5;
    for (let i = 0; i < 16; i++) {
      const a = (i * Math.PI) / 8;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(a) * 32, cy + Math.sin(a) * 32);
      ctx.lineTo(cx + Math.cos(a) * 240, cy + Math.sin(a) * 240);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.setLineDash([4, 6]);
    ctx.arc(cx, cy, 86, 0, Math.PI * 2);
    ctx.stroke();
    ctx.setLineDash([]);
    ctx.restore();

    // Geometric product glyph
    drawProductGlyph(ctx, spec.glyph, cx, cy);

    // Product title
    ctx.fillStyle = colorStyle(0x28221f);
    ctx.font = "600 32px system-ui, -apple-system, sans-serif";
    ctx.textBaseline = "alphabetic";
    ctx.fillText(spec.title, 34, 482);

    // Price in crisp monospace-like tabular style
    ctx.fillStyle = colorStyle(0x28221f);
    ctx.font = "600 36px ui-monospace, SFMono-Regular, Menlo, monospace";
    ctx.fillText(spec.price, 34, 544);

    // Subtle coral saved indicator pill on bottom right
    drawRoundedPath(ctx, width - 134, 514, 100, 38, 19);
    ctx.fillStyle = colorStyle(0xf6e4de);
    ctx.fill();
    ctx.fillStyle = colorStyle(0xb94d32);
    ctx.font = "600 18px system-ui, -apple-system, sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("SAVED", width - 84, 534);
    ctx.textAlign = "left";
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  texture.needsUpdate = true;
  return texture;
}

export function HeroScene3D({ onExploreStage }: HeroScene3DProps): JSX.Element {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const modeRef = useRef<HeroSceneMode>("orbit");
  const renderStaticRef = useRef<(() => void) | null>(null);
  const prefersReducedMotion = useReducedMotion();
  const [mode, setMode] = useState<HeroSceneMode>("orbit");
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    modeRef.current = mode;
    if (prefersReducedMotion) {
      renderStaticRef.current?.();
    }
  }, [mode, prefersReducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let renderer: THREE.WebGLRenderer | null = null;
    let pmremGenerator: THREE.PMREMGenerator | null = null;
    let envRenderTarget: THREE.WebGLRenderTarget | null = null;
    let roomEnv: RoomEnvironment | null = null;
    let resizeObserver: ResizeObserver | null = null;
    let rafId = 0;

    const disposables: {
      geometries: THREE.BufferGeometry[];
      materials: THREE.Material[];
      textures: THREE.Texture[];
    } = {
      geometries: [],
      materials: [],
      textures: [],
    };

    try {
      renderer = new THREE.WebGLRenderer({
        alpha: true,
        antialias: true,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    const activeRenderer = renderer;
    activeRenderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    activeRenderer.toneMapping = THREE.ACESFilmicToneMapping;
    activeRenderer.toneMappingExposure = 1.06;
    activeRenderer.outputColorSpace = THREE.SRGBColorSpace;

    const domEl = activeRenderer.domElement;
    domEl.style.width = "100%";
    domEl.style.height = "100%";
    domEl.style.display = "block";
    domEl.style.touchAction = "pan-y";
    container.appendChild(domEl);

    const scene = new THREE.Scene();

    const width = Math.max(container.clientWidth, 320);
    const height = Math.max(container.clientHeight, 320);
    const camera = new THREE.PerspectiveCamera(34, width / height, 0.1, 40);
    camera.position.set(0, 0.3, 8.6);
    activeRenderer.setSize(width, height, false);

    try {
      pmremGenerator = new THREE.PMREMGenerator(activeRenderer);
      pmremGenerator.compileEquirectangularShader();
      roomEnv = new RoomEnvironment();
      envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
      scene.environment = envRenderTarget.texture;
    } catch {
      // Proceed with direct studio lights if PMREM fails
    }

    // Soft studio lighting: warm key, cool sky fill, subtle coral rim
    const keyLight = new THREE.DirectionalLight(0xfff5ea, 1.55);
    keyLight.position.set(4.5, 6.2, 5.5);
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(0xdfe9f5, 0xe8dfd5, 0.95);
    scene.add(hemiLight);

    const coralRim = new THREE.DirectionalLight(0xeb8467, 0.85);
    coralRim.position.set(-4.8, -1.8, -3.5);
    scene.add(coralRim);

    // Master stage group for 360 drag-to-spin & magnetic tilt
    const stageGroup = new THREE.Group();
    scene.add(stageGroup);

    // --- Central Sculptural OneCart Architectural Vessel ---
    const vesselGroup = new THREE.Group();
    stageGroup.add(vesselGroup);

    const vesselOuterShape = createRoundedRectShape(2.9, 2.0, 0.26);
    const vesselOuterGeo = new THREE.ExtrudeGeometry(vesselOuterShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelThickness: 0.06,
      bevelSize: 0.05,
      bevelSegments: 5,
    });
    vesselOuterGeo.center();
    disposables.geometries.push(vesselOuterGeo);

    const ceramicMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbf9f6,
      roughness: 0.26,
      metalness: 0.04,
      clearcoat: 0.45,
      clearcoatRoughness: 0.22,
      envMapIntensity: 1.05,
    });
    disposables.materials.push(ceramicMat);

    const vesselOuterMesh = new THREE.Mesh(vesselOuterGeo, ceramicMat);
    vesselGroup.add(vesselOuterMesh);

    const vesselBedShape = createRoundedRectShape(2.42, 1.56, 0.18);
    const vesselBedGeo = new THREE.ExtrudeGeometry(vesselBedShape, {
      depth: 0.05,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    vesselBedGeo.center();
    disposables.geometries.push(vesselBedGeo);

    const stoneBedMat = new THREE.MeshStandardMaterial({
      color: 0xefe9e1,
      roughness: 0.68,
      metalness: 0.02,
      envMapIntensity: 0.65,
    });
    disposables.materials.push(stoneBedMat);

    const vesselBedMesh = new THREE.Mesh(vesselBedGeo, stoneBedMat);
    vesselBedMesh.position.z = 0.085;
    vesselGroup.add(vesselBedMesh);

    // Brushed coral anodized accent bar
    const accentShape = createRoundedRectShape(1.16, 0.12, 0.06);
    const accentGeo = new THREE.ExtrudeGeometry(accentShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.015,
      bevelSegments: 3,
    });
    accentGeo.center();
    disposables.geometries.push(accentGeo);

    const coralAnodizedMat = new THREE.MeshPhysicalMaterial({
      color: 0xd96b4e,
      roughness: 0.24,
      metalness: 0.56,
      clearcoat: 0.45,
      envMapIntensity: 1.15,
    });
    disposables.materials.push(coralAnodizedMat);

    const accentBarMesh = new THREE.Mesh(accentGeo, coralAnodizedMat);
    accentBarMesh.position.set(0, 0.94, 0.13);
    vesselGroup.add(accentBarMesh);

    // Thin metallic orbital rings
    const ringGeo1 = new THREE.TorusGeometry(2.15, 0.016, 18, 120);
    const ringGeo2 = new THREE.TorusGeometry(2.48, 0.012, 18, 120);
    disposables.geometries.push(ringGeo1, ringGeo2);

    const ringMat1 = new THREE.MeshStandardMaterial({
      color: 0xcabfb4,
      metalness: 0.8,
      roughness: 0.24,
      envMapIntensity: 1.2,
    });
    const ringMat2 = new THREE.MeshStandardMaterial({
      color: 0xd98068,
      metalness: 0.72,
      roughness: 0.28,
      envMapIntensity: 1.1,
    });
    disposables.materials.push(ringMat1, ringMat2);

    const orbitalRing1 = new THREE.Mesh(ringGeo1, ringMat1);
    orbitalRing1.rotation.set(1.08, 0.24, 0.12);
    stageGroup.add(orbitalRing1);

    const orbitalRing2 = new THREE.Mesh(ringGeo2, ringMat2);
    orbitalRing2.rotation.set(-0.96, 0.36, -0.2);
    stageGroup.add(orbitalRing2);

    // --- 5 Thick Beveled 3D Store Product Cards ---
    const cardBaseShape = createRoundedRectShape(1.22, 1.48, 0.12);
    const cardBaseGeo = new THREE.ExtrudeGeometry(cardBaseShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.02,
      bevelSegments: 4,
    });
    cardBaseGeo.center();
    disposables.geometries.push(cardBaseGeo);

    const facePlaneGeo = new THREE.PlaneGeometry(1.18, 1.44);
    disposables.geometries.push(facePlaneGeo);

    const cardSlabMat = new THREE.MeshPhysicalMaterial({
      color: 0xfbf9f6,
      roughness: 0.32,
      metalness: 0.03,
      clearcoat: 0.3,
      envMapIntensity: 0.9,
    });
    disposables.materials.push(cardSlabMat);

    const cardGroups: THREE.Group[] = [];
    STORE_CARDS.forEach((spec, idx) => {
      const cardGroup = new THREE.Group();

      const slabMesh = new THREE.Mesh(cardBaseGeo, cardSlabMat);
      cardGroup.add(slabMesh);

      const texture = createCardFaceTexture(spec);
      disposables.textures.push(texture);

      const faceMat = new THREE.MeshStandardMaterial({
        map: texture,
        transparent: true,
        roughness: 0.42,
        metalness: 0.02,
        envMapIntensity: 0.65,
      });
      disposables.materials.push(faceMat);

      const faceMesh = new THREE.Mesh(facePlaneGeo, faceMat);
      faceMesh.position.z = 0.054;
      cardGroup.add(faceMesh);

      // Subtle initial placement
      const angle = (idx / STORE_CARDS.length) * Math.PI * 2;
      cardGroup.position.set(Math.cos(angle) * 2.25, Math.sin(angle) * 0.4, Math.sin(angle) * 1.25);

      stageGroup.add(cardGroup);
      cardGroups.push(cardGroup);
    });

    // Pointer drag-to-spin 360 + magnetic tilt state
    let isDragging = false;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let targetSpinY = -0.18;
    let targetSpinX = 0.08;
    let currentSpinY = -0.18;
    let currentSpinX = 0.08;
    let velocityY = 0;
    let pointerNormX = 0;
    let pointerNormY = 0;

    const handlePointerDown = (e: PointerEvent) => {
      isDragging = true;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;
      velocityY = 0;
      domEl.setPointerCapture(e.pointerId);
    };

    const handlePointerMove = (e: PointerEvent) => {
      const rect = domEl.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointerNormX = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        pointerNormY = ((e.clientY - rect.top) / rect.height) * 2 - 1;
      }

      if (!isDragging) return;
      const dx = e.clientX - lastPointerX;
      const dy = e.clientY - lastPointerY;
      lastPointerX = e.clientX;
      lastPointerY = e.clientY;

      targetSpinY += dx * 0.0085;
      targetSpinX = THREE.MathUtils.clamp(targetSpinX + dy * 0.005, -0.55, 0.55);
      velocityY = dx * 0.003;
    };

    const handlePointerUp = (e: PointerEvent) => {
      if (!isDragging) return;
      isDragging = false;
      if (domEl.hasPointerCapture(e.pointerId)) {
        domEl.releasePointerCapture(e.pointerId);
      }
    };

    domEl.addEventListener("pointerdown", handlePointerDown);
    domEl.addEventListener("pointermove", handlePointerMove);
    domEl.addEventListener("pointerup", handlePointerUp);
    domEl.addEventListener("pointercancel", handlePointerUp);

    const handleResize = () => {
      if (!container || !activeRenderer) return;
      const w = Math.max(container.clientWidth, 280);
      const h = Math.max(container.clientHeight, 280);
      camera.aspect = w / h;
      camera.position.z = w < 440 ? 10.1 : 8.6;
      camera.updateProjectionMatrix();
      activeRenderer.setSize(w, h, false);
    };

    resizeObserver = new ResizeObserver(handleResize);
    resizeObserver.observe(container);

    const tempPos = new THREE.Vector3();
    const tempRot = new THREE.Euler();
    let elapsed = 0;
    let lastTime = performance.now();

    const applyTargetPose = (timeSec: number, lerpFactor: number) => {
      const currentMode = modeRef.current;

      // Vessel & rings target transforms
      let vesselZ = 0;
      let vesselScale = 1;
      let ring1Z = 0;
      let ring2Z = 0;
      let accentZ = 0.13;

      if (currentMode === "explode") {
        vesselZ = -0.65;
        ring1Z = 0.72;
        ring2Z = -1.15;
        accentZ = 0.38;
      } else if (currentMode === "converge") {
        vesselScale = 1.04;
      }

      vesselGroup.position.z = THREE.MathUtils.lerp(vesselGroup.position.z, vesselZ, lerpFactor);
      vesselGroup.scale.setScalar(THREE.MathUtils.lerp(vesselGroup.scale.x, vesselScale, lerpFactor));
      accentBarMesh.position.z = THREE.MathUtils.lerp(accentBarMesh.position.z, accentZ, lerpFactor);
      orbitalRing1.position.z = THREE.MathUtils.lerp(orbitalRing1.position.z, ring1Z, lerpFactor);
      orbitalRing2.position.z = THREE.MathUtils.lerp(orbitalRing2.position.z, ring2Z, lerpFactor);

      if (!prefersReducedMotion) {
        orbitalRing1.rotation.z = 0.12 + timeSec * 0.16;
        orbitalRing2.rotation.z = -0.2 - timeSec * 0.12;
        vesselGroup.position.y = Math.sin(timeSec * 1.1) * 0.04;
      }

      // 5 Store cards target transforms
      cardGroups.forEach((card, i) => {
        const count = cardGroups.length;
        const centerOffset = i - (count - 1) / 2;

        if (currentMode === "orbit") {
          const baseAngle = (i / count) * Math.PI * 2 + timeSec * 0.34;
          tempPos.set(
            Math.cos(baseAngle) * 2.28,
            Math.sin(baseAngle * 2 + i) * 0.32 + 0.06,
            Math.sin(baseAngle) * 1.38
          );
          tempRot.set(
            Math.sin(baseAngle) * 0.08,
            Math.cos(baseAngle) * 0.16,
            centerOffset * -0.03
          );
        } else if (currentMode === "converge") {
          tempPos.set(
            centerOffset * 0.36,
            Math.abs(centerOffset) * -0.03 - 0.02,
            0.22 + i * 0.065
          );
          tempRot.set(0.02, centerOffset * -0.06, centerOffset * -0.045);
        } else {
          // explode
          tempPos.set(
            centerOffset * 0.56,
            (i % 2 === 0 ? 0.24 : -0.22) + centerOffset * 0.06,
            0.45 + i * 0.34
          );
          tempRot.set(-0.08, -0.18 + centerOffset * 0.05, centerOffset * 0.03);
        }

        card.position.lerp(tempPos, lerpFactor);
        card.rotation.x = THREE.MathUtils.lerp(card.rotation.x, tempRot.x, lerpFactor);
        card.rotation.y = THREE.MathUtils.lerp(card.rotation.y, tempRot.y, lerpFactor);
        card.rotation.z = THREE.MathUtils.lerp(card.rotation.z, tempRot.z, lerpFactor);
      });
    };

    if (prefersReducedMotion) {
      const renderStatic = () => {
        applyTargetPose(0, 1);
        stageGroup.rotation.set(0.08, -0.18, 0);
        activeRenderer.render(scene, camera);
      };
      renderStaticRef.current = renderStatic;
      renderStatic();
    } else {
      renderStaticRef.current = null;
      const animate = (now: number) => {
        const dt = Math.min((now - lastTime) / 1000, 0.05);
        lastTime = now;
        elapsed += dt;

        if (!isDragging) {
          targetSpinY += velocityY;
          velocityY *= 0.92;
        }

        const magX = isDragging ? 0 : pointerNormY * 0.08;
        const magY = isDragging ? 0 : pointerNormX * 0.14;

        currentSpinY = THREE.MathUtils.lerp(currentSpinY, targetSpinY + magY, 0.08);
        currentSpinX = THREE.MathUtils.lerp(currentSpinX, targetSpinX + magX, 0.08);

        stageGroup.rotation.y = currentSpinY;
        stageGroup.rotation.x = currentSpinX;

        applyTargetPose(elapsed, 0.085);
        activeRenderer.render(scene, camera);
        rafId = requestAnimationFrame(animate);
      };

      rafId = requestAnimationFrame(animate);
    }

    return () => {
      renderStaticRef.current = null;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver?.disconnect();
      domEl.removeEventListener("pointerdown", handlePointerDown);
      domEl.removeEventListener("pointermove", handlePointerMove);
      domEl.removeEventListener("pointerup", handlePointerUp);
      domEl.removeEventListener("pointercancel", handlePointerUp);

      disposables.geometries.forEach((g) => g.dispose());
      disposables.materials.forEach((m) => m.dispose());
      disposables.textures.forEach((t) => t.dispose());
      envRenderTarget?.dispose();
      pmremGenerator?.dispose();
      roomEnv?.dispose();
      activeRenderer.dispose();

      if (domEl.parentNode === container) {
        container.removeChild(domEl);
      }
    };
  }, [prefersReducedMotion]);

  const handleModeSelect = (nextMode: HeroSceneMode) => {
    setMode(nextMode);
    if (nextMode === "converge" && onExploreStage) {
      // Optional hook when caller wants to react to stage exploration
    }
  };

  return (
    <div className="relative flex w-full flex-col items-center">
      <div
        ref={containerRef}
        suppressHydrationWarning
        aria-label="Interactive 3D OneCart sculpture showing products from Amazon, Myntra, Flipkart, Zara, and Ajio"
        className="relative h-[380px] w-full cursor-grab active:cursor-grabbing sm:h-[440px] lg:h-[470px]"
      >
        {webglFailed && <CssFallbackSculpture mode={mode} />}
      </div>

      {/* Floating 3D Mode Switcher Capsule */}
      <div
        className="nav-pill-float relative z-10 -mt-2 inline-flex items-center gap-1 p-1.5"
        role="group"
        aria-label="3D sculpture formation"
      >
        {MODE_OPTIONS.map((opt) => {
          const active = mode === opt.id;
          return (
            <Button
              key={opt.id}
              type="button"
              size="sm"
              pill
              variant={active ? "ink" : "ghost"}
              aria-pressed={active}
              onClick={() => handleModeSelect(opt.id)}
            >
              {opt.label}
            </Button>
          );
        })}
        {onExploreStage && (
          <Button
            type="button"
            size="sm"
            pill
            variant="soft"
            rightIcon="arrow-up-right"
            onClick={onExploreStage}
          >
            Stage
          </Button>
        )}
      </div>
    </div>
  );
}

const FALLBACK_TINTS: Record<string, string> = {
  amazon: "var(--color-tint-sky)",
  myntra: "var(--color-tint-coral)",
  flipkart: "var(--color-tint-apricot)",
  zara: "var(--color-tint-sage)",
  ajio: "var(--color-paper-2)",
};

function CssFallbackSculpture({ mode }: { mode: HeroSceneMode }): JSX.Element {
  const prefersReducedMotion = useReducedMotion();

  return (
    <div
      className="flex h-full w-full items-center justify-center"
      style={{ perspective: "1200px" }}
    >
      <div
        className="relative flex h-[280px] w-[320px] items-center justify-center sm:w-[380px]"
        style={{ transformStyle: "preserve-3d" }}
      >
        {/* Central OneCart Vessel */}
        <div
          className="card-3d-slab absolute h-[180px] w-[260px] rounded-2xl border border-[var(--color-rule)] p-4"
          style={{
            transform:
              mode === "explode"
                ? "translateZ(-40px) rotateX(10deg) rotateY(-12deg)"
                : "translateZ(0px) rotateX(8deg) rotateY(-8deg)",
          }}
        >
          <div className="mx-auto h-2 w-24 rounded-full bg-[var(--color-accent-2)]" />
        </div>

        {/* 5 Layered Fallback Cards */}
        {STORE_CARDS.map((card, i) => {
          const offset = i - 2;
          const x =
            mode === "orbit"
              ? offset * 52
              : mode === "converge"
                ? offset * 18
                : offset * 42;
          const y = mode === "orbit" ? Math.abs(offset) * 10 - 16 : mode === "explode" ? offset * -14 : 0;
          const z = mode === "explode" ? 30 + i * 26 : mode === "converge" ? 16 + i * 8 : 24 + (2 - Math.abs(offset)) * 18;
          const rot = offset * 5;

          return (
            <motion.div
              key={card.id}
              animate={
                prefersReducedMotion
                  ? undefined
                  : {
                      x,
                      y,
                      z,
                      rotateZ: rot,
                    }
              }
              transition={{ type: "spring", stiffness: 220, damping: 24 }}
              className="cotton-stock absolute flex h-[156px] w-[124px] flex-col justify-between rounded-xl border border-[var(--color-rule)] p-2.5"
              style={{
                backgroundColor: FALLBACK_TINTS[card.id] ?? "var(--color-cotton)",
                transform: prefersReducedMotion
                  ? `translate3d(${x}px, ${y}px, ${z}px) rotate(${rot}deg)`
                  : undefined,
              }}
            >
              <Pill size="sm" variant="cotton">
                {card.store}
              </Pill>
              <div className="flex items-center justify-center py-2 text-[var(--color-ink)]">
                <Icon name="package" size="lg" />
              </div>
              <div>
                <p className="truncate text-[11px] font-semibold text-[var(--color-ink)]">
                  {card.title}
                </p>
                <p className="fig-mono text-xs font-semibold text-[var(--color-ink)]">
                  {card.price}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}
