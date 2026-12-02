export interface RenzoverseWorldDefinition {
  schemaVersion: "1.0.0";
  worldId: string;
  worldVersion: string;
  name: string;
  regions: Array<{ regionId: string; name: string }>;
  entityTypes: Array<{ entityTypeId: string; name: string }>;
}

export interface CaveSharpCreatureSnapshot {
  entityId: string;
  name: string;
  health: number;
  aggression: number;
  hunger: number;
  x: number;
  y: number;
  corruptionExposure: number;
  isAfraid: boolean;
}

export interface CaveSharpTelemetrySnapshot {
  schemaVersion: "1.0.0";
  worldId: string;
  tick: number;
  generatedAt: string;
  threat: number;
  cta: number;
  corruption: number;
  ctaBoss: string;
  directive: string;
  creatures: CaveSharpCreatureSnapshot[];
  corruptionGrid: number[][];
}

export interface RenzoverseSnapshot {
  world: RenzoverseWorldDefinition;
  telemetry: CaveSharpTelemetrySnapshot;
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

function requiredRecord(value: unknown, path: string): Record<string, unknown> {
  if (!isRecord(value)) {
    throw new Error(`${path} must be an object`);
  }
  return value;
}

function requiredString(
  record: Record<string, unknown>,
  key: string,
  path: string,
  nonEmpty = false
): string {
  const value = record[key];
  if (typeof value !== "string" || (nonEmpty && value.length === 0)) {
    throw new Error(`${path}.${key} must be${nonEmpty ? " a non-empty" : " a"} string`);
  }
  return value;
}

function requiredNumber(
  record: Record<string, unknown>,
  key: string,
  path: string
): number {
  const value = record[key];
  if (typeof value !== "number" || !Number.isFinite(value)) {
    throw new Error(`${path}.${key} must be a finite number`);
  }
  return value;
}

export function parseWorldDocument(value: unknown): RenzoverseWorldDefinition {
  const record = requiredRecord(value, "world");
  if (record.schemaVersion !== "1.0.0") {
    throw new Error("world.schemaVersion must be 1.0.0");
  }

  const regionsValue = record.regions;
  if (!Array.isArray(regionsValue)) {
    throw new Error("world.regions must be an array");
  }
  const regions = regionsValue.map((regionValue, index) => {
    const path = `world.regions[${index}]`;
    const region = requiredRecord(regionValue, path);
    return {
      regionId: requiredString(region, "regionId", path, true),
      name: requiredString(region, "name", path, true),
    };
  });

  const entityTypesValue = record.entityTypes;
  if (!Array.isArray(entityTypesValue)) {
    throw new Error("world.entityTypes must be an array");
  }
  const entityTypes = entityTypesValue.map((entityValue, index) => {
    const path = `world.entityTypes[${index}]`;
    const entityType = requiredRecord(entityValue, path);
    return {
      entityTypeId: requiredString(entityType, "entityTypeId", path, true),
      name: requiredString(entityType, "name", path, true),
    };
  });

  return {
    schemaVersion: "1.0.0",
    worldId: requiredString(record, "worldId", "world", true),
    worldVersion: requiredString(record, "worldVersion", "world", true),
    name: requiredString(record, "name", "world", true),
    regions,
    entityTypes,
  };
}

export function parseTelemetryDocument(
  value: unknown,
  expectedWorldId: string
): CaveSharpTelemetrySnapshot {
  const record = requiredRecord(value, "telemetry");
  if (record.schemaVersion !== "1.0.0") {
    throw new Error("telemetry.schemaVersion must be 1.0.0");
  }

  const worldId = requiredString(record, "worldId", "telemetry", true);
  if (worldId !== expectedWorldId) {
    throw new Error(
      `telemetry.worldId ${worldId} does not match world catalog ${expectedWorldId}`
    );
  }

  const tick = requiredNumber(record, "tick", "telemetry");
  if (!Number.isInteger(tick) || tick < 0) {
    throw new Error("telemetry.tick must be a non-negative integer");
  }

  const generatedAt = requiredString(record, "generatedAt", "telemetry", true);
  if (!Number.isFinite(Date.parse(generatedAt))) {
    throw new Error("telemetry.generatedAt must be a valid date-time");
  }

  const creaturesValue = record.creatures;
  if (!Array.isArray(creaturesValue)) {
    throw new Error("telemetry.creatures must be an array");
  }
  const creatures = creaturesValue.map((creatureValue, index) => {
    const path = `telemetry.creatures[${index}]`;
    const creature = requiredRecord(creatureValue, path);
    const isAfraid = creature.isAfraid;
    if (typeof isAfraid !== "boolean") {
      throw new Error(`${path}.isAfraid must be a boolean`);
    }

    return {
      entityId: requiredString(creature, "entityId", path, true),
      name: requiredString(creature, "name", path),
      health: requiredNumber(creature, "health", path),
      aggression: requiredNumber(creature, "aggression", path),
      hunger: requiredNumber(creature, "hunger", path),
      x: requiredNumber(creature, "x", path),
      y: requiredNumber(creature, "y", path),
      corruptionExposure: requiredNumber(creature, "corruptionExposure", path),
      isAfraid,
    };
  });

  const gridValue = record.corruptionGrid;
  if (!Array.isArray(gridValue)) {
    throw new Error("telemetry.corruptionGrid must be an array");
  }
  const corruptionGrid = gridValue.map((rowValue, rowIndex) => {
    if (!Array.isArray(rowValue)) {
      throw new Error(`telemetry.corruptionGrid[${rowIndex}] must be an array`);
    }
    return rowValue.map((cellValue, columnIndex) => {
      if (typeof cellValue !== "number" || !Number.isFinite(cellValue)) {
        throw new Error(
          `telemetry.corruptionGrid[${rowIndex}][${columnIndex}] must be a finite number`
        );
      }
      return cellValue;
    });
  });

  return {
    schemaVersion: "1.0.0",
    worldId,
    tick,
    generatedAt,
    threat: requiredNumber(record, "threat", "telemetry"),
    cta: requiredNumber(record, "cta", "telemetry"),
    corruption: requiredNumber(record, "corruption", "telemetry"),
    ctaBoss: requiredString(record, "ctaBoss", "telemetry"),
    directive: requiredString(record, "directive", "telemetry"),
    creatures,
    corruptionGrid,
  };
}

async function fetchJson(url: string, signal: AbortSignal): Promise<unknown> {
  const response = await fetch(url, {
    headers: { Accept: "application/json" },
    cache: "no-store",
    signal,
  });
  if (!response.ok) {
    throw new Error(`${url} returned HTTP ${response.status}`);
  }

  try {
    const document: unknown = await response.json();
    return document;
  } catch {
    throw new Error(`${url} returned invalid JSON`);
  }
}

export async function fetchRenzoverseSnapshot(
  signal: AbortSignal
): Promise<RenzoverseSnapshot> {
  const world = parseWorldDocument(
    await fetchJson("/api/world/v1/current", signal)
  );
  const telemetry = parseTelemetryDocument(
    await fetchJson("/api/telemetry/v1/latest", signal),
    world.worldId
  );
  return { world, telemetry };
}
