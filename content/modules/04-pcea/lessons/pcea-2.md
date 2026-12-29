---
kind: lesson
id: pcea-2
title: Give orders from the command line
order: 2
section: Basic command-line automation with Python
weight: 19.5%
---

## The big idea

Real station work happens at a terminal, with no buttons. Your scripts will learn to take orders when they start, read settings from their surroundings, call other programs, and report success or failure with a single number.

## Trainer notes

Pair up. One person is the terminal and the other is the script. The terminal hands over a list of word cards (`argv`). The script must answer on a white card (stdout) or a red card (stderr), then hold up a number. It makes streams and exit codes physical.

## What you need to know

### Running a script

Objectives: 2.1.1

Give Python the path to the file. The path is relative to the folder you're in. "No such file" means the path is wrong. "Command not found" means the interpreter isn't installed or isn't on your PATH.

```console
python tools/worth_it.py                 # from the project folder
cd tools && python worth_it.py           # from inside it
python /home/teo/outpost9/tools/worth_it.py   # from anywhere
```

### Arguments with sys.argv

Objectives: 2.1.2

`sys.argv` is a list of strings. Item 0 is the script itself, so the user's words start at 1. Convert numbers yourself, and check the length before you use it.

```python
import sys
sys.argv = ["scan.py", "garage", "3"]     # what `python scan.py garage 3` gives
place, times = sys.argv[1], int(sys.argv[2])
print(len(sys.argv), place * 1, times + 1)
```

```output
3 garage 4
```

### Virtual environments

Objectives: 2.1.3

A virtual environment is a private set of packages for one project. Without it, two projects that need different versions of the same package fight.

```console
python -m venv .venv
source .venv/bin/activate          # Linux, macOS
.venv\Scripts\Activate.ps1         # Windows PowerShell
deactivate
```

### Shebang lines

Objectives: 2.2.1

On Linux and macOS, a first line of `#!/usr/bin/env python3` tells the system which program runs the file. Make it executable once with `chmod +x`, then start it by name. Windows uses the `py` launcher.

```console
chmod +x tools/peek.py
./tools/peek.py data/sensors.csv
```

### Redirecting output

Objectives: 2.2.2

Normal output (stdout) and errors (stderr) are separate streams, so you can save them separately. `>` replaces a file, `>>` adds to it.

```console
python check.py > results.txt          # stdout to a file
python check.py 2> errors.txt          # stderr to a file
python check.py > all.txt 2>&1         # both, works in any shell
python check.py &> all.txt             # both, bash shortcut
```

In Python, send errors to stderr with `print("bad", file=sys.stderr)`.

### Environment variables

Objectives: 2.2.3

These are named settings that the system hands to every program, such as `PATH` and `HOME`. Use `.get()` so a missing one doesn't crash you. Changes made in Python last only for that program and the programs it starts.

```python
import os
os.environ["OUTPOST_MODE"] = "night"
print(os.environ.get("OUTPOST_MODE"), os.environ.get("NO_SUCH", "day"))
print("PATH" in os.environ)
```

```output
night day
True
```

### Schedulers

Objectives: 2.3.1

cron (Linux, macOS) and Task Scheduler (Windows) start programs at set times, even when nobody is logged in and after a restart. That's more dependable than leaving a Python loop running. Use full paths, because schedulers start in a different folder with fewer settings.

### Calling other programs

Objectives: 2.3.2

`subprocess.run` starts a program and waits. Pass a list, not one string. `capture_output=True, text=True` gives you the text. `returncode` is 0 for success. `check=True` raises an error on failure.

```python
import subprocess, sys
done = subprocess.run([sys.executable, "-c", "print('rover online')"], capture_output=True, text=True)
print(done.returncode, done.stdout.strip())
bad = subprocess.run([sys.executable, "-c", "raise SystemExit(3)"])
print("exit code", bad.returncode)
```

```output
0 rover online
exit code 3
```

Never build a command from user text with `shell=True`. Someone will type `; rm -rf`.

### Putting it together

Objectives: 2.3.3

Typical jobs are batch renaming, backups and log clean-up. Small scripts that each do one thing can be chained: collect, then check, then report. Each one says whether it worked through its exit code.

## Mission

```python file="tools/peek.py" new
#!/usr/bin/env python3
"""Look inside a file: python tools/peek.py FILE [LINES]"""
import os
import sys
from pathlib import Path


def main(argv):
    if len(argv) not in (2, 3):
        print("usage: peek.py FILE [LINES]", file=sys.stderr)
        return 2
    path = Path(argv[1])
    try:
        limit = int(argv[2]) if len(argv) == 3 else int(os.environ.get("PEEK_LINES", 3))
        text = path.read_text(encoding="utf-8")
    except (OSError, ValueError) as error:
        print(f"peek: {error}", file=sys.stderr)
        return 1
    lines = text.splitlines()
    print(f"{path.name}: {len(lines)} lines, {path.stat().st_size} bytes")
    for line in lines[:limit]:
        print("  ", line)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv))
```

```console run
python tools/peek.py data/sensors.csv 2; echo "exit code $?"
```

```output
sensors.csv: 6 lines, 134 bytes
   sector,oxygen,temp_c,pressure
   habitat,20.9,21.5,101
exit code 0
```

```console run
python tools/peek.py nothing.csv; echo "exit code $?"
```

```output
exit code 1
peek: [Errno 2] No such file or directory: 'nothing.csv'
```

## Pro tips

- Exit codes are how scripts talk to each other. 0 is success, 1 a general failure, 2 usually wrong usage.
- `main(argv)` takes the arguments as a parameter so tests can call it without a terminal.
- For more than two arguments, use `argparse` from the standard library. It writes the help text for you.
- `sys.executable` is the Python that's running now. Use it when one script starts another, so both share an environment.

## When it breaks

- `IndexError: list index out of range`: the user left out an argument. Check `len(sys.argv)`.
- `./script.py: Permission denied`: you skipped `chmod +x`.
- "bad interpreter: ^M": the file has Windows line endings. Save it with LF.
