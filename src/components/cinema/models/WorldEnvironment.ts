import * as THREE from "three";
import type { SculptedAsset } from "./types";

interface StoneSlabEntry {
  mesh: THREE.Mesh;
  baseY: number;
  baseRotX: number;
  baseRotZ: number;
  phase: number;
}

/**
 * Generates a procedural travertine stone albedo + roughness CanvasTexture pair
 * with warm mineral strata and subtle natural pitting.
 */
function createTravertineTextures(): {
  map: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
} {
  const size = 512;

  const colorCanvas = document.createElement("canvas");
  colorCanvas.width = size;
  colorCanvas.height = size;
  const cCtx = colorCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  if (cCtx && rCtx && bCtx) {
    // Warm travertine base
    cCtx.fillStyle = "#dfd5c5";
    cCtx.fillRect(0, 0, size, size);

    rCtx.fillStyle = "#c8c8c8"; // ~0.78 roughness baseline
    rCtx.fillRect(0, 0, size, size);

    bCtx.fillStyle = "#808080";
    bCtx.fillRect(0, 0, size, size);

    // Deterministic pseudo-random helper for consistent stone grain
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    // Horizontal mineral strata veins
    for (let i = 0; i < 64; i++) {
      const y = rand() * size;
      const h = 2 + rand() * 14;
      const warmShift = rand();
      cCtx.fillStyle =
        warmShift > 0.55
          ? `rgba(196, 178, 154, ${0.08 + rand() * 0.14})`
          : `rgba(244, 238, 228, ${0.08 + rand() * 0.14})`;
      cCtx.fillRect(0, y, size, h);

      const roughVal = Math.floor(175 + rand() * 55);
      rCtx.fillStyle = `rgba(${roughVal}, ${roughVal}, ${roughVal}, 0.25)`;
      rCtx.fillRect(0, y, size, h);
    }

    // Subtle natural travertine pores / pits
    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const w = 2 + rand() * 10;
      const h = 1 + rand() * 2.5;
      cCtx.fillStyle = `rgba(155, 138, 118, ${0.09 + rand() * 0.14})`;
      cCtx.fillRect(x, y, w, h);

      rCtx.fillStyle = "rgba(240, 240, 240, 0.35)";
      rCtx.fillRect(x, y, w, h);

      bCtx.fillStyle = "rgba(92, 92, 92, 0.32)";
      bCtx.fillRect(x, y, w, h);
    }
  }

  const map = new THREE.CanvasTexture(colorCanvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.wrapS = THREE.RepeatWrapping;
  map.wrapT = THREE.RepeatWrapping;
  map.repeat.set(2, 2);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(2, 2);

  const bumpMap = new THREE.CanvasTexture(bumpCanvas);
  bumpMap.wrapS = THREE.RepeatWrapping;
  bumpMap.wrapT = THREE.RepeatWrapping;
  bumpMap.repeat.set(2, 2);

  return { map, roughnessMap, bumpMap };
}

/**
 * Generates a tileable procedural water-stone ripple normal & roughness texture pair
 * for the Act 2 reflective twilight horizon plane.
 */
function createWaterRippleTextures(): {
  normalMap: THREE.CanvasTexture;
  roughnessMap: THREE.CanvasTexture;
} {
  const size = 512;

  const normalCanvas = document.createElement("canvas");
  normalCanvas.width = size;
  normalCanvas.height = size;
  const nCtx = normalCanvas.getContext("2d");

  const roughCanvas = document.createElement("canvas");
  roughCanvas.width = size;
  roughCanvas.height = size;
  const rCtx = roughCanvas.getContext("2d");

  if (nCtx && rCtx) {
    const nImg = nCtx.createImageData(size, size);
    const rImg = rCtx.createImageData(size, size);
    const twoPi = Math.PI * 2;

    for (let y = 0; y < size; y++) {
      const v = y / size;
      for (let x = 0; x < size; x++) {
        const u = x / size;
        // Tileable multi-frequency harmonic wave field
        const dx =
          Math.cos(u * twoPi * 3 + Math.sin(v * twoPi * 2) * 0.6) * 0.35 +
          Math.cos(u * twoPi * 7 - v * twoPi * 5) * 0.18 +
          Math.sin((u + v) * twoPi * 4) * 0.14;
        const dy =
          Math.sin(v * twoPi * 4 + Math.cos(u * twoPi * 2) * 0.5) * 0.35 +
          Math.sin(v * twoPi * 6 + u * twoPi * 3) * 0.18 +
          Math.cos((u - v) * twoPi * 5) * 0.14;

        const idx = (y * size + x) * 4;
        nImg.data[idx] = Math.max(0, Math.min(255, Math.floor(128 + dx * 42)));
        nImg.data[idx + 1] = Math.max(0, Math.min(255, Math.floor(128 + dy * 42)));
        nImg.data[idx + 2] = 248;
        nImg.data[idx + 3] = 255;

        const rough = Math.max(
          28,
          Math.min(115, Math.floor(54 + (Math.abs(dx) + Math.abs(dy)) * 38))
        );
        rImg.data[idx] = rough;
        rImg.data[idx + 1] = rough;
        rImg.data[idx + 2] = rough;
        rImg.data[idx + 3] = 255;
      }
    }

    nCtx.putImageData(nImg, 0, 0);
    rCtx.putImageData(rImg, 0, 0);
  }

  const normalMap = new THREE.CanvasTexture(normalCanvas);
  normalMap.wrapS = THREE.RepeatWrapping;
  normalMap.wrapT = THREE.RepeatWrapping;
  normalMap.repeat.set(14, 14);

  const roughnessMap = new THREE.CanvasTexture(roughCanvas);
  roughnessMap.wrapS = THREE.RepeatWrapping;
  roughnessMap.wrapT = THREE.RepeatWrapping;
  roughnessMap.repeat.set(14, 14);

  return { normalMap, roughnessMap };
}

