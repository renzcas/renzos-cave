import { expect, test } from "@playwright/test";

test("loads the 3D Cave and completes the playable quest slice", async ({
  page,
}) => {
  test.setTimeout(240_000);
  const pageErrors: string[] = [];
  const consoleErrors: string[] = [];
  const requiredRequestFailures: string[] = [];
  const optionalTelemetryFailures = new Set<string>();

  page.on("pageerror", (error) => pageErrors.push(error.message));
  page.on("console", (message) => {
    if (
      message.type() === "error" &&
      !message.text().startsWith("Failed to load resource:")
    ) {
      consoleErrors.push(message.text());
    }
  });
  page.on("requestfailed", (request) => {
    const url = new URL(request.url());
    if (url.pathname.startsWith("/api/")) {
      optionalTelemetryFailures.add(url.href);
    } else {
      requiredRequestFailures.push(`${url.href}: ${request.failure()?.errorText}`);
    }
  });
  page.on("response", (response) => {
    const url = new URL(response.url());
    if (response.status() >= 400) {
      if (url.pathname.startsWith("/api/")) {
        optionalTelemetryFailures.add(`${response.status()} ${url.href}`);
      } else {
        requiredRequestFailures.push(`${response.status()} ${url.href}`);
      }
    }
  });

  const response = await page.goto("/", { waitUntil: "domcontentloaded" });
  expect(response?.ok()).toBe(true);
  await expect(
    page.getByRole("heading", { name: "Cave Cockpit", exact: true })
  ).toBeVisible();

  const world = page.getByRole("region", { name: "3D Cave World" });
  const canvas = world.locator("canvas");
  await expect(canvas).toHaveCount(1);
  expect(
    await canvas.evaluate((element) => {
      const caveCanvas = element as HTMLCanvasElement;
      return Boolean(
        caveCanvas.getContext("webgl2") || caveCanvas.getContext("webgl")
      );
    })
  ).toBe(true);
  await expect(page.getByText("TELE-TREE Level: 0")).toBeVisible();
  await expect(world.getByText(/Emberblade loaded/)).toBeVisible({
    timeout: 60_000,
  });

  await page.getByRole("button", { name: "Compare Trog avatars" }).click();
  const avatarDialog = page.getByRole("dialog", {
    name: "Compare Trog avatars",
  });
  await expect(avatarDialog).toBeVisible();
  await expect(avatarDialog.getByText("Primitive Trog fallback")).toBeVisible();
  await expect(
    avatarDialog.getByText(/meshes · .*rigged · .*animations/).first()
  ).toBeVisible({ timeout: 60_000 });
  await expect(
    avatarDialog.getByText(/meshes · .*rigged · .*animations/)
  ).toHaveCount(2);
  await avatarDialog.getByRole("button", { name: "Close avatar comparison" }).click();

  const journal = page.getByRole("region", { name: "Quest Journal" });
  const quest = (id: string) => journal.locator(`[data-quest-id="${id}"]`);
  await expect(quest("golden-bough")).toHaveAttribute(
    "data-quest-status",
    "available"
  );
  await expect(quest("forgotten-forest")).toHaveAttribute(
    "data-quest-status",
    "planned"
  );

  await page.getByRole("button", { name: "Claim Golden Bough" }).click();
  await expect(page.getByText("XP: 50", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Claim Golden Bough" }).click();
  await expect(page.getByText("XP: 50", { exact: true })).toBeVisible();
  await expect(quest("golden-bough")).toHaveAttribute(
    "data-quest-status",
    "completed"
  );
  await page.getByRole("button", { name: "Enter Cave" }).click();
  await page.getByRole("button", { name: "Observe Shadow Wall" }).click();
  await expect(
    world.getByText(
      "Shadow observed · solve the Shadow Wall challenge to reveal the TELE-TREE seed"
    )
  ).toBeVisible();
  const shadowWall = page.getByRole("region", {
    name: "Shadow Wall Vertical Slice",
  });
  const shadowRange = shadowWall.getByText(/In Shadow Range/);
  const observeShadow = shadowWall.getByRole("button", { name: "Observe (E)" });
  const playerToken = shadowWall.getByText("P1", { exact: true });
  const movingShadow = shadowWall.getByText("Shadow", { exact: true });
  const moveIntoShadowRange = async () => {
    for (let attempt = 0; attempt < 120; attempt += 1) {
      const playerBox = await playerToken.boundingBox();
      const shadowBox = await movingShadow.boundingBox();
      if (!playerBox || !shadowBox) {
        throw new Error("Could not locate the player or moving shadow.");
      }
      const horizontalGap =
        shadowBox.x +
        shadowBox.width / 2 -
        (playerBox.x + playerBox.width / 2);
      const verticalGap =
        shadowBox.y +
        shadowBox.height / 2 -
        (playerBox.y + playerBox.height / 2);
      if (Math.hypot(horizontalGap, verticalGap) <= 45) {
        await expect(shadowRange).toBeVisible();
        return;
      }
      if (Math.abs(horizontalGap) > 30) {
        await page.keyboard.press(horizontalGap > 0 ? "d" : "a");
      } else {
        await page.waitForTimeout(100);
      }
    }
    await expect(shadowRange).toBeVisible();
  };
  await moveIntoShadowRange();
  await observeShadow.click();
  await moveIntoShadowRange();
  await observeShadow.click();
  const shadowWallSolved = page.getByText(
    /Shadow Wall solved .*Approach the glowing TELE-TREE seed/
  );
  await moveIntoShadowRange();
  await page.keyboard.press("f");
  await expect(shadowWallSolved).toBeVisible();
  await expect(
    world.getByText("The TELE-TREE seed is glowing · approach it and press E")
  ).toBeVisible();
  await page.getByRole("button", { name: "Awaken TELE-TREE" }).click();
  await expect(page.getByText("XP: 350", { exact: true })).toBeVisible();
  await expect(quest("shadow-wall")).toHaveAttribute(
    "data-quest-status",
    "completed"
  );
  await expect(quest("warm-waters")).toHaveAttribute(
    "data-quest-status",
    "available"
  );

  await page.getByRole("button", { name: "Read Ancient Tablet" }).click();
  const tablet = page.getByRole("dialog", { name: "Ancient Tablet" });
  await expect(tablet).toBeVisible();
  await expect(tablet).toContainText(
    "Before Atlantis came another kingdom. Before Lemuria came another memory. Before Hyperborea came another dream. The Cave remembers what the world forgets."
  );
  await expect(quest("warm-waters")).toHaveAttribute(
    "data-quest-status",
    "completed"
  );
  await expect(quest("warm-waters")).toContainText(
    "Recorded lore: Before Atlantis came another kingdom."
  );
  const closeTablet = tablet.getByRole("button", {
    name: "Close Ancient Tablet",
  });
  await expect(closeTablet).toBeFocused();
  await page.keyboard.press("Enter");
  await expect(tablet).not.toBeVisible();
  await page.getByRole("button", { name: "Enter Level 1 Entrance" }).click();
  await expect(page.getByText("Stage: level-one-entrance")).toBeVisible();
  await expect(page.getByText("TELE-TREE Level: 1")).toBeVisible();
  await expect(
    world.getByText("The Resonance Chamber is open · find the glowing shard")
  ).toBeVisible();

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByText("Stage: level-one-entrance")).toBeVisible();
  await expect(page.getByText("Golden Bough: Claimed")).toBeVisible();
  await expect(page.getByText("TELE-TREE Level: 1")).toBeVisible();
  await expect(page.getByText("XP: 350", { exact: true })).toBeVisible();
  const reloadedWarmWatersQuest = page
    .getByRole("region", { name: "Quest Journal" })
    .locator('[data-quest-id="warm-waters"]');
  await expect(reloadedWarmWatersQuest).toHaveAttribute(
    "data-quest-status",
    "completed"
  );
  await expect(reloadedWarmWatersQuest).toContainText(
    "Recorded lore: Before Atlantis came another kingdom."
  );
  const firstEchoQuest = page
    .getByRole("region", { name: "Quest Journal" })
    .locator('[data-quest-id="first-chamber-relic"]');
  await expect(firstEchoQuest).toHaveAttribute("data-quest-status", "available");
  await expect(page.getByTestId("hall-of-echoes-quest")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Enter Hall of Echoes" })
  ).toHaveCount(0);
  await page.getByRole("button", { name: "Recover Resonance Shard" }).click();
  await expect(page.getByText("Stage: level-one-chamber")).toBeVisible();
  await expect(
    world.getByText("First chamber cleared · the labyrinth beyond is not built yet")
  ).toBeVisible();
  await expect(page.getByText("XP: 450", { exact: true })).toBeVisible();
  await expect(firstEchoQuest).toHaveAttribute(
    "data-quest-status",
    "completed"
  );
  await expect(firstEchoQuest).toContainText(
    "The shard answers with a low, measured hum."
  );

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByText("Stage: level-one-chamber")).toBeVisible();
  await expect(page.getByText("XP: 450", { exact: true })).toBeVisible();
  await expect(
    page
      .getByRole("region", { name: "Quest Journal" })
      .locator('[data-quest-id="first-chamber-relic"]')
  ).toHaveAttribute("data-quest-status", "completed");
  const hallQuest = page.getByTestId("hall-of-echoes-quest");
  await expect(hallQuest).toBeVisible();
  await expect(hallQuest).toContainText("Echo Fragments recorded: 0/3");
  await page.getByRole("button", { name: "Enter Hall of Echoes" }).click();
  const hall = page.getByRole("dialog", { name: "Hall of Echoes" });
  await expect(hall).toBeVisible();
  await page.keyboard.press("e");
  await expect(hall.getByRole("status")).toHaveText(
    "Observe all three pulses first."
  );
  await expect(hall.getByTestId("echo-pulse-status")).toHaveText(
    "Pulse 3 of 3",
    { timeout: 6_000 }
  );
  await page.keyboard.press("e");
  await expect(
    hall.getByText("Echo Fragment I recorded — 1/3 Echo Fragments.", {
      exact: true,
    })
  ).toBeVisible();
  await expect(hall.getByTestId("echo-fragment-lore")).toHaveText(
    "Observation recorded: The first kingdom watched the stars."
  );
  await expect(page.getByText("XP: 450", { exact: true })).toBeVisible();
  await hall.getByRole("button", { name: "Leave Hall of Echoes" }).click();
  await expect(hall).not.toBeVisible();
  await expect(hallQuest).toContainText("Echo Fragments recorded: 1/3");

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(page.getByText("XP: 450", { exact: true })).toBeVisible();
  const reloadedHallQuest = page.getByTestId("hall-of-echoes-quest");
  await expect(reloadedHallQuest).toContainText("Echo Fragments recorded: 1/3");
  await expect(reloadedHallQuest).toContainText(
    "Recorded lore: The first kingdom watched the stars."
  );
  await page.getByRole("button", { name: "Enter Hall of Echoes" }).click();
  const memoryHall = page.getByRole("dialog", { name: "Hall of Echoes" });
  const memoryDemo = memoryHall.getByTestId("memory-demo-status");
  await expect(memoryDemo).toHaveText(
    "Sequence demonstrated. Repeat it with the stones.",
    { timeout: 8_000 }
  );
  const blueEcho = memoryHall.getByRole("button", {
    name: "Blue Echo, wave icon",
  });
  const goldEcho = memoryHall.getByRole("button", {
    name: "Gold Echo, star icon",
  });
  await blueEcho.click();
  await expect(
    memoryHall.getByTestId("memory-input-status")
  ).toHaveText("Memory sequence: 1/3");
  await goldEcho.click();
  await expect(memoryHall.getByTestId("memory-feedback")).toHaveText(
    "The echo fades. Try again."
  );
  await expect(
    memoryHall.getByTestId("memory-input-status")
  ).toHaveText("Memory sequence: 0/3");

  await memoryHall.getByRole("button", { name: "Replay sequence" }).click();
  await expect(memoryDemo).toHaveText(
    "Sequence demonstrated. Repeat it with the stones.",
    { timeout: 8_000 }
  );
  await blueEcho.focus();
  await page.keyboard.press("Enter");
  await blueEcho.click();
  await goldEcho.click();
  await expect(memoryHall.getByTestId("memory-feedback")).toHaveText(
    "Echo Fragment II recorded — 2/3 Echo Fragments."
  );
  await expect(reloadedHallQuest).toHaveAttribute(
    "data-quest-status",
    "in-progress"
  );
  await expect(reloadedHallQuest).toContainText("Echo Fragments recorded: 2/3");
  await expect(
    reloadedHallQuest.getByTestId("hall-fragment-memory")
  ).toHaveAttribute("data-fragment-status", "recorded");
  await expect(
    reloadedHallQuest.getByTestId("hall-fragment-pattern")
  ).toHaveAttribute("data-fragment-status", "available");
  await expect(reloadedHallQuest).toContainText(
    "Recorded lore: The second kingdom recorded what the first forgot."
  );
  await expect(reloadedHallQuest).toContainText(
    "Locked — record all three Echo Fragments"
  );
  await expect(page.getByText("XP: 450", { exact: true })).toBeVisible();
  await memoryHall.getByRole("button", { name: "Leave Hall of Echoes" }).click();

  await page.reload({ waitUntil: "domcontentloaded" });
  const persistedHallQuest = page.getByTestId("hall-of-echoes-quest");
  await expect(persistedHallQuest).toContainText("Echo Fragments recorded: 2/3");
  await expect(
    persistedHallQuest.getByTestId("hall-fragment-memory")
  ).toHaveAttribute("data-fragment-status", "recorded");
  await expect(
    persistedHallQuest.getByTestId("hall-fragment-pattern")
  ).toHaveAttribute("data-fragment-status", "available");
  await expect(persistedHallQuest).toContainText(
    "Recorded lore: The second kingdom recorded what the first forgot."
  );
  await expect(page.getByText("XP: 450", { exact: true })).toBeVisible();

  expect(requiredRequestFailures).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
  if (optionalTelemetryFailures.size > 0) {
    console.warn(
      `OPTIONAL_TELEMETRY_UNAVAILABLE ${[...optionalTelemetryFailures].join(", ")}`
    );
  }
});
