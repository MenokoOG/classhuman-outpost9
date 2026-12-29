---
kind: lesson
id: pcat-3
title: Upgrade your tools
order: 3
section: Assertions, context managers, decorators, and methods
weight: 11.9%
---

## The big idea

The best test tools in Python are built from three ideas: a statement that shouts when something is false, a block that always cleans up, and a wrapper that adds a power to any function. You'll build all three, and use them on the station itself.

## Trainer notes

Use a gift box. The function is the gift, the decorator is the wrapping. Wrap it twice and ask which layer you meet first when opening. Then match that to the order of stacked decorators.

## What you need to know

### Assertions

Objectives: 3.1

`assert test, message` raises `AssertionError` when the test is false. It's shorthand for `if not test: raise AssertionError(message)`. Running Python with `-O` removes asserts, so use them for tests and internal checks, never to validate user input.

Test doubles stand in for real parts so your asserts stay fast and predictable.

```python
level = 12
try:
    assert level >= 16, f"oxygen at {level}%"
except AssertionError as error:
    print("caught:", error)
assert (1 == 2, "oops") is not None     # careful: a tuple is always true
print("the line above checked nothing")
```

```output
caught: oxygen at 12%
the line above checked nothing
```

### with, and the code sandwich

Objectives: 3.2

Some work comes in a sandwich: open, use, close. The bread must always be there. `with` does that for you. `__enter__` runs first, and `__exit__` runs last even after an error. `contextlib.contextmanager` builds one from a generator with `yield` in the middle.

```python
from contextlib import contextmanager
@contextmanager
def airlock(name):
    print("open", name)
    try:
        yield name.upper()
    finally:
        print("seal", name)
try:
    with airlock("east") as lock:
        print("inside", lock)
        raise RuntimeError("alarm")
except RuntimeError as error:
    print("handled", error)
```

```output
open east
inside EAST
seal east
handled alarm
```

### Function decorators

Objectives: 3.3

A decorator takes a function and returns a new one. `@loud` above `def f` means `f = loud(f)`. `functools.wraps` keeps the original name. For options, add one more layer. Stacked decorators apply from the bottom up.

```python
from functools import wraps
def tag(word):
    def decorate(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            return f"<{word}>{func(*args, **kwargs)}</{word}>"
        return wrapper
    return decorate
@tag("b")
@tag("i")
def name():
    return "Teo"
print(name(), name.__name__)
```

```output
<b><i>Teo</i></b> name
```

### Class decorators

Objectives: 3.4

A class decorator receives the class and returns it, usually after adding something. A class can also act as a decorator if it has `__call__`.

```python
REGISTRY = {}
def register(cls):
    REGISTRY[cls.__name__] = cls
    return cls
@register
class Drone: pass
class CountCalls:
    def __init__(self, func): self.func, self.calls = func, 0
    def __call__(self, *a):
        self.calls += 1
        return self.func(*a)
@CountCalls
def ping(): return "pong"
ping(); ping()
print(list(REGISTRY), ping.calls)
```

```output
['Drone'] 2
```

### Three kinds of method

Objectives: 3.5

An instance method gets the object (`self`). A class method gets the class (`cls`) and is often used as a second way to build objects. A static method gets neither. It's a plain function that lives in the class because it belongs to the topic.

```python
class Temp:
    def __init__(self, c): self.c = c
    def hot(self): return self.c > 30
    @classmethod
    def from_f(cls, f): return cls((f - 32) * 5 / 9)
    @staticmethod
    def valid(c): return c >= -273.15
print(Temp.from_f(212).c, Temp(10).hot(), Temp.valid(-300))
```

```output
100.0 False False
```

## Mission

```python file="outpost/watch.py" new
"""Small tools for watching the station: count, retry, and quiet zones."""
from contextlib import contextmanager
from functools import wraps


def counted(func):
    """Remember how many times a function ran."""

    @wraps(func)
    def wrapper(*args, **kwargs):
        wrapper.calls += 1
        return func(*args, **kwargs)

    wrapper.calls = 0
    return wrapper


def retry(times, on=Exception):
    """Try again when a flaky part fails. The last failure is passed on."""

    def decorate(func):
        @wraps(func)
        def wrapper(*args, **kwargs):
            for attempt in range(1, times + 1):
                try:
                    return func(*args, **kwargs)
                except on:
                    if attempt == times:
                        raise

        return wrapper

    return decorate


@contextmanager
def low_power(machine, floor=20):
    """Warn if the work inside drains a machine below the floor."""
    before = machine._battery
    try:
        yield machine
    finally:
        after = machine._battery
        print(f"{machine.name}: {before}% -> {after}%", "LOW" if after < floor else "fine")


if __name__ == "__main__":
    from .machines import Drone

    answers = iter([TimeoutError(), TimeoutError(), "signal locked"])

    @retry(3, on=TimeoutError)
    @counted
    def call_earth():
        answer = next(answers)
        if isinstance(answer, Exception):
            raise answer
        return answer

    print(call_earth(), "after", call_earth.__wrapped__.calls, "tries")
    with low_power(Drone("Kestrel", 40)) as drone:
        print(drone.work())
```

```console run
python -m outpost.watch
```

```output
signal locked after 3 tries
Kestrel mapped the crater
Kestrel: 40% -> 10% LOW
```

## Pro tips

- Say decorators out loud as an assignment: `@retry(3)` above `call` means `call = retry(3)(call)`. Most confusion disappears.
- `assert (test, "message")` is always true, because it's a two-item tuple. Drop the brackets.
- Returning `True` from `__exit__` swallows the exception. Do that only on purpose.

## When it breaks

- `TypeError: 'NoneType' object is not callable`: your decorator forgot to `return wrapper`.
- Every function is called "wrapper" in the logs: you left out `@wraps`.
