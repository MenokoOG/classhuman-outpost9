import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { CodeBox } from "@/components/code-box";
import { LessonMission } from "@/components/lesson-mission";
import { LessonPoints } from "@/components/lesson-points";
import { InlineHtml, Prose } from "@/components/rich-text";
import { SiteHeader } from "@/components/site-header";
import { TrackScene } from "@/components/track-scene";
import { TrackSection } from "@/components/track-section";
import { TrainerNotesProvider, TrainerNotesToggle } from "@/components/trainer-notes";
import { toCourseIndex } from "@/content/course-index";
import { getModule, loadCourse } from "@/content/load-course";
import { WithProgress } from "../../helpers/progress";

describe("CodeBox", () => {
  it("shows the label, highlighted code and the output", () => {
    const html = renderToStaticMarkup(<CodeBox label="python" code={'print("<hi>")'} language="python" output={"<hi>"} />);
    expect(html).toContain('<span class="label">python</span>');
    expect(html).toContain("hljs-");
    expect(html).toContain("&lt;hi&gt;");
    expect(html).toContain('<span class="output-label">Output</span>');
    expect(html).not.toContain("<hi>");
  });

  it("leaves out the output panel when there is no output", () => {
    expect(renderToStaticMarkup(<CodeBox label="terminal" code="ls" language="console" />)).not.toContain("output");
  });
});

describe("LessonPoints", () => {
  const points = [
    { title: "A point", objectives: ["1.1", "1.2"], blocks: [{ kind: "text" as const, markdown: "Use `x`." }, { kind: "code" as const, language: "console" as const, code: "ls" }, { kind: "code" as const, language: "text" as const, code: "a,b" }] },
  ];

  it("renders text, objectives and labeled samples", () => {
    const html = renderToStaticMarkup(<LessonPoints points={points} showObjectives />);
    expect(html).toContain("<h3>A point</h3>");
    expect(html).toContain("Exam objective 1.1, 1.2");
    expect(html).toContain("<p>Use <code>x</code>.</p>");
    expect(html).toContain('<span class="label">terminal</span>');
    expect(html).toContain('<span class="label">example</span>');
  });

  it("hides objectives for a module with no exam", () => {
    expect(renderToStaticMarkup(<LessonPoints points={points} showObjectives={false} />)).not.toContain("Exam objective");
  });
});

describe("LessonMission", () => {
  it("labels new files, replaced files, runs with typed input, and images under the base path", () => {
    const html = renderToStaticMarkup(
      <LessonMission
        steps={[
          { kind: "file", file: "boot.py", isNew: true, language: "python", code: "x = 1" },
          { kind: "file", file: "outpost/storage.py", isNew: false, language: "python", code: "y = 2" },
          { kind: "run", command: "python boot.py", stdin: "Ada\n30", output: "Welcome" },
          { kind: "run", command: "python -m outpost", output: "ok" },
          { kind: "image", alt: "Chart made by this mission", src: "/content/a.png" },
        ]}
      />,
    );
    expect(html).toContain('<span class="label">boot.py</span>');
    expect(html).toContain('<span class="label">outpost/storage.py (replace the old one)</span>');
    expect(html).toContain('<span class="label">Run it, then type: Ada, 30</span>');
    expect(html).toContain('<span class="label">Run it</span>');
    expect(html).toContain('src="/classhuman-outpost9/content/a.png"');
    expect(html).toContain('alt="Chart made by this mission"');
  });
});

describe("TrackSection", () => {
  const course = toCourseIndex(loadCourse());
  const track = (id: string, props: { alt?: boolean; linkTitle?: boolean } = {}) =>
    renderToStaticMarkup(
      <WithProgress course={course}>
        <TrackSection courseModule={getModule(id)} {...props} />
      </WithProgress>,
    );

  it("lists exam facts, the practice exam link and every lesson", () => {
    const html = track("pcep");
    for (const text of ["Landing", "Python basics", "PCEP-30-03", "35 questions", "50 minutes", "70% to pass", "Practice exam", "Wake the station", "17%"]) {
      expect(html).toContain(text);
    }
    expect(html.match(/<li><a /g)).toHaveLength(5);
    expect(html).toContain('aria-label="Landing: 0 of 5 lessons done"');
    expect(html).toContain('<span class="num" aria-hidden="true">1</span>');
  });

  it("leaves out minutes when the exam has no time limit, and the exam link when there is no exam", () => {
    expect(track("pcea", { alt: true, linkTitle: false })).not.toContain("minutes");
    const cap = track("cap");
    expect(cap).toContain("No exam");
    expect(cap).not.toContain("Practice exam");
  });
});

describe("SiteHeader, TrackScene and rich text", () => {
  it("renders crumbs and marks the last one as the current page", () => {
    const html = renderToStaticMarkup(
      <TrainerNotesProvider>
        <SiteHeader crumbs={[{ label: "Landing", href: "/modules/pcep/" }, { label: "Lesson 1", href: "/modules/pcep/lessons/pcep-1/" }]} />
      </TrainerNotesProvider>,
    );
    expect(html).toContain("Outpost 9");
    expect(html).toContain("Landing");
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
    expect(html).toContain('class="notes-off"');
    expect(html).toContain("Trainer notes: off");
    expect(html).toContain('href="/progress');
    expect(html).toMatch(/<a href="\/how-it-works\/?">How it works<\/a>/);
  });

  it("marks the Progress link as current on the progress page", () => {
    const html = renderToStaticMarkup(
      <TrainerNotesProvider>
        <SiteHeader onProgressPage />
      </TrainerNotesProvider>,
    );
    expect(html).toMatch(/<a[^>]*aria-current="page"[^>]*>Progress<\/a>/);
  });

  it("marks the How it works link as current on the explainer, and only that link", () => {
    const html = renderToStaticMarkup(
      <TrainerNotesProvider>
        <SiteHeader onHowItWorksPage />
      </TrainerNotesProvider>,
    );
    expect(html).toMatch(/<a[^>]*aria-current="page"[^>]*>How it works<\/a>/);
    expect(html.match(/aria-current="page"/g)).toHaveLength(1);
  });

  it("puts How it works ahead of Progress", () => {
    const html = renderToStaticMarkup(
      <TrainerNotesProvider>
        <SiteHeader />
      </TrainerNotesProvider>,
    );
    expect(html.indexOf(">How it works<")).toBeGreaterThan(-1);
    expect(html.indexOf(">How it works<")).toBeLessThan(html.indexOf(">Progress<"));
  });

  it("refuses a toggle with no provider", () => {
    expect(() => renderToStaticMarkup(<TrainerNotesToggle />)).toThrow(/TrainerNotesProvider/);
  });

  it("hides the scene from assistive technology", () => {
    const html = renderToStaticMarkup(<TrackScene trackId="pcad" variant={1} />);
    expect(html).toContain('aria-hidden="true"');
    expect(html).toContain("<rect");
  });

  it("injects prepared HTML", () => {
    expect(renderToStaticMarkup(<Prose html="<p>a</p>" className="lead" />)).toBe('<div class="lead"><p>a</p></div>');
    expect(renderToStaticMarkup(<InlineHtml html="<code>a</code>" />)).toBe("<span><code>a</code></span>");
  });
});
