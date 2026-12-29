---
kind: lesson
id: pcpp1-7
title: Fly in formation
order: 7
section: Collaborative engineering and AI-assisted development
weight: 12%
---

## The big idea

The colony has grown, and ten engineers and several AI assistants now change the same code. Without rules, somebody will break life support on a Friday. A professional team has a few simple agreements and one gate that nobody walks around, human or machine.

## Trainer notes

Simulate a release. Half the room are engineers with change cards, some written by "AI" with subtle flaws. The other half run the gate with a checklist. Count the bad changes that slip through, improve the checklist, and run it again. Then take the PCPP1 practice exam.

## What you need to know

### Version control strategies

Objectives: 7.1

Trunk-based development uses short branches merged daily into one main line. Git flow keeps long-lived `develop` and `release` branches, which suits scheduled releases. Feature flags let unfinished code ship switched off. Merge keeps the full history. Rebase makes it a straight line, so never rebase a branch other people are using. Semantic versions: MAJOR breaks things, MINOR adds, PATCH fixes.

```console
git switch -c fix/battery-check
git commit -m "Refuse battery values over 100"
git fetch origin && git rebase origin/main
git push -u origin fix/battery-check
git revert 3f2a91c        # undo safely, by adding a new commit
```

### Risk and decisions

Objectives: 7.2

Technical debt is a shortcut you'll pay for later. Some is fine if you write it down. Weigh likelihood against impact. Record big choices in a short decision note (an ADR): context, options, decision, consequences. Prefer changes you can reverse, and roll out in small steps.

### Working with AI assistants

Objectives: 7.3

Use them for drafts, tests, explanations and boring conversions. Give context: the relevant files, the rules and the goal. Keep changes small enough to read. Ask for a plan before code on anything large. Let the assistant's change go through the same tests and review as yours.

### Governance and accountability

Objectives: 7.4

A named person owns each change, whoever or whatever typed it. Say when AI helped, if your team's policy asks. Check licenses. Keep secrets and customer data out of prompts. Limit what an assistant may do alone: no deploys, no deletes, no spending without approval. Keep a record.

## Mission

```text file="docs/decisions/001-gate.md" new
# 1. One gate for every change

Context: ten people and three AI assistants change this code each week.

Options: trust everyone, review by hand only, or an automatic gate plus review.

Decision: `python -m tools.gate` must pass before a merge, and one human
approves. Nobody is exempt, including AI assistants and the person who wrote the gate.

Consequences: merges take about two minutes longer. Broken life support code
can't reach the station without a person signing for it.
```

```python file="tools/gate.py" new
"""The gate: every change passes the same checks, whoever or whatever wrote it."""
import re
import subprocess
import sys
from collections.abc import Callable
from pathlib import Path

SECRET = re.compile(r"""(?i)(password|api_key|token)\s*=\s*["'][^"']{6,}["']""")


def command(*args: str) -> Callable[[], str | None]:
    """Build a check that runs a tool and returns its last line on failure."""

    def check() -> str | None:
        done = subprocess.run([sys.executable, "-m", *args], capture_output=True, text=True, check=False)
        lines = (done.stdout + done.stderr).strip().splitlines()
        return None if done.returncode == 0 else (lines[-1] if lines else "failed")

    return check


def no_secrets(root: Path = Path("outpost")) -> str | None:
    found = [p.as_posix() for p in root.rglob("*.py") if SECRET.search(p.read_text(encoding="utf-8"))]
    return f"possible secret in {found}" if found else None


def signed_off(message: str) -> str | None:
    """AI may write the change. A person has to own it."""
    if "Assisted-by:" in message and "Reviewed-by:" not in message:
        return "AI helped, but no human has reviewed it"
    return None


def main(message: str) -> int:
    checks: dict[str, Callable[[], str | None]] = {
        "lint": command("ruff", "check", "outpost"),
        "tests": command("unittest", "-q"),
        "secrets": no_secrets,
        "sign-off": lambda: signed_off(message),
    }
    failures = 0
    for name, check in checks.items():
        problem = check()
        failures += problem is not None
        print(f"{'FAIL' if problem else 'pass'}  {name}{f': {problem}' if problem else ''}")
    print("Gate", "closed" if failures else "open")
    return failures


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else ""))
```

```console run
python -m tools.gate "Add pump maths. Assisted-by: WREN"
```

```output
pass  lint
pass  tests
pass  secrets
FAIL  sign-off: AI helped, but no human has reviewed it
Gate closed
```

```console run
python -m tools.gate "Add pump maths. Assisted-by: WREN. Reviewed-by: Amara"
```

```output
pass  lint
pass  tests
pass  secrets
pass  sign-off
Gate open
```

## Pro tips

- Put this gate in CI as well as on laptops. A check people can skip gets skipped on the worst day.
- `git revert` is safe on shared branches. `git reset --hard` and force-pushing rewrite history that others rely on.
- Review AI code hardest where it looks smoothest. Fluent code lowers your guard.
- When you interview, talk about gates, decision notes and rollback. That's what senior sounds like.

## When it breaks

- One enormous pull request. Reviewers skim it and approve. Split it.
- "The assistant wrote that part." You merged it, so it's yours.
