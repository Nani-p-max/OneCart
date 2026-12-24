"use client";

import React, { useEffect, useRef } from "react";
import * as THREE from "three";
import { loadPbrModel, type LoadedPbrModel, type PbrProductKey } from "./glbLoader";
import { createStudioLighting } from "./studioLighting";
import { computeProductPose } from "./flightChoreography";

export interface RealPbrStageProps {
  sneakerVariant: string;
  finaleProduct: PbrProductKey;
  reducedMotion: boolean;
  onHeroReady?: () => void;
  onVariantsLoaded?: (variants: string[]) => void;
}

export interface OneCartStageStats {
  readyModels: PbrProductKey[];
  drawCalls: number;
  triangles: number;
  geometries: number;
  textures: number;
  shadowMapEnabled: boolean;
}

declare global {
  interface Window {
    __ONECART_STAGE_STATS?: OneCartStageStats;
  }
}

const SECONDARY_KEYS: PbrProductKey[] = [
  "watch",
  "sunglasses",
  "chair",
  "lamp",
];

export function RealPbrStage({
  sneakerVariant,
  finaleProduct,
  reducedMotion,
  onHeroReady,
  onVariantsLoaded,
}: RealPbrStageProps): React.JSX.Element {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);

  const sneakerVariantRef = useRef(sneakerVariant);
  sneakerVariantRef.current = sneakerVariant;

  const finaleProductRef = useRef(finaleProduct);
  finaleProductRef.current = finaleProduct;

  const reducedMotionRef = useRef(reducedMotion);
  reducedMotionRef.current = reducedMotion;

  const onHeroReadyRef = useRef(onHeroReady);
  onHeroReadyRef.current = onHeroReady;

  const onVariantsLoadedRef = useRef(onVariantsLoaded);
  onVariantsLoadedRef.current = onVariantsLoaded;

  const modelsRef = useRef<Partial<Record<PbrProductKey, LoadedPbrModel>>>({});
  const renderOnceRef = useRef<(() => void) | null>(null);

  // Apply sneaker colorway variant whenever prop changes
  useEffect(() => {
    const sneaker = modelsRef.current.sneaker;
    if (sneaker && sneakerVariant) {
      sneaker.applyVariant?.(sneakerVariant);
      renderOnceRef.current?.();
    }
  }, [sneakerVariant]);

  // Re-render static frame when reducedMotion is active and finaleProduct changes
  useEffect(() => {
    if (reducedMotion) {
      renderOnceRef.current?.();
    }
  }, [finaleProduct, reducedMotion]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: true,
        powerPreference: "high-performance",
      });
    } catch {
      return;
    }

    renderer.shadowMap.enabled = false;
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
    renderer.setSize(
      container.clientWidth || window.innerWidth,
      container.clientHeight || window.innerHeight,
      false,
    );
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;

    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera(
      30,
      (container.clientWidth || window.innerWidth) /
        Math.max(1, container.clientHeight || window.innerHeight),
      0.1,
      100,
    );
    camera.position.set(0, 0, 10);

    const lighting = createStudioLighting(scene, renderer);
    const loadedModels: Partial<Record<PbrProductKey, LoadedPbrModel>> = {};
    modelsRef.current = loadedModels;

    let disposed = false;

    const publishStats = () => {
      const readyModels = (Object.keys(loadedModels) as PbrProductKey[]);
      window.__ONECART_STAGE_STATS = {
        readyModels,
        drawCalls: renderer.info.render.calls,
        triangles: renderer.info.render.triangles,
        geometries: renderer.info.memory.geometries,
        textures: renderer.info.memory.textures,
        shadowMapEnabled: renderer.shadowMap.enabled,
      };
    };

    const prewarmModel = async (model: LoadedPbrModel) => {
      model.root.visible = true;
      model.root.scale.setScalar(0.0001);
      model.root.traverse((obj) => {
        if (obj instanceof THREE.Mesh) {
          const mats = Array.isArray(obj.material)
            ? obj.material
            : [obj.material];
          for (const mat of mats) {
            if (!mat) continue;
            for (const val of Object.values(mat)) {
              if (val instanceof THREE.Texture) {
                renderer.initTexture(val);
              }
            }
          }
        }
      });
      try {
        await renderer.compileAsync(scene, camera);
      } catch {
        renderer.compile(scene, camera);
      }
    };

    const registerModel = async (model: LoadedPbrModel) => {
      if (disposed) {
        model.dispose();
        return;
      }

      if (model.key === "sneaker" && sneakerVariantRef.current) {
        model.applyVariant?.(sneakerVariantRef.current);
      }

      scene.add(model.root);
      await prewarmModel(model);

      if (disposed) {
        scene.remove(model.root);
        model.dispose();
        return;
      }

      model.root.visible = false;
      loadedModels[model.key] = model;

      if (model.key === "sneaker") {
        onVariantsLoadedRef.current?.(model.variants);
        onHeroReadyRef.current?.();
      }

      publishStats();
      if (reducedMotionRef.current) {
        renderOnceRef.current?.();
      }
    };

    // Priority progressive loading: sneaker first, then remaining 4 in parallel
    loadPbrModel("sneaker")
      .then((sneakerModel) => registerModel(sneakerModel))
      .then(() => {
        if (disposed) return;
        for (const key of SECONDARY_KEYS) {
          loadPbrModel(key)
            .then((m) => registerModel(m))
            .catch(() => {
              // Ignore failed background load
            });
        }
      })
      .catch(() => {
        // Ignore failed hero load
      });

    // Pointer tilt & 360-degree drag-to-spin state (Hero p < 0.45 and Finale p > 3.4)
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

    const getRawProgress = () =>
      window.scrollY / Math.max(1, window.innerHeight || 1);

    const handlePointerDown = (e: PointerEvent) => {
      if (reducedMotionRef.current) return;
      const p = getRawProgress();
      if (p >= 0.45 && p <= 3.4) return;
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
        targetDragYaw += dx * 0.01;
        targetDragPitch = THREE.MathUtils.clamp(
          targetDragPitch + dy * 0.006,
          -0.45,
          0.45,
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

    let viewWidth = container.clientWidth || window.innerWidth || 1280;
    let viewHeight = container.clientHeight || window.innerHeight || 800;

    const resizeObserver = new ResizeObserver((entries) => {
      for (const entry of entries) {
        const { width, height } = entry.contentRect;
        if (width > 0 && height > 0) {
          viewWidth = width;
          viewHeight = height;
          camera.aspect = width / height;
          camera.updateProjectionMatrix();
          renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.5));
          renderer.setSize(width, height, false);
          if (reducedMotionRef.current) {
            renderOnceRef.current?.();
          }
        }
      }
    });
    resizeObserver.observe(container);

    let smoothedP = getRawProgress();
    let lastTime = performance.now();
    const startTime = lastTime;
    let frameCount = 0;
    let rafId = 0;
    let isPaused = document.hidden;

    const renderFrame = (elapsed: number, p: number) => {
      const aspect = viewWidth / Math.max(1, viewHeight);
      const isMobile = aspect < 0.85;
      const halfH = Math.tan((15 * Math.PI) / 180) * 10;
      const halfW = halfH * aspect;

      const keys = Object.keys(loadedModels) as PbrProductKey[];
      for (const key of keys) {
        const model = loadedModels[key];
        if (!model) continue;

        const pose = computeProductPose(
          key,
          p,
          finaleProductRef.current,
          halfW,
          halfH,
          isMobile,
          elapsed,
          currentDragYaw,
          currentDragPitch,
          smoothPointerX,
          smoothPointerY,
          reducedMotionRef.current,
        );

        model.root.visible = pose.visible;
        if (pose.visible) {
          model.root.position.set(pose.x, pose.y, pose.z);
          model.root.scale.setScalar(pose.scale);
          model.root.rotation.set(pose.rotX, pose.rotY, pose.rotZ);
        }
      }

      renderer.render(scene, camera);
    };

    renderOnceRef.current = () => {
      renderFrame(0, getRawProgress());
      publishStats();
    };

    const tick = (now: number) => {
      if (disposed || isPaused) return;

      const dt = Math.min(0.05, (now - lastTime) * 0.001);
      lastTime = now;
      const elapsed = (now - startTime) * 0.001;

      const rawP = getRawProgress();
      const damp = 1 - Math.exp(-dt * 4.2);
      smoothedP += (rawP - smoothedP) * damp;

      smoothPointerX += (pointerX - smoothPointerX) * Math.min(1, dt * 6);
      smoothPointerY += (pointerY - smoothPointerY) * Math.min(1, dt * 6);

      // Gently reset drag offset in middle chapters so Hero and Finale start clean
      if (smoothedP >= 0.45 && smoothedP <= 3.4) {
        targetDragYaw *= 0.9;
        targetDragPitch *= 0.9;
      }
      currentDragYaw += (targetDragYaw - currentDragYaw) * Math.min(1, dt * 8);
      currentDragPitch +=
        (targetDragPitch - currentDragPitch) * Math.min(1, dt * 8);

      renderFrame(elapsed, smoothedP);

      frameCount++;
      if (frameCount % 30 === 0) {
        publishStats();
      }

      rafId = window.requestAnimationFrame(tick);
    };

    const handleVisibilityChange = () => {
      isPaused = document.hidden;
      if (!isPaused && !reducedMotionRef.current && !disposed) {
        lastTime = performance.now();
        rafId = window.requestAnimationFrame(tick);
      }
    };

    const handleReducedScroll = () => {
      if (reducedMotionRef.current) {
        renderOnceRef.current?.();
      }
    };

    document.addEventListener("visibilitychange", handleVisibilityChange);

    if (reducedMotion) {
      window.addEventListener("scroll", handleReducedScroll, { passive: true });
      renderOnceRef.current();
    } else if (!isPaused) {
      rafId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(rafId);
      document.removeEventListener("visibilitychange", handleVisibilityChange);
      window.removeEventListener("scroll", handleReducedScroll);
      window.removeEventListener("pointerdown", handlePointerDown);
      window.removeEventListener("pointermove", handlePointerMove);
      window.removeEventListener("pointerup", handlePointerUp);
      window.removeEventListener("pointercancel", handlePointerUp);
      resizeObserver.disconnect();
      renderOnceRef.current = null;

      for (const key of Object.keys(loadedModels) as PbrProductKey[]) {
        loadedModels[key]?.dispose();
      }
      modelsRef.current = {};
      lighting.dispose();
      renderer.dispose();
    };
  }, [reducedMotion]);

  return (
    <div
      ref={containerRef}
      suppressHydrationWarning
      aria-hidden="true"
      className="fixed inset-0 z-20 pointer-events-none"
    >
      <canvas
        ref={canvasRef}
        suppressHydrationWarning
        className="block h-full w-full"
      />
    </div>
  );
}
