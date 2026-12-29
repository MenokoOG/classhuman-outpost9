---
kind: lesson
id: pcea-3
title: Keep a flight recorder
order: 3
section: Logging and monitoring essentials
weight: 15%
---

## The big idea

Your script ran at 3 a.m. and something went wrong. Nobody was watching. The only witness is the log. Good logs answer three questions: what happened, when, and was that normal?

## Trainer notes

Print a real-looking 40-line log with one root cause and lots of fallout. Teams race to name the first line where things went wrong. Then ask which missing log line would have made it easier.

## What you need to know

### Why logs beat print

Objectives: 3.1.1

`print` shows a line and forgets it. `logging` adds a time and a level, goes to files, and can be turned up or down without touching the code. Logs help you debug, monitor and audit. Never log passwords, API keys or private data. Logs get copied, shared and kept for years.

### Setting it up

Objectives: 3.1.2

Call `logging.basicConfig` once at the start. Later calls do nothing. For console and file together, pass a list of handlers.

```python
import logging, sys
logging.basicConfig(level=logging.INFO, format="%(levelname)s %(message)s",
                    handlers=[logging.StreamHandler(sys.stdout), logging.FileHandler("run.log")])
logging.debug("hidden, below INFO")
logging.info("station online")
logging.error("pump 2 failed")
print(len(open("run.log").readlines()), "lines saved")
```

```output
INFO station online
ERROR pump 2 failed
2 lines saved
```

### Five levels

Objectives: 3.2.1

DEBUG (10) is detail for developers. INFO (20) is normal progress. WARNING (30) is odd but handled. ERROR (40) means one thing failed. CRITICAL (50) means the program can't go on. If you set nothing, only WARNING and above are shown.

### Useful formats

Objectives: 3.2.2

A format decides what each line carries. The common fields are `%(asctime)s`, `%(levelname)s`, `%(name)s` and `%(message)s`.

```python
import logging, sys
logging.basicConfig(stream=sys.stdout, level="INFO",
    format="%(asctime)s | %(levelname)-8s| %(message)s", datefmt="sol-%d")
logging.getLogger().handlers[0].formatter.converter = lambda *a: (2087, 1, 42 % 30, 0, 0, 0, 0, 1, 0)
logging.warning("low light on panel %d", 3)
```

```output
sol-12 | WARNING | low light on panel 3
```

Pass values after the message, as in `"panel %d", 3`. Python builds the text only if the line is really written.

### Logging file work

Objectives: 3.2.3

Say which file, how many lines, and whether it worked. "Loaded sensors.csv, 5 rows" turns a mystery into a fact.

### Start, finish, count

Objectives: 3.3.1

Log when a job starts and ends, how many items it handled, and each failure. `logging.exception()` inside `except` adds the full traceback.

```python
import logging, sys
logging.basicConfig(stream=sys.stdout, format="%(levelname)s %(message)s", level="INFO")
ok = bad = 0
logging.info("job started")
for raw in ["7", "x", "9"]:
    try:
        int(raw); ok += 1
    except ValueError as error:
        bad += 1; logging.error("skipped %r: %s", raw, error)
logging.info("job finished: %d ok, %d failed", ok, bad)
```

```output
INFO job started
ERROR skipped 'x': invalid literal for int() with base 10: 'x'
INFO job finished: 2 ok, 1 failed
```

### Reading logs to find the cause

Objectives: 3.3.2

Find the first error, not the last. Later ones are often just fallout. Compare with a good day: is a line missing, or a number far from usual? A backup that starts and never logs "finished" tells you where to look.

## Mission

```python file="outpost/logbook.py" new
"""One logging setup for every tool on the station."""
import logging
import sys
from pathlib import Path


def open_logbook(name, folder="logs", clock=True):
    """Return a logger that writes to the screen and to logs/<name>.log."""
    Path(folder).mkdir(exist_ok=True)
    stamp = "%(asctime)s " if clock else ""
    style = logging.Formatter(stamp + "%(levelname)-7s %(name)s: %(message)s")

    logger = logging.getLogger(name)
    logger.setLevel(logging.INFO)
    logger.handlers.clear()        # safe to call twice
    for handler in (logging.StreamHandler(sys.stdout),
                    logging.FileHandler(Path(folder) / f"{name}.log", mode="w", encoding="utf-8")):
        handler.setFormatter(style)
        logger.addHandler(handler)
    return logger
```

```python file="tools/daily_check.py" new
"""The morning check, with a record of everything it did."""
import sys

from outpost.errors import SensorFault
from outpost.life_support import status
from outpost.logbook import open_logbook
from outpost.storage import load_sectors, oxygen_of


def main():
    log = open_logbook("daily-check", clock="--no-clock" not in sys.argv)
    log.info("started")
    rows = load_sectors()
    log.info("read data/sensors.csv: %d rows", len(rows))
    problems = 0
    for row in rows:
        try:
            word = status(oxygen_of(row))
        except SensorFault as fault:
            log.error("sensor fault: %s", fault)
            problems += 1
            continue
        if word == "EVACUATE":
            log.critical("%s must be evacuated", row["sector"])
            problems += 1
        elif word == "WARNING":
            log.warning("%s is low on oxygen", row["sector"])
            problems += 1
    log.info("finished: %d sectors, %d problems", len(rows), problems)
    return 1 if problems else 0


if __name__ == "__main__":
    sys.exit(main())
```

```console run
python -m tools.daily_check --no-clock; echo "exit code $?"
```

```output
INFO    daily-check: started
INFO    daily-check: read data/sensors.csv: 5 rows
WARNING daily-check: garage is low on oxygen
ERROR   daily-check: sensor fault: lab: unreadable value 'ERR'
CRITICAL daily-check: airlock must be evacuated
INFO    daily-check: finished: 5 sectors, 3 problems
exit code 1
```

## Pro tips

- In modules, use `logging.getLogger(__name__)`. Only the main program should configure logging.
- Test your alarm: make the job fail on purpose and check that the log would have told you why.
- Write log messages for a tired stranger at 3 a.m. "Failed" helps nobody. "backup: disk full after 212 of 400 files" does.
- Remember the order with "Did I Wake Every Commander": DEBUG, INFO, WARNING, ERROR, CRITICAL.

## When it breaks

- Nothing appears: the default level is WARNING, so `info` lines are hidden until you set the level.
- Every line appears twice: handlers were added twice.
- `basicConfig` seems ignored: something logged before you called it.
