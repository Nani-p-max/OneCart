import * as THREE from "three";
import type { CollectorBoxAsset } from "./types";

interface BoxTextures {
  kraftAlbedo: THREE.CanvasTexture | null;
  kraftBump: THREE.CanvasTexture | null;
  ribbonBump: THREE.CanvasTexture | null;
  sealAlbedo: THREE.CanvasTexture | null;
}

function createRoundedRectShape(
  width: number,
  height: number,
  radius: number
): THREE.Shape {
  const shape = new THREE.Shape();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);

  shape.moveTo(-hw + r, -hh);
  shape.lineTo(hw - r, -hh);
  shape.quadraticCurveTo(hw, -hh, hw, -hh + r);
  shape.lineTo(hw, hh - r);
  shape.quadraticCurveTo(hw, hh, hw - r, hh);
  shape.lineTo(-hw + r, hh);
  shape.quadraticCurveTo(-hw, hh, -hw, hh - r);
  shape.lineTo(-hw, -hh + r);
  shape.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return shape;
}

function createRoundedRectPath(
  width: number,
  height: number,
  radius: number
): THREE.Path {
  const path = new THREE.Path();
  const hw = width / 2;
  const hh = height / 2;
  const r = Math.min(radius, hw * 0.45, hh * 0.45);

  path.moveTo(-hw + r, -hh);
  path.lineTo(hw - r, -hh);
  path.quadraticCurveTo(hw, -hh, hw, -hh + r);
  path.lineTo(hw, hh - r);
  path.quadraticCurveTo(hw, hh, hw - r, hh);
  path.lineTo(-hw + r, hh);
  path.quadraticCurveTo(-hw, hh, -hw, hh - r);
  path.lineTo(-hw, -hh + r);
  path.quadraticCurveTo(-hw, -hh, -hw + r, -hh);

  return path;
}

