---
kind: lesson
id: pcea-4
title: Tame the files
order: 4
section: Basic file and data automation
weight: 17.5%
---

## The big idea

A station makes thousands of files. Left alone, they pile up until nobody can find the one that matters. You'll build a robot librarian that copies, sorts, converts and cleans, and that never loses anything, because it always copies before it deletes.

## Trainer notes

Give each team a folder of 100 junk files with a rule sheet. They must sort it by script without losing one file. Count the files before and after. The first team to delete something they shouldn't becomes the best story of the course.

## What you need to know

### Folders and text files

Objectives: 4.1.1

`os.listdir` lists names, `os.path.exists` checks, `os.makedirs(..., exist_ok=True)` creates. `os.rmdir` removes an empty folder. `shutil.rmtree` removes a folder and everything in it, with no recycle bin.

```python
import os
os.makedirs("temp/old", exist_ok=True)
with open("temp/a.txt", "w", encoding="utf-8") as f:
    f.write("Olé\n")
with open("temp/a.txt", "a", encoding="utf-8") as f:
    f.write("again\n")
print(sorted(os.listdir("temp")), os.path.exists("temp/b.txt"))
for name in os.listdir("temp"):
    path = os.path.join("temp", name)
    if os.path.isfile(path):
        os.remove(path)
print(os.listdir("temp"))
```

```output
['a.txt', 'old'] False
['old']
```

### Copy, move, back up

Objectives: 4.1.2

`shutil.copy` copies a file and `copy2` keeps its dates. `shutil.move` moves or renames. `shutil.copytree` copies a whole folder.

```python
import shutil
from pathlib import Path
Path("log.txt").write_text("day 1")
Path("backup").mkdir()
shutil.copy2("log.txt", "backup/log.txt")
shutil.move("log.txt", "log-day1.txt")
print(sorted(p.as_posix() for p in Path(".").rglob("*.txt")))
```

```output
['backup/log.txt', 'log-day1.txt']
```

### When files fight back

Objectives: 4.1.3

Expect `FileNotFoundError`, `PermissionError` and `IsADirectoryError`. All are kinds of `OSError`. Catch them for each file, log them, and carry on, so one bad file doesn't stop the other 399.

```python
from pathlib import Path
Path("good.txt").write_text("ok"); Path("folder").mkdir()
for name in ["good.txt", "missing.txt", "folder"]:
    try:
        print(name, "->", Path(name).read_text())
    except OSError as error:
        print(name, "->", type(error).__name__)
```

```output
good.txt -> ok
missing.txt -> FileNotFoundError
folder -> IsADirectoryError
```

### CSV or JSON?

Objectives: 4.2.1

CSV is a flat table: small, simple, opens in a spreadsheet, but everything is text. JSON holds nested data and real types (numbers, true or false, null, lists, objects), and APIs speak it. Tables go to CSV. Settings and structured records go to JSON.

### CSV with dictionaries

Objectives: 4.2.2

`DictReader` gives each row as a dictionary keyed by the header. `DictWriter` needs `fieldnames` and a call to `writeheader()`.

```python
import csv, io
north = "bay,kg\nA,40\nB,25\n"; south = "bay,kg\nC,70\n"
rows = [row for text in (north, south) for row in csv.DictReader(io.StringIO(text))]
print(rows[0], sum(int(r["kg"]) for r in rows))
out = io.StringIO()
writer = csv.DictWriter(out, fieldnames=["bay", "kg"], lineterminator="\n")
writer.writeheader()
writer.writerows(rows)
print(out.getvalue())
```

```output
{'bay': 'A', 'kg': '40'} 135
bay,kg
A,40
B,25
C,70
```

### JSON

Objectives: 4.2.3

`dumps` and `loads` work with strings (s for string). `dump` and `load` work with files. Tuples come back as lists, and all keys become strings.

```python
import json
data = {"rover": "Pebble", "ok": True, "pos": (3, 4), 7: None}
text = json.dumps(data)
print(text)
print(json.loads(text)["pos"])
with open("rover.json", "w", encoding="utf-8") as f:
    json.dump(data, f, indent=2)
print(json.load(open("rover.json", encoding="utf-8"))["7"])
```

```output
{"rover": "Pebble", "ok": true, "pos": [3, 4], "7": null}
[3, 4]
None
```

### Empty and broken data

Objectives: 4.3.1

Check for empty files. Catch `json.JSONDecodeError`. Log what you skipped and why, and never quietly invent a value.

