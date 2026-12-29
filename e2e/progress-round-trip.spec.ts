import { expect, test } from "@playwright/test";
import { chooseFile, downloadProgress, lessonCount, makeProgress, pcepQuestions, savedProgress, STORAGE_KEY } from "./progress";

const RIGHT = 3;
const percent = Math.round((100 * RIGHT) / pcepQuestions.length);

test("progress survives export, a cleared browser and import, field by field (AT-2.1, SC2)", async ({ page }) => {
  await makeProgress(page, RIGHT);
  const before = await savedProgress(page);
  expect(before).toMatchObject({
    formatVersion: 1,
    courseId: "outpost9-python",
    completedLessons: ["pcep-1"],
    quizResults: [{ quizId: "pcep-exam", score: RIGHT, total: pcepQuestions.length, bestPercent: percent }],
  });
  expect(Object.keys((before as { quizResults: { answers: object }[] }).quizResults[0]?.answers ?? {})).toHaveLength(RIGHT + 1);

  const file = await downloadProgress(page);
  expect(file.name).toMatch(/^outpost9-progress-\d{4}-\d{2}-\d{2}\.md$/);
  expect(file.text).toContain("# Outpost 9 progress");
  expect(file.text).toContain("- pcep-1: ");
  await expect(page.getByText(`Made ${file.name}.`)).toBeVisible();

  await page.evaluate(() => window.localStorage.clear());
  await page.reload();
  await expect(page.getByText(`0 of ${lessonCount} lessons done`)).toBeVisible();
  await expect(page.getByText("No practice exam taken yet.")).toBeVisible();
  expect(await savedProgress(page)).toBeNull();

  await chooseFile(page, file.name, file.text);
  await expect(page.getByRole("heading", { name: "Replace the progress in this browser?" })).toBeVisible();
  await expect(page.getByText(`${file.name} holds 1 lesson done and 1 practice exam result.`)).toBeVisible();
  expect(await savedProgress(page)).toBeNull();
  await page.getByRole("button", { name: "Replace my progress" }).click();
  await expect(page.getByText("Progress restored from the file.")).toBeVisible();

  expect(await savedProgress(page)).toEqual(before);
  await expect(page.getByText(`1 of ${lessonCount} lessons done`)).toBeVisible();
  await expect(page.getByRole("row", { name: /Landing/ })).toContainText(`${RIGHT} of ${pcepQuestions.length}`);

  await page.goto("./");
  await expect(page.getByText(`1 of ${lessonCount} lessons done`)).toBeVisible();
  await expect(page.getByRole("link", { name: /^Continue: / })).toHaveAttribute("href", /\/lessons\/pcep-2\/$/);
  await expect(page.getByRole("link", { name: `Practice exam: best ${percent}%` })).toBeVisible();
  await expect(page.getByRole("progressbar", { name: "Landing: 1 of 5 lessons done" })).toBeVisible();
  await expect(page.locator("#track-pcep").locator("xpath=ancestor::section").getByRole("link", { name: /^Done: / })).toHaveCount(1);
});

test("progress and the trainer notes switch survive a reload", async ({ page }) => {
  await makeProgress(page, 1);
  const before = await savedProgress(page);
  await page.getByRole("button", { name: "Trainer notes: off" }).click();
  await page.reload();
  await expect(page.getByText(/^Best so far: \d+%$/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Trainer notes: on" })).toBeVisible();
  expect(await savedProgress(page)).toEqual(before);
  await page.goto("./modules/pcep/lessons/pcep-1/");
  await page.getByRole("button", { name: "Done ✓ (undo)" }).click();
  await expect(page.getByRole("button", { name: "Mark lesson done" })).toBeVisible();
  expect(await savedProgress(page)).toMatchObject({ completedLessons: [] });
});

test("a second tab picks up a change, and the last write wins (edge case 10)", async ({ context, page }) => {
  await page.goto("./");
  const other = await context.newPage();
  await other.goto("./modules/pcep/lessons/pcep-2/");
  await other.getByRole("button", { name: "Mark lesson done" }).click();
  await expect(page.getByText(`1 of ${lessonCount} lessons done`)).toBeVisible();
  await expect(page.getByRole("link", { name: /^Continue: / })).toHaveAttribute("href", /\/lessons\/pcep-1\/$/);
});

test("reset asks first, then removes the saved progress", async ({ page }) => {
  await makeProgress(page, 1);
  await page.goto("./progress/");
  await page.getByRole("button", { name: "Reset progress" }).click();
  await page.getByRole("button", { name: "Cancel" }).click();
  expect(await savedProgress(page)).not.toBeNull();
  await page.getByRole("button", { name: "Reset progress" }).click();
  await page.getByRole("button", { name: "Remove my progress" }).click();
  await expect(page.getByText("Progress removed from this browser.")).toBeVisible();
  expect(await savedProgress(page)).toBeNull();
  await expect(page.getByRole("button", { name: "Reset progress" })).toBeDisabled();
});

test("a full or blocked storage shows a banner, and export still works (edge case 6)", async ({ page }) => {
  await page.addInitScript(() => {
    Storage.prototype.setItem = () => {
      throw new DOMException("full", "QuotaExceededError");
    };
  });
  await page.goto("./modules/pcep/lessons/pcep-1/");
  await expect(page.locator(".storage-banner")).toBeEmpty();
  await page.getByRole("button", { name: "Mark lesson done" }).click();
  await expect(page.locator(".storage-banner")).toContainText("This browser's storage is full, so your progress cannot be saved here.");
  await expect(page.getByRole("button", { name: "Done ✓ (undo)" })).toBeVisible();

  await page.locator(".storage-banner").getByRole("link", { name: "Download a progress file" }).click();
  await expect(page).toHaveURL(/\/progress\/$/);
  await expect(page.getByText(`1 of ${lessonCount} lessons done`)).toBeVisible();
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download progress file" }).click()]);
  expect(download.suggestedFilename()).toMatch(/^outpost9-progress-/);
});

test("saved progress that is not valid is reported, never trusted", async ({ page }) => {
  await page.addInitScript((key) => window.localStorage.setItem(key, '{"completedLessons":["<img src=x onerror=alert(1)>"]}'), STORAGE_KEY);
  await page.goto("./");
  await expect(page.locator(".storage-banner")).toContainText("could not be read, so the course started fresh");
  await expect(page.getByText(`0 of ${lessonCount} lessons done`)).toBeVisible();
});
