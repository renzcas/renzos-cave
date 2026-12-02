import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CAVE_CHAMBERS, initialCaveState } from "./chamberState";
import { createKomodoTerritory } from "./KomodoTerritory.js";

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
    }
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
    this.currentPrompt = "";

    this._initScene();
    this._buildCoreProps();
    this.applyState(this.state);
    this._bindResize();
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
      "3D cave world. Click here to move Trog with WASD or arrow keys."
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
    };

    this.komodoTerritory = createKomodoTerritory(18);
    this.komodoDragon = this.komodoTerritory.getObjectByName("KomodoDragon");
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

    this._buildPlayer();
    this._buildRouteLandmarks();

    this.chamberRoot = new THREE.Group();
    this.scene.add(this.chamberRoot);
  }

  _buildPlayer() {
    this.player = new THREE.Group();
    this.player.name = "TrogPlayer";
    this.player.position.set(0, FLOOR_Y, 10.5);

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
    this.player.add(body);

    const head = new THREE.Mesh(
      new THREE.IcosahedronGeometry(0.29, 0),
      headMaterial
    );
    head.position.set(0, 1.78, 0.04);
    head.castShadow = true;
    this.player.add(head);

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
    this.player.add(forwardMarker);
    this.scene.add(this.player);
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

  _focusCanvas = () => {
    this.renderer.domElement.focus({ preventScroll: true });
  };

  _clearPressedKeys = () => {
    this.pressedKeys.clear();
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

  setPhase1State(state) {
    this.phase1State = state;
    this.gateOpenTarget = state.hasGoldenBough ? 1 : 0;
    this.teleTreeGrowthTarget = state.teleTreeBranches.length > 0 ? 1 : 0;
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
    if (!prompt && this.phase1State.shadowWallObserved) {
      if (this.phase1State.teleTreeBranches.length > 0) {
        prompt = "The TELE-TREE is awake · its first branch records Shadows vs. Reality";
      } else if (this.phase1State.shadowWallChallengeCompleted) {
        prompt = "The TELE-TREE seed is glowing · approach it and press E";
      } else {
        prompt = "Shadow observed · solve the Shadow Wall challenge to reveal the TELE-TREE seed";
      }
    }
    prompt ??=
      "Click the world to control Trog · WASD/arrows move · E interacts nearby";
    if (prompt === this.currentPrompt) return;
    this.currentPrompt = prompt;
    this.onPromptChange?.(prompt);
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
    const nextX = current.x + movement.x;
    const nextZ = current.z + movement.z;
    const boundedRadius = Math.hypot(nextX, nextZ);
    if (boundedRadius > PLAYER_BOUNDARY_RADIUS) {
      const scale = PLAYER_BOUNDARY_RADIUS / boundedRadius;
      movement.x = nextX * scale - current.x;
      movement.z = nextZ * scale - current.z;
    }

    const candidateX = current.x + movement.x;
    let candidateZ = current.z + movement.z;
    const gateZ = this.routePoints.caveEntrance.z + 0.65;
    if (
      !this.phase1State.hasGoldenBough &&
      Math.abs(candidateX) < 1.9 &&
      candidateZ < gateZ &&
      current.z >= gateZ
    ) {
      candidateZ = gateZ;
    }

    const wallZ = this.routePoints.shadowWall.z + 0.85;
    if (
      Math.abs(candidateX) < 4.35 &&
      candidateZ < wallZ &&
      current.z >= wallZ
    ) {
      candidateZ = wallZ;
    }

    movement.set(candidateX - current.x, 0, candidateZ - current.z);
    this.player.position.add(movement);
    this.player.position.y = FLOOR_Y;
    if (movement.lengthSq() > 1e-8) {
      this.player.rotation.y = Math.atan2(movement.x, movement.z);
    }

    this.camera.position.add(movement);
    this.controls.target.add(movement);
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

    this.renderer.render(this.scene, this.camera);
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