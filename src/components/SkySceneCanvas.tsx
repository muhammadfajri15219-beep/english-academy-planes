import { useEffect, useRef } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  buildAirlinerGroup,
  buildForceArrowsGroup,
  buildPaperPlaneGroup,
  PlanePalette,
} from "../three/planeModels";
import {
  ForceSettings,
  FlightInput,
  FlightPlaneState,
  stepFlightPlane,
} from "../game/flightPhysics";

export type CameraPreset =
  | "title"
  | "hidden-sky"
  | "reveal-flyby"
  | "force-lab"
  | "paint-shop"
  | "test-flight";

export interface SkySceneProps {
  cameraPreset: CameraPreset;
  planePalette: PlanePalette;
  planeType: "airliner" | "paper";
  showForceArrows: boolean;
  highlightWings: boolean;
  forces: ForceSettings;
  flightActive: boolean;
  flightInputRef: React.RefObject<FlightInput>;
  onRingCollected?: (totalRings: number) => void;
  onFlightTelemetry?: (speed: number, altitude: number) => void;
  isPaused: boolean;
}

// Module-scope scratch math objects to maintain zero GC in the 60fps loop
const _camTargetPos = new THREE.Vector3();
const _camTargetLook = new THREE.Vector3();
const _currentLook = new THREE.Vector3(0, 1.5, 0);
const _dummy = new THREE.Object3D();
const _ringWorldPos = new THREE.Vector3();

