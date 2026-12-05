import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CAVE_CHAMBERS, initialCaveState } from "./chamberState";
import { createKomodoTerritory } from "./KomodoTerritory.js";
import { resolvePlayerMovement } from "./playerCollision.ts";

const WAVE_PALETTES = {
  "d-wave": {
    bg: 0x090b12,
    fog: 0x090b12,
    key: 0x6b8cff,
    ambient: 0x222944,
    pulseHz: 0.8,
  },
  "theta-wave": {
    bg: 0x0c111d,
    fog: 0x0e1524,
    key: 0x58c4dd,
    ambient: 0x1d3547,
    pulseHz: 1.4,
  },
  "alpha-wave": {
    bg: 0x0d1716,
    fog: 0x10211e,
    key: 0x67e8b5,
    ambient: 0x1c3b32,
    pulseHz: 2.1,
  },
  "beta-wave": {
    bg: 0x18150c,
    fog: 0x211b0f,
    key: 0xf5b942,
    ambient: 0x3d2e14,
    pulseHz: 3.4,
  },
  "gamma-wave": {
    bg: 0x1d0f14,
    fog: 0x28121a,
    key: 0xff6b6b,
    ambient: 0x451c28,
    pulseHz: 5.0,
  },
  "z-wave": {
    bg: 0x140d24,
    fog: 0x1b1133,
    key: 0xc084fc,
    ambient: 0x331e59,
    pulseHz: 6.5,
  },
};

const FLOOR_Y = -3.7;
const PLAYER_BOUNDARY_RADIUS = 13;
const PLAYER_COLLISION_RADIUS = 0.42;
const INTERACTION_RADIUS = 2.5;
const MOVEMENT_CODES = new Set([
  "KeyW",
  "KeyA",
  "KeyS",
  "KeyD",
  "ArrowUp",
  "ArrowLeft",
  "ArrowDown",
  "ArrowRight",
]);

