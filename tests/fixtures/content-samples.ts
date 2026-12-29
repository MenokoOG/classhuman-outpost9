/** Small, valid content files for the parser tests. */
export const LESSON = [
  "---", "kind: lesson", "id: m-1", "title: First lesson", "order: 1", "section: Basics", "weight: 17%", "---", "",
  "## The big idea", "", "Idea one.", "", "Idea two with `code`.", "",
  "## Trainer notes", "", "Ask the group.", "",
  "## What you need to know", "",
  "### A point", "", "Objectives: 1.1.1, 1.1.2", "", "Some text.", "",
  "```python", "print(1)", "```", "", "```output", "1", "```", "", "More text.", "",
  "### Another point", "", "```console", "ls", "```", "",
  "## Mission", "",
  '```python file="boot.py" new', "print('hi')", "```", "",
  '```text file="data/a.csv" replace', "a,b", "```", "",
  "```console run", "python boot.py", "```", "", "```stdin", "Ada", "```", "", "```output", "hi", "```", "",
  "```console run", "python -m x", "```", "", "```output", "ok", "```", "",
  "![Chart made by this mission](/content/m-1-chart.png)", "",
  "## Pro tips", "", "- Tip one", "- Tip two", "",
  "## When it breaks", "", "- `NameError`: a typo.", "",
].join("\n");

export const QUIZ = [
  "---", "kind: quiz", "id: m-1-check", "lesson: m-1", "---", "",
  "## m-1-q1", "", "What does this print?", "", "```python", "print(1)", "```", "",
  "- [x] 1", "- [ ] 2", "- [ ] [1]", "- [ ] None", "", "Why: It prints `1`.", "",
  "## m-1-q2", "", "Pick one.", "", "- [ ] no", "- [x] yes", "", "Why: Because.", "",
].join("\n");

export const MODULE = [
  "---", "kind: module", "id: m", "title: Landing", "subtitle: Python basics", "order: 1",
  "examCode: X-1", "examQuestions: 35", "examMinutes: 50", "examPassPercent: 70", "---", "", "A blurb.", "",
].join("\n");

export const COURSE = [
  "---", "kind: course", "id: course", "version: 1.0.0", "title: A course", "---", "",
  "## Pitch", "", "Learn it.", "",
  "## How it works", "", "- Read.", "- Do.", "",
  "## Set up once", "", "Install it:", "", '```console label="bash"', "mkdir x", "```", "", "Run from `x`.", "",
  "## About the exams", "", "Checked.", "", "Original.", "",
].join("\n");

/** Replace one line of a sample. Throws when the line is not there, so a test cannot pass by accident. */
export function swapLine(sample: string, from: string, to: string | null): string {
  const lines = sample.split("\n");
  const index = lines.indexOf(from);
  if (index === -1) throw new Error(`sample has no line "${from}"`);
  if (to === null) lines.splice(index, 1);
  else lines[index] = to;
  return lines.join("\n");
}
