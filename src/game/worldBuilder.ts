import * as THREE from 'three';
import {
  createAlarmClockTexture,
  createAlluvialClayTexture,
  createBedroomTileTexture,
  createCalendarTexture,
  createCorrugatedRoofTexture,
  createGrassTexture,
  createHazardTapeTexture,
  createHydroMapTexture,
  createKhanRanTexture,
  createPhoneScreenTexture,
  createRoadTexture,
  createWarningSignTexture,
  createWaterTexture,
  createWhirlpoolTexture,
} from './textures';

export interface ColliderBox {
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export interface CharacterRig {
  root: THREE.Group;
  head: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  baseHeadRotX: number;
}

export interface WorldRefs {
  waterMesh: THREE.Mesh;
  waterTexture: THREE.CanvasTexture;
  whirlpoolMesh: THREE.Mesh;
  hyacinths: Array<{ group: THREE.Group; speed: number; phase: number }>;
  phoneGroup: THREE.Group;
  phoneScreenMat: THREE.MeshStandardMaterial;
  ceilingFan: THREE.Group;
  waypointGroup: THREE.Group;
  waypointMat: THREE.MeshStandardMaterial;
  playerRig: CharacterRig;
  cobaRig: CharacterRig;
  myRig: CharacterRig;
  cohaiRig: CharacterRig;
  colliders: ColliderBox[];
  bankEdgeZ: (x: number) => number;
  phonePos: THREE.Vector3;
  cobaPos: THREE.Vector3;
  myPos: THREE.Vector3;
  cohaiPos: THREE.Vector3;
  disposables: Array<{ dispose: () => void }>;
}

// Concave riverbank edge along X (land is z > bankEdgeZ(x), river is z < bankEdgeZ(x))
export function bankEdgeZ(x: number): number {
  const base = -10.8 + Math.sin(x * 0.055) * 1.4;
  // Deep landslide scar centered at x = -4 (Cô Ba's house)
  const dx = (x + 4) / 6.2;
  const scar = Math.exp(-dx * dx) * 4.9;
  // Gentle curve approaching near Cô Hai's yard (x = -14.5)
  const dx2 = (x + 14.5) / 5.5;
  const bend2 = Math.exp(-dx2 * dx2) * 1.7;
  return base + scar + bend2;
}

function buildCompositeCharacter(opts: {
  shirtColor: number;
  pantsColor: number;
  skinColor?: number;
  hairColor?: number;
  vestColor?: number;
  scarfTex?: THREE.Texture;
  hasClipboard?: boolean;
  hasHairBun?: boolean;
  hasHelmet?: boolean;
  isMale?: boolean;
  sadPosture?: boolean;
}): CharacterRig {
  const skinColor = opts.skinColor ?? 0xd8a882;
  const hairColor = opts.hairColor ?? 0x1f1916;
  const root = new THREE.Group();

  const skinMat = new THREE.MeshStandardMaterial({ color: skinColor, roughness: 0.65, metalness: 0 });
  const shirtMat = new THREE.MeshStandardMaterial({ color: opts.shirtColor, roughness: 0.85, metalness: 0 });
  const pantsMat = new THREE.MeshStandardMaterial({ color: opts.pantsColor, roughness: 0.9, metalness: 0 });
  const hairMat = new THREE.MeshStandardMaterial({ color: hairColor, roughness: 0.78, metalness: 0.05 });
  const shoeMat = new THREE.MeshStandardMaterial({ color: 0x3b2f2a, roughness: 0.8, metalness: 0.05 });

  // Ground contact shadow disc
  const shadowMat = new THREE.MeshBasicMaterial({
    color: 0x1a1e16,
    transparent: true,
    opacity: 0.28,
    depthWrite: false,
  });
  const shadowDisc = new THREE.Mesh(new THREE.CircleGeometry(0.42, 16), shadowMat);
  shadowDisc.rotation.x = -Math.PI / 2;
  shadowDisc.position.y = 0.02;
  root.add(shadowDisc);

  // Legs (pivoted at hip)
  const makeLeg = (xOff: number) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(xOff, 0.78, 0);
    const thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.095, 0.72, 10), pantsMat);
    thigh.position.y = -0.36;
    thigh.castShadow = true;
    legGroup.add(thigh);
    const foot = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.09, 0.24), shoeMat);
    foot.position.set(0, -0.73, 0.05);
    legGroup.add(foot);
    return legGroup;
  };
  const leftLeg = makeLeg(-0.11);
  const rightLeg = makeLeg(0.11);
  root.add(leftLeg, rightLeg);

  // Torso (áo bà ba / field shirt)
  const torso = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.56, 0.24), shirtMat);
  torso.position.y = 1.06;
  torso.castShadow = true;
  root.add(torso);

  // Lower tunic flap for áo bà ba silhouette
  if (!opts.isMale) {
    const flap = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.22, 0.26), shirtMat);
    flap.position.y = 0.76;
    flap.castShadow = true;
    root.add(flap);
  }

  // Optional reflective vest for Chuyên gia My
  if (opts.vestColor !== undefined) {
    const vestMat = new THREE.MeshStandardMaterial({
      color: opts.vestColor,
      roughness: 0.55,
      metalness: 0.05,
    });
    const vest = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.48, 0.265), vestMat);
    vest.position.y = 1.08;
    vest.castShadow = true;
    root.add(vest);

    const stripeMat = new THREE.MeshStandardMaterial({
      color: 0xe2e8f0,
      roughness: 0.28,
      metalness: 0.65,
      emissive: 0x94a3b8,
      emissiveIntensity: 0.25,
    });
    const stripe1 = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.045, 0.275), stripeMat);
    stripe1.position.y = 1.0;
    const stripe2 = stripe1.clone();
    stripe2.position.y = 1.15;
    root.add(stripe1, stripe2);
  }

  // Optional checkered khăn rằn scarf for Cô Ba
  if (opts.scarfTex) {
    const scarfMat = new THREE.MeshStandardMaterial({
      map: opts.scarfTex,
      roughness: 0.92,
      metalness: 0,
    });
    const collar = new THREE.Mesh(new THREE.TorusGeometry(0.15, 0.045, 8, 16), scarfMat);
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.32, 0.01);
    root.add(collar);
    const tailL = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.34, 0.03), scarfMat);
    tailL.position.set(-0.08, 1.16, 0.14);
    tailL.rotation.z = 0.08;
    const tailR = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.03), scarfMat);
    tailR.position.set(0.09, 1.19, 0.14);
    tailR.rotation.z = -0.1;
    root.add(tailL, tailR);
  }

  // Arms
  const makeArm = (xOff: number) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(xOff, 1.29, 0);
    const sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.058, 0.44, 8), shirtMat);
    sleeve.position.y = -0.22;
    sleeve.castShadow = true;
    armGroup.add(sleeve);
    const hand = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), skinMat);
    hand.position.y = -0.46;
    armGroup.add(hand);
    return armGroup;
  };
  const leftArm = makeArm(-0.26);
  const rightArm = makeArm(0.26);

  if (opts.hasClipboard) {
    rightArm.rotation.x = -0.85;
    rightArm.rotation.z = -0.12;
    const board = new THREE.Mesh(
      new THREE.BoxGeometry(0.22, 0.3, 0.02),
      new THREE.MeshStandardMaterial({ color: 0x78350f, roughness: 0.72 }),
    );
    board.position.set(0, -0.46, 0.12);
    board.rotation.x = 0.55;
    rightArm.add(board);
    const paper = new THREE.Mesh(
      new THREE.BoxGeometry(0.18, 0.24, 0.01),
      new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.9 }),
    );
    paper.position.set(0, -0.45, 0.132);
    paper.rotation.x = 0.55;
    rightArm.add(paper);
  } else if (opts.sadPosture) {
    leftArm.rotation.x = -0.35;
    rightArm.rotation.x = -0.35;
    leftArm.rotation.z = 0.1;
    rightArm.rotation.z = -0.1;
  }

  root.add(leftArm, rightArm);

  // Head group (pivoted at neck for nodding when speaking)
  const head = new THREE.Group();
  head.position.set(0, 1.38, 0);
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.12, 8), skinMat);
  neck.position.y = 0.03;
  head.add(neck);
  const skull = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), skinMat);
  skull.position.y = 0.2;
  skull.castShadow = true;
  head.add(skull);

  // Hair cap
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.18, 12, 10, 0, Math.PI * 2, 0, Math.PI * 0.58),
    hairMat,
  );
  hairCap.position.y = 0.22;
  head.add(hairCap);

  if (opts.hasHairBun) {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.085, 10, 8), hairMat);
    bun.position.set(0, 0.21, -0.17);
    head.add(bun);
  }

  if (opts.hasHelmet) {
    const helmetMat = new THREE.MeshStandardMaterial({
      color: 0xf8fafc,
      roughness: 0.28,
      metalness: 0.1,
    });
    const dome = new THREE.Mesh(
      new THREE.SphereGeometry(0.205, 14, 10, 0, Math.PI * 2, 0, Math.PI * 0.54),
      helmetMat,
    );
    dome.position.y = 0.24;
    head.add(dome);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.025, 16), helmetMat);
    brim.position.set(0, 0.235, 0.03);
    head.add(brim);
  }

  // Simple expressive eyes
  const eyeMat = new THREE.MeshBasicMaterial({ color: 0x111827 });
  const eyeL = new THREE.Mesh(new THREE.SphereGeometry(0.02, 6, 6), eyeMat);
  eyeL.position.set(-0.06, 0.21, 0.155);
  const eyeR = eyeL.clone();
  eyeR.position.x = 0.06;
  head.add(eyeL, eyeR);

  const baseHeadRotX = opts.sadPosture ? 0.16 : 0;
  head.rotation.x = baseHeadRotX;
  root.add(head);

  return { root, head, leftArm, rightArm, leftLeg, rightLeg, baseHeadRotX };
}

