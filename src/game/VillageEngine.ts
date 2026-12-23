import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type {
  CameraMode,
  EngineHudSnapshot,
  GameStage,
  InteractTargetId,
  SpeakerId,
  WaypointScreenInfo,
} from './types';
import { buildWorld, type WorldRefs } from './worldBuilder';

const _vec3A = new THREE.Vector3();
const _vec3B = new THREE.Vector3();
const _projVec = new THREE.Vector3();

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

export interface VillageEngineCallbacks {
  onHudUpdate: (snapshot: EngineHudSnapshot) => void;
  onEnterLandslideZone: () => void;
  onEnterCoHaiZone: () => void;
  onQuickInteract: (target: InteractTargetId) => void;
}

export class VillageEngine {
  private container: HTMLElement;
  private renderer: THREE.WebGLRenderer;
  private scene: THREE.Scene;
  private camera: THREE.PerspectiveCamera;
  private world: WorldRefs;
  private clock = new THREE.Clock();
  private isSoftwareGl: boolean;
  private frameId = 0;
  private disposed = false;

  private stage: GameStage = 'title';
  private cameraMode: CameraMode = 'third';
  private speakingSpeaker: SpeakerId | null = null;
  private interactionLocked = false;
  private phoneRinging = true;

  // Player kinematic state
  private playerPos = new THREE.Vector3(-24, 0, 9.4);
  private playerYaw = Math.PI * 0.14; // Facing slightly northeast toward phone & door
  private camYaw = Math.PI * 0.14;
  private camPitch = 0.22;
  private camDist = 4.6;
  private walkPhase = 0;

  // Input state
  private keys: Record<string, boolean> = {};
  private virtualInput = { x: 0, y: 0 };
  private isDragging = false;
  private lastPointerX = 0;
  private lastPointerY = 0;

  // One-shot story triggers
  private landslideTriggered = false;
  private cohaiAutoTriggered = false;
  private cinematicTimer = 0;
  private cinematicActive = false;
  private hudThrottleTimer = 0;
  private lastNearTarget: InteractTargetId = null;

  private callbacks: VillageEngineCallbacks;

  private handleKeyDown = (e: KeyboardEvent) => {
    const tag = (e.target as HTMLElement | null)?.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA') return;
    this.keys[e.code] = true;
    if (e.code === 'KeyE' && !this.interactionLocked && this.lastNearTarget) {
      this.callbacks.onQuickInteract(this.lastNearTarget);
    }
  };

  private handleKeyUp = (e: KeyboardEvent) => {
    this.keys[e.code] = false;
  };

  private handlePointerDown = (e: PointerEvent) => {
    if (e.button !== 0 && e.pointerType === 'mouse') return;
    this.isDragging = true;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.cinematicActive = false;
  };

  private handlePointerMove = (e: PointerEvent) => {
    if (!this.isDragging || this.stage === 'title') return;
    const dx = e.clientX - this.lastPointerX;
    const dy = e.clientY - this.lastPointerY;
    this.lastPointerX = e.clientX;
    this.lastPointerY = e.clientY;
    this.camYaw -= dx * 0.0055;
    this.camPitch = THREE.MathUtils.clamp(this.camPitch + dy * 0.0045, -0.35, 0.85);
  };

  private handlePointerUp = () => {
    this.isDragging = false;
  };

  private handleWheel = (e: WheelEvent) => {
    if (this.cameraMode !== 'third' || this.stage === 'title') return;
    this.camDist = THREE.MathUtils.clamp(this.camDist + e.deltaY * 0.0035, 2.5, 8.2);
  };

  private handleResize = () => {
    const w = this.container.clientWidth || window.innerWidth;
    const h = this.container.clientHeight || window.innerHeight;
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(w, h);
  };

