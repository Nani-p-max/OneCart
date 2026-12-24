"use client";

import React, { useEffect, useRef, useState } from "react";
import type { MotionValue } from "framer-motion";
import * as THREE from "three";
import { createCameraRig } from "./cameraSpline";
import { createLightingRig } from "./lightingRig";
import type { CollectorBoxAsset, SculptedAsset } from "./models/types";
import { createCollectorBox } from "./models/CollectorBoxModel";
import { createSneakerModel } from "./models/SneakerModel";
import { createToteModel } from "./models/ToteModel";
import { createDeskLampModel } from "./models/DeskLampModel";
import { createWatchModel } from "./models/WatchModel";
import { createHeadphonesModel } from "./models/HeadphonesModel";
import { createFragranceModel } from "./models/FragranceModel";
import { createWorldEnvironment } from "./models/WorldEnvironment";

export interface CinemaCanvas3DProps {
  progress: MotionValue<number>;
  activeAct: number;
  reducedMotion: boolean;
}

interface CorridorPlacement {
  asset: SculptedAsset;
  corridorPos: THREE.Vector3;
  baseScale: number;
}

const PIVOT_ORIGIN = new THREE.Vector3(0, 1.0, -40.0);

function computeLidOpen(t: number): number {
  if (t < 0.2) {
    return 0.12;
  }
  if (t < 0.68) {
    const a = THREE.MathUtils.smoothstep(t, 0.2, 0.68);
    return THREE.MathUtils.lerp(0.12, 0.95, a);
  }
  if (t < 0.87) {
    return 0.95;
  }
  const closeAlpha = THREE.MathUtils.smoothstep(t, 0.87, 0.95);
  return THREE.MathUtils.lerp(0.95, 0.0, closeAlpha);
}