function createProceduralTextures(): BoxTextures {
  if (typeof document === "undefined") {
    return {
      kraftAlbedo: null,
      kraftBump: null,
      ribbonBump: null,
      sealAlbedo: null,
    };
  }

  // 1. High-DPI Cotton-Kraft Paper Albedo + Fluted Seam Lines
  const size = 1024;
  const albedoCanvas = document.createElement("canvas");
  albedoCanvas.width = size;
  albedoCanvas.height = size;
  const ctx = albedoCanvas.getContext("2d");

  const bumpCanvas = document.createElement("canvas");
  bumpCanvas.width = size;
  bumpCanvas.height = size;
  const bCtx = bumpCanvas.getContext("2d");

  if (ctx && bCtx) {
    // Warm stone-kraft cardboard base (rich matte tone, prevents studio light blowout)
    ctx.fillStyle = "#e0d2c0";
    ctx.fillRect(0, 0, size, size);

    bCtx.fillStyle = "#808080";
    bCtx.fillRect(0, 0, size, size);

    // Subtle fluted paper grain (vertical micro-ribs)
    for (let x = 0; x < size; x += 6) {
      const wave = Math.sin((x / size) * Math.PI * 128) * 0.5 + 0.5;
      ctx.fillStyle = `rgba(148, 126, 102, ${0.04 + wave * 0.03})`;
      ctx.fillRect(x, 0, 2, size);

      const bumpVal = Math.round(118 + wave * 18);
      bCtx.fillStyle = `rgb(${bumpVal}, ${bumpVal}, ${bumpVal})`;
      bCtx.fillRect(x, 0, 3, size);
    }

    // Fine cotton cross-hatch fibers
    let seed = 1337;
    const rand = () => {
      seed = (seed * 16807) % 2147483647;
      return (seed - 1) / 2147483646;
    };

    for (let i = 0; i < 4200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 3 + rand() * 10;
      const angle = rand() * Math.PI * 2;
      const warm = rand() > 0.35;
      ctx.strokeStyle = warm
        ? `rgba(136, 112, 88, ${0.06 + rand() * 0.1})`
        : `rgba(248, 240, 228, ${0.07 + rand() * 0.11})`;
      ctx.lineWidth = 0.7 + rand() * 0.8;
      ctx.beginPath();
      ctx.moveTo(x, y);
      ctx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      ctx.stroke();

      const bVal = warm ? 110 : 146;
      bCtx.strokeStyle = `rgba(${bVal}, ${bVal}, ${bVal}, 0.32)`;
      bCtx.lineWidth = 1;
      bCtx.beginPath();
      bCtx.moveTo(x, y);
      bCtx.lineTo(x + Math.cos(angle) * len, y + Math.sin(angle) * len);
      bCtx.stroke();
    }

    // Subtle organic kraft flecks
    for (let i = 0; i < 900; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 0.5 + rand() * 1.3;
      ctx.fillStyle =
        rand() > 0.2
          ? `rgba(116, 92, 68, ${0.08 + rand() * 0.1})`
          : `rgba(182, 98, 68, ${0.06 + rand() * 0.06})`;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fill();
    }

    // Subtle fluted fold / seam scoring lines
    const seamPositions = [size * 0.12, size * 0.88];
    for (const pos of seamPositions) {
      ctx.strokeStyle = "rgba(155, 134, 112, 0.14)";
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(pos, 0);
      ctx.lineTo(pos, size);
      ctx.stroke();

      bCtx.strokeStyle = "rgba(88, 88, 88, 0.45)";
      bCtx.lineWidth = 2.5;
      bCtx.beginPath();
      bCtx.moveTo(pos, 0);
      bCtx.lineTo(pos, size);
      bCtx.stroke();
    }
  }

  const kraftAlbedo = new THREE.CanvasTexture(albedoCanvas);
  kraftAlbedo.colorSpace = THREE.SRGBColorSpace;
  kraftAlbedo.wrapS = THREE.RepeatWrapping;
  kraftAlbedo.wrapT = THREE.RepeatWrapping;
  kraftAlbedo.repeat.set(1.2, 1.2);
  kraftAlbedo.anisotropy = 4;

  const kraftBump = new THREE.CanvasTexture(bumpCanvas);
  kraftBump.wrapS = THREE.RepeatWrapping;
  kraftBump.wrapT = THREE.RepeatWrapping;
  kraftBump.repeat.set(1.2, 1.2);
  kraftBump.anisotropy = 4;

  // 2. Grosgrain Ribbon Ribbed Weave Bump Texture
  const ribCanvas = document.createElement("canvas");
  ribCanvas.width = 256;
  ribCanvas.height = 256;
  const rCtx = ribCanvas.getContext("2d");
  if (rCtx) {
    rCtx.fillStyle = "#808080";
    rCtx.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y += 4) {
      rCtx.fillStyle = y % 8 === 0 ? "#a4a4a4" : "#626262";
      rCtx.fillRect(0, y, 256, 2);
    }
  }
  const ribbonBump = new THREE.CanvasTexture(ribCanvas);
  ribbonBump.wrapS = THREE.RepeatWrapping;
  ribbonBump.wrapT = THREE.RepeatWrapping;
  ribbonBump.repeat.set(4, 14);
  ribbonBump.anisotropy = 4;

  // 3. Atelier Monogram Crest Seal Texture
  const sealCanvas = document.createElement("canvas");
  sealCanvas.width = 256;
  sealCanvas.height = 256;
  const sCtx = sealCanvas.getContext("2d");
  if (sCtx) {
    sCtx.fillStyle = "#d95d41";
    sCtx.fillRect(0, 0, 256, 256);

    sCtx.strokeStyle = "#f9ede4";
    sCtx.lineWidth = 5;
    sCtx.beginPath();
    sCtx.arc(128, 128, 96, 0, Math.PI * 2);
    sCtx.stroke();

    sCtx.lineWidth = 2;
    sCtx.beginPath();
    sCtx.arc(128, 128, 84, 0, Math.PI * 2);
    sCtx.stroke();

    sCtx.fillStyle = "#fdf6ee";
    sCtx.font = "600 42px Georgia, serif";
    sCtx.textAlign = "center";
    sCtx.textBaseline = "middle";
    sCtx.fillText("OC", 128, 124);

    sCtx.font = "500 14px Georgia, serif";
    sCtx.fillText("ATELIER", 128, 162);
  }
  const sealAlbedo = new THREE.CanvasTexture(sealCanvas);
  sealAlbedo.colorSpace = THREE.SRGBColorSpace;
  sealAlbedo.anisotropy = 4;

  return { kraftAlbedo, kraftBump, ribbonBump, sealAlbedo };
}

