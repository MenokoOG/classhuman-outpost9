import { expect, test } from "@playwright/test";
import { course, lessons } from "./course";

test("the home route renders under the base path", async ({ page }) => {
  const response = await page.goto("./");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Outpost 9" })).toBeVisible();
});

test("the home page lists every track and lesson and starts at the first lesson", async ({ page }) => {
  await page.goto("./");
  for (const courseModule of course.modules) {
    await expect(page.getByRole("heading", { level: 2, name: courseModule.title, exact: true })).toBeVisible();
  }
  await expect(page.locator(".chips a")).toHaveCount(lessons.length);
  await expect(page.getByRole("link", { name: "Practice exam" })).toHaveCount(course.modules.filter((courseModule) => courseModule.exam).length);
  await expect(page.getByText("Press Try it")).toHaveCount(0);
  await page.getByRole("link", { name: `Start: ${lessons[0]?.title}` }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(lessons[0]?.title ?? "");
});

test("every module page lists its lessons", async ({ page }) => {
  for (const courseModule of course.modules) {
    await page.goto(`./modules/${courseModule.id}/`);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(courseModule.title);
    await expect(page.locator(".chips a")).toHaveCount(courseModule.lessons.length);
  }
});

test("pages load every asset from the site's own origin with no failed requests", async ({ page }) => {
  const problems: string[] = [];
  const origin = new URL(test.info().project.use.baseURL ?? "").origin;
  page.on("request", (request) => {
    if (new URL(request.url()).origin !== origin) problems.push(`other origin: ${request.url()}`);
  });
  page.on("requestfailed", (request) => problems.push(`failed: ${request.url()}`));
  page.on("response", (response) => {
    if (response.status() >= 400) problems.push(`${response.status()} ${response.url()}`);
  });
  for (const path of ["./", "./modules/pcep/", "./modules/pcad/lessons/pcad-5/", "./modules/pcep/quizzes/exam/"]) {
    await page.goto(path, { waitUntil: "networkidle" });
  }
  expect(problems).toEqual([]);
});

test("an unknown path returns the 404 page", async ({ page }) => {
  const response = await page.goto("./no-such-page/");
  expect(response?.status()).toBe(404);
  await expect(page.getByRole("heading", { level: 1, name: "Page not found" })).toBeVisible();
});
