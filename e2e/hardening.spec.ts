import { expect, test, type Page } from "@playwright/test";
import { chooseFile, downloadProgress, makeProgress } from "./progress";

const PATHS = ["./", "./modules/pcep/", "./modules/pcep/lessons/pcep-1/", "./modules/pcep/quizzes/exam/", "./progress/", "./how-it-works/", "./offline/", "./no-such-page/"];

/** Collect Content Security Policy violations from every document the page loads. */
async function watchPolicy(page: Page): Promise<() => Promise<string[]>> {
  const fromConsole: string[] = [];
  page.on("console", (message) => {
    if (/Content Security Policy|Content-Security-Policy/i.test(message.text())) fromConsole.push(message.text());
  });
  await page.addInitScript(() => {
    const seen: string[] = [];
    (window as unknown as { __violations: string[] }).__violations = seen;
    document.addEventListener("securitypolicyviolation", (event) => seen.push(`${event.violatedDirective} ${event.blockedURI}`));
  });
  return async () => [...fromConsole, ...(await page.evaluate(() => (window as unknown as { __violations: string[] }).__violations))];
}

test("every page carries the policy ahead of its scripts, with no unsafe-inline or unsafe-eval", async ({ request }) => {
  for (const path of PATHS) {
    const html = await (await request.get(path)).text();
    const policy = /<meta http-equiv="Content-Security-Policy" content="([^"]+)"\/>/.exec(html)?.[1] ?? "";
    expect(policy, path).toContain("default-src 'self'");
    expect(policy, path).toMatch(/script-src 'self'( 'sha256-[A-Za-z0-9+/]{43}=')+;/);
    for (const directive of ["style-src 'self'", "connect-src 'self'", "object-src 'none'", "base-uri 'self'", "form-action 'none'"]) {
      expect(policy, path).toContain(directive);
    }
    expect(policy, path).not.toMatch(/unsafe-inline|unsafe-eval|\*|https?:|data:|blob:/);
    expect(html.indexOf("Content-Security-Policy"), path).toBeLessThan(html.indexOf("<script"));
    expect(html.indexOf('<meta charSet="utf-8"/>'), path).toBeLessThan(200);
  }
});

test("the site runs under its policy with no violation, across pages and features", async ({ page }) => {
  const violations = await watchPolicy(page);
  for (const path of PATHS) {
    await page.goto(path, { waitUntil: "networkidle" });
    expect(await violations(), path).toEqual([]);
  }
  await page.goto("./");
  await page.getByRole("link", { name: /^Start: / }).click();
  await expect(page.getByRole("heading", { level: 2, name: "The big idea" })).toBeVisible();
  await page.getByRole("button", { name: "Trainer notes: off" }).click();
  await page.getByRole("button", { name: "Copy" }).first().click();
  await makeProgress(page, 1);
  const file = await downloadProgress(page);
  await chooseFile(page, "good.md", file.text);
  await page.getByRole("button", { name: "Replace my progress" }).click();
  await expect(page.getByText("Progress restored from the file.")).toBeVisible();
  expect(await violations()).toEqual([]);
});

test("the policy blocks an injected inline script, an inline handler, eval and a request to another origin", async ({ page }) => {
  const violations = await watchPolicy(page);
  await page.goto("./");
  const outcome = await page.evaluate(async () => {
    const flags = window as unknown as { __ranInline?: boolean; __ranHandler?: boolean };
    const script = document.createElement("script");
    script.textContent = "window.__ranInline = true";
    document.body.append(script);
    const holder = document.createElement("div");
    holder.innerHTML = '<img src="/classhuman-outpost9/missing.png" onerror="window.__ranHandler = true">';
    document.body.append(holder);
    // Run eval from a timer, in the page's own call stack. Code that the test tool runs directly is let through by the browser.
    const evalWorked = await new Promise<boolean>((resolve) => {
      setTimeout(() => {
        try {
          // The one eval in the repo: this test checks that the browser refuses it.
          // eslint-disable-next-line no-eval
          resolve((0, eval)("1 + 1") === 2);
        } catch {
          resolve(false);
        }
      }, 0);
    });
    const fetchWorked = await fetch("https://example.com/collect?x=1").then(() => true, () => false);
    await new Promise((resolve) => setTimeout(resolve, 300));
    return { inline: flags.__ranInline === true, handler: flags.__ranHandler === true, evalWorked, fetchWorked };
  });
  expect(outcome).toEqual({ inline: false, handler: false, evalWorked: false, fetchWorked: false });
  const seen = (await violations()).join("\n");
  expect(seen).toContain("script-src");
  expect(seen).toContain("connect-src");
});
