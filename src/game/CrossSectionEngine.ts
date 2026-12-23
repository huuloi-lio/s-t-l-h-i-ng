import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { audioManager } from './audio';
import { createAlluvialClayTexture, createCorrugatedRoofTexture, createGrassTexture } from './textures';
import type { CrossSectionParams, CrossSectionStatus } from './types';

function detectSoftwareGl(): boolean {
  try {
    const gl = document.createElement('canvas').getContext('webgl2');
    if (!gl) return true;
    const ext = gl.getExtension('WEBGL_debug_renderer_info');
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param));
    gl.getExtension('WEBGL_lose_context')?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return false;
  }
}

export class CrossSectionEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private controls: OrbitControls;
  private clock = new THREE.Clock();
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  private params: CrossSectionParams = {
    flowSpeed: 0.48,
    scourDepth: 0.35,
    waterDrop: 0.15,
    withRevetment: false,
  };

  private onStatusUpdate: (status: CrossSectionStatus) => void;

  // Dynamic meshes
  private bankBlockGroup: THREE.Group;
  private houseGroup: THREE.Group;
  private caveVoidMesh: THREE.Mesh;
  private scourBowlMesh: THREE.Mesh;
  private waterMesh: THREE.Mesh;
  private waterFrontWall: THREE.Mesh;
  private crackMesh: THREE.Mesh;
  private revetmentGroup: THREE.Group;
  private flowParticles: Array<{ mesh: THREE.Mesh; t: number; lane: number; speedMult: number }> = [];
  private mudParticles: Array<{ mesh: THREE.Mesh; vel: THREE.Vector3; life: number }> = [];
  private flowArrowsGroup: THREE.Group;

  // Collapse physics state
  private collapsed = false;
  private collapseProgress = 0;
  private currentUndercut = 0.25;
  private statusTimer = 0;
  private cameraGoalPos: THREE.Vector3 | null = null;
  private cameraGoalTarget: THREE.Vector3 | null = null;

  private handleResize = () => {
    const w = this.container.clientWidth || 800;
    const h = this.container.clientHeight || 500;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  constructor(container: HTMLElement, onStatusUpdate: (status: CrossSectionStatus) => void) {
    this.container = container;
    this.onStatusUpdate = onStatusUpdate;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.1;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;

    const w = container.clientWidth || 800;
    const h = container.clientHeight || 500;
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color(0x0f1f27);

    this.camera = new THREE.PerspectiveCamera(42, w / h, 0.2, 120);
    this.camera.position.set(1.5, 4.2, 16.5);

    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = !this.isSoftwareGl;
    this.controls.dampingFactor = 0.08;
    this.controls.target.set(0.2, -0.4, 0);
    this.controls.minDistance = 6.5;
    this.controls.maxDistance = 28;
    this.controls.maxPolarAngle = Math.PI * 0.62;
    this.controls.addEventListener('start', () => {
      this.cameraGoalPos = null;
      this.cameraGoalTarget = null;
    });

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Lighting
    this.scene.add(new THREE.HemisphereLight(0xd9f0f7, 0x453528, 1.0));
    const key = new THREE.DirectionalLight(0xfff4d6, 2.0);
    key.position.set(12, 18, 14);
    key.castShadow = !this.isSoftwareGl;
    this.scene.add(key);
    const rim = new THREE.DirectionalLight(0x38bdf8, 0.75);
    rim.position.set(-14, 8, -10);
    this.scene.add(rim);

    const aniso = this.renderer.capabilities.getMaxAnisotropy();
    const clayTex = createAlluvialClayTexture(aniso);
    const grassTex = createGrassTexture(aniso);
    const roofTex = createCorrugatedRoofTexture('#9e3c30', aniso);
    grassTex.repeat.set(3, 2);

    // --- 1. DEEP STABLE RIVERBED & STRATA BASE (right-side land = +X, river = -X) ---
    const bedrockMat = new THREE.MeshStandardMaterial({ color: 0x3b302a, roughness: 0.96 });
    const riverBedBase = new THREE.Mesh(new THREE.BoxGeometry(16.5, 2.2, 6.4), bedrockMat);
    riverBedBase.position.set(-0.2, -5.0, 0);
    this.scene.add(riverBedBase);

    // Deep silt layer on right land side
    const siltMat = new THREE.MeshStandardMaterial({ color: 0x5d4635, roughness: 0.95 });
    const backLandBase = new THREE.Mesh(new THREE.BoxGeometry(5.6, 5.2, 6.4), siltMat);
    backLandBase.position.set(5.2, -1.6, 0);
    this.scene.add(backLandBase);

    // Top grass behind the vulnerable edge
    const backGrass = new THREE.Mesh(
      new THREE.BoxGeometry(5.6, 0.36, 6.42),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92 }),
    );
    backGrass.position.set(5.2, 1.18, 0);
    this.scene.add(backGrass);

    // --- 2. VULNERABLE OVERHANGING BANK BLOCK + HOUSE (cracks & slides into scour hole!) ---
    this.bankBlockGroup = new THREE.Group();
    this.bankBlockGroup.position.set(1.2, 0, 0); // pivot near bottom-right corner offset
    this.scene.add(this.bankBlockGroup);

    // Weak sandy-clay mid layer (prone to hàm ếch)
    const weakClayMat = new THREE.MeshStandardMaterial({ map: clayTex, roughness: 0.95 });
    const upperSoil = new THREE.Mesh(new THREE.BoxGeometry(2.8, 1.55, 6.32), new THREE.MeshStandardMaterial({ color: 0x9b6440, roughness: 0.94 }));
    upperSoil.position.set(0.0, 0.28, 0);
    this.bankBlockGroup.add(upperSoil);

    const midSandLayer = new THREE.Mesh(new THREE.BoxGeometry(2.76, 1.9, 6.3), weakClayMat);
    midSandLayer.position.set(0.02, -1.42, 0);
    this.bankBlockGroup.add(midSandLayer);

    // Grass crust on top of bank edge
    const frontGrass = new THREE.Mesh(
      new THREE.BoxGeometry(2.84, 0.36, 6.36),
      new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.9 }),
    );
    frontGrass.position.set(0.0, 1.18, 0);
    this.bankBlockGroup.add(frontGrass);

    // Tension Crack Seam along x ≈ 2.4 (glows amber/red as risk increases)
    this.crackMesh = new THREE.Mesh(
      new THREE.BoxGeometry(0.16, 2.2, 6.46),
      new THREE.MeshStandardMaterial({
        color: 0x1a120d,
        emissive: 0xd97706,
        emissiveIntensity: 0.1,
        roughness: 0.95,
      }),
    );
    this.crackMesh.position.set(2.55, 0.35, 0);
    this.scene.add(this.crackMesh);

    // Composite House on top of the vulnerable bank (with shallow concrete foundation!)
    this.houseGroup = new THREE.Group();
    this.houseGroup.position.set(0.15, 1.36, 0);
    const slab = new THREE.Mesh(
      new THREE.BoxGeometry(2.6, 0.24, 3.6),
      new THREE.MeshStandardMaterial({ color: 0x94a3b8, roughness: 0.88 }),
    );
    slab.position.y = 0.12;
    // Shallow piles (móng nhà nông) visible in cross-section
    const pileMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 });
    for (const pz of [-1.2, 0, 1.2]) {
      const pile = new THREE.Mesh(new THREE.BoxGeometry(0.24, 1.05, 0.24), pileMat);
      pile.position.set(-0.9, -0.42, pz);
      const pileR = pile.clone();
      pileR.position.x = 0.9;
      this.houseGroup.add(pile, pileR);
    }
    const houseBody = new THREE.Mesh(
      new THREE.BoxGeometry(2.4, 1.85, 3.3),
      new THREE.MeshStandardMaterial({ color: 0xf1e8d6, roughness: 0.86 }),
    );
    houseBody.position.y = 1.15;
    houseBody.castShadow = true;
    const roof = new THREE.Mesh(
      new THREE.BoxGeometry(2.9, 0.1, 3.8),
      new THREE.MeshStandardMaterial({ map: roofTex, roughness: 0.56, metalness: 0.32 }),
    );
    roof.position.y = 2.22;
    roof.rotation.z = -0.14;
    this.houseGroup.add(slab, houseBody, roof);
    this.bankBlockGroup.add(this.houseGroup);

    // --- 3. UNDERCUT CAVITY ("HÀM ẾCH") & SCOUR HOLE ("HỐ XOÁY") VISUALIZATION ---
    const voidMat = new THREE.MeshStandardMaterial({
      color: 0x0b2530,
      roughness: 0.7,
      transparent: true,
      opacity: 0.92,
    });
    this.caveVoidMesh = new THREE.Mesh(
      new THREE.CylinderGeometry(1.15, 0.95, 6.46, 20),
      voidMat,
    );
    this.caveVoidMesh.rotation.x = Math.PI / 2;
    this.caveVoidMesh.position.set(-0.15, -1.95, 0);
    this.scene.add(this.caveVoidMesh);

    this.scourBowlMesh = new THREE.Mesh(
      new THREE.SphereGeometry(2.6, 20, 14),
      new THREE.MeshStandardMaterial({ color: 0x0b3140, roughness: 0.65, transparent: true, opacity: 0.8 }),
    );
    this.scourBowlMesh.scale.set(1.4, 0.55, 1.15);
    this.scourBowlMesh.position.set(-2.2, -3.7, 0);
    this.scene.add(this.scourBowlMesh);

    // --- 4. OPTIONAL REVETMENT / KÈ HỘ CHÂN BẢO VỆ ---
    this.revetmentGroup = new THREE.Group();
    const stoneMat = new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.82, metalness: 0.1 });
    for (let i = 0; i < 6; i++) {
      const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(0.45 + (i % 2) * 0.12, 0), stoneMat);
      rock.position.set(-0.7 + (i % 2) * 0.25, -2.55 + Math.floor(i / 2) * 0.5, -2.1 + (i % 3) * 2.0);
      this.revetmentGroup.add(rock);
    }
    const wall = new THREE.Mesh(new THREE.BoxGeometry(0.32, 3.6, 6.38), new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.72 }));
    wall.position.set(-0.28, -0.9, 0);
    wall.rotation.z = 0.22;
    this.revetmentGroup.add(wall);
    this.revetmentGroup.visible = false;
    this.scene.add(this.revetmentGroup);

    // --- 5. TRANSLUCENT RIVER WATER VOLUME (front-cut glass wall) ---
    const waterTopMat = new THREE.MeshStandardMaterial({
      color: 0x2f8e91,
      roughness: 0.18,
      metalness: 0.15,
      transparent: true,
      opacity: 0.56,
      side: THREE.DoubleSide,
    });
    this.waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 6.34, 16, 4), waterTopMat);
    this.waterMesh.rotation.x = -Math.PI / 2;
    this.waterMesh.position.set(-4.1, 0.35, 0);
    this.scene.add(this.waterMesh);

    const waterSideMat = new THREE.MeshBasicMaterial({
      color: 0x1a6873,
      transparent: true,
      opacity: 0.26,
      depthWrite: false,
      side: THREE.DoubleSide,
    });
    this.waterFrontWall = new THREE.Mesh(new THREE.PlaneGeometry(8.6, 4.4), waterSideMat);
    this.waterFrontWall.position.set(-4.1, -1.85, 3.18);
    this.scene.add(this.waterFrontWall);

    // --- 6. ANIMATED SWIRLING FLOW ARROWS & VORTEX PARTICLES ---
    this.flowArrowsGroup = new THREE.Group();
    const arrowMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      emissive: 0x0284c7,
      emissiveIntensity: 0.65,
      roughness: 0.25,
    });
    for (const zOff of [-1.6, 0, 1.6]) {
      const curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-7.4, -0.35, zOff),
        new THREE.Vector3(-4.2, -1.1, zOff),
        new THREE.Vector3(-1.8, -2.5, zOff),
        new THREE.Vector3(-0.3, -2.15, zOff),
        new THREE.Vector3(-2.6, -3.15, zOff),
        new THREE.Vector3(-5.8, -2.55, zOff),
      ]);
      const tube = new THREE.Mesh(new THREE.TubeGeometry(curve, 36, 0.055, 6, false), arrowMat);
      tube.userData.curve = curve;
      this.flowArrowsGroup.add(tube);

      // Particles following the vortex curve
      for (let p = 0; p < 5; p++) {
        const dot = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 8, 8),
          new THREE.MeshBasicMaterial({ color: p % 2 === 0 ? 0xbae6fd : 0xfef08a }),
        );
        this.scene.add(dot);
        this.flowParticles.push({
          mesh: dot,
          t: (p / 5 + Math.abs(zOff) * 0.1) % 1,
          lane: zOff,
          speedMult: 0.85 + Math.random() * 0.35,
        });
      }
    }
    this.scene.add(this.flowArrowsGroup);

    // Subtle mud cloud particles triggered on collapse
    const mudMat = new THREE.MeshStandardMaterial({ color: 0x6b4423, roughness: 0.96, transparent: true, opacity: 0.78 });
    for (let i = 0; i < 20; i++) {
      const m = new THREE.Mesh(new THREE.DodecahedronGeometry(0.22 + Math.random() * 0.25, 0), mudMat);
      m.visible = false;
      this.scene.add(m);
      this.mudParticles.push({ mesh: m, vel: new THREE.Vector3(), life: 0 });
    }

    window.addEventListener('resize', this.handleResize);
    this.clock.start();
    this.tick();
  }

  public setParams(next: CrossSectionParams) {
    this.params = { ...next };
    this.revetmentGroup.visible = next.withRevetment;
  }

  public resetSimulation() {
    this.collapsed = false;
    this.collapseProgress = 0;
    this.currentUndercut = 0.2;
    this.bankBlockGroup.position.set(1.2, 0, 0);
    this.bankBlockGroup.rotation.set(0, 0, 0);
    for (const m of this.mudParticles) {
      m.mesh.visible = false;
      m.life = 0;
    }
  }

  public setPreset(preset: 'overview' | 'undercut' | 'scour') {
    if (preset === 'overview') {
      this.cameraGoalPos = new THREE.Vector3(1.5, 4.2, 16.5);
      this.cameraGoalTarget = new THREE.Vector3(0.2, -0.4, 0);
    } else if (preset === 'undercut') {
      this.cameraGoalPos = new THREE.Vector3(0.4, -0.9, 10.6);
      this.cameraGoalTarget = new THREE.Vector3(0.6, -1.3, 0);
    } else {
      this.cameraGoalPos = new THREE.Vector3(-4.2, -1.8, 10.8);
      this.cameraGoalTarget = new THREE.Vector3(-1.4, -2.5, 0);
    }
  }

  private triggerMudBurst() {
    for (const m of this.mudParticles) {
      m.mesh.visible = true;
      m.mesh.position.set(-0.2 + (Math.random() - 0.5) * 2.2, -1.5 + Math.random() * 1.4, (Math.random() - 0.5) * 4.5);
      m.vel.set(-1.5 - Math.random() * 2.5, -0.3 + Math.random() * 1.8, (Math.random() - 0.5) * 1.4);
      m.life = 1.6 + Math.random() * 0.8;
    }
  }

  private afterDraw(cb: () => void) {
    const gl = this.renderer.getContext() as WebGL2RenderingContext;
    const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
    gl.flush();
    const poll = () => {
      if (this.disposed) {
        if (sync) gl.deleteSync(sync);
        return;
      }
      const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
      if (state === gl.UNSIGNALED) {
        this.frameId = window.setTimeout(poll, 5);
      } else {
        if (sync) gl.deleteSync(sync);
        this.frameId = window.setTimeout(cb, 80);
      }
    };
    this.frameId = window.setTimeout(poll, 5);
  }

  private tick = () => {
    if (this.disposed) return;
    const dt = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.getElapsedTime();

    // Smooth camera preset damping
    if (this.cameraGoalPos && this.cameraGoalTarget) {
      this.camera.position.lerp(this.cameraGoalPos, Math.min(1, dt * 6));
      this.controls.target.lerp(this.cameraGoalTarget, Math.min(1, dt * 6));
      if (this.camera.position.distanceTo(this.cameraGoalPos) < 0.08) {
        this.cameraGoalPos = null;
        this.cameraGoalTarget = null;
      }
    }
    this.controls.update();

    // Compute target undercut (hàm ếch) severity
    const rawEnergy =
      this.params.flowSpeed * 0.45 +
      this.params.scourDepth * 0.45 +
      this.params.waterDrop * 0.25;
    const effectiveRisk = this.params.withRevetment ? rawEnergy * 0.26 : rawEnergy;

    this.currentUndercut = THREE.MathUtils.damp(
      this.currentUndercut,
      Math.min(1, effectiveRisk),
      3.5,
      dt,
    );

    // Update undercut cavity & scour hole size
    this.caveVoidMesh.scale.set(0.55 + this.currentUndercut * 1.45, 1, 0.45 + this.currentUndercut * 0.95);
    this.caveVoidMesh.position.x = -0.35 + this.currentUndercut * 1.35;

    this.scourBowlMesh.scale.set(1.0 + this.params.scourDepth * 1.15, 0.35 + this.params.scourDepth * 0.85, 1.1);
    this.scourBowlMesh.position.y = -3.4 - this.params.scourDepth * 0.7;

    // Update water surface drop & ripple
    const waterY = 0.55 - this.params.waterDrop * 1.45 + Math.sin(elapsed * 2.2) * 0.04;
    this.waterMesh.position.y = waterY;
    const wallHeight = Math.max(0.5, waterY - (-4.1));
    this.waterFrontWall.scale.y = wallHeight / 4.4;
    this.waterFrontWall.position.y = -4.1 + wallHeight / 2;

    // Flow arrow particle circulation
    const pSpeed = (this.params.withRevetment ? 0.14 : 0.22) + this.params.flowSpeed * 0.42;
    const tubes = this.flowArrowsGroup.children;
    for (const fp of this.flowParticles) {
      const idx = fp.lane < -0.5 ? 0 : fp.lane > 0.5 ? 2 : 1;
      const curve = (tubes[idx] as THREE.Mesh).userData.curve as THREE.CatmullRomCurve3;
      fp.t = (fp.t + dt * pSpeed * fp.speedMult) % 1;
      curve.getPointAt(fp.t, fp.mesh.position);
      // deflect flow away from bank if protected with kè hộ chân
      if (this.params.withRevetment) {
        fp.mesh.position.x -= 0.75;
      }
    }

    // Crack glow intensity
    const crackMat = this.crackMesh.material as THREE.MeshStandardMaterial;
    crackMat.emissiveIntensity = effectiveRisk > 0.65 ? 1.15 : effectiveRisk > 0.42 ? 0.45 : 0.08;
    crackMat.emissive.setHex(effectiveRisk > 0.78 ? 0xef4444 : 0xd97706);

    // Physical landslide collapse trigger
    if (!this.params.withRevetment && !this.collapsed && effectiveRisk >= 0.86) {
      this.collapsed = true;
      audioManager.playEarthCollapse();
      this.triggerMudBurst();
    }

    if (this.collapsed) {
      this.collapseProgress = Math.min(1, this.collapseProgress + dt * 0.85);
      const ease = 1 - Math.pow(1 - this.collapseProgress, 3);
      this.bankBlockGroup.position.x = THREE.MathUtils.lerp(1.2, -1.65, ease);
      this.bankBlockGroup.position.y = THREE.MathUtils.lerp(0, -2.55, ease);
      this.bankBlockGroup.rotation.z = THREE.MathUtils.lerp(0, 0.48, ease);
    } else if (effectiveRisk > 0.65 && !this.params.withRevetment) {
      // Subtle pre-collapse trembling warning
      this.bankBlockGroup.position.x = 1.2 + Math.sin(elapsed * 28) * 0.025;
      this.bankBlockGroup.rotation.z = 0.025 + Math.sin(elapsed * 18) * 0.008;
    } else {
      this.bankBlockGroup.position.x = THREE.MathUtils.damp(this.bankBlockGroup.position.x, 1.2, 6, dt);
      this.bankBlockGroup.position.y = THREE.MathUtils.damp(this.bankBlockGroup.position.y, 0, 6, dt);
      this.bankBlockGroup.rotation.z = THREE.MathUtils.damp(this.bankBlockGroup.rotation.z, 0, 6, dt);
    }

    // Update mud burst particles
    for (const m of this.mudParticles) {
      if (m.life > 0) {
        m.life -= dt;
        m.mesh.position.addScaledVector(m.vel, dt);
        m.vel.y -= 1.8 * dt;
        m.mesh.rotation.x += dt * 1.4;
        if (m.life <= 0) m.mesh.visible = false;
      }
    }

    // Push status updates smoothly
    this.statusTimer += dt;
    if (this.statusTimer > 0.12) {
      this.statusTimer = 0;
      let riskLevel: CrossSectionStatus['riskLevel'] = 'low';
      let riskLabel = 'Ổn định';
      if (this.collapsed) {
        riskLevel = 'collapsed';
        riskLabel = 'Đã sụp trượt xuống hố xoáy!';
      } else if (this.params.withRevetment) {
        riskLevel = 'low';
        riskLabel = 'An toàn (Có kè hộ chân bảo vệ)';
      } else if (effectiveRisk >= 0.72) {
        riskLevel = 'critical';
        riskLabel = 'Nguy cơ rất cao — Sắp gãy sụp!';
      } else if (effectiveRisk >= 0.52) {
        riskLevel = 'high';
        riskLabel = 'Nguy hiểm — Hàm ếch khoét sâu';
      } else if (effectiveRisk >= 0.34) {
        riskLevel = 'medium';
        riskLabel = 'Cảnh báo — Bắt đầu xói chân bờ';
      }
      this.onStatusUpdate({
        riskLevel,
        riskLabel,
        undercutPercent: Math.round(this.currentUndercut * 100),
        collapsed: this.collapsed,
      });
    }

    this.renderer.render(this.scene, this.camera);

    if (this.isSoftwareGl) {
      this.afterDraw(this.tick);
    } else {
      this.frameId = requestAnimationFrame(this.tick);
    }
  };

  public dispose() {
    this.disposed = true;
    cancelAnimationFrame(this.frameId);
    window.clearTimeout(this.frameId);
    window.removeEventListener('resize', this.handleResize);
    this.controls.dispose();
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const m = obj as THREE.Mesh;
        m.geometry?.dispose();
        const mats = Array.isArray(m.material) ? m.material : [m.material];
        for (const mat of mats) mat.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
