import * as THREE from "three";
import { GLTFLoader, type GLTF } from "three/examples/jsm/loaders/GLTFLoader.js";
import { disposeObject3D, optimizeMaterial, optimizePbrScene } from "./pbrOptimizer";

export type PbrProductKey = "sneaker" | "watch" | "sunglasses" | "chair" | "lamp";

export interface LoadedPbrModel {
  key: PbrProductKey;
  root: THREE.Group;
  variants: string[];
  applyVariant?: (variantName: string) => void;
  dispose: () => void;
}

interface KhrVariantDef {
  name?: string;
}

interface KhrVariantMapping {
  variants: number[];
  material: number;
}

interface KhrMeshExtensions {
  KHR_materials_variants?: {
    mappings?: KhrVariantMapping[];
  };
}

interface GltfJsonWithVariants {
  extensions?: {
    KHR_materials_variants?: {
      variants?: KhrVariantDef[];
    };
  };
}

function normalizeSceneToUnitBox(scene: THREE.Object3D): THREE.Group {
  const root = new THREE.Group();

  const initialBox = new THREE.Box3().setFromObject(scene);
  const size = new THREE.Vector3();
  initialBox.getSize(size);

  const maxDim = Math.max(size.x, size.y, size.z, 0.0001);
  const scale = 1.0 / maxDim;
  scene.scale.multiplyScalar(scale);

  const scaledBox = new THREE.Box3().setFromObject(scene);
  const center = new THREE.Vector3();
  scaledBox.getCenter(center);
  scene.position.sub(center);

  root.add(scene);
  return root;
}

function extractVariantNames(gltf: GLTF): string[] {
  const json = gltf.parser?.json as GltfJsonWithVariants | undefined;
  const rawVariants = json?.extensions?.KHR_materials_variants?.variants;
  if (!Array.isArray(rawVariants)) return [];

  return rawVariants
    .map((v, idx) => (typeof v?.name === "string" && v.name.trim() ? v.name : `variant-${idx}`))
    .filter((name) => name.length > 0);
}

/**
 * Loads a Khronos PBR `.glb` model from `/models/${key}.glb`, normalizes its
 * bounding box to unit size 1.0 centered at (0, 0, 0), applies 60 FPS PBR
 * optimizations, and wires up `KHR_materials_variants` when present.
 */
export function loadPbrModel(
  key: PbrProductKey,
  onProgress?: (pct: number) => void
): Promise<LoadedPbrModel> {
  const loader = new GLTFLoader();
  const url = `/models/${key}.glb`;

  return new Promise<LoadedPbrModel>((resolve, reject) => {
    loader.load(
      url,
      (gltf) => {
        optimizePbrScene(gltf.scene);
        const root = normalizeSceneToUnitBox(gltf.scene);
        const variants = extractVariantNames(gltf);

        let isDisposed = false;
        const cachedMaterials = new Set<THREE.Material>();
        const originalMaterials = new Map<THREE.Mesh, THREE.Material | THREE.Material[]>();

        if (variants.length > 0) {
          root.traverse((obj) => {
            if (obj instanceof THREE.Mesh && obj.material) {
              originalMaterials.set(obj, obj.material);
            }
          });
        }

        const applyVariant =
          variants.length > 0
            ? (variantName: string) => {
                if (isDisposed) return;

                let variantIndex = variants.indexOf(variantName);
                if (variantIndex === -1) {
                  const targetLower = variantName.toLowerCase();
                  variantIndex = variants.findIndex((v) => v.toLowerCase() === targetLower);
                }
                if (variantIndex === -1) return;

                root.traverse((obj) => {
                  if (!(obj instanceof THREE.Mesh)) return;

                  const extensions = obj.userData?.gltfExtensions as
                    | KhrMeshExtensions
                    | undefined;
                  const mappings = extensions?.KHR_materials_variants?.mappings;
                  if (!Array.isArray(mappings) || mappings.length === 0) return;

                  const match = mappings.find(
                    (m) => Array.isArray(m.variants) && m.variants.includes(variantIndex)
                  );

                  if (!match) {
                    const orig = originalMaterials.get(obj);
                    if (orig) obj.material = orig;
                    return;
                  }

                  void gltf.parser
                    .getDependency("material", match.material)
                    .then((resolved: unknown) => {
                      if (isDisposed) return;
                      if (!(resolved instanceof THREE.Material)) return;
                      optimizeMaterial(resolved);
                      cachedMaterials.add(resolved);
                      obj.material = resolved;
                    })
                    .catch(() => {
                      // Ignore dependency resolution errors after disposal or missing index
                    });
                });
              }
            : undefined;

        const dispose = () => {
          if (isDisposed) return;
          isDisposed = true;
          disposeObject3D(root, cachedMaterials);
          cachedMaterials.clear();
          originalMaterials.clear();
        };

        onProgress?.(100);

        resolve({
          key,
          root,
          variants,
          applyVariant,
          dispose,
        });
      },
      (event) => {
        if (!onProgress) return;
        if (event.lengthComputable && event.total > 0) {
          const pct = Math.min(99, Math.max(0, Math.round((event.loaded / event.total) * 100)));
          onProgress(pct);
        }
      },
      (error) => {
        reject(error instanceof Error ? error : new Error(`Failed to load ${url}`));
      }
    );
  });
}
