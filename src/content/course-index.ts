import { examQuizId, questionId, type CourseIndex } from "@/progress/course-index";
import { ContentError } from "./content-errors";
import type { Course } from "./types";

/**
 * Build time only. The small index the progress units use in the browser.
 *
 * @throws ContentError when a question ID is not `<lessonId>-q<n>`, because progress relies on that rule.
 */
export function toCourseIndex(course: Course): CourseIndex {
  return {
    id: course.id,
    version: course.version,
    modules: course.modules.map((courseModule) => ({
      id: courseModule.id,
      title: courseModule.title,
      examId: courseModule.exam === null ? null : examQuizId(courseModule.id),
      lessons: courseModule.lessons.map((lesson) => {
        const questions = courseModule.quizzes.find((quiz) => quiz.lessonId === lesson.id)?.questions ?? [];
        questions.forEach((question, position) => {
          if (question.id !== questionId(lesson.id, position + 1)) {
            throw new ContentError(`quiz of ${lesson.id}`, question.id, `expected the ID ${questionId(lesson.id, position + 1)}`);
          }
        });
        return { id: lesson.id, title: lesson.title, optionCounts: questions.map((question) => question.options.length) };
      }),
    })),
  };
}
