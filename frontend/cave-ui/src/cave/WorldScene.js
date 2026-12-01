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

export class CaveWorldScene {
  constructor(containerEl, initialState = initialCaveState) {
    this.containerEl = containerEl;
    this.state = { ...initialState };
    this.loader = new GLTFLoader();
    this.loadedChamberGlbs = new Map();
    this.clock = new THREE.Clock();
    this.rafId = null;
    this.disposed = false;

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
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
    this.controls.dampingFactor = 0.05;
    this.controls.enablePan = false;
    this.controls.minDistance = 5;
    this.controls.maxDistance = 16;
    this.controls.target.set(0, -2.1, 0);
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
    this.goldenBough.position.set(2.4, 1.6, -0.5);
    this.scene.add(this.goldenBough);

    this.chamberRoot = new THREE.Group();
    this.scene.add(this.chamberRoot);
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
      this.goldenBough.position.y = 2.35;
    } else {
      this.goldenBough.material.emissive.setHex(0x78350f);
      this.goldenBough.material.emissiveIntensity = 0.5;
      this.goldenBough.position.y = 1.6;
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

  _animate() {
    if (this.disposed) return;
    this.rafId = requestAnimationFrame(() => this._animate());

    const elapsed = this.clock.getElapsedTime();
    const palette = WAVE_PALETTES[this.state.waveBand] || WAVE_PALETTES["d-wave"];
    const pulse = 0.5 + 0.5 * Math.sin(elapsed * Math.PI * 2 * palette.pulseHz * 0.25);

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