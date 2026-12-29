import { expect, test } from "@playwright/test";
import { course, lessons } from "./course";
import { chooseFile } from "./progress";

const questionCount = course.modules.flatMap((courseModule) => courseModule.quizzes).flatMap((quiz) => quiz.questions).length;
const examCount = course.modules.filter((courseModule) => courseModule.exam).length;

test("the explainer renders under the base path with its sections", async ({ page }) => {
  const response = await page.goto("./how-it-works/");
  expect(response?.status()).toBe(200);
  await expect(page).toHaveTitle("How this site works | Outpost 9");
  await expect(page.getByRole("heading", { level: 1, name: "How this site works" })).toBeVisible();
  for (const name of ["What the course is", "How your progress is saved", "The progress file", "Working offline", "Privacy"]) {
    await expect(page.getByRole("heading", { level: 2, name, exact: true })).toBeVisible();
  }
  await expect(page.getByRole("heading", { level: 3, name: "The file format" })).toBeVisible();
});

test("the explainer takes its counts from the course content", async ({ page }) => {
  await page.goto("./how-it-works/");
  const main = page.getByRole("main");
  await expect(main).toContainText(`The course has ${course.modules.length} tracks and ${lessons.length} lessons.`);
  await expect(main).toContainText(`The checks hold ${questionCount} questions in all.`);
  await expect(main).toContainText(`${examCount} tracks end with a practice exam.`);
});

test("the explainer says what a learner must know about saving and offline use", async ({ page }) => {
  await page.goto("./how-it-works/");
  const main = page.getByRole("main");
  await expect(main).toContainText("Your progress is kept in this browser only");
  await expect(main).toContainText("Other sites published under the same github.io address by the same account share this storage.");
  await expect(main).toContainText("That first visit must finish online.");
  await expect(main).toContainText("This needs a browser with service worker support.");
});

test("the header link opens the explainer and is marked as the current page there", async ({ page }) => {
  await page.goto("./");
  const link = page.getByRole("navigation", { name: "Course" }).getByRole("link", { name: "How it works", exact: true });
  await expect(link).not.toHaveAttribute("aria-current", "page");
  await link.click();
  await expect(page).toHaveURL(/\/how-it-works\/$/);
  await expect(page.getByRole("heading", { level: 1, name: "How this site works" })).toBeVisible();
  await expect(link).toHaveAttribute("aria-current", "page");
});

test("the Progress page links to the file format section", async ({ page }) => {
  await page.goto("./progress/");
  await page.getByRole("link", { name: "See what the file holds" }).click();
  await expect(page).toHaveURL(/\/how-it-works\/#file-format$/);
  await expect(page.getByRole("heading", { level: 3, name: "The file format" })).toBeInViewport();
});

test("opening the file format address directly lands on that section", async ({ page }) => {
  await page.goto("./how-it-works/#file-format");
  await expect(page.locator("#file-format")).toHaveText("The file format");
  await expect(page.locator("#file-format")).toBeInViewport();
});

test("the example file on the page is a progress file the course accepts", async ({ page }) => {
  await page.goto("./how-it-works/");
  const example = (await page.locator(".code-box pre code").textContent()) ?? "";
  expect(example).toContain("format: outpost9-progress");
  await page.getByRole("main").getByRole("link", { name: "Progress page" }).click();
  await chooseFile(page, "example.md", example);
  await expect(page.getByRole("heading", { name: "Replace the progress in this browser?" })).toBeVisible();
  await expect(page.locator(".import-panel")).toContainText("example.md holds 1 lesson done and 1 practice exam result.");
});

test.describe("on a 320px screen", () => {
  test.use({ viewport: { width: 320, height: 640 } });

  for (const path of ["./", "./how-it-works/", "./progress/", "./modules/pcep/lessons/pcep-1/"]) {
    test(`the top bar fits on ${path}`, async ({ page }) => {
      await page.goto(path);
      const header = page.locator(".site-header");
      await expect(header.getByRole("link", { name: "How it works", exact: true })).toBeVisible();
      const edges = await header.locator("a, button").evaluateAll((elements) =>
        elements.filter((element) => element.getClientRects().length > 0).map((element) => Math.ceil(element.getBoundingClientRect().right)),
      );
      expect(edges.length).toBeGreaterThanOrEqual(4);
      expect(Math.max(...edges)).toBeLessThanOrEqual(320);
      expect(await header.evaluate((element) => element.scrollWidth)).toBeLessThanOrEqual(320);
    });
  }
});
