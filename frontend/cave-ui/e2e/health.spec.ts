import { expect, test } from "@playwright/test";

test("loads the 3D Cave and completes the playable quest slice", async ({
  page,
}) => {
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

  await page.getByRole("button", { name: "Compare Trog avatars" }).click();
  const avatarDialog = page.getByRole("dialog", {
    name: "Compare Trog avatars",
  });
  await expect(avatarDialog).toBeVisible();
  await expect(avatarDialog.getByText("Current Trog")).toBeVisible();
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
  const moveRight = shadowWall.getByRole("button", { name: "D", exact: true });
  for (let step = 0; step < 7; step += 1) {
    await moveRight.click();
  }
  const shadowRange = shadowWall.getByText(/In Shadow Range/);
  const observeShadow = shadowWall.getByRole("button", { name: "Observe (E)" });
  await expect(shadowRange).toBeVisible({ timeout: 15_000 });
  await observeShadow.click();
  await observeShadow.click();
  await expect(shadowRange).toBeVisible({ timeout: 15_000 });
  await shadowWall.getByRole("button", { name: "Follow Shadow (F)" }).click();
  await expect(
    page.getByText(/Shadow Wall solved .*Approach the glowing TELE-TREE seed/)
  ).toBeVisible();
  await expect(
    world.getByText("The TELE-TREE seed is glowing · approach it and press E")
  ).toBeVisible();
  await canvas.focus();
  await expect(canvas).toBeFocused();
  await page.keyboard.down("w");
  await page.waitForTimeout(9_000);
  await page.keyboard.up("w");
  await page.keyboard.down("a");
  await page.waitForTimeout(1_500);
  await page.keyboard.up("a");
  await expect(
    world.getByText("Press E to awaken the TELE-TREE seed")
  ).toBeVisible({ timeout: 10_000 });
  await page.keyboard.press("e");
  await expect(page.getByText("XP: 350", { exact: true })).toBeVisible();
  await expect(quest("shadow-wall")).toHaveAttribute(
    "data-quest-status",
    "completed"
  );
  await expect(quest("warm-waters")).toHaveAttribute(
    "data-quest-status",
    "available"
  );

  await page
    .getByRole("region", { name: "Warm Waters Hub" })
    .getByRole("button")
    .first()
    .click();
  await expect(quest("warm-waters")).toHaveAttribute(
    "data-quest-status",
    "completed"
  );

  await page.reload({ waitUntil: "domcontentloaded" });
  await expect(
    page
      .getByRole("region", { name: "Quest Journal" })
      .locator('[data-quest-id="warm-waters"]')
  ).toHaveAttribute("data-quest-status", "completed");

  expect(requiredRequestFailures).toEqual([]);
  expect(pageErrors).toEqual([]);
  expect(consoleErrors).toEqual([]);
  if (optionalTelemetryFailures.size > 0) {
    console.warn(
      `OPTIONAL_TELEMETRY_UNAVAILABLE ${[...optionalTelemetryFailures].join(", ")}`
    );
  }
});
