import AxeBuilder from "@axe-core/playwright";
import { expect, test, type Page } from "@playwright/test";
import { chooseFile, downloadProgress, makeProgress, pcepQuestions } from "./progress";

const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];

/** Run axe on the page as it is now and fail with a readable list of violations. */
async function expectNoViolations(page: Page, where: string): Promise<void> {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map((violation) => `${violation.id} (${violation.impact}): ${violation.nodes.map((node) => node.target.join(" ")).join(" | ")}`);
  expect(summary, where).toEqual([]);
}

const ROUTES: readonly (readonly [string, string])[] = [
  ["home", "./"],
  ["module", "./modules/pcat/"],
  ["module with no exam", "./modules/cap/"],
  ["lesson", "./modules/pcep/lessons/pcep-1/"],
  ["lesson with a chart", "./modules/pcad/lessons/pcad-5/"],
  ["practice exam", "./modules/pcea/quizzes/exam/"],
  ["progress", "./progress/"],
  ["how it works", "./how-it-works/"],
  ["offline", "./offline/"],
  ["not found", "./no-such-page/"],
];

for (const scheme of ["light", "dark"] as const) {
  test.describe(`${scheme} colors`, () => {
    test.use({ colorScheme: scheme });

    for (const [name, path] of ROUTES) {
      test(`${name} page has no WCAG 2.2 AA violations (AT-1.7)`, async ({ page }) => {
        await page.goto(path);
        await expectNoViolations(page, `${name}, ${scheme}`);
      });
    }

    test("every track's lesson page and exam page pass in their own palette", async ({ page }) => {
      test.setTimeout(180_000);
      for (const track of ["pcap", "pcat", "pcea", "pcad", "pcei", "pcpp1", "pcpp2", "cap"]) {
        for (const lesson of [1, 2]) {
          await page.goto(`./modules/${track}/lessons/${track}-${lesson}/`);
          await expectNoViolations(page, `${track}-${lesson}, ${scheme}`);
        }
        if (track !== "cap") {
          await page.goto(`./modules/${track}/quizzes/exam/`);
          await expectNoViolations(page, `${track} exam, ${scheme}`);
        }
      }
    });

    test("pages with state pass: notes on, answered questions, a scored exam, saved progress", async ({ page }) => {
      test.setTimeout(120_000);
      await page.goto("./modules/pcep/lessons/pcep-1/");
      await page.getByRole("button", { name: "Trainer notes: off" }).click();
      const first = pcepQuestions[0];
      const second = pcepQuestions[1];
      if (!first || !second) throw new Error("need two questions");
      await page.locator(`input[name="${first.id}"][value="${first.correctIndex}"]`).check();
      await page.locator(`input[name="${second.id}"][value="${(second.correctIndex + 1) % 4}"]`).check();
      await expectNoViolations(page, "lesson with state");

      await makeProgress(page, 2);
      await expectNoViolations(page, "scored exam");
      await page.getByRole("button", { name: "Try again" }).click();
      await page.getByRole("button", { name: "Start", exact: true }).click();
      await expectNoViolations(page, "running exam");

      await page.goto("./");
      await expectNoViolations(page, "home with progress");
      const file = await downloadProgress(page);
      await chooseFile(page, "good.md", file.text);
      await expect(page.getByRole("heading", { name: "Replace the progress in this browser?" })).toBeVisible();
      await expectNoViolations(page, "import confirm");
      await chooseFile(page, "bad.md", "not a progress file");
      await expect(page.locator(".import-panel").getByRole("alert")).toBeVisible();
      await expectNoViolations(page, "import rejected");
      await page.getByRole("button", { name: "Reset progress" }).click();
      await expectNoViolations(page, "reset confirm");
    });

    test("the storage banner passes", async ({ page }) => {
      await page.addInitScript(() => {
        Storage.prototype.setItem = () => {
          throw new DOMException("full", "QuotaExceededError");
        };
      });
      await page.goto("./modules/pcep/lessons/pcep-1/");
      await page.getByRole("button", { name: "Mark lesson done" }).click();
      await expect(page.locator(".storage-banner")).toContainText("storage is full");
      await expectNoViolations(page, "storage banner");
    });
  });
}

test("a practice exam can be taken with the keyboard alone (AT-1.7)", async ({ page }) => {
  await page.goto("./modules/pcep/quizzes/exam/");
  const press = (key: string) => page.keyboard.press(key);

  await press("Tab");
  await expect(page.getByRole("link", { name: "Skip to the content" })).toBeFocused();
  await press("Enter");
  // Walk forward to the clock option. Every stop on the way must show a focus ring.
  for (let stop = 0; stop < 12; stop += 1) {
    await press("Tab");
    const focused = page.locator(":focus");
    expect(await focused.evaluate((element) => getComputedStyle(element).outlineStyle !== "none" && parseFloat(getComputedStyle(element).outlineWidth) >= 2)).toBe(true);
    if ((await focused.getAttribute("type")) === "checkbox") break;
  }
  await expect(page.getByRole("checkbox", { name: "Run without the clock" })).toBeFocused();
  await press("Space");
  await press("Tab");
  await expect(page.getByRole("button", { name: "Start", exact: true })).toBeFocused();
  await press("Enter");
  await expect(page.locator("fieldset.question")).toHaveCount(pcepQuestions.length);

  // Starting the exam moves focus to the questions. Each question's options are one tab stop, after its code sample
  // when it has one. Arrow keys move inside the options, and Space picks the focused one.
  await expect(page.locator(".exam-body")).toBeFocused();
  for (let question = 0; question < pcepQuestions.length; question += 1) {
    await press("Tab");
    if ((await page.locator(":focus").evaluate((element) => element.tagName)) === "PRE") await press("Tab");
    const focused = page.locator(":focus");
    await expect(focused).toHaveAttribute("type", "radio");
    const id = await focused.getAttribute("name");
    const wanted = String(pcepQuestions.find((candidate) => candidate.id === id)?.correctIndex);
    await press("Space");
    for (let move = 0; move < 4 && (await page.locator(":focus").getAttribute("value")) !== wanted; move += 1) await press("ArrowDown");
    await expect(page.locator(`input[name="${id}"][value="${wanted}"]`)).toBeChecked();
  }
  await expect(page.getByRole("timer")).toHaveText(`${pcepQuestions.length} of ${pcepQuestions.length} answered`);
  await press("Tab");
  await expect(page.getByRole("button", { name: "Finish and score" })).toBeFocused();
  await press("Enter");

  await expect(page.locator(".big-score")).toHaveText("100%");
  await expect(page.getByRole("heading", { name: "Strong. Do it once more, then book the exam." })).toBeFocused();
  // No trap: focus can leave the results and reach Try again.
  for (let stop = 0; stop < 20 && !(await page.getByRole("button", { name: "Try again" }).evaluate((element) => element === document.activeElement)); stop += 1) await press("Tab");
  await expect(page.getByRole("button", { name: "Try again" })).toBeFocused();
});