  constructor(container: HTMLElement, callbacks: VillageEngineCallbacks) {
    this.container = container;
    this.callbacks = callbacks;
    this.isSoftwareGl = detectSoftwareGl();

    this.renderer = new THREE.WebGLRenderer({
      antialias: !this.isSoftwareGl,
      powerPreference: 'high-performance',
    });
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    this.renderer.toneMappingExposure = 1.08;
    this.renderer.setPixelRatio(this.isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    this.renderer.shadowMap.enabled = !this.isSoftwareGl;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const w = container.clientWidth || window.innerWidth;
    const h = container.clientHeight || window.innerHeight;
    this.renderer.setSize(w, h);
    container.appendChild(this.renderer.domElement);

    this.scene = new THREE.Scene();
    const skyColor = new THREE.Color(0xd2e6ee);
    this.scene.background = skyColor;
    this.scene.fog = new THREE.FogExp2(0xd2e6ee, 0.0115);

    this.camera = new THREE.PerspectiveCamera(56, w / h, 0.15, 220);

    // Procedural Studio / Outdoor Reflection Env Map
    const pmrem = new THREE.PMREMGenerator(this.renderer);
    this.scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();

    // Warm sunlit Mekong morning lighting rig + cool sky/ground fill
    const hemiLight = new THREE.HemisphereLight(0xcbe8ff, 0x826c52, 0.85);
    this.scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight(0xfff1d0, 2.05);
    sunLight.position.set(28, 36, 22);
    sunLight.castShadow = !this.isSoftwareGl;
    sunLight.shadow.mapSize.set(2048, 2048);
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 110;
    const d = 40;
    sunLight.shadow.camera.left = -d;
    sunLight.shadow.camera.right = d;
    sunLight.shadow.camera.top = d;
    sunLight.shadow.camera.bottom = -d;
    sunLight.shadow.bias = -0.0005;
    sunLight.shadow.normalBias = 0.02;
    this.scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight(0x93c5fd, 0.45);
    rimLight.position.set(-25, 16, -28);
    this.scene.add(rimLight);

    this.world = buildWorld(this.scene, this.renderer.capabilities.getMaxAnisotropy());

    if (!this.isSoftwareGl) {
      this.renderer.compile(this.scene, this.camera);
    }

    this.renderer.domElement.addEventListener('pointerdown', this.handlePointerDown);
    window.addEventListener('pointermove', this.handlePointerMove);
    window.addEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.addEventListener('wheel', this.handleWheel, { passive: true });
    window.addEventListener('keydown', this.handleKeyDown);
    window.addEventListener('keyup', this.handleKeyUp);
    window.addEventListener('resize', this.handleResize);

    this.clock.start();
    this.tick();
  }

  public setStage(stage: GameStage) {
    this.stage = stage;
    this.phoneRinging = stage === 'stage1_wake' || stage === 'stage1_call';
    if (stage === 'stage1_wake') {
      this.playerPos.set(-24, 0, 10.0);
      this.playerYaw = 0;
      this.camYaw = 0;
      this.camPitch = 0.14;
      this.camDist = 3.0;
      this.landslideTriggered = false;
      this.cohaiAutoTriggered = false;
      this.cinematicActive = false;
    }
    if (stage === 'stage4_cohai') {
      this.cohaiAutoTriggered = false;
    }
  }

  public resetForReplay() {
    this.playerPos.set(-24, 0, 10.0);
    this.playerYaw = 0;
    this.camYaw = 0;
    this.camPitch = 0.14;
    this.camDist = 3.0;
    this.landslideTriggered = false;
    this.cohaiAutoTriggered = false;
    this.cinematicActive = false;
    this.phoneRinging = true;
    this.stage = 'stage1_wake';
  }

  public setCameraMode(mode: CameraMode) {
    this.cameraMode = mode;
    this.world.playerRig.root.visible = mode === 'third';
  }

  public setSpeakingSpeaker(speaker: SpeakerId | null) {
    this.speakingSpeaker = speaker;
  }

  public setInteractionLocked(locked: boolean) {
    this.interactionLocked = locked;
    if (locked) {
      this.keys = {};
      this.virtualInput = { x: 0, y: 0 };
    }
  }

  public setVirtualInput(x: number, y: number) {
    this.virtualInput.x = x;
    this.virtualInput.y = y;
  }

  public triggerLandslidePan() {
    this.cinematicActive = true;
    this.cinematicTimer = 0;
  }

  public getCameraPositionForSnapshot(): THREE.Vector3 {
    return this.camera.position.clone();
  }

  public teleportNear(target: 'bedroom' | 'coba' | 'my' | 'cohai') {
    this.cinematicActive = false;
    if (target === 'bedroom') {
      this.playerPos.set(-24, 0, 9.4);
      this.camYaw = 0.35;
    } else if (target === 'coba') {
      this.playerPos.set(-4, 0, 1.8);
      this.camYaw = 0;
    } else if (target === 'my') {
      this.playerPos.set(18, 0, 1.6);
      this.camYaw = 0;
    } else if (target === 'cohai') {
      this.playerPos.set(-14.5, 0, 2.2);
      this.camYaw = 0;
    }
    this.playerYaw = this.camYaw;
  }

  private isPositionBlocked(x: number, z: number): boolean {
    if (x < -40 || x > 38 || z > 22) return true;
    const minZByRiver = this.world.bankEdgeZ(x) + 1.05;
    if (z < minZByRiver) return true;
    const r = 0.42;
    for (const box of this.world.colliders) {
      if (x > box.minX - r && x < box.maxX + r && z > box.minZ - r && z < box.maxZ + r) {
        return true;
      }
    }
    return false;
  }

  private getZoneLabel(): string {
    const x = this.playerPos.x;
    const z = this.playerPos.z;
    if (x >= -27.8 && x <= -20.2 && z >= 5.6 && z <= 12) {
      return 'Phòng ngủ';
    }
    if (x >= -19 && x <= -10 && z < 4.5) {
      return 'Trước nhà Cô Hai';
    }
    if (x >= -10 && x <= 4.5) {
      return 'Hiện trường nhà Cô Ba';
    }
    if (x >= 11.5 && x <= 25) {
      return 'Trạm khảo sát địa chất';
    }
    return 'Đường làng Mỹ Hội Đông';
  }

  private getObjective(): { pos: THREE.Vector3 | null; label: string } {
    switch (this.stage) {
      case 'stage1_wake':
      case 'stage1_call':
        return { pos: this.world.phonePos, label: 'Điện thoại đang reo' };
      case 'stage2_coba':
        return { pos: this.world.cobaPos, label: 'Cô Ba (Hiện trường sạt lở)' };
      case 'stage3_my':
        return { pos: this.world.myPos, label: 'Chuyên gia My (Trạm khảo sát)' };
      case 'stage4_cohai':
        return { pos: this.world.cohaiPos, label: 'Cô Hai (Hàng rào trước nhà)' };
      default:
        return { pos: null, label: '' };
    }
  }

  private computeNearestTarget(): { id: InteractTargetId; dist: number } {
    const candidates: Array<{ id: InteractTargetId; pos: THREE.Vector3; maxD: number }> = [];
    if (this.stage === 'stage1_wake' || this.stage === 'stage1_call') {
      candidates.push({ id: 'phone', pos: this.world.phonePos, maxD: 3.4 });
    } else if (this.stage === 'stage2_coba') {
      candidates.push({ id: 'coba', pos: this.world.cobaPos, maxD: 4.5 });
    } else if (this.stage === 'stage3_my') {
      candidates.push({ id: 'my', pos: this.world.myPos, maxD: 4.8 });
    } else if (this.stage === 'stage4_cohai') {
      candidates.push({ id: 'cohai', pos: this.world.cohaiPos, maxD: 4.5 });
    }

    let bestId: InteractTargetId = null;
    let bestD = Infinity;
    for (const c of candidates) {
      const d = Math.hypot(this.playerPos.x - c.pos.x, this.playerPos.z - c.pos.z);
      if (d <= c.maxD && d < bestD) {
        bestD = d;
        bestId = c.id;
      }
    }
    return { id: bestId, dist: bestId ? bestD : 0 };
  }

  private animateCharacterSpeak(
    rig: WorldRefs['cobaRig'],
    isSpeaking: boolean,
    elapsed: number,
  ) {
    if (isSpeaking) {
      rig.head.rotation.x = rig.baseHeadRotX + Math.sin(elapsed * 8.5) * 0.08;
      rig.head.rotation.y = Math.sin(elapsed * 4.2) * 0.09;
    } else {
      rig.head.rotation.x = THREE.MathUtils.lerp(rig.head.rotation.x, rig.baseHeadRotX, 0.08);
      rig.head.rotation.y = THREE.MathUtils.lerp(rig.head.rotation.y, 0, 0.08);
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

    // 1. Animate river surface, whirlpool, hyacinths, ceiling fan, phone vibration
    this.world.waterTexture.offset.x -= dt * 0.07;
    this.world.waterTexture.offset.y += Math.sin(elapsed * 0.6) * dt * 0.015;
    this.world.whirlpoolMesh.rotation.z -= dt * 1.15;
    this.world.ceilingFan.rotation.y += dt * 3.8;

    for (const h of this.world.hyacinths) {
      h.group.position.x += h.speed * dt;
      if (h.group.position.x > 65) h.group.position.x = -65;
      h.group.position.y = -1.64 + Math.sin(elapsed * 1.8 + h.phase) * 0.05;
      h.group.rotation.y += dt * 0.12;
    }

    if (this.phoneRinging) {
      this.world.phoneGroup.position.x = 1.9 + Math.sin(elapsed * 55) * 0.012;
      this.world.phoneScreenMat.emissiveIntensity = 1.1 + Math.sin(elapsed * 9) * 0.5;
    } else {
      this.world.phoneGroup.position.x = 1.9;
      this.world.phoneScreenMat.emissiveIntensity = 0.25;
    }

    // 2. Character head-bobbing when speaking
    this.animateCharacterSpeak(this.world.cobaRig, this.speakingSpeaker === 'coba', elapsed);
    this.animateCharacterSpeak(this.world.myRig, this.speakingSpeaker === 'my', elapsed);
    this.animateCharacterSpeak(this.world.cohaiRig, this.speakingSpeaker === 'cohai', elapsed);

    // 3. Player movement (only when active & not locked by dialogue)
    let moveForward = 0;
    let moveRight = 0;
    if (this.stage !== 'title' && !this.interactionLocked) {
      if (this.keys['KeyW'] || this.keys['ArrowUp']) moveForward += 1;
      if (this.keys['KeyS'] || this.keys['ArrowDown']) moveForward -= 1;
      if (this.keys['KeyD'] || this.keys['ArrowRight']) moveRight += 1;
      if (this.keys['KeyA'] || this.keys['ArrowLeft']) moveRight -= 1;
      moveForward += this.virtualInput.y;
      moveRight += this.virtualInput.x;
    }

    const moving = Math.abs(moveForward) > 0.05 || Math.abs(moveRight) > 0.05;
    if (moving) {
      this.cinematicActive = false;
      const mag = Math.hypot(moveForward, moveRight);
      const nf = moveForward / Math.max(1, mag);
      const nr = moveRight / Math.max(1, mag);

      // Camera forward flattened to XZ
      const forwardX = -Math.sin(this.camYaw);
      const forwardZ = -Math.cos(this.camYaw);
      const rightX = Math.cos(this.camYaw);
      const rightZ = -Math.sin(this.camYaw);

      const dx = (forwardX * nf + rightX * nr) * 6.2 * dt;
      const dz = (forwardZ * nf + rightZ * nr) * 6.2 * dt;

      if (!this.isPositionBlocked(this.playerPos.x + dx, this.playerPos.z)) {
        this.playerPos.x += dx;
      }
      if (!this.isPositionBlocked(this.playerPos.x, this.playerPos.z + dz)) {
        this.playerPos.z += dz;
      }

      const targetYaw = Math.atan2(-dx, -dz);
      let diff = targetYaw - this.playerYaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.playerYaw += diff * Math.min(1, dt * 10);

      this.walkPhase += dt * 11;
      const swing = Math.sin(this.walkPhase) * 0.55;
      this.world.playerRig.leftLeg.rotation.x = swing;
      this.world.playerRig.rightLeg.rotation.x = -swing;
      this.world.playerRig.leftArm.rotation.x = -swing * 0.7;
      this.world.playerRig.rightArm.rotation.x = swing * 0.7;
    } else {
      this.world.playerRig.leftLeg.rotation.x = THREE.MathUtils.damp(this.world.playerRig.leftLeg.rotation.x, 0, 10, dt);
      this.world.playerRig.rightLeg.rotation.x = THREE.MathUtils.damp(this.world.playerRig.rightLeg.rotation.x, 0, 10, dt);
      this.world.playerRig.leftArm.rotation.x = THREE.MathUtils.damp(this.world.playerRig.leftArm.rotation.x, 0, 10, dt);
      this.world.playerRig.rightArm.rotation.x = THREE.MathUtils.damp(this.world.playerRig.rightArm.rotation.x, 0, 10, dt);
    }

    this.world.playerRig.root.position.copy(this.playerPos);
    this.world.playerRig.root.rotation.y = this.playerYaw + Math.PI;
    this.world.playerRig.root.visible = this.cameraMode === 'third' && this.stage !== 'title';

    // Stage 2 emotional landslide zone auto-trigger
    if (
      this.stage === 'stage2_coba' &&
      !this.landslideTriggered &&
      Math.hypot(this.playerPos.x - this.world.cobaPos.x, this.playerPos.z - this.world.cobaPos.z) < 8.5
    ) {
      this.landslideTriggered = true;
      this.triggerLandslidePan();
      this.callbacks.onEnterLandslideZone();
    }

    // Stage 4 Cô Hai calling out as player returns west
    if (
      this.stage === 'stage4_cohai' &&
      !this.cohaiAutoTriggered &&
      Math.hypot(this.playerPos.x - this.world.cohaiPos.x, this.playerPos.z - this.world.cohaiPos.z) < 5.6
    ) {
      this.cohaiAutoTriggered = true;
      this.callbacks.onEnterCoHaiZone();
    }

    // 4. Camera Update
    if (this.stage === 'title') {
      // Scenic slow orbit over Vàm Nao bend & collapsed house
      const t = elapsed * 0.14;
      const cx = -3 + Math.sin(t) * 18;
      const cz = 11 + Math.cos(t) * 8;
      this.camera.position.set(cx, 7.6 + Math.sin(t * 1.4) * 0.8, cz);
      this.camera.lookAt(-4, -0.5, -8.2);
    } else if (this.cinematicActive) {
      this.cinematicTimer += dt;
      const p = Math.min(1, this.cinematicTimer / 4.2);
      const panX = THREE.MathUtils.lerp(-10.5, 2.2, p);
      this.camera.position.lerp(_vec3A.set(panX, 3.2, 1.5), Math.min(1, dt * 3));
      this.camera.lookAt(-4, -0.6, -8.2);
      if (p >= 1) {
        this.cinematicActive = false;
      }
    } else if (this.cameraMode === 'first') {
      const eyeY = 1.62;
      _vec3A.set(this.playerPos.x, eyeY, this.playerPos.z);
      this.camera.position.lerp(_vec3A, Math.min(1, dt * 16));
      _vec3B.set(
        this.playerPos.x - Math.sin(this.camYaw) * Math.cos(this.camPitch) * 6,
        eyeY - Math.sin(this.camPitch) * 4,
        this.playerPos.z - Math.cos(this.camYaw) * Math.cos(this.camPitch) * 6,
      );
      this.camera.lookAt(_vec3B);
    } else {
      // Smooth third-person orbit chase camera
      const targetX = this.playerPos.x;
      const targetY = 1.45;
      const targetZ = this.playerPos.z;
      const camX = targetX + Math.sin(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
      const camY = targetY + Math.sin(this.camPitch) * this.camDist + 0.35;
      const camZ = targetZ + Math.cos(this.camYaw) * Math.cos(this.camPitch) * this.camDist;
      _vec3A.set(camX, Math.max(0.8, camY), camZ);
      this.camera.position.lerp(_vec3A, Math.min(1, dt * 9));
      this.camera.lookAt(targetX, targetY, targetZ);
    }

    // 5. Floating 3D Waypoint Beacon
    const obj = this.getObjective();
    if (obj.pos && this.stage !== 'title' && this.stage !== 'stage5_summary') {
      this.world.waypointGroup.visible = true;
      this.world.waypointGroup.position.set(
        obj.pos.x,
        2.75 + Math.sin(elapsed * 3.5) * 0.25,
        obj.pos.z,
      );
      this.world.waypointGroup.rotation.y = elapsed * 1.4;
      this.world.waypointMat.color.setHex(this.stage === 'stage3_my' ? 0x0f766e : 0xd97706);
      this.world.waypointMat.emissive.setHex(this.stage === 'stage3_my' ? 0x115e59 : 0xb45309);
    } else {
      this.world.waypointGroup.visible = false;
    }

    this.renderer.render(this.scene, this.camera);

    // 6. Throttled HUD snapshot push (12 Hz)
    this.hudThrottleTimer += dt;
    if (this.hudThrottleTimer >= 0.08) {
      this.hudThrottleTimer = 0;
      const nearest = this.computeNearestTarget();
      this.lastNearTarget = nearest.id;

      let waypoint: WaypointScreenInfo = {
        visible: false,
        onScreen: false,
        x: 0,
        y: 0,
        angleRad: 0,
        distance: 0,
        label: '',
      };

      if (obj.pos && this.stage !== 'title' && this.stage !== 'stage5_summary') {
        const dist = Math.hypot(this.playerPos.x - obj.pos.x, this.playerPos.z - obj.pos.z);
        _projVec.set(obj.pos.x, 2.35, obj.pos.z).project(this.camera);
        const w = this.container.clientWidth || window.innerWidth;
        const h = this.container.clientHeight || window.innerHeight;
        const behind = _projVec.z > 1;
        let sx = ((_projVec.x + 1) / 2) * w;
        let sy = ((-_projVec.y + 1) / 2) * h;
        if (behind) {
          sx = w - sx;
          sy = h - 90;
        }
        const margin = 64;
        const onScreen = !behind && sx > margin && sx < w - margin && sy > margin && sy < h - margin;
        const cx = w / 2;
        const cy = h / 2;
        const angleRad = Math.atan2(sy - cy, sx - cx);
        const clampedX = THREE.MathUtils.clamp(sx, margin, w - margin);
        const clampedY = THREE.MathUtils.clamp(sy, margin + 28, h - margin - 24);
        waypoint = {
          visible: dist > 3.2,
          onScreen,
          x: clampedX,
          y: clampedY,
          angleRad,
          distance: Math.round(dist),
          label: obj.label,
        };
      }

      this.callbacks.onHudUpdate({
        nearTarget: nearest.id,
        nearDistance: nearest.dist,
        zoneLabel: this.getZoneLabel(),
        waypoint,
        playerMap: {
          x: this.playerPos.x,
          z: this.playerPos.z,
          yaw: this.playerYaw,
        },
        cinematicActive: this.cinematicActive,
      });
    }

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
    this.renderer.domElement.removeEventListener('pointerdown', this.handlePointerDown);
    window.removeEventListener('pointermove', this.handlePointerMove);
    window.removeEventListener('pointerup', this.handlePointerUp);
    this.renderer.domElement.removeEventListener('wheel', this.handleWheel);
    window.removeEventListener('keydown', this.handleKeyDown);
    window.removeEventListener('keyup', this.handleKeyUp);
    window.removeEventListener('resize', this.handleResize);

    for (const d of this.world.disposables) {
      d.dispose();
    }
    this.scene.traverse((obj) => {
      if ((obj as THREE.Mesh).isMesh) {
        const mesh = obj as THREE.Mesh;
        mesh.geometry?.dispose();
        const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
        for (const m of mats) m.dispose();
      }
    });
    this.renderer.dispose();
    if (this.renderer.domElement.parentNode === this.container) {
      this.container.removeChild(this.renderer.domElement);
    }
  }
}
