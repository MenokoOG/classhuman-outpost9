---
kind: lesson
id: pcep-5
title: Write the black box
order: 5
section: File handling and module imports
weight: 14%
---

## The big idea

When the power fails, variables vanish. Files don't. Every spacecraft has a black box that records what happened, and today you'll build one.

You'll also stop writing everything yourself. Python ships with hundreds of ready-made modules, and your own files are modules too. This lesson imports the life support rules you wrote last time.

## Trainer notes

Ask trainees to break the data file on purpose: delete a column, add letters, leave a blank line. The group fixes the program until nothing crashes it. This is also the end of PCEP, so finish with the practice exam and review only the missed objectives.

## What you need to know

### Text files

Objectives: 5.1.1

Open modes: `"r"` reads and fails if the file is missing. `"w"` writes and wipes what was there. `"a"` adds to the end. `with` closes the file for you, even after an error.

```python
with open("log.txt", "w", encoding="utf-8") as f:
    f.write("sol 1: landed\n")
with open("log.txt", "a", encoding="utf-8") as f:
    f.write("sol 2: airlock fixed\n")
with open("log.txt", encoding="utf-8") as f:
    for line in f:
        print(line.strip())
try:
    open("missing.txt")
except FileNotFoundError as error:
    print("Not found:", error.filename)
```

```output
sol 1: landed
sol 2: airlock fixed
Not found: missing.txt
```

`read()` returns the whole file as one string, `readline()` one line, and `readlines()` a list of lines.

### CSV files

Objectives: 5.1.2

CSV is a table saved as text. `csv.reader` gives each row as a list of strings, so convert the numbers yourself. Open the file with `newline=""` when you write, or Windows adds blank lines.

```python
import csv
with open("crew.csv", "w", newline="") as f:
    writer = csv.writer(f)
    writer.writerow(["name", "sols"])
    writer.writerows([["Amara", 30], ["Teo", 12]])
with open("crew.csv", newline="") as f:
    rows = csv.reader(f)
    header = next(rows)
    print(header, sum(int(row[1]) for row in rows))
```

```output
['name', 'sols'] 42
```

### Importing

Objectives: 5.2.1

`import math` keeps the names inside `math`. `from math import sqrt` brings one name in. `as` gives a nickname. Avoid `from x import *`, which can silently replace your own names.

```python
import math
from math import sqrt
import random as rnd
print(math.pi > 3, sqrt(16), rnd.__name__)
```

```output
True 4.0 random
```

### The math module

Objectives: 5.2.2

`ceil` goes up, `floor` goes down, `trunc` cuts toward zero. The three only disagree on negatives and decimals.

```python
import math
for x in (2.7, -2.7):
    print(x, math.ceil(x), math.floor(x), math.trunc(x))
print(math.sqrt(2) ** 2 == 2)
```

```output
2.7 3 2 2
-2.7 -2 -3 -2
False
```

### The random module

Objectives: 5.2.3

`random()` gives a float from 0 up to, but not including, 1. `choice` picks one item, `sample` picks several with no repeats. `seed` makes the sequence repeat, which is how you test code that uses chance.

```python
import random
random.seed(9)
first = random.random()
random.seed(9)
print(first == random.random(), 0 <= first < 1)
print(len(set(random.sample(range(100), 10))))
print(random.choice(["rover", "drone"]) in ("rover", "drone"))
```

```output
True True
10
True
```

## Mission

```text file="data/sensors.csv" new
sector,oxygen,temp_c,pressure
habitat,20.9,21.5,101
greenhouse,22.4,24.8,100
garage,17.8,9.1,97
lab,ERR,20.0,101
airlock,15.2,-3.4,88
```

```python file="mission_log.py" new
# Outpost 9: read the sensors, write the black box
import csv
import math

from life_support import parse_reading, status

alerts = []
temps = []

with open("data/sensors.csv", newline="", encoding="utf-8") as f:
    rows = csv.reader(f)
    next(rows)                       # skip the header
    for sector, oxygen, temp, _pressure in rows:
        temps.append(float(temp))
        level = parse_reading(oxygen)
        word = "SENSOR FAULT" if level is None else status(level)
        print(f"{sector:<11}{oxygen:>6}  {word}")
        if word != "OK":
            alerts.append(f"{sector}: {word}")

with open("blackbox.txt", "w", encoding="utf-8") as log:
    log.write(f"{len(alerts)} alerts\n")
    for alert in alerts:
        log.write(alert + "\n")

average = sum(temps) / len(temps)
print(f"Average {average:.2f} C, rounded down {math.floor(average)}")
print(open("blackbox.txt", encoding="utf-8").read())
```

```console run
python mission_log.py
```

```output
habitat      20.9  OK
greenhouse   22.4  OK
garage       17.8  WARNING
lab           ERR  SENSOR FAULT
airlock      15.2  EVACUATE
Average 14.40 C, rounded down 14
3 alerts
garage: WARNING
lab: SENSOR FAULT
airlock: EVACUATE
```

## Pro tips

- Always write `encoding="utf-8"`. Without it, Windows and Linux may read the same file differently.
- If the question opens a file with `"w"` and then reads it in the same block, expect an `io.UnsupportedOperation` error. `"w"` can't read.
- After one full read, the file position is at the end. A second `read()` returns an empty string.
- Don't name your own file `random.py` or `csv.py`. Your file wins the import, and the error message is baffling.

## When it breaks

- `FileNotFoundError`: you ran the script from a different folder. Paths are relative to where you run it.
- Numbers from a CSV are strings. `"9" > "10"` is `True`, because text compares letter by letter.
- Forgetting `next(rows)` and trying to turn the header into a number.