function createTissueSheetGeometry(
  width: number,
  depth: number,
  amplitude: number,
  phase: number
): THREE.PlaneGeometry {
  const geo = new THREE.PlaneGeometry(width, depth, 24, 18);
  geo.rotateX(-Math.PI / 2);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const z = pos.getZ(i);
    const ripple =
      Math.sin(x * 4.5 + phase) * amplitude +
      Math.cos(z * 3.8 + phase * 0.7) * (amplitude * 0.65);
    pos.setY(i, ripple);
  }
  geo.computeVertexNormals();
  return geo;
}

function createBowLoopGeometry(
  loopLength: number,
  loopHeight: number,
  ribbonWidth: number
): THREE.ExtrudeGeometry {
  // Sculpted side-profile of a pinched ribbon loop
  const outer = new THREE.Shape();
  outer.moveTo(0, 0);
  outer.bezierCurveTo(
    loopLength * 0.35,
    loopHeight * 1.15,
    loopLength * 1.05,
    loopHeight * 0.95,
    loopLength,
    loopHeight * 0.25
  );
  outer.bezierCurveTo(
    loopLength * 0.95,
    -loopHeight * 0.22,
    loopLength * 0.35,
    -loopHeight * 0.08,
    0,
    -0.018
  );

  const thickness = 0.018;
  const inner = new THREE.Path();
  inner.moveTo(0.03, -0.004);
  inner.bezierCurveTo(
    loopLength * 0.34,
    loopHeight * 0.85,
    loopLength * 0.86,
    loopHeight * 0.72,
    loopLength - thickness * 1.6,
    loopHeight * 0.24
  );
  inner.bezierCurveTo(
    loopLength * 0.84,
    -loopHeight * 0.06,
    loopLength * 0.34,
    0.0,
    0.03,
    -0.004
  );

  outer.holes.push(inner);

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth: ribbonWidth,
    bevelEnabled: true,
    bevelThickness: 0.006,
    bevelSize: 0.005,
    bevelSegments: 4,
    curveSegments: 48,
  });
  geo.translate(0, 0, -ribbonWidth / 2);
  return geo;
}

