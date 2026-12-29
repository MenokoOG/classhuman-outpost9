import type { QuestionView } from "@/quiz/question-view";
import { seededRandom, shuffle } from "@/quiz/shuffle";
import { renderCode, renderInline } from "./render-markdown";
import type { Quiz } from "./types";

/**
 * Build time only. Prepare a quiz for the browser: render its text to HTML
 * and put the options in a stable, shuffled order seeded by the question ID.
 */
export function toQuestionViews(quiz: Quiz): QuestionView[] {
  return quiz.questions.map((question) => ({
    id: question.id,
    lessonId: quiz.lessonId,
    promptHtml: renderInline(question.prompt),
    codeHtml: question.code === undefined ? null : renderCode(question.code, "python"),
    options: shuffle(
      question.options.map((option, index) => ({ index, html: renderInline(option) })),
      seededRandom(question.id),
    ),
    correctIndex: question.correctIndex,
    explanationHtml: renderInline(question.explanation),
  }));
}
