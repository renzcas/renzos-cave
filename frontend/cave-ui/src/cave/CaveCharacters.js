import * as THREE from "three";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";
import { CAVE_CHAMBERS, initialCaveState } from "./chamberState";

const CHARACTER_STYLES = {
  trog: {
    color: 0x60a5fa,
    emissive: 0x1e3a8a,
    basePos: [-1.4, 0, 0.6],
    bobSpeed: 2.0,
  },
  croman: {
    color: 0x34d399,
    emissive: 0x065f46,
    basePos: [1.4, 0, 0.8],
    bobSpeed: 2.3,
  },
  achilles: {
    color: 0xf87171,
    emissive: 0x7f1d1d,
    basePos: [0, 0, -0.4],
    bobSpeed: 3.4,
  },
  odysseus: {
    color: 0xfbbf24,
    emissive: 0x78350f,
    basePos: [-0.7, 0, 1.3],
    bobSpeed: 2.6,
  },
  aeneas: {
    color: 0xc084fc,
    emissive: 0x4c1d95,
    basePos: [0.7, 0, 1.3],
    bobSpeed: 1.8,
  },
};

export class CaveCharactersRig {
  constructor(parentGroup, initialState = initialCaveState) {
    this.parentGroup = parentGroup;
    this.state = { ...initialState };
    this.loader = new GLTFLoader();
    this.textureLoader = new THREE.TextureLoader();
    this.nodes = new Map();
    this.disposed = false;

    this._buildCharacters();
    this.applyState(this.state);
  }

  _createRigMesh(characterId, style) {
    const group = new THREE.Group();
    group.name = `char-${characterId}`;

    // Torso / archetype column
    const bodyGeo = new THREE.CapsuleGeometry(0.28, 0.75, 6, 12);
    const bodyMat = new THREE.MeshStandardMaterial({
      color: style.color,
      emissive: style.emissive,
      emissiveIntensity: 0.35,
      roughness: 0.45,
      metalness: 0.25,
    });
    const body = new THREE.Mesh(bodyGeo, bodyMat);
    body.position.y = 0.65;
    body.castShadow = true;
    group.add(body);

    // Head / sensor crest
    const headGeo = new THREE.SphereGeometry(0.22, 16, 16);
    const head = new THREE.Mesh(headGeo, bodyMat);
    head.position.y = 1.42;
    head.castShadow = true;
    group.add(head);

    // Active focus ring on the floor
    const ringGeo = new THREE.RingGeometry(0.38, 0.48, 28);
    const ringMat = new THREE.MeshBasicMaterial({
      color: style.color,
      side: THREE.DoubleSide,
      transparent: true,
      opacity: 0.25,
    });
    const ring = new THREE.Mesh(ringGeo, ringMat);
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.02;
    group.add(ring);

    const [bx, by, bz] = style.basePos;
    group.position.set(bx, by, bz);

    return { group, bodyMat, ringMat, basePos: [...style.basePos], style };
  }

  _buildCharacters() {
    Object.entries(CHARACTER_STYLES).forEach(([id, style]) => {
      const rig = this._createRigMesh(id, style);
      this.nodes.set(id, rig);
      this.parentGroup.add(rig.group);
    });
  }

  async _tryAttachChamberSprite(chamber) {
    if (!chamber?.spriteUrl) return;
    const rig = this.nodes.get(chamber.character);
    if (!rig || rig.spriteBadge) return;

    try {
      const tex = await this.textureLoader.loadAsync(chamber.spriteUrl);
      const spriteMat = new THREE.SpriteMaterial({ map: tex, transparent: true });
      const sprite = new THREE.Sprite(spriteMat);
      sprite.scale.set(0.65, 0.65, 1);
      sprite.position.set(0, 1.95, 0);
      rig.group.add(sprite);
      rig.spriteBadge = sprite;
    } catch {
      // Optional sprite asset not yet in /public/assets/sprites
    }
  }

  async applyState(nextState) {
    this.state = { ...this.state, ...nextState };
    const activeChar = this.state.activeCharacter;
    const tensionFactor = (this.state.tension || 0) / 100;

    for (const [id, rig] of this.nodes.entries()) {
      const isActive = id === activeChar;
      const targetScale = isActive ? 1.18 + tensionFactor * 0.12 : 0.92;
      rig.group.scale.lerp(new THREE.Vector3(targetScale, targetScale, targetScale), 0.5);
      rig.group.scale.setScalar(targetScale);

      rig.bodyMat.emissiveIntensity = isActive ? 0.85 : 0.2;
      rig.ringMat.opacity = isActive ? 0.9 : 0.2;
    }

    const activeChamber = CAVE_CHAMBERS.find((c) => c.id === this.state.activeChamberId);
    if (activeChamber) {
      await this._tryAttachChamberSprite(activeChamber);
    }
  }

  update(elapsed) {
    if (this.disposed) return;
    const activeChar = this.state.activeCharacter;
    const tensionNorm = (this.state.tension || 0) / 100;

    for (const [id, rig] of this.nodes.entries()) {
      const isActive = id === activeChar;
      const speed = rig.style.bobSpeed * (0.8 + tensionNorm * 0.9);
      const amp = isActive ? 0.09 + tensionNorm * 0.06 : 0.03;
      rig.group.position.y = rig.basePos[1] + Math.abs(Math.sin(elapsed * speed)) * amp;

      if (isActive) {
        rig.group.rotation.y = Math.sin(elapsed * 1.4) * 0.35;
      } else {
        rig.group.rotation.y = 0;
      }
    }
  }

  dispose() {
    this.disposed = true;
    for (const rig of this.nodes.values()) {
      this.parentGroup.remove(rig.group);
    }
    this.nodes.clear();
  }
}