```python
import json
for text in ('{"o2": 20}', "", '{"o2": 20'):
    try:
        print(json.loads(text))
    except json.JSONDecodeError as error:
        print("broken:", error.msg)
```

```output
{'o2': 20}
broken: Expecting value
broken: Expecting ',' delimiter
```

### Safe habits

Objectives: 4.3.2

Don't overwrite: check first, or open with `"x"`. Write to a temporary file, then rename it, so a crash can't leave half a file. Put dates in names (`2087-01-12-sensors.csv` sorts correctly). Limit who can read sensitive files, collect only what you need (privacy by design), and use `tempfile` for scratch data so it's private and removed.

```python
import os, tempfile
def safe_write(path, text):
    handle, temp = tempfile.mkstemp(dir=os.path.dirname(path) or ".")
    with os.fdopen(handle, "w", encoding="utf-8") as f:
        f.write(text)
    os.replace(temp, path)       # all or nothing
safe_write("state.txt", "airlock sealed")
print(open("state.txt").read(), len(os.listdir(".")))
```

```output
airlock sealed 1
```

## Mission

```python file="tools/librarian.py" new
"""Sort a messy inbox, convert readings to JSON, and keep a backup of everything."""
import csv
import json
import shutil
from pathlib import Path

from outpost.logbook import open_logbook

INBOX, SHELF, BACKUP = Path("inbox"), Path("shelf"), Path("backup")


def make_mess():
    """Create sample files so the robot has something to do."""
    INBOX.mkdir(exist_ok=True)
    (INBOX / "sol-041.csv").write_text("sector,oxygen\ndome,21\ncave,12\n", encoding="utf-8")
    (INBOX / "sol-042.csv").write_text("sector,oxygen\ndome,20\ncave,oops\n", encoding="utf-8")
    (INBOX / "sol-043.csv").write_text("", encoding="utf-8")
    (INBOX / "note.txt").write_text("check pump 2", encoding="utf-8")


def convert(path, log):
    """CSV in, list of clean dictionaries out. Bad rows are logged and skipped."""
    clean = []
    with path.open(newline="", encoding="utf-8") as f:
        for line, row in enumerate(csv.DictReader(f), start=2):
            try:
                clean.append({"sector": row["sector"], "oxygen": float(row["oxygen"])})
            except (KeyError, TypeError, ValueError):
                log.warning("%s line %d skipped: %s", path.name, line, row)
    return clean


def tidy(log):
    for path in sorted(INBOX.iterdir()):
        BACKUP.mkdir(exist_ok=True)
        shutil.copy2(path, BACKUP / path.name)        # copy first, always
        folder = SHELF / path.suffix.lstrip(".")
        folder.mkdir(parents=True, exist_ok=True)
        if path.suffix == ".csv":
            rows = convert(path, log)
            if not rows:
                log.error("%s is empty, left in the inbox", path.name)
                continue
            target = folder / (path.stem + ".json")
            target.write_text(json.dumps(rows, indent=2), encoding="utf-8")
            path.unlink()
        else:
            target = folder / path.name
            shutil.move(path, target)
        log.info("%s -> %s", path.name, target.as_posix())


if __name__ == "__main__":
    make_mess()
    tidy(open_logbook("librarian", clock=False))
    print("still in inbox:", [p.name for p in INBOX.iterdir()])
    print("backed up:", len(list(BACKUP.iterdir())), "files")
```

```console run
python -m tools.librarian
```

```output
INFO    librarian: note.txt -> shelf/txt/note.txt
INFO    librarian: sol-041.csv -> shelf/csv/sol-041.json
WARNING librarian: sol-042.csv line 3 skipped: {'sector': 'cave', 'oxygen': 'oops'}
INFO    librarian: sol-042.csv -> shelf/csv/sol-042.json
ERROR   librarian: sol-043.csv is empty, left in the inbox
still in inbox: ['sol-043.csv']
backed up: 4 files
```

## Pro tips

- Add a dry-run option to anything that deletes: print what it would do, and touch nothing.
- `dumps` has an s for string. That one letter settles most JSON exam questions.
- `newline=""` when opening CSV files, every time.
- Three copies, two kinds of storage, one off site. A backup you've never restored is a hope.

## When it breaks

- `TypeError: Object of type datetime is not JSON serializable`: convert it with `.isoformat()` first.
- Changing a folder while looping over it. Make a list first with `sorted()` or `list()`.
- `shutil.rmtree` on the wrong path. Print the path and check it before you run it.
