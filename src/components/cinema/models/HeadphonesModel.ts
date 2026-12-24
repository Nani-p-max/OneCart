import * as THREE from "three";
import type { SculptedAsset } from "./types";

function createBrushedMetalTexture(baseHex: string, streakHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = baseHex;
    ctx.fillRect(0, 0, 256, 256);

    for (let y = 0; y < 256; y += 2) {
      const alpha = 0.04 + ((y * 17) % 11) * 0.008;
      ctx.fillStyle = streakHex;
      ctx.globalAlpha = alpha;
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

function createLeatherGrainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");

  if (ctx) {
    ctx.fillStyle = "#808080";
    ctx.fillRect(0, 0, 256, 256);

    for (let i = 0; i < 2400; i += 1) {
      const x = (i * 73) % 256;
      const y = (i * 137 + Math.floor(i / 256) * 29) % 256;
      const shade = i % 2 === 0 ? "#969696" : "#686868";
      ctx.fillStyle = shade;
      ctx.globalAlpha = 0.25;
      ctx.fillRect(x, y, 2, 2);
    }
    ctx.globalAlpha = 1;
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(3, 3);
  texture.colorSpace = THREE.NoColorSpace;
  return texture;
}

export function createHeadphonesModel(): SculptedAsset {
  const group = new THREE.Group();
  group.name = "HeadphonesModel";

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

  const brushedTex = trackTex(createBrushedMetalTexture("#999999", "#d4d4d4"));
  const leatherTex = trackTex(createLeatherGrainTexture());

  const anodizedAlumMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x353331,
      metalness: 0.86,
      roughness: 0.28,
      roughnessMap: brushedTex,
    })
  );

  const brushedSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc9c3ba,
      metalness: 0.92,
      roughness: 0.2,
      roughnessMap: brushedTex,
    })
  );

  const leatheretteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1c1a19,
      metalness: 0.08,
      roughness: 0.62,
      bumpMap: leatherTex,
      bumpScale: 0.006,
    })
  );

  const cushionMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x161413,
      metalness: 0.04,
      roughness: 0.78,
      bumpMap: leatherTex,
      bumpScale: 0.004,
    })
  );

  const coralAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd96b4e,
      metalness: 0.68,
      roughness: 0.26,
      roughnessMap: brushedTex,
    })
  );

  const driverMeshMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x262321,
      metalness: 0.16,
      roughness: 0.86,
    })
  );

  // 1. Sculpted outer headband arc (TubeGeometry along CatmullRomCurve3)
  const outerBandCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.46, 0.06, 0),
    new THREE.Vector3(-0.43, 0.34, 0),
    new THREE.Vector3(-0.24, 0.56, 0),
    new THREE.Vector3(0, 0.62, 0),
    new THREE.Vector3(0.24, 0.56, 0),
    new THREE.Vector3(0.43, 0.34, 0),
    new THREE.Vector3(0.46, 0.06, 0),
  ]);
  const outerBandGeo = trackGeo(new THREE.TubeGeometry(outerBandCurve, 56, 0.038, 16, false));
  const outerBandMesh = new THREE.Mesh(outerBandGeo, anodizedAlumMat);
  outerBandMesh.castShadow = true;
  outerBandMesh.receiveShadow = true;
  rig.add(outerBandMesh);

  // Padded leatherette crown cushion under the top arc
  const padCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-0.34, 0.41, 0),
    new THREE.Vector3(-0.21, 0.535, 0),
    new THREE.Vector3(0, 0.59, 0),
    new THREE.Vector3(0.21, 0.535, 0),
    new THREE.Vector3(0.34, 0.41, 0),
  ]);
  const padGeo = trackGeo(new THREE.TubeGeometry(padCurve, 40, 0.052, 18, false));
  const padMesh = new THREE.Mesh(padGeo, leatheretteMat);
  padMesh.scale.set(1, 0.88, 1.35);
  padMesh.castShadow = true;
  padMesh.receiveShadow = true;
  rig.add(padMesh);

  // Pad end caps
  const padCapGeo = trackGeo(new THREE.SphereGeometry(0.052, 16, 12));
  for (const sign of [-1, 1] as const) {
    const cap = new THREE.Mesh(padCapGeo, leatheretteMat);
    cap.position.set(sign * 0.34, 0.41, 0);
    cap.scale.set(0.9, 0.85, 1.32);
    cap.castShadow = true;
    rig.add(cap);
  }

  // Shared ear-cup geometries
  // Beveled outer cup shell via LatheGeometry
  const cupProfile = [
    new THREE.Vector2(0.001, 0.12),
    new THREE.Vector2(0.11, 0.118),
    new THREE.Vector2(0.18, 0.098),
    new THREE.Vector2(0.22, 0.055),
    new THREE.Vector2(0.225, 0.01),
    new THREE.Vector2(0.215, -0.02),
    new THREE.Vector2(0.18, -0.02),
  ];
  const cupShellGeo = trackGeo(new THREE.LatheGeometry(cupProfile, 40));
  const coralRingGeo = trackGeo(new THREE.TorusGeometry(0.218, 0.011, 16, 48));
  const cushionGeo = trackGeo(new THREE.TorusGeometry(0.182, 0.058, 22, 48));
  const baffleGeo = trackGeo(new THREE.CylinderGeometry(0.165, 0.165, 0.016, 36));
  const sleeveGeo = trackGeo(new THREE.CylinderGeometry(0.046, 0.044, 0.085, 20));
  const sliderRodGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 16));
  const yokePivotGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.042, 18));
  const cupPinGeo = trackGeo(new THREE.CylinderGeometry(0.02, 0.02, 0.036, 16));

  // Build left (-1) and right (+1) assemblies
  for (const side of [-1, 1] as const) {
    const sideGroup = new THREE.Group();
    rig.add(sideGroup);

    // Headband termination sleeve
    const sleeve = new THREE.Mesh(sleeveGeo, brushedSteelMat);
    sleeve.position.set(side * 0.46, 0.06, 0);
    sleeve.rotation.z = side * 0.08;
    sleeve.castShadow = true;
    sideGroup.add(sleeve);

    // Telescoping slider rod
    const slider = new THREE.Mesh(sliderRodGeo, brushedSteelMat);
    slider.position.set(side * 0.47, -0.04, 0);
    slider.rotation.z = side * 0.06;
    slider.castShadow = true;
    sideGroup.add(slider);

    // Yoke top pivot joint
    const yokePivot = new THREE.Mesh(yokePivotGeo, anodizedAlumMat);
    yokePivot.position.set(side * 0.475, -0.12, 0);
    yokePivot.rotation.x = Math.PI / 2;
    yokePivot.castShadow = true;
    sideGroup.add(yokePivot);

    // Anodized aluminum yoke arm curving around the back of the cup
    const yokeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(side * 0.475, -0.12, 0),
      new THREE.Vector3(side * 0.495, -0.17, -0.13),
      new THREE.Vector3(side * 0.485, -0.31, -0.22),
      new THREE.Vector3(side * 0.43, -0.35, -0.04),
    ]);
    const yokeGeo = trackGeo(new THREE.TubeGeometry(yokeCurve, 28, 0.019, 12, false));
    const yokeMesh = new THREE.Mesh(yokeGeo, anodizedAlumMat);
    yokeMesh.castShadow = true;
    sideGroup.add(yokeMesh);

    // Ear cup assembly angled slightly inward for natural studio ergonomics
    const earCup = new THREE.Group();
    earCup.position.set(side * 0.41, -0.35, 0);
    earCup.rotation.z = side * -0.14;
    earCup.rotation.y = side * 0.08;
    sideGroup.add(earCup);

    // Outer beveled shell (LatheGeometry axis is Y, rotate to face outward along side * X)
    const shell = new THREE.Mesh(cupShellGeo, anodizedAlumMat);
    shell.rotation.z = side * (-Math.PI / 2);
    shell.scale.set(1.16, 1, 1);
    shell.castShadow = true;
    shell.receiveShadow = true;
    earCup.add(shell);

    // Thin brushed coral accent ring
    const coralRing = new THREE.Mesh(coralRingGeo, coralAccentMat);
    coralRing.rotation.y = Math.PI / 2;
    coralRing.position.set(side * 0.042, 0, 0);
    coralRing.scale.set(1, 1.16, 1);
    coralRing.castShadow = true;
    earCup.add(coralRing);

    // Yoke-to-cup pivot pin
    const cupPin = new THREE.Mesh(cupPinGeo, brushedSteelMat);
    cupPin.position.set(side * 0.025, 0, -0.215);
    cupPin.rotation.x = Math.PI / 2;
    earCup.add(cupPin);

    // Plush ear-cup cushion (TorusGeometry)
    const cushion = new THREE.Mesh(cushionGeo, cushionMat);
    cushion.rotation.y = Math.PI / 2;
    cushion.position.set(-side * 0.038, 0, 0);
    cushion.scale.set(1, 1.16, 0.86);
    cushion.castShadow = true;
    cushion.receiveShadow = true;
    earCup.add(cushion);

    // Inner acoustic baffle
    const baffle = new THREE.Mesh(baffleGeo, driverMeshMat);
    baffle.rotation.z = Math.PI / 2;
    baffle.position.set(-side * 0.02, 0, 0);
    baffle.scale.set(1.14, 1, 1);
    earCup.add(baffle);
  }

  return {
    group,
    update: (elapsed: number, scrollProgress: number) => {
      rig.position.y = Math.sin(elapsed * 1.15) * 0.024;
      rig.rotation.y = Math.sin(elapsed * 0.55) * 0.09 + scrollProgress * 0.35;
      rig.rotation.z = Math.cos(elapsed * 0.75) * 0.025;
    },
    dispose: () => {
      for (const geo of geometries) geo.dispose();
      for (const mat of materials) mat.dispose();
      for (const tex of textures) tex.dispose();
    },
  };
}
