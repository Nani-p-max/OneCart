import * as THREE from "three";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export interface StudioLighting {
  dispose: () => void;
}

/**
 * Lightweight 60 FPS studio lighting rig using PMREM RoomEnvironment IBL
 * and 3 directional/hemisphere lights with ZERO shadow maps and ZERO fog.
 */
export function createStudioLighting(
  scene: THREE.Scene,
  renderer: THREE.WebGLRenderer,
): StudioLighting {
  const pmremGenerator = new THREE.PMREMGenerator(renderer);
  pmremGenerator.compileEquirectangularShader();
  const roomEnv = new RoomEnvironment();
  const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
  roomEnv.dispose();

  scene.environment = envTarget.texture;
  scene.environmentIntensity = 0.95;

  const keyLight = new THREE.DirectionalLight("#fff5e8", 2.15);
  keyLight.position.set(4.5, 6.5, 7.0);
  keyLight.castShadow = false;
  scene.add(keyLight);

  const skyFill = new THREE.HemisphereLight("#dbe8f8", "#3a2e28", 0.78);
  scene.add(skyFill);

  const coralRim = new THREE.DirectionalLight("#e66a50", 1.35);
  coralRim.position.set(-5.0, 3.5, -5.5);
  coralRim.castShadow = false;
  scene.add(coralRim);

  return {
    dispose() {
      scene.environment = null;
      scene.remove(keyLight, skyFill, coralRim);
      keyLight.dispose();
      skyFill.dispose();
      coralRim.dispose();
      envTarget.dispose();
      pmremGenerator.dispose();
    },
  };
}
