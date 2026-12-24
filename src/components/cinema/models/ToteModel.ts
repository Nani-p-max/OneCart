import * as THREE from "three";
import type { SculptedAsset } from "./types";

function createCanvasTwillTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#ece3d5";
    ctx.fillRect(0, 0, size, size);

    ctx.strokeStyle = "rgba(188, 174, 154, 0.28)";
    ctx.lineWidth = 1.2;
    for (let i = -size; i < size * 2; i += 6) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i + size, size);
      ctx.stroke();
    }

    ctx.strokeStyle = "rgba(255, 251, 244, 0.35)";
    ctx.lineWidth = 1;
    for (let i = 0; i < size; i += 8) {
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createLeatherGrainTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#7a472b";
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 4800; i += 1) {
      const x = (i * 97) % size;
      const y = (i * 61 + Math.floor(i / size) * 23) % size;
      ctx.fillStyle = i % 2 === 0 ? "rgba(56, 30, 16, 0.22)" : "rgba(145, 92, 60, 0.18)";
      ctx.beginPath();
      ctx.arc(x, y, 1.3, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createTaperedBodyShape(bottomHalfW: number, topHalfW: number, height: number): THREE.Shape {
  const shape = new THREE.Shape();
  const r = 0.045;
  shape.moveTo(-bottomHalfW + r, 0);
  shape.lineTo(bottomHalfW - r, 0);
  shape.quadraticCurveTo(bottomHalfW, 0, bottomHalfW + 0.008, r);
  shape.lineTo(topHalfW, height);
  shape.lineTo(-topHalfW, height);
  shape.lineTo(-bottomHalfW - 0.008, r);
  shape.quadraticCurveTo(-bottomHalfW, 0, -bottomHalfW + r, 0);
  return shape;
}

export function createToteModel(): SculptedAsset {
  const root = new THREE.Group();
  root.name = "ToteModel";

  const floatGroup = new THREE.Group();
  root.add(floatGroup);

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

  const canvasTex = createCanvasTwillTexture();
  const leatherTex = createLeatherGrainTexture();
  textures.push(canvasTex, leatherTex);

  const canvasMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: canvasTex,
      bumpMap: canvasTex,
      bumpScale: 0.006,
      roughness: 0.88,
      metalness: 0.02,
    }),
  );

  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: leatherTex,
      bumpMap: leatherTex,
      bumpScale: 0.005,
      roughness: 0.56,
      metalness: 0.05,
    }),
  );

  const liningMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3b2c26,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc9a563,
      roughness: 0.24,
      metalness: 0.88,
    }),
  );

  const coralTagMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9654c,
      roughness: 0.5,
      metalness: 0.06,
    }),
  );

  // 1. Tapered Architectural Canvas Body
  const bodyShape = createTaperedBodyShape(0.29, 0.38, 0.56);
  const bodyGeo = trackGeo(
    new THREE.ExtrudeGeometry(bodyShape, {
      depth: 0.22,
      bevelEnabled: true,
      bevelThickness: 0.026,
      bevelSize: 0.02,
      bevelSegments: 4,
    }),
  );
  bodyGeo.translate(0, -0.34, -0.11);
  const bodyMesh = new THREE.Mesh(bodyGeo, canvasMat);
  bodyMesh.castShadow = true;
  bodyMesh.receiveShadow = true;
  floatGroup.add(bodyMesh);

  // Recessed interior cavity at top rim
  const cavityGeo = trackGeo(new THREE.BoxGeometry(0.68, 0.04, 0.19));
  const cavityMesh = new THREE.Mesh(cavityGeo, liningMat);
  cavityMesh.position.set(0, 0.215, 0);
  floatGroup.add(cavityMesh);

  // 2. Leather Base Boot & Protective Feet
  const baseBootShape = createTaperedBodyShape(0.296, 0.312, 0.115);
  const baseBootGeo = trackGeo(
    new THREE.ExtrudeGeometry(baseBootShape, {
      depth: 0.232,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.02,
      bevelSegments: 3,
    }),
  );
  baseBootGeo.translate(0, -0.345, -0.116);
  const baseBootMesh = new THREE.Mesh(baseBootGeo, leatherMat);
  baseBootMesh.castShadow = true;
  baseBootMesh.receiveShadow = true;
  floatGroup.add(baseBootMesh);

  const footGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.022, 0.016, 12));
  for (const fx of [-0.21, 0.21]) {
    for (const fz of [-0.085, 0.085]) {
      const foot = new THREE.Mesh(footGeo, brassMat);
      foot.position.set(fx, -0.372, fz);
      floatGroup.add(foot);
    }
  }

  // 3. Stitched Leather-Like Top Trim Band
  const rimBandGeo = trackGeo(new THREE.BoxGeometry(0.815, 0.052, 0.282));
  const rimBandMesh = new THREE.Mesh(rimBandGeo, leatherMat);
  rimBandMesh.position.set(0, 0.205, 0);
  rimBandMesh.castShadow = true;
  floatGroup.add(rimBandMesh);

  // 4. Vertical Leather Harness Straps (front & back)
  const strapAnchorGeo = trackGeo(new THREE.BoxGeometry(0.044, 0.48, 0.018));
  for (const zSide of [-1, 1]) {
    for (const xPos of [-0.175, 0.175]) {
      const strapAnchor = new THREE.Mesh(strapAnchorGeo, leatherMat);
      strapAnchor.position.set(xPos, -0.02, zSide * 0.138);
      strapAnchor.rotation.z = zSide === 1 ? (xPos > 0 ? -0.095 : 0.095) : xPos > 0 ? -0.095 : 0.095;
      strapAnchor.castShadow = true;
      floatGroup.add(strapAnchor);

      // Brass rivet at top of strap anchor
      const rivetGeo = trackGeo(new THREE.CylinderGeometry(0.011, 0.011, 0.012, 12));
      rivetGeo.rotateX(Math.PI / 2);
      const rivet = new THREE.Mesh(rivetGeo, brassMat);
      rivet.position.set(xPos * 1.06, 0.19, zSide * 0.148);
      floatGroup.add(rivet);
    }
  }

  // 5. Front Slip Pocket + Leather Piping + Coral Atelier Label
  const pocketShape = new THREE.Shape();
  pocketShape.moveTo(-0.16, 0);
  pocketShape.lineTo(0.16, 0);
  pocketShape.lineTo(0.175, 0.26);
  pocketShape.lineTo(-0.175, 0.26);
  pocketShape.closePath();

  const pocketGeo = trackGeo(
    new THREE.ExtrudeGeometry(pocketShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    }),
  );
  const pocketMesh = new THREE.Mesh(pocketGeo, canvasMat);
  pocketMesh.position.set(0, -0.22, 0.134);
  pocketMesh.castShadow = true;
  pocketMesh.receiveShadow = true;
  floatGroup.add(pocketMesh);

  const pocketPipingGeo = trackGeo(new THREE.BoxGeometry(0.36, 0.022, 0.032));
  const pocketPipingMesh = new THREE.Mesh(pocketPipingGeo, leatherMat);
  pocketPipingMesh.position.set(0, 0.042, 0.146);
  floatGroup.add(pocketPipingMesh);

  const coralTagGeo = trackGeo(new THREE.BoxGeometry(0.028, 0.046, 0.012));
  const coralTagMesh = new THREE.Mesh(coralTagGeo, coralTagMat);
  coralTagMesh.position.set(0.192, -0.02, 0.142);
  floatGroup.add(coralTagMesh);

  // 6. Twin Arched Shoulder Straps (TubeGeometry along CatmullRomCurve3)
  for (const zSide of [-1, 1]) {
    const zBase = zSide * 0.14;
    const zApex = zSide * 0.115;
    const handleCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.185, 0.19, zBase),
      new THREE.Vector3(-0.17, 0.41, zApex),
      new THREE.Vector3(-0.08, 0.54, zApex),
      new THREE.Vector3(0.0, 0.565, zApex),
      new THREE.Vector3(0.08, 0.54, zApex),
      new THREE.Vector3(0.17, 0.41, zApex),
      new THREE.Vector3(0.185, 0.19, zBase),
    ]);
    const handleGeo = trackGeo(new THREE.TubeGeometry(handleCurve, 36, 0.018, 12, false));
    const handleMesh = new THREE.Mesh(handleGeo, leatherMat);
    handleMesh.castShadow = true;
    floatGroup.add(handleMesh);
  }

  // 7. Brushed Brass Clasp Hardware (center top front rim)
  const claspTabGeo = trackGeo(new THREE.BoxGeometry(0.068, 0.095, 0.022));
  const claspTabMesh = new THREE.Mesh(claspTabGeo, leatherMat);
  claspTabMesh.position.set(0, 0.188, 0.148);
  floatGroup.add(claspTabMesh);

  const claspPlateGeo = trackGeo(new THREE.BoxGeometry(0.056, 0.044, 0.014));
  const claspPlateMesh = new THREE.Mesh(claspPlateGeo, brassMat);
  claspPlateMesh.position.set(0, 0.175, 0.16);
  floatGroup.add(claspPlateMesh);

  const turnLockGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.022, 14));
  turnLockGeo.rotateX(Math.PI / 2);
  const turnLockMesh = new THREE.Mesh(turnLockGeo, brassMat);
  turnLockMesh.position.set(0, 0.175, 0.17);
  floatGroup.add(turnLockMesh);

  const turnLockBarGeo = trackGeo(new THREE.BoxGeometry(0.036, 0.012, 0.012));
  const turnLockBarMesh = new THREE.Mesh(turnLockBarGeo, brassMat);
  turnLockBarMesh.position.set(0, 0.175, 0.182);
  turnLockBarMesh.rotation.z = 0.25;
  floatGroup.add(turnLockBarMesh);

  floatGroup.rotation.set(0.05, 0.28, 0);

  return {
    group: root,
    update(elapsed: number, scrollProgress: number) {
      const levitate = Math.sin(elapsed * 1.15 + 1.2) * 0.032;
      const microSway = Math.sin(elapsed * 0.72 + 0.5) * 0.06;
      const microTilt = Math.cos(elapsed * 0.88) * 0.022;
      floatGroup.position.y = levitate;
      floatGroup.rotation.y = 0.28 + microSway - scrollProgress * 0.22;
      floatGroup.rotation.z = microTilt;
    },
    dispose() {
      for (const geo of geometries) geo.dispose();
      for (const mat of materials) mat.dispose();
      for (const tex of textures) tex.dispose();
    },
  };
}
