import { readFile } from "node:fs/promises";
import { expect, type Page } from "@playwright/test";
import { course } from "./course";

export const STORAGE_KEY = "classhuman-outpost9:progress:v1";

const pcep = course.modules.find((courseModule) => courseModule.id === "pcep");
if (!pcep) throw new Error("content has no pcep module");
export const pcepQuestions = pcep.quizzes.flatMap((quiz) => quiz.questions);
export const lessonCount = course.modules.reduce((count, courseModule) => count + courseModule.lessons.length, 0);

/** The progress the browser has saved, parsed, or null when the key is absent. */
export const savedProgress = (page: Page): Promise<unknown> =>
  page.evaluate((key) => JSON.parse(window.localStorage.getItem(key) ?? "null") as unknown, STORAGE_KEY);

/** Mark the first lesson done and score a pcep practice exam with `right` correct answers and one wrong one. */
export async function makeProgress(page: Page, right: number): Promise<void> {
  await page.goto("./modules/pcep/lessons/pcep-1/");
  await page.getByRole("button", { name: "Mark lesson done" }).click();
  await expect(page.getByRole("button", { name: "Done ✓ (undo)" })).toBeVisible();

  await page.goto("./modules/pcep/quizzes/exam/");
  await page.getByRole("checkbox", { name: "Run without the clock" }).check();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  for (const [position, question] of pcepQuestions.slice(0, right + 1).entries()) {
    const index = position < right ? question.correctIndex : (question.correctIndex + 1) % question.options.length;
    await page.locator(`input[name="${question.id}"][value="${index}"]`).check();
  }
  await page.getByRole("button", { name: "Finish and score" }).click();
  await expect(page.locator(".big-score")).toBeVisible();
}

/** Click "Download progress file" on the Progress page and return the file's text. */
export async function downloadProgress(page: Page): Promise<{ name: string; text: string }> {
  await page.goto("./progress/");
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByRole("button", { name: "Download progress file" }).click()]);
  return { name: download.suggestedFilename(), text: await readFile(await download.path(), "utf8") };
}

export const chooseFile = (page: Page, name: string, content: string | Buffer): Promise<void> =>
  page.getByLabel("Choose a progress file").setInputFiles({ name, mimeType: "text/markdown", buffer: Buffer.isBuffer(content) ? content : Buffer.from(content, "utf8") });
