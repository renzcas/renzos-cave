import * as THREE from 'three';
import { createScene } from '../core/scene.js';
import { createCamera } from '../core/camera.js';
import { createLighting } from '../core/lighting.js';
import { createControls } from '../core/controls.js';
import { createKomodoTerritory } from '../objects/KomodoTerritory.js';

export class WorldScene {
  constructor(renderer) {
    this.renderer = renderer;

    this.scene = createScene();
    this.camera = createCamera();
    this.controls = createControls(this.camera, renderer);
    const lights = createLighting(this.scene);

    this.ambient = lights.ambient;
    this.rim = lights.rim;

    this.komodoTerritory = createKomodoTerritory(18);
    this.scene.add(this.komodoTerritory);

    // Telemetry proof-of-life cube
    const cubeGeo = new THREE.BoxGeometry(0.6, 0.6, 0.6);
    const cubeMat = new THREE.MeshStandardMaterial({
      color: 0x00ff66,
      emissive: 0x00aa44,
      emissiveIntensity: 0.7,
      roughness: 0.25,
      metalness: 0.3,
    });
    this.proofCube = new THREE.Mesh(cubeGeo, cubeMat);
    this.proofCube.position.set(0, 1.5, 0);
    this.scene.add(this.proofCube);

    this.targetX = 0;
  }

  update(packet) {
    this.controls.update();
    this.komodoTerritory.userData.update?.(performance.now() * 0.001);

    if (packet && typeof packet.tick === 'number') {
      const wrapped = ((packet.tick % 80) - 40) * 0.1;
      this.targetX = wrapped;
      this.proofCube.rotation.y = packet.tick * 0.08;
      this.proofCube.material.emissiveIntensity =
        0.5 + 0.5 * Math.sin(packet.tick * 0.25);
    }

    this.proofCube.position.x += (this.targetX - this.proofCube.position.x) * 0.12;
  }
}
