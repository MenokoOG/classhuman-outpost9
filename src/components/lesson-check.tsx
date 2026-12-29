"use client";

import { useState } from "react";
import type { QuestionView } from "@/quiz/question-view";
import type { Answers } from "@/quiz/score-quiz";
import { QuestionCard } from "./question-card";

/** "Check yourself": each question shows the right answer and the reason as soon as it is answered. Nothing is recorded. */
export function LessonCheck({ questions }: { questions: readonly QuestionView[] }) {
  const [answers, setAnswers] = useState<Answers>({});
  return (
    <>
      {questions.map((question, index) => {
        const selected = answers[question.id] ?? null;
        return (
          <QuestionCard
            key={question.id}
            question={question}
            number={index + 1}
            selected={selected}
            reveal={selected !== null}
            announce
            onSelect={(optionIndex) => setAnswers((current) => (question.id in current ? current : { ...current, [question.id]: optionIndex }))}
          />
        );
      })}
    </>
  );
}
