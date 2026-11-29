import * as THREE from 'three';

import { WorldScene } from './world/WorldScene.js';
import { AtmosphereEngine } from './world/AtmosphereEngine.js';
import { RegionMeshGenerator } from './world/RegionMeshGenerator.js';
import { MarchingCubes } from './world/MarchingCubes.js';
import { PortalSystem } from './world/PortalSystem.js';
import { CaveSignals } from './hud/CaveSignals.js';
import { OperatorAura } from './hud/OperatorAura.js';
import { EngineStream } from './stream/EngineStream.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(window.devicePixelRatio);
renderer.setClearColor(0x000000);
document.body.style.margin = 0;
document.body.appendChild(renderer.domElement);

const stream = new EngineStream();
stream.startPolling('/api/telemetry/v1/latest', 250);

const world = new WorldScene(renderer);
const atmosphere = new AtmosphereEngine(world);
const regionGen = new RegionMeshGenerator(world);
const marching = new MarchingCubes(world);
const portals = new PortalSystem(world);
portals.spawnPortal(new THREE.Vector3(0, 0, -2));

const signals = new CaveSignals(world);
signals.trigger?.(1.0);
const aura = new OperatorAura(world);

const geo = new THREE.TorusKnotGeometry(1, 0.3, 128, 32);
const mat = new THREE.MeshStandardMaterial({
  color: 0x6faaff,
  metalness: 0.8,
  roughness: 0.2,
  emissive: 0x1a2a4f,
  emissiveIntensity: 0.6,
});
const knot = new THREE.Mesh(geo, mat);
world.scene.add(knot);

window.addEventListener('resize', () => {
  world.camera.aspect = window.innerWidth / window.innerHeight;
  world.camera.updateProjectionMatrix();
  renderer.setSize(window.innerWidth, window.innerHeight);
});

let last = performance.now();

function animate(now) {
  requestAnimationFrame(animate);
  const dt = (now - last) / 1000;
  last = now;

  const packet = stream.read();

  knot.rotation.x += 0.01;
  knot.rotation.y += 0.01;

  atmosphere.update?.(dt, packet);
  regionGen.update?.(packet);
  marching.update?.(regionGen.voxels);
  portals.update?.(packet);
  signals.update?.(dt, packet);
  aura.update?.(dt, packet);
  world.update?.(packet);

  renderer.render(world.scene, world.camera);
}

requestAnimationFrame(animate);
