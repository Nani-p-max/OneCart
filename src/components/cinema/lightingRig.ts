import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export interface LightingRig {
  update: (progress: number, elapsed: number) => void;
  dispose: () => void;
}

interface AtmosphereStop {
  t: number;
  bg: THREE.Color;
  fogDensity: number;
  keyColor: THREE.Color;
  keyIntensity: number;
  fillIntensity: number;
  rimIntensity: number;
  crownGlow: number;
}

const ATMOSPHERE_STOPS: AtmosphereStop[] = [
  {
    t: 0.0,
    bg: new THREE.Color("#161210"), // Act 1: Warm obsidian void
    fogDensity: 0.036,
    keyColor: new THREE.Color("#fff1df"),
    keyIntensity: 2.35,
    fillIntensity: 0.72,
    rimIntensity: 1.45,
    crownGlow: 0.85,
  },
  {
    t: 0.25,
    bg: new THREE.Color("#33201e"), // Act 2: Twilight rose-terracotta
    fogDensity: 0.03,
    keyColor: new THREE.Color("#ffd9c7"),
    keyIntensity: 2.15,
    fillIntensity: 0.95,
    rimIntensity: 1.65,
    crownGlow: 0.35,
  },
  {
    t: 0.45,
    bg: new THREE.Color("#7a6b60"), // Act 3: Warm alabaster-stone
    fogDensity: 0.024,
    keyColor: new THREE.Color("#fff6eb"),
    keyIntensity: 2.55,
    fillIntensity: 1.2,
    rimIntensity: 1.2,
    crownGlow: 0.25,
  },
  {
    t: 0.63,
    bg: new THREE.Color("#52443b"), // Act 4: Warm atelier dusk backdrop
    fogDensity: 0.032,
    keyColor: new THREE.Color("#ffe8d6"),
    keyIntensity: 1.95,
    fillIntensity: 1.05,
    rimIntensity: 1.1,
    crownGlow: 0.4,
  },
  {
    t: 0.8,
    bg: new THREE.Color("#3a2618"), // Act 5: Golden dusk
    fogDensity: 0.026,
    keyColor: new THREE.Color("#ffd29d"),
    keyIntensity: 2.65,
    fillIntensity: 0.92,
    rimIntensity: 1.85,
    crownGlow: 1.75,
  },
  {
    t: 1.0,
    bg: new THREE.Color("#14100f"), // Act 6: Obsidian finale
    fogDensity: 0.04,
    keyColor: new THREE.Color("#ffebd9"),
    keyIntensity: 2.4,
    fillIntensity: 0.68,
    rimIntensity: 1.6,
    crownGlow: 0.2,
  },
];

export function createLightingRig(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
): LightingRig {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const envRenderTarget = pmremGenerator.fromScene(roomEnv, 0.04);
  roomEnv.dispose();

  scene.environment = envRenderTarget.texture;
  scene.environmentIntensity = 0.85;

  const bgColor = ATMOSPHERE_STOPS[0].bg.clone();
  scene.background = bgColor;
  const fog = new THREE.FogExp2(bgColor.getHex(), ATMOSPHERE_STOPS[0].fogDensity);
  scene.fog = fog;

  // Warm key directional light
  const keyLight = new THREE.DirectionalLight("#fff1df", 2.35);
  keyLight.position.set(5.5, 8.5, 6.0);
  keyLight.castShadow = true;
  keyLight.shadow.mapSize.set(1024, 1024);
  keyLight.shadow.camera.near = 1;
  keyLight.shadow.camera.far = 30;
  keyLight.shadow.camera.left = -6;
  keyLight.shadow.camera.right = 6;
  keyLight.shadow.camera.top = 6;
  keyLight.shadow.camera.bottom = -6;
  keyLight.shadow.bias = -0.0006;
  scene.add(keyLight);

  // Cool sky fill hemisphere light
  const fillLight = new THREE.HemisphereLight("#c9d9ee", "#2f241f", 0.72);
  scene.add(fillLight);

  // Subtle coral rim light
  const rimLight = new THREE.DirectionalLight("#e66a50", 1.45);
  rimLight.position.set(-5.0, 4.2, -6.5);
  scene.add(rimLight);

  // Warm interior/crown accent light (follows Act 5/6 box or Act 1 pedestal)
  const crownLight = new THREE.PointLight("#ffab73", 0.85, 10, 1.8);
  crownLight.position.set(0.45, 0.9, 0.1);
  scene.add(crownLight);

  const scratchBg = new THREE.Color();
  const scratchKey = new THREE.Color();

  return {
    update(progress, elapsed) {
      const t = THREE.MathUtils.clamp(progress, 0, 1);

      let lower = ATMOSPHERE_STOPS[0];
      let upper = ATMOSPHERE_STOPS[ATMOSPHERE_STOPS.length - 1];
      for (let i = 0; i < ATMOSPHERE_STOPS.length - 1; i++) {
        if (t >= ATMOSPHERE_STOPS[i].t && t <= ATMOSPHERE_STOPS[i + 1].t) {
          lower = ATMOSPHERE_STOPS[i];
          upper = ATMOSPHERE_STOPS[i + 1];
          break;
        }
      }

      const span = Math.max(0.0001, upper.t - lower.t);
      const alpha = THREE.MathUtils.smoothstep((t - lower.t) / span, 0, 1);

      scratchBg.copy(lower.bg).lerp(upper.bg, alpha);
      bgColor.copy(scratchBg);
      fog.color.copy(scratchBg);
      fog.density = THREE.MathUtils.lerp(lower.fogDensity, upper.fogDensity, alpha);

      scratchKey.copy(lower.keyColor).lerp(upper.keyColor, alpha);
      keyLight.color.copy(scratchKey);
      keyLight.intensity = THREE.MathUtils.lerp(
        lower.keyIntensity,
        upper.keyIntensity,
        alpha,
      );
      fillLight.intensity = THREE.MathUtils.lerp(
        lower.fillIntensity,
        upper.fillIntensity,
        alpha,
      );
      rimLight.intensity = THREE.MathUtils.lerp(
        lower.rimIntensity,
        upper.rimIntensity,
        alpha,
      );

      // Keep key & rim lights tracking camera's Z corridor so shadows & highlights stay crisp
      const zCenter = THREE.MathUtils.lerp(0, -40, t);
      keyLight.position.set(5.5 + Math.sin(elapsed * 0.15) * 0.35, 8.5, zCenter + 6.0);
      keyLight.target.position.set(0, 0.8, zCenter);
      keyLight.target.updateMatrixWorld();

      rimLight.position.set(-5.0, 4.2, zCenter - 6.5);

      const boxCrownBlend = THREE.MathUtils.smoothstep(t, 0.35, 0.62);
      crownLight.position.set(
        THREE.MathUtils.lerp(0.45, 0.0, boxCrownBlend),
        THREE.MathUtils.lerp(0.95, 1.85, boxCrownBlend),
        THREE.MathUtils.lerp(0.15, -40.0, boxCrownBlend),
      );
      crownLight.intensity = THREE.MathUtils.lerp(
        lower.crownGlow,
        upper.crownGlow,
        alpha,
      );
    },
    dispose() {
      scene.environment = null;
      scene.background = null;
      scene.fog = null;
      scene.remove(keyLight, keyLight.target, fillLight, rimLight, crownLight);
      keyLight.dispose();
      fillLight.dispose();
      rimLight.dispose();
      crownLight.dispose();
      envRenderTarget.dispose();
      pmremGenerator.dispose();
    },
  };
}
