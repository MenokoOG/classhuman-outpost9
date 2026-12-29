import { renderText } from "@/content/render-markdown";
import type { CodeBlock, Point } from "@/content/types";
import { CodeBox } from "./code-box";
import { Prose } from "./rich-text";

const LABELS = { python: "python", console: "terminal", text: "example" } as const;

/** "What you need to know": each point with its exam objectives, text and samples. */
export function LessonPoints({ points, showObjectives }: { points: readonly Point[]; showObjectives: boolean }) {
  return (
    <>
      {points.map((point) => {
        const text = point.blocks.filter((block) => block.kind === "text");
        const code = point.blocks.filter((block): block is CodeBlock => block.kind === "code");
        return (
          <article className="point" key={point.title}>
            <h3>{point.title}</h3>
            {showObjectives && point.objectives.length > 0 ? (
              <p className="objectives">Exam objective {point.objectives.join(", ")}</p>
            ) : null}
            <div className="point-text">
              {text.map((block, index) => (
                <Prose key={index} html={renderText(block.markdown)} />
              ))}
            </div>
            <div className="point-code">
              {code.map((block, index) => (
                <CodeBox key={index} label={block.label ?? LABELS[block.language]} code={block.code} language={block.language} output={block.output} />
              ))}
            </div>
          </article>
        );
      })}
    </>
  );
}
