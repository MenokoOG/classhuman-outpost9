import { expect, test, type Locator, type Page } from "@playwright/test";
import { course, lessons } from "./course";
import { chooseFile } from "./progress";

const questionCount = course.modules.flatMap((courseModule) => courseModule.quizzes).flatMap((quiz) => quiz.questions).length;
const examCount = course.modules.filter((courseModule) => courseModule.exam).length;

/**
 * An anchor target must sit clear of the top bar. Where the bar is sticky, the heading's top
 * is at or below the bar's bottom. Where it is not, being in the viewport is enough.
 */
async function expectClearOfHeader(page: Page, heading: Locator): Promise<void> {
  await expect(heading).toBeInViewport();
  const header = page.locator(".site-header");
  if ((await header.evaluate((element) => getComputedStyle(element).position)) !== "sticky") return;
  await expect
    .poll(async () => {
      const [bar, target] = await Promise.all([header.boundingBox(), heading.boundingBox()]);
      if (!bar || !target) return Number.NEGATIVE_INFINITY;
      return target.y - (bar.y + bar.height);
    })
    .toBeGreaterThanOrEqual(0);
}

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

test("the top bar marks exactly one link as the current page on the explainer", async ({ page }) => {
  await page.goto("./how-it-works/");
  const current = page.getByRole("navigation", { name: "Course" }).locator('a[aria-current="page"]');
  await expect(current).toHaveCount(1);
  await expect(current).toHaveText("How it works");
});

test("the Progress page links to the file format section", async ({ page }) => {
  await page.goto("./progress/");
  await page.getByRole("link", { name: "See what the file holds" }).click();
  await expect(page).toHaveURL(/\/how-it-works\/#file-format$/);
  await expectClearOfHeader(page, page.getByRole("heading", { level: 3, name: "The file format" }));
});

test("opening the file format address directly lands on that section", async ({ page }) => {
  await page.goto("./how-it-works/#file-format");
  await expect(page.locator("#file-format")).toHaveText("The file format");
  await expectClearOfHeader(page, page.locator("#file-format"));
});

for (const viewport of [{ width: 390, height: 844 }, { width: 760, height: 900 }]) {
  test(`the file format section lands below the two-row top bar at ${viewport.width}px`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("./how-it-works/#file-format");
    await expect(page.locator(".site-header")).toHaveCSS("position", "sticky");
    await expectClearOfHeader(page, page.locator("#file-format"));
  });
}

for (const viewport of [{ width: 667, height: 375 }, { width: 320, height: 256 }]) {
  test(`the top bar scrolls away on a short ${viewport.width}x${viewport.height} screen`, async ({ page }) => {
    await page.setViewportSize(viewport);
    await page.goto("./how-it-works/");
    const header = page.locator(".site-header");
    await expect(header).toHaveCSS("position", "static");
    await expect(header).toBeInViewport();
    await page.locator("#privacy").scrollIntoViewIfNeeded();
    await expect(header).not.toBeInViewport();
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  });
}

test("the top bar stays in place on a tall phone screen", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./how-it-works/");
  await page.locator("#privacy").scrollIntoViewIfNeeded();
  await expect(page.locator(".site-header")).toBeInViewport();
});

test("the focus ring of the first top bar link is not cut off at 390px", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto("./how-it-works/");
  // Tab past the skip link to the first link of the top bar.
  const first = page.locator(".site-header a").first();
  for (let stop = 0; stop < 3 && !(await first.evaluate((element) => element === document.activeElement)); stop += 1) {
    await page.keyboard.press("Tab");
  }
  await expect(first).toBeFocused();
  await expect(first).toHaveCSS("outline-width", "3px");
  await expect(first).toHaveCSS("outline-offset", "3px");
  const box = await first.boundingBox();
  if (!box) throw new Error("The first top bar link has no box.");
  // The ring is the outline width plus its offset: 6px on every side.
  const ring = 6;
  expect(box.x - ring).toBeGreaterThanOrEqual(0);
  expect(box.y - ring).toBeGreaterThanOrEqual(0);
  expect(box.x + box.width + ring).toBeLessThanOrEqual(390);
  const header = await page.locator(".site-header").boundingBox();
  expect(box.y + box.height + ring).toBeLessThanOrEqual((header?.y ?? 0) + (header?.height ?? 0));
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

test("the page says why the course has so much code", async ({ page }) => {
  await page.goto("./how-it-works/");
  await expect(page.getByRole("heading", { level: 3, name: "Why so much code?" })).toBeVisible();
  await expect(page.getByRole("main")).toContainText("We believe in awesome, trustworthy, safe and secure code.");
});