function disposeLoadedObject(root) {
  root.traverse((object) => {
    if (!object.isMesh) return;
    object.geometry.dispose();
    for (const material of Array.isArray(object.material)
      ? object.material
      : [object.material]) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
}

export class CaveWorldScene {
  constructor(
    containerEl,
    initialState = initialCaveState,
    initialPhase1State = {
      hasGoldenBough: false,
      enteredCave: false,
      shadowWallObserved: false,
      shadowWallChallengeCompleted: false,
      teleTreeBranches: [],
      ancientTabletRead: false,
      enteredLevelOne: false,
      firstChamberRelicRecovered: false,
    },
    initialPlayerPosition = { x: 0, z: 10.5 }
  ) {
    this.containerEl = containerEl;
    this.state = { ...initialState };
    this.phase1State = initialPhase1State;
    this.loader = new GLTFLoader();
    this.loadedChamberGlbs = new Map();
    this.clock = new THREE.Clock();
    this.rafId = null;
    this.disposed = false;
    this.pressedKeys = new Set();
    this.onInteract = null;
    this.onPromptChange = null;
    this.onPlayerPositionChange = null;
    this.onPlayerAvatarStatusChange = null;
    this.playerAvatarStatus = "Loading temporary Emberblade avatar.";
    this.currentPrompt = "";
    this.initialPlayerPosition = initialPlayerPosition;

    this._initScene();
    this._buildCoreProps();
    this.applyState(this.state);
    this._bindResize();
    this.viewportVisible = false;
    this.viewportObserver = new IntersectionObserver((entries) => {
      for (const entry of entries) this.viewportVisible = entry.isIntersecting;
    });
    this.viewportObserver.observe(this.containerEl);
    this._animate();
  }

  _initScene() {
    const width = Math.max(1, this.containerEl.clientWidth);
    const height = Math.max(1, this.containerEl.clientHeight);

    this.scene = new THREE.Scene();
    this.scene.fog = new THREE.FogExp2(0x090b12, 0.045);

    this.camera = new THREE.PerspectiveCamera(55, width / height, 0.1, 120);
    this.camera.position.set(0, 3.2, 11);

    this.renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    this.renderer.shadowMap.enabled = true;
    this.renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    this.renderer.domElement.tabIndex = 0;
    this.renderer.domElement.setAttribute(
      "aria-label",
      "3D cave world. Click here to move the explorer with WASD or arrow keys."
    );
    this.renderer.domElement.style.display = "block";
    this.renderer.domElement.style.outline = "none";
    this.renderer.domElement.addEventListener("pointerdown", this._focusCanvas);
    this.renderer.domElement.addEventListener("keydown", this._handleCanvasKeyDown);
    this.renderer.domElement.addEventListener("keyup", this._handleCanvasKeyUp);
    this.renderer.domElement.addEventListener("blur", this._clearPressedKeys);
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.enablePan = false;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 16;
    this.controls.target.set(0, FLOOR_Y + 1.2, 9);
    this.controls.update();

    this.containerEl.innerHTML = "";
    this.containerEl.appendChild(this.renderer.domElement);

    this.ambientLight = new THREE.AmbientLight(0x222944, 1.25);
    this.scene.add(this.ambientLight);

    this.caveFillLight = new THREE.HemisphereLight(0xffd6a1, 0x443020, 1.2);
    this.scene.add(this.caveFillLight);

    this.keyLight = new THREE.DirectionalLight(0x6b8cff, 2.0);
    this.keyLight.position.set(4, 8, 6);
    this.keyLight.castShadow = true;
    this.scene.add(this.keyLight);

    this.komodoLight = new THREE.PointLight(0xff3b30, 0.4, 10);
    this.komodoLight.position.set(-3.2, 1.2, -1.5);
    this.scene.add(this.komodoLight);
  }

  _buildCoreProps() {
    this.routePoints = {
      goldenBough: new THREE.Vector3(2.4, FLOOR_Y + 1.05, 6.8),
      caveEntrance: new THREE.Vector3(0, FLOOR_Y, 2.4),
      shadowWall: new THREE.Vector3(0, FLOOR_Y, -9.5),
      teleTree: new THREE.Vector3(-3.2, FLOOR_Y, -7.3),
      warmWatersGate: new THREE.Vector3(5.1, FLOOR_Y, -4.5),
      memoryPool: new THREE.Vector3(8, FLOOR_Y, -3.7),
      ancientTablet: new THREE.Vector3(9.4, FLOOR_Y, -1.7),
      levelOneEntrance: new THREE.Vector3(9.6, FLOOR_Y, -5.2),
      levelOneChamber: new THREE.Vector3(7.6, FLOOR_Y, -8.6),
      firstChamberRelic: new THREE.Vector3(7.6, FLOOR_Y, -8.7),
    };

    this.komodoTerritory = createKomodoTerritory(18);
    this.komodoDragon = this.komodoTerritory.getObjectByName("KomodoDragon");
    this.terrainCollisionCircles =
      this.komodoTerritory.userData.collisionCircles.map((collider) => ({
        type: "circle",
        ...collider,
      }));
    this.scene.add(this.komodoTerritory);

    // Depth / fractal ring marker that scales with fractalDepth
    const ringGeo = new THREE.TorusGeometry(2.6, 0.06, 16, 64);
    const ringMat = new THREE.MeshStandardMaterial({
      color: 0x7aa2f7,
      emissive: 0x1d2b53,
      roughness: 0.35,
      metalness: 0.6,
    });
    this.depthRing = new THREE.Mesh(ringGeo, ringMat);
    this.depthRing.position.set(0, 2.1, -2.0);
    this.scene.add(this.depthRing);

    // Golden Bough marker (emissive shifts once claimed)
    const boughGeo = new THREE.OctahedronGeometry(0.42, 1);
    const boughMat = new THREE.MeshStandardMaterial({
      color: 0xfbbf24,
      emissive: 0x78350f,
      emissiveIntensity: 0.6,
      roughness: 0.25,
      metalness: 0.85,
    });
    this.goldenBough = new THREE.Mesh(boughGeo, boughMat);
    this.goldenBough.position.copy(this.routePoints.goldenBough);
    this.scene.add(this.goldenBough);
    this.goldenBoughPedestal = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.72, 0.45, 12),
      new THREE.MeshStandardMaterial({
        color: 0x514638,
        roughness: 0.94,
        flatShading: true,
      })
    );
    this.goldenBoughPedestal.position.set(
      this.routePoints.goldenBough.x,
      FLOOR_Y + 0.225,
      this.routePoints.goldenBough.z
    );
    this.goldenBoughPedestal.castShadow = true;
    this.scene.add(this.goldenBoughPedestal);

    this._buildPlayer();
    this._buildRouteLandmarks();
    this._buildWarmWaters();
    this._buildLevelOneEntrance();
    this._buildLevelOneChamber();

    const restoredPosition = resolvePlayerMovement(
      this.initialPlayerPosition,
      { x: 0, z: 0 },
      this._getPlayerCollisionShapes(),
      PLAYER_COLLISION_RADIUS,
      PLAYER_BOUNDARY_RADIUS
    );
    const playerOffset = new THREE.Vector3(
      restoredPosition.x - this.player.position.x,
      0,
      restoredPosition.z - this.player.position.z
    );
    this.player.position.set(restoredPosition.x, FLOOR_Y, restoredPosition.z);
    this.camera.position.add(playerOffset);
    this.controls.target.add(playerOffset);

    this.chamberRoot = new THREE.Group();
    this.scene.add(this.chamberRoot);
  }

  _buildPlayer() {
    this.player = new THREE.Group();
    this.player.name = "TrogPlayer";
    this.player.position.set(0, FLOOR_Y, 10.5);
    this.playerPlaceholder = new THREE.Group();
    this.playerPlaceholder.name = "PrimitiveTrogFallback";

    const bodyMaterial = new THREE.MeshStandardMaterial({
      color: 0xb77b4a,
      roughness: 0.78,
      flatShading: true,
    });
    const headMaterial = new THREE.MeshStandardMaterial({
      color: 0xe7bd84,
      roughness: 0.72,
      flatShading: true,
    });
    const body = new THREE.Mesh(
      new THREE.CapsuleGeometry(0.34, 0.82, 4, 8),
      bodyMaterial
    );
    body.position.y = 0.92;
    body.castShadow = true;
    this.playerPlaceholder.add(body);

    const head = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.29, 0),
      headMaterial
    );
    head.position.set(0, 1.78, 0.04);
    head.castShadow = true;
    this.playerPlaceholder.add(head);

    const forwardMarker = new THREE.Mesh(
      new THREE.ConeGeometry(0.13, 0.34, 8),
      new THREE.MeshStandardMaterial({
        color: 0x67e8b5,
        emissive: 0x174c3a,
        roughness: 0.45,
      })
    );
    forwardMarker.rotation.x = Math.PI / 2;
    forwardMarker.position.set(0, 1.05, 0.48);
    this.playerPlaceholder.add(forwardMarker);
    this.player.add(this.playerPlaceholder);
    this.scene.add(this.player);
    void this._loadTemporaryEmberblade();
  }

  async _loadTemporaryEmberblade() {
    const url = new URL(
      "../assets/Meshy_AI_Emberblade_Warrior_St_1022153558_texture (2).glb",
      import.meta.url
    ).href;

    try {
      const gltf = await this.loader.loadAsync(url);
      if (this.disposed) {
        disposeLoadedObject(gltf.scene);
        return;
      }

      const bounds = new THREE.Box3().setFromObject(gltf.scene);
      const size = bounds.getSize(new THREE.Vector3());
      if (!Number.isFinite(size.y) || size.y <= 0) {
        disposeLoadedObject(gltf.scene);
        throw new Error("model has no visible height");
      }

      let skinnedMeshCount = 0;
      gltf.scene.traverse((object) => {
        if (object instanceof THREE.Mesh) {
          object.castShadow = true;
          object.receiveShadow = true;
        }
        if (object instanceof THREE.SkinnedMesh) skinnedMeshCount += 1;
      });

      const center = bounds.getCenter(new THREE.Vector3());
      const scale = 2.35 / size.y;
      gltf.scene.scale.setScalar(scale);
      gltf.scene.position.set(
        -center.x * scale,
        -bounds.min.y * scale,
        -center.z * scale
      );
      gltf.scene.name = "TemporaryEmberbladeAvatar";
      this.player.add(gltf.scene);
      this.playerPlaceholder.visible = false;
      this.playerAvatarModel = gltf.scene;
      const animationNote =
        skinnedMeshCount > 0 && gltf.animations.length > 0
          ? "rigged and animated"
          : "static, with no rig or animation";
      this._setPlayerAvatarStatus(`Emberblade loaded (${animationNote}).`);
    } catch (error) {
      if (this.disposed) return;
      console.error(
        "Temporary Emberblade avatar failed to load; using primitive Trog fallback.",
        error
      );
      this._setPlayerAvatarStatus(
        "Emberblade failed to load; using primitive Trog fallback."
      );
    }
  }

  _setPlayerAvatarStatus(status) {
    this.playerAvatarStatus = status;
    this.onPlayerAvatarStatusChange?.(status);
  }

  _buildRouteLandmarks() {
    const stoneMaterial = new THREE.MeshStandardMaterial({
      color: 0x514638,
      roughness: 0.94,
      flatShading: true,
    });
    const darkStoneMaterial = new THREE.MeshStandardMaterial({
      color: 0x211d1a,
      roughness: 0.92,
      flatShading: true,
    });

    this.entranceGate = new THREE.Group();
    this.entranceGate.position.copy(this.routePoints.caveEntrance);
    const pillarGeometry = new THREE.BoxGeometry(0.75, 4.2, 1.05);
    for (const x of [-2.55, 2.55]) {
      const pillar = new THREE.Mesh(pillarGeometry, stoneMaterial);
      pillar.position.set(x, 2.1, 0);
      pillar.castShadow = true;
      this.entranceGate.add(pillar);
    }
    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(5.8, 0.8, 1.15),
      stoneMaterial
    );
    lintel.position.set(0, 4.1, 0);
    lintel.castShadow = true;
    this.entranceGate.add(lintel);

    this.gateDoors = new THREE.Group();
    for (const direction of [-1, 1]) {
      const door = new THREE.Mesh(
        new THREE.BoxGeometry(1.55, 3.25, 0.38),
        darkStoneMaterial
      );
      door.position.set(direction * 0.79, 1.63, 0.18);
      door.castShadow = true;
      this.gateDoors.add(door);
    }
    this.entranceGate.add(this.gateDoors);
    this.scene.add(this.entranceGate);
    this.gateOpenAmount = 0;
    this.gateOpenTarget = this.phase1State.hasGoldenBough ? 1 : 0;

    this.shadowWall = new THREE.Group();
    this.shadowWall.position.copy(this.routePoints.shadowWall);
    this.shadowWall.position.y = FLOOR_Y + 2.45;
    const wall = new THREE.Mesh(
      new THREE.PlaneGeometry(9.2, 4.9),
      new THREE.MeshStandardMaterial({
        color: 0x242932,
        roughness: 0.98,
        side: THREE.DoubleSide,
      })
    );
    wall.position.z = -0.15;
    this.shadowWall.add(wall);

    for (const x of [-4.85, 4.85]) {
      const frame = new THREE.Mesh(
        new THREE.BoxGeometry(0.42, 5.3, 0.65),
        stoneMaterial
      );
      frame.position.set(x, 0, 0);
      frame.castShadow = true;
      this.shadowWall.add(frame);
    }
    const shadowMaterial = new THREE.MeshBasicMaterial({
      color: 0x080a0d,
      transparent: true,
      opacity: 0.72,
      side: THREE.DoubleSide,
    });
    this.wallShadow = new THREE.Mesh(
      new THREE.CircleGeometry(1, 20),
      shadowMaterial
    );
    this.wallShadow.scale.set(1.25, 0.78, 1);
    this.wallShadow.position.set(0, 0, 0.02);
    this.shadowWall.add(this.wallShadow);
    this.scene.add(this.shadowWall);

    this.teleTree = new THREE.Group();
    this.teleTree.name = "FirstTeleTree";
    this.teleTree.position.copy(this.routePoints.teleTree);
    const trunkMaterial = new THREE.MeshStandardMaterial({
      color: 0x8b5e3c,
      roughness: 0.82,
      flatShading: true,
    });
    const leafMaterial = new THREE.MeshStandardMaterial({
      color: 0x67e8b5,
      emissive: 0x124b3d,
      emissiveIntensity: 0.5,
      roughness: 0.58,
      flatShading: true,
    });
    const trunk = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.24, 2.4, 7),
      trunkMaterial
    );
    trunk.position.y = 1.2;
    trunk.castShadow = true;
    this.teleTree.add(trunk);

    for (const [x, y, z] of [
      [-0.62, 2.0, 0],
      [0.62, 2.45, 0],
      [0, 3.0, 0],
    ]) {
      const branch = new THREE.Mesh(
        new THREE.CylinderGeometry(0.07, 0.12, 1.1, 6),
        trunkMaterial
      );
      branch.position.set(x * 0.52, y - 0.3, z);
      branch.rotation.z = x < 0 ? -0.7 : 0.7;
      this.teleTree.add(branch);

      const leaf = new THREE.Mesh(
        new THREE.IcosahedronGeometry(0.58, 1),
        leafMaterial
      );
      leaf.position.set(x, y, z);
      leaf.castShadow = true;
      this.teleTree.add(leaf);
    }
    this.teleTree.scale.setScalar(0);
    this.teleTreeGrowth = 0;
    this.teleTreeGrowthTarget = this.phase1State.teleTreeBranches.length > 0 ? 1 : 0;
    this.scene.add(this.teleTree);

    this.teleTreeSeed = new THREE.Group();
    this.teleTreeSeed.name = "TeleTreeSeed";
    this.teleTreeSeed.position.copy(this.routePoints.teleTree);
    this.teleTreeSeed.position.y += 0.45;
    const seed = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.22, 1),
      new THREE.MeshStandardMaterial({
        color: 0x67e8b5,
        emissive: 0x1b8c68,
        emissiveIntensity: 1.1,
        flatShading: true,
      })
    );
    seed.castShadow = true;
    this.teleTreeSeed.add(seed);
    const seedRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.42, 0.035, 8, 32),
      new THREE.MeshBasicMaterial({ color: 0x67e8b5, transparent: true, opacity: 0.85 })
    );
    seedRing.rotation.x = Math.PI / 2;
    seedRing.position.y = -0.34;
    this.teleTreeSeed.add(seedRing);
    this.teleTreeSeed.visible = false;
    this.scene.add(this.teleTreeSeed);
  }

  _buildWarmWaters() {
    const region = new THREE.Group();
    region.name = "WarmWaters";
    this.scene.add(region);

    const stoneMaterial = new THREE.MeshStandardMaterial({
      color: 0x4d5148,
      roughness: 0.9,
      flatShading: true,
    });
    const poolBase = new THREE.Mesh(
      new THREE.CylinderGeometry(1.58, 1.8, 0.42, 32),
      stoneMaterial
    );
    poolBase.position.set(
      this.routePoints.memoryPool.x,
      FLOOR_Y + 0.12,
      this.routePoints.memoryPool.z
    );
    poolBase.receiveShadow = true;
    region.add(poolBase);

    const water = new THREE.Mesh(
      new THREE.CircleGeometry(1.36, 48),
      new THREE.MeshPhysicalMaterial({
        color: 0x48b8b0,
        emissive: 0x103f3a,
        emissiveIntensity: 0.55,
        roughness: 0.2,
        metalness: 0.22,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
      })
    );
    water.rotation.x = -Math.PI / 2;
    water.position.set(
      this.routePoints.memoryPool.x,
      FLOOR_Y + 0.34,
      this.routePoints.memoryPool.z
    );
    region.add(water);
    this.poolRippleRings = [];
    for (let index = 0; index < 3; index += 1) {
      const ripple = new THREE.Mesh(
        new THREE.TorusGeometry(0.35 + index * 0.28, 0.025, 8, 40),
        new THREE.MeshBasicMaterial({
          color: 0xb5fff2,
          transparent: true,
          opacity: 0.45,
        })
      );
      ripple.rotation.x = Math.PI / 2;
      ripple.position.set(
        this.routePoints.memoryPool.x,
        FLOOR_Y + 0.37 + index * 0.005,
        this.routePoints.memoryPool.z
      );
      this.poolRippleRings.push(ripple);
      region.add(ripple);
    }

    this.warmWatersGate = new THREE.Group();
    this.warmWatersGate.position.copy(this.routePoints.warmWatersGate);
    const gatePillarGeometry = new THREE.BoxGeometry(0.45, 2.8, 0.45);
    for (const z of [-1.45, 1.45]) {
      const pillar = new THREE.Mesh(gatePillarGeometry, stoneMaterial);
      pillar.position.set(0, 1.4, z);
      pillar.castShadow = true;
      this.warmWatersGate.add(pillar);
    }
    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(0.6, 0.45, 3.5),
      stoneMaterial
    );
    lintel.position.set(0, 2.7, 0);
    this.warmWatersGate.add(lintel);

    this.warmWatersBarrier = new THREE.Mesh(
      new THREE.BoxGeometry(0.12, 2.15, 2.7),
      new THREE.MeshBasicMaterial({
        color: 0x4ce4d0,
        transparent: true,
        opacity: 0.42,
      })
    );
    this.warmWatersBarrier.position.set(0, 1.12, 0);
    this.warmWatersGate.add(this.warmWatersBarrier);
    region.add(this.warmWatersGate);

    const tabletBase = new THREE.Mesh(
      new THREE.CylinderGeometry(0.48, 0.58, 0.42, 10),
      stoneMaterial
    );
    tabletBase.position.set(
      this.routePoints.ancientTablet.x,
      FLOOR_Y + 0.21,
      this.routePoints.ancientTablet.z
    );
    tabletBase.castShadow = true;
    region.add(tabletBase);
    const tablet = new THREE.Mesh(
      new THREE.BoxGeometry(0.88, 1.32, 0.24),
      new THREE.MeshStandardMaterial({
        color: 0x75634a,
        roughness: 0.85,
        metalness: 0.08,
        flatShading: true,
      })
    );
    tablet.position.set(
      this.routePoints.ancientTablet.x,
      FLOOR_Y + 1.08,
      this.routePoints.ancientTablet.z
    );
    tablet.castShadow = true;
    region.add(tablet);

    const tabletRune = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.17, 0),
      new THREE.MeshStandardMaterial({
        color: 0x67e8d0,
        emissive: 0x1b8c68,
        emissiveIntensity: 0.75,
      })
    );
    tabletRune.position.set(
      this.routePoints.ancientTablet.x,
      FLOOR_Y + 1.35,
      this.routePoints.ancientTablet.z + 0.14
    );
    region.add(tabletRune);
    this.ancientTabletRune = tabletRune;

    this.warmWatersUnlocked = this.phase1State.teleTreeBranches.length > 0;
    this.warmWatersBarrier.visible = !this.warmWatersUnlocked;
  }

  _buildLevelOneEntrance() {
    const entrance = new THREE.Group();
    entrance.name = "LevelOneEntrance";
    entrance.position.copy(this.routePoints.levelOneEntrance);

    const stoneMaterial = new THREE.MeshStandardMaterial({
      color: 0x4d5148,
      roughness: 0.9,
      flatShading: true,
    });
    const gateMaterial = new THREE.MeshStandardMaterial({
      color: 0x28353c,
      emissive: 0x0b282c,
      emissiveIntensity: 0.55,
      metalness: 0.42,
      roughness: 0.68,
    });
    const markerMaterial = new THREE.MeshStandardMaterial({
      color: 0x67e8d0,
      emissive: 0x1b8c68,
      emissiveIntensity: 0.9,
    });

    for (const direction of [-1, 1]) {
      const pillar = new THREE.Mesh(
        new THREE.BoxGeometry(0.44, 3.8, 0.65),
        stoneMaterial
      );
      pillar.position.set(direction * 1.35, 1.9, 0);
      pillar.castShadow = true;
      entrance.add(pillar);

      const tunnelWall = new THREE.Mesh(
        new THREE.BoxGeometry(0.35, 2.9, 3.0),
        stoneMaterial
      );
      tunnelWall.position.set(direction * 1.35, 1.45, -1.55);
      tunnelWall.castShadow = true;
      entrance.add(tunnelWall);
    }

    const lintel = new THREE.Mesh(
      new THREE.BoxGeometry(3.2, 0.48, 0.72),
      stoneMaterial
    );
    lintel.position.set(0, 3.8, 0);
    lintel.castShadow = true;
    entrance.add(lintel);

    const tunnelRoof = new THREE.Mesh(
      new THREE.BoxGeometry(3.0, 0.3, 3.1),
      stoneMaterial
    );
    tunnelRoof.position.set(0, 3.0, -1.55);
    entrance.add(tunnelRoof);

    const tunnelEnd = new THREE.Mesh(
      new THREE.BoxGeometry(2.55, 2.65, 0.28),
      new THREE.MeshStandardMaterial({
        color: 0x111820,
        emissive: 0x07141b,
        emissiveIntensity: 0.7,
      })
    );
    tunnelEnd.position.set(0, 1.32, -3.12);
    this.levelOneTunnelSeal = tunnelEnd;
    entrance.add(tunnelEnd);

    this.levelOneGatePanels = [];
    for (const direction of [-1, 1]) {
      const panel = new THREE.Mesh(
        new THREE.BoxGeometry(1.2, 2.85, 0.16),
        gateMaterial
      );
      panel.position.set(direction * 0.6, 1.43, 0.08);
      panel.castShadow = true;
      entrance.add(panel);
      this.levelOneGatePanels.push(panel);
    }

    const gateRune = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.22, 0),
      markerMaterial
    );
    gateRune.position.set(0, 2.85, 0.2);
    entrance.add(gateRune);
    this.levelOneGateRune = gateRune;
    this.levelOneEntrance = entrance;
    this.levelOneGateOpenAmount = this.phase1State.ancientTabletRead ? 1 : 0;
    this.levelOneGateOpenTarget = this.phase1State.ancientTabletRead ? 1 : 0;
    tunnelEnd.visible = this.levelOneGateOpenAmount < 0.98;
    entrance.visible = this.phase1State.teleTreeBranches.length > 0;
    this.scene.add(entrance);
  }

  _buildLevelOneChamber() {
    const chamber = new THREE.Group();
    chamber.name = "LevelOneResonanceChamber";
    chamber.position.copy(this.routePoints.levelOneChamber);

    const stoneMaterial = new THREE.MeshStandardMaterial({
      color: 0x454a52,
      roughness: 0.92,
      flatShading: true,
    });
    const floorMaterial = new THREE.MeshStandardMaterial({
      color: 0x252a32,
      roughness: 0.88,
      metalness: 0.12,
    });
    const relicMaterial = new THREE.MeshStandardMaterial({
      color: 0xf0a36d,
      emissive: 0xb84220,
      emissiveIntensity: 1.2,
      metalness: 0.38,
      roughness: 0.24,
    });
    const runeMaterial = new THREE.MeshStandardMaterial({
      color: 0x67e8d0,
      emissive: 0x1b8c68,
      emissiveIntensity: 0.75,
      metalness: 0.25,
      roughness: 0.38,
    });

    const floor = new THREE.Mesh(
      new THREE.CylinderGeometry(2.15, 2.35, 0.16, 24),
      floorMaterial
    );
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    chamber.add(floor);

    const floorRing = new THREE.Mesh(
      new THREE.TorusGeometry(1.95, 0.045, 8, 48),
      runeMaterial
    );
    floorRing.rotation.x = Math.PI / 2;
    floorRing.position.y = 0.08;
    chamber.add(floorRing);
    this.levelOneFloorRing = floorRing;

    this.levelOneChamberCollisionCircles = [];
    for (const [x, z] of [
      [-1.65, -1.35],
      [1.65, -1.35],
      [-1.65, 1.35],
      [1.65, 1.35],
    ]) {
      const pillar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.25, 0.36, 2.45, 7),
        stoneMaterial
      );
      pillar.position.set(x, 1.2, z);
      pillar.castShadow = true;
      chamber.add(pillar);
      this.levelOneChamberCollisionCircles.push({
        type: "circle",
        x: this.routePoints.levelOneChamber.x + x,
        z: this.routePoints.levelOneChamber.z + z,
        radius: 0.42,
      });
    }

    const altar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.62, 0.78, 0.42, 10),
      stoneMaterial
    );
    altar.position.set(0, 0.25, -0.1);
    altar.castShadow = true;
    chamber.add(altar);

    const relic = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 1),
      relicMaterial
    );
    relic.position.set(0, 0.92, -0.1);
    relic.castShadow = true;
    chamber.add(relic);
    this.levelOneRelic = relic;

    const relicHalo = new THREE.Mesh(
      new THREE.TorusGeometry(0.68, 0.035, 8, 32),
      runeMaterial
    );
    relicHalo.position.copy(relic.position);
    relicHalo.rotation.x = Math.PI / 2;
    chamber.add(relicHalo);
    this.levelOneRelicHalo = relicHalo;

    const relicLight = new THREE.PointLight(0xff754f, 1.15, 4.5);
    relicLight.position.set(0, 1.3, -0.1);
    chamber.add(relicLight);
    this.levelOneRelicLight = relicLight;

    this.levelOneChamber = chamber;
    chamber.visible = this.phase1State.enteredLevelOne;
    relic.visible = !this.phase1State.firstChamberRelicRecovered;
    relicHalo.visible = relic.visible;
    relicLight.visible = relic.visible;
    this.scene.add(chamber);
  }

  _focusCanvas = () => {
    this.renderer.domElement.focus({ preventScroll: true });
  };

  _clearPressedKeys = () => {
    const hadMovement = this.pressedKeys.size > 0;
    this.pressedKeys.clear();
    if (hadMovement) this._notifyPlayerPositionChange();
  };

  _handleCanvasKeyDown = (event) => {
    const target = event.target;
    if (
      target instanceof HTMLElement &&
      (target.isContentEditable || target.matches("input, textarea, select"))
    ) {
      return;
    }

    if (MOVEMENT_CODES.has(event.code)) {
      this.pressedKeys.add(event.code);
      event.preventDefault();
      event.stopPropagation();
      return;
    }

    if (event.code === "KeyE") {
      event.preventDefault();
      event.stopPropagation();
      if (!event.repeat) {
        const nearby = this._getNearbyInteraction();
        if (nearby) {
          this.onInteract?.(nearby.target);
        }
      }
    }
  };

  _handleCanvasKeyUp = (event) => {
    if (!MOVEMENT_CODES.has(event.code)) return;
    this.pressedKeys.delete(event.code);
    this._notifyPlayerPositionChange();
    event.preventDefault();
    event.stopPropagation();
  };

  setOnInteract(callback) {
    this.onInteract = callback;
  }

  setOnPromptChange(callback) {
    this.onPromptChange = callback;
    this._updateInteractionPrompt();
  }

  setOnPlayerPositionChange(callback) {
    this.onPlayerPositionChange = callback;
    if (callback) this._notifyPlayerPositionChange();
  }

  setOnPlayerAvatarStatusChange(callback) {
    this.onPlayerAvatarStatusChange = callback;
    callback?.(this.playerAvatarStatus);
  }

  _notifyPlayerPositionChange() {
    this.onPlayerPositionChange?.({
      x: this.player.position.x,
      z: this.player.position.z,
    });
  }

  setPhase1State(state) {
    this.phase1State = state;
    this.gateOpenTarget = state.hasGoldenBough ? 1 : 0;
    this.teleTreeGrowthTarget = state.teleTreeBranches.length > 0 ? 1 : 0;
    this.warmWatersUnlocked = state.teleTreeBranches.length > 0;
    this.warmWatersBarrier.visible = !this.warmWatersUnlocked;
    this.levelOneEntrance.visible = this.warmWatersUnlocked;
    this.levelOneGateOpenTarget = state.ancientTabletRead ? 1 : 0;
    this.levelOneChamber.visible = state.enteredLevelOne;
    this.levelOneRelic.visible = !state.firstChamberRelicRecovered;
    this.levelOneRelicHalo.visible = !state.firstChamberRelicRecovered;
    this.levelOneRelicLight.visible = !state.firstChamberRelicRecovered;
    this.teleTreeSeed.visible =
      state.shadowWallChallengeCompleted &&
      state.teleTreeBranches.length === 0;
    this._updateInteractionPrompt();
  }

  _getNearbyInteraction() {
    const interactions = [
      {
        target: "golden-bough",
        point: this.routePoints.goldenBough,
        available: !this.phase1State.hasGoldenBough,
        prompt: "Press E to claim the Golden Bough",
      },
      {
        target: "cave-entrance",
        point: this.routePoints.caveEntrance,
        available: !this.phase1State.enteredCave,
        prompt: this.phase1State.hasGoldenBough
          ? "Press E to enter the Cave"
          : "The gate is sealed — claim the Golden Bough first",
      },
      {
        target: "shadow-wall",
        point: this.routePoints.shadowWall,
        available: !this.phase1State.shadowWallObserved,
        prompt: this.phase1State.enteredCave
          ? "Press E to observe the Shadow Wall"
          : "Enter the Cave before observing the Shadow Wall",
      },
      {
        target: "tele-tree",
        point: this.routePoints.teleTree,
        available:
          this.phase1State.shadowWallChallengeCompleted &&
          this.phase1State.teleTreeBranches.length === 0,
        prompt: "Press E to awaken the TELE-TREE seed",
      },
      {
        target: "ancient-tablet",
        point: this.routePoints.ancientTablet,
        available: this.phase1State.teleTreeBranches.length > 0,
        prompt: this.phase1State.ancientTabletRead
          ? "Press E to reread the Ancient Tablet"
          : "Press E to read the Ancient Tablet",
      },
      {
        target: "level-one-entrance",
        point: this.routePoints.levelOneEntrance
          .clone()
          .add(new THREE.Vector3(0, 0, 0.8)),
        available:
          this.phase1State.ancientTabletRead &&
          !this.phase1State.enteredLevelOne,
        prompt: "Press E to enter the Level 1 doorway",
      },
      {
        target: "first-chamber-relic",
        point: this.routePoints.firstChamberRelic,
        available:
          this.phase1State.enteredLevelOne &&
          !this.phase1State.firstChamberRelicRecovered,
        prompt: "Press E to recover the Resonance Shard",
      },
    ];

    return interactions
      .filter(
        (interaction) =>
          interaction.available &&
          Math.hypot(
            this.player.position.x - interaction.point.x,
            this.player.position.z - interaction.point.z
          ) <= INTERACTION_RADIUS
      )
      .sort(
        (left, right) =>
          this.player.position.distanceTo(left.point) -
          this.player.position.distanceTo(right.point)
      )[0] ?? null;
  }

  _updateInteractionPrompt() {
    const nearby = this._getNearbyInteraction();
    let prompt = nearby?.prompt;
    if (!prompt && this.phase1State.enteredLevelOne) {
      prompt = this.phase1State.firstChamberRelicRecovered
        ? "First chamber cleared · the labyrinth beyond is not built yet"
        : "The Resonance Chamber is open · find the glowing shard";
    } else if (!prompt && this.phase1State.shadowWallObserved) {
      if (this.phase1State.teleTreeBranches.length > 0) {
        prompt = this.phase1State.ancientTabletRead
          ? "The First Civilization Fragment is recorded in your Quest Journal"
          : "The Warm Waters passage is open · find the Ancient Tablet";
      } else if (this.phase1State.shadowWallChallengeCompleted) {
        prompt = "The TELE-TREE seed is glowing · approach it and press E";
      } else {
        prompt = "Shadow observed · solve the Shadow Wall challenge to reveal the TELE-TREE seed";
      }
    }
    prompt ??=
      "Click the world to control the explorer · WASD/arrows move · E interacts nearby";
    if (prompt === this.currentPrompt) return;
    this.currentPrompt = prompt;
    this.onPromptChange?.(prompt);
  }

  _getPlayerCollisionShapes() {
    const entranceZ = this.routePoints.caveEntrance.z;
    const gateX = this.routePoints.warmWatersGate.x;
    const gateZ = this.routePoints.warmWatersGate.z;
    const shapes = [
      ...this.terrainCollisionCircles,
      {
        type: "circle",
        x: this.routePoints.goldenBough.x,
        z: this.routePoints.goldenBough.z,
        radius: 0.72,
      },
      {
        type: "box",
        minX: -2.95,
        maxX: -2.15,
        minZ: entranceZ - 0.55,
        maxZ: entranceZ + 0.55,
      },
      {
        type: "box",
        minX: 2.15,
        maxX: 2.95,
        minZ: entranceZ - 0.55,
        maxZ: entranceZ + 0.55,
      },
      {
        type: "box",
        minX: -5.15,
        maxX: 5.15,
        minZ: -9.83,
        maxZ: -9.17,
      },
      {
        type: "box",
        minX: gateX - 0.24,
        maxX: gateX + 0.24,
        minZ: gateZ - 1.68,
        maxZ: gateZ - 1.22,
      },
      {
        type: "box",
        minX: gateX - 0.24,
        maxX: gateX + 0.24,
        minZ: gateZ + 1.22,
        maxZ: gateZ + 1.68,
      },
      {
        type: "circle",
        x: this.routePoints.memoryPool.x,
        z: this.routePoints.memoryPool.z,
        radius: 1.55,
      },
      {
        type: "circle",
        x: this.routePoints.ancientTablet.x,
        z: this.routePoints.ancientTablet.z,
        radius: 0.58,
      },
    ];

    for (const direction of [-1, 1]) {
      const doorX =
        direction * (0.79 + this.gateOpenAmount * 1.15);
      shapes.push({
        type: "box",
        minX: doorX - 0.775,
        maxX: doorX + 0.775,
        minZ: entranceZ - 0.01,
        maxZ: entranceZ + 0.37,
      });
    }

    if (!this.warmWatersUnlocked) {
      shapes.push({
        type: "box",
        minX: gateX - 0.08,
        maxX: gateX + 0.08,
        minZ: gateZ - 1.35,
        maxZ: gateZ + 1.35,
      });
    }

    if (this.phase1State.teleTreeBranches.length > 0) {
      shapes.push({
        type: "circle",
        x: this.routePoints.teleTree.x,
        z: this.routePoints.teleTree.z,
        radius: 0.3,
      });
    }

    if (this.levelOneEntrance.visible) {
      const entranceX = this.routePoints.levelOneEntrance.x;
      const entranceZ = this.routePoints.levelOneEntrance.z;
      for (const direction of [-1, 1]) {
        shapes.push({
          type: "box",
          minX: entranceX + direction * 1.57 - 0.18,
          maxX: entranceX + direction * 1.57 + 0.18,
          minZ: entranceZ - 3.05,
          maxZ: entranceZ + 0.33,
        });
      }

      if (this.levelOneGateOpenAmount < 0.98) {
        shapes.push({
          type: "box",
          minX: entranceX - 1.38,
          maxX: entranceX + 1.38,
          minZ: entranceZ - 3.34,
          maxZ: entranceZ - 2.9,
        });
      }

      if (this.levelOneChamber.visible) {
        shapes.push(...this.levelOneChamberCollisionCircles);
        if (!this.phase1State.firstChamberRelicRecovered) {
          shapes.push({
            type: "circle",
            x: this.routePoints.firstChamberRelic.x,
            z: this.routePoints.firstChamberRelic.z,
            radius: 0.72,
          });
        }
      }

      if (this.levelOneGateOpenAmount < 0.7) {
        for (const direction of [-1, 1]) {
          const panelX =
            entranceX + direction * (0.6 + this.levelOneGateOpenAmount * 1.25);
          shapes.push({
            type: "box",
            minX: panelX - 0.6,
            maxX: panelX + 0.6,
            minZ: entranceZ + 0.0,
            maxZ: entranceZ + 0.16,
          });
        }
      }
    }

    return shapes;
  }

  _movePlayer(delta) {
    let forwardInput = 0;
    let rightInput = 0;
    if (this.pressedKeys.has("KeyW") || this.pressedKeys.has("ArrowUp")) {
      forwardInput += 1;
    }
    if (this.pressedKeys.has("KeyS") || this.pressedKeys.has("ArrowDown")) {
      forwardInput -= 1;
    }
    if (this.pressedKeys.has("KeyD") || this.pressedKeys.has("ArrowRight")) {
      rightInput += 1;
    }
    if (this.pressedKeys.has("KeyA") || this.pressedKeys.has("ArrowLeft")) {
      rightInput -= 1;
    }
    if (forwardInput === 0 && rightInput === 0) return;

    const forward = this.controls.target.clone().sub(this.camera.position);
    forward.y = 0;
    forward.normalize();
    const right = forward.clone().cross(new THREE.Vector3(0, 1, 0)).normalize();
    const movement = forward
      .multiplyScalar(forwardInput)
      .add(right.multiplyScalar(rightInput));
    if (movement.lengthSq() === 0) return;
    movement.normalize().multiplyScalar(3.2 * delta);

    const current = this.player.position;
    const resolved = resolvePlayerMovement(
      { x: current.x, z: current.z },
      { x: movement.x, z: movement.z },
      this._getPlayerCollisionShapes(),
      PLAYER_COLLISION_RADIUS,
      PLAYER_BOUNDARY_RADIUS
    );
    movement.set(resolved.x - current.x, 0, resolved.z - current.z);
    this.player.position.add(movement);
    this.player.position.y = FLOOR_Y;
    if (movement.lengthSq() > 1e-8) {
      this.player.rotation.y = Math.atan2(movement.x, movement.z);
    }

    this.camera.position.add(movement);
    this.controls.target.add(movement);
    this._notifyPlayerPositionChange();
  }

  async _loadChamberGlb(chamber) {
    if (!chamber?.glbUrl) return;
    if (this.loadedChamberGlbs.has(chamber.id)) {
      return this.loadedChamberGlbs.get(chamber.id);
    }

    try {
      const gltf = await this.loader.loadAsync(chamber.glbUrl);
      const model = gltf.scene;
      this.loadedChamberGlbs.set(chamber.id, model);
      return model;
    } catch {
      // Keep scene running cleanly when .glb assets aren't present yet
      return null;
    }
  }

  async applyState(nextState) {
    this.state = { ...this.state, ...nextState };
    const palette = WAVE_PALETTES[this.state.waveBand] || WAVE_PALETTES["d-wave"];

    this.scene.background = new THREE.Color(palette.bg);
    if (this.scene.fog) {
      this.scene.fog.color.setHex(palette.fog);
      const tensionNorm = (this.state.tension || 0) / 100;
      this.scene.fog.density = 0.03 + tensionNorm * 0.045;
    }

    this.ambientLight.color.setHex(palette.ambient);
    this.keyLight.color.setHex(palette.key);

    // Scale depth ring with fractalDepth (1..12)
    const depthScale = 0.65 + ((this.state.fractalDepth || 2) / 12) * 1.15;
    this.depthRing.scale.set(depthScale, depthScale, 1);
    this.depthRing.material.color.setHex(palette.key);

    // Komodo alert drives point light and proximity scale
    const alertNorm = (this.state.komodoAlert || 0) / 100;
    this.komodoLight.intensity = 0.25 + alertNorm * 3.2;
    this.komodoDragon.scale.setScalar(0.85 + alertNorm * 0.45);

    // Golden Bough state
    if (this.state.goldenBoughClaimed) {
      this.goldenBough.material.emissive.setHex(0xf59e0b);
      this.goldenBough.material.emissiveIntensity = 1.6;
      this.goldenBough.position.y = this.routePoints.goldenBough.y + 0.45;
    } else {
      this.goldenBough.material.emissive.setHex(0x78350f);
      this.goldenBough.material.emissiveIntensity = 0.5;
      this.goldenBough.position.y = this.routePoints.goldenBough.y;
    }

    // Swap active chamber GLB if available
    const chamber = CAVE_CHAMBERS.find((c) => c.id === this.state.activeChamberId);
    if (chamber) {
      const model = await this._loadChamberGlb(chamber);
      this.chamberRoot.clear();
      if (model) {
        this.chamberRoot.add(model);
      }
    }
  }

  _animateRoute(elapsed, delta) {
    this._movePlayer(delta);
    this._updateInteractionPrompt();

    const gateStep = Math.min(delta * 2.5, 1);
    this.gateOpenAmount +=
      (this.gateOpenTarget - this.gateOpenAmount) * gateStep;
    this.gateDoors.children[0].position.x = -0.79 - this.gateOpenAmount * 1.15;
    this.gateDoors.children[1].position.x = 0.79 + this.gateOpenAmount * 1.15;

    const levelOneGateStep = Math.min(delta * 1.8, 1);
    this.levelOneGateOpenAmount +=
      (this.levelOneGateOpenTarget - this.levelOneGateOpenAmount) *
      levelOneGateStep;
    this.levelOneTunnelSeal.scale.y = Math.max(
      0,
      1 - this.levelOneGateOpenAmount
    );
    this.levelOneTunnelSeal.position.y =
      1.32 + this.levelOneGateOpenAmount * 1.4;
    this.levelOneTunnelSeal.visible = this.levelOneGateOpenAmount < 0.98;
    for (const [index, panel] of this.levelOneGatePanels.entries()) {
      const direction = index === 0 ? -1 : 1;
      panel.position.x =
        direction * (0.6 + this.levelOneGateOpenAmount * 1.25);
    }
    this.levelOneGateRune.rotation.y = elapsed * 0.5;

    const treeStep = Math.min(delta * 1.8, 1);
    this.teleTreeGrowth +=
      (this.teleTreeGrowthTarget - this.teleTreeGrowth) * treeStep;
    this.teleTree.scale.setScalar(this.teleTreeGrowth);
    this.teleTree.rotation.y = Math.sin(elapsed * 0.5) * 0.06;
    this.teleTreeSeed.visible =
      this.phase1State.shadowWallChallengeCompleted &&
      this.phase1State.teleTreeBranches.length === 0;
    if (this.teleTreeSeed.visible) {
      this.teleTreeSeed.rotation.y = elapsed * 0.7;
      this.teleTreeSeed.scale.setScalar(0.94 + Math.sin(elapsed * 2.2) * 0.08);
    }

    this.wallShadow.position.x = Math.sin(elapsed * 0.42) * 2.1;
    this.wallShadow.material.opacity = this.phase1State.shadowWallObserved
      ? 0.92
      : 0.58;

    for (const [index, ripple] of this.poolRippleRings.entries()) {
      const phase = (elapsed * 0.35 + index / 3) % 1;
      const scale = 0.72 + phase * 0.45;
      ripple.scale.setScalar(scale);
      ripple.material.opacity = 0.42 * (1 - phase);
      ripple.visible = phase < 0.98;
    }
    this.ancientTabletRune.rotation.y = elapsed * 0.45;
    this.levelOneRelic.rotation.y = elapsed * 0.8;
    this.levelOneRelicHalo.rotation.z = elapsed * 0.35;
    this.levelOneFloorRing.rotation.z = -elapsed * 0.12;
  }

  _animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this._animate());

    const delta = Math.min(this.clock.getDelta(), 0.05);
    const elapsed = this.clock.elapsedTime;
    const palette = WAVE_PALETTES[this.state.waveBand] || WAVE_PALETTES["d-wave"];
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * Math.PI * 2 * palette.pulseHz * 0.25);

    this._animateRoute(elapsed, delta);
    this.komodoTerritory.userData.update(elapsed);
    this.keyLight.intensity = 1.5 + pulse * 0.9;
    this.depthRing.rotation.z = elapsed * 0.18;
    this.goldenBough.rotation.y = elapsed * (this.state.goldenBoughClaimed ? 1.8 : 0.6);
    this.controls.update();

    if (this.viewportVisible) this.renderer.render(this.scene, this.camera);
  }

  _handleResize = () => {
    if (!this.containerEl || !this.renderer || !this.camera) return;
    const width = Math.max(1, this.containerEl.clientWidth);
    const height = Math.max(1, this.containerEl.clientHeight);
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
  };

  _bindResize() {
    window.addEventListener("resize", this._handleResize);
  }

  dispose() {
    this.disposed = true;
    this.viewportObserver.disconnect();
    window.removeEventListener("resize", this._handleResize);
    this.renderer.domElement.removeEventListener("pointerdown", this._focusCanvas);
    this.renderer.domElement.removeEventListener("keydown", this._handleCanvasKeyDown);
    this.renderer.domElement.removeEventListener("keyup", this._handleCanvasKeyUp);
    this.renderer.domElement.removeEventListener("blur", this._clearPressedKeys);
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId);
    }
    this.controls.dispose();

    const geometries = new Set();
    const materials = new Set();
    const collectResources = (object) => {
      if (!object.isMesh) return;
      geometries.add(object.geometry);
      for (const material of Array.isArray(object.material)
        ? object.material
        : [object.material]) {
        for (const value of Object.values(material)) {
          if (value instanceof THREE.Texture) value.dispose();
        }
        materials.add(material);
      }
    };

    this.scene.traverse(collectResources);
    for (const model of this.loadedChamberGlbs.values()) {
      model.traverse(collectResources);
    }
    geometries.forEach((geometry) => geometry.dispose());
    materials.forEach((material) => material.dispose());
    this.renderer.dispose();
    this.renderer.domElement.remove();
    this.scene.clear();
    this.loadedChamberGlbs.clear();
  }
}