import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/examples/jsm/controls/OrbitControls.js";
import { GLTFLoader } from "three/examples/jsm/loaders/GLTFLoader.js";

const avatarModels = [
  {
    id: "axehorn",
    name: "Axehorn Brute",
    url: new URL(
      "../assets/Meshy_AI_Axehorn_Brute_1022154537_texture.glb",
      import.meta.url
    ).href,
    description: "13.38 MB GLB candidate",
  },
  {
    id: "emberblade",
    name: "Emberblade Warrior",
    url: new URL(
      "../assets/Meshy_AI_Emberblade_Warrior_St_1022153558_texture (2).glb",
      import.meta.url
    ).href,
    description: "10.95 MB GLB candidate",
  },
] as const;

type ModelStatus =
  | { state: "loading" }
  | { state: "loaded"; meshCount: number; skinnedMeshCount: number; animationCount: number }
  | { state: "error"; message: string };

type CandidateId = (typeof avatarModels)[number]["id"];

const statusLabel = (status: ModelStatus): string => {
  if (status.state === "loading") return "Loading model…";
  if (status.state === "error") return `Load failed: ${status.message}`;
  return `${status.meshCount} meshes · ${status.skinnedMeshCount} rigged · ${status.animationCount} animations`;
};

function createTrogPlaceholder(): THREE.Group {
  const trog = new THREE.Group();
  trog.name = "Primitive Trog fallback";

  const body = new THREE.Mesh(
    new THREE.CapsuleGeometry(0.34, 0.82, 4, 8),
    new THREE.MeshStandardMaterial({ color: 0xb77b4a, roughness: 0.78, flatShading: true })
  );
  body.position.y = 0.92;
  body.castShadow = true;
  trog.add(body);

  const head = new THREE.Mesh(
    new THREE.IcosahedronGeometry(0.29, 0),
    new THREE.MeshStandardMaterial({ color: 0xe7bd84, roughness: 0.72, flatShading: true })
  );
  head.position.set(0, 1.78, 0.04);
  head.castShadow = true;
  trog.add(head);

  const marker = new THREE.Mesh(
    new THREE.ConeGeometry(0.13, 0.34, 8),
    new THREE.MeshStandardMaterial({
      color: 0x67e8b5,
      emissive: 0x174c3a,
      roughness: 0.45,
    })
  );
  marker.rotation.x = Math.PI / 2;
  marker.position.set(0, 1.05, 0.48);
  trog.add(marker);
  return trog;
}

function disposeObject(root: THREE.Object3D): void {
  root.traverse((object) => {
    if (!(object instanceof THREE.Mesh)) return;
    object.geometry.dispose();
    for (const material of Array.isArray(object.material)
      ? object.material
      : [object.material]) {
      for (const value of Object.values(material)) {
        if (value instanceof THREE.Texture) value.dispose();
      }
      material.dispose();
    }
  });
}

