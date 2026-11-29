import * as THREE from 'three';

export function createKomodoTerritory(radius = 18) {
  const group = new THREE.Group();
  group.name = 'KomodoTerritory';

  // Craggy brown cave shell + floor
  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.92,
    metalness: 0.06,
    flatShading: true,
    side: THREE.BackSide,
  });

  const caveShell = new THREE.Mesh(new THREE.SphereGeometry(radius, 28, 20), rockMat);
  const pos = caveShell.geometry.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const z = pos.getZ(i);
    const crag = 1 + 0.14 * Math.sin(x * 0.45) * Math.cos(z * 0.45) + 0.07 * Math.sin(y * 0.7);
    pos.setXYZ(i, x * crag, y * crag, z * crag);
  }
  caveShell.geometry.computeVertexNormals();
  group.add(caveShell);

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x4a2e19,
    roughness: 0.95,
    metalness: 0.05,
    flatShading: true,
  });
  const floor = new THREE.Mesh(new THREE.CylinderGeometry(radius * 0.95, radius * 0.95, 1, 28), floorMat);
  floor.position.y = -4.2;
  group.add(floor);

  // Hanging stalactites & floor boulders
  const stalactiteMat = new THREE.MeshStandardMaterial({
    color: 0x6e472b,
    roughness: 0.88,
    metalness: 0.08,
    flatShading: true,
  });

  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const dist = 3 + ((i * 7) % 11);
    const len = 2.2 + ((i * 13) % 5) * 0.75;
    const cone = new THREE.Mesh(new THREE.ConeGeometry(0.45 + (i % 3) * 0.2, len, 7), stalactiteMat);
    cone.rotation.x = Math.PI;
    cone.position.set(Math.cos(angle) * dist, 9.5 - len * 0.35, Math.sin(angle) * dist);
    group.add(cone);
  }

  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 + 0.2;
    const dist = 4.5 + ((i * 5) % 9);
    const boulder = new THREE.Mesh(new THREE.DodecahedronGeometry(0.9 + (i % 4) * 0.45, 0), floorMat);
    boulder.position.set(Math.cos(angle) * dist, -3.5, Math.sin(angle) * dist);
    boulder.rotation.set(i * 0.4, i * 0.7, 0);
    group.add(boulder);
  }

  // Komodo Dragon patrolling the cave floor
  const dragon = new THREE.Group();
  dragon.name = 'KomodoDragon';

  const scaleMat = new THREE.MeshStandardMaterial({
    color: 0x3b3326,
    roughness: 0.78,
    metalness: 0.1,
    flatShading: true,
  });

  const torso = new THREE.Mesh(new THREE.CapsuleGeometry(0.55, 2.2, 6, 10), scaleMat);
  torso.rotation.x = Math.PI / 2;
  torso.position.set(0, -2.9, 0);
  dragon.add(torso);

  const head = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.45, 1.15), scaleMat);
  head.position.set(0, -2.75, 1.65);
  dragon.add(head);

  const tail = new THREE.Mesh(new THREE.ConeGeometry(0.45, 2.8, 7), scaleMat);
  tail.rotation.x = -Math.PI / 2.2;
  tail.position.set(0, -2.95, -2.35);
  dragon.add(tail);

  const legOffsets = [
    [-0.65, -3.45, 0.9],
    [0.65, -3.45, 0.9],
    [-0.65, -3.45, -0.9],
    [0.65, -3.45, -0.9],
  ];
  const legs = legOffsets.map(([lx, ly, lz]) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 1.0, 6), scaleMat);
    leg.position.set(lx, ly, lz);
    dragon.add(leg);
    return leg;
  });

  const caveLight = new THREE.PointLight(0xff9d42, 3.5, 26);
  caveLight.position.set(0, 2.5, 2);
  group.add(caveLight);
  group.add(dragon);

  group.userData.update = (elapsed) => {
    const pathRadius = 4.5;
    const angle = elapsed * 0.35;
    dragon.position.x = Math.cos(angle) * pathRadius;
    dragon.position.z = Math.sin(angle) * pathRadius;
    dragon.rotation.y = -angle;
    head.rotation.y = Math.sin(elapsed * 2.2) * 0.15;
    tail.rotation.y = Math.cos(elapsed * 2.4) * 0.22;
    legs.forEach((leg, idx) => {
      const phase = elapsed * 4.5 + (idx % 2 === 0 ? 0 : Math.PI);
      leg.rotation.x = Math.sin(phase) * 0.35;
    });
  };

  return group;
}
