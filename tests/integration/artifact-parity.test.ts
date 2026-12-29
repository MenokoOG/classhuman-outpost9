import { existsSync, readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { loadCourse } from "@/content/load-course";
import type { Block, Lesson, MissionStep, Question } from "@/content/types";

/**
 * Proof that content/ mirrors the course artifact, field by field.
 *
 * The artifact's lessons.json is not in this repository. Point
 * OUTPOST9_ARTIFACT_JSON at a copy to run this test. Without it the test is
 * skipped, and the skip shows in the test report.
 */
const artifactPath = process.env["OUTPOST9_ARTIFACT_JSON"];

interface ArtifactSeg { text?: string; lang?: string; code?: string; out?: string }
interface ArtifactStep { file?: string; code?: string; new?: boolean; run?: string; stdin?: string | null; out?: string; img?: string }
interface ArtifactLesson {
  id: string; title: string; section: string; weight: string; idea: string; teach: string;
  points: { ids: string[]; title: string; segs: ArtifactSeg[] }[];
  steps: ArtifactStep[];
  quiz: { q: string; code: string | null; opts: string[]; why: string }[];
  tips: string[]; oops: string[];
}

const LANGUAGE: Record<string, string> = { py: "python", pyl: "python", sh: "console", txt: "text" };

function expectedBlocks(segs: ArtifactSeg[]): Block[] {
  const blocks: Block[] = [];
  for (const seg of segs) {
    const previous = blocks.at(-1);
    if (seg.text !== undefined && previous?.kind === "text") {
      blocks[blocks.length - 1] = { kind: "text", markdown: `${previous.markdown}\n\n${seg.text}` };
    } else if (seg.text !== undefined) {
      blocks.push({ kind: "text", markdown: seg.text });
    } else {
      const code = { kind: "code", language: LANGUAGE[seg.lang ?? ""], code: seg.code } as Block;
      blocks.push(seg.out ? ({ ...code, output: seg.out } as Block) : code);
    }
  }
  return blocks;
}

function expectedStep(step: ArtifactStep, lessonId: string): MissionStep {
  if (step.file) {
    return { kind: "file", file: step.file, isNew: step.new === true, language: step.file.endsWith(".py") ? "python" : "text", code: (step.code ?? "").trimEnd() };
  }
  if (step.img) {
    return { kind: "image", alt: "Chart made by this mission", src: `/content/${lessonId}-${step.img.split("/").at(-1)}` };
  }
  const run = { kind: "run" as const, command: step.run ?? "", output: step.out ?? "" };
  return step.stdin ? { ...run, stdin: step.stdin } : run;
}

describe.skipIf(!artifactPath || !existsSync(artifactPath))("content/ matches the course artifact", () => {
  const artifact = artifactPath ? (JSON.parse(readFileSync(artifactPath, "utf8")) as ArtifactLesson[]) : [];
  const modules = loadCourse().modules;
  const lessons = modules.flatMap((courseModule) => courseModule.lessons);
  const quizzes = modules.flatMap((courseModule) => courseModule.quizzes);

  it("has the same lessons in the same order", () => {
    expect(lessons.map((lesson) => lesson.id)).toEqual(artifact.map((lesson) => lesson.id));
  });

  it("matches every lesson field", () => {
    for (const source of artifact) {
      const lesson = lessons.find((candidate) => candidate.id === source.id) as Lesson;
      expect({
        title: lesson.title, section: lesson.section, weight: lesson.weight, idea: lesson.idea, trainerNotes: lesson.trainerNotes,
        tips: lesson.tips, troubleshooting: lesson.troubleshooting,
        points: lesson.points, mission: lesson.mission,
      }, source.id).toEqual({
        title: source.title, section: source.section, weight: source.weight, idea: source.idea, trainerNotes: source.teach,
        tips: source.tips, troubleshooting: source.oops,
        points: source.points.map((point) => ({ title: point.title, objectives: point.ids.filter((id) => id !== "-"), blocks: expectedBlocks(point.segs) })),
        mission: source.steps.map((step) => expectedStep(step, source.id)),
      });
    }
  });

  it("matches every quiz question, with the first artifact option marked correct", () => {
    for (const source of artifact) {
      const quiz = quizzes.find((candidate) => candidate.lessonId === source.id);
      const expected: Question[] = source.quiz.map((question, index) => {
        const base = { id: `${source.id}-q${index + 1}`, prompt: question.q, options: question.opts, correctIndex: 0, explanation: question.why };
        return question.code ? { ...base, code: question.code } : base;
      });
      expect(quiz?.questions, source.id).toEqual(expected);
    }
  });
});
