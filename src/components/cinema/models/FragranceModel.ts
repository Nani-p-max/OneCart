import * as THREE from "three";
import type { SculptedAsset } from "./types";

function createTurnedBrassTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#888888";
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y += 2) {
      ctx.fillStyle = y % 4 === 0 ? "#b8b8b8" : "#666666";
      ctx.globalAlpha = 0.22;
      ctx.fillRect(0, y, 256, 1);
    }
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

function createAtelierLabelTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#f5efe6";
    ctx.fillRect(0, 0, 512, 512);

    // Subtle cotton paper border
    ctx.strokeStyle = "#d9cfc2";
    ctx.lineWidth = 4;
    ctx.strokeRect(22, 22, 468, 468);

    // Coral hairline accent
    ctx.fillStyle = "#d96b4e";
    ctx.fillRect(186, 142, 140, 5);

    ctx.fillStyle = "#1f1d1b";
    ctx.textAlign = "center";
    ctx.font = "600 44px Georgia, serif";
    ctx.fillText("ONECART", 256, 238);

    ctx.fillStyle = "#6c645c";
    ctx.font = "500 22px Georgia, serif";
    ctx.fillText("ATELIER FLACON", 256, 294);

    ctx.fillStyle = "#8a7f74";
    ctx.font = "400 18px monospace";
    ctx.fillText("50 ML  EAU DE PARFUM", 256, 376);
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 4;
  return texture;
}

function createFacetedFlaconShape(halfW: number, halfD: number, chamfer: number): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-halfW + chamfer, -halfD);
  shape.lineTo(halfW - chamfer, -halfD);
  shape.lineTo(halfW, -halfD + chamfer);
  shape.lineTo(halfW, halfD - chamfer);
  shape.lineTo(halfW - chamfer, halfD);
  shape.lineTo(-halfW + chamfer, halfD);
  shape.lineTo(-halfW, halfD - chamfer);
  shape.lineTo(-halfW, -halfD + chamfer);
  shape.closePath();
  return shape;
}