function detectSoftwareGl(): boolean {
  try {
    const canvas = document.createElement("canvas");
    const gl = canvas.getContext("webgl2") as WebGL2RenderingContext | null;
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

export function SkySceneCanvas(props: SkySceneProps) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const propsRef = useRef<SkySceneProps>(props);
  propsRef.current = props;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareGl();

    const scene = new THREE.Scene();
    scene.background = new THREE.Color("#dbeafe");
    scene.fog = new THREE.FogExp2("#dbeafe", 0.0082);

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const camera = new THREE.PerspectiveCamera(48, width / height, 0.1, 260);
    camera.position.set(6.5, 4.2, 8.2);
    camera.lookAt(_currentLook);

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.setSize(width, height);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
    renderer.setPixelRatio(
      isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2)
    );
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.dataset.testid = "sky-webgl-canvas";

    container.appendChild(renderer.domElement);

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmremGenerator.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmremGenerator.dispose();

    // Three-point warm/cool studio outdoor rig
    const hemiLight = new THREE.HemisphereLight(0x93c5fd, 0xfef3c7, 0.85);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff4d6, 1.85);
    sunLight.position.set(16, 24, 14);
    sunLight.castShadow = !isSoftwareGl;
    sunLight.shadow.mapSize.width = 1024;
    sunLight.shadow.mapSize.height = 1024;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 75;
    sunLight.shadow.camera.left = -16;
    sunLight.shadow.camera.right = 16;
    sunLight.shadow.camera.top = 16;
    sunLight.shadow.camera.bottom = -16;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0xbae6fd, 0.7);
    rimLight.position.set(-14, 8, -16);
    scene.add(rimLight);

    // Build Sky Island Runway Landmark below the flight path (y = -8)
    const islandGroup = new THREE.Group();
    islandGroup.position.set(0, -8.5, -4);

    const islandUnderGeo = new THREE.LatheGeometry(
      [
        new THREE.Vector2(0, -6.5),
        new THREE.Vector2(4.5, -4.5),
        new THREE.Vector2(11.5, -1.6),
        new THREE.Vector2(14.5, 0),
        new THREE.Vector2(0, 0),
      ],
      24
    );
    const islandRockMat = new THREE.MeshStandardMaterial({
      color: "#c29b70",
      roughness: 0.88,
      metalness: 0.05,
    });
    const islandRock = new THREE.Mesh(islandUnderGeo, islandRockMat);
    islandGroup.add(islandRock);

    const grassTopGeo = new THREE.CylinderGeometry(14.5, 14.5, 0.45, 28);
    const grassMat = new THREE.MeshStandardMaterial({
      color: "#4ade80",
      roughness: 0.82,
      metalness: 0.02,
    });
    const grassTop = new THREE.Mesh(grassTopGeo, grassMat);
    grassTop.position.y = 0.22;
    grassTop.receiveShadow = true;
    islandGroup.add(grassTop);

    // Runway strip offset >= 0.04 above grass to prevent Z-fighting
    const runwayGeo = new THREE.BoxGeometry(3.8, 0.08, 22);
    const runwayMat = new THREE.MeshStandardMaterial({
      color: "#334155",
      roughness: 0.78,
      metalness: 0.05,
    });
    const runway = new THREE.Mesh(runwayGeo, runwayMat);
    runway.position.set(0, 0.48, 0);
    runway.receiveShadow = true;
    islandGroup.add(runway);

    // Runway white dashes via InstancedMesh
    const dashGeo = new THREE.BoxGeometry(0.24, 0.04, 1.3);
    const dashMat = new THREE.MeshStandardMaterial({
      color: "#f8fafc",
      roughness: 0.6,
    });
    const dashes = new THREE.InstancedMesh(dashGeo, dashMat, 8);
    for (let i = 0; i < 8; i++) {
      _dummy.position.set(0, 0.53, -8.5 + i * 2.4);
      _dummy.rotation.set(0, 0, 0);
      _dummy.scale.set(1, 1, 1);
      _dummy.updateMatrix();
      dashes.setMatrixAt(i, _dummy.matrix);
    }
    dashes.instanceMatrix.needsUpdate = true;
    dashes.computeBoundingSphere();
    islandGroup.add(dashes);

    // Control Tower Landmark (composite 4-part)
    const towerGroup = new THREE.Group();
    towerGroup.position.set(5.4, 0.45, -3.5);
    const towerBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.65, 0.9, 3.6, 12),
      new THREE.MeshStandardMaterial({ color: "#e2e8f0", roughness: 0.6 })
    );
    towerBase.position.y = 1.8;
    towerGroup.add(towerBase);

    const towerCab = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 0.85, 0.9, 12),
      new THREE.MeshStandardMaterial({ color: "#0284c7", roughness: 0.3 })
    );
    towerCab.position.y = 3.95;
    towerGroup.add(towerCab);

    const towerRoof = new THREE.Mesh(
      new THREE.ConeGeometry(1.25, 0.55, 12),
      new THREE.MeshStandardMaterial({ color: "#ea580c", roughness: 0.45 })
    );
    towerRoof.position.y = 4.65;
    towerGroup.add(towerRoof);

    const radar = new THREE.Mesh(
      new THREE.BoxGeometry(0.95, 0.16, 0.14),
      new THREE.MeshStandardMaterial({
        color: "#f8fafc",
        metalness: 0.7,
        roughness: 0.25,
      })
    );
    radar.position.y = 5.05;
    towerGroup.add(radar);
    islandGroup.add(towerGroup);
    scene.add(islandGroup);

    // Stylized Clouds (InstancedMesh of rounded cloud puffs)
    const cloudGeo = new THREE.IcosahedronGeometry(1.3, 2);
    const cloudMat = new THREE.MeshStandardMaterial({
      color: "#ffffff",
      roughness: 0.92,
      metalness: 0.0,
    });
    const cloudCount = 36;
    const cloudMesh = new THREE.InstancedMesh(cloudGeo, cloudMat, cloudCount);
    const cloudSeeds: Array<{
      x: number;
      y: number;
      z: number;
      sx: number;
      sy: number;
      sz: number;
      speed: number;
    }> = [];
    for (let i = 0; i < cloudCount; i++) {
      const seed = {
        x: ((i * 19) % 52) - 26,
        y: ((i * 7) % 14) - 2,
        z: -((i * 11) % 75) + 12,
        sx: 1.1 + (i % 4) * 0.45,
        sy: 0.68 + (i % 3) * 0.18,
        sz: 0.95 + (i % 3) * 0.3,
        speed: 0.8 + (i % 5) * 0.22,
      };
      cloudSeeds.push(seed);
      cloudMesh.setColorAt(
        i,
        new THREE.Color(i % 2 === 0 ? "#ffffff" : "#f0f9ff")
      );
    }
    cloudMesh.instanceColor!.needsUpdate = true;
    cloudMesh.frustumCulled = false;
    scene.add(cloudMesh);

    // Airflow wind-stream particles (InstancedMesh ring buffer)
    const streamCount = 40;
    const streamGeo = new THREE.BoxGeometry(0.05, 0.05, 0.95);
    const streamMat = new THREE.MeshBasicMaterial({
      color: "#bae6fd",
      transparent: true,
      opacity: 0.65,
    });
    const streamMesh = new THREE.InstancedMesh(streamGeo, streamMat, streamCount);
    const streamOffsets = Array.from({ length: streamCount }, (_, i) => ({
      x: (((i * 13) % 24) - 12) * 0.55,
      y: (((i * 7) % 14) - 7) * 0.45,
      z: ((i * 5) % 26) - 13,
    }));
    streamMesh.frustumCulled = false;

    // Player Plane Container
    const planeCarrier = new THREE.Group();
    planeCarrier.position.set(0, 1.5, 0);
    scene.add(planeCarrier);
    planeCarrier.add(streamMesh);

    const airlinerRig = buildAirlinerGroup(
      propsRef.current.planePalette,
      isSoftwareGl
    );
    planeCarrier.add(airlinerRig.root);

    const paperRig = buildPaperPlaneGroup(propsRef.current.planePalette);
    paperRig.root.visible = false;
    planeCarrier.add(paperRig.root);

    const forceArrows = buildForceArrowsGroup();
    forceArrows.group.visible = propsRef.current.showForceArrows;
    planeCarrier.add(forceArrows.group);

    // Golden Sky Rings for Test Flight Mode
    const ringGeo = new THREE.TorusGeometry(2.15, 0.14, 14, 32);
    const ringMat = new THREE.MeshStandardMaterial({
      color: "#fbbf24",
      emissive: "#d97706",
      emissiveIntensity: 0.45,
      roughness: 0.25,
      metalness: 0.75,
    });
    const skyRings: Array<{ mesh: THREE.Mesh; collected: boolean }> = [];
    const ringPositions = [
      [0, 2.2, -16],
      [-5.5, 3.6, -34],
      [6.0, 2.5, -52],
      [-2.5, 4.5, -70],
      [4.5, 1.8, -88],
      [0, 3.0, -106],
    ];
    ringPositions.forEach(([rx, ry, rz]) => {
      const m = new THREE.Mesh(ringGeo, ringMat);
      m.position.set(rx, ry, rz);
      m.visible = false;
      scene.add(m);
      skyRings.push({ mesh: m, collected: false });
    });

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    let flightState: FlightPlaneState = {
      x: 0,
      y: 1.5,
      z: 0,
      vx: 0,
      vy: 0,
      pitch: 0,
      roll: 0,
    };
    let collectedRingsCount = 0;
    let wasFlightActive = false;
    let lastTelemetrySent = 0;

    let frameId = 0;
    let lastTime = performance.now();
    let elapsed = 0;

    const handleResize = () => {
      if (!container) return;
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener("resize", handleResize);

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    let disposed = false;

    const tick = () => {
      if (disposed) return;

      const now = performance.now();
      const rawDt = (now - lastTime) / 1000;
      lastTime = now;
      const dt = Math.min(Math.max(rawDt, 0.001), 0.05);

      const p = propsRef.current;
      if (!p.isPaused) {
        elapsed += dt;
      }

      // Sync palette colors smoothly
      airlinerRig.fuselageMat.color.set(p.planePalette.fuselage);
      airlinerRig.wingMat.color.set(p.planePalette.wings);
      airlinerRig.tailMat.color.set(p.planePalette.tail);
      airlinerRig.noseMat.color.set(p.planePalette.nose);
      airlinerRig.stripeMat.color.set(p.planePalette.stripe);
      paperRig.wingMat.color.set(p.planePalette.fuselage);
      paperRig.keelMat.color.set(p.planePalette.wings);

      // Toggle airliner vs paper plane
      airlinerRig.root.visible = p.planeType === "airliner";
      paperRig.root.visible = p.planeType === "paper";
      airlinerRig.wingHighlightRings.forEach((m) => {
        m.visible = p.highlightWings;
        m.rotation.z += dt * 1.4;
      });

      // Animate propellers & turbines
      const thrustRatio = Math.max(0.25, p.forces.thrust / 65);
      if (!p.isPaused) {
        airlinerRig.propeller.rotation.z += dt * 18 * thrustRatio;
        airlinerRig.turbineFans.forEach((fan) => {
          fan.rotation.z -= dt * 22 * thrustRatio;
        });
        radar.rotation.y += dt * 1.2;
      }

      // Force Arrows scale & visibility
      forceArrows.group.visible = p.showForceArrows;
      if (p.showForceArrows) {
        forceArrows.thrust.scale.setScalar(0.55 + (p.forces.thrust / 100) * 0.9);
        forceArrows.lift.scale.setScalar(0.55 + (p.forces.lift / 100) * 0.9);
        forceArrows.weight.scale.setScalar(0.55 + (p.forces.weight / 100) * 0.9);
        forceArrows.drag.scale.setScalar(0.55 + (p.forces.drag / 100) * 0.9);
      }

      // Reset flight when entering test flight
      if (p.flightActive && !wasFlightActive) {
        flightState = {
          x: 0,
          y: 2.0,
          z: 0,
          vx: 0,
          vy: 0,
          pitch: 0,
          roll: 0,
        };
        collectedRingsCount = 0;
        skyRings.forEach((r) => {
          r.collected = false;
          r.mesh.visible = true;
          r.mesh.scale.setScalar(1);
        });
      } else if (!p.flightActive && wasFlightActive) {
        skyRings.forEach((r) => {
          r.mesh.visible = false;
        });
      }
      wasFlightActive = p.flightActive;

      // Update plane kinematics
      planeCarrier.visible = p.cameraPreset !== "hidden-sky";
      if (p.flightActive && !p.isPaused) {
        const input = p.flightInputRef.current ?? {
          up: false,
          down: false,
          left: false,
          right: false,
          boost: false,
        };
        flightState = stepFlightPlane(flightState, input, p.forces, dt);

        // Loop course if player flies past all rings
        if (flightState.z < -122) {
          flightState.z = 2;
          skyRings.forEach((r) => {
            r.collected = false;
            r.mesh.visible = true;
          });
        }

        planeCarrier.position.set(flightState.x, flightState.y, flightState.z);
        planeCarrier.rotation.set(flightState.pitch, 0, flightState.roll);

        // Check ring collisions
        for (const ring of skyRings) {
          if (ring.collected) continue;
          ring.mesh.rotation.z += dt * 1.1;
          _ringWorldPos.copy(ring.mesh.position);
          if (_ringWorldPos.distanceTo(planeCarrier.position) < 2.65) {
            ring.collected = true;
            ring.mesh.visible = false;
            collectedRingsCount++;
            p.onRingCollected?.(collectedRingsCount);
          }
        }

        if (now - lastTelemetrySent > 120) {
          lastTelemetrySent = now;
          const speedVal = Math.round(
            90 + (p.forces.thrust - p.forces.drag) * 0.7 + (input.boost ? 45 : 0)
          );
          const altVal = Math.round((flightState.y + 6) * 45);
          p.onFlightTelemetry?.(Math.max(40, speedVal), Math.max(100, altVal));
        }
      } else if (p.cameraPreset === "hidden-sky") {
        // Hide the plane behind clouds in Warmer Step 1 (Lesson Plan requirement!)
        planeCarrier.position.set(-40, 14, -30);
        planeCarrier.rotation.set(0, 0, 0);
      } else if (p.cameraPreset === "reveal-flyby") {
        planeCarrier.position.set(
          Math.sin(elapsed * 0.85) * 1.8,
          1.7 + Math.cos(elapsed * 1.25) * 0.35,
          Math.cos(elapsed * 0.65) * 1.0
        );
        planeCarrier.rotation.set(
          0.08,
          Math.sin(elapsed * 0.85) * 0.16,
          -Math.cos(elapsed * 0.85) * 0.18
        );
      } else {
        const netLift = (p.forces.lift - p.forces.weight) * 0.025;
        planeCarrier.position.set(
          0,
          1.4 + Math.max(-1.6, Math.min(2.2, netLift)) + Math.sin(elapsed * 1.6) * 0.15,
          0
        );
        planeCarrier.rotation.set(
          Math.max(-0.25, Math.min(0.3, netLift * 0.14)),
          p.cameraPreset === "paint-shop" ? elapsed * 0.45 : 0.08 * Math.sin(elapsed * 0.6),
          0.05 * Math.sin(elapsed * 1.2)
        );
      }

      // Animate clouds smoothly
      const cloudSpeedFactor = p.flightActive ? 1.8 : 0.45;
      for (let i = 0; i < cloudCount; i++) {
        const c = cloudSeeds[i];
        const cz = p.flightActive
          ? c.z + Math.floor((planeCarrier.position.z - c.z) / 80) * 80
          : ((c.z + elapsed * c.speed * cloudSpeedFactor + 40) % 80) - 40;
        _dummy.position.set(c.x, c.y, cz);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(c.sx, c.sy, c.sz);
        _dummy.updateMatrix();
        cloudMesh.setMatrixAt(i, _dummy.matrix);
      }
      cloudMesh.instanceMatrix.needsUpdate = true;

      // Animate wind airflow lines past wings
      const airSpeed = 6 + (p.forces.thrust / 100) * 12;
      for (let i = 0; i < streamCount; i++) {
        const s = streamOffsets[i];
        s.z += dt * airSpeed;
        if (s.z > 9) s.z = -11;
        _dummy.position.set(s.x, s.y, s.z);
        _dummy.rotation.set(0, 0, 0);
        _dummy.scale.set(1, 1, 0.7 + (p.forces.thrust / 100) * 1.2);
        _dummy.updateMatrix();
        streamMesh.setMatrixAt(i, _dummy.matrix);
      }
      streamMesh.instanceMatrix.needsUpdate = true;

      // Exponentially damped camera presets (front-three-quarter hero views, shifted right of left drawer)
      if (p.flightActive) {
        _camTargetPos.set(
          planeCarrier.position.x * 0.75,
          planeCarrier.position.y + 2.5,
          planeCarrier.position.z + 8.8
        );
        _camTargetLook.set(
          planeCarrier.position.x - 1.0,
          planeCarrier.position.y + 0.3,
          planeCarrier.position.z - 8
        );
      } else if (p.cameraPreset === "title") {
        _camTargetPos.set(
          5.6 + Math.sin(elapsed * 0.25) * 0.9,
          2.9 + Math.cos(elapsed * 0.3) * 0.35,
          -6.8
        );
        _camTargetLook.set(1.2, 1.1, 0);
      } else if (p.cameraPreset === "hidden-sky") {
        _camTargetPos.set(0, -1.2, 9);
        _camTargetLook.set(0, 4.2, -10);
      } else if (p.cameraPreset === "paint-shop") {
        _camTargetPos.set(5.4, 2.7, -5.8);
        _camTargetLook.set(1.3, 1.3, 0);
      } else if (p.cameraPreset === "force-lab") {
        _camTargetPos.set(8.8, 3.0, -7.2);
        _camTargetLook.set(0.5, 1.35, 1.35);
      } else {
        _camTargetPos.set(6.2, 2.8, -6.6);
        _camTargetLook.set(1.4, 1.5, 0);
      }

      const camDamp = 1 - Math.exp(-5.0 * dt);
      camera.position.lerp(_camTargetPos, camDamp);
      _currentLook.lerp(_camTargetLook, camDamp);
      camera.lookAt(_currentLook);

      renderer.render(scene, camera);

      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    };

    tick();

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener("resize", handleResize);
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div
      ref={mountRef}
      className="fixed inset-0 w-full h-full overflow-hidden select-none pointer-events-none"
      aria-hidden="true"
    />
  );
}
