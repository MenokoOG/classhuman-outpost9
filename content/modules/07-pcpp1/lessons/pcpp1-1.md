---
kind: lesson
id: pcpp1-1
title: Objects that feel built in
order: 1
section: Advanced OOP and core syntax
weight: 15%
---

## The big idea

You can write `3 + 4` or `len(name)` without thinking. What if you could write `battery + battery`, or `pack in rover`, and have it just work? Python lets your objects join its own language. The trick is special methods, and once you know them, your classes stop feeling like visitors.

## Trainer notes

Write syntax on one set of cards (`a + b`, `len(a)`, `a[0]`, `a()`, `x in a`) and method names on another. Race to match them. Then have teams invent a class where `+` makes no sense and explain why. Knowing when not to overload is the mature skill.

## What you need to know

### Special methods

Objectives: 1.1

Python turns syntax into method calls. `a + b` calls `a.__add__(b)`. If that returns `NotImplemented`, Python tries `b.__radd__(a)`. `print` uses `__str__`, and the console uses `__repr__`. `obj()` calls `__call__`, `obj[k]` calls `__getitem__`, and `x in obj` calls `__contains__`.

If you define `__eq__`, define `__hash__` too, or the object can't be a dictionary key.

```python
class Energy:
    def __init__(self, kwh): self.kwh = kwh
    def __add__(self, other):
        return Energy(self.kwh + other.kwh) if isinstance(other, Energy) else NotImplemented
    def __radd__(self, other): return self if other == 0 else NotImplemented
    def __eq__(self, other): return isinstance(other, Energy) and self.kwh == other.kwh
    def __hash__(self): return hash(self.kwh)
    def __repr__(self): return f"Energy({self.kwh})"
print(sum([Energy(3), Energy(4)]), Energy(3) == Energy(3), len({Energy(1), Energy(1)}))
```

```output
Energy(7) True 1
```

`sum` starts from 0, which is why `__radd__` matters.

### Decorators, in depth

Objectives: 1.2

You built decorators in the testing track. At this level, know all four shapes: a function decorating a function, one with arguments (three layers), a class used as a decorator (`__init__` and `__call__`), and a decorator applied to a class. Stacked decorators apply bottom up and run top down.

### Class and static methods

Objectives: 1.3

A class method receives `cls`, so subclasses build the right type from alternative constructors. A static method is a plain helper kept in the class.

```python
class Probe:
    def __init__(self, name): self.name = name
    @classmethod
    def from_code(cls, code): return cls(code.split("-")[1])
class IceProbe(Probe): pass
print(type(IceProbe.from_code("X-Nova")).__name__)
```

```output
IceProbe
```

### Properties and descriptors

Objectives: 1.4

`@property` makes a method look like an attribute, and a setter can check values. A descriptor is the reusable version: a class with `__get__` and `__set__` that guards any attribute you give it. `__set_name__` tells it which name it was given.

```python
class Percent:
    def __set_name__(self, owner, name): self.name = "_" + name
    def __get__(self, obj, owner=None): return self if obj is None else getattr(obj, self.name)
    def __set__(self, obj, value):
        if not 0 <= value <= 100: raise ValueError(f"{self.name[1:]} must be 0 to 100")
        setattr(obj, self.name, value)
class Suit:
    oxygen, power = Percent(), Percent()
    def __init__(self): self.oxygen, self.power = 100, 80
s = Suit(); s.oxygen = 55; print(s.oxygen, s.power)
try: s.power = 120
except ValueError as e: print(e)
```

```output
55 80
power must be 0 to 100
```

### Extending built-ins

Objectives: 1.5

You can subclass `list`, `dict` and `str`. But built-in methods written in C often skip your overrides: `dict.update` won't call your `__setitem__`. `collections.UserDict` and `UserList` do call it, so prefer them when you change behavior.

```python
from collections import UserDict
class D(dict):
    def __setitem__(self, k, v): super().__setitem__(k.upper(), v)
class U(UserDict):
    def __setitem__(self, k, v): super().__setitem__(k.upper(), v)
d, u = D(), U()
d.update(a=1); u.update(a=1)
print(d, u)
```

```output
{'a': 1} {'A': 1}
```

## Mission

```python file="outpost/units.py" new
"""Energy values and guarded attributes that read like plain Python."""
from collections import UserDict
from functools import total_ordering


@total_ordering
class Energy:
    """An amount of energy in kWh. Add, compare, scale and print it."""

    def __init__(self, kwh):
        self.kwh = float(kwh)

    @classmethod
    def from_joules(cls, joules):
        return cls(joules / 3.6e6)

    def __add__(self, other):
        return Energy(self.kwh + other.kwh) if isinstance(other, Energy) else NotImplemented

    def __radd__(self, other):
        return self if other == 0 else NotImplemented

    def __mul__(self, factor):
        return Energy(self.kwh * factor) if isinstance(factor, (int, float)) else NotImplemented

    __rmul__ = __mul__

    def __eq__(self, other):
        return self.kwh == other.kwh if isinstance(other, Energy) else NotImplemented

    def __lt__(self, other):
        return self.kwh < other.kwh if isinstance(other, Energy) else NotImplemented

    def __hash__(self):
        return hash(self.kwh)

    def __repr__(self):
        return f"Energy({self.kwh:g})"

    def __str__(self):
        return f"{self.kwh:g} kWh"


class Percent:
    """A descriptor: any attribute it guards must stay between 0 and 100."""

    def __set_name__(self, owner, name):
        self.name, self.slot = name, f"_{name}"

    def __get__(self, obj, owner=None):
        return self if obj is None else getattr(obj, self.slot)

    def __set__(self, obj, value):
        if not 0 <= value <= 100:
            raise ValueError(f"{self.name} must be 0 to 100, got {value}")
        setattr(obj, self.slot, value)


class Inventory(UserDict):
    """A dictionary of parts that ignores case and never goes below zero."""

    def __getitem__(self, key):
        return super().__getitem__(key.lower())

    def __setitem__(self, key, count):
        if count < 0:
            raise ValueError(f"not enough {key}")
        super().__setitem__(key.lower(), count)

    def __contains__(self, key):
        return key.lower() in self.data


if __name__ == "__main__":
    day = [Energy(40), Energy.from_joules(7.2e6), 2 * Energy(5)]
    print("total:", sum(day), "| biggest:", max(day), "|", day)
    parts = Inventory({"Filter": 2})
    parts["FILTER"] -= 1
    print(parts, "filter" in parts)
    try:
        parts["filter"] -= 5
    except ValueError as error:
        print("refused:", error)
```

```console run
python -m outpost.units
```

```output
total: 52 kWh | biggest: 40 kWh | [Energy(40), Energy(2), Energy(10)]
{'filter': 1} True
refused: not enough filter
```

## Pro tips

- Return `NotImplemented`, don't raise it. It's a value that tells Python "ask the other object".
- `functools.total_ordering` writes the other comparisons from `__eq__` and one of `<`, `<=`, `>` or `>=`.
- Write `__repr__` for every class. When there's no `__str__`, Python uses it for both, and debugging gets far easier.
- A property guards one attribute. When you copy the same property a second time, switch to a descriptor.

## When it breaks

- `RecursionError` in a setter: `self.level = value` inside the `level` setter calls itself. Store it in `self._level`.
- `TypeError: unhashable type`: you defined `__eq__` without `__hash__`.
