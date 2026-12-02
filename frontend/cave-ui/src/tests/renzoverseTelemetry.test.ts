import assert from "node:assert/strict";
import { describe, it } from "node:test";
import {
  parseTelemetryDocument,
  parseWorldDocument,
} from "../cave/renzoverseTelemetry.ts";

const worldId = "renzoverse.cavesharp.primary";

const validWorld = {
  schemaVersion: "1.0.0",
  worldId,
  worldVersion: "1.0.0",
  name: "CaveSharp Primary World",
  regions: [{ regionId: "region.cavesharp.primary", name: "Primary Region" }],
  entityTypes: [{ entityTypeId: "entity-type.cavesharp.creature", name: "Creature" }],
};

const validTelemetry = {
  schemaVersion: "1.0.0",
  worldId,
  tick: 12,
  generatedAt: "2026-12-01T12:00:00.000Z",
  threat: 20,
  cta: 55,
  corruption: 3,
  ctaBoss: "Overlord-Alpha",
  directive: "Observe",
  creatures: [
    {
      entityId: "creature-1",
      name: "StoneCrawler",
      health: 80,
      aggression: 10,
      hunger: 20,
      x: 1,
      y: 2,
      corruptionExposure: 0,
      isAfraid: false,
    },
  ],
  corruptionGrid: [[0, 0.1], [0.2, 0.3]],
};

describe("Renzoverse Spine v1 snapshot validation", () => {
  it("accepts a valid world and matching telemetry snapshot", () => {
    assert.equal(parseWorldDocument(validWorld).worldId, worldId);
    const snapshot = parseTelemetryDocument(validTelemetry, worldId);
    assert.equal(snapshot.tick, 12);
    assert.equal(snapshot.creatures.length, 1);
  });

  it("rejects a telemetry world ID that differs from the world catalog", () => {
    assert.throws(
      () => parseTelemetryDocument(validTelemetry, "renzoverse.other-world"),
      /does not match world catalog/
    );
  });

  it("rejects unsupported schema versions and invalid ticks", () => {
    assert.throws(
      () => parseWorldDocument({ ...validWorld, schemaVersion: "2.0.0" }),
      /schemaVersion must be 1\.0\.0/
    );
    assert.throws(
      () => parseTelemetryDocument({ ...validTelemetry, tick: -1 }, worldId),
      /non-negative integer/
    );
  });

  it("rejects malformed creature values rather than accepting partial data", () => {
    const malformedTelemetry = {
      ...validTelemetry,
      creatures: [{ ...validTelemetry.creatures[0], isAfraid: "false" }],
    };
    assert.throws(
      () => parseTelemetryDocument(malformedTelemetry, worldId),
      /isAfraid must be a boolean/
    );
  });
});
