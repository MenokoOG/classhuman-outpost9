import { expect, test } from "@playwright/test";
import { course, firstParagraph, lessons } from "./course";

// AT-1.2: each lesson route renders its title and body from the content files.
for (const courseModule of course.modules) {
  test(`every lesson in ${courseModule.id} renders its title, body, mission and quiz`, async ({ page }) => {
    for (const lesson of courseModule.lessons) {
      const response = await page.goto(`./modules/${courseModule.id}/lessons/${lesson.id}/`);
      expect(response?.status(), lesson.id).toBe(200);
      await expect(page.getByRole("heading", { level: 1 }), lesson.id).toHaveText(lesson.title);
      await expect(page.locator("section[aria-labelledby=idea] p").first(), lesson.id).toHaveText(firstParagraph(lesson.idea));
      await expect(page.locator("article.point"), lesson.id).toHaveCount(lesson.points.length);
      await expect(page.locator("section[aria-labelledby=mission] .code-box, section[aria-labelledby=mission] img"), lesson.id).toHaveCount(lesson.mission.length);
      const quiz = courseModule.quizzes.find((candidate) => candidate.lessonId === lesson.id);
      await expect(page.locator("fieldset.question"), lesson.id).toHaveCount(quiz?.questions.length ?? -1);
    }
  });
}

test("a lesson shows objectives, samples with output, and no way to run code", async ({ page }) => {
  await page.goto("./modules/pcep/lessons/pcep-1/");
  await expect(page.getByText("Exam objective 1.1.1", { exact: true })).toBeVisible();
  const sample = page.locator("article.point .code-box").first();
  await expect(sample.locator("pre code")).toContainText('print("Line one runs.")');
  await expect(sample.locator("pre.output")).toContainText("Runtime error: division by zero");
  await expect(page.getByRole("button", { name: /try it/i })).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Run", exact: true })).toHaveCount(0);
  await expect(page.locator("textarea")).toHaveCount(0);
});

test("a module with no exam shows no objectives and no exam link", async ({ page }) => {
  await page.goto("./modules/cap/lessons/cap-2/");
  await expect(page.getByText(/^Exam objective/)).toHaveCount(0);
  await expect(page.getByRole("link", { name: /^Next:/ })).toHaveCount(0);
  await page.goto("./modules/cap/");
  await expect(page.getByRole("link", { name: "Practice exam" })).toHaveCount(0);
});

test("mission charts load", async ({ page }) => {
  await page.goto("./modules/pcad/lessons/pcad-5/");
  const chart = page.getByRole("img", { name: "Chart made by this mission" });
  await chart.scrollIntoViewIfNeeded();
  await expect.poll(() => chart.evaluate((image: HTMLImageElement) => image.complete && image.naturalWidth)).toBeGreaterThan(100);
});

test("trainer notes stay hidden until the switch is on, and stay on across lessons", async ({ page }) => {
  await page.goto("./modules/pcep/lessons/pcep-1/");
  const notes = page.getByRole("heading", { name: "Trainer notes" });
  await expect(notes).toBeHidden();
  await page.getByRole("button", { name: "Trainer notes: off" }).click();
  await expect(notes).toBeVisible();
  await page.getByRole("link", { name: /^Next:/ }).click();
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(lessons[1]?.title ?? "");
  await expect(page.getByRole("button", { name: "Trainer notes: on" })).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByRole("heading", { name: "Trainer notes" })).toBeVisible();
});

test("Back and Next walk the course, and the last lesson of a track leads to its exam", async ({ page }) => {
  await page.goto("./modules/pcep/lessons/pcep-5/");
  await page.getByRole("link", { name: "Next: Practice exam" }).click();
  await expect(page).toHaveURL(/\/modules\/pcep\/quizzes\/exam\/$/);
  await page.goto("./modules/pcap/lessons/pcap-1/");
  await page.getByRole("link", { name: /^Back:/ }).click();
  await expect(page).toHaveURL(/\/modules\/pcep\/lessons\/pcep-5\/$/);
});
