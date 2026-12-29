---
kind: lesson
id: pcap-2
title: Survive the unexpected
order: 2
section: Exceptions
weight: 12%
---

## The big idea

On Mars, things fail. Good software doesn't pretend otherwise. It fails loudly, says exactly what went wrong, and always closes the airlock behind it.

You already know how to catch errors. Now you'll make your own, so the station can say `SensorFault` where it used to say a vague `ValueError`.

## Trainer notes

Act it out: a runner carries an "error" card up a line of people (the call stack) until someone holds a matching "except" card. Then add a "finally" person who shuts a door every single time.

## What you need to know

### Exception objects

Objectives: 2.1.1

`except ValueError as error` gives you the exception object. `error.args` holds what was passed in. One `except` can take a tuple of types. The name is deleted when the block ends.

```python
for bad in ("x", None):
    try:
        int(bad)
    except (ValueError, TypeError) as error:
        print(type(error).__name__, error.args)
```

```output
ValueError ("invalid literal for int() with base 10: 'x'",)
TypeError ("int() argument must be a string, a bytes-like object or a real number, not 'NoneType'",)
```

### else and finally

Objectives: 2.1.2

`else` runs only if the `try` had no exception. `finally` always runs, whether there was an error, no error, or a `return`. Use it for clean-up.

```python
def cycle(ok):
    try:
        print("open", end=" ")
        if not ok:
            raise RuntimeError
    except RuntimeError:
        print("fault", end=" ")
    else:
        print("fine", end=" ")
    finally:
        print("close")
cycle(True)
cycle(False)
```

```output
open fine close
open fault close
```

### The family tree

Objectives: 2.1.3

Exceptions are classes in a tree. Catching a parent catches all its children. `BaseException` is the root. `Exception` is under it and covers ordinary errors. `KeyboardInterrupt` and `SystemExit` sit outside `Exception` on purpose, so Ctrl+C still works.

```python
print(issubclass(ZeroDivisionError, ArithmeticError))
print(issubclass(IndexError, LookupError), issubclass(KeyError, LookupError))
print(issubclass(FileNotFoundError, OSError))
print(issubclass(KeyboardInterrupt, Exception))
```

```output
True
True True
True
False
```

### Raise and propagate

Objectives: 2.1.4

`raise` starts an exception. If a function doesn't catch it, it travels up to the caller, then the caller's caller. A bare `raise` inside `except` sends the same error onward.

```python
def sensor():
    raise ValueError("no signal")
def deck():
    try:
        sensor()
    except ValueError:
        print("deck saw it")
        raise
try:
    deck()
except ValueError as error:
    print("bridge got:", error)
```

```output
deck saw it
bridge got: no signal
```

`assert condition, message` raises `AssertionError` when the condition is false. Python skips asserts when run with `-O`, so never use them to check user input.

### Your own exceptions

Objectives: 2.2.1

Subclass `Exception`. Give your project one base class so callers can catch everything from it with one line. `raise New from old` keeps the original cause.

```python
class OutpostError(Exception):
    pass
class SensorFault(OutpostError):
    def __init__(self, sector, raw):
        super().__init__(f"{sector}: unreadable value {raw!r}")
        self.sector = sector
try:
    try:
        float("ERR")
    except ValueError as cause:
        raise SensorFault("lab", "ERR") from cause
except OutpostError as error:
    print(error, "|", error.sector, "|", type(error.__cause__).__name__)
```

```output
lab: unreadable value 'ERR' | lab | ValueError
```

## Mission

```python file="outpost/errors.py" new
"""Every error the station can raise on purpose."""


class OutpostError(Exception):
    """Base class, so callers can catch all station errors at once."""


class SensorFault(OutpostError):
    """A sensor sent something that isn't a reading."""

    def __init__(self, sector, raw):
        super().__init__(f"{sector}: unreadable value {raw!r}")
        self.sector = sector


class AirlockError(OutpostError):
    """The airlock refused an unsafe action."""
```

```python file="outpost/airlock.py" new
"""An airlock that refuses unsafe doors and always seals itself."""
from .errors import AirlockError


class Airlock:
    def __init__(self, pressure=101):
        self.pressure = pressure
        self.sealed = True

    def open_outer(self):
        if self.pressure > 5:
            raise AirlockError(f"outer door locked at {self.pressure} kPa")
        self.sealed = False

    def spacewalk(self, job):
        """Run a job outside, then seal the door no matter what happened."""
        self.pressure = 0
        self.open_outer()
        try:
            result = job()
        except TimeoutError as cause:
            raise AirlockError("spacewalk ran out of time") from cause
        else:
            return result
        finally:
            self.sealed = True
            self.pressure = 101


if __name__ == "__main__":
    lock = Airlock()
    try:
        lock.open_outer()
    except AirlockError as error:
        print("Refused:", error)

    print("Result:", lock.spacewalk(lambda: "antenna fixed"))

    def lost():
        raise TimeoutError("tether alarm")

    try:
        lock.spacewalk(lost)
    except AirlockError as error:
        print("Aborted:", error, "| cause:", error.__cause__)
    print("Sealed:", lock.sealed)
```

```python file="outpost/storage.py" replace
"""Read the station's data files."""
import csv

from .errors import SensorFault


def load_sectors(path="data/sensors.csv"):
    """Return one dictionary per sector, exactly as it is in the file."""
    with open(path, newline="", encoding="utf-8") as f:
        return list(csv.DictReader(f))


def oxygen_of(row):
    """Oxygen as a number, or a SensorFault that names the sector."""
    try:
        return float(row["oxygen"])
    except ValueError as cause:
        raise SensorFault(row["sector"], row["oxygen"]) from cause
```

```console run
python -m outpost.airlock
```

```output
Refused: outer door locked at 101 kPa
Result: antenna fixed
Aborted: spacewalk ran out of time | cause: tether alarm
Sealed: True
```

## Pro tips

- Order matters. `except Exception` above `except ValueError` makes the second one unreachable.
- Keep the `try` block to the one or two lines that can fail. A big block catches errors you never meant to hide.
- A `return` in `finally` swallows any exception. Python 3.14 warns about it.
- Exam habit: for try questions, write the path as letters (T, E, L, F). `finally` is always last.

## When it breaks

- `except ValueError or TypeError` catches only `ValueError`. Use a tuple.
- An empty `except: pass` hides the bug you'll spend tomorrow looking for.
