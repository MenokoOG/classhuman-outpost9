// Count what content/ holds, for the mirroring review.
// It reads the Markdown files directly and does not use the app's loader,
// so it is an independent check on the loader's own tests.
// Usage: node scripts/content-count-report.mjs [path to the artifact's lessons.json]
// With the artifact path it prints both sides and exits 1 on any difference.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { fileURLToPath } from "node:url";

const CONTENT = fileURLToPath(new URL("../content", import.meta.url));
const KEYS = ["lessons", "points", "samples", "missionSteps", "questions", "trainerNotes"];

/** Strip fenced code so headings and list items inside code are not counted. */
function outsideFences(text) {
  const kept = [];
  let marker = null;
  for (const line of text.split("\n")) {
    const open = /^(`{3,})/.exec(line);
    if (marker === null && open) marker = open[1];
    else if (marker !== null && line === marker) marker = null;
    else if (marker === null) kept.push(line);
  }
  return kept.join("\n");
}
const section = (text, name) => (new RegExp(`^## ${name}\\n([\\s\\S]*?)(?=^## |(?![\\s\\S]))`, "m").exec(text) ?? ["", ""])[1];
const count = (text, pattern) => (text.match(pattern) ?? []).length;

function countContent() {
  const rows = [];
  for (const folder of readdirSync(join(CONTENT, "modules")).sort()) {
    const row = { module: folder.replace(/^\d+-/, ""), lessons: 0, points: 0, samples: 0, missionSteps: 0, questions: 0, trainerNotes: 0 };
    for (const file of readdirSync(join(CONTENT, "modules", folder, "lessons"))) {
      const text = readFileSync(join(CONTENT, "modules", folder, "lessons", file), "utf8");
      const points = section(text, "What you need to know");
      const mission = section(text, "Mission");
      row.lessons += 1;
      row.points += count(outsideFences(points), /^### /gm);
      row.samples += count(points, /^`{3,}(python|console|text)$/gm);
      row.missionSteps += count(mission, /^`{3,}\w+ file="/gm) + count(mission, /^`{3,}console run$/gm) + count(outsideFences(mission), /^!\[/gm);
      row.trainerNotes += section(text, "Trainer notes").trim() === "" ? 0 : 1;
    }
    for (const file of readdirSync(join(CONTENT, "modules", folder, "quizzes"))) {
      row.questions += count(outsideFences(readFileSync(join(CONTENT, "modules", folder, "quizzes", file), "utf8")), /^## /gm);
    }
    rows.push(row);
  }
  return rows;
}

function countArtifact(path) {
  const rows = new Map();
  for (const lesson of JSON.parse(readFileSync(path, "utf8"))) {
    const id = lesson.id.split("-")[0];
    const row = rows.get(id) ?? { module: id, lessons: 0, points: 0, samples: 0, missionSteps: 0, questions: 0, trainerNotes: 0 };
    row.lessons += 1;
    row.points += lesson.points.length;
    row.samples += lesson.points.flatMap((point) => point.segs).filter((seg) => seg.code !== undefined).length;
    row.missionSteps += lesson.steps.length;
    row.questions += lesson.quiz.length;
    row.trainerNotes += lesson.teach ? 1 : 0;
    rows.set(id, row);
  }
  return [...rows.values()];
}

function print(title, rows) {
  const total = Object.fromEntries(KEYS.map((key) => [key, rows.reduce((sum, row) => sum + row[key], 0)]));
  console.log(`\n${title}`);
  console.table([...rows, { module: "TOTAL", ...total }]);
  return total;
}

const content = countContent();
print("content/", content);

const artifactPath = process.argv[2];
if (artifactPath) {
  const artifact = countArtifact(artifactPath);
  print("artifact", artifact);
  const runnable = JSON.parse(readFileSync(artifactPath, "utf8")).flatMap((lesson) => lesson.points).flatMap((point) => point.segs).filter((seg) => seg.lang === "py").length;
  console.log(`\nOmitted from the site (ruling of 2026-12-29): the "Try it" button, editor and Python runtime on ${runnable} samples.`);
  console.log("Those samples are kept as static code with their recorded output.");
  const same = JSON.stringify(content) === JSON.stringify(artifact);
  console.log(same ? "\nRESULT: counts match the artifact for every module." : "\nRESULT: counts DIFFER from the artifact.");
  process.exit(same ? 0 : 1);
}
