// Secret scan for Gate 4: the full git history, then the static build in out/.
// Uses gitleaks from .tools/ (local, git-ignored) or from PATH (CI).
// Exits non-zero on any finding, a missing tool or a missing out/ folder.
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { fileURLToPath } from "node:url";

const root = fileURLToPath(new URL("..", import.meta.url));
const local = fileURLToPath(new URL("../.tools/gitleaks", import.meta.url));
const gitleaks = existsSync(local) ? local : "gitleaks";

function run(label, args) {
  console.log(`scan-secrets: ${label}`);
  const result = spawnSync(gitleaks, [...args, "--redact", "--no-banner"], { cwd: root, stdio: "inherit" });
  if (result.error) {
    console.error(`scan-secrets: could not run gitleaks (${result.error.message}). See README, "Secret scan".`);
    process.exit(2);
  }
  if (result.status !== 0) {
    console.error(`scan-secrets: ${label} failed with exit code ${result.status}`);
    process.exit(result.status ?? 1);
  }
}

if (!existsSync(new URL("../out", import.meta.url))) {
  console.error('scan-secrets: out/ does not exist. Run "npm run build" first.');
  process.exit(2);
}

run("git history", ["git", "."]);
run("static build (out/)", ["dir", "out"]);
console.log("scan-secrets: no findings");
