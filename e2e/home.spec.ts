import { expect, test } from "@playwright/test";

test("the home route renders under the base path", async ({ page }) => {
  const response = await page.goto("./");
  expect(response?.status()).toBe(200);
  await expect(page.getByRole("heading", { level: 1, name: "Outpost 9" })).toBeVisible();
});

test("assets load from the base path with no failed requests", async ({ page }) => {
  const failures: string[] = [];
  page.on("requestfailed", (request) => failures.push(request.url()));
  page.on("response", (response) => {
    if (response.status() >= 400) failures.push(`${response.status()} ${response.url()}`);
  });
  await page.goto("./", { waitUntil: "networkidle" });
  expect(failures).toEqual([]);
});

test("an unknown path returns the 404 page", async ({ page }) => {
  const response = await page.goto("./no-such-page/");
  expect(response?.status()).toBe(404);
});
