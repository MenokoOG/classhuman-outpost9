import type { MissionStep } from "@/content/types";
import { withBasePath } from "@/lib/site-config";
import { CodeBox } from "./code-box";

/** "Mission": the files to write and the commands to run on the student's own computer. */
export function LessonMission({ steps }: { steps: readonly MissionStep[] }) {
  return (
    <>
      {steps.map((step, index) => {
        if (step.kind === "file") {
          const label = step.isNew ? step.file : `${step.file} (replace the old one)`;
          return <CodeBox key={index} label={label} code={step.code} language={step.language} />;
        }
        if (step.kind === "image") {
          // A plain img: the export has no image optimizer, and the chart is already sized.
          // eslint-disable-next-line @next/next/no-img-element
          return <img key={index} src={withBasePath(step.src)} alt={step.alt} loading="lazy" />;
        }
        const label = step.stdin === undefined ? "Run it" : `Run it, then type: ${step.stdin.split("\n").join(", ")}`;
        return <CodeBox key={index} label={label} code={step.command} language="console" output={step.output} />;
      })}
    </>
  );
}
