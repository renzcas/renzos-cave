import * as THREE from 'three';

export class FloatingOrb {
  constructor(color = 0x3dd68c, position = new THREE.Vector3(0, 1, -1)) {
    const geo = new THREE.SphereGeometry(0.35, 24, 24);
    const mat = new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: 0.75,
      roughness: 0.3,
    });
    this.mesh = new THREE.Mesh(geo, mat);
    this.mesh.position.copy(position);
    this.baseY = position.y;
  }

  update(elapsedSec) {
    this.mesh.position.y = this.baseY + Math.sin(elapsedSec * 2.2) * 0.15;
    this.mesh.rotation.y = elapsedSec * 0.9;
  }
}
