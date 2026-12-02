export interface XZPosition {
  x: number;
  z: number;
}

export interface CircleCollider extends XZPosition {
  type: "circle";
  radius: number;
}

export interface BoxCollider {
  type: "box";
  minX: number;
  maxX: number;
  minZ: number;
  maxZ: number;
}

export type PlayerCollider = CircleCollider | BoxCollider;

const COLLISION_EPSILON = 0.001;
const MAX_MOVEMENT_STEP = 0.2;

function clampToBoundary(position: XZPosition, maxRadius: number): XZPosition {
  const distance = Math.hypot(position.x, position.z);
  if (distance <= maxRadius || distance === 0) return position;
  const scale = maxRadius / distance;
  return { x: position.x * scale, z: position.z * scale };
}

function projectCircle(
  position: XZPosition,
  collider: CircleCollider,
  playerRadius: number,
  maxRadius: number
): XZPosition {
  const dx = position.x - collider.x;
  const dz = position.z - collider.z;
  const distance = Math.hypot(dx, dz);
  const requiredDistance = collider.radius + playerRadius;
  if (distance >= requiredDistance) return position;

  const directions =
    distance > COLLISION_EPSILON
      ? [{ x: dx / distance, z: dz / distance }]
      : [
          { x: 0, z: 1 },
          { x: 1, z: 0 },
          { x: 0, z: -1 },
          { x: -1, z: 0 },
          { x: Math.SQRT1_2, z: Math.SQRT1_2 },
          { x: Math.SQRT1_2, z: -Math.SQRT1_2 },
          { x: -Math.SQRT1_2, z: Math.SQRT1_2 },
          { x: -Math.SQRT1_2, z: -Math.SQRT1_2 },
        ];
  const candidates = directions
    .map((direction) =>
      clampToBoundary(
        {
          x: collider.x + direction.x * (requiredDistance + COLLISION_EPSILON),
          z: collider.z + direction.z * (requiredDistance + COLLISION_EPSILON),
        },
        maxRadius
      )
    )
    .filter(
      (candidate) =>
        Math.hypot(candidate.x - collider.x, candidate.z - collider.z) >=
        requiredDistance
    );

  return (
    candidates.sort(
      (left, right) =>
        Math.hypot(left.x - position.x, left.z - position.z) -
        Math.hypot(right.x - position.x, right.z - position.z)
    )[0] ?? position
  );
}

function projectBox(
  position: XZPosition,
  collider: BoxCollider,
  playerRadius: number,
  maxRadius: number
): XZPosition {
  const closestX = Math.max(collider.minX, Math.min(collider.maxX, position.x));
  const closestZ = Math.max(collider.minZ, Math.min(collider.maxZ, position.z));
  const dx = position.x - closestX;
  const dz = position.z - closestZ;
  const distance = Math.hypot(dx, dz);

  if (distance >= playerRadius) return position;
  if (distance > COLLISION_EPSILON) {
    return clampToBoundary(
      {
        x: closestX + (dx / distance) * (playerRadius + COLLISION_EPSILON),
        z: closestZ + (dz / distance) * (playerRadius + COLLISION_EPSILON),
      },
      maxRadius
    );
  }

  const candidates = [
    { x: collider.minX - playerRadius - COLLISION_EPSILON, z: position.z },
    { x: collider.maxX + playerRadius + COLLISION_EPSILON, z: position.z },
    { x: position.x, z: collider.minZ - playerRadius - COLLISION_EPSILON },
    { x: position.x, z: collider.maxZ + playerRadius + COLLISION_EPSILON },
  ]
    .map((candidate) => clampToBoundary(candidate, maxRadius))
    .filter(
      (candidate) =>
        candidate.x <= collider.minX - playerRadius ||
        candidate.x >= collider.maxX + playerRadius ||
        candidate.z <= collider.minZ - playerRadius ||
        candidate.z >= collider.maxZ + playerRadius
    );

  return (
    candidates.sort(
      (left, right) =>
        Math.hypot(left.x - position.x, left.z - position.z) -
        Math.hypot(right.x - position.x, right.z - position.z)
    )[0] ?? position
  );
}

function resolveOverlaps(
  start: XZPosition,
  colliders: readonly PlayerCollider[],
  playerRadius: number,
  boundaryRadius: number
): XZPosition {
  const maxRadius = Math.max(0, boundaryRadius - playerRadius);
  let position = clampToBoundary(start, maxRadius);

  for (let pass = 0; pass <= colliders.length; pass += 1) {
    const previous = position;
    for (const collider of colliders) {
      position =
        collider.type === "circle"
          ? projectCircle(position, collider, playerRadius, maxRadius)
          : projectBox(position, collider, playerRadius, maxRadius);
    }

    position = clampToBoundary(position, maxRadius);
    if (
      Math.hypot(position.x - previous.x, position.z - previous.z) <
      COLLISION_EPSILON
    ) {
      break;
    }
  }
  return position;
}

export function resolvePlayerMovement(
  start: XZPosition,
  movement: XZPosition,
  colliders: readonly PlayerCollider[],
  playerRadius: number,
  boundaryRadius: number
): XZPosition {
  let position = resolveOverlaps(
    start,
    colliders,
    playerRadius,
    boundaryRadius
  );
  const distance = Math.hypot(movement.x, movement.z);
  const steps = Math.max(1, Math.ceil(distance / MAX_MOVEMENT_STEP));
  const stepX = movement.x / steps;
  const stepZ = movement.z / steps;

  for (let step = 0; step < steps; step += 1) {
    position = resolveOverlaps(
      { x: position.x + stepX, z: position.z + stepZ },
      colliders,
      playerRadius,
      boundaryRadius
    );
  }
  return position;
}
