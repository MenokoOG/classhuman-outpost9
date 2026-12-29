---
kind: lesson
id: pcap-1
title: Lay the foundation
order: 1
section: Modules and packages
weight: 12%
---

## The big idea

Your scripts work, but they're loose tools on the floor. A real station has labeled rooms. In Python, a module is one `.py` file and a package is a folder of modules. Today you'll turn your scripts into a package called `outpost`, and one command will start the whole station.

## Trainer notes

Let trainees draw the package as a floor plan with rooms and doors. Imports are doors. Ask which rooms should never have a door between them. That conversation is software design, and nobody notices they're doing it.

## What you need to know

### Import forms and namespaces

Objectives: 1.1.1

Each module has its own namespace, which is its private list of names. `import x` keeps names behind `x.`. `from x import y` copies one name into yours. `import x as y` renames it.

A module's code runs once, on the first import. After that Python reuses the copy stored in `sys.modules`.

```python
import sys
import math as m
from math import floor
print(m.pi == sys.modules["math"].pi, floor(2.9))
import math
print(math is m)
```

```output
True 2
True
```

### Looking inside, and the search path

Objectives: 1.1.2

`dir(module)` lists its names. `help()` shows its docs. `sys.path` is the list of folders Python searches, in order, starting with the folder of the script you ran.

```python
import math, sys
print([name for name in dir(math) if name.startswith("is")][:3])
print(type(sys.path), math.__name__)
```

```output
['isclose', 'isfinite', 'isinf']
<class 'list'> math
```

### Your own modules

Objectives: 1.2.1

Any `.py` file can be imported by its name. When a file runs directly, its `__name__` is `"__main__"`. When it's imported, `__name__` is the module's name. That's how one file can be both a tool and a library.

```python
from pathlib import Path
Path("pump.py").write_text('print("loading as", __name__)\nRATE = 23\n')
import sys; sys.path.insert(0, ".")
import pump
import pump          # the second import runs nothing
print(pump.RATE)
```

```output
loading as pump
23
```

A leading underscore, as in `_helper`, says "private, please don't touch". `from pump import *` skips those names.

### Packages

Objectives: 1.2.2

A package is a folder, normally with an `__init__.py` that runs when the package is first imported. Subfolders make subpackages, reached with dots. `python -m package` runs its `__main__.py`.

```console
outpost/
    __init__.py
    __main__.py        <- python -m outpost
    life_support.py    <- from outpost.life_support import status
    storage.py
```

Inside a package, `from .life_support import status` is a relative import. The dot means "this package".

### Packages from other people

Objectives: 1.3.1

`pip` installs from the Python Package Index, PyPI. Install into a virtual environment so each project keeps its own versions. A requirements file lists what the project needs.

```console
python -m pip install requests==2.32.5
python -m pip list
python -m pip show requests
python -m pip freeze > requirements.txt
python -m pip install -r requirements.txt
python -m pip uninstall requests
```

## Mission

```python file="outpost/__init__.py" new
"""Outpost 9: the software that keeps a Mars base alive."""

VERSION = "0.1.0"
```

```python file="outpost/life_support.py" new
"""Life support rules: how long the air lasts, and how worried to be."""

OXYGEN_PER_PERSON_HOUR = 0.035  # kg


def hours_left(oxygen_kg, crew=4, *leaks):
    """Hours of air left. Each extra argument is a leak in kg per hour."""
    return oxygen_kg / (crew * OXYGEN_PER_PERSON_HOUR + sum(leaks))


def status(percent):
    """Turn an oxygen percentage into a word the crew can act on."""
    if percent < 16:
        return "EVACUATE"
    if percent < 19:
        return "WARNING"
    return "OK"
```

```python file="outpost/storage.py" new
"""Read the station's data files."""
import csv


def load_sectors(path="data/sensors.csv"):
    """Return one dictionary per sector, exactly as it is in the file."""
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))
```

```python file="outpost/__main__.py" new
"""Start the station: python -m outpost"""
from . import VERSION
from .life_support import status
from .storage import load_sectors

print(f"Outpost 9 software {VERSION}")
for row in load_sectors():
    try:
        word = status(float(row["oxygen"]))
    except ValueError:
        word = "SENSOR FAULT"
    print(f"{row['sector']:<11}{word}")
```

```console run
python -m outpost
```

```output
Outpost 9 software 0.1.0
habitat    OK
greenhouse OK
garage     WARNING
lab        SENSOR FAULT
airlock    EVACUATE
```

## Pro tips

- Use `python -m pip`, never plain `pip`. It guarantees you install into the Python you're running.
- An import inside `__init__.py` runs for everyone who imports any part of the package. Keep that file light.
- Circular imports (A imports B, B imports A) are a design smell. Move the shared piece into a third module.
- If `ImportError` names your own file, check whether you gave it the name of a standard module.

## When it breaks

- `ImportError: attempted relative import with no known parent package`: you ran the file directly. Use `python -m outpost`.
- `ModuleNotFoundError: No module named 'outpost'`: you're in the wrong folder. Run it from `outpost9`.
