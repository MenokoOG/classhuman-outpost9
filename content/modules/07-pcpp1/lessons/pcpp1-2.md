---
kind: lesson
id: pcpp1-2
title: Contracts and warning chains
order: 2
section: Abstract classes, metaclasses, and exception groups
weight: 12%
---

## The big idea

Three crews are building three radios. How do you make sure every one has a `send` button before launch day? You write a contract. An abstract class says "you must have these parts", and Python refuses to build anything that breaks the promise.

## Trainer notes

Write a contract on the board: "Every pizza shop must be able to take an order and deliver." Teams create wildly different shops that keep the contract. Then one team leaves out delivery, and you refuse to open their shop. That's `TypeError` from an ABC.

## What you need to know

### Abstract classes

Objectives: 2.1

Inherit from `ABC` and mark methods with `@abstractmethod`. You can't create an object until every abstract method is filled in. An abstract method may still have a body that subclasses reach with `super()`.

```python
from abc import ABC, abstractmethod
class Radio(ABC):
    @abstractmethod
    def send(self, text): ...
    def shout(self, text): return self.send(text.upper())
class Laser(Radio):
    def send(self, text): return f"~{text}~"
print(Laser().shout("hello"))
try: Radio()
except TypeError as error: print(error)
```

```output
~HELLO~
Can't instantiate abstract class Radio without an implementation for abstract method 'send'
```

### Metaprogramming

Objectives: 2.2

Classes are objects too, and `type` makes them. `type(name, bases, attributes)` builds a class while the program runs. A metaclass is a subclass of `type` that steps in when classes are created. You'll rarely need one. `__init_subclass__` or a class decorator usually does the job.

```python
Rover = type("Rover", (), {"wheels": 6, "beep": lambda self: "beep"})
print(Rover().beep(), Rover.wheels, type(Rover).__name__)
class Shouty(type):
    def __new__(mcls, name, bases, ns):
        return super().__new__(mcls, name, bases, {k if k.startswith("_") else k.upper(): v for k, v in ns.items()})
class Settings(metaclass=Shouty):
    speed = 5
print(Settings.SPEED, hasattr(Settings, "speed"))
```

```output
beep 6 type
5 False
```

### Chained exceptions

Objectives: 2.3

Raise inside an `except` block and Python records the first error as `__context__` (implicit). `raise X from error` sets `__cause__` (explicit). `raise X from None` hides the original in the traceback. `error.__traceback__` holds the trail, and `error.add_note("...")` attaches extra detail.

```python
def load():
    try: int("x")
    except ValueError as error:
        problem = RuntimeError("bad config")
        problem.add_note("check settings.ini, line 3")
        raise problem from error
try: load()
except RuntimeError as e:
    print(e, "|", repr(e.__cause__), "|", e.__notes__)
```

```output
bad config | ValueError("invalid literal for int() with base 10: 'x'") | ['check settings.ini, line 3']
```

### Exception groups

Objectives: 2.4

Sometimes several things fail at once. `ExceptionGroup("message", [errors])` carries them together. `except*` handles the matching ones and lets the rest continue. Several `except*` blocks can run for one group.

```python
try:
    raise ExceptionGroup("launch checks", [ValueError("fuel"), OSError("radio"), ValueError("hatch")])
except* ValueError as group:
    print("values:", [str(e) for e in group.exceptions])
except* OSError as group:
    print("system:", len(group.exceptions))
```

```output
values: ['fuel', 'hatch']
system: 1
```

## Mission

```python file="outpost/comms.py" new
"""Three ways to reach Earth, one contract, and honest failure reports."""
from abc import ABC, abstractmethod

from .errors import OutpostError


class LinkDown(OutpostError):
    """A channel couldn't deliver a message."""


class Channel(ABC):
    """Every channel must say its name and be able to send."""

    @property
    @abstractmethod
    def name(self): ...

    @abstractmethod
    def _transmit(self, text): ...

    def send(self, text):
        """Shared behavior: turn any low-level error into LinkDown."""
        try:
            return f"{self.name}: {self._transmit(text)}"
        except OSError as cause:
            error = LinkDown(f"{self.name} failed")
            error.add_note(f"message was {text!r}")
            raise error from cause


class Laser(Channel):
    name = "laser"

    def _transmit(self, text):
        raise TimeoutError("dust in the beam")


class Relay(Channel):
    name = "relay"

    def _transmit(self, text):
        return f"queued {len(text)} characters"


class Shortwave(Channel):
    name = "shortwave"

    def _transmit(self, text):
        raise ConnectionError("antenna frozen")


def broadcast(text, channels):
    """Try every channel. Report all failures together, not just the first."""
    sent, failures = [], []
    for channel in channels:
        try:
            sent.append(channel.send(text))
        except LinkDown as error:
            failures.append(error)
    if failures:
        raise ExceptionGroup(f"{len(failures)} of {len(channels)} channels failed, sent: {sent}", failures)
    return sent


if __name__ == "__main__":
    try:
        broadcast("Storm coming, all safe", [Laser(), Relay(), Shortwave()])
    except* LinkDown as group:
        print(group.message)
        for error in group.exceptions:
            print(f"  {error} because {error.__cause__} ({error.__notes__[0]})")
```

```console run
python -m outpost.comms
```

```output
2 of 3 channels failed, sent: ['relay: queued 22 characters']
  laser failed because dust in the beam (message was 'Storm coming, all safe')
  shortwave failed because antenna frozen (message was 'Storm coming, all safe')
```

## Pro tips

- `send` is a template method: the parent fixes the steps and children fill in one of them. Watch for it in real codebases, because it's everywhere.
- Put `@property` outside and `@abstractmethod` inside. The abstract marker always goes closest to the function.
- `__cause__` comes from your `from`. `__context__` is what Python noticed by itself.
- Before you write a metaclass, try a class decorator, then `__init_subclass__`. If both work, you didn't need one.

## When it breaks

- `TypeError: Can't instantiate abstract class ... without an implementation for`: the message names the missing method.
- `SyntaxError: cannot have both 'except' and 'except*' on the same 'try'`: choose one kind.
