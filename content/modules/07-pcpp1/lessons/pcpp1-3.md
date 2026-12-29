---
kind: lesson
id: pcpp1-3
title: Records that travel
order: 3
section: Data modeling, object mechanics, and type systems
weight: 19%
---

## The big idea

A mission plan has to survive a trip: from Python to a file, across space, and back into Python with nothing lost. You'll model missions as neat data classes, save them in formats Earth can read, and make sure a power cut can't leave half a file.

## Trainer notes

Play "telephone" with a mission card. One person describes it in JSON, the next rebuilds the card, the next writes XML, the next rebuilds. Compare the first card with the last. Whatever got lost was missing from the format.

## What you need to know

### Shallow and deep copies

Objectives: 3.1

Assignment copies nothing. A shallow copy makes a new outer object that shares the inner ones. A deep copy duplicates everything, all the way down.

```python
import copy
plan = {"crew": ["Teo"]}
shallow, deep = copy.copy(plan), copy.deepcopy(plan)
plan["crew"].append("Lin")
print(shallow["crew"], deep["crew"])
```

```output
['Teo', 'Lin'] ['Teo']
```

### Pickle and shelve

Objectives: 3.2

`pickle` turns almost any Python object into bytes and back. `dump` and `load` use files, while `dumps` and `loads` use bytes. `shelve` is a dictionary saved on disk. Lambdas, open files and connections can't be pickled.

Never unpickle data you don't trust. Loading a pickle can run code.

```python
import pickle, shelve
data = pickle.dumps({"sol": 9, "ok": (1, 2)})
print(type(data).__name__, pickle.loads(data))
with shelve.open("memory") as box:
    box["rover"] = ["rock-1"]
    box["rover"].append("lost")          # changes a copy, not the saved list
    print(box["rover"])
```

```output
bytes {'sol': 9, 'ok': (1, 2)}
['rock-1']
```

### CSV, JSON and XML

Objectives: 3.3

You know CSV and JSON. For custom types in JSON, pass a `default` function that explains how to convert them. XML is a tree of tags. `xml.etree.ElementTree` builds and searches it: `find`, `findall`, `.text`, `.get("attribute")`. For XML from strangers, use the `defusedxml` package.

```python
import json, xml.etree.ElementTree as ET
from datetime import date
print(json.dumps({"day": date(2087, 1, 5)}, default=str))
root = ET.fromstring('<fleet><rover id="7">Pebble</rover><rover id="8">Dune</rover></fleet>')
print([(r.get("id"), r.text) for r in root.findall("rover")])
ET.SubElement(root, "drone").text = "Kestrel"
print(ET.tostring(root, encoding="unicode")[-35:])
```

```output
{"day": "2087-01-05"}
[('7', 'Pebble'), ('8', 'Dune')]
over><drone>Kestrel</drone></fleet>
```

### Type hints

Objectives: 3.4

Hints say what you intend. Python ignores them at run time, and tools such as mypy check them. Use `list[int]`, `dict[str, float]`, `str | None`, `Callable[[int], str]`, and `Literal`. `def first[T](items: list[T]) -> T` is a generic function.

```python
def label(level: float, names: dict[str, str] | None = None) -> str:
    return (names or {}).get("low", "LOW") if level < 19 else "OK"
print(label(12), label.__annotations__["return"])
print(label("9" and 20))       # hints don't stop anything at run time
```

```output
LOW <class 'str'>
OK
```

### Dataclasses

Objectives: 3.5

`@dataclass` writes `__init__`, `__repr__` and `__eq__` for you. Use `field(default_factory=list)` for changeable defaults. `frozen=True` makes it read-only and hashable, `order=True` adds comparisons, and `__post_init__` checks values.

```python
from dataclasses import dataclass, field, asdict, replace
@dataclass(frozen=True, order=True)
class Site:
    risk: int
    name: str = field(compare=False)
a = Site(3, "crater")
b = replace(a, risk=1)
print(min(a, b), asdict(b))
```

```output
Site(risk=1, name='crater') {'risk': 1, 'name': 'crater'}
```

