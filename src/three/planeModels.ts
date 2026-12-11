import * as THREE from "three";

export interface PlanePalette {
  fuselage: string;
  wings: string;
  tail: string;
  nose: string;
  stripe: string;
}

export const DEFAULT_PLANE_PALETTE: PlanePalette = {
  fuselage: "#f8fafc",
  wings: "#0284c7",
  tail: "#ea580c",
  nose: "#f59e0b",
  stripe: "#0ea5e9",
};

export interface PlaneRig {
  root: THREE.Group;
  propeller: THREE.Group;
  turbineFans: THREE.Group[];
  fuselageMat: THREE.MeshStandardMaterial;
  wingMat: THREE.MeshStandardMaterial;
  tailMat: THREE.MeshStandardMaterial;
  noseMat: THREE.MeshStandardMaterial;
  stripeMat: THREE.MeshStandardMaterial;
  wingHighlightRings: THREE.Mesh[];
}

function createProceduralGrainTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.fillStyle = "#888888";
    ctx.fillRect(0, 0, 128, 128);
    for (let y = 0; y < 128; y += 2) {
      const shade = 120 + Math.floor(Math.sin(y * 0.45) * 14);
      ctx.fillStyle = `rgb(${shade},${shade},${shade})`;
      ctx.fillRect(0, y, 128, 1);
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

export function buildAirlinerGroup(
  palette: PlanePalette,
  isSoftwareGl: boolean
): PlaneRig {
  const root = new THREE.Group();
  const bumpTex = createProceduralGrainTexture();

  const fuselageMat = new THREE.MeshStandardMaterial({
    color: palette.fuselage,
    roughness: 0.35,
    metalness: 0.15,
    bumpMap: bumpTex,
    bumpScale: 0.008,
  });

  const wingMat = new THREE.MeshStandardMaterial({
    color: palette.wings,
    roughness: 0.28,
    metalness: 0.25,
    bumpMap: bumpTex,
    bumpScale: 0.006,
  });

  const tailMat = new THREE.MeshStandardMaterial({
    color: palette.tail,
    roughness: 0.4,
    metalness: 0.18,
  });

  const noseMat = new THREE.MeshStandardMaterial({
    color: palette.nose,
    roughness: 0.2,
    metalness: 0.72,
  });

  const stripeMat = new THREE.MeshStandardMaterial({
    color: palette.stripe,
    roughness: 0.32,
    metalness: 0.2,
  });

  const darkMetalMat = new THREE.MeshStandardMaterial({
    color: "#334155",
    roughness: 0.25,
    metalness: 0.85,
  });

  const tireMat = new THREE.MeshStandardMaterial({
    color: "#1e293b",
    roughness: 0.85,
    metalness: 0.05,
  });

  const glassMat = new THREE.MeshPhysicalMaterial({
    color: "#0f172a",
    roughness: 0.08,
    metalness: 0.12,
    clearcoat: 1.0,
    transparent: true,
    opacity: isSoftwareGl ? 0.65 : 0.88,
  });

  // 1. Primary Silhouette: Sculpted Fuselage via LatheGeometry (aligned along Z, nose at -Z)
  const lathePoints: THREE.Vector2[] = [
    new THREE.Vector2(0.0, 2.38),
    new THREE.Vector2(0.18, 2.25),
    new THREE.Vector2(0.42, 1.82),
    new THREE.Vector2(0.56, 1.22),
    new THREE.Vector2(0.6, 0.35),
    new THREE.Vector2(0.58, -0.75),
    new THREE.Vector2(0.44, -1.7),
    new THREE.Vector2(0.22, -2.42),
    new THREE.Vector2(0.06, -2.72),
    new THREE.Vector2(0.0, -2.75),
  ];
  const fuselageGeo = new THREE.LatheGeometry(lathePoints, 28);
  fuselageGeo.rotateX(-Math.PI / 2); // +Y becomes -Z (nose forward at -Z)
  const fuselageMesh = new THREE.Mesh(fuselageGeo, fuselageMat);
  fuselageMesh.castShadow = !isSoftwareGl;
  fuselageMesh.receiveShadow = true;
  root.add(fuselageMesh);

  // 2. Nose Spinner Cap (flush with nose tip)
  const noseCapGeo = new THREE.ConeGeometry(0.19, 0.36, 20);
  noseCapGeo.rotateX(-Math.PI / 2);
  const noseCap = new THREE.Mesh(noseCapGeo, noseMat);
  noseCap.position.set(0, 0, -2.44);
  noseCap.castShadow = !isSoftwareGl;
  root.add(noseCap);

  // 3. Nose Propeller (spins gently for visual motion & thrust cue)
  const propeller = new THREE.Group();
  propeller.position.set(0, 0, -2.62);
  const bladeShape = new THREE.Shape();
  bladeShape.moveTo(-0.04, 0);
  bladeShape.quadraticCurveTo(-0.075, 0.35, -0.02, 0.7);
  bladeShape.quadraticCurveTo(0.04, 0.72, 0.045, 0.3);
  bladeShape.lineTo(0.03, 0);
  const bladeGeo = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.02,
    bevelEnabled: true,
    bevelThickness: 0.008,
    bevelSize: 0.008,
    bevelSegments: 2,
  });
  for (let i = 0; i < 3; i++) {
    const blade = new THREE.Mesh(bladeGeo, darkMetalMat);
    blade.rotation.z = (i * Math.PI * 2) / 3;
    blade.rotation.y = 0.25;
    propeller.add(blade);
  }
  root.add(propeller);

  // 4. Secondary Silhouette: Airfoil Wings (curved top, flatter bottom — Lesson Plan CCQ!)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, 0);
  wingShape.lineTo(2.9, 0.55);
  wingShape.lineTo(3.05, 0.88);
  wingShape.lineTo(0.2, 1.05);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.1,
    bevelEnabled: true,
    bevelThickness: 0.035,
    bevelSize: 0.04,
    bevelSegments: 3,
  });
  wingGeo.rotateX(Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.position.set(0.35, -0.06, -0.35);
  rightWing.rotation.z = 0.06;
  rightWing.castShadow = !isSoftwareGl;
  rightWing.receiveShadow = true;
  root.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.scale.x = -1;
  leftWing.position.set(-0.35, -0.06, -0.35);
  leftWing.rotation.z = -0.06;
  leftWing.castShadow = !isSoftwareGl;
  leftWing.receiveShadow = true;
  root.add(leftWing);

  // Wingtip winglets (accent detail)
  const wingletGeo = new THREE.BoxGeometry(0.08, 0.34, 0.32);
  const leftWinglet = new THREE.Mesh(wingletGeo, tailMat);
  leftWinglet.position.set(-3.32, 0.24, 0.35);
  leftWinglet.rotation.z = 0.2;
  root.add(leftWinglet);

  const rightWinglet = new THREE.Mesh(wingletGeo, tailMat);
  rightWinglet.position.set(3.32, 0.24, 0.35);
  rightWinglet.rotation.z = -0.2;
  root.add(rightWinglet);

  // 5. Tail Vertical Fin (anchored cleanly into tailcone)
  const finShape = new THREE.Shape();
  finShape.moveTo(0, 0);
  finShape.lineTo(0.85, 0);
  finShape.lineTo(1.15, 1.08);
  finShape.lineTo(0.65, 1.12);
  finShape.closePath();

  const finGeo = new THREE.ExtrudeGeometry(finShape, {
    depth: 0.08,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  finGeo.rotateY(Math.PI / 2);
  const tailFin = new THREE.Mesh(finGeo, tailMat);
  tailFin.position.set(-0.04, 0.06, 2.48);
  tailFin.castShadow = !isSoftwareGl;
  root.add(tailFin);

  // 6. Horizontal Tailplanes (anchored into tailcone)
  const hTailShape = new THREE.Shape();
  hTailShape.moveTo(0, 0);
  hTailShape.lineTo(1.15, 0.26);
  hTailShape.lineTo(1.22, 0.52);
  hTailShape.lineTo(0.05, 0.52);
  hTailShape.closePath();
  const hTailGeo = new THREE.ExtrudeGeometry(hTailShape, {
    depth: 0.06,
    bevelEnabled: true,
    bevelThickness: 0.02,
    bevelSize: 0.02,
    bevelSegments: 2,
  });
  hTailGeo.rotateX(Math.PI / 2);

  const rTail = new THREE.Mesh(hTailGeo, tailMat);
  rTail.position.set(0.08, 0.06, 1.98);
  root.add(rTail);
  const lTail = new THREE.Mesh(hTailGeo, tailMat);
  lTail.scale.x = -1;
  lTail.position.set(-0.08, 0.06, 1.98);
  root.add(lTail);

  // 7. Cockpit Windshield Canopy (streamlined wrap on upper nose)
  const windshieldGeo = new THREE.SphereGeometry(
    0.42,
    18,
    12,
    0,
    Math.PI,
    0,
    Math.PI * 0.52
  );
  windshieldGeo.rotateX(-Math.PI * 0.35);
  const windshield = new THREE.Mesh(windshieldGeo, glassMat);
  windshield.position.set(0, 0.2, -1.42);
  windshield.scale.set(0.84, 0.72, 0.98);
  root.add(windshield);

  // 8. Fuselage Decorative Stripe & Flush Side Passenger Windows
  const stripeGeo = new THREE.CylinderGeometry(0.606, 0.606, 2.05, 24, 1, true);
  stripeGeo.rotateX(Math.PI / 2);
  const stripe = new THREE.Mesh(stripeGeo, stripeMat);
  stripe.position.set(0, -0.02, 0.1);
  stripe.scale.set(1, 0.2, 1);
  root.add(stripe);

  const windowGeo = new THREE.BoxGeometry(0.05, 0.13, 0.15);
  const windowsInstanced = new THREE.InstancedMesh(windowGeo, glassMat, 14);
  const dummy = new THREE.Object3D();
  for (let i = 0; i < 7; i++) {
    const wz = -0.92 + i * 0.28;
    const wx = wz > 0.2 ? 0.545 : wz < -0.6 ? 0.54 : 0.575;
    // Left side windows
    dummy.position.set(-wx, 0.13, wz);
    dummy.updateMatrix();
    windowsInstanced.setMatrixAt(i * 2, dummy.matrix);
    // Right side windows
    dummy.position.set(wx, 0.13, wz);
    dummy.updateMatrix();
    windowsInstanced.setMatrixAt(i * 2 + 1, dummy.matrix);
  }
  windowsInstanced.instanceMatrix.needsUpdate = true;
  windowsInstanced.computeBoundingSphere();
  root.add(windowsInstanced);

  // 9. Twin Underwing Jet Engines + Spinning Turbine Fans
  const turbineFans: THREE.Group[] = [];
  const nacelleGeo = new THREE.CylinderGeometry(0.21, 0.24, 0.84, 20);
  nacelleGeo.rotateX(Math.PI / 2);
  const intakeRingGeo = new THREE.TorusGeometry(0.22, 0.035, 10, 20);

  [-1.35, 1.35].forEach((xPos) => {
    const engineGroup = new THREE.Group();
    engineGroup.position.set(xPos, -0.24, -0.22);

    const nacelle = new THREE.Mesh(nacelleGeo, darkMetalMat);
    nacelle.castShadow = !isSoftwareGl;
    engineGroup.add(nacelle);

    const intakeRing = new THREE.Mesh(intakeRingGeo, noseMat);
    intakeRing.position.set(0, 0, -0.42);
    engineGroup.add(intakeRing);

    const pylon = new THREE.Mesh(
      new THREE.BoxGeometry(0.1, 0.22, 0.44),
      wingMat
    );
    pylon.position.set(0, 0.18, 0.04);
    engineGroup.add(pylon);

    const fanGroup = new THREE.Group();
    fanGroup.position.set(0, 0, -0.42);
    for (let b = 0; b < 6; b++) {
      const fBlade = new THREE.Mesh(
        new THREE.BoxGeometry(0.04, 0.17, 0.02),
        noseMat
      );
      fBlade.rotation.z = (b * Math.PI) / 3;
      fanGroup.add(fBlade);
    }
    engineGroup.add(fanGroup);
    turbineFans.push(fanGroup);
    root.add(engineGroup);
  });

  // 10. Landing Gear Struts & Wheels (tucked neatly underneath)
  const wheelGeo = new THREE.TorusGeometry(0.1, 0.045, 10, 16);
  wheelGeo.rotateY(Math.PI / 2);
  const strutGeo = new THREE.CylinderGeometry(0.025, 0.025, 0.28, 8);
  [
    [0, -0.62, -1.45],
    [-0.55, -0.62, 0.25],
    [0.55, -0.62, 0.25],
  ].forEach(([gx, gy, gz]) => {
    const strut = new THREE.Mesh(strutGeo, darkMetalMat);
    strut.position.set(gx, gy + 0.12, gz);
    root.add(strut);
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.position.set(gx, gy, gz);
    root.add(wheel);
  });

  // Subtle wing highlight rings (used during Pre-Watching designer feature highlight)
  const wingHighlightRings: THREE.Mesh[] = [];
  const ringGeo = new THREE.TorusGeometry(0.32, 0.03, 10, 24);
  ringGeo.rotateX(Math.PI / 2);
  const ringMat = new THREE.MeshStandardMaterial({
    color: "#38bdf8",
    emissive: "#0284c7",
    emissiveIntensity: 0.9,
  });
  [-1.6, 1.6].forEach((rx) => {
    const r = new THREE.Mesh(ringGeo, ringMat);
    r.position.set(rx, 0.15, 0.15);
    r.visible = false;
    root.add(r);
    wingHighlightRings.push(r);
  });

  return {
    root,
    propeller,
    turbineFans,
    fuselageMat,
    wingMat,
    tailMat,
    noseMat,
    stripeMat,
    wingHighlightRings,
  };
}

export function buildPaperPlaneGroup(palette: PlanePalette): {
  root: THREE.Group;
  wingMat: THREE.MeshStandardMaterial;
  keelMat: THREE.MeshStandardMaterial;
} {
  const root = new THREE.Group();

  const wingMat = new THREE.MeshStandardMaterial({
    color: palette.fuselage === "#f8fafc" ? "#ffffff" : palette.fuselage,
    roughness: 0.72,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const keelMat = new THREE.MeshStandardMaterial({
    color: palette.wings,
    roughness: 0.65,
    metalness: 0.05,
    side: THREE.DoubleSide,
  });

  const stripeMat = new THREE.MeshStandardMaterial({
    color: palette.tail,
    roughness: 0.5,
    metalness: 0.08,
  });

  // Left & Right Delta Paper Wings (with crisp dihedral angle)
  const wingShape = new THREE.Shape();
  wingShape.moveTo(0, -2.1); // Nose tip
  wingShape.lineTo(1.75, 1.35);
  wingShape.lineTo(0.25, 1.15);
  wingShape.lineTo(0, 1.3);
  wingShape.closePath();

  const wingGeo = new THREE.ExtrudeGeometry(wingShape, {
    depth: 0.035,
    bevelEnabled: true,
    bevelThickness: 0.01,
    bevelSize: 0.01,
    bevelSegments: 1,
  });
  wingGeo.rotateX(Math.PI / 2);

  const rightWing = new THREE.Mesh(wingGeo, wingMat);
  rightWing.rotation.z = 0.16;
  rightWing.position.set(0.02, 0.05, 0);
  root.add(rightWing);

  const leftWing = new THREE.Mesh(wingGeo, wingMat);
  leftWing.scale.x = -1;
  leftWing.rotation.z = -0.16;
  leftWing.position.set(-0.02, 0.05, 0);
  root.add(leftWing);

  // Center Folded Keel
  const keelShape = new THREE.Shape();
  keelShape.moveTo(-2.1, 0);
  keelShape.lineTo(1.28, 0);
  keelShape.lineTo(1.15, -0.58);
  keelShape.closePath();
  const keelGeo = new THREE.ExtrudeGeometry(keelShape, {
    depth: 0.04,
    bevelEnabled: false,
  });
  keelGeo.rotateY(Math.PI / 2);
  const keel = new THREE.Mesh(keelGeo, keelMat);
  keel.position.set(-0.02, 0.02, 0);
  root.add(keel);

  // Outer wingtip folds (Workbook Step 5)
  const tipGeo = new THREE.BoxGeometry(0.04, 0.24, 1.45);
  const rTip = new THREE.Mesh(tipGeo, stripeMat);
  rTip.position.set(1.66, 0.42, 0.65);
  rTip.rotation.y = 0.44;
  root.add(rTip);

  const lTip = new THREE.Mesh(tipGeo, stripeMat);
  lTip.position.set(-1.66, 0.42, 0.65);
  lTip.rotation.y = -0.44;
  root.add(lTip);

  return { root, wingMat, keelMat };
}

export interface ForceArrowSet {
  group: THREE.Group;
  thrust: THREE.Group;
  lift: THREE.Group;
  weight: THREE.Group;
  drag: THREE.Group;
}

function createArrowMesh(colorHex: string): THREE.Group {
  const g = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({
    color: colorHex,
    emissive: colorHex,
    emissiveIntensity: 0.28,
    roughness: 0.3,
    metalness: 0.15,
  });
  const shaft = new THREE.Mesh(
    new THREE.CylinderGeometry(0.11, 0.11, 1.1, 14),
    mat
  );
  shaft.position.y = 0.55;
  g.add(shaft);

  const head = new THREE.Mesh(new THREE.ConeGeometry(0.28, 0.52, 16), mat);
  head.position.y = 1.32;
  g.add(head);
  return g;
}

export function buildForceArrowsGroup(): ForceArrowSet {
  const group = new THREE.Group();

  const thrust = createArrowMesh("#ea580c");
  thrust.rotation.x = -Math.PI / 2; // points -Z (forward)
  thrust.position.set(0, 0, -2.95);
  group.add(thrust);

  const lift = createArrowMesh("#0284c7");
  lift.position.set(0, 0.95, 0); // points +Y (up)
  group.add(lift);

  const weight = createArrowMesh("#dc2626");
  weight.rotation.z = Math.PI; // points -Y (down)
  weight.position.set(0, -0.95, 0);
  group.add(weight);

  const drag = createArrowMesh("#7c3aed");
  drag.rotation.x = Math.PI / 2; // points +Z (backward)
  drag.position.set(0, 0.15, 2.95);
  group.add(drag);

  return { group, thrust, lift, weight, drag };
}
