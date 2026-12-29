---
kind: lesson
id: pcpp1-5
title: Leave it better than you found it
order: 5
section: Code development and maintenance
weight: 15%
---

## The big idea

Someone will read your code at 2 a.m. while an alarm is ringing. That someone may be you. Style rules aren't about taste. They let a tired person find the problem fast. And most of them can be checked by a robot, so nobody has to argue.

## Trainer notes

Show the draft and ask the group to list problems before running Ruff. Score one point for each they find that the tool finds too, and three points for each problem the tool misses, such as the useless name `Calc`. People see what robots can and can't judge.

## What you need to know

### PEPs and the Zen

Objectives: 5.1

A PEP (Python Enhancement Proposal) describes a feature, a process or guidance. PEP 1 explains PEPs, PEP 8 is style, PEP 20 is the Zen of Python and PEP 257 covers docstrings. Type `import this` to read the Zen. Its spirit: clear beats clever, errors shouldn't pass silently, and there should be one obvious way.

### PEP 8

Objectives: 5.2

4 spaces, lines up to 79 characters (72 for docstrings), two blank lines between top-level definitions and one between methods. Imports at the top in three groups: standard library, third party, yours.

`snake_case` for functions and variables, `CapWords` for classes, `CAPS` for constants. Write `is None`, `if items:`, `if not found:`. Break lines before an operator. Consistency inside a project matters most.

```text
Before                               After
import os,sys                        import os
def GetO2( x ):                      import sys
  if x!=None and len(x)>0 :
      return x[0]                    def first_reading(readings):
                                         if readings:
                                             return readings[0]
                                         return None
```

### PEP 257 docstrings

Objectives: 5.3

Triple double quotes. The first line is a short command ending in a period: "Return the hours of air left." Then a blank line and any detail. One-line docstrings stay on one line. Modules, public classes and public functions all deserve one. Comments explain why. Docstrings explain how to use it.

```python
def hours(kg):
    """Return the hours of air left for a crew of four."""
    return kg / 0.14
print(hours.__doc__)
```

```output
Return the hours of air left for a crew of four.
```

### Linters and formatters

Objectives: 5.4

A linter finds likely mistakes and style problems: Ruff, Flake8, Pylint. A formatter rewrites the layout for you: Black, or `ruff format`. A type checker, such as mypy or pyright, checks hints. Run them before every commit, automatically.

### Dead code and coverage

Objectives: 5.5

Unused imports, variables and functions confuse readers and hide bugs. Linters catch many, and tools such as Vulture look further. Coverage shows lines that tests never reach, which may be dead, or untested and dangerous. Delete dead code. Git remembers it.

## Mission

```text file="pyproject.toml" new
[project]
name = "outpost"
version = "1.0.0"
description = "The software that keeps a Mars base alive"
requires-python = ">=3.12"

[tool.ruff]
line-length = 110

[tool.ruff.lint]
# E and F: errors, W: whitespace, I: import order, B: likely bugs
select = ["E", "F", "W", "I", "B"]

[tool.ruff.lint.per-file-ignores]
"tools/night_shift.py" = ["E501"]

[tool.coverage.run]
branch = true
source = ["outpost"]
```

```python file="messy/pump_draft.py" new
import os, sys
import json
def Calc( l,X=[] ):
    if l == None: return
    try:
        X.append( l/2 )
    except:
        pass
    unused = 5
    return X
```

```python file="outpost/pump.py" new
"""Coolant pump maths, after review."""


def half_flow(flow_rate: float | None) -> float | None:
    """Return half the flow rate, or None when there's no reading."""
    if flow_rate is None:
        return None
    return flow_rate / 2
```

```console run
python -m pip install ruff ; ruff check messy --output-format concise
```

```output
messy/pump_draft.py:1:1: E401 [*] Multiple imports on one line
messy/pump_draft.py:1:1: I001 [*] Import block is un-sorted or un-formatted
messy/pump_draft.py:1:8: F401 [*] `os` imported but unused
messy/pump_draft.py:1:12: F401 [*] `sys` imported but unused
messy/pump_draft.py:2:8: F401 [*] `json` imported but unused
messy/pump_draft.py:3:11: E741 Ambiguous variable name: `l`
messy/pump_draft.py:3:15: B006 Do not use mutable data structures for parameter defaults
messy/pump_draft.py:4:13: E711 Comparison to `None` should be `cond is None`
messy/pump_draft.py:4:17: E701 Multiple statements on one line (colon)
messy/pump_draft.py:7:5: E722 Do not use bare `except`
messy/pump_draft.py:9:5: F841 Local variable `unused` is assigned to but never used
Found 11 errors.
[*] 5 fixable with `--fix` (3 unsafe fixes available with `--fix --unsafe-fixes`).
```

```console run
ruff check outpost && python -m unittest 2>&1 | tail -1
```

```output
All checks passed!
OK (skipped=1)
```

## Pro tips

- Read the linter's list for the draft again. `B006` and `E722` aren't style. They're real bugs: a shared default list and a hidden error.
- Let the formatter end arguments. Agree on the tool once, then never discuss commas again.
- Clean up in its own commit, separate from new behavior.
- A comment that repeats the code rots. A comment that explains a surprising decision is worth gold.

## When it breaks

- Turning off a rule for the whole project to silence one line. Use `# noqa: E501` on that line, with a reason.
- Chasing a score. A 10/10 lint grade says nothing about whether the program is right.
