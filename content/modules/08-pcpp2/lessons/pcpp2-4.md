---
kind: lesson
id: pcpp2-4
title: Machines that register themselves
order: 4
section: OOP and metaprogramming
weight: 13%
---

## The big idea

Other teams keep building new robots for the base. You don't want to edit your code each time. What if every new robot class signed itself in the moment it was written? Python can do that. And what if a robot from another company fits your system without inheriting from anything of yours? That works too.

## Trainer notes

Name badges at a door. Each trainee who "defines a class" must sign the visitor book with a skill before entering. Two with the same skill? The second is refused. Then a stranger with no badge can clearly do the job, and you ask: family, or shape?

## What you need to know

### Nominal and structural types

Objectives: 4.1

Nominal typing goes by family: you're a `Channel` because you inherit from it. Structural typing goes by shape: anything with the right methods fits. `typing.Protocol` describes a shape, and checkers verify it with no inheritance.

```python
from typing import Protocol
class CanMove(Protocol):
    def move(self, steps: int) -> str: ...
class Goat:                                 # never heard of CanMove
    def move(self, steps): return f"goat hops {steps}"
def send_out(thing: CanMove) -> str: return thing.move(3)
print(send_out(Goat()))
```

```output
goat hops 3
```

Use an ABC when you share code and control the family. Use a Protocol to accept other people's classes.

### Checking types at run time

Objectives: 4.2

`@runtime_checkable` lets `isinstance` test a Protocol, but it only checks that the methods exist, not their signatures. `ABC.register(Other)` declares a class a virtual subclass without checking anything. mypy and pyright catch the rest before you run.

```python
from abc import ABC, abstractmethod
from typing import Protocol, runtime_checkable
@runtime_checkable
class Charges(Protocol):
    def charge(self, hours: int) -> None: ...
class Lamp:
    def charge(self): pass                 # wrong signature, still passes
class Tool(ABC):
    @abstractmethod
    def use(self): ...
Tool.register(Lamp)
print(isinstance(Lamp(), Charges), issubclass(Lamp, Tool), hasattr(Lamp, "use"))
```

```output
True True False
```

### `__new__`, the MRO and metaclasses

Objectives: 4.3

`__new__` creates the object and `__init__` fills it in. You need `__new__` for immutable types and singletons. If it returns some other type, `__init__` is skipped. C3 linearization builds the MRO: children before parents, parents in the order listed, and the same relative order everywhere.

A metaclass controls class creation. If two parents have unrelated metaclasses, you get a metaclass conflict, and need one that inherits from both.

```python
class Celsius(float):
    def __new__(cls, value): return super().__new__(cls, max(value, -273.15))
print(Celsius(-500))
class Meta(type):
    def __call__(cls, *args):                      # runs when you write Pilot()
        if not hasattr(cls, "_one"): cls._one = super().__call__(*args)
        return cls._one
class Pilot(metaclass=Meta): pass
print(Pilot() is Pilot())
class X: pass
class Y(X): pass
try: type("Z", (X, Y), {})
except TypeError as e: print(str(e).splitlines()[0][:52])
```

```output
-273.15
True
Cannot create a consistent method resolution order (
```

### `__init_subclass__` and registries

Objectives: 4.4

`__init_subclass__` runs in the parent each time someone writes a subclass, and can take keyword options from the class line. It covers most of what people use metaclasses for, with far less confusion. `__prepare__` belongs to metaclasses: it supplies the namespace before the class body runs, for instance to catch duplicate names.

```python
class Plugin:
    found = {}
    def __init_subclass__(cls, /, code, **options):
        super().__init_subclass__(**options)
        Plugin.found[code] = cls
class Drill(Plugin, code="D"): pass
class Arm(Plugin, code="A"): pass
print({k: v.__name__ for k, v in Plugin.found.items()})
```

```output
{'D': 'Drill', 'A': 'Arm'}
```

## Mission

```python file="outpost/robots.py" new
"""Robots that sign themselves in, plus a shape that outsiders can fit."""
from typing import Any, ClassVar, Protocol, runtime_checkable


@runtime_checkable
class Worker(Protocol):
    """The shape we need. Nobody has to inherit from it."""

    def job(self, target: str) -> str: ...


class Robot:
    """Write a subclass with a skill, and the base knows about it at once."""

    registry: ClassVar[dict[str, type["Robot"]]] = {}
    skill: ClassVar[str]

    def __init_subclass__(cls, *, skill: str, **options: Any) -> None:
        super().__init_subclass__(**options)
        if skill in Robot.registry:
            raise TypeError(f"{Robot.registry[skill].__name__} already covers {skill!r}")
        if not callable(getattr(cls, "job", None)):
            raise TypeError(f"{cls.__name__} needs a job() method")
        cls.skill = skill
        Robot.registry[skill] = cls


class DrillBot(Robot, skill="drill"):
    def job(self, target: str) -> str:
        return f"drilling {target}"


class WeldBot(Robot, skill="weld"):
    def job(self, target: str) -> str:
        return f"welding {target}"


class VisitingRover:
    """Built by another company. It has the right shape."""

    def job(self, target: str) -> str:
        return f"visiting rover carries {target}"


def assign(skill: str, target: str) -> str:
    try:
        worker: Worker = Robot.registry[skill]()  # type: ignore[assignment]
    except KeyError:
        known = ", ".join(sorted(Robot.registry))
        raise LookupError(f"nobody can {skill}. We have: {known}") from None
    return worker.job(target)


if __name__ == "__main__":
    print(assign("drill", "ice core 4"))
    print("rover fits:", isinstance(VisitingRover(), Worker), "| a string fits:", isinstance("hi", Worker))
    try:
        assign("cook", "dinner")
    except LookupError as error:
        print(error)
    try:

        class SecondDrill(Robot, skill="drill"):
            def job(self, target: str) -> str:
                return "me too"
    except TypeError as error:
        print("refused:", error)
```

```console run
python -m outpost.robots
```

```output
drilling ice core 4
rover fits: True | a string fits: False
nobody can cook. We have: drill, weld
refused: DrillBot already covers 'drill'
```

## Pro tips

- This registry is exactly how plug-in systems and AI agent tools work. You'll reuse it in the capstone.
- Decision ladder: plain function, class decorator, `__init_subclass__`, and only then a metaclass.
- `isinstance` on a Protocol is slow and shallow. Let the type checker do the work, and check at run time only at the edges.
- `super()` in cooperative classes needs `**options` passed along, or a sibling silently loses its arguments.

## When it breaks

- `TypeError: metaclass conflict`: a parent has its own metaclass. ABCs do, as they use `ABCMeta`.
- Plug-ins don't show up: a class registers only when its module is imported.
