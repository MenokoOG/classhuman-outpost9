"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { formatClock } from "@/quiz/exam-time";
import type { QuestionView } from "@/quiz/question-view";
import { scoreByGroup, scoreQuiz, type Answers, type QuizScore } from "@/quiz/score-quiz";
import { shuffle } from "@/quiz/shuffle";
import { ExamResults, type ExamLesson } from "./exam-results";
import { QuestionCard } from "./question-card";

export interface QuizFormProps {
  readonly questions: readonly QuestionView[];
  readonly lessons: readonly ExamLesson[];
  /** Minutes on the practice clock, worked out at build time from the real exam's pace. */
  readonly minutes: number;
  readonly passPercent: number;
  /** Called once per attempt, when it is scored. */
  readonly onScored?: (score: QuizScore, answers: Answers) => void;
}

type Phase = "ready" | "running" | "done";

const scorable = (questions: readonly QuestionView[]) =>
  questions.map((question) => ({ id: question.id, correctIndex: question.correctIndex, groupId: question.lessonId }));

/**
 * The practice exam. Questions and options are reshuffled at each start.
 * Answers can change until "Finish and score". The clock is optional.
 */
export function QuizForm({ questions, lessons, minutes, passPercent, onScored }: QuizFormProps) {
  const [phase, setPhase] = useState<Phase>("ready");
  const [useClock, setUseClock] = useState(true);
  const [pool, setPool] = useState<readonly QuestionView[]>(questions);
  const [answers, setAnswers] = useState<Answers>({});
  const [secondsLeft, setSecondsLeft] = useState(minutes * 60);
  const [timedOut, setTimedOut] = useState(false);
  const deadline = useRef(0);
  /** The answers as of the last choice, for the finish that the clock triggers. */
  const latestAnswers = useRef<Answers>({});
  const scored = useRef(false);
  const firstQuestion = useRef<HTMLDivElement>(null);

  const start = (): void => {
    setPool(shuffle(questions, Math.random).map((question) => ({ ...question, options: shuffle(question.options, Math.random) })));
    setAnswers({});
    latestAnswers.current = {};
    scored.current = false;
    setTimedOut(false);
    setSecondsLeft(minutes * 60);
    deadline.current = Date.now() + minutes * 60_000;
    setPhase("running");
  };

  const finish = useCallback((): void => {
    setPhase("done");
    if (scored.current) return;
    scored.current = true;
    onScored?.(scoreQuiz(scorable(questions), latestAnswers.current), latestAnswers.current);
  }, [onScored, questions]);

  const choose = (questionId: string, optionIndex: number): void => {
    latestAnswers.current = { ...latestAnswers.current, [questionId]: optionIndex };
    setAnswers(latestAnswers.current);
  };

  // Start and Try again remove the button that was pressed. Put focus where the reader goes on, so it is never lost.
  const startButton = useRef<HTMLButtonElement>(null);
  const hasMoved = useRef(false);
  useEffect(() => {
    if (phase === "running") {
      hasMoved.current = true;
      firstQuestion.current?.focus();
      firstQuestion.current?.scrollIntoView({ block: "start" });
    } else if (phase === "ready" && hasMoved.current) {
      startButton.current?.focus();
    }
  }, [phase]);

  useEffect(() => {
    if (phase !== "running" || !useClock) return;
    const timer = setInterval(() => {
      const left = Math.max(0, Math.round((deadline.current - Date.now()) / 1000));
      setSecondsLeft(left);
      if (left === 0) {
        setTimedOut(true);
        finish();
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [phase, useClock, finish]);

  if (phase === "ready") {
    return (
      <div className="stack">
        <label className="exam-option">
          <input type="checkbox" checked={!useClock} onChange={(event) => setUseClock(!event.target.checked)} />
          Run without the clock
        </label>
        <p>
          <button type="button" ref={startButton} onClick={start}>
            {useClock ? "Start the clock" : "Start"}
          </button>
        </p>
      </div>
    );
  }

  const answered = Object.keys(answers).length;
  const done = phase === "done";

  return (
    <div className="stack exam-body" ref={firstQuestion} tabIndex={-1}>
      {done ? (
        <ExamResults
          score={scoreQuiz(scorable(pool), answers)}
          byLesson={scoreByGroup(scorable(questions), answers)}
          lessons={lessons}
          passPercent={passPercent}
          timedOut={timedOut}
          onRetry={() => setPhase("ready")}
        />
      ) : (
        <p className="exam-clock" role="timer" aria-live="off">
          {useClock ? `${formatClock(secondsLeft)} left, ` : ""}
          {answered} of {pool.length} answered
        </p>
      )}
      {pool.map((question, index) => (
        <QuestionCard
          key={question.id}
          question={question}
          number={index + 1}
          selected={answers[question.id] ?? null}
          reveal={done}
          announce={false}
          onSelect={(optionIndex) => choose(question.id, optionIndex)}
        />
      ))}
      {done ? null : (
        <p>
          <button type="button" onClick={finish}>
            Finish and score
          </button>
        </p>
      )}
    </div>
  );
}
