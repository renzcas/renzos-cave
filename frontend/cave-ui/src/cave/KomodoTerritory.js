import * as THREE from "three";

export function createKomodoTerritory(radius = 18) {
  const group = new THREE.Group();
  group.name = "KomodoTerritory";

  const rockMat = new THREE.MeshStandardMaterial({
    color: 0x5c3a21,
    roughness: 0.92,
    metalness: 0.06,
    flatShading: true,
    side: THREE.BackSide,
  });

  const caveShell = new THREE.Mesh(
    new THREE.SphereGeometry(radius, 28, 20),
    rockMat
  );
  const positions = caveShell.geometry.attributes.position;
  for (let i = 0; i < positions.count; i++) {
    const x = positions.getX(i);
    const y = positions.getY(i);
    const z = positions.getZ(i);
    const crag =
      1 +
      0.14 * Math.sin(x * 0.45) * Math.cos(z * 0.45) +
      0.07 * Math.sin(y * 0.7);
    positions.setXYZ(i, x * crag, y * crag, z * crag);
  }
  caveShell.geometry.computeVertexNormals();
  group.add(caveShell);

  const floorMat = new THREE.MeshStandardMaterial({
    color: 0x4a2e19,
    roughness: 0.95,
    metalness: 0.05,
    flatShading: true,
  });
  const floor = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.95, radius * 0.95, 1, 28),
    floorMat
  );
  floor.position.y = -4.2;
  group.add(floor);

  const stalactiteMat = new THREE.MeshStandardMaterial({
    color: 0x6e472b,
    roughness: 0.88,
    metalness: 0.08,
    flatShading: true,
  });

  for (let i = 0; i < 28; i++) {
    const angle = (i / 28) * Math.PI * 2;
    const distance = 3 + ((i * 7) % 11);
    const length = 2.2 + ((i * 13) % 5) * 0.75;
    const cone = new THREE.Mesh(
      new THREE.ConeGeometry(0.45 + (i % 3) * 0.2, length, 7),
      stalactiteMat
    );
    cone.rotation.x = Math.PI;
    cone.position.set(
      Math.cos(angle) * distance,
      9.5 - length * 0.35,
      Math.sin(angle) * distance
    );
    group.add(cone);
  }

  const collisionCircles = [];
  for (let i = 0; i < 14; i++) {
    const angle = (i / 14) * Math.PI * 2 + (i === 3 ? 0.85 : 0.2);
    const distance = 4.5 + ((i * 5) % 9);
    const radius = 0.9 + (i % 4) * 0.45;
    const boulder = new THREE.Mesh(
      new THREE.DodecahedronGeometry(radius, 0),
      floorMat
    );
    const x = Math.cos(angle) * distance;
    const z = Math.sin(angle) * distance;
    boulder.position.set(x, -3.5, z);
    boulder.rotation.set(i * 0.4, i * 0.7, 0);
    group.add(boulder);
    collisionCircles.push({ x, z, radius: radius * 0.78 });
  }
  group.userData.collisionCircles = collisionCircles;

  const dragon = new THREE.Group();
  dragon.name = "KomodoDragon";

  const scaleMat = new THREE.MeshStandardMaterial({
    color: 0x8c7954,
    emissive: 0x3a250b,
    emissiveIntensity: 0.55,
    roughness: 0.78,
    metalness: 0.1,
    flatShading: true,
  });

  const torso = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.55, 2.2, 6, 10),
    scaleMat
  );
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
  const legs = legOffsets.map(([x, y, z]) => {
    const leg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.14, 0.1, 1, 6),
      scaleMat
    );
    leg.position.set(x, y, z);
    dragon.add(leg);
    return leg;
  });

  const caveLight = new THREE.PointLight(0xff9d42, 3.5, 26);
  caveLight.position.set(0, 2.5, 2);
  group.add(caveLight);
  const dragonLight = new THREE.PointLight(0xffc078, 2.2, 8);
  dragonLight.position.set(0, 0.5, 0);
  dragon.add(dragonLight);
  group.add(dragon);

  group.userData.update = (elapsed) => {
    const angle = elapsed * 0.35;
    dragon.position.x = Math.cos(angle) * 4.5;
    dragon.position.z = Math.sin(angle) * 4.5;
    dragon.rotation.y = -angle;
    head.rotation.y = Math.sin(elapsed * 2.2) * 0.15;
    tail.rotation.y = Math.cos(elapsed * 2.4) * 0.22;

    legs.forEach((leg, index) => {
      const phase = elapsed * 4.5 + (index % 2 === 0 ? 0 : Math.PI);
      leg.rotation.x = Math.sin(phase) * 0.35;
    });
  };

  return group;
}