export function AvatarComparison({ onClose }: { onClose: () => void }) {
  const viewportRef = useRef<HTMLDivElement | null>(null);
  const [statuses, setStatuses] = useState<Record<CandidateId, ModelStatus>>({
    axehorn: { state: "loading" },
    emberblade: { state: "loading" },
  });

  useEffect(() => {
    const viewport = viewportRef.current;
    if (!viewport) return;

    let disposed = false;
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x0b1020);
    scene.fog = new THREE.Fog(0x0b1020, 18, 38);

    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 60);
    camera.position.set(0, 3.2, 10.5);
    camera.lookAt(0, 1.2, 0);

    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.tabIndex = 0;
    renderer.domElement.setAttribute(
      "aria-label",
      "Three-dimensional avatar comparison. Drag to rotate and scroll to zoom."
    );
    viewport.appendChild(renderer.domElement);

    scene.add(new THREE.HemisphereLight(0xe4efff, 0x382b23, 2.2));
    const keyLight = new THREE.DirectionalLight(0xffe6c2, 3.2);
    keyLight.position.set(-4, 8, 7);
    keyLight.castShadow = true;
    scene.add(keyLight);
    const fillLight = new THREE.DirectionalLight(0x8db7ff, 1.6);
    fillLight.position.set(5, 4, -5);
    scene.add(fillLight);

    const floor = new THREE.Mesh(
      new THREE.PlaneGeometry(24, 18),
      new THREE.MeshStandardMaterial({ color: 0x171d2b, roughness: 0.92 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -0.02;
    floor.receiveShadow = true;
    scene.add(floor);

    const candidatePositions: Record<CandidateId, number> = {
      axehorn: 0,
      emberblade: 4.1,
    };
    const trog = createTrogPlaceholder();
    trog.position.x = -4.1;
    scene.add(trog);

    for (const x of [-4.1, 0, 4.1]) {
      const pedestal = new THREE.Mesh(
        new THREE.CylinderGeometry(1.05, 1.12, 0.16, 40),
        new THREE.MeshStandardMaterial({
          color: 0x323d51,
          metalness: 0.42,
          roughness: 0.62,
        })
      );
      pedestal.position.set(x, 0.02, 0);
      pedestal.receiveShadow = true;
      scene.add(pedestal);
    }

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.enablePan = false;
    controls.minDistance = 7;
    controls.maxDistance = 20;
    controls.target.set(0, 1.2, 0);
    controls.update();

    const resize = () => {
      const width = Math.max(1, viewport.clientWidth);
      const height = Math.max(1, viewport.clientHeight);
      camera.aspect = width / height;
      camera.updateProjectionMatrix();
      renderer.setSize(width, height);
    };
    const resizeObserver = new ResizeObserver(resize);
    resizeObserver.observe(viewport);
    resize();

    const loader = new GLTFLoader();
    for (const candidate of avatarModels) {
      void loader.loadAsync(candidate.url).then(
        (gltf) => {
          if (disposed) {
            disposeObject(gltf.scene);
            return;
          }

          let meshCount = 0;
          let skinnedMeshCount = 0;
          gltf.scene.traverse((object) => {
            if (object instanceof THREE.Mesh) {
              meshCount += 1;
              object.castShadow = true;
              object.receiveShadow = true;
            }
            if (object instanceof THREE.SkinnedMesh) skinnedMeshCount += 1;
          });

          const bounds = new THREE.Box3().setFromObject(gltf.scene);
          const size = bounds.getSize(new THREE.Vector3());
          if (!Number.isFinite(size.y) || size.y <= 0) {
            disposeObject(gltf.scene);
            setStatuses((current) => ({
              ...current,
              [candidate.id]: { state: "error", message: "model has no visible height" },
            }));
            return;
          }

          const center = bounds.getCenter(new THREE.Vector3());
          const scale = 2.35 / size.y;
          gltf.scene.scale.setScalar(scale);
          gltf.scene.position.set(
            candidatePositions[candidate.id] - center.x * scale,
            -bounds.min.y * scale,
            -center.z * scale
          );
          scene.add(gltf.scene);
          setStatuses((current) => ({
            ...current,
            [candidate.id]: {
              state: "loaded",
              meshCount,
              skinnedMeshCount,
              animationCount: gltf.animations.length,
            },
          }));
        },
        (error: unknown) => {
          if (disposed) return;
          setStatuses((current) => ({
            ...current,
            [candidate.id]: {
              state: "error",
              message: error instanceof Error ? error.message : String(error),
            },
          }));
        }
      );
    }

    let frameId = 0;
    const render = () => {
      if (disposed) return;
      frameId = requestAnimationFrame(render);
      controls.update();
      renderer.render(scene, camera);
    };
    render();

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onClose();
    };
    window.addEventListener("keydown", handleKeyDown);

    return () => {
      disposed = true;
      window.removeEventListener("keydown", handleKeyDown);
      resizeObserver.disconnect();
      cancelAnimationFrame(frameId);
      controls.dispose();
      disposeObject(scene);
      renderer.dispose();
      renderer.domElement.remove();
    };
  }, [onClose]);

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="avatar-comparison-title"
      style={{
        position: "fixed",
        inset: 0,
        zIndex: 1000,
        padding: 20,
        display: "grid",
        placeItems: "center",
        background: "rgba(3, 7, 18, 0.88)",
      }}
    >
      <section
        style={{
          width: "min(1120px, 100%)",
          maxHeight: "100%",
          display: "flex",
          flexDirection: "column",
          overflow: "hidden",
          border: "1px solid #475569",
          borderRadius: 12,
          background: "#111827",
          color: "#f8fafc",
          boxShadow: "0 24px 80px rgba(0,0,0,.55)",
        }}
      >
        <header
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            gap: 12,
            padding: "14px 18px",
          }}
        >
          <div>
            <h2 id="avatar-comparison-title" style={{ margin: 0, fontSize: 20 }}>
              Compare Trog avatars
            </h2>
            <div style={{ marginTop: 4, color: "#cbd5e1", fontSize: 13 }}>
              Emberblade is the temporary in-world avatar; the primitive Trog
              remains the fallback.
            </div>
          </div>
          <button type="button" onClick={onClose} aria-label="Close avatar comparison">
            Close
          </button>
        </header>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
            gap: 8,
            padding: "0 16px 10px",
          }}
        >
          <div>
            <strong>Primitive Trog fallback</strong>
            <div style={{ color: "#cbd5e1", fontSize: 12 }}>
              Procedural placeholder · used if Emberblade fails to load
            </div>
          </div>
          {avatarModels.map((candidate) => (
            <div key={candidate.id}>
              <strong>{candidate.name}</strong>
              <div style={{ color: "#cbd5e1", fontSize: 12 }}>
                {candidate.description}
              </div>
              <div
                aria-live="polite"
                style={{ color: "#93c5fd", fontSize: 12, overflowWrap: "anywhere" }}
              >
                {statusLabel(statuses[candidate.id])}
              </div>
            </div>
          ))}
        </div>

        <div
          ref={viewportRef}
          aria-label="Three-dimensional side-by-side avatar preview"
          style={{ minHeight: 360, height: "min(58vh, 620px)", width: "100%" }}
        />
      </section>
    </div>
  );
}
