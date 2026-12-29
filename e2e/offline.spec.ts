import { readFile, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";
import { lessonCount, makeProgress, savedProgress } from "./progress";

test.use({ serviceWorkers: "allow" });
// One test rewrites out/sw.js for a moment, so the tests in this file run one at a time.
test.describe.configure({ mode: "serial" });

const READY = "Ready to use offline.";
const SW_FILE = fileURLToPath(new URL("../out/sw.js", import.meta.url));

test("after one online load the course works offline (AT-4.1, SC4)", async ({ page, context }) => {
  await page.goto("./");
  await expect(page.getByText(READY)).toBeVisible({ timeout: 30_000 });
  await makeProgress(page, 2);
  const before = await savedProgress(page);

  await context.setOffline(true);
  await page.goto("./");
  await expect(page.getByRole("heading", { level: 1, name: "Outpost 9" })).toBeVisible();
  await expect(page.getByText(`You are offline. ${READY}`)).toBeVisible();
  await expect(page.getByText(`1 of ${lessonCount} lessons done`)).toBeVisible();

  await test.step("open a lesson by a link and by a reload", async () => {
    await page.getByRole("link", { name: /^Continue: / }).click();
    await expect(page).toHaveURL(/\/lessons\/pcep-2\/$/);
    await expect(page.getByRole("heading", { level: 2, name: "The big idea" })).toBeVisible();
    await page.reload();
    await expect(page.getByRole("heading", { level: 2, name: "Check yourself" })).toBeVisible();
    await expect(page.locator(".code-box").first()).toBeVisible();
    await page.goto("./modules/pcad/lessons/pcad-5/");
    const chart = page.getByRole("img", { name: "Chart made by this mission" });
    await chart.scrollIntoViewIfNeeded();
    await expect.poll(() => chart.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth)).toBeGreaterThan(100);
  });

  await test.step("take a quiz and keep the result", async () => {
    await page.goto("./modules/pcap/quizzes/exam/");
    await page.getByRole("checkbox", { name: "Run without the clock" }).check();
    await page.getByRole("button", { name: "Start", exact: true }).click();
    await page.locator("fieldset.question input[type=radio]").first().check();
    await page.getByRole("button", { name: "Finish and score" }).click();
    await expect(page.locator(".big-score")).toBeVisible();
    await page.goto("./progress/");
    await expect(page.getByRole("row", { name: /Build the base/ })).toBeVisible();
    expect(await savedProgress(page)).toMatchObject({ completedLessons: (before as { completedLessons: string[] }).completedLessons });
  });

  await test.step("open the explainer", async () => {
    await page.goto("./how-it-works/");
    await expect(page.getByRole("heading", { level: 1, name: "How this site works" })).toBeVisible();
    await expect(page.locator(".code-box")).toContainText("format: outpost9-progress");
  });

  await test.step("a path with no trailing slash still opens", async () => {
    await page.goto("./modules/pcep");
    await expect(page).toHaveURL(/\/modules\/pcep\/$/);
    await expect(page.getByRole("heading", { level: 1, name: "Landing" })).toBeVisible();
  });

  await test.step("a page that is not part of the course shows the offline message with a link home", async () => {
    const response = await page.goto("./no-such-page/");
    expect(response?.status()).toBe(503);
    await expect(page.getByRole("heading", { level: 1, name: "You are offline" })).toBeVisible();
    await page.getByRole("link", { name: "Go to the course home" }).click();
    await expect(page.getByRole("heading", { level: 1, name: "Outpost 9" })).toBeVisible();
  });
});

test("a new version waits for the reader, then takes over on reload (plan edge case 14)", async ({ page }) => {
  await page.goto("./modules/pcep/lessons/pcep-1/");
  await expect(page.getByText(READY)).toBeVisible({ timeout: 30_000 });
  await page.getByRole("button", { name: "Mark lesson done" }).click();
  const version = () => page.evaluate(async () => (await (await fetch(new URL("sw.js", navigator.serviceWorker.controller?.scriptURL))).text()).length);

  const original = await readFile(SW_FILE, "utf8");
  try {
    // Stand in for a new deploy: the worker file changes by a few bytes.
    await writeFile(SW_FILE, `${original}\n// a newer build\n`);
    await page.evaluate(async () => (await navigator.serviceWorker.getRegistration())?.update());
    await expect(page.getByText("A new version of the course is ready.")).toBeVisible({ timeout: 30_000 });
    // Nothing changed under the open page.
    await expect(page.getByRole("button", { name: "Done ✓ (undo)" })).toBeVisible();
    expect(await page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting))).toBe(true);

    await Promise.all([page.waitForEvent("load"), page.getByRole("button", { name: "Reload to update" }).click()]);
    await expect(page.getByText(READY)).toBeVisible({ timeout: 30_000 });
    await expect(page.getByText("A new version of the course is ready.")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Done ✓ (undo)" })).toBeVisible();
    expect(await page.evaluate(async () => Boolean((await navigator.serviceWorker.getRegistration())?.waiting))).toBe(false);
    expect(await version()).toBe(`${original}\n// a newer build\n`.length);
  } finally {
    await writeFile(SW_FILE, original);
  }
});

test("the site can be installed: it links a manifest scoped to the base path", async ({ page, request }) => {
  await page.goto("./");
  const href = await page.locator('link[rel="manifest"]').getAttribute("href");
  expect(href).toBe("/classhuman-outpost9/manifest.webmanifest");
  const manifest = (await (await request.get(href ?? "")).json()) as Record<string, string>;
  expect(manifest).toMatchObject({ name: "Outpost 9 Python course", start_url: "/classhuman-outpost9/", scope: "/classhuman-outpost9/", display: "standalone" });
});
