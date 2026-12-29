"use client";

import { useCallback } from "react";
import type { Answers, QuizScore } from "@/quiz/score-quiz";
import { useProgress, useProgressStore } from "./progress-provider";
import { QuizForm, type QuizFormProps } from "./quiz-form";

/** A practice exam that records each scored attempt in progress and shows the best score so far. */
export function ExamRunner({ quizId, ...form }: Omit<QuizFormProps, "onScored"> & { quizId: string }) {
  const store = useProgressStore();
  const result = useProgress().state.quizResults.find((candidate) => candidate.quizId === quizId);
  const record = useCallback(
    (score: QuizScore, answers: Answers) => store.recordQuizResult({ quizId, score: score.score, total: score.total, answers }),
    [store, quizId],
  );
  return (
    <>
      {result ? <p className="best-so-far">Best so far: {result.bestPercent}%</p> : null}
      <QuizForm {...form} onScored={record} />
    </>
  );
}
