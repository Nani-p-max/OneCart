import * as THREE from "three";

export interface CameraRig {
  sample: (
    progress: number,
    outPosition: THREE.Vector3,
    outLookAt: THREE.Vector3,
    aspect?: number,
  ) => void;
}

/**
 * 6-Act Catmull-Rom camera position & lookAt rig spanning progress 0..1:
 * - Act 1 (0.00-0.18): Hero summit pedestal 3/4 framing (box right-of-center desktop, upper-half mobile)
 * - Act 2 (0.18-0.36): Climbs high above Act 1 box (y >= 2.9) then glides low over twilight horizon
 * - Act 3 (0.36-0.54): Travertine stepping stones past DeskLamp & Watch toward convergence arcs
 * - Act 4 (0.54-0.72): Steers cleanly into calm studio dusk/mist away from 3D props behind LandingBoxGallery
 * - Act 5 (0.72-0.88): Golden-hour open CollectorBox + 6-object crown framed on right half (x > 0 in view)
 * - Act 6 (0.88-1.00): Symmetrical monumental close-up with closed ribbon box in upper third
 */
export function createCameraRig(): CameraRig {
  const positionWaypoints = [
    new THREE.Vector3(2.95, 2.05, 5.25), // 0.00: Act 1 Hero 3/4 summit
    new THREE.Vector3(1.85, 3.05, 1.85), // 0.14: Act 1 -> 2 high clearance above box (y >= 2.8)
    new THREE.Vector3(-2.1, 1.08, -5.8), // 0.24: Act 2 low glide left
    new THREE.Vector3(1.75, 1.15, -11.4), // 0.34: Act 2 low glide right
    new THREE.Vector3(-1.5, 1.55, -17.6), // 0.43: Act 3 stepping stones
    new THREE.Vector3(0.85, 2.05, -23.2), // 0.52: Act 3 convergence arcs
    new THREE.Vector3(0.0, 5.2, -30.5), // 0.62: Act 4 calm high studio mist (clear of props)
    new THREE.Vector3(0.0, 4.6, -33.2), // 0.70: Act 4 -> 5 transition
    new THREE.Vector3(-1.15, 2.35, -33.6), // 0.78: Act 5 crown framed on right half
    new THREE.Vector3(-0.95, 2.15, -34.2), // 0.85: Act 5 golden-hour orbit angle
    new THREE.Vector3(0.0, 1.52, -36.05), // 0.93: Act 6 symmetrical approach
    new THREE.Vector3(0.0, 1.45, -36.2), // 1.00: Act 6 upper-third monumental close-up
  ];

  const lookAtWaypoints = [
    new THREE.Vector3(-0.48, 0.36, 0.0), // 0.00: Offset box right-of-center for bottom-left headline
    new THREE.Vector3(0.0, 1.25, -3.2), // 0.14: High clearance arc
    new THREE.Vector3(0.15, 0.6, -10.4), // 0.24: Sneaker & Fragrance over horizon
    new THREE.Vector3(0.0, 0.72, -15.8), // 0.34
    new THREE.Vector3(0.1, 0.95, -22.2), // 0.43: DeskLamp & Watch
    new THREE.Vector3(0.0, 1.18, -28.0), // 0.52: Convergence arcs
    new THREE.Vector3(0.0, 4.6, -38.5), // 0.62: Calm mist horizon behind Act 4 boxes
    new THREE.Vector3(-0.6, 2.4, -39.2), // 0.70
    new THREE.Vector3(-1.35, 1.38, -40.0), // 0.78: Places crown on right half (x > 0 in view)
    new THREE.Vector3(-1.2, 1.34, -40.0), // 0.85
    new THREE.Vector3(0.0, 0.28, -40.0), // 0.93: Look slightly below box -> box sits in upper third
    new THREE.Vector3(0.0, 0.18, -40.0), // 1.00: Symmetrical upper-third finale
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
    sample(progress, outPosition, outLookAt, aspect = 1.6) {
      const t = THREE.MathUtils.clamp(progress, 0, 1);
      positionCurve.getPointAt(t, outPosition);
      lookAtCurve.getPointAt(t, outLookAt);

      // On narrow mobile screens (aspect < 0.85), shift Act 1 hero box into upper half
      // and reduce horizontal offset in Act 5 so nothing clips off-screen.
      if (aspect < 0.85) {
        const act1Weight = 1 - THREE.MathUtils.smoothstep(t, 0.06, 0.22);
        if (act1Weight > 0.001) {
          outPosition.z += 1.45 * act1Weight;
          outPosition.y += 0.35 * act1Weight;
          outLookAt.x = THREE.MathUtils.lerp(outLookAt.x, 0.22, act1Weight);
          outLookAt.y -= 0.52 * act1Weight;
        }

        const act5Weight =
          THREE.MathUtils.smoothstep(t, 0.7, 0.76) *
          (1 - THREE.MathUtils.smoothstep(t, 0.85, 0.91));
        if (act5Weight > 0.001) {
          outPosition.x *= 1 - 0.75 * act5Weight;
          outPosition.z += 1.6 * act5Weight;
          outLookAt.x *= 1 - 0.8 * act5Weight;
          outLookAt.y -= 0.45 * act5Weight;
        }
      }
    },
  };
}
