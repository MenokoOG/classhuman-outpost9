import { expect, test, type Page } from "@playwright/test";
import { course } from "./course";

const pcep = course.modules.find((courseModule) => courseModule.id === "pcep");
if (!pcep?.exam) throw new Error("content has no pcep module with an exam");
const questions = pcep.quizzes.flatMap((quiz) => quiz.questions);

const option = (page: Page, questionId: string, index: number) => page.locator(`input[name="${questionId}"][value="${index}"]`);

test("a lesson check shows the answer and the reason, then locks the question", async ({ page }) => {
  await page.goto("./modules/pcep/lessons/pcep-1/");
  const question = questions[0];
  if (!question) throw new Error("no first question");
  const card = page.locator("fieldset.question").first();
  await expect(card.locator(".why")).toHaveCount(0);

  const wrong = (question.correctIndex + 1) % question.options.length;
  await option(page, question.id, wrong).check();
  await expect(card.getByText("Your answer: not correct")).toBeVisible();
  await expect(card.getByText("Correct answer", { exact: true })).toBeVisible();
  await expect(card.locator(".why")).toBeVisible();
  await expect(option(page, question.id, question.correctIndex)).toBeDisabled();
  await expect(option(page, question.id, wrong)).toBeChecked();
});

test("a practice exam with every answer right scores 100%", async ({ page }) => {
  await page.goto("./modules/pcep/quizzes/exam/");
  await expect(page.getByText(`${questions.length} original questions in 44 minutes.`)).toBeVisible();
  await page.getByRole("checkbox", { name: "Run without the clock" }).check();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  await expect(page.locator("fieldset.question")).toHaveCount(questions.length);
  await expect(page.getByRole("timer")).toHaveText(`0 of ${questions.length} answered`);
  for (const question of questions) await option(page, question.id, question.correctIndex).check();
  await expect(page.getByRole("timer")).toHaveText(`${questions.length} of ${questions.length} answered`);
  await page.getByRole("button", { name: "Finish and score" }).click();

  await expect(page.locator(".big-score")).toHaveText("100%");
  await expect(page.getByRole("heading", { name: "Strong. Do it once more, then book the exam." })).toBeFocused();
  await expect(page.getByRole("row")).toHaveCount(pcep.lessons.length + 1);
  await expect(page.getByText("Your answer: correct")).toHaveCount(questions.length);
});

test("a partial exam scores what was answered and lets answers change before the finish", async ({ page }) => {
  await page.goto("./modules/pcep/quizzes/exam/");
  await page.getByRole("checkbox", { name: "Run without the clock" }).check();
  await page.getByRole("button", { name: "Start", exact: true }).click();
  const [first, second] = questions;
  if (!first || !second) throw new Error("need two questions");
  await option(page, first.id, (first.correctIndex + 1) % 4).check();
  await option(page, first.id, first.correctIndex).check();
  await option(page, second.id, (second.correctIndex + 1) % 4).check();
  await page.getByRole("button", { name: "Finish and score" }).click();

  await expect(page.locator(".big-score")).toHaveText(`${Math.round(100 / questions.length)}%`);
  await expect(page.getByRole("heading", { name: "Not yet. Start with the lowest row below." })).toBeVisible();
  await expect(page.getByText(`1 of ${questions.length} right. ${questions.length - 2} left with no answer.`)).toBeVisible();

  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("checkbox", { name: "Run without the clock" })).toBeChecked();
  await expect(page.getByRole("button", { name: "Start", exact: true })).toBeVisible();
});

test("the exam clock counts down and scores the exam when time runs out", async ({ page }) => {
  await page.clock.install();
  await page.goto("./modules/pcep/quizzes/exam/");
  await page.getByRole("button", { name: "Start the clock" }).click();
  await expect(page.getByRole("timer")).toContainText("44:00 left");
  await page.clock.runFor(61_000);
  await expect(page.getByRole("timer")).toContainText(/42:5\d left/);
  await page.clock.runFor(44 * 60_000);
  await expect(page.getByText("Time is up. Your answers so far were scored.")).toBeVisible();
  await expect(page.locator(".big-score")).toHaveText("0%");
});

test("the exam clock sticks under the top bar, or at the top where the bar scrolls away", async ({ page }) => {
  await page.goto("./modules/pcep/quizzes/exam/");
  await page.getByRole("button", { name: "Start the clock" }).click();
  const clock = page.getByRole("timer");
  await page.setViewportSize({ width: 390, height: 844 });
  await expect(clock).toHaveCSS("top", "100px");
  await page.setViewportSize({ width: 667, height: 375 });
  await expect(clock).toHaveCSS("top", "0px");
});
