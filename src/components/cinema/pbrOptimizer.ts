import * as THREE from "three";

const TEXTURE_MAP_KEYS = [
  "map",
  "normalMap",
  "roughnessMap",
  "metalnessMap",
  "aoMap",
  "emissiveMap",
  "sheenColorMap",
  "sheenRoughnessMap",
  "clearcoatMap",
  "iridescenceMap",
  "specularMap",
  "bumpMap",
] as const;

type TextureMapKey = (typeof TEXTURE_MAP_KEYS)[number];
type MaterialWithTextureMaps = THREE.Material & Partial<Record<TextureMapKey, THREE.Texture | null>>;

/**
 * Applies 60 FPS PBR material optimizations in-place.
 * Eliminates Three.js's expensive second full-scene transmission render pass
 * while preserving glossy clearcoat highlights and environment reflections.
 */
export function optimizeMaterial(material: THREE.Material): void {
  if (
    material instanceof THREE.MeshPhysicalMaterial ||
    material instanceof THREE.MeshStandardMaterial
  ) {
    material.envMapIntensity = 1.05;
  }

  if (material instanceof THREE.MeshPhysicalMaterial && material.transmission > 0) {
    material.transmission = 0;
    material.thickness = 0;
    material.transparent = true;
    material.opacity = Math.min(material.opacity || 1, 0.88);
    material.clearcoat = 1.0;
    material.clearcoatRoughness = 0.06;
    material.needsUpdate = true;
  }
}

/**
 * Traverses an Object3D hierarchy and configures every Mesh for 60 FPS
 * shadowless rendering and optimized PBR materials.
 */
export function optimizePbrScene(root: THREE.Object3D): void {
  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;

    obj.castShadow = false;
    obj.receiveShadow = false;
    obj.frustumCulled = false;

    if (Array.isArray(obj.material)) {
      for (const mat of obj.material) {
        optimizeMaterial(mat);
      }
    } else if (obj.material) {
      optimizeMaterial(obj.material);
    }
  });
}

function disposeMaterialAndTextures(
  material: THREE.Material,
  disposedTextures: Set<THREE.Texture>,
  disposedMaterials: Set<THREE.Material>
): void {
  if (disposedMaterials.has(material)) return;
  disposedMaterials.add(material);

  const matWithMaps = material as MaterialWithTextureMaps;
  for (const key of TEXTURE_MAP_KEYS) {
    const tex = matWithMaps[key];
    if (tex instanceof THREE.Texture && !disposedTextures.has(tex)) {
      disposedTextures.add(tex);
      tex.dispose();
    }
  }

  material.dispose();
}

/**
 * Disposes all geometries, materials, and PBR texture maps under `root`.
 * Optionally disposes any extra off-mesh materials (e.g. swapped variants).
 */
export function disposeObject3D(
  root: THREE.Object3D,
  extraMaterials?: Iterable<THREE.Material>
): void {
  const disposedGeometries = new Set<THREE.BufferGeometry>();
  const disposedMaterials = new Set<THREE.Material>();
  const disposedTextures = new Set<THREE.Texture>();

  root.traverse((obj) => {
    if (!(obj instanceof THREE.Mesh)) return;

    if (obj.geometry && !disposedGeometries.has(obj.geometry)) {
      disposedGeometries.add(obj.geometry);
      obj.geometry.dispose();
    }

    if (Array.isArray(obj.material)) {
      for (const mat of obj.material) {
        if (mat) {
          disposeMaterialAndTextures(mat, disposedTextures, disposedMaterials);
        }
      }
    } else if (obj.material) {
      disposeMaterialAndTextures(obj.material, disposedTextures, disposedMaterials);
    }
  });

  if (extraMaterials) {
    for (const mat of extraMaterials) {
      disposeMaterialAndTextures(mat, disposedTextures, disposedMaterials);
    }
  }
}
