---
kind: lesson
id: pcpp2-3
title: Small, sharp, and tidy
order: 3
section: Advanced data structures and module architecture
weight: 13%
---

## The big idea

A million sensor readings arrive every sol, so each object has to be tiny. And your package now has forty modules, so its front door has to be clear. This lesson works at both scales: the inside of one object, and the outside of a whole library.

## Trainer notes

Weigh it for real: create a million objects with and without slots and show the memory in the system monitor. Then ask teams to write the "menu" (`__all__`) for a package they know. The arguments about what to leave out are the point.

## What you need to know

### More of the data model

Objectives: 3.1

`__format__` controls what happens after the colon in an f-string. `__bytes__` backs `bytes(obj)`. `__bool__` decides truth, falling back to `__len__`. `__index__` lets an object be used as an index.

```python
class Temp:
    def __init__(self, c): self.c = c
    def __format__(self, spec):
        return f"{self.c * 9 / 5 + 32:.0f}F" if spec == "f" else format(self.c, spec or ".1f") + "C"
    def __bytes__(self): return round(self.c * 10).to_bytes(2, "big", signed=True)
t = Temp(-63.2)
print(f"{t} {t:f} {t:.3f}", bytes(t))
```

```output
-63.2C -82F -63.200C b'\xfd\x88'
```

### `__dict__` and `__slots__`

Objectives: 3.2

Normally each object carries a dictionary of its attributes. `__slots__` replaces it with fixed places: less memory, slightly faster access, and typos become errors. The price is no new attributes, no weak references unless you list `__weakref__`, and trouble when two parents both have non-empty slots. If any parent lacks `__slots__`, the dictionary comes back.

```python
class A: 
    __slots__ = ("x",)
class B(A): pass                    # forgot slots, so it has a __dict__ again
a, b = A(), B()
b.anything = 1
print(hasattr(a, "__dict__"), hasattr(b, "__dict__"))
try: a.y = 1
except AttributeError: print("refused")
```

```output
False True
refused
```

### Namespaces and lazy imports

Objectives: 3.3

Names are looked up in LEGB order: Local, Enclosing, Global, Built-in. `globals()` and `locals()` show them as dictionaries, and `dir()` lists names. A star import can silently replace yours. A lazy import waits until something is first used, which speeds up start-up. The price is that a missing package fails later.

```python
x = "global"
def outer():
    x = "enclosing"
    def inner(): return x
    return inner()
print(outer(), globals()["x"])
from math import *
pow = pow(2, 3)          # which pow? math's, so a float
print(pow)
```

```output
enclosing global
8.0
```

### A clear front door

Objectives: 3.4

`__all__` in `__init__.py` names the public API and limits `import *`. A module-level `__getattr__(name)` runs when a name isn't found, which is how you do lazy loading and polite deprecation. `__dir__` keeps auto-complete honest. Everything else is private: rename it freely.

## Mission

```python file="outpost/telemetry.py" new
"""One sensor reading, packed small enough to keep millions."""
import struct
import sys
from typing import Self

PACKING = struct.Struct(">Hhh")  # sol, temperature x 10, pressure x 10


class Reading:
    """Fixed fields and no per-object dictionary."""

    __slots__ = ("sol", "temp_c", "kpa")

    def __init__(self, sol: int, temp_c: float, kpa: float) -> None:
        self.sol, self.temp_c, self.kpa = sol, temp_c, kpa

    def __bytes__(self) -> bytes:
        return PACKING.pack(self.sol, round(self.temp_c * 10), round(self.kpa * 10))

    @classmethod
    def from_bytes(cls, data: bytes) -> Self:
        sol, temp, kpa = PACKING.unpack(data)
        return cls(sol, temp / 10, kpa / 10)

    def __format__(self, spec: str) -> str:
        match spec:
            case "" | "short":
                return f"sol {self.sol}: {self.temp_c:.1f}C"
            case "csv":
                return f"{self.sol},{self.temp_c},{self.kpa}"
        raise ValueError(f"unknown format {spec!r}")

    def __repr__(self) -> str:
        return f"Reading(sol={self.sol}, temp_c={self.temp_c}, kpa={self.kpa})"

    def __eq__(self, other: object) -> bool:
        return isinstance(other, Reading) and bytes(self) == bytes(other)

    def __hash__(self) -> int:
        return hash(bytes(self))


if __name__ == "__main__":

    class Loose:
        def __init__(self, sol: int, temp_c: float, kpa: float) -> None:
            self.sol, self.temp_c, self.kpa = sol, temp_c, kpa

    tidy, loose = Reading(42, -63.2, 0.6), Loose(42, -63.2, 0.6)
    print(f"{tidy} | {tidy:csv}")
    print("on the wire:", bytes(tidy).hex(), "| same after the trip:", Reading.from_bytes(bytes(tidy)) == tidy)
    print("slots smaller:", sys.getsizeof(tidy) < sys.getsizeof(loose) + sys.getsizeof(loose.__dict__))
```

```python file="outpost/__init__.py" replace
"""Outpost 9: the software that keeps a Mars base alive.

Only the names in __all__ are public. Everything else may change.
"""
from importlib import import_module
from typing import Any

VERSION = "1.0.0"
_LAZY = {"Reading": ".telemetry", "Mission": ".missions", "Energy": ".units", "status": ".life_support"}

__all__ = ["VERSION", *_LAZY]


def __getattr__(name: str) -> Any:
    """Load a public name the first time somebody asks for it."""
    if name in _LAZY:
        value = getattr(import_module(_LAZY[name], __name__), name)
        globals()[name] = value  # next time it's found directly
        return value
    raise AttributeError(f"module {__name__!r} has no attribute {name!r}")


def __dir__() -> list[str]:
    return sorted(__all__)
```

```python file="tools/check_api.py" new
"""Prove that the front door is lazy and lists only public names."""
import sys

import outpost

print("public:", dir(outpost))
print("telemetry loaded yet?", "outpost.telemetry" in sys.modules)
print(outpost.Reading(7, -20, 0.6))
print("and now?", "outpost.telemetry" in sys.modules)
try:
    outpost.Secret
except AttributeError as error:
    print(error)
```

```console run
python -m outpost.telemetry && python -m tools.check_api
```

```output
sol 42: -63.2C | 42,-63.2,0.6
on the wire: 002afd880006 | same after the trip: True
slots smaller: True
public: ['Energy', 'Mission', 'Reading', 'VERSION', 'status']
telemetry loaded yet? False
Reading(sol=7, temp_c=-20, kpa=0.6)
and now? True
module 'outpost' has no attribute 'Secret'
```

## Pro tips

- `@dataclass(slots=True)` gives you slots without the paperwork.
- `sys.getsizeof` counts only the outer object. For real totals, use `tracemalloc` on a million of them.
- Keep the public API small. Every public name is a promise you'll have to keep.
- `from pkg import *` obeys `__all__`. An ordinary import of a private name still works, because Python trusts adults.

## When it breaks

- `TypeError: multiple bases have instance lay-out conflict`: two parents with non-empty `__slots__`.
- `ValueError: 'x' in __slots__ conflicts with class variable`: you gave a slot a default value in the class body.