export function createFragranceModel(): SculptedAsset {
  const group = new THREE.Group();
  group.name = "FragranceModel";

  const rig = new THREE.Group();
  group.add(rig);

  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(geo: T): T => {
    geometries.push(geo);
    return geo;
  };
  const trackMat = <T extends THREE.Material>(mat: T): T => {
    materials.push(mat);
    return mat;
  };
  const trackTex = <T extends THREE.Texture>(tex: T): T => {
    textures.push(tex);
    return tex;
  };

  const brassTex = trackTex(createTurnedBrassTexture());
  const labelTex = trackTex(createAtelierLabelTexture());

  const glassMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xfcf9f5,
      transmission: 0.92,
      ior: 1.5,
      roughness: 0.08,
      thickness: 0.65,
      attenuationColor: new THREE.Color(0xf6ebe0),
      attenuationDistance: 1.8,
      clearcoat: 0.85,
      clearcoatRoughness: 0.06,
      metalness: 0.0,
      envMapIntensity: 1.35,
    })
  );

  const liquidMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xd96e48,
      emissive: 0x3b1206,
      emissiveIntensity: 0.22,
      transmission: 0.55,
      ior: 1.36,
      roughness: 0.1,
      thickness: 0.45,
      attenuationColor: new THREE.Color(0xe87b52),
      attenuationDistance: 0.7,
    })
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd4a96a,
      metalness: 0.9,
      roughness: 0.24,
      roughnessMap: brassTex,
      bumpMap: brassTex,
      bumpScale: 0.003,
    })
  );

  const labelMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: labelTex,
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  const dipTubeMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xf5efe8,
      transmission: 0.65,
      ior: 1.45,
      roughness: 0.16,
      transparent: true,
      opacity: 0.7,
    })
  );

  // 1. Faceted heavy glass bottle body
  const outerShape = createFacetedFlaconShape(0.32, 0.19, 0.075);
  const bottleGeo = trackGeo(
    new THREE.ExtrudeGeometry(outerShape, {
      depth: 0.72,
      bevelEnabled: true,
      bevelThickness: 0.045,
      bevelSize: 0.038,
      bevelSegments: 3,
      curveSegments: 4,
    })
  );
  bottleGeo.rotateX(-Math.PI / 2);
  bottleGeo.center();

  const bottleMesh = new THREE.Mesh(bottleGeo, glassMat);
  bottleMesh.position.y = -0.08;
  bottleMesh.castShadow = true;
  bottleMesh.receiveShadow = true;
  rig.add(bottleMesh);

  // Heavy crystal glass base punt
  const baseShape = createFacetedFlaconShape(0.3, 0.175, 0.068);
  const baseGeo = trackGeo(
    new THREE.ExtrudeGeometry(baseShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
    })
  );
  baseGeo.rotateX(-Math.PI / 2);
  baseGeo.center();

  const baseMesh = new THREE.Mesh(baseGeo, glassMat);
  baseMesh.position.y = -0.5;
  baseMesh.castShadow = true;
  rig.add(baseMesh);

  // Faceted glass shoulder step
  const shoulderGeo = trackGeo(new THREE.CylinderGeometry(0.14, 0.24, 0.08, 8));
  const shoulderMesh = new THREE.Mesh(shoulderGeo, glassMat);
  shoulderMesh.position.y = 0.34;
  shoulderMesh.rotation.y = Math.PI / 8;
  rig.add(shoulderMesh);

  // 2. Warm amber-coral liquid core inside
  const liquidShape = createFacetedFlaconShape(0.25, 0.138, 0.055);
  const liquidGeo = trackGeo(
    new THREE.ExtrudeGeometry(liquidShape, {
      depth: 0.56,
      bevelEnabled: true,
      bevelThickness: 0.022,
      bevelSize: 0.018,
      bevelSegments: 2,
    })
  );
  liquidGeo.rotateX(-Math.PI / 2);
  liquidGeo.center();

  const liquidMesh = new THREE.Mesh(liquidGeo, liquidMat);
  liquidMesh.position.y = -0.11;
  rig.add(liquidMesh);

  // Internal glass dip tube
  const dipTubeCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0.36, 0),
    new THREE.Vector3(0.015, 0.08, 0.01),
    new THREE.Vector3(0.06, -0.34, 0.03),
  ]);
  const dipTubeGeo = trackGeo(new THREE.TubeGeometry(dipTubeCurve, 16, 0.01, 8, false));
  const dipTubeMesh = new THREE.Mesh(dipTubeGeo, dipTubeMat);
  rig.add(dipTubeMesh);

  // 3. Atomizer collar (stepped turned brass)
  const collarProfile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.125, 0),
    new THREE.Vector2(0.125, 0.04),
    new THREE.Vector2(0.108, 0.055),
    new THREE.Vector2(0.108, 0.1),
    new THREE.Vector2(0.065, 0.1),
    new THREE.Vector2(0.001, 0.1),
  ];
  const collarGeo = trackGeo(new THREE.LatheGeometry(collarProfile, 36));
  const collarMesh = new THREE.Mesh(collarGeo, brassMat);
  collarMesh.position.y = 0.37;
  collarMesh.castShadow = true;
  rig.add(collarMesh);

  // 4. Turned brushed-brass cylindrical cap
  const capProfile = [
    new THREE.Vector2(0.001, 0),
    new THREE.Vector2(0.132, 0),
    new THREE.Vector2(0.136, 0.018),
    new THREE.Vector2(0.136, 0.245),
    new THREE.Vector2(0.122, 0.268),
    new THREE.Vector2(0.001, 0.272),
  ];
  const capGeo = trackGeo(new THREE.LatheGeometry(capProfile, 40));
  const capMesh = new THREE.Mesh(capGeo, brassMat);
  capMesh.position.y = 0.43;
  capMesh.castShadow = true;
  capMesh.receiveShadow = true;
  rig.add(capMesh);

  // 5. Front cotton-paper atelier plaque
  const labelGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.42, 0.008));
  const labelMesh = new THREE.Mesh(labelGeo, labelMat);
  labelMesh.position.set(0, -0.07, 0.231);
  rig.add(labelMesh);

  return {
    group,
    update: (elapsed: number, scrollProgress: number) => {
      rig.position.y = Math.sin(elapsed * 0.95 + 1.2) * 0.024;
      rig.rotation.y = Math.sin(elapsed * 0.5) * 0.12 + scrollProgress * 0.4;
      rig.rotation.z = Math.cos(elapsed * 0.65) * 0.025;
    },
    dispose: () => {
      for (const geo of geometries) geo.dispose();
      for (const mat of materials) mat.dispose();
      for (const tex of textures) tex.dispose();
    },
  };
}