### Context managers

Objectives: 3.6

`__enter__` returns what `as` receives. `__exit__(type, value, traceback)` always runs, and returning `True` swallows the error. `contextlib` adds `contextmanager`, `suppress`, `closing` and `redirect_stdout`.

```python
from contextlib import suppress
class Timer:
    def __enter__(self): self.events = ["start"]; return self
    def __exit__(self, kind, value, trace):
        self.events.append(kind.__name__ if kind else "clean")
with suppress(KeyError), Timer() as t:
    {}["x"]
print(t.events)
```

```output
['start', 'KeyError']
```

## Mission

```python file="outpost/missions.py" new
"""Mission records: typed, checked, and safe to send to Earth."""
import json
import os
import xml.etree.ElementTree as ET
from collections.abc import Iterator
from contextlib import contextmanager
from dataclasses import asdict, dataclass, field
from pathlib import Path
from typing import Literal, Self, TextIO

Status = Literal["planned", "active", "done"]


@dataclass(slots=True)
class Mission:
    code: str
    goal: str
    sol: int
    status: Status = "planned"
    crew: list[str] = field(default_factory=list)

    def __post_init__(self) -> None:
        if self.sol < 1:
            raise ValueError("a mission can't start before sol 1")

    def to_xml(self) -> str:
        root = ET.Element("mission", code=self.code, sol=str(self.sol), status=self.status)
        ET.SubElement(root, "goal").text = self.goal
        for name in self.crew:
            ET.SubElement(root, "member").text = name
        return ET.tostring(root, encoding="unicode")

    @classmethod
    def from_xml(cls, text: str) -> Self:
        root = ET.fromstring(text)
        return cls(
            code=root.get("code", ""),
            goal=root.findtext("goal", ""),
            sol=int(root.get("sol", "1")),
            status=root.get("status", "planned"),  # type: ignore[arg-type]
            crew=[member.text or "" for member in root.findall("member")],
        )


@contextmanager
def atomic_write(path: Path) -> Iterator[TextIO]:
    """Write to a side file, then swap it in. A crash leaves the old file whole."""
    side = path.with_suffix(".part")
    try:
        with side.open("w", encoding="utf-8") as f:
            yield f
        os.replace(side, path)
    finally:
        side.unlink(missing_ok=True)


def save(missions: list[Mission], path: Path) -> None:
    with atomic_write(path) as f:
        json.dump([asdict(m) for m in missions], f, indent=2)


def load(path: Path) -> list[Mission]:
    return [Mission(**record) for record in json.loads(path.read_text(encoding="utf-8"))]


if __name__ == "__main__":
    target = Path("data/missions.json")
    ice = Mission("ICE-1", "Drill for ice", sol=64, crew=["Lin", "Sol"])
    save([ice, Mission("MAP-2", "Map the canyon", sol=70)], target)
    print("JSON round trip:", load(target)[0] == ice)
    print("XML round trip: ", Mission.from_xml(ice.to_xml()) == ice)
    try:
        with atomic_write(target) as f:
            f.write("[half a fi")
            raise RuntimeError("power cut")
    except RuntimeError as error:
        print(f"{error}: the file still has {len(load(target))} missions")
```

```console run
python -m pip install mypy ; python -m outpost.missions ; mypy --strict outpost/missions.py
```

```output
JSON round trip: True
XML round trip:  True
power cut: the file still has 2 missions
Success: no issues found in 1 source file
```

## Pro tips

- "Round trip" is the best single test for any save format: save, load, compare.
- `slots=True` on a dataclass saves memory and turns a misspelled attribute into an error.
- Rule of thumb: JSON to talk to others, pickle only for your own short-lived files, a database when many people write.
- Type the edges first: function inputs and outputs. Inside short functions, the tools work it out.

## When it breaks

- `ValueError: mutable default <class 'list'> for field crew is not allowed`: use `default_factory`.
- `TypeError: non-default argument follows default argument`: put fields without defaults first.
- `FrozenInstanceError`: that's `frozen=True` doing its job. Use `replace()`.
