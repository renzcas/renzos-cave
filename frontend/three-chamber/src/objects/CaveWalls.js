import * as THREE from 'three';

export function createCaveWalls(radius = 16) {
  const geo = new THREE.SphereGeometry(radius, 32, 24);
  const mat = new THREE.MeshStandardMaterial({
    color: 0x10151f,
    roughness: 0.9,
    metalness: 0.1,
    side: THREE.BackSide,
  });
  const mesh = new THREE.Mesh(geo, mat);
  mesh.name = 'CaveWalls';
  return mesh;
}
