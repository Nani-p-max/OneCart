import * as THREE from "three";
import type { SculptedAsset } from "./types";

function createBrushedMetalTexture(baseHex: string, streakHex: string): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = streakHex;
  for (let i = 0; i < 420; i++) {
    const y = (i * 17) % 256;
    ctx.globalAlpha = 0.04 + ((i * 13) % 7) * 0.015;
    ctx.lineWidth = 0.75;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.lineTo(256, y + (((i % 3) - 1) * 1.2));
    ctx.stroke();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 2);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createDeskLampModel(): SculptedAsset {
  const geometries: THREE.BufferGeometry[] = [];
  const materials: THREE.Material[] = [];
  const textures: THREE.Texture[] = [];

  const trackGeo = <T extends THREE.BufferGeometry>(g: T): T => {
    geometries.push(g);
    return g;
  };
  const trackMat = <T extends THREE.Material>(m: T): T => {
    materials.push(m);
    return m;
  };
  const trackTex = <T extends THREE.Texture | null>(t: T): T => {
    if (t) textures.push(t);
    return t;
  };

  const group = new THREE.Group();
  group.name = "DeskLampModel";

  const graphiteTex = trackTex(createBrushedMetalTexture("#26282d", "#3a3d45"));
  const brassTex = trackTex(createBrushedMetalTexture("#c89e56", "#e6c786"));

  const graphiteMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x2a2c32,
      map: graphiteTex ?? undefined,
      metalness: 0.38,
      roughness: 0.56,
    })
  );

  const darkAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x18191c,
      metalness: 0.2,
      roughness: 0.78,
    })
  );

  const brassMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xcfa45a,
      map: brassTex ?? undefined,
      metalness: 0.88,
      roughness: 0.24,
    })
  );

  const reflectorMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xf7ebd6,
      emissive: 0x4a2e12,
      emissiveIntensity: 0.28,
      metalness: 0.15,
      roughness: 0.32,
      side: THREE.BackSide,
    })
  );

  const bulbMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfff3dc,
      emissive: 0xffa84c,
      emissiveIntensity: 2.2,
      roughness: 0.35,
      metalness: 0.05,
    })
  );

  // Root offset so the lamp sits balanced around origin (base at y = -0.58)
  const rig = new THREE.Group();
  rig.position.set(0, -0.58, 0);
  group.add(rig);

  // 1. Weighted turned circular base (LatheGeometry)
  const basePoints: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.38, 0.0),
    new THREE.Vector2(0.39, 0.018),
    new THREE.Vector2(0.365, 0.055),
    new THREE.Vector2(0.28, 0.085),
    new THREE.Vector2(0.14, 0.105),
    new THREE.Vector2(0.09, 0.125),
    new THREE.Vector2(0.0, 0.125),
  ];
  const baseGeo = trackGeo(new THREE.LatheGeometry(basePoints, 48));
  const baseMesh = new THREE.Mesh(baseGeo, graphiteMat);
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  rig.add(baseMesh);

  // Recessed felt ring under the base
  const feltGeo = trackGeo(new THREE.CylinderGeometry(0.37, 0.37, 0.008, 36));
  const feltMesh = new THREE.Mesh(feltGeo, darkAccentMat);
  feltMesh.position.y = 0.004;
  rig.add(feltMesh);

  // Brass swivel turret collar on base
  const turretGeo = trackGeo(new THREE.CylinderGeometry(0.075, 0.09, 0.055, 32));
  const turretMesh = new THREE.Mesh(turretGeo, brassMat);
  turretMesh.position.set(0, 0.145, 0);
  rig.add(turretMesh);

  // Base clevis ears + hinge pin
  const clevisGeo = trackGeo(new THREE.BoxGeometry(0.024, 0.09, 0.07));
  const clevisLeft = new THREE.Mesh(clevisGeo, brassMat);
  clevisLeft.position.set(-0.042, 0.195, 0);
  const clevisRight = new THREE.Mesh(clevisGeo, brassMat);
  clevisRight.position.set(0.042, 0.195, 0);
  rig.add(clevisLeft, clevisRight);

  const pinGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.022, 0.125, 24));
  pinGeo.rotateZ(Math.PI / 2);
  const basePin = new THREE.Mesh(pinGeo, brassMat);
  basePin.position.set(0, 0.205, 0);
  rig.add(basePin);

  // 2. Lower articulated dual graphite arms
  const lowerArmPivot = new THREE.Group();
  lowerArmPivot.position.set(0, 0.205, 0);
  lowerArmPivot.rotation.x = -0.34; // leans backward
  rig.add(lowerArmPivot);

  const lowerLength = 0.56;
  const strutGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, lowerLength, 16));
  const leftLowerStrut = new THREE.Mesh(strutGeo, graphiteMat);
  leftLowerStrut.position.set(-0.026, lowerLength * 0.5, 0);
  const rightLowerStrut = new THREE.Mesh(strutGeo, graphiteMat);
  rightLowerStrut.position.set(0.026, lowerLength * 0.5, 0);
  lowerArmPivot.add(leftLowerStrut, rightLowerStrut);

  // Tension cross-bar & brass spacer
  const spacerGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.072, 16));
  spacerGeo.rotateZ(Math.PI / 2);
  const midSpacer = new THREE.Mesh(spacerGeo, brassMat);
  midSpacer.position.set(0, lowerLength * 0.48, 0);
  lowerArmPivot.add(midSpacer);

  // 3. Elbow joint with brushed brass discs & knurled thumbscrew
  const elbowPivot = new THREE.Group();
  elbowPivot.position.set(0, lowerLength, 0);
  elbowPivot.rotation.x = 1.05; // angles forward toward desk surface
  lowerArmPivot.add(elbowPivot);

  const discGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.016, 28));
  discGeo.rotateZ(Math.PI / 2);
  const elbowDiscL = new THREE.Mesh(discGeo, brassMat);
  elbowDiscL.position.x = -0.036;
  const elbowDiscR = new THREE.Mesh(discGeo, brassMat);
  elbowDiscR.position.x = 0.036;
  const elbowPin = new THREE.Mesh(pinGeo, brassMat);
  elbowPivot.add(elbowDiscL, elbowDiscR, elbowPin);

  const knobGeo = trackGeo(new THREE.CylinderGeometry(0.026, 0.026, 0.022, 18));
  knobGeo.rotateZ(Math.PI / 2);
  const elbowKnob = new THREE.Mesh(knobGeo, brassMat);
  elbowKnob.position.x = 0.064;
  elbowPivot.add(elbowKnob);

  // 4. Upper articulated dual graphite arms
  const upperLength = 0.52;
  const upperStrutGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, upperLength, 16));
  const leftUpperStrut = new THREE.Mesh(upperStrutGeo, graphiteMat);
  leftUpperStrut.position.set(-0.02, upperLength * 0.5, 0);
  const rightUpperStrut = new THREE.Mesh(upperStrutGeo, graphiteMat);
  rightUpperStrut.position.set(0.02, upperLength * 0.5, 0);
  elbowPivot.add(leftUpperStrut, rightUpperStrut);

  const upperSpacer = new THREE.Mesh(spacerGeo, brassMat);
  upperSpacer.position.set(0, upperLength * 0.52, 0);
  elbowPivot.add(upperSpacer);

  // 5. Shade knuckle & spun-metal conical shade (LatheGeometry)
  const shadePivot = new THREE.Group();
  shadePivot.position.set(0, upperLength, 0);
  shadePivot.rotation.x = 1.18; // aims shade downward toward front
  elbowPivot.add(shadePivot);

  const neckPinGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.088, 20));
  neckPinGeo.rotateZ(Math.PI / 2);
  const neckPin = new THREE.Mesh(neckPinGeo, brassMat);
  shadePivot.add(neckPin);

  // Brass neck stem leading into shade cap
  const neckStemGeo = trackGeo(new THREE.CylinderGeometry(0.024, 0.032, 0.075, 24));
  const neckStem = new THREE.Mesh(neckStemGeo, brassMat);
  neckStem.position.set(0, -0.045, 0);
  shadePivot.add(neckStem);

  // Spun-metal conical shade profile (from top cap down to flared rim)
  const shadeProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 0.0),
    new THREE.Vector2(0.055, 0.0),
    new THREE.Vector2(0.068, -0.025),
    new THREE.Vector2(0.095, -0.08),
    new THREE.Vector2(0.185, -0.23),
    new THREE.Vector2(0.215, -0.28),
    new THREE.Vector2(0.222, -0.288),
  ];
  const shadeOuterGeo = trackGeo(new THREE.LatheGeometry(shadeProfile, 48));
  const shadeOuter = new THREE.Mesh(shadeOuterGeo, graphiteMat);
  shadeOuter.position.set(0, -0.08, 0);
  shadeOuter.castShadow = true;
  shadePivot.add(shadeOuter);

  // Inner reflective liner (slightly inset)
  const shadeInnerProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.01),
    new THREE.Vector2(0.05, -0.01),
    new THREE.Vector2(0.088, -0.082),
    new THREE.Vector2(0.178, -0.228),
    new THREE.Vector2(0.212, -0.282),
  ];
  const shadeInnerGeo = trackGeo(new THREE.LatheGeometry(shadeInnerProfile, 48));
  const shadeInner = new THREE.Mesh(shadeInnerGeo, reflectorMat);
  shadeInner.position.set(0, -0.08, 0);
  shadePivot.add(shadeInner);

  // Brass rim trim ring at the lip of the shade
  const rimTorusGeo = trackGeo(new THREE.TorusGeometry(0.218, 0.007, 12, 48));
  rimTorusGeo.rotateX(Math.PI / 2);
  const rimRing = new THREE.Mesh(rimTorusGeo, brassMat);
  rimRing.position.set(0, -0.368, 0);
  shadePivot.add(rimRing);

  // Brass top ventilation finial / switch
  const finialGeo = trackGeo(new THREE.CylinderGeometry(0.016, 0.022, 0.032, 20));
  const finial = new THREE.Mesh(finialGeo, brassMat);
  finial.position.set(0, 0.012, 0);
  shadePivot.add(finial);

  // 6. Warm glowing frosted bulb inside the shade
  const bulbSocketGeo = trackGeo(new THREE.CylinderGeometry(0.022, 0.024, 0.04, 20));
  const bulbSocket = new THREE.Mesh(bulbSocketGeo, brassMat);
  bulbSocket.position.set(0, -0.14, 0);
  shadePivot.add(bulbSocket);

  const bulbGeo = trackGeo(new THREE.SphereGeometry(0.058, 28, 20));
  const bulbMesh = new THREE.Mesh(bulbGeo, bulbMat);
  bulbMesh.position.set(0, -0.205, 0);
  shadePivot.add(bulbMesh);

  const bulbLight = new THREE.PointLight(0xffb45c, 1.35, 3.8, 2);
  bulbLight.position.set(0, -0.22, 0);
  shadePivot.add(bulbLight);

  return {
    group,
    update(elapsed: number) {
      const nod = Math.sin(elapsed * 0.85) * 0.032;
      elbowPivot.rotation.x = 1.05 + nod * 0.5;
      shadePivot.rotation.x = 1.18 - nod;
      const pulse = 2.15 + Math.sin(elapsed * 1.7) * 0.16;
      bulbMat.emissiveIntensity = pulse;
      bulbLight.intensity = 1.25 + Math.sin(elapsed * 1.7) * 0.15;
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
