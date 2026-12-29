"use client";

import Link from "next/link";
import { useEffect, useRef } from "react";
import type { GroupScore, QuizScore } from "@/quiz/score-quiz";

export interface ExamLesson {
  readonly id: string;
  readonly title: string;
  readonly href: string;
}

interface ExamResultsProps {
  readonly score: QuizScore;
  readonly byLesson: readonly GroupScore[];
  readonly lessons: readonly ExamLesson[];
  readonly passPercent: number;
  readonly timedOut: boolean;
  readonly onRetry: () => void;
}

const STRONG_PERCENT = 85;

function verdict(percent: number, passPercent: number): string {
  if (percent >= STRONG_PERCENT) return "Strong. Do it once more, then book the exam.";
  if (percent >= passPercent) return "That's a pass, with little room to spare. Review the weak spots.";
  return "Not yet. Start with the lowest row below.";
}

/** The score, the verdict and right answers per lesson. Takes focus when it appears. */
export function ExamResults({ score, byLesson, lessons, passPercent, timedOut, onRetry }: ExamResultsProps) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    heading.current?.focus();
    heading.current?.scrollIntoView({ block: "start" });
  }, []);

  return (
    <section aria-labelledby="exam-result">
      {timedOut ? <p className="notice">Time is up. Your answers so far were scored.</p> : null}
      <p className="big-score">{score.percent}%</p>
      <h2 id="exam-result" ref={heading} tabIndex={-1}>
        {verdict(score.percent, passPercent)}
      </h2>
      <p>
        {score.score} of {score.total} right.
        {score.unanswered.length > 0 ? ` ${score.unanswered.length} left with no answer.` : ""}
      </p>
      <table>
        <caption className="visually-hidden">Right answers by lesson</caption>
        <thead>
          <tr>
            <th scope="col">Lesson</th>
            <th scope="col">Right</th>
          </tr>
        </thead>
        <tbody>
          {byLesson.map((row) => {
            const lesson = lessons.find((candidate) => candidate.id === row.groupId);
            return (
              <tr key={row.groupId}>
                <th scope="row">{lesson ? <Link href={lesson.href}>{lesson.title}</Link> : row.groupId}</th>
                <td>
                  {row.score} of {row.total}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
      <p>
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      </p>
    </section>
  );
}