export function CinemaCanvas3D({
  progress,
  activeAct,
  reducedMotion,
}: CinemaCanvas3DProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [webglFailed, setWebglFailed] = useState(false);

  const activeActRef = useRef(activeAct);
  activeActRef.current = activeAct;

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
      false,
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.04;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      42,
      (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      140,
    );

    const cameraRig = createCameraRig();
    const lightingRig = createLightingRig(scene, renderer);

    // Grounded world environment (pedestal, horizon plane, stepping stones, motes)
    const worldEnv = createWorldEnvironment();
    scene.add(worldEnv.group);

    // Pivot group centered at Act 5/6 stage (0, 1.0, -40.0) so Act 5 drag-to-spin orbits cleanly
    const stagePivot = new THREE.Group();
    stagePivot.position.copy(PIVOT_ORIGIN);
    scene.add(stagePivot);

    const collectorBox: CollectorBoxAsset = createCollectorBox();
    stagePivot.add(collectorBox.group);

    const placements: CorridorPlacement[] = [
      {
        asset: createSneakerModel(),
        corridorPos: new THREE.Vector3(-1.45, 0.92, -9.2),
        baseScale: 1.0,
      },
      {
        asset: createFragranceModel(),
        corridorPos: new THREE.Vector3(1.5, 1.02, -12.2),
        baseScale: 1.05,
      },
      {
        asset: createDeskLampModel(),
        corridorPos: new THREE.Vector3(-1.45, 1.05, -20.2),
        baseScale: 1.0,
      },
      {
        asset: createWatchModel(),
        corridorPos: new THREE.Vector3(1.45, 1.15, -23.2),
        baseScale: 1.05,
      },
      {
        asset: createToteModel(),
        corridorPos: new THREE.Vector3(-1.55, 1.15, -27.5),
        baseScale: 0.98,
      },
      {
        asset: createHeadphonesModel(),
        corridorPos: new THREE.Vector3(1.55, 1.2, -29.0),
        baseScale: 1.02,
      },
    ];

    for (const item of placements) {
      stagePivot.add(item.asset.group);
    }

    // Pointer parallax & Act 5 360-degree drag-to-spin state
    let pointerX = 0;
    let pointerY = 0;
    let smoothPointerX = 0;
    let smoothPointerY = 0;

    let isDragging = false;
    let lastDragX = 0;
    let lastDragY = 0;
    let targetDragYaw = 0;
    let targetDragPitch = 0;
    let currentDragYaw = 0;
    let currentDragPitch = 0;

    const handlePointerDown = (e: PointerEvent) => {
      if (reducedMotionRef.current) return;
      if (activeActRef.current !== 5) return;
      const target = e.target as HTMLElement | null;
      if (target && target.closest("a, button, input, [role='dialog']")) {
        return;
      }
      isDragging = true;
      lastDragX = e.clientX;
      lastDragY = e.clientY;
    };

    const handlePointerMove = (e: PointerEvent) => {
      const w = window.innerWidth || 1;
      const h = window.innerHeight || 1;
      pointerX = (e.clientX / w - 0.5) * 2;
      pointerY = (e.clientY / h - 0.5) * 2;

      if (isDragging) {
        const dx = e.clientX - lastDragX;
        const dy = e.clientY - lastDragY;
        lastDragX = e.clientX;
        lastDragY = e.clientY;
        targetDragYaw += dx * 0.0085;
        targetDragPitch = THREE.MathUtils.clamp(
          targetDragPitch + dy * 0.0055,
          -0.38,
          0.38,
        );
      }
    };

    const handlePointerUp = () => {
      isDragging = false;
    };

    window.addEventListener("pointerdown", handlePointerDown);
    window.addEventListener("pointermove", handlePointerMove, { passive: true });
    window.addEventListener("pointerup", handlePointerUp);
    window.addEventListener("pointercancel", handlePointerUp);

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
          renderer.setSize(width, height, false);
        }
      }
    });
    resizeObserver.observe(container);

    const camPos = new THREE.Vector3();
    const camLook = new THREE.Vector3();
    const camRight = new THREE.Vector3();
    const camUp = new THREE.Vector3();
    const camForward = new THREE.Vector3();
    const boxAct1Local = new THREE.Vector3(
      0.68 - PIVOT_ORIGIN.x,
      0.24 - PIVOT_ORIGIN.y,
      0.0 - PIVOT_ORIGIN.z,
    );
    const boxAct5Local = new THREE.Vector3(0, 0, 0);
    const tempLocalPos = new THREE.Vector3();

    let smoothedProgress = THREE.MathUtils.clamp(progress.get(), 0, 1);
    const startTime = performance.now();
    let rafId = 0;

    const renderFrame = (elapsed: number, t: number) => {
      lightingRig.update(t, elapsed);
      worldEnv.update?.(elapsed, t);

      // Act 4 calm studio mist window (0.54 - 0.72): hide 3D props cleanly so Act 4 boxes have zero clutter
      const act4Calm =
        THREE.MathUtils.smoothstep(t, 0.51, 0.57) *
        (1 - THREE.MathUtils.smoothstep(t, 0.69, 0.75));

      // Keep CollectorBox on Act 1 pedestal until camera is past z=0, then snap cleanly off-camera at t=0.34
      // so it NEVER crosses the Act 2/3 camera corridor!
      const inAct1Stage = t < 0.34;
      if (inAct1Stage) {
        collectorBox.group.position.copy(boxAct1Local);
      } else {
        collectorBox.group.position.copy(boxAct5Local);
      }

      collectorBox.group.visible = act4Calm < 0.85;
      const finaleScale = THREE.MathUtils.lerp(
        1.0,
        1.08,
        THREE.MathUtils.smoothstep(t, 0.88, 0.98),
      );
      collectorBox.group.scale.setScalar(
        Math.max(0.001, finaleScale * (1 - act4Calm)),
      );
      collectorBox.group.rotation.y =
        THREE.MathUtils.lerp(0.28, 0.0, THREE.MathUtils.smoothstep(t, 0.85, 0.95)) +
        (reducedMotionRef.current ? 0 : Math.sin(elapsed * 0.4) * 0.02);

      collectorBox.setLidOpen(computeLidOpen(t));
      collectorBox.update?.(elapsed, t);

      // Update 6 sculpted items: corridor showcase in Acts 2-3 -> orbiting crown in Act 5
      const crownBlend = THREE.MathUtils.smoothstep(t, 0.66, 0.76);
      const finaleHide = THREE.MathUtils.smoothstep(t, 0.86, 0.94);
      const crownRadius = 2.25;
      const orbitSpeed = reducedMotionRef.current ? 0 : elapsed * 0.28;

      for (let i = 0; i < placements.length; i++) {
        const { asset, corridorPos, baseScale } = placements[i];
        tempLocalPos.copy(corridorPos).sub(PIVOT_ORIGIN);

        const angle = (i / placements.length) * Math.PI * 2 + orbitSpeed;
        const crownX = Math.cos(angle) * crownRadius;
        const crownZ = Math.sin(angle) * crownRadius;
        const crownY = 1.05 + Math.sin(angle * 2 + elapsed * 0.7) * 0.16;

        asset.group.position.set(
          THREE.MathUtils.lerp(tempLocalPos.x, crownX, crownBlend),
          THREE.MathUtils.lerp(tempLocalPos.y, crownY, crownBlend) +
            finaleHide * 1.8,
          THREE.MathUtils.lerp(tempLocalPos.z, crownZ, crownBlend),
        );

        const visibilityScale = (1 - finaleHide * 0.99) * (1 - act4Calm);
        const targetScale = baseScale * visibilityScale;
        asset.group.scale.setScalar(Math.max(0.001, targetScale));
        asset.group.visible = finaleHide < 0.98 && act4Calm < 0.85;
        asset.update?.(elapsed, t);
      }

      // Act 5 drag-to-spin damping (resets smoothly outside Act 5 so Act 6 is symmetrical)
      const inAct5 = t >= 0.68 && t <= 0.89;
      if (!inAct5) {
        targetDragYaw *= 0.9;
        targetDragPitch *= 0.9;
      }
      currentDragYaw = THREE.MathUtils.lerp(currentDragYaw, targetDragYaw, 0.08);
      currentDragPitch = THREE.MathUtils.lerp(
        currentDragPitch,
        targetDragPitch,
        0.08,
      );
      stagePivot.rotation.y = currentDragYaw;
      stagePivot.rotation.x = currentDragPitch;

      // Sample camera spline + subtle pointer parallax
      cameraRig.sample(t, camPos, camLook, camera.aspect);

      if (!reducedMotionRef.current) {
        smoothPointerX = THREE.MathUtils.lerp(smoothPointerX, pointerX, 0.06);
        smoothPointerY = THREE.MathUtils.lerp(smoothPointerY, pointerY, 0.06);

        camForward.subVectors(camLook, camPos).normalize();
        camRight.crossVectors(camForward, camera.up).normalize();
        camUp.crossVectors(camRight, camForward).normalize();

        const parallaxScale = 0.2 * (1 - THREE.MathUtils.smoothstep(t, 0.88, 1.0));
        camPos.addScaledVector(camRight, smoothPointerX * parallaxScale);
        camPos.addScaledVector(camUp, -smoothPointerY * parallaxScale * 0.65);
      }

      camera.position.copy(camPos);
      camera.lookAt(camLook);

      renderer.render(scene, camera);
    };

    if (reducedMotion) {
      renderFrame(0, smoothedProgress);
      const unsubscribe = progress.on("change", (latest) => {
        smoothedProgress = THREE.MathUtils.clamp(latest, 0, 1);
        renderFrame(0, smoothedProgress);
      });
      return () => {
        unsubscribe();
        window.removeEventListener("pointerdown", handlePointerDown);
        window.removeEventListener("pointermove", handlePointerMove);
        window.removeEventListener("pointerup", handlePointerUp);
        window.removeEventListener("pointercancel", handlePointerUp);
        resizeObserver.disconnect();
        collectorBox.dispose();
        worldEnv.dispose();
        for (const p of placements) p.asset.dispose();
        lightingRig.dispose();
        renderer.dispose();
      };
    }

    const animate = (now: number) => {
      const elapsed = (now - startTime) * 0.001;
      const targetProgress = THREE.MathUtils.clamp(progress.get(), 0, 1);
      smoothedProgress = THREE.MathUtils.lerp(
        smoothedProgress,
        targetProgress,
        0.1,
      );
      renderFrame(elapsed, smoothedProgress);
      rafId = window.requestAnimationFrame(animate);
    };

    rafId = window.requestAnimationFrame(animate);

    return () => {
      window.cancelAnimationFrame(rafId);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      resizeObserver.disconnect();
      collectorBox.dispose();
      worldEnv.dispose();
      for (const p of placements) p.asset.dispose();
      lightingRig.dispose();
      renderer.dispose();
    };
  }, [progress, reducedMotion]);

  if (webglFailed) {
    return (
      <div
        suppressHydrationWarning
        aria-hidden="true"
        className="fixed inset-0 z-0 pointer-events-none"
        style={{
          background:
            "radial-gradient(circle at 65% 42%, var(--color-cinema-dusk), var(--color-cinema-void) 72%)",
        }}
      />
    );
  }

  return (
    <div
      ref={containerRef}
      suppressHydrationWarning
      aria-hidden="true"
      className={`fixed inset-0 z-0 pointer-events-none ${
        activeAct === 5 ? "cursor-grab active:cursor-grabbing" : ""
      }`}
    >
      <canvas
        ref={canvasRef}
        suppressHydrationWarning
        className="block h-full w-full"
      />
    </div>
  );
}
