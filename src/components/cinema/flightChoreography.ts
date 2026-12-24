import * as THREE from "three";
import type { PbrProductKey } from "./glbLoader";

export interface ProductPose {
  visible: boolean;
  x: number;
  y: number;
  z: number;
  scale: number;
  rotX: number;
  rotY: number;
  rotZ: number;
}

function smoothstep(edge0: number, edge1: number, x: number): number {
  const t = THREE.MathUtils.clamp((x - edge0) / (edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

function lerp(a: number, b: number, t: number): number {
  return a + (b - a) * t;
}

/**
 * Computes viewport-responsive world position, scale, and orientation for each
 * of the 5 real PBR models across chapters p = 0..4.
 */
export function computeProductPose(
  key: PbrProductKey,
  p: number,
  finaleProduct: PbrProductKey,
  halfW: number,
  halfH: number,
  isMobile: boolean,
  elapsed: number,
  dragYaw: number,
  dragPitch: number,
  pointerX: number,
  pointerY: number,
  reducedMotion: boolean,
): ProductPose {
  const bob = reducedMotion ? 0 : Math.sin(elapsed * 1.15) * 0.06;
  const tiltX = reducedMotion ? 0 : pointerY * 0.1;
  const tiltY = reducedMotion ? 0 : pointerX * 0.18;

  const wFinale =
    key === finaleProduct ? smoothstep(3.42, 3.88, p) : 0;

  let wChapter = 0;
  let chX = 0;
  let chY = 0;
  let chZ = 0;
  let chScale = 2.4;
  let chRotX = 0.14;
  let chRotY = -0.55;
  let chRotZ = 0.06;

  switch (key) {
    case "sneaker": {
      wChapter = 1 - smoothstep(0.28, 0.72, p);
      chX = isMobile ? 0.0 : 0.27;
      chY = isMobile ? 0.22 : -0.04;
      chScale = isMobile ? 2.15 : 2.9;
      chRotX = 0.18 + tiltX;
      chRotY = -0.62 + tiltY + (reducedMotion ? 0 : Math.sin(elapsed * 0.45) * 0.08);
      chRotZ = -0.1;
      break;
    }
    case "watch": {
      wChapter = smoothstep(0.45, 0.88, p) * (1 - smoothstep(1.28, 1.72, p));
      chX = isMobile ? 0.0 : -0.27;
      chY = isMobile ? 0.24 : 0.0;
      chScale = isMobile ? 1.85 : 2.45;
      chRotX = 0.24 + tiltX * 0.7;
      chRotY = 0.48 + tiltY * 0.8 + (reducedMotion ? 0 : elapsed * 0.18);
      chRotZ = -0.08;
      break;
    }
    case "chair": {
      wChapter = smoothstep(1.45, 1.88, p) * (1 - smoothstep(2.28, 2.72, p));
      chX = isMobile ? 0.06 : 0.26;
      chY = isMobile ? 0.16 : -0.06;
      chScale = isMobile ? 1.75 : 2.35;
      chRotX = 0.12 + tiltX * 0.5;
      chRotY = -0.52 + tiltY * 0.6 + (reducedMotion ? 0 : Math.sin(elapsed * 0.4) * 0.1);
      chRotZ = 0.0;
      break;
    }
    case "sunglasses": {
      wChapter = smoothstep(1.45, 1.88, p) * (1 - smoothstep(2.28, 2.72, p));
      chX = isMobile ? -0.14 : 0.16;
      chY = isMobile ? 0.34 : 0.22;
      chZ = 0.65;
      chScale = isMobile ? 1.25 : 1.68;
      chRotX = 0.2 + tiltX;
      chRotY = -0.32 + tiltY + (reducedMotion ? 0 : Math.cos(elapsed * 0.55) * 0.14);
      chRotZ = -0.06;
      break;
    }
    case "lamp": {
      wChapter = smoothstep(2.45, 2.88, p) * (1 - smoothstep(3.28, 3.72, p));
      chX = isMobile ? 0.32 : 0.36;
      chY = isMobile ? 0.38 : 0.36;
      chScale = isMobile ? 1.05 : 1.32; // ~0.55 relative to hero 2.4
      chRotX = 0.12 + tiltX * 0.4;
      chRotY = -0.45 + tiltY * 0.5 + (reducedMotion ? 0 : elapsed * 0.15);
      chRotZ = 0.0;
      break;
    }
  }

  const weight = Math.max(wChapter, wFinale);
  if (weight < 0.005) {
    return {
      visible: false,
      x: 0,
      y: 0,
      z: 0,
      scale: 0.001,
      rotX: 0,
      rotY: 0,
      rotZ: 0,
    };
  }

  // Finale turntable pose in upper studio space (x: 0.0, y: 0.40 desktop / 0.38 mobile)
  const finaleX = 0.0;
  const finaleY = isMobile ? 0.38 : 0.4;
  const finaleScale = (isMobile ? 1.95 : 2.55) * 0.76;
  const finaleRotX = 0.18 + dragPitch;
  const finaleRotY = (reducedMotion ? 0.4 : elapsed * 0.28) + dragYaw;

  const blend = wFinale > 0.001 ? wFinale / Math.max(0.001, weight) : 0;

  const normX = lerp(chX, finaleX, blend);
  const normY = lerp(chY, finaleY, blend);
  const worldZ = lerp(chZ, 0.0, blend);
  const targetScale = lerp(chScale, finaleScale, blend) * weight;

  // Apply drag-to-spin in Hero (p < 0.45) as well as Finale (p > 3.4)
  const heroDrag = key === "sneaker" ? 1 - smoothstep(0.35, 0.65, p) : 0;
  const rotX = lerp(chRotX + heroDrag * dragPitch, finaleRotX, blend);
  const rotY = lerp(chRotY + heroDrag * dragYaw, finaleRotY, blend);
  const rotZ = lerp(chRotZ, 0.0, blend);

  return {
    visible: true,
    x: normX * halfW * 2,
    y: normY * halfH * 2 + bob * weight,
    z: worldZ,
    scale: Math.max(0.001, targetScale),
    rotX,
    rotY,
    rotZ,
  };
}
