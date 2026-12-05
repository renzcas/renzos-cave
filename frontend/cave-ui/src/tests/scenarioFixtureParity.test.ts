import assert from "node:assert/strict";
import { existsSync, readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import test from "node:test";
import {
  caveReturnFixture,
  scenarioEventFixture,
} from "../scenario/scenarioContracts.ts";

const bridgeRoot =
  process.env.RENZOVERSE_BRIDGE_ROOT ??
  resolve(
    dirname(fileURLToPath(import.meta.url)),
    "../../../../../../Renzoverse-Bridge/Renzoverse-Bridge-main"
  );
const bridgeEventFixturePath = resolve(
  bridgeRoot,
  "bridge/fixtures/scenario_event.fictional.json"
);
const bridgeReturnFixturePath = resolve(
  bridgeRoot,
  "bridge/fixtures/cave_return.fictional.json"
);
const bridgeFixturesAvailable =
  existsSync(bridgeEventFixturePath) && existsSync(bridgeReturnFixturePath);

test(
  "Cave scenario mirrors match the optional local Bridge fixtures",
  { skip: bridgeFixturesAvailable ? false : "Bridge sibling checkout unavailable" },
  () => {
    const bridgeEvent = JSON.parse(
      readFileSync(bridgeEventFixturePath, "utf8")
    );
    const bridgeReturn = JSON.parse(
      readFileSync(bridgeReturnFixturePath, "utf8")
    );

    assert.deepEqual(scenarioEventFixture, bridgeEvent);
    assert.deepEqual(caveReturnFixture, bridgeReturn);
  }
);