function buildBananaTree(leanAngle = 0.15, scale = 1): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x6b8c42, roughness: 0.85 });
  const leafMat = new THREE.MeshStandardMaterial({
    color: 0x3b7a2d,
    roughness: 0.65,
    side: THREE.DoubleSide,
  });

  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.16, 2.8, 8), trunkMat);
  trunk.position.y = 1.4;
  trunk.castShadow = true;
  g.add(trunk);

  // Broad drooping banana fronds
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + 0.3;
    const leafPivot = new THREE.Group();
    leafPivot.position.y = 2.7;
    leafPivot.rotation.y = a;
    const leafShape = new THREE.Shape();
    leafShape.moveTo(0, 0);
    leafShape.quadraticCurveTo(0.32, 0.85, 0.08, 2.05);
    leafShape.quadraticCurveTo(-0.02, 2.15, -0.08, 2.05);
    leafShape.quadraticCurveTo(-0.32, 0.85, 0, 0);
    const leafGeo = new THREE.ShapeGeometry(leafShape, 6);
    const leaf = new THREE.Mesh(leafGeo, leafMat);
    leaf.rotation.x = 1.05 + (i % 2) * 0.25;
    leaf.castShadow = true;
    leafPivot.add(leaf);
    g.add(leafPivot);
  }
  g.rotation.x = -leanAngle;
  g.scale.setScalar(scale);
  return g;
}

function buildCoconutPalm(height = 7.5): THREE.Group {
  const g = new THREE.Group();
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 0, 0),
    new THREE.Vector3(0.35, height * 0.35, -0.25),
    new THREE.Vector3(0.6, height * 0.72, -0.6),
    new THREE.Vector3(0.45, height, -0.95),
  ]);
  const trunkGeo = new THREE.TubeGeometry(curve, 10, 0.22, 7, false);
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7c5a40, roughness: 0.92 });
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  trunk.castShadow = true;
  g.add(trunk);

  const crownPos = curve.getPoint(1);
  const frondMat = new THREE.MeshStandardMaterial({
    color: 0x2e6f31,
    roughness: 0.72,
    side: THREE.DoubleSide,
  });
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const pivot = new THREE.Group();
    pivot.position.copy(crownPos);
    pivot.rotation.y = a;
    const blade = new THREE.Mesh(new THREE.ConeGeometry(0.42, 3.1, 4), frondMat);
    blade.scale.set(1, 1, 0.14);
    blade.position.set(0, -0.25, 1.35);
    blade.rotation.x = Math.PI * 0.58;
    pivot.add(blade);
    g.add(pivot);
  }
  return g;
}

function buildHyacinthCluster(): THREE.Group {
  const g = new THREE.Group();
  const leafMat = new THREE.MeshStandardMaterial({ color: 0x4b8f38, roughness: 0.6 });
  const flowerMat = new THREE.MeshStandardMaterial({ color: 0x9b72cf, roughness: 0.55 });
  const count = 4 + Math.floor(Math.random() * 4);
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const rad = Math.random() * 0.65;
    const pad = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.16, 0.12, 7), leafMat);
    pad.position.set(Math.cos(ang) * rad, 0.04, Math.sin(ang) * rad);
    pad.scale.set(1 + Math.random() * 0.4, 1, 1 + Math.random() * 0.35);
    g.add(pad);
    if (i % 3 === 0) {
      const bloom = new THREE.Mesh(new THREE.ConeGeometry(0.08, 0.22, 6), flowerMat);
      bloom.position.set(pad.position.x, 0.2, pad.position.z);
      g.add(bloom);
    }
  }
  return g;
}

