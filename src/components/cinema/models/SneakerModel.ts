import * as THREE from "three";
import type { SculptedAsset } from "./types";

function createSuedeTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#d9ccb9";
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 9000; i += 1) {
      const x = (i * 73) % size;
      const y = ((i * 137) + Math.floor(i / size) * 19) % size;
      const shade = i % 3 === 0 ? "rgba(182, 164, 140, 0.24)" : i % 3 === 1 ? "rgba(238, 229, 214, 0.22)" : "rgba(155, 138, 116, 0.16)";
      ctx.fillStyle = shade;
      ctx.fillRect(x, y, 2, 1);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createMeshWeaveTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#ece6dc";
    ctx.fillRect(0, 0, size, size);

    const step = 12;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const offset = (y / step) % 2 === 0 ? 0 : step / 2;
        ctx.fillStyle = "#cfc6b8";
        ctx.beginPath();
        ctx.arc((x + offset) % size, y + step / 2, 2.4, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = "rgba(255, 252, 246, 0.65)";
        ctx.beginPath();
        ctx.arc((x + offset + 2) % size, y + 2, 1.4, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(5, 4);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createRubberSpeckleTexture(): THREE.CanvasTexture {
  const size = 256;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#f3ede3";
    ctx.fillRect(0, 0, size, size);

    for (let i = 0; i < 650; i += 1) {
      const x = (i * 89) % size;
      const y = (i * 53) % size;
      ctx.fillStyle = i % 2 === 0 ? "rgba(186, 174, 158, 0.25)" : "rgba(255, 255, 255, 0.4)";
      ctx.fillRect(x, y, 2, 2);
    }
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

function createSoleShape(scaleX = 1, scaleZ = 1): THREE.Shape {
  const shape = new THREE.Shape();
  shape.moveTo(-0.52 * scaleX, 0.0);
  shape.bezierCurveTo(-0.53 * scaleX, 0.14 * scaleZ, -0.34 * scaleX, 0.19 * scaleZ, -0.14 * scaleX, 0.16 * scaleZ);
  shape.bezierCurveTo(0.02 * scaleX, 0.13 * scaleZ, 0.18 * scaleX, 0.21 * scaleZ, 0.36 * scaleX, 0.19 * scaleZ);
  shape.bezierCurveTo(0.54 * scaleX, 0.17 * scaleZ, 0.59 * scaleX, 0.05 * scaleZ, 0.58 * scaleX, -0.01 * scaleZ);
  shape.bezierCurveTo(0.57 * scaleX, -0.10 * scaleZ, 0.44 * scaleX, -0.18 * scaleZ, 0.26 * scaleX, -0.19 * scaleZ);
  shape.bezierCurveTo(0.08 * scaleX, -0.20 * scaleZ, -0.08 * scaleX, -0.15 * scaleZ, -0.24 * scaleX, -0.16 * scaleZ);
  shape.bezierCurveTo(-0.42 * scaleX, -0.17 * scaleZ, -0.52 * scaleX, -0.12 * scaleZ, -0.52 * scaleX, 0.0);
  return shape;
}

export function createSneakerModel(): SculptedAsset {
  const root = new THREE.Group();
  root.name = "SneakerModel";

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

  const suedeTex = createSuedeTexture();
  const meshTex = createMeshWeaveTexture();
  const rubberTex = createRubberSpeckleTexture();
  textures.push(suedeTex, meshTex, rubberTex);

  const gumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xa67247,
      roughness: 0.78,
      metalness: 0.04,
    }),
  );

  const midsoleMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: rubberTex,
      roughness: 0.64,
      metalness: 0.04,
    }),
  );

  const suedeMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: suedeTex,
      roughness: 0.92,
      metalness: 0.02,
    }),
  );

  const suedeTrimMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: suedeTex,
      color: 0xc9b9a3,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );

  const meshMat = trackMat(
    new THREE.MeshStandardMaterial({
      map: meshTex,
      bumpMap: meshTex,
      bumpScale: 0.008,
      roughness: 0.78,
      metalness: 0.03,
    }),
  );

  const collarMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe6dfd3,
      roughness: 0.86,
      metalness: 0.02,
    }),
  );

  const linerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x3a322d,
      roughness: 0.9,
      metalness: 0.02,
    }),
  );

  const laceMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7f3ec,
      roughness: 0.72,
      metalness: 0.02,
    }),
  );

  const coralAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9654c,
      roughness: 0.44,
      metalness: 0.08,
    }),
  );

  const brassEyeletMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc5a267,
      roughness: 0.28,
      metalness: 0.85,
    }),
  );

  // 1. Gum Rubber Outsole
  const outsoleShape = createSoleShape(1.01, 1.01);
  const outsoleGeo = trackGeo(
    new THREE.ExtrudeGeometry(outsoleShape, {
      depth: 0.032,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 24,
    }),
  );
  outsoleGeo.rotateX(Math.PI / 2);
  const outsoleMesh = new THREE.Mesh(outsoleGeo, gumMat);
  outsoleMesh.position.y = -0.185;
  outsoleMesh.castShadow = true;
  outsoleMesh.receiveShadow = true;
  floatGroup.add(outsoleMesh);

  // 2. Sculpted Two-Tone Midsole (ivory cream)
  const midsoleShape = createSoleShape(1.0, 1.0);
  const midsoleGeo = trackGeo(
    new THREE.ExtrudeGeometry(midsoleShape, {
      depth: 0.082,
      bevelEnabled: true,
      bevelThickness: 0.016,
      bevelSize: 0.012,
      bevelSegments: 3,
      curveSegments: 24,
    }),
  );
  midsoleGeo.rotateX(Math.PI / 2);
  const midsoleMesh = new THREE.Mesh(midsoleGeo, midsoleMat);
  midsoleMesh.position.y = -0.095;
  midsoleMesh.castShadow = true;
  midsoleMesh.receiveShadow = true;
  floatGroup.add(midsoleMesh);

  // Heel wedge boost layer
  const heelWedgeShape = new THREE.Shape();
  heelWedgeShape.moveTo(-0.52, 0.0);
  heelWedgeShape.bezierCurveTo(-0.52, 0.14, -0.32, 0.18, -0.06, 0.15);
  heelWedgeShape.lineTo(-0.06, -0.15);
  heelWedgeShape.bezierCurveTo(-0.32, -0.17, -0.52, -0.12, -0.52, 0.0);
  const heelWedgeGeo = trackGeo(
    new THREE.ExtrudeGeometry(heelWedgeShape, {
      depth: 0.028,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
      curveSegments: 16,
    }),
  );
  heelWedgeGeo.rotateX(Math.PI / 2);
  const heelWedgeMesh = new THREE.Mesh(heelWedgeGeo, midsoleMat);
  heelWedgeMesh.position.y = -0.068;
  heelWedgeMesh.castShadow = true;
  heelWedgeMesh.receiveShadow = true;
  floatGroup.add(heelWedgeMesh);

  // 3. Mesh Upper Vamp & Quarter Body
  const upperGeo = trackGeo(new THREE.SphereGeometry(0.24, 32, 24));
  upperGeo.scale(2.12, 0.72, 0.72);
  const upperMesh = new THREE.Mesh(upperGeo, meshMat);
  upperMesh.position.set(0.03, 0.02, 0);
  upperMesh.castShadow = true;
  upperMesh.receiveShadow = true;
  floatGroup.add(upperMesh);

  // Rear ankle quarter structure
  const quarterGeo = trackGeo(new THREE.CylinderGeometry(0.155, 0.175, 0.24, 24, 1, false));
  quarterGeo.scale(1.45, 1, 0.96);
  const quarterMesh = new THREE.Mesh(quarterGeo, meshMat);
  quarterMesh.position.set(-0.23, 0.09, 0);
  quarterMesh.castShadow = true;
  quarterMesh.receiveShadow = true;
  floatGroup.add(quarterMesh);

  // Dark interior ankle cavity
  const cavityGeo = trackGeo(new THREE.CylinderGeometry(0.118, 0.11, 0.18, 20));
  cavityGeo.scale(1.38, 1, 0.88);
  const cavityMesh = new THREE.Mesh(cavityGeo, linerMat);
  cavityMesh.position.set(-0.22, 0.135, 0);
  floatGroup.add(cavityMesh);

  // 4. Layered Suede Toe Cap
  const toeCapGeo = trackGeo(
    new THREE.SphereGeometry(0.19, 28, 18, -Math.PI * 0.48, Math.PI * 0.96, 0, Math.PI * 0.56),
  );
  toeCapGeo.rotateZ(-Math.PI / 2);
  toeCapGeo.scale(1.35, 0.68, 0.92);
  const toeCapMesh = new THREE.Mesh(toeCapGeo, suedeMat);
  toeCapMesh.position.set(0.32, -0.02, 0);
  toeCapMesh.castShadow = true;
  toeCapMesh.receiveShadow = true;
  floatGroup.add(toeCapMesh);

  // Mudguard perimeter strip
  const mudguardCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.08, -0.075, 0.168),
    new THREE.Vector3(0.35, -0.075, 0.162),
    new THREE.Vector3(0.545, -0.072, 0.0),
    new THREE.Vector3(0.35, -0.075, -0.162),
    new THREE.Vector3(0.08, -0.075, -0.168),
  ]);
  const mudguardGeo = trackGeo(new THREE.TubeGeometry(mudguardCurve, 32, 0.024, 10, false));
  const mudguardMesh = new THREE.Mesh(mudguardGeo, suedeTrimMat);
  mudguardMesh.castShadow = true;
  floatGroup.add(mudguardMesh);

  // 5. Layered Suede Heel Counter
  const heelCounterGeo = trackGeo(
    new THREE.CylinderGeometry(0.18, 0.192, 0.18, 24, 1, false, Math.PI * 0.58, Math.PI * 0.84),
  );
  heelCounterGeo.scale(1.38, 1, 0.92);
  const heelCounterMesh = new THREE.Mesh(heelCounterGeo, suedeMat);
  heelCounterMesh.position.set(-0.27, 0.01, 0);
  heelCounterMesh.castShadow = true;
  heelCounterMesh.receiveShadow = true;
  floatGroup.add(heelCounterMesh);

  // Subtle Coral Heel Tab Accent
  const heelTabGeo = trackGeo(new THREE.BoxGeometry(0.042, 0.09, 0.068));
  const heelTabMesh = new THREE.Mesh(heelTabGeo, coralAccentMat);
  heelTabMesh.position.set(-0.465, 0.165, 0);
  heelTabMesh.rotation.z = 0.24;
  heelTabMesh.castShadow = true;
  floatGroup.add(heelTabMesh);

  const heelLoopGeo = trackGeo(new THREE.TorusGeometry(0.022, 0.008, 8, 16, Math.PI));
  const heelLoopMesh = new THREE.Mesh(heelLoopGeo, coralAccentMat);
  heelLoopMesh.position.set(-0.478, 0.21, 0);
  heelLoopMesh.rotation.y = Math.PI / 2;
  heelLoopMesh.rotation.x = 0.22;
  floatGroup.add(heelLoopMesh);

  // 6. Padded Collar
  const collarCurve = new THREE.CatmullRomCurve3(
    [
      new THREE.Vector3(-0.07, 0.165, 0.115),
      new THREE.Vector3(-0.25, 0.205, 0.135),
      new THREE.Vector3(-0.43, 0.215, 0.065),
      new THREE.Vector3(-0.46, 0.218, 0.0),
      new THREE.Vector3(-0.43, 0.215, -0.065),
      new THREE.Vector3(-0.25, 0.205, -0.135),
      new THREE.Vector3(-0.07, 0.165, -0.115),
    ],
    false,
  );
  const collarGeo = trackGeo(new THREE.TubeGeometry(collarCurve, 36, 0.036, 12, false));
  const collarMesh = new THREE.Mesh(collarGeo, collarMat);
  collarMesh.castShadow = true;
  floatGroup.add(collarMesh);

  // 7. Tongue + Coral Tongue Label
  const tongueShape = new THREE.Shape();
  tongueShape.moveTo(-0.065, 0);
  tongueShape.lineTo(0.065, 0);
  tongueShape.quadraticCurveTo(0.075, 0.2, 0.055, 0.25);
  tongueShape.quadraticCurveTo(0, 0.28, -0.055, 0.25);
  tongueShape.quadraticCurveTo(-0.075, 0.2, -0.065, 0);

  const tongueGeo = trackGeo(
    new THREE.ExtrudeGeometry(tongueShape, {
      depth: 0.022,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.006,
      bevelSegments: 2,
    }),
  );
  const tongueMesh = new THREE.Mesh(tongueGeo, collarMat);
  tongueMesh.position.set(0.11, 0.085, 0);
  tongueMesh.rotation.y = Math.PI / 2;
  tongueMesh.rotation.x = -0.68;
  tongueMesh.castShadow = true;
  floatGroup.add(tongueMesh);

  const tongueBadgeGeo = trackGeo(new THREE.BoxGeometry(0.012, 0.036, 0.056));
  const tongueBadgeMesh = new THREE.Mesh(tongueBadgeGeo, coralAccentMat);
  tongueBadgeMesh.position.set(-0.062, 0.258, 0);
  tongueBadgeMesh.rotation.z = 0.68;
  floatGroup.add(tongueBadgeMesh);

  // 8. Suede Eyestay Panels + Eyelets + Angled Criss-Cross Laces
  for (const side of [-1, 1]) {
    const eyestayGeo = trackGeo(new THREE.BoxGeometry(0.28, 0.024, 0.056));
    const eyestayMesh = new THREE.Mesh(eyestayGeo, suedeTrimMat);
    eyestayMesh.position.set(0.07, 0.135, side * 0.092);
    eyestayMesh.rotation.z = -0.34;
    eyestayMesh.rotation.y = side * -0.14;
    eyestayMesh.castShadow = true;
    floatGroup.add(eyestayMesh);
  }

  const laceRows = 5;
  const eyeletGeo = trackGeo(new THREE.TorusGeometry(0.011, 0.0035, 8, 12));
  for (let i = 0; i < laceRows; i += 1) {
    const t = i / (laceRows - 1);
    const x = 0.18 - t * 0.21;
    const y = 0.105 + t * 0.085;
    const zSpan = 0.075 + t * 0.016;

    for (const side of [-1, 1]) {
      const eyelet = new THREE.Mesh(eyeletGeo, brassEyeletMat);
      eyelet.position.set(x, y + 0.008, side * zSpan);
      eyelet.rotation.x = Math.PI / 2;
      floatGroup.add(eyelet);
    }

    // Criss-cross lace loop
    const laceCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(x, y + 0.012, -zSpan),
      new THREE.Vector3(x - 0.012, y + 0.024, 0),
      new THREE.Vector3(x - 0.026, y + 0.018, zSpan),
    ]);
    const laceGeo = trackGeo(new THREE.TubeGeometry(laceCurve, 12, 0.0085, 8, false));
    const laceMesh = new THREE.Mesh(laceGeo, laceMat);
    laceMesh.castShadow = true;
    floatGroup.add(laceMesh);

    if (i < laceRows - 1) {
      const nextX = 0.18 - ((i + 1) / (laceRows - 1)) * 0.21;
      const nextY = 0.105 + ((i + 1) / (laceRows - 1)) * 0.085;
      const nextZ = 0.075 + ((i + 1) / (laceRows - 1)) * 0.016;

      const crossCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(x, y + 0.012, zSpan),
        new THREE.Vector3((x + nextX) * 0.5, (y + nextY) * 0.5 + 0.024, 0),
        new THREE.Vector3(nextX, nextY + 0.012, -nextZ),
      ]);
      const crossGeo = trackGeo(new THREE.TubeGeometry(crossCurve, 12, 0.008, 8, false));
      const crossMesh = new THREE.Mesh(crossGeo, laceMat);
      crossMesh.castShadow = true;
      floatGroup.add(crossMesh);
    }
  }

  // Slight editorial 3/4 tilt
  floatGroup.rotation.set(0.08, -0.35, 0.04);

  return {
    group: root,
    update(elapsed: number, scrollProgress: number) {
      const levitate = Math.sin(elapsed * 1.35) * 0.036;
      const microPitch = Math.sin(elapsed * 0.95) * 0.028;
      const microYaw = Math.sin(elapsed * 0.65) * 0.07;
      floatGroup.position.y = levitate;
      floatGroup.rotation.x = 0.08 + microPitch;
      floatGroup.rotation.y = -0.35 + microYaw + scrollProgress * 0.25;
      floatGroup.rotation.z = 0.04 + Math.cos(elapsed * 0.8) * 0.02;
    },
    dispose() {
      for (const geo of geometries) geo.dispose();
      for (const mat of materials) mat.dispose();
      for (const tex of textures) tex.dispose();
    },
  };
}
