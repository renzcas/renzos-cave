import assert from "node:assert/strict";
import { describe, it } from "node:test";
import { resolvePlayerMovement } from "../cave/playerCollision.ts";

describe("3D route player collision", () => {
  it("stops a fast step from tunneling through a boulder", () => {
    const position = resolvePlayerMovement(
      { x: -2, z: 0 },
      { x: 4, z: 0 },
      [{ type: "circle", x: 0, z: 0, radius: 0.5 }],
      0.5,
      10
    );

    assert.ok(position.x <= -1);
    assert.ok(Math.hypot(position.x, position.z) <= 9.5);
  });

  it("slides along a wall instead of stopping all movement", () => {
    const position = resolvePlayerMovement(
      { x: 0, z: 0 },
      { x: 2, z: 1 },
      [{ type: "box", minX: 1, maxX: 1.5, minZ: -2, maxZ: 2 }],
      0.25,
      10
    );

    assert.ok(position.x <= 0.751);
    assert.ok(position.z > 0.9);
  });

  it("resolves initial overlap and keeps Trog inside the cavern boundary", () => {
    const position = resolvePlayerMovement(
      { x: 0, z: 0 },
      { x: 0, z: 20 },
      [{ type: "circle", x: 0, z: 0, radius: 1 }],
      0.5,
      4
    );

    assert.ok(Math.hypot(position.x, position.z) <= 3.5);
    assert.ok(Math.hypot(position.x, position.z) >= 1.5);
  });
});
