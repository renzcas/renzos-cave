import * as THREE from 'three';

export const GEM_CATALOG = [
  { id: 'gem-code-01', title: 'Bounded State Clamp', category: 'code', xp: 50 },
  { id: 'gem-tech-02', title: 'Snapshot Adapter Bridge', category: 'tech', xp: 75 },
  { id: 'gem-cyber-03', title: 'Untrusted Input Guard', category: 'cyber', xp: 100 },
];

export class Glyphs {
  constructor(count = 3, radius = 3.2) {
    this.group = new THREE.Group();
    this.items = [];
    const geo = new THREE.OctahedronGeometry(0.26, 0);
    const palette = {
      code: 0x3da9ff,
      tech: 0x3dd68c,
      cyber: 0xffb020,
    };

    for (let i = 0; i < count; i++) {
      const meta = GEM_CATALOG[i % GEM_CATALOG.length];
      const color = palette[meta.category] ?? 0xffb020;
      const mat = new THREE.MeshStandardMaterial({
        color,
        emissive: color,
        emissiveIntensity: 0.65,
        roughness: 0.25,
      });
      const mesh = new THREE.Mesh(geo, mat);
      const angle = (i / count) * Math.PI * 2;
      const x = Math.cos(angle) * radius;
      const z = Math.sin(angle) * radius - 1.5;
      mesh.position.set(x, 1.1, z);
      mesh.userData = { gemId: meta.id, collected: false };
      this.group.add(mesh);
      this.items.push({ meta, mesh, baseY: 1.1 });
    }
  }

  collect(gemId) {
    const entry = this.items.find((item) => item.meta.id === gemId && !item.mesh.userData.collected);
    if (!entry) return null;
    entry.mesh.userData.collected = true;
    entry.mesh.visible = false;
    return entry.meta;
  }

  update(elapsedSec) {
    this.items.forEach(({ mesh, baseY }, idx) => {
      if (mesh.userData.collected) return;
      mesh.rotation.y = elapsedSec * 1.2 + idx;
      mesh.position.y = baseY + Math.sin(elapsedSec * 2.4 + idx) * 0.12;
    });
  }
}
