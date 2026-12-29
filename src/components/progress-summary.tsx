"use client";

import { useCourseIndex, useProgress } from "./progress-provider";

/** What is recorded in this browser: lessons done, and the latest and best result of each practice exam. */
export function ProgressSummary() {
  const { course } = useCourseIndex();
  const { state } = useProgress();
  const lessonCount = course.modules.reduce((count, courseModule) => count + courseModule.lessons.length, 0);
  const exams = course.modules.flatMap((courseModule) => {
    const result = state.quizResults.find((candidate) => candidate.quizId === courseModule.examId);
    return result ? [{ title: courseModule.title, result }] : [];
  });

  return (
    <>
      <p className="lead">
        {state.completedLessons.length} of {lessonCount} lessons done
      </p>
      {exams.length === 0 ? (
        <p>No practice exam taken yet.</p>
      ) : (
        <table>
          <caption className="visually-hidden">Practice exam results</caption>
          <thead>
            <tr>
              <th scope="col">Practice exam</th>
              <th scope="col">Latest</th>
              <th scope="col">Best</th>
              <th scope="col">Taken</th>
            </tr>
          </thead>
          <tbody>
            {exams.map(({ title, result }) => (
              <tr key={result.quizId}>
                <th scope="row">{title}</th>
                <td>
                  {result.score} of {result.total}
                </td>
                <td>{result.bestPercent}%</td>
                <td>
                  <time dateTime={result.completedAt}>{result.completedAt.slice(0, 10)}</time>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