export function buildWorld(scene: THREE.Scene, maxAnisotropy: number): WorldRefs {
  const disposables: Array<{ dispose: () => void }> = [];
  const colliders: ColliderBox[] = [];

  const grassTex = createGrassTexture(maxAnisotropy);
  const roadTex = createRoadTexture(maxAnisotropy);
  const clayTex = createAlluvialClayTexture(maxAnisotropy);
  const waterTex = createWaterTexture(maxAnisotropy);
  const whirlpoolTex = createWhirlpoolTexture();
  const roofRedTex = createCorrugatedRoofTexture('#9e3c30', maxAnisotropy);
  const roofBlueTex = createCorrugatedRoofTexture('#3d6a87', maxAnisotropy);
  const roofRustTex = createCorrugatedRoofTexture('#8c4330', maxAnisotropy);
  const tileTex = createBedroomTileTexture(maxAnisotropy);
  const hazardTex = createHazardTapeTexture(maxAnisotropy);
  const khanRanTex = createKhanRanTexture();
  const clockTex = createAlarmClockTexture();
  const phoneTex = createPhoneScreenTexture();
  const calTex = createCalendarTexture();
  const hydroMapTex = createHydroMapTexture();
  const signTex = createWarningSignTexture();

  disposables.push(
    grassTex, roadTex, clayTex, waterTex, whirlpoolTex,
    roofRedTex, roofBlueTex, roofRustTex, tileTex,
    hazardTex, khanRanTex, clockTex, phoneTex, calTex, hydroMapTex, signTex,
  );

  // --- 1. TERRAIN & CONCAVE ALLUVIAL RIVERBANK ---
  const segX = 96;
  const landMat = new THREE.MeshStandardMaterial({
    map: grassTex,
    roughness: 0.94,
    metalness: 0,
  });
  const cliffMat = new THREE.MeshStandardMaterial({
    map: clayTex,
    roughness: 0.96,
    metalness: 0,
    side: THREE.DoubleSide,
  });

  // Main land deck extending from bankEdgeZ(x) back to z = +82
  const landGeo = new THREE.PlaneGeometry(160, 100, segX, 16);
  landGeo.rotateX(-Math.PI / 2);
  const posAttr = landGeo.attributes.position;
  for (let i = 0; i < posAttr.count; i++) {
    const x = posAttr.getX(i);
    // map v from [-50..50] to [bankEdgeZ(x)..76]
    const rawZ = posAttr.getZ(i);
    const t = (rawZ + 50) / 100;
    const edgeZ = bankEdgeZ(x);
    const z = THREE.MathUtils.lerp(edgeZ, 78, t);
    posAttr.setZ(i, z);
    // subtle natural slope near very back away from river
    const y = t < 0.04 ? -0.18 * (1 - t / 0.04) : Math.sin(x * 0.09) * 0.04 * t;
    posAttr.setY(i, y);
  }
  landGeo.computeVertexNormals();
  const landMesh = new THREE.Mesh(landGeo, landMat);
  landMesh.receiveShadow = true;
  scene.add(landMesh);

  // Vertical / steep eroded alluvial clay riverbank wall dropping into Vàm Nao river
  const cliffGeo = new THREE.PlaneGeometry(160, 3.2, segX, 4);
  const cPos = cliffGeo.attributes.position;
  for (let i = 0; i < cPos.count; i++) {
    const x = cPos.getX(i);
    const rawY = cPos.getY(i); // [-1.6 .. +1.6]
    const t = (rawY + 1.6) / 3.2; // 0 bottom, 1 top
    const topZ = bankEdgeZ(x);
    // Slight undercut inward at mid-bottom near Cô Ba's landslide zone
    const scarFactor = Math.exp(-Math.pow((x + 4) / 7.5, 2));
    const undercut = scarFactor * Math.sin(t * Math.PI) * 0.65;
    cPos.setY(i, THREE.MathUtils.lerp(-3.2, -0.02, t));
    cPos.setZ(i, topZ - (1 - t) * (1.2 - scarFactor * 0.9) + undercut);
  }
  cliffGeo.computeVertexNormals();
  const cliffMesh = new THREE.Mesh(cliffGeo, cliffMat);
  cliffMesh.receiveShadow = true;
  scene.add(cliffMesh);

  // Distant opposite riverbank (across Vàm Nao river)
  const oppGeo = new THREE.PlaneGeometry(190, 42, 32, 4);
  oppGeo.rotateX(-Math.PI / 2);
  const oppMesh = new THREE.Mesh(oppGeo, landMat);
  oppMesh.position.set(0, 0.35, -72);
  oppMesh.receiveShadow = true;
  scene.add(oppMesh);
  const oppCliff = new THREE.Mesh(new THREE.BoxGeometry(190, 3.0, 2), cliffMat);
  oppCliff.position.set(0, -1.1, -51.2);
  scene.add(oppCliff);

  // --- 2. VÀM NAO RIVER SURFACE, WHIRLPOOL & HYACINTHS ---
  const waterGeo = new THREE.PlaneGeometry(200, 62, 48, 20);
  waterGeo.rotateX(-Math.PI / 2);
  const waterMat = new THREE.MeshStandardMaterial({
    map: waterTex,
    roughness: 0.24,
    metalness: 0.14,
    transparent: true,
    opacity: 0.94,
  });
  const waterMesh = new THREE.Mesh(waterGeo, waterMat);
  waterMesh.position.set(0, -1.65, -24);
  waterMesh.receiveShadow = true;
  scene.add(waterMesh);

  // Swirling whirlpool right behind Cô Ba's house
  const whirlpoolMat = new THREE.MeshBasicMaterial({
    map: whirlpoolTex,
    transparent: true,
    depthWrite: false,
    opacity: 0.92,
  });
  const whirlpoolMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.8, 8.8), whirlpoolMat);
  whirlpoolMesh.rotation.x = -Math.PI / 2;
  whirlpoolMesh.position.set(-4, -1.6, -12.6);
  scene.add(whirlpoolMesh);

  // Floating water hyacinth (lục bình) clusters
  const hyacinths: WorldRefs['hyacinths'] = [];
  for (let i = 0; i < 18; i++) {
    const h = buildHyacinthCluster();
    h.position.set(-55 + Math.random() * 110, -1.64, -14 - Math.random() * 26);
    scene.add(h);
    hyacinths.push({
      group: h,
      speed: 1.0 + Math.random() * 1.1,
      phase: Math.random() * Math.PI * 2,
    });
  }

  // --- 3. VILLAGE ROAD (CONNECTING ALL 4 AREAS) ---
  const roadMat = new THREE.MeshStandardMaterial({
    map: roadTex,
    roughness: 0.92,
    metalness: 0,
    polygonOffset: true,
    polygonOffsetFactor: -1,
  });
  const road = new THREE.Mesh(new THREE.PlaneGeometry(110, 4.2), roadMat);
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, 0.03, 1.8);
  road.receiveShadow = true;
  scene.add(road);

  // Driveway path connecting player's home porch to the road
  const drivePath = new THREE.Mesh(new THREE.PlaneGeometry(3.4, 3.6), roadMat);
  drivePath.rotation.x = -Math.PI / 2;
  drivePath.position.set(-24, 0.032, 4.4);
  drivePath.receiveShadow = true;
  scene.add(drivePath);

  // --- 4. AREA 1: PLAYER'S BEDROOM / HOME (x = -24, z = 8.8) ---
  const homeX = -24;
  const homeZ = 8.8;
  const homeW = 6.8;
  const homeD = 5.6;
  const wallH = 3.2;

  const homeGroup = new THREE.Group();
  homeGroup.position.set(homeX, 0, homeZ);
  scene.add(homeGroup);

  const floorMat = new THREE.MeshStandardMaterial({ map: tileTex, roughness: 0.58 });
  const wallMat = new THREE.MeshStandardMaterial({ color: 0xf4ecdc, roughness: 0.88 });
  const dadoMat = new THREE.MeshStandardMaterial({ color: 0x7c5c43, roughness: 0.78 });
  const woodMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.72 });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(homeW, 0.14, homeD), floorMat);
  floor.position.y = 0.07;
  floor.receiveShadow = true;
  homeGroup.add(floor);

  // Front porch
  const porch = new THREE.Mesh(new THREE.BoxGeometry(homeW, 0.12, 1.6), new THREE.MeshStandardMaterial({ color: 0xcabaa4, roughness: 0.85 }));
  porch.position.set(0, 0.06, -homeD / 2 - 0.8);
  porch.receiveShadow = true;
  homeGroup.add(porch);

  // Back wall (+Z)
  const backWall = new THREE.Mesh(new THREE.BoxGeometry(homeW, wallH, 0.2), wallMat);
  backWall.position.set(0, wallH / 2, homeD / 2 - 0.1);
  backWall.castShadow = true;
  backWall.receiveShadow = true;
  homeGroup.add(backWall);

  // Left wall (-X)
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.2, wallH, homeD), wallMat);
  leftWall.position.set(-homeW / 2 + 0.1, wallH / 2, 0);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;
  homeGroup.add(leftWall);

  // Right wall (+X) with sunny window opening
  const rBottom = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.0, homeD), wallMat);
  rBottom.position.set(homeW / 2 - 0.1, 0.5, 0);
  const rTop = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.75, homeD), wallMat);
  rTop.position.set(homeW / 2 - 0.1, wallH - 0.375, 0);
  const rLeft = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.45, 1.6), wallMat);
  rLeft.position.set(homeW / 2 - 0.1, 1.725, -homeD / 2 + 0.8);
  const rRight = new THREE.Mesh(new THREE.BoxGeometry(0.2, 1.45, 1.6), wallMat);
  rRight.position.set(homeW / 2 - 0.1, 1.725, homeD / 2 - 0.8);
  homeGroup.add(rBottom, rTop, rLeft, rRight);

  // Front wall (-Z) with wide doorway opening (2.0m wide)
  const fLeft = new THREE.Mesh(new THREE.BoxGeometry(2.4, wallH, 0.2), wallMat);
  fLeft.position.set(-homeW / 2 + 1.2, wallH / 2, -homeD / 2 + 0.1);
  fLeft.castShadow = true;
  const fRight = new THREE.Mesh(new THREE.BoxGeometry(2.4, wallH, 0.2), wallMat);
  fRight.position.set(homeW / 2 - 1.2, wallH / 2, -homeD / 2 + 0.1);
  fRight.castShadow = true;
  const fLintel = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.85, 0.2), wallMat);
  fLintel.position.set(0, wallH - 0.425, -homeD / 2 + 0.1);
  homeGroup.add(fLeft, fRight, fLintel);

  // Open wooden door swung inward
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.05, 2.3, 0.08), woodMat);
  door.position.set(-1.05, 1.15, -homeD / 2 + 0.65);
  door.rotation.y = Math.PI * 0.42;
  homeGroup.add(door);

  // Wood dado trim inside
  const dadoBack = new THREE.Mesh(new THREE.BoxGeometry(homeW - 0.4, 0.85, 0.04), dadoMat);
  dadoBack.position.set(0, 0.56, homeD / 2 - 0.22);
  homeGroup.add(dadoBack);

  // Roof (semi-transparent/high pitched corrugated roof so camera inside feels airy)
  const roofMatHome = new THREE.MeshStandardMaterial({ map: roofBlueTex, roughness: 0.52, metalness: 0.35 });
  const roofSlabL = new THREE.Mesh(new THREE.BoxGeometry(homeW + 0.9, 0.12, 4.3), roofMatHome);
  roofSlabL.position.set(0, wallH + 0.82, -1.65);
  roofSlabL.rotation.x = 0.28;
  roofSlabL.castShadow = true;
  const roofSlabR = new THREE.Mesh(new THREE.BoxGeometry(homeW + 0.9, 0.12, 4.3), roofMatHome);
  roofSlabR.position.set(0, wallH + 0.82, 1.65);
  roofSlabR.rotation.x = -0.28;
  roofSlabR.castShadow = true;
  homeGroup.add(roofSlabL, roofSlabR);

  // Porch pillars
  for (const px of [-homeW / 2 + 0.25, homeW / 2 - 0.25]) {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, wallH, 10), wallMat);
    col.position.set(px, wallH / 2, -homeD / 2 - 1.45);
    col.castShadow = true;
    homeGroup.add(col);
  }

  // Bed (left back corner)
  const bedFrame = new THREE.Mesh(new THREE.BoxGeometry(2.1, 0.42, 1.45), woodMat);
  bedFrame.position.set(-2.0, 0.35, 1.55);
  const headboard = new THREE.Mesh(new THREE.BoxGeometry(0.12, 1.05, 1.48), woodMat);
  headboard.position.set(-3.02, 0.65, 1.55);
  const mattress = new THREE.Mesh(
    new THREE.BoxGeometry(1.96, 0.18, 1.32),
    new THREE.MeshStandardMaterial({ color: 0xfaf8f2, roughness: 0.9 }),
  );
  mattress.position.set(-1.98, 0.62, 1.55);
  const blanket = new THREE.Mesh(
    new THREE.BoxGeometry(1.25, 0.22, 1.36),
    new THREE.MeshStandardMaterial({ color: 0x3f7b7a, roughness: 0.92 }),
  );
  blanket.position.set(-1.6, 0.64, 1.55);
  const pillow = new THREE.Mesh(
    new THREE.BoxGeometry(0.42, 0.14, 0.72),
    new THREE.MeshStandardMaterial({ color: 0xe6d4bc, roughness: 0.88 }),
  );
  pillow.position.set(-2.68, 0.76, 1.55);
  homeGroup.add(bedFrame, headboard, mattress, blanket, pillow);

  // Nightstand + Alarm Clock displaying 08:45
  const nightStand = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.56, 0.55), woodMat);
  nightStand.position.set(-2.55, 0.42, 0.25);
  homeGroup.add(nightStand);
  const clockBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.28, 0.15, 0.12),
    new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.4, metalness: 0.2 }),
  );
  clockBody.position.set(-2.55, 0.78, 0.25);
  clockBody.rotation.y = Math.PI * 0.25;
  const clockFace = new THREE.Mesh(
    new THREE.PlaneGeometry(0.24, 0.12),
    new THREE.MeshStandardMaterial({
      map: clockTex,
      emissiveMap: clockTex,
      emissive: 0xffffff,
      emissiveIntensity: 0.85,
      roughness: 0.2,
    }),
  );
  clockFace.position.set(0, 0, 0.062);
  clockBody.add(clockFace);
  homeGroup.add(clockBody);

  // Study Table + Vibrating Glowing Smartphone
  const tableTop = new THREE.Mesh(new THREE.BoxGeometry(1.35, 0.07, 0.75), woodMat);
  tableTop.position.set(2.05, 0.78, -0.35);
  homeGroup.add(tableTop);
  for (const [lx, lz] of [[1.48, -0.64], [2.62, -0.64], [1.48, -0.06], [2.62, -0.06]]) {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.72, 0.06), woodMat);
    leg.position.set(lx, 0.42, lz);
    homeGroup.add(leg);
  }
  const phoneGroup = new THREE.Group();
  phoneGroup.position.set(1.9, 0.84, -0.38);
  const phoneBody = new THREE.Mesh(
    new THREE.BoxGeometry(0.14, 0.02, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.25, metalness: 0.55 }),
  );
  const phoneScreenMat = new THREE.MeshStandardMaterial({
    map: phoneTex,
    emissiveMap: phoneTex,
    emissive: 0x5eead4,
    emissiveIntensity: 1.4,
    roughness: 0.15,
  });
  const phoneScreen = new THREE.Mesh(new THREE.PlaneGeometry(0.12, 0.23), phoneScreenMat);
  phoneScreen.rotation.x = -Math.PI / 2;
  phoneScreen.position.y = 0.012;
  phoneGroup.add(phoneBody, phoneScreen);
  homeGroup.add(phoneGroup);

  // Wall calendar showing Tháng 4 / 2017
  const calMesh = new THREE.Mesh(
    new THREE.PlaneGeometry(0.62, 0.78),
    new THREE.MeshStandardMaterial({ map: calTex, roughness: 0.85 }),
  );
  calMesh.position.set(1.15, 1.85, homeD / 2 - 0.22);
  calMesh.rotation.y = Math.PI;
  homeGroup.add(calMesh);

  // Ceiling fan
  const ceilingFan = new THREE.Group();
  ceilingFan.position.set(0, 2.95, 0);
  const fanHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.14, 0.14, 0.16, 12),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.35, metalness: 0.4 }),
  );
  ceilingFan.add(fanHub);
  for (let i = 0; i < 3; i++) {
    const b = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.02, 0.14),
      new THREE.MeshStandardMaterial({ color: 0xcbd5e1, roughness: 0.45 }),
    );
    b.position.set(Math.cos((i * Math.PI * 2) / 3) * 0.52, -0.02, Math.sin((i * Math.PI * 2) / 3) * 0.52);
    b.rotation.y = -(i * Math.PI * 2) / 3;
    ceilingFan.add(b);
  }
  homeGroup.add(ceilingFan);

  // Warm interior sun glow light
  const roomLight = new THREE.PointLight(0xfff1d6, 3.2, 10, 1.5);
  roomLight.position.set(1.5, 2.5, -0.4);
  homeGroup.add(roomLight);

  // Player home wall colliders (leaving wide 2m doorway at x=-24)
  colliders.push(
    { minX: homeX - homeW / 2, maxX: homeX + homeW / 2, minZ: homeZ + homeD / 2 - 0.3, maxZ: homeZ + homeD / 2 + 0.2 },
    { minX: homeX - homeW / 2 - 0.2, maxX: homeX - homeW / 2 + 0.35, minZ: homeZ - homeD / 2, maxZ: homeZ + homeD / 2 },
    { minX: homeX + homeW / 2 - 0.35, maxX: homeX + homeW / 2 + 0.2, minZ: homeZ - homeD / 2, maxZ: homeZ + homeD / 2 },
    { minX: homeX - homeW / 2, maxX: homeX - 1.0, minZ: homeZ - homeD / 2 - 0.2, maxZ: homeZ - homeD / 2 + 0.3 },
    { minX: homeX + 1.0, maxX: homeX + homeW / 2, minZ: homeZ - homeD / 2 - 0.2, maxZ: homeZ - homeD / 2 + 0.3 },
  );

  // --- 5. AREA 2: HIỆN TRƯỜNG SẠT LỞ NHÀ CÔ BA (x = -4) ---
  const cobaSite = new THREE.Group();
  cobaSite.position.set(-4, 0, 0);
  scene.add(cobaSite);

  const plasterMat = new THREE.MeshStandardMaterial({ color: 0xe9dec8, roughness: 0.9 });
  const crackedSlabMat = new THREE.MeshStandardMaterial({ color: 0x9ca3af, roughness: 0.92 });
  const redRoofMat = new THREE.MeshStandardMaterial({ map: roofRedTex, roughness: 0.56, metalness: 0.38, side: THREE.DoubleSide });
  const rustRoofMat = new THREE.MeshStandardMaterial({ map: roofRustTex, roughness: 0.68, metalness: 0.42, side: THREE.DoubleSide });

  // Remaining front half of Cô Ba's house perched on the landslide edge
  const cobaSlab = new THREE.Mesh(new THREE.BoxGeometry(6.4, 0.22, 3.2), crackedSlabMat);
  cobaSlab.position.set(0, 0.11, -5.0);
  cobaSlab.receiveShadow = true;
  cobaSite.add(cobaSlab);

  const cobaFrontWall = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.8, 0.22), plasterMat);
  cobaFrontWall.position.set(0, 1.45, -3.55);
  cobaFrontWall.castShadow = true;
  cobaSite.add(cobaFrontWall);

  // Doorway dark recess
  const cobaDoorHole = new THREE.Mesh(
    new THREE.BoxGeometry(1.15, 2.0, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x2a241e, roughness: 0.95 }),
  );
  cobaDoorHole.position.set(-0.8, 1.1, -3.55);
  cobaSite.add(cobaDoorHole);

  const cobaSideL = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.8, 2.9), plasterMat);
  cobaSideL.position.set(-3.0, 1.45, -4.95);
  cobaSideL.castShadow = true;
  const cobaSideR = new THREE.Mesh(new THREE.BoxGeometry(0.22, 2.4, 2.1), plasterMat);
  cobaSideR.position.set(3.0, 1.25, -4.55);
  cobaSideR.rotation.x = -0.06;
  cobaSite.add(cobaSideL, cobaSideR);

  // Front half roof slightly sagging toward river
  const cobaRoof = new THREE.Mesh(new THREE.BoxGeometry(7.0, 0.1, 3.6), redRoofMat);
  cobaRoof.position.set(0, 2.85, -5.0);
  cobaRoof.rotation.x = -0.14;
  cobaRoof.rotation.z = -0.03;
  cobaRoof.castShadow = true;
  cobaSite.add(cobaRoof);

  // Collapsed back half tilted & sliding into Vàm Nao river!
  const fallenSlab = new THREE.Mesh(new THREE.BoxGeometry(4.6, 0.26, 3.8), crackedSlabMat);
  fallenSlab.position.set(-0.2, -0.95, -8.3);
  fallenSlab.rotation.set(0.46, 0.12, -0.14);
  fallenSlab.castShadow = true;
  cobaSite.add(fallenSlab);

  const fallenSlab2 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.24, 2.4), crackedSlabMat);
  fallenSlab2.position.set(2.2, -1.35, -9.2);
  fallenSlab2.rotation.set(0.62, -0.25, 0.18);
  cobaSite.add(fallenSlab2);

  // Twisted corrugated metal roof sheets fallen into water edge
  const twistedRoof1 = new THREE.Mesh(new THREE.BoxGeometry(4.2, 0.08, 2.8), rustRoofMat);
  twistedRoof1.position.set(-1.1, -0.55, -8.6);
  twistedRoof1.rotation.set(0.55, 0.3, -0.28);
  twistedRoof1.castShadow = true;
  const twistedRoof2 = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.08, 2.4), redRoofMat);
  twistedRoof2.position.set(2.1, -1.15, -9.5);
  twistedRoof2.rotation.set(0.42, -0.35, 0.22);
  cobaSite.add(twistedRoof1, twistedRoof2);

  // Fallen bricks, rafters, concrete rubble chunks
  const brickMat = new THREE.MeshStandardMaterial({ color: 0xa14933, roughness: 0.92 });
  for (let i = 0; i < 16; i++) {
    const r = new THREE.Mesh(
      new THREE.BoxGeometry(0.32 + Math.random() * 0.45, 0.18 + Math.random() * 0.22, 0.28 + Math.random() * 0.38),
      i % 3 === 0 ? brickMat : crackedSlabMat,
    );
    r.position.set(-3.2 + Math.random() * 6.4, -0.45 - Math.random() * 1.15, -6.5 - Math.random() * 3.8);
    r.rotation.set(Math.random() * 1.2, Math.random() * 3, Math.random() * 1.1);
    cobaSite.add(r);
  }
  // Wooden beams sticking out
  for (let i = 0; i < 5; i++) {
    const beam = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.12, 3.2), woodMat);
    beam.position.set(-2.5 + i * 1.3, -0.35 - (i % 2) * 0.45, -7.8 - Math.random() * 0.8);
    beam.rotation.set(0.48 + i * 0.06, (i - 2) * 0.18, 0.1);
    cobaSite.add(beam);
  }

  // Leaning banana trees right on the eroded bank edge
  const banana1 = buildBananaTree(0.46, 1.05);
  banana1.position.set(5.2, -0.15, -7.2);
  banana1.rotation.z = -0.2;
  cobaSite.add(banana1);
  const banana2 = buildBananaTree(0.55, 0.95);
  banana2.position.set(-5.3, -0.12, -7.5);
  banana2.rotation.z = 0.22;
  cobaSite.add(banana2);
  const banana3 = buildBananaTree(0.32, 0.88);
  banana3.position.set(6.5, 0, -8.5);
  cobaSite.add(banana3);

  // Red-white hazard tape barrier strung on bamboo stakes around Cô Ba's danger zone
  const stakeMat = new THREE.MeshStandardMaterial({ color: 0xb08b53, roughness: 0.9 });
  const tapeMat = new THREE.MeshStandardMaterial({
    map: hazardTex,
    roughness: 0.55,
    side: THREE.DoubleSide,
  });
  const fencePts = [
    new THREE.Vector3(-6.2, 0, -2.5),
    new THREE.Vector3(-3.0, 0, -2.3),
    new THREE.Vector3(0.2, 0, -2.2),
    new THREE.Vector3(3.4, 0, -2.4),
    new THREE.Vector3(5.6, 0, -3.6),
  ];
  for (let i = 0; i < fencePts.length; i++) {
    const p = fencePts[i];
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.065, 1.25, 7), stakeMat);
    post.position.set(p.x, 0.62, p.z);
    post.castShadow = true;
    cobaSite.add(post);
    if (i < fencePts.length - 1) {
      const next = fencePts[i + 1];
      const len = p.distanceTo(next);
      const mid = p.clone().add(next).multiplyScalar(0.5);
      const ang = Math.atan2(next.z - p.z, next.x - p.x);
      const tape = new THREE.Mesh(new THREE.PlaneGeometry(len, 0.14), tapeMat);
      tape.position.set(mid.x, 0.98, mid.z);
      tape.rotation.y = -ang;
      const tapeLow = tape.clone();
      tapeLow.position.y = 0.56;
      cobaSite.add(tape, tapeLow);
    }
  }

  // Yellow Warning Signboard
  const signPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.75, 8), new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.5, roughness: 0.4 }));
  signPost.position.set(3.4, 0.87, -2.2);
  const signBoard = new THREE.Mesh(
    new THREE.BoxGeometry(1.1, 0.82, 0.05),
    new THREE.MeshStandardMaterial({ map: signTex, roughness: 0.45 }),
  );
  signBoard.position.set(3.4, 1.55, -2.18);
  cobaSite.add(signPost, signBoard);

  // Cô Ba's salvaged basket (giỏ đồ đạc ít ỏi) beside her
  const basketGroup = new THREE.Group();
  basketGroup.position.set(-1.1, 0, -1.2);
  const basketBody = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.24, 0.42, 12),
    new THREE.MeshStandardMaterial({ color: 0x2a6f97, roughness: 0.6 }),
  );
  basketBody.position.y = 0.21;
  const clothFold = new THREE.Mesh(
    new THREE.BoxGeometry(0.34, 0.18, 0.28),
    new THREE.MeshStandardMaterial({ color: 0xd97706, roughness: 0.92 }),
  );
  clothFold.position.set(0.04, 0.44, 0);
  clothFold.rotation.y = 0.35;
  const kettle = new THREE.Mesh(
    new THREE.SphereGeometry(0.11, 10, 8),
    new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 }),
  );
  kettle.position.set(-0.14, 0.44, 0.06);
  basketGroup.add(basketBody, clothFold, kettle);
  cobaSite.add(basketGroup);

  // Safety collider keeping player on safe side of hazard tape
  colliders.push({ minX: -10.5, maxX: 2.0, minZ: -12, maxZ: -2.4 });

  // --- 6. AREA 3: TRẠM KHẢO SÁT ĐỊA CHẤT TẠM (CHUYÊN GIA MY, x = 18) ---
  const surveyGroup = new THREE.Group();
  surveyGroup.position.set(18, 0, -5.0);
  scene.add(surveyGroup);

  const metalPoleMat = new THREE.MeshStandardMaterial({ color: 0x94a3b8, metalness: 0.72, roughness: 0.32 });
  const tarpMat = new THREE.MeshStandardMaterial({ color: 0x0f766e, roughness: 0.65, side: THREE.DoubleSide });
  for (const [px, pz] of [[-2.3, -1.6], [2.3, -1.6], [-2.3, 1.6], [2.3, 1.6]]) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 2.7, 8), metalPoleMat);
    pole.position.set(px, 1.35, pz);
    pole.castShadow = true;
    surveyGroup.add(pole);
  }
  const tarp = new THREE.Mesh(new THREE.ConeGeometry(3.45, 0.85, 4), tarpMat);
  tarp.rotation.y = Math.PI / 4;
  tarp.position.set(0, 3.05, 0);
  tarp.scale.set(1.05, 1, 0.82);
  tarp.castShadow = true;
  surveyGroup.add(tarp);

  // Folding table + Hydrological Contour Map
  const fTableTop = new THREE.Mesh(
    new THREE.BoxGeometry(2.3, 0.07, 1.15),
    new THREE.MeshStandardMaterial({ color: 0xe2e8f0, roughness: 0.55 }),
  );
  fTableTop.position.set(0, 0.82, 0.1);
  fTableTop.castShadow = true;
  surveyGroup.add(fTableTop);
  for (const [tx, tz] of [[-0.95, -0.38], [0.95, -0.38], [-0.95, 0.58], [0.95, 0.58]]) {
    const tLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.82, 6), metalPoleMat);
    tLeg.position.set(tx, 0.41, tz);
    surveyGroup.add(tLeg);
  }
  const hydroMap = new THREE.Mesh(
    new THREE.PlaneGeometry(1.45, 0.92),
    new THREE.MeshStandardMaterial({ map: hydroMapTex, roughness: 0.72 }),
  );
  hydroMap.rotation.x = -Math.PI / 2;
  hydroMap.position.set(-0.22, 0.865, 0.1);
  surveyGroup.add(hydroMap);

  // Soil sample jars on table
  const jarMat = new THREE.MeshStandardMaterial({ color: 0x7a472c, roughness: 0.55 });
  const jar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.22, 10), jarMat);
  jar1.position.set(0.78, 0.96, -0.15);
  const jar2 = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.18, 10), new THREE.MeshStandardMaterial({ color: 0x8d6e52, roughness: 0.6 }));
  jar2.position.set(0.92, 0.94, 0.18);
  surveyGroup.add(jar1, jar2);

  // Tripod Total Station (máy đo đạc trắc địa) beside station pointing toward river bend
  const tripodGroup = new THREE.Group();
  tripodGroup.position.set(-3.1, 0, -0.5);
  const yellowMat = new THREE.MeshStandardMaterial({ color: 0xeab308, roughness: 0.38, metalness: 0.22 });
  for (let i = 0; i < 3; i++) {
    const a = (i * Math.PI * 2) / 3;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.02, 1.45, 6), yellowMat);
    leg.position.set(Math.cos(a) * 0.32, 0.66, Math.sin(a) * 0.32);
    leg.rotation.z = Math.cos(a) * 0.36;
    leg.rotation.x = -Math.sin(a) * 0.36;
    tripodGroup.add(leg);
  }
  const headBase = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.12, 0.08, 12), metalPoleMat);
  headBase.position.y = 1.32;
  const stationBody = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.28, 0.2), yellowMat);
  stationBody.position.y = 1.5;
  const lens = new THREE.Mesh(
    new THREE.CylinderGeometry(0.055, 0.055, 0.28, 12),
    new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.2, metalness: 0.75 }),
  );
  lens.rotation.z = Math.PI / 2;
  lens.position.set(-0.08, 1.52, -0.05);
  tripodGroup.add(headBase, stationBody, lens);
  surveyGroup.add(tripodGroup);

  // Orange safety cones
  const coneMat = new THREE.MeshStandardMaterial({ color: 0xea580c, roughness: 0.5 });
  for (const [cx, cz] of [[-2.7, 2.2], [2.4, 2.2], [-3.8, -1.6]]) {
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.2, 0.52, 10), coneMat);
    cone.position.set(cx, 0.26, cz);
    surveyGroup.add(cone);
  }

  colliders.push({ minX: 16.5, maxX: 19.5, minZ: -5.8, maxZ: -4.1 });

  // --- 7. AREA 4: NHÀ CÔ HAI & HÀNG RÀO (x = -14.5, z = -5.6) ---
  const coHaiHouse = new THREE.Group();
  coHaiHouse.position.set(-14.5, 0, -5.6);
  scene.add(coHaiHouse);

  const chWallMat = new THREE.MeshStandardMaterial({ color: 0xdbe6d5, roughness: 0.86 });
  const chBody = new THREE.Mesh(new THREE.BoxGeometry(6.2, 2.9, 4.4), chWallMat);
  chBody.position.y = 1.45;
  chBody.castShadow = true;
  chBody.receiveShadow = true;
  coHaiHouse.add(chBody);

  const chRoofL = new THREE.Mesh(new THREE.BoxGeometry(6.8, 0.12, 3.0), new THREE.MeshStandardMaterial({ map: roofBlueTex, roughness: 0.5, metalness: 0.3 }));
  chRoofL.position.set(0, 3.25, -1.25);
  chRoofL.rotation.x = -0.34;
  chRoofL.castShadow = true;
  const chRoofR = chRoofL.clone();
  chRoofR.position.set(0, 3.25, 1.25);
  chRoofR.rotation.x = 0.34;
  coHaiHouse.add(chRoofL, chRoofR);

  // Porch & Door facing road (+Z)
  const chDoor = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.08), woodMat);
  chDoor.position.set(0, 1.05, 2.22);
  const chWinL = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.0, 0.08), new THREE.MeshStandardMaterial({ color: 0x3b6070, roughness: 0.25, metalness: 0.3 }));
  chWinL.position.set(-1.85, 1.55, 2.22);
  const chWinR = chWinL.clone();
  chWinR.position.x = 1.85;
  coHaiHouse.add(chDoor, chWinL, chWinR);

  // Bamboo front fence with open gate at x = 0 (local)
  const fenceMat = new THREE.MeshStandardMaterial({ color: 0x9c7b4c, roughness: 0.88 });
  const addFenceSpan = (xStart: number, xEnd: number, zPos: number) => {
    const len = Math.abs(xEnd - xStart);
    const mid = (xStart + xEnd) / 2;
    const railTop = new THREE.Mesh(new THREE.BoxGeometry(len, 0.08, 0.06), fenceMat);
    railTop.position.set(mid, 0.92, zPos);
    const railLow = railTop.clone();
    railLow.position.y = 0.42;
    coHaiHouse.add(railTop, railLow);
    const count = Math.max(2, Math.floor(len / 0.45));
    for (let i = 0; i <= count; i++) {
      const p = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 1.15, 6), fenceMat);
      p.position.set(xStart + (i / count) * (xEnd - xStart), 0.57, zPos);
      coHaiHouse.add(p);
    }
  };
  addFenceSpan(-3.4, -0.8, 3.8);
  addFenceSpan(0.8, 3.4, 3.8);

  // Potted marigold flowers at Cô Hai's gate
  const potMat = new THREE.MeshStandardMaterial({ color: 0x9a4b2c, roughness: 0.85 });
  const marigoldMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.7 });
  for (const px of [-0.95, 0.95]) {
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.16, 0.28, 10), potMat);
    pot.position.set(px, 0.14, 3.9);
    const bush = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), new THREE.MeshStandardMaterial({ color: 0x3b7a2d, roughness: 0.8 }));
    bush.position.set(px, 0.36, 3.9);
    const blossom = new THREE.Mesh(new THREE.SphereGeometry(0.09, 6, 6), marigoldMat);
    blossom.position.set(px + 0.05, 0.5, 3.92);
    coHaiHouse.add(pot, bush, blossom);
  }

  colliders.push({ minX: -17.8, maxX: -11.2, minZ: -8.0, maxZ: -3.2 });

  // --- 8. BACKGROUND LUSH MEKONG VEGETATION & NEIGHBOR HOUSES ---
  const palmSpots: Array<[number, number, number]> = [
    [-34, 6, 7.6], [-32, -8, 8.2], [-22, -10.5, 6.8], [-11, 14, 8.0],
    [4, 10.5, 7.4], [12, 13, 8.4], [25, -7.8, 7.8], [29, 7.5, 7.2],
    [-38, -56, 8.5], [-20, -58, 9.0], [-5, -55, 8.2], [11, -57, 8.8], [28, -56, 8.0], [42, -59, 9.2],
  ];
  for (const [x, z, h] of palmSpots) {
    const palm = buildCoconutPalm(h);
    palm.position.set(x, z < -40 ? 0.35 : 0, z);
    palm.rotation.y = Math.random() * Math.PI * 2;
    scene.add(palm);
  }

  // Instanced foliage shrubs for lush Mekong greenery (zero GC, fast draw calls)
  const bushGeo = new THREE.DodecahedronGeometry(0.85, 1);
  const bushMat = new THREE.MeshStandardMaterial({ color: 0x457335, roughness: 0.9 });
  const bushCount = 46;
  const bushes = new THREE.InstancedMesh(bushGeo, bushMat, bushCount);
  const dummy = new THREE.Object3D();
  const colorTmp = new THREE.Color();
  for (let i = 0; i < bushCount; i++) {
    const bx = i < 32 ? -42 + Math.random() * 84 : -55 + Math.random() * 110;
    const bz = i < 32 ? 12 + Math.random() * 24 : -54 - Math.random() * 18;
    const sc = 0.75 + Math.random() * 0.9;
    dummy.position.set(bx, bz < -40 ? 0.55 : 0.32 * sc, bz);
    dummy.scale.set(sc * 1.25, sc * 0.75, sc * 1.15);
    dummy.rotation.y = Math.random() * Math.PI;
    dummy.updateMatrix();
    bushes.setMatrixAt(i, dummy.matrix);
    colorTmp.setHSL(0.27 + (Math.random() - 0.5) * 0.05, 0.38, 0.28 + Math.random() * 0.14);
    bushes.setColorAt(i, colorTmp);
  }
  bushes.instanceMatrix.needsUpdate = true;
  if (bushes.instanceColor) bushes.instanceColor.needsUpdate = true;
  bushes.computeBoundingSphere();
  scene.add(bushes);

  // Additional simple background house silhouettes east/west along road
  const addBgHouse = (x: number, z: number, roofTex: THREE.CanvasTexture) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    const body = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 2.8, 4.2),
      new THREE.MeshStandardMaterial({ color: 0xebe3d3, roughness: 0.9 }),
    );
    body.position.y = 1.4;
    const roof = new THREE.Mesh(
      new THREE.ConeGeometry(4.3, 1.8, 4),
      new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.65 }),
    );
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 3.6;
    roof.scale.set(1.15, 1, 0.88);
    g.add(body, roof);
    scene.add(g);
  };
  addBgHouse(10, 12.5, roofRedTex);
  addBgHouse(29, 11.2, roofBlueTex);
  addBgHouse(-36, 10.6, roofRustTex);

  // --- 9. CHARACTERS ---
  const playerRig = buildCompositeCharacter({
    shirtColor: 0x2b6cb0,
    pantsColor: 0x1e293b,
    isMale: true,
  });
  playerRig.root.position.set(-24, 0, 9.2);
  scene.add(playerRig.root);

  const cobaPos = new THREE.Vector3(-4.0, 0, -1.0);
  const cobaRig = buildCompositeCharacter({
    shirtColor: 0x5c3c28, // áo bà ba nâu
    pantsColor: 0x18181b, // quần lụa đen
    scarfTex: khanRanTex,
    hasHairBun: true,
    sadPosture: true,
  });
  cobaRig.root.position.copy(cobaPos);
  scene.add(cobaRig.root);

  const myPos = new THREE.Vector3(18.0, 0, -2.1);
  const myRig = buildCompositeCharacter({
    shirtColor: 0xbae6fd,
    pantsColor: 0x57534e,
    vestColor: 0xea580c, // áo gile phản quang
    hasClipboard: true,
    hasHelmet: true,
  });
  myRig.root.position.copy(myPos);
  scene.add(myRig.root);

  const cohaiPos = new THREE.Vector3(-14.5, 0, -0.5);
  const cohaiRig = buildCompositeCharacter({
    shirtColor: 0x3b7a57, // áo bà ba xanh lá dịu
    pantsColor: 0x1c1917,
    hasHairBun: true,
  });
  cohaiRig.root.position.copy(cohaiPos);
  scene.add(cohaiRig.root);

  // --- 10. FLOATING 3D WAYPOINT BEACON ---
  const waypointGroup = new THREE.Group();
  const waypointMat = new THREE.MeshStandardMaterial({
    color: 0xd97706,
    emissive: 0xb45309,
    emissiveIntensity: 0.7,
    roughness: 0.25,
    metalness: 0.2,
  });
  const arrowCone = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.75, 4), waypointMat);
  arrowCone.rotation.x = Math.PI;
  const arrowRing = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.045, 8, 20), waypointMat);
  arrowRing.rotation.x = Math.PI / 2;
  arrowRing.position.y = 0.55;
  waypointGroup.add(arrowCone, arrowRing);
  scene.add(waypointGroup);

  const phonePos = new THREE.Vector3(homeX + 1.9, 0.85, homeZ - 0.38);

  return {
    waterMesh,
    waterTexture: waterTex,
    whirlpoolMesh,
    hyacinths,
    phoneGroup,
    phoneScreenMat,
    ceilingFan,
    waypointGroup,
    waypointMat,
    playerRig,
    cobaRig,
    myRig,
    cohaiRig,
    colliders,
    bankEdgeZ,
    phonePos,
    cobaPos,
    myPos,
    cohaiPos,
    disposables,
  };
}
