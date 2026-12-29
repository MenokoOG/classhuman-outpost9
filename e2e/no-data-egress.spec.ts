import { expect, test, type Request } from "@playwright/test";
import { chooseFile, downloadProgress, makeProgress, savedProgress, STORAGE_KEY } from "./progress";

test.use({ serviceWorkers: "allow" });

const FILE_MARKER = "MARKER-7f3a9c-file";
const TITLE_MARKER = "MARKER-7f3a9c-title";

/**
 * AT-5.1, SC5. Every request of the progress, rejection and offline flows is
 * recorded, service worker requests included. Each must be a GET or a HEAD
 * to the site's own origin with no body, and none may carry student data.
 * The HEAD requests come from the page router, which checks a page before it
 * moves there.
 */
test("no request carries student data (AT-5.1, SC5)", async ({ page, context }) => {
  const origin = new URL(test.info().project.use.baseURL ?? "").origin;
  const requests: Request[] = [];
  context.on("request", (request) => requests.push(request));
  const sockets: string[] = [];
  page.on("websocket", (socket) => sockets.push(socket.url()));

  await test.step("SC2 flow: progress, export, clear, import", async () => {
    await page.goto("./");
    await expect(page.getByText("Ready to use offline.")).toBeVisible({ timeout: 30_000 });
    await makeProgress(page, 3);
    const file = await downloadProgress(page);
    await page.evaluate(() => window.localStorage.clear());
    await page.reload();
    // The title after a lesson ID is free text the parser ignores, so it can carry a marker.
    await chooseFile(page, `${FILE_MARKER}.md`, file.text.replace(/^(- pcep-1: ).*$/m, `$1${TITLE_MARKER}`));
    await page.getByRole("button", { name: "Replace my progress" }).click();
    await expect(page.getByText("Progress restored from the file.")).toBeVisible();
  });

  await test.step("SC3 flow: a rejected file", async () => {
    await chooseFile(page, `${FILE_MARKER}-bad.md`, `${TITLE_MARKER} is not a progress file`);
    await expect(page.locator(".import-panel").getByRole("alert")).toBeVisible();
  });

  const saved = (await savedProgress(page)) as { quizResults: { completedAt: string; answers: Record<string, number> }[] };
  const result = saved.quizResults[0];
  if (!result) throw new Error("no saved result");
  const raw = await page.evaluate((key) => window.localStorage.getItem(key) ?? "", STORAGE_KEY);

  await test.step("SC4 flow: offline reload, a lesson and a quiz", async () => {
    await context.setOffline(true);
    await page.reload();
    await page.goto("./modules/pcep/lessons/pcep-2/");
    await page.goto("./modules/pcep/quizzes/exam/");
    await expect(page.getByText(/^Best so far: /)).toBeVisible();
    await context.setOffline(false);
    await page.goto("./");
  });

  expect(requests.length).toBeGreaterThan(50);
  expect(sockets).toEqual([]);
  const markers = [
    FILE_MARKER,
    TITLE_MARKER,
    result.completedAt,
    encodeURIComponent(result.completedAt),
    raw,
    encodeURIComponent(raw),
    JSON.stringify(result.answers),
    "completedLessons",
    "quizResults",
    "sha256:",
  ];
  const problems: string[] = [];
  for (const request of requests) {
    const url = request.url();
    if (!["GET", "HEAD"].includes(request.method())) problems.push(`${request.method()} ${url}`);
    if (new URL(url).origin !== origin) problems.push(`other origin: ${url}`);
    if (request.postData() !== null) problems.push(`has a body: ${url}`);
    const sent = `${url}\n${JSON.stringify(await request.allHeaders())}`;
    for (const marker of markers) {
      if (sent.includes(marker)) problems.push(`"${marker.slice(0, 30)}" in a request to ${url}`);
    }
    if (/[?&](?!_rsc=)[^=&]+=/.test(new URL(url).search)) problems.push(`unexpected query: ${url}`);
  }
  expect(problems).toEqual([]);
  // The site sets no cookie, so no request can carry one.
  expect(await context.cookies()).toEqual([]);
});
