import * as THREE from "three";

export interface CameraRig {
  sample: (
    progress: number,
    outPosition: THREE.Vector3,
    outLookAt: THREE.Vector3,
  ) => void;
}

/**
 * 6-Act Catmull-Rom camera position & lookAt rig spanning progress 0..1:
 * - Act 1 (0.00-0.18): Hero summit pedestal 3/4 framing of CollectorBox
 * - Act 2 (0.18-0.36): Low glide over reflective twilight horizon past Sneaker & Fragrance
 * - Act 3 (0.36-0.54): Travertine stepping stones past DeskLamp & Watch toward convergence arcs
 * - Act 4 (0.54-0.72): Soft pull-back into warm atelier backdrop behind LandingBoxGallery
 * - Act 5 (0.72-0.88): Golden-hour open CollectorBox with 6-object orbiting crown
 * - Act 6 (0.88-1.00): Symmetrical monumental close-up on ribbon-tied CollectorBox
 */
export function createCameraRig(): CameraRig {
  const positionWaypoints = [
    new THREE.Vector3(2.85, 2.05, 5.15), // 0.00: Act 1 Hero 3/4 summit
    new THREE.Vector3(1.65, 1.45, 2.45), // 0.14: Act 1 -> 2 descent
    new THREE.Vector3(-2.15, 0.95, -5.6), // 0.24: Act 2 low glide left
    new THREE.Vector3(1.75, 1.05, -11.2), // 0.34: Act 2 low glide right
    new THREE.Vector3(-1.55, 1.45, -17.6), // 0.43: Act 3 stepping stones
    new THREE.Vector3(0.85, 1.85, -23.2), // 0.52: Act 3 convergence arcs
    new THREE.Vector3(0.0, 3.45, -27.8), // 0.62: Act 4 warm atelier pull-back
    new THREE.Vector3(0.0, 3.05, -31.8), // 0.70: Act 4 -> 5 approach
    new THREE.Vector3(0.0, 2.32, -34.1), // 0.78: Act 5 crown framing
    new THREE.Vector3(0.35, 2.1, -34.7), // 0.85: Act 5 golden-hour orbit angle
    new THREE.Vector3(0.0, 1.62, -36.55), // 0.93: Act 6 symmetrical approach
    new THREE.Vector3(0.0, 1.42, -37.25), // 1.00: Act 6 monumental close-up
  ];

  const lookAtWaypoints = [
    new THREE.Vector3(-0.22, 0.38, 0.0), // 0.00: Frames CollectorBox upper-right, leaves bottom-left clear
    new THREE.Vector3(0.0, 0.32, -2.8), // 0.14
    new THREE.Vector3(0.15, 0.58, -10.4), // 0.24: Sneaker & Fragrance over horizon
    new THREE.Vector3(0.0, 0.68, -15.8), // 0.34
    new THREE.Vector3(0.1, 0.92, -22.2), // 0.43: DeskLamp & Watch
    new THREE.Vector3(0.0, 1.12, -28.0), // 0.52: Convergence arcs
    new THREE.Vector3(0.0, 1.4, -34.2), // 0.62: Soft atelier backdrop
    new THREE.Vector3(0.0, 1.55, -38.0), // 0.70
    new THREE.Vector3(0.0, 1.42, -40.0), // 0.78: Open CollectorBox & crown
    new THREE.Vector3(0.0, 1.38, -40.0), // 0.85
    new THREE.Vector3(0.0, 1.06, -40.0), // 0.93: Ribbon-tied CollectorBox
    new THREE.Vector3(0.0, 0.98, -40.0), // 1.00
  ];

  const positionCurve = new THREE.CatmullRomCurve3(
    positionWaypoints,
    false,
    "centripetal",
    0.5,
  );
  const lookAtCurve = new THREE.CatmullRomCurve3(
    lookAtWaypoints,
    false,
    "centripetal",
    0.5,
  );

  return {
    sample(progress, outPosition, outLookAt) {
      const t = THREE.MathUtils.clamp(progress, 0, 1);
      positionCurve.getPointAt(t, outPosition);
      lookAtCurve.getPointAt(t, outLookAt);
    },
  };
}
