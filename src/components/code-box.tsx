import { renderCode } from "@/content/render-markdown";
import type { CodeLanguage } from "@/content/types";
import { CopyButton } from "./copy-button";

interface CodeBoxProps {
  readonly label: string;
  readonly code: string;
  readonly language: CodeLanguage;
  readonly output?: string;
}

/** A labeled code sample with a Copy button and, when it has one, the output it prints. */
export function CodeBox({ label, code, language, output }: CodeBoxProps) {
  return (
    <div className="code-box">
      <header>
        <span className="label">{label}</span>
        <CopyButton text={code} what={label} />
      </header>
      <pre tabIndex={0} role="group" aria-label={`${label}, code`}>
        <code dangerouslySetInnerHTML={{ __html: renderCode(code, language) }} />
      </pre>
      {output === undefined ? null : (
        <pre className="output" tabIndex={0} role="group" aria-label={`${label}, output`}>
          <span className="output-label">Output</span>
          {output}
        </pre>
      )}
    </div>
  );
}
