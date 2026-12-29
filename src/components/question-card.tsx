"use client";

import type { QuestionView } from "@/quiz/question-view";
import { InlineHtml } from "./rich-text";

interface QuestionCardProps {
  readonly question: QuestionView;
  readonly number: number;
  /** The chosen option's index, or null. */
  readonly selected: number | null;
  /** Show which option is right and why. */
  readonly reveal: boolean;
  /** Announce the result to screen readers when it appears. Off for the exam, which reveals every card at once. */
  readonly announce: boolean;
  readonly onSelect: (optionIndex: number) => void;
}

/** One single-choice question as a radio group. State lives in the parent. */
export function QuestionCard({ question, number, selected, reveal, announce, onSelect }: QuestionCardProps) {
  return (
    <fieldset className="question">
      <legend>
        {number}. <InlineHtml html={question.promptHtml} />
      </legend>
      {question.codeHtml === null ? null : (
        <div className="code-box">
          <pre tabIndex={0} role="group" aria-label={`Question ${number}, code`}>
            <code dangerouslySetInnerHTML={{ __html: question.codeHtml }} />
          </pre>
        </div>
      )}
      {question.options.map((option) => {
        const isChosen = selected === option.index;
        const isCorrect = option.index === question.correctIndex;
        const state = !reveal ? (isChosen ? " is-picked" : "") : isCorrect ? " is-correct" : isChosen ? " is-wrong" : "";
        const mark = !reveal ? null : isCorrect ? (isChosen ? "Your answer: correct" : "Correct answer") : isChosen ? "Your answer: not correct" : null;
        return (
          <label key={option.index} className={`option${state}${reveal ? " is-locked" : ""}`}>
            <input
              type="radio"
              name={question.id}
              value={option.index}
              checked={isChosen}
              disabled={reveal}
              onChange={() => onSelect(option.index)}
            />
            <InlineHtml className="option-text" html={option.html} />
            {mark === null ? null : <span className="mark">{mark}</span>}
          </label>
        );
      })}
      {reveal ? (
        <p className="why" role={announce ? "status" : undefined}>
          {announce ? <span className="visually-hidden">{selected === question.correctIndex ? "Correct. " : "Not correct. "}</span> : null}
          <InlineHtml html={question.explanationHtml} />
        </p>
      ) : null}
    </fieldset>
  );
}