export function createCollectorBox(): CollectorBoxAsset {
  const group = new THREE.Group();
  group.name = "OneCartCollectorBox";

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

  const tex = createProceduralTextures();
  if (tex.kraftAlbedo) textures.push(tex.kraftAlbedo);
  if (tex.kraftBump) textures.push(tex.kraftBump);
  if (tex.ribbonBump) textures.push(tex.ribbonBump);
  if (tex.sealAlbedo) textures.push(tex.sealAlbedo);

  // Dimensions (centered at origin so Act 5 suspension pivots cleanly)
  const boxWidth = 2.4;
  const boxDepth = 1.85;
  const wallThickness = 0.11;
  const baseWallHeight = 0.76;
  const baseFloorY = -0.42;
  const baseTopRimY = baseFloorY + baseWallHeight + 0.04; // +0.38
  const cornerRadius = 0.14;

  // Materials
  const kraftOuterMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xe3d6c4,
      map: tex.kraftAlbedo,
      bumpMap: tex.kraftBump,
      bumpScale: 0.011,
      roughness: 0.82,
      metalness: 0.02,
    })
  );

  const kraftInnerMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc8b6a0,
      map: tex.kraftAlbedo,
      bumpMap: tex.kraftBump,
      bumpScale: 0.009,
      roughness: 0.86,
      metalness: 0.02,
    })
  );

  const tissueMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xfdf8ef,
      roughness: 0.88,
      metalness: 0.0,
      emissive: new THREE.Color(0xff9f68),
      emissiveIntensity: 0.02,
      side: THREE.DoubleSide,
    })
  );

  const ribbonMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xd95f43,
      bumpMap: tex.ribbonBump,
      bumpScale: 0.005,
      metalness: 0.15,
      roughness: 0.42,
    })
  );

  const sealMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      map: tex.sealAlbedo,
      metalness: 0.18,
      roughness: 0.36,
    })
  );

  const brassAccentMat = trackMat(
    new THREE.MeshStandardMaterial({
      color: 0xc9a36a,
      metalness: 0.78,
      roughness: 0.28,
    })
  );

  // Subtle floating sub-container for breathing micro-motion
  const breathGroup = new THREE.Group();
  group.add(breathGroup);

  // =========================================================
  // 1. CHAMFERED HOLLOW CARTON BASE
  // =========================================================
  const baseGroup = new THREE.Group();
  breathGroup.add(baseGroup);

  // Outer hollow wall
  const baseWallShape = createRoundedRectShape(
    boxWidth,
    boxDepth,
    cornerRadius
  );
  const baseInnerHole = createRoundedRectPath(
    boxWidth - wallThickness * 2,
    boxDepth - wallThickness * 2,
    cornerRadius * 0.65
  );
  baseWallShape.holes.push(baseInnerHole);

  const baseWallGeo = trackGeo(
    new THREE.ExtrudeGeometry(baseWallShape, {
      depth: baseWallHeight,
      bevelEnabled: true,
      bevelThickness: 0.024,
      bevelSize: 0.024,
      bevelSegments: 3,
      curveSegments: 16,
    })
  );
  baseWallGeo.rotateX(-Math.PI / 2);
  const baseWallMesh = new THREE.Mesh(baseWallGeo, kraftOuterMat);
  baseWallMesh.position.y = baseFloorY;
  baseWallMesh.castShadow = true;
  baseWallMesh.receiveShadow = true;
  baseGroup.add(baseWallMesh);

  // Solid chamfered bottom floor slab
  const floorShape = createRoundedRectShape(boxWidth, boxDepth, cornerRadius);
  const floorGeo = trackGeo(
    new THREE.ExtrudeGeometry(floorShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.02,
      bevelSize: 0.02,
      bevelSegments: 2,
      curveSegments: 16,
    })
  );
  floorGeo.rotateX(-Math.PI / 2);
  const floorMesh = new THREE.Mesh(floorGeo, kraftOuterMat);
  floorMesh.position.y = baseFloorY;
  floorMesh.castShadow = true;
  floorMesh.receiveShadow = true;
  baseGroup.add(floorMesh);

  // Recessed inner collar lip (classic Bernice/luxury keepsake box step)
  const collarShape = createRoundedRectShape(
    boxWidth - wallThickness * 1.15,
    boxDepth - wallThickness * 1.15,
    cornerRadius * 0.72
  );
  const collarHole = createRoundedRectPath(
    boxWidth - wallThickness * 2.05,
    boxDepth - wallThickness * 2.05,
    cornerRadius * 0.6
  );
  collarShape.holes.push(collarHole);

  const collarGeo = trackGeo(
    new THREE.ExtrudeGeometry(collarShape, {
      depth: 0.08,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2,
      curveSegments: 14,
    })
  );
  collarGeo.rotateX(-Math.PI / 2);
  const collarMesh = new THREE.Mesh(collarGeo, kraftInnerMat);
  collarMesh.position.y = baseTopRimY - 0.03;
  collarMesh.castShadow = true;
  collarMesh.receiveShadow = true;
  baseGroup.add(collarMesh);

  // =========================================================
  // 2. WARM CREAM TISSUE-PAPER LINER & INTERIOR GLOW
  // =========================================================
  const innerW = boxWidth - wallThickness * 2.3;
  const innerD = boxDepth - wallThickness * 2.3;

  const tissueBedGeo = trackGeo(
    createTissueSheetGeometry(innerW, innerD, 0.018, 0.4)
  );
  const tissueBed = new THREE.Mesh(tissueBedGeo, tissueMat);
  tissueBed.position.y = baseFloorY + 0.14;
  tissueBed.receiveShadow = true;
  baseGroup.add(tissueBed);

  // Left & right folded tissue flaps
  const flapGeoL = trackGeo(
    createTissueSheetGeometry(innerW * 0.56, innerD * 0.94, 0.024, 1.3)
  );
  const tissueFlapL = new THREE.Mesh(flapGeoL, tissueMat);
  tissueFlapL.position.set(-innerW * 0.21, baseFloorY + 0.23, 0);
  tissueFlapL.rotation.z = -0.09;
  baseGroup.add(tissueFlapL);

  const flapGeoR = trackGeo(
    createTissueSheetGeometry(innerW * 0.56, innerD * 0.94, 0.024, 2.7)
  );
  const tissueFlapR = new THREE.Mesh(flapGeoR, tissueMat);
  tissueFlapR.position.set(innerW * 0.21, baseFloorY + 0.25, 0.01);
  tissueFlapR.rotation.z = 0.08;
  baseGroup.add(tissueFlapR);

  // Tiny coral atelier seal wafer holding the tissue folds
  const innerSealGeo = trackGeo(new THREE.CylinderGeometry(0.11, 0.11, 0.014, 24));
  const innerSeal = new THREE.Mesh(innerSealGeo, sealMat);
  innerSeal.position.set(0, baseFloorY + 0.275, 0);
  baseGroup.add(innerSeal);

  // Warm interior point light (glows softly when lid opens)
  const interiorLight = new THREE.PointLight(0xffb585, 0, 4.2, 1.8);
  interiorLight.position.set(0, baseFloorY + 0.48, 0);
  baseGroup.add(interiorLight);

  // =========================================================
  // 3. BASE GROSGRAIN RIBBON BELLY-BAND
  // =========================================================
  const ribbonW = 0.19;
  const ribbonThick = 0.014;

  // Cross-wise ribbon strips around front, back, left, right, and bottom of base
  const stripFrontGeo = trackGeo(
    new THREE.BoxGeometry(ribbonW, baseWallHeight + 0.045, ribbonThick)
  );
  const stripFront = new THREE.Mesh(stripFrontGeo, ribbonMat);
  stripFront.position.set(
    0,
    baseFloorY + baseWallHeight * 0.5 + 0.01,
    boxDepth / 2 + 0.028
  );
  baseGroup.add(stripFront);

  const stripBack = new THREE.Mesh(stripFrontGeo, ribbonMat);
  stripBack.position.set(
    0,
    baseFloorY + baseWallHeight * 0.5 + 0.01,
    -boxDepth / 2 - 0.028
  );
  baseGroup.add(stripBack);

  const stripSideGeo = trackGeo(
    new THREE.BoxGeometry(ribbonThick, baseWallHeight + 0.045, ribbonW)
  );
  const stripLeft = new THREE.Mesh(stripSideGeo, ribbonMat);
  stripLeft.position.set(
    -boxWidth / 2 - 0.028,
    baseFloorY + baseWallHeight * 0.5 + 0.01,
    0
  );
  baseGroup.add(stripLeft);

  const stripRight = new THREE.Mesh(stripSideGeo, ribbonMat);
  stripRight.position.set(
    boxWidth / 2 + 0.028,
    baseFloorY + baseWallHeight * 0.5 + 0.01,
    0
  );
  baseGroup.add(stripRight);

  const stripBottomXGeo = trackGeo(
    new THREE.BoxGeometry(ribbonW, ribbonThick, boxDepth + 0.06)
  );
  const stripBottomX = new THREE.Mesh(stripBottomXGeo, ribbonMat);
  stripBottomX.position.set(0, baseFloorY - 0.022, 0);
  baseGroup.add(stripBottomX);

  const stripBottomZGeo = trackGeo(
    new THREE.BoxGeometry(boxWidth + 0.06, ribbonThick, ribbonW)
  );
  const stripBottomZ = new THREE.Mesh(stripBottomZGeo, ribbonMat);
  stripBottomZ.position.set(0, baseFloorY - 0.023, 0);
  baseGroup.add(stripBottomZ);

  // =========================================================
  // 4. TOP-HINGED LID GROUP (Pivoted at back top edge)
  // =========================================================
  const hingeZ = -boxDepth / 2 - 0.024;
  const lidPivot = new THREE.Group();
  lidPivot.name = "CollectorBoxLidPivot";
  lidPivot.position.set(0, baseTopRimY, hingeZ);
  breathGroup.add(lidPivot);

  // Offset all lid meshes by +boxDepth/2 + 0.024 so the back edge aligns with pivot (0,0,0)
  const lidCenterZ = -hingeZ;
  const lidWidth = boxWidth + 0.04;
  const lidDepth = boxDepth + 0.04;
  const lidSkirtHeight = 0.14;

  // Lid skirt (hollow rim)
  const lidSkirtShape = createRoundedRectShape(
    lidWidth,
    lidDepth,
    cornerRadius + 0.01
  );
  const lidSkirtHole = createRoundedRectPath(
    lidWidth - wallThickness * 1.1,
    lidDepth - wallThickness * 1.1,
    cornerRadius * 0.72
  );
  lidSkirtShape.holes.push(lidSkirtHole);

  const lidSkirtGeo = trackGeo(
    new THREE.ExtrudeGeometry(lidSkirtShape, {
      depth: lidSkirtHeight,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 3,
      curveSegments: 16,
    })
  );
  lidSkirtGeo.rotateX(-Math.PI / 2);
  const lidSkirtMesh = new THREE.Mesh(lidSkirtGeo, kraftOuterMat);
  lidSkirtMesh.position.set(0, -0.02, lidCenterZ);
  lidSkirtMesh.castShadow = true;
  lidSkirtMesh.receiveShadow = true;
  lidPivot.add(lidSkirtMesh);

  // Solid lid crown plate
  const lidTopShape = createRoundedRectShape(
    lidWidth,
    lidDepth,
    cornerRadius + 0.01
  );
  const lidTopGeo = trackGeo(
    new THREE.ExtrudeGeometry(lidTopShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.018,
      bevelSize: 0.018,
      bevelSegments: 3,
      curveSegments: 16,
    })
  );
  lidTopGeo.rotateX(-Math.PI / 2);
  const lidTopMesh = new THREE.Mesh(lidTopGeo, kraftOuterMat);
  lidTopMesh.position.set(0, lidSkirtHeight - 0.02, lidCenterZ);
  lidTopMesh.castShadow = true;
  lidTopMesh.receiveShadow = true;
  lidPivot.add(lidTopMesh);

  // Subtle debossed atelier frame on top of lid
  const lidInsetShape = createRoundedRectShape(
    lidWidth - 0.34,
    lidDepth - 0.34,
    cornerRadius * 0.6
  );
  const lidInsetGeo = trackGeo(
    new THREE.ExtrudeGeometry(lidInsetShape, {
      depth: 0.012,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
      curveSegments: 12,
    })
  );
  lidInsetGeo.rotateX(-Math.PI / 2);
  const lidInsetMesh = new THREE.Mesh(lidInsetGeo, kraftInnerMat);
  lidInsetMesh.position.set(0, lidSkirtHeight + 0.056, lidCenterZ);
  lidInsetMesh.receiveShadow = true;
  lidPivot.add(lidInsetMesh);

  // Brushed brass hinge spine accent at back edge
  const hingePinGeo = trackGeo(
    new THREE.CylinderGeometry(0.014, 0.014, boxWidth * 0.42, 12)
  );
  hingePinGeo.rotateZ(Math.PI / 2);
  const hingePin = new THREE.Mesh(hingePinGeo, brassAccentMat);
  hingePin.position.set(0, 0.0, 0.0);
  lidPivot.add(hingePin);

  // =========================================================
  // 5. LID RIBBON CROSS & SCULPTED 2-LOOP BOW
  // =========================================================
  const lidTopSurfaceY = lidSkirtHeight + 0.072;

  const lidRibbonZGeo = trackGeo(
    new THREE.BoxGeometry(ribbonW, ribbonThick, lidDepth + 0.044)
  );
  const lidRibbonZ = new THREE.Mesh(lidRibbonZGeo, ribbonMat);
  lidRibbonZ.position.set(0, lidTopSurfaceY, lidCenterZ);
  lidRibbonZ.castShadow = true;
  lidPivot.add(lidRibbonZ);

  const lidRibbonXGeo = trackGeo(
    new THREE.BoxGeometry(lidWidth + 0.044, ribbonThick + 0.002, ribbonW)
  );
  const lidRibbonX = new THREE.Mesh(lidRibbonXGeo, ribbonMat);
  lidRibbonX.position.set(0, lidTopSurfaceY + 0.002, lidCenterZ);
  lidRibbonX.castShadow = true;
  lidPivot.add(lidRibbonX);

  // Lid skirt ribbon wraps
  const lidSideRibbonGeo = trackGeo(
    new THREE.BoxGeometry(ribbonThick, lidSkirtHeight + 0.04, ribbonW)
  );
  const lidSideL = new THREE.Mesh(lidSideRibbonGeo, ribbonMat);
  lidSideL.position.set(
    -lidWidth / 2 - 0.018,
    lidSkirtHeight * 0.5 - 0.005,
    lidCenterZ
  );
  lidPivot.add(lidSideL);

  const lidSideR = new THREE.Mesh(lidSideRibbonGeo, ribbonMat);
  lidSideR.position.set(
    lidWidth / 2 + 0.018,
    lidSkirtHeight * 0.5 - 0.005,
    lidCenterZ
  );
  lidPivot.add(lidSideR);

  const lidFrontRibbonGeo = trackGeo(
    new THREE.BoxGeometry(ribbonW, lidSkirtHeight + 0.04, ribbonThick)
  );
  const lidFrontRibbon = new THREE.Mesh(lidFrontRibbonGeo, ribbonMat);
  lidFrontRibbon.position.set(
    0,
    lidSkirtHeight * 0.5 - 0.005,
    lidCenterZ + lidDepth / 2 + 0.018
  );
  lidPivot.add(lidFrontRibbon);

  // Sculpted 2-loop bow centered on top of the lid
  const bowGroup = new THREE.Group();
  bowGroup.position.set(0, lidTopSurfaceY + 0.01, lidCenterZ);
  bowGroup.rotation.y = Math.PI * 0.12;
  lidPivot.add(bowGroup);

  const bowLoopGeo = trackGeo(createBowLoopGeometry(0.42, 0.18, 0.15));

  const loopRight = new THREE.Mesh(bowLoopGeo, ribbonMat);
  loopRight.position.set(0.03, 0.01, 0);
  loopRight.rotation.z = 0.08;
  loopRight.castShadow = true;
  bowGroup.add(loopRight);

  const loopLeft = new THREE.Mesh(bowLoopGeo, ribbonMat);
  loopLeft.position.set(-0.03, 0.01, 0);
  loopLeft.rotation.y = Math.PI;
  loopLeft.rotation.z = 0.08;
  loopLeft.castShadow = true;
  bowGroup.add(loopLeft);

  // Central bow knot
  const knotGeo = trackGeo(new THREE.CylinderGeometry(0.068, 0.072, 0.16, 32));
  knotGeo.rotateX(Math.PI / 2);
  const knotMesh = new THREE.Mesh(knotGeo, ribbonMat);
  knotMesh.position.set(0, 0.042, 0);
  knotMesh.scale.set(1.15, 0.85, 1);
  knotMesh.castShadow = true;
  bowGroup.add(knotMesh);

  // Two draped ribbon tails with diagonal cut tips
  const tailGeo = trackGeo(new THREE.BoxGeometry(0.44, 0.012, 0.13));
  const tail1 = new THREE.Mesh(tailGeo, ribbonMat);
  tail1.position.set(0.22, 0.008, 0.12);
  tail1.rotation.y = -0.45;
  tail1.rotation.z = -0.04;
  tail1.castShadow = true;
  bowGroup.add(tail1);

  const tail2 = new THREE.Mesh(tailGeo, ribbonMat);
  tail2.position.set(-0.22, 0.008, -0.11);
  tail2.rotation.y = -0.42;
  tail2.rotation.z = 0.04;
  tail2.castShadow = true;
  bowGroup.add(tail2);

  // Atelier crest seal on the bow knot
  const topSealGeo = trackGeo(new THREE.CylinderGeometry(0.062, 0.062, 0.016, 36));
  const topSeal = new THREE.Mesh(topSealGeo, sealMat);
  topSeal.position.set(0, 0.098, 0);
  topSeal.rotation.y = -Math.PI * 0.12;
  bowGroup.add(topSeal);

  let currentOpen = 0;

  function setLidOpen(openAmount: number): void {
    const clamped = Math.max(0, Math.min(1, openAmount));
    currentOpen = clamped;
    lidPivot.rotation.x = -clamped * Math.PI * 0.58;
    interiorLight.intensity = clamped * 1.45;
    tissueMat.emissiveIntensity = 0.02 + clamped * 0.24;
  }

  function update(elapsed: number): void {
    // Subtle organic breathing & warm interior shimmer
    breathGroup.position.y = Math.sin(elapsed * 1.35) * 0.012;
    if (currentOpen > 0.02) {
      const shimmer = 1 + Math.sin(elapsed * 2.2) * 0.06;
      interiorLight.intensity = currentOpen * 1.45 * shimmer;
    }
  }

  function dispose(): void {
    for (const geo of geometries) {
      geo.dispose();
    }
    for (const mat of materials) {
      mat.dispose();
    }
    for (const texture of textures) {
      texture.dispose();
    }
  }

  return {
    group,
    setLidOpen,
    update,
    dispose,
  };
}
