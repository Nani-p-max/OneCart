import * as THREE from "three";
import type { SculptedAsset } from "./types";

function createDialTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const size = 1024;
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  const cx = size / 2;
  const cy = size / 2;
  const radius = size * 0.48;

  // Warm alabaster-ivory radial dial gradient
  const grad = ctx.createRadialGradient(cx, cy - 40, 20, cx, cy, radius);
  grad.addColorStop(0, "#faf7f1");
  grad.addColorStop(0.72, "#f0ebe1");
  grad.addColorStop(1, "#e2dad0");
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  // Subtle concentric guilloche rings
  ctx.strokeStyle = "rgba(38, 34, 30, 0.045)";
  ctx.lineWidth = 1.5;
  for (let r = 80; r < radius - 30; r += 14) {
    ctx.beginPath();
    ctx.arc(cx, cy, r, 0, Math.PI * 2);
    ctx.stroke();
  }

  // Outer railway minute track ring
  ctx.strokeStyle = "#2b2826";
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.arc(cx, cy, radius * 0.9, 0, Math.PI * 2);
  ctx.stroke();

  // 60 minute ticks + 12 applied-style hour markers
  for (let i = 0; i < 60; i++) {
    const angle = (i / 60) * Math.PI * 2 - Math.PI / 2;
    const isHour = i % 5 === 0;
    const outerR = radius * 0.895;
    const innerR = isHour ? radius * 0.77 : radius * 0.845;

    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);

    ctx.strokeStyle = isHour ? "#1c1a18" : "rgba(38, 34, 30, 0.55)";
    ctx.lineWidth = isHour ? 7 : 2.5;
    ctx.lineCap = "round";
    ctx.beginPath();
    ctx.moveTo(innerR, 0);
    ctx.lineTo(outerR, 0);
    ctx.stroke();

    // Subtle coral accent dot at 12 o'clock
    if (i === 0) {
      ctx.fillStyle = "#e36247";
      ctx.beginPath();
      ctx.arc(radius * 0.71, 0, 8, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  // Sub-dial ring at 6 o'clock
  const subY = cy + radius * 0.42;
  const subR = radius * 0.19;
  ctx.strokeStyle = "rgba(38, 34, 30, 0.35)";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(cx, subY, subR, 0, Math.PI * 2);
  ctx.stroke();

  // Subtle dial typography
  ctx.fillStyle = "#221f1d";
  ctx.font = "600 32px Georgia, serif";
  ctx.textAlign = "center";
  ctx.fillText("ONECART", cx, cy - radius * 0.28);

  ctx.fillStyle = "rgba(38, 34, 30, 0.6)";
  ctx.font = "500 18px sans-serif";
  ctx.fillText("AUTOMATIC", cx, cy - radius * 0.19);

  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  return texture;
}

function createLeatherTexture(): THREE.CanvasTexture | null {
  if (typeof document === "undefined") return null;
  const canvas = document.createElement("canvas");
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;

  ctx.fillStyle = "#3b261d";
  ctx.fillRect(0, 0, 256, 256);

  for (let i = 0; i < 900; i++) {
    const x = (i * 73) % 256;
    const y = (i * 137) % 256;
    const r = 1 + (i % 3);
    ctx.fillStyle = i % 2 === 0 ? "rgba(255,235,215,0.04)" : "rgba(15,8,4,0.08)";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  const texture = new THREE.CanvasTexture(canvas);
  texture.wrapS = THREE.RepeatWrapping;
  texture.wrapT = THREE.RepeatWrapping;
  texture.repeat.set(2, 3);
  texture.colorSpace = THREE.SRGBColorSpace;
  return texture;
}

export function createWatchModel(): SculptedAsset {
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
  group.name = "WatchModel";

  const dialTex = trackTex(createDialTexture());
  const leatherTex = trackTex(createLeatherTexture());

  const steelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd9dde2,
      metalness: 0.92,
      roughness: 0.22,
    })
  );

  const darkSteelMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x1e2229,
      metalness: 0.84,
      roughness: 0.24,
    })
  );

  const coralMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe36247,
      metalness: 0.18,
      roughness: 0.34,
    })
  );

  const brassPinMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd1a862,
      metalness: 0.88,
      roughness: 0.2,
    })
  );

  const dialMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: dialTex ? 0xffffff : 0xf4efe6,
      map: dialTex ?? undefined,
      metalness: 0.05,
      roughness: 0.45,
    })
  );

  const sapphireMat = trackMat(
    new THREE.MeshPhysicalMaterial({
      color: 0xffffff,
      metalness: 0.0,
      roughness: 0.04,
      transmission: 0.94,
      ior: 1.77,
      thickness: 0.1,
      clearcoat: 1.0,
      clearcoatRoughness: 0.03,
      transparent: true,
      envMapIntensity: 1.4,
    })
  );

  const leatherMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0x422b20,
      map: leatherTex ?? undefined,
      metalness: 0.04,
      roughness: 0.82,
    })
  );

  // Inner watch assembly tilted slightly for editorial 3/4 presentation
  const watchRig = new THREE.Group();
  watchRig.rotation.set(-0.18, 0.24, 0.06);
  group.add(watchRig);

  // 1. Turned brushed-steel case & bezel (LatheGeometry rotated to face +Z)
  const caseRadius = 0.34;
  const caseProfile: THREE.Vector2[] = [
    new THREE.Vector2(0.0, -0.065),
    new THREE.Vector2(0.28, -0.065),
    new THREE.Vector2(0.32, -0.05),
    new THREE.Vector2(caseRadius, -0.02),
    new THREE.Vector2(caseRadius, 0.028),
    new THREE.Vector2(0.328, 0.052),
    new THREE.Vector2(0.295, 0.052),
    new THREE.Vector2(0.29, 0.025),
    new THREE.Vector2(0.0, 0.025),
  ];
  const caseGeo = trackGeo(new THREE.LatheGeometry(caseProfile, 64));
  caseGeo.rotateX(Math.PI / 2);
  const caseMesh = new THREE.Mesh(caseGeo, steelMat);
  caseMesh.castShadow = true;
  caseMesh.receiveShadow = true;
  watchRig.add(caseMesh);

  // 4 sculpted lugs (ExtrudeGeometry)
  const lugShape = new THREE.Shape();
  lugShape.moveTo(-0.036, 0);
  lugShape.lineTo(0.036, 0);
  lugShape.lineTo(0.024, 0.14);
  lugShape.lineTo(-0.024, 0.14);
  lugShape.closePath();

  const lugGeo = trackGeo(
    new THREE.ExtrudeGeometry(lugShape, {
      depth: 0.052,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
    })
  );
  lugGeo.center();

  const lugOffsets: Array<[number, number, number, number]> = [
    [-0.145, 0.335, -0.015, 0.12],
    [0.145, 0.335, -0.015, -0.12],
    [-0.145, -0.335, -0.015, Math.PI - 0.12],
    [0.145, -0.335, -0.015, Math.PI + 0.12],
  ];
  for (const [lx, ly, lz, rz] of lugOffsets) {
    const lug = new THREE.Mesh(lugGeo, steelMat);
    lug.position.set(lx, ly, lz);
    lug.rotation.z = rz;
    lug.rotation.x = ly > 0 ? 0.14 : -0.14;
    watchRig.add(lug);
  }

  // Spring bars
  const springBarGeo = trackGeo(new THREE.CylinderGeometry(0.012, 0.012, 0.27, 16));
  springBarGeo.rotateZ(Math.PI / 2);
  const topBar = new THREE.Mesh(springBarGeo, steelMat);
  topBar.position.set(0, 0.39, -0.022);
  const bottomBar = new THREE.Mesh(springBarGeo, steelMat);
  bottomBar.position.set(0, -0.39, -0.022);
  watchRig.add(topBar, bottomBar);

  // Knurled crown at 3 o'clock + coral cabochon tip
  const crownGroup = new THREE.Group();
  crownGroup.position.set(caseRadius + 0.032, 0, 0.0);
  watchRig.add(crownGroup);

  const crownStemGeo = trackGeo(new THREE.CylinderGeometry(0.018, 0.018, 0.03, 16));
  crownStemGeo.rotateZ(Math.PI / 2);
  const crownStem = new THREE.Mesh(crownStemGeo, steelMat);
  crownStem.position.x = -0.016;
  crownGroup.add(crownStem);

  const crownHeadGeo = trackGeo(new THREE.CylinderGeometry(0.042, 0.042, 0.038, 18));
  crownHeadGeo.rotateZ(Math.PI / 2);
  const crownHead = new THREE.Mesh(crownHeadGeo, steelMat);
  crownGroup.add(crownHead);

  const cabochonGeo = trackGeo(new THREE.SphereGeometry(0.022, 16, 12));
  cabochonGeo.scale(0.55, 1, 1);
  const cabochon = new THREE.Mesh(cabochonGeo, coralMat);
  cabochon.position.x = 0.02;
  crownGroup.add(cabochon);

  // 2. High-DPI CanvasTexture dial
  const dialGeo = trackGeo(new THREE.CircleGeometry(0.288, 64));
  const dialMesh = new THREE.Mesh(dialGeo, dialMat);
  dialMesh.position.z = 0.026;
  watchRig.add(dialMesh);

  // 3. Hands (Hour, Minute, Coral Second)
  const hourPivot = new THREE.Group();
  hourPivot.position.z = 0.034;
  watchRig.add(hourPivot);

  const hourGeo = trackGeo(new THREE.BoxGeometry(0.018, 0.165, 0.004));
  hourGeo.translate(0, 0.068, 0);
  const hourHand = new THREE.Mesh(hourGeo, darkSteelMat);
  hourPivot.add(hourHand);

  const minutePivot = new THREE.Group();
  minutePivot.position.z = 0.039;
  watchRig.add(minutePivot);

  const minuteGeo = trackGeo(new THREE.BoxGeometry(0.013, 0.235, 0.004));
  minuteGeo.translate(0, 0.098, 0);
  const minuteHand = new THREE.Mesh(minuteGeo, darkSteelMat);
  minutePivot.add(minuteHand);

  const secondPivot = new THREE.Group();
  secondPivot.position.z = 0.044;
  watchRig.add(secondPivot);

  const secondGeo = trackGeo(new THREE.BoxGeometry(0.006, 0.275, 0.003));
  secondGeo.translate(0, 0.095, 0);
  const secondHand = new THREE.Mesh(secondGeo, coralMat);
  secondPivot.add(secondHand);

  const pinionGeo = trackGeo(new THREE.CylinderGeometry(0.014, 0.014, 0.018, 20));
  pinionGeo.rotateX(Math.PI / 2);
  const pinion = new THREE.Mesh(pinionGeo, brassPinMat);
  pinion.position.z = 0.042;
  watchRig.add(pinion);

  // Initial editorial hand positions (10:10)
  hourPivot.rotation.z = 0.9;
  minutePivot.rotation.z = -1.05;

  // 4. Domed Sapphire Crystal (MeshPhysicalMaterial)
  const crystalGeo = trackGeo(
    new THREE.SphereGeometry(0.42, 48, 24, 0, Math.PI * 2, 0, 0.78)
  );
  crystalGeo.rotateX(Math.PI / 2);
  crystalGeo.scale(1, 1, 0.34);
  const crystalMesh = new THREE.Mesh(crystalGeo, sapphireMat);
  crystalMesh.position.z = -0.042;
  watchRig.add(crystalMesh);

  // 5. Curved matte leather strap loops (12 o'clock & 6 o'clock)
  const buildStrapLoop = (isTop: boolean): THREE.Mesh => {
    const dir = isTop ? 1 : -1;
    const shape = new THREE.Shape();
    // Side-profile curve of a leather strap arcing backward like on a wrist cushion
    shape.moveTo(0, 0);
    shape.bezierCurveTo(0.015, dir * 0.16, -0.08, dir * 0.34, -0.26, dir * 0.36);
    shape.bezierCurveTo(-0.38, dir * 0.36, -0.44, dir * 0.24, -0.42, dir * 0.12);
    shape.lineTo(-0.395, dir * 0.12);
    shape.bezierCurveTo(-0.41, dir * 0.22, -0.355, dir * 0.325, -0.255, dir * 0.325);
    shape.bezierCurveTo(-0.1, dir * 0.31, -0.015, dir * 0.15, -0.025, 0);
    shape.closePath();

    const geo = trackGeo(
      new THREE.ExtrudeGeometry(shape, {
        depth: 0.24,
        bevelEnabled: true,
        bevelThickness: 0.008,
        bevelSize: 0.008,
        bevelSegments: 2,
      })
    );
    geo.translate(0, 0, -0.12);
    geo.rotateY(-Math.PI / 2);

    const mesh = new THREE.Mesh(geo, leatherMat);
    mesh.position.set(0, dir * 0.385, -0.022);
    mesh.castShadow = true;
    return mesh;
  };

  const topStrap = buildStrapLoop(true);
  const bottomStrap = buildStrapLoop(false);
  watchRig.add(topStrap, bottomStrap);

  // Brushed steel pin buckle at the bottom strap loop tip
  const buckleGeo = trackGeo(new THREE.TorusGeometry(0.095, 0.011, 10, 24));
  buckleGeo.scale(1.25, 0.45, 1);
  const buckle = new THREE.Mesh(buckleGeo, steelMat);
  buckle.position.set(0, 0.51, -0.41);
  buckle.rotation.x = 0.65;
  watchRig.add(buckle);

  return {
    group,
    update(elapsed: number) {
      // Smooth mechanical 8-beat sweep for the coral second hand
      const stepped = Math.floor(elapsed * 8) / 8;
      secondPivot.rotation.z = -stepped * ((Math.PI * 2) / 60);
      minutePivot.rotation.z = -1.05 - elapsed * 0.004;
      hourPivot.rotation.z = 0.9 - elapsed * 0.00033;

      // Subtle floating levitation & poise
      watchRig.position.y = Math.sin(elapsed * 1.1) * 0.025;
      watchRig.rotation.y = 0.24 + Math.sin(elapsed * 0.65) * 0.08;
    },
    dispose() {
      for (const g of geometries) g.dispose();
      for (const m of materials) m.dispose();
      for (const t of textures) t.dispose();
    },
  };
}
