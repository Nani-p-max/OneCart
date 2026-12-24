import type * as THREE from "three";

export interface SculptedAsset {
  group: THREE.Group;
  update?: (elapsed: number, scrollProgress: number) => void;
  dispose: () => void;
}

export interface CollectorBoxAsset extends SculptedAsset {
  setLidOpen: (openAmount: number) => void;
}