/**
 * Generates a soft radial glow sprite for atmospheric dust motes.
 */
function createParticleSpriteTexture(): THREE.CanvasTexture {
  const size = 64;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    const half = size / 2;
    const grad = ctx.createRadialGradient(half, half, 0, half, half, half);
    grad.addColorStop(0, "rgba(255, 250, 242, 1)");
    grad.addColorStop(0.32, "rgba(255, 226, 200, 0.72)");
    grad.addColorStop(0.7, "rgba(224, 122, 95, 0.18)");
    grad.addColorStop(1, "rgba(224, 122, 95, 0)");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, size, size);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

/**
 * Creates a rounded rectangular Shape for carved travertine plinths and slabs.
 */
function createRoundedRectShape(width: number, depth: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hd = depth / 2;
  const r = Math.min(radius, hw * 0.45, hd * 0.45);

  shape.moveTo(-hw + r, -hd);
  shape.lineTo(hw - r, -hd);
  shape.quadraticCurveTo(hw, -hd, hw, -hd + r);
  shape.lineTo(hw, hd - r);
  shape.quadraticCurveTo(hw, hd, hw - r, hd);
  shape.lineTo(-hw + r, hd);
  shape.quadraticCurveTo(-hw, hd, -hw, hd - r);
  shape.lineTo(-hw, -hd + r);
  shape.quadraticCurveTo(-hw, -hd, -hw + r, -hd);

  return shape;
}

/**
 * Builds the grounded procedural Three.js world that carries the 6-act camera journey:
 * 1. Act 1 Pedestal: Multi-tier carved travertine plinth with brushed brass inlay.
 * 2. Act 2 Reflective Twilight Horizon: Expansive animated ripple water-stone plane.
 * 3. Act 3 Stepping Stones & Convergence Arcs: 7 floating travertine slabs + orbital rings.
 * 4. Atmospheric Dust Motes: Warm gold & coral micro-particles drifting in 3D space.
 */
export function createWorldEnvironment(): SculptedAsset {
  const group = new THREE.Group();
  group.name = "WorldEnvironment";

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  // Shared procedural textures
  const travertineTex = createTravertineTextures();
  textures.push(travertineTex.map, travertineTex.roughnessMap, travertineTex.bumpMap);

  const waterTex = createWaterRippleTextures();
  textures.push(waterTex.normalMap, waterTex.roughnessMap);

  const particleSprite = createParticleSpriteTexture();
  textures.push(particleSprite);

  // Shared PBR Materials
  const travertineMat = new THREE.MeshStandardMaterial({
    map: travertineTex.map,
    roughnessMap: travertineTex.roughnessMap,
    bumpMap: travertineTex.bumpMap,
    bumpScale: 0.018,
    roughness: 0.84,
    metalness: 0.04,
    envMapIntensity: 0.75,
  });
  materials.push(travertineMat);

  const darkStoneMat = new THREE.MeshStandardMaterial({
    color: 0x26211e,
    roughnessMap: travertineTex.roughnessMap,
    bumpMap: travertineTex.bumpMap,
    bumpScale: 0.012,
    roughness: 0.76,
    metalness: 0.08,
    envMapIntensity: 0.85,
  });
  materials.push(darkStoneMat);

  const brassMat = new THREE.MeshStandardMaterial({
    color: 0xd4a96a,
    metalness: 0.88,
    roughness: 0.24,
    envMapIntensity: 1.25,
  });
  materials.push(brassMat);

  const coralAccentMat = new THREE.MeshStandardMaterial({
    color: 0xd96245,
    metalness: 0.58,
    roughness: 0.3,
    emissive: new THREE.Color(0x5a1c0e),
    emissiveIntensity: 0.22,
    envMapIntensity: 1.1,
  });
  materials.push(coralAccentMat);

  // ---------------------------------------------------------------------------
  // 1. Act 1 Pedestal — Multi-tier carved travertine stone plinth
  // ---------------------------------------------------------------------------
  const pedestalGroup = new THREE.Group();
  pedestalGroup.name = "Act1Pedestal";
  pedestalGroup.position.set(0, -1.95, 0);

  // Lower wide obsidian-stone foundation tier
  const baseShape = createRoundedRectShape(4.4, 4.4, 0.55);
  const baseGeo = new THREE.ExtrudeGeometry(baseShape, {
    depth: 0.42,
    bevelEnabled: true,
    bevelThickness: 0.06,
    bevelSize: 0.06,
    bevelSegments: 3,
  });
  baseGeo.rotateX(Math.PI / 2);
  geometries.push(baseGeo);

  const baseMesh = new THREE.Mesh(baseGeo, darkStoneMat);
  baseMesh.position.y = 0.24;
  baseMesh.receiveShadow = true;
  baseMesh.castShadow = true;
  pedestalGroup.add(baseMesh);

  // Middle carved travertine tier
  const midShape = createRoundedRectShape(3.25, 3.25, 0.42);
  const midGeo = new THREE.ExtrudeGeometry(midShape, {
    depth: 0.38,
    bevelEnabled: true,
    bevelThickness: 0.05,
    bevelSize: 0.05,
    bevelSegments: 3,
  });
  midGeo.rotateX(Math.PI / 2);
  geometries.push(midGeo);

  const midMesh = new THREE.Mesh(midGeo, travertineMat);
  midMesh.position.y = 0.64;
  midMesh.receiveShadow = true;
  midMesh.castShadow = true;
  pedestalGroup.add(midMesh);

  // Upper altar plinth
  const topShape = createRoundedRectShape(2.25, 2.25, 0.32);
  const topGeo = new THREE.ExtrudeGeometry(topShape, {
    depth: 0.3,
    bevelEnabled: true,
    bevelThickness: 0.045,
    bevelSize: 0.045,
    bevelSegments: 4,
  });
  topGeo.rotateX(Math.PI / 2);
  geometries.push(topGeo);

  const topMesh = new THREE.Mesh(topGeo, travertineMat);
  topMesh.position.y = 0.98;
  topMesh.receiveShadow = true;
  topMesh.castShadow = true;
  pedestalGroup.add(topMesh);

  // Thin brushed-brass recessed collar inlay on top of pedestal
  const inlayGeo = new THREE.TorusGeometry(0.92, 0.014, 16, 72);
  inlayGeo.rotateX(Math.PI / 2);
  geometries.push(inlayGeo);
  const inlayMesh = new THREE.Mesh(inlayGeo, brassMat);
  inlayMesh.position.y = 1.03;
  pedestalGroup.add(inlayMesh);

  group.add(pedestalGroup);

  // ---------------------------------------------------------------------------
  // 2. Act 2 Reflective Twilight Horizon — Expansive animated water-stone plane
  // ---------------------------------------------------------------------------
  const horizonGeo = new THREE.CircleGeometry(72, 96);
  horizonGeo.rotateX(-Math.PI / 2);
  geometries.push(horizonGeo);

  const horizonMat = new THREE.MeshStandardMaterial({
    color: 0x1a1514,
    metalness: 0.42,
    roughness: 0.24,
    normalMap: waterTex.normalMap,
    normalScale: new THREE.Vector2(0.28, 0.28),
    roughnessMap: waterTex.roughnessMap,
    envMapIntensity: 1.45,
  });
  materials.push(horizonMat);

  const horizonPlane = new THREE.Mesh(horizonGeo, horizonMat);
  horizonPlane.name = "Act2ReflectiveHorizon";
  horizonPlane.position.set(0, -2.05, -16);
  horizonPlane.receiveShadow = true;
  group.add(horizonPlane);

  // Subtle submerged specular ripple rings catching Act 2 highlights
  const rippleRingMat = new THREE.MeshStandardMaterial({
    color: 0x3b2d28,
    metalness: 0.72,
    roughness: 0.2,
    transparent: true,
    opacity: 0.42,
    envMapIntensity: 1.3,
  });
  materials.push(rippleRingMat);

  const rippleRadii = [3.6, 5.4, 7.8];
  for (const radius of rippleRadii) {
    const rGeo = new THREE.TorusGeometry(radius, 0.012, 12, 96);
    rGeo.rotateX(Math.PI / 2);
    geometries.push(rGeo);
    const rMesh = new THREE.Mesh(rGeo, rippleRingMat);
    rMesh.position.set(0, -2.03, -11);
    group.add(rMesh);
  }

  // ---------------------------------------------------------------------------
  // 3. Act 3 Stepping Stones & Convergence Arcs
  // ---------------------------------------------------------------------------
  const stonesGroup = new THREE.Group();
  stonesGroup.name = "Act3SteppingStones";

  const slabConfigs: Array<{
    x: number;
    y: number;
    z: number;
    w: number;
    d: number;
    rotY: number;
  }> = [
    { x: -1.8, y: -1.72, z: -13.5, w: 1.9, d: 1.35, rotY: 0.22 },
    { x: 0.9, y: -1.48, z: -16.4, w: 2.05, d: 1.45, rotY: -0.18 },
    { x: -0.7, y: -1.22, z: -19.2, w: 1.75, d: 1.3, rotY: 0.14 },
    { x: 1.65, y: -0.94, z: -21.9, w: 2.15, d: 1.5, rotY: -0.28 },
    { x: 0.15, y: -0.66, z: -24.7, w: 1.85, d: 1.35, rotY: 0.08 },
    { x: -1.15, y: -0.38, z: -27.4, w: 1.95, d: 1.4, rotY: 0.26 },
    { x: 0.0, y: -0.12, z: -30.2, w: 2.4, d: 1.65, rotY: 0.0 },
  ];

  const slabs: StoneSlabEntry[] = [];

  slabConfigs.forEach((cfg, idx) => {
    const slabShape = createRoundedRectShape(cfg.w, cfg.d, 0.36);
    const slabGeo = new THREE.ExtrudeGeometry(slabShape, {
      depth: 0.16,
      bevelEnabled: true,
      bevelThickness: 0.04,
      bevelSize: 0.04,
      bevelSegments: 3,
    });
    slabGeo.rotateX(Math.PI / 2);
    geometries.push(slabGeo);

    const slabMesh = new THREE.Mesh(slabGeo, travertineMat);
    slabMesh.position.set(cfg.x, cfg.y, cfg.z);
    slabMesh.rotation.y = cfg.rotY;
    slabMesh.castShadow = true;
    slabMesh.receiveShadow = true;

    // Subtle brass edge rim on alternating slabs for architectural rhythm
    if (idx % 2 === 0) {
      const trimGeo = new THREE.TorusGeometry(Math.min(cfg.w, cfg.d) * 0.36, 0.01, 10, 48);
      trimGeo.rotateX(Math.PI / 2);
      geometries.push(trimGeo);
      const trimMesh = new THREE.Mesh(trimGeo, brassMat);
      trimMesh.position.y = 0.045;
      slabMesh.add(trimMesh);
    }

    stonesGroup.add(slabMesh);
    slabs.push({
      mesh: slabMesh,
      baseY: cfg.y,
      baseRotX: (idx % 2 === 0 ? 1 : -1) * 0.025,
      baseRotZ: (idx % 3 === 0 ? -1 : 1) * 0.02,
      phase: idx * 0.85,
    });
  });

  group.add(stonesGroup);

  // Two thin brushed-brass / coral orbital convergence rings at the end of the path
  const arcsGroup = new THREE.Group();
  arcsGroup.name = "Act3ConvergenceArcs";
  arcsGroup.position.set(0, 0.85, -31.8);

  const outerArcGeo = new THREE.TorusGeometry(3.8, 0.024, 18, 128);
  geometries.push(outerArcGeo);
  const outerArc = new THREE.Mesh(outerArcGeo, brassMat);
  outerArc.rotation.set(0.52, -0.28, 0.15);
  arcsGroup.add(outerArc);

  const innerArcGeo = new THREE.TorusGeometry(2.85, 0.02, 18, 128);
  geometries.push(innerArcGeo);
  const innerArc = new THREE.Mesh(innerArcGeo, coralAccentMat);
  innerArc.rotation.set(-0.46, 0.42, -0.24);
  arcsGroup.add(innerArc);

  group.add(arcsGroup);

  // ---------------------------------------------------------------------------
  // 4. Atmospheric Dust Motes — Warm gold & coral drifting micro-particles
  // ---------------------------------------------------------------------------
  const particleCount = 380;
  const positions = new Float32Array(particleCount * 3);
  const basePositions = new Float32Array(particleCount * 3);
  const colors = new Float32Array(particleCount * 3);
  const phases = new Float32Array(particleCount);

  const goldColor = new THREE.Color(0xf3cfa4);
  const coralColor = new THREE.Color(0xe07a5f);
  const tempColor = new THREE.Color();

  let pSeed = 9001;
  const pRand = () => {
    pSeed = (pSeed * 16807) % 2147483647;
    return (pSeed - 1) / 2147483646;
  };

  for (let i = 0; i < particleCount; i++) {
    const i3 = i * 3;
    const x = (pRand() - 0.5) * 34;
    const y = -1.6 + pRand() * 11.5;
    const z = 12 - pRand() * 54;

    positions[i3] = x;
    positions[i3 + 1] = y;
    positions[i3 + 2] = z;

    basePositions[i3] = x;
    basePositions[i3 + 1] = y;
    basePositions[i3 + 2] = z;

    phases[i] = pRand() * Math.PI * 2;

    tempColor.copy(goldColor).lerp(coralColor, pRand() * 0.65);
    colors[i3] = tempColor.r;
    colors[i3 + 1] = tempColor.g;
    colors[i3 + 2] = tempColor.b;
  }

  const particleGeo = new THREE.BufferGeometry();
  const posAttr = new THREE.BufferAttribute(positions, 3);
  posAttr.setUsage(THREE.DynamicDrawUsage);
  particleGeo.setAttribute("position", posAttr);
  particleGeo.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  geometries.push(particleGeo);

  const particleMat = new THREE.PointsMaterial({
    size: 0.16,
    map: particleSprite,
    vertexColors: true,
    transparent: true,
    opacity: 0.62,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    sizeAttenuation: true,
  });
  materials.push(particleMat);

  const dustPoints = new THREE.Points(particleGeo, particleMat);
  dustPoints.name = "AtmosphericDustMotes";
  group.add(dustPoints);

  // ---------------------------------------------------------------------------
  // Animation & Cleanup
  // ---------------------------------------------------------------------------
  function update(elapsed: number, scrollProgress: number): void {
    // 1. Animate twilight water-stone ripple offset
    waterTex.normalMap.offset.set(
      elapsed * 0.014 + scrollProgress * 0.12,
      elapsed * 0.009
    );
    waterTex.roughnessMap.offset.set(
      -elapsed * 0.01,
      elapsed * 0.012 + scrollProgress * 0.08
    );

    // 2. Gentle levitation on the 7 travertine stepping stones
    for (const slab of slabs) {
      slab.mesh.position.y =
        slab.baseY + Math.sin(elapsed * 0.75 + slab.phase) * 0.065;
      slab.mesh.rotation.x =
        slab.baseRotX + Math.sin(elapsed * 0.55 + slab.phase) * 0.015;
      slab.mesh.rotation.z =
        slab.baseRotZ + Math.cos(elapsed * 0.5 + slab.phase) * 0.015;
    }

    // 3. Slow counter-rotation of the orbital convergence arcs
    outerArc.rotation.z = 0.15 + elapsed * 0.12 + scrollProgress * 0.6;
    outerArc.rotation.y = -0.28 + Math.sin(elapsed * 0.25) * 0.08;
    innerArc.rotation.z = -0.24 - elapsed * 0.16 - scrollProgress * 0.8;
    innerArc.rotation.x = -0.46 + Math.cos(elapsed * 0.22) * 0.08;

    // 4. Gentle 3D atmospheric dust mote drift
    const arr = posAttr.array as Float32Array;
    for (let i = 0; i < particleCount; i++) {
      const i3 = i * 3;
      const phase = phases[i];
      arr[i3] = basePositions[i3] + Math.sin(elapsed * 0.35 + phase) * 0.35;
      arr[i3 + 1] =
        basePositions[i3 + 1] + Math.sin(elapsed * 0.48 + phase * 1.3) * 0.28;
      arr[i3 + 2] =
        basePositions[i3 + 2] + Math.cos(elapsed * 0.3 + phase * 0.8) * 0.3;
    }
    posAttr.needsUpdate = true;
  }

  function dispose(): void {
    for (const geo of geometries) {
      geo.dispose();
    }
    for (const mat of materials) {
      mat.dispose();
    }
    for (const tex of textures) {
      tex.dispose();
    }
  }

  return {
    group,
    update,
    dispose,
  };
}
