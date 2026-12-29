---
kind: lesson
id: pcap-6
title: Check, share, and use AI well
order: 6
section: Testing, debugging, collaboration, and AI assistance
weight: 14%
---

## The big idea

From here on, other engineers depend on your code, and so does WREN, the station's AI assistant that writes suggestions. How do you trust any of it? You test it, you review it, and you keep a history of every change.

## Trainer notes

Plant three bugs in a copy of `machines.py` and give teams ten minutes to find them with tests only. Then swap roles: each team writes a change, and another team reviews it using the "useful comment" format. End with the PCAP practice exam.

## What you need to know

### Unit tests

Objectives: 6.1.1

A unit test runs one small piece and checks the answer. With `unittest`, you subclass `TestCase` and name methods `test_...`. `assertRaises` checks that an error happens when it should.

```python
import unittest
def hours(kg, crew): return kg / (crew * 0.035)
class TestHours(unittest.TestCase):
    def test_four_people(self):
        self.assertAlmostEqual(hours(14, 4), 100)
    def test_nobody_home(self):
        with self.assertRaises(ZeroDivisionError):
            hours(14, 0)
result = unittest.TextTestRunner(stream=open("out.txt", "w")).run(unittest.defaultTestLoader.loadTestsFromTestCase(TestHours))
print(result.testsRun, "run,", len(result.failures), "failed")
```

```output
2 run, 0 failed
```

### Debugging

Objectives: 6.1.2

Read the traceback from the bottom: the last line is what happened, and the lines above show where. Then reproduce it, narrow it down, form one guess and test it. `breakpoint()` pauses the program in the debugger. Type `n` for next line, `s` to step in, `p x` to print x, `c` to continue.

```python
import traceback
def deck(level): return 100 / level
try:
    deck(0)
except ZeroDivisionError:
    print(traceback.format_exc().strip().splitlines()[-1])
```

```output
ZeroDivisionError: division by zero
```

### Version control

Objectives: 6.2.1

Git records snapshots of your project, called commits. A branch is a private line of work. You merge it back when it's ready. A remote, such as GitHub, is a shared copy: `push` sends and `pull` receives. A conflict means two people changed the same lines and a human has to choose.

```console
git init
git switch -c add-scan-order
git add outpost/commander.py
git commit -m "Add the scan order"
git push -u origin add-scan-order
git log --oneline
```

### Review and continuous integration

Objectives: 6.2.2

A pull request asks others to read your change before it's merged. Good review comments are specific, kind and about the code. Continuous integration (CI) runs the tests automatically on every push, so broken code is caught in minutes.

```text
Weak comment:   "This is wrong."
Useful comment: "hours_left(14, crew=0) divides by zero.
                 Could we raise ValueError and add a test?"
```

### Asking AI for code

Objectives: 6.3.1

Give the assistant what you'd give a new colleague: the goal, the inputs and outputs, the limits, and an example. Ask for one thing at a time. Ask it to explain parts you can't explain yourself.

```text
Write a Python function sols_to_days(sols: int) -> float.
A sol is 24 h 40 min. Raise ValueError for negative input.
Example: sols_to_days(36) returns 37.0
Use only the standard library. Include two unit tests.
```

### Checking AI code

Objectives: 6.3.2

AI code can look perfect and be wrong. Run it, test the edges, read every line, and check that any package it names is real before you install it. Don't paste secrets or private data into a prompt. Whoever commits the code owns it.

```python
def average(values):            # an assistant wrote this
    return sum(values) / len(values)
for case in ([2, 4], [5], []):  # you test the edges
    try:
        print(case, average(case))
    except ZeroDivisionError:
        print(case, "crashes. Decide what an empty list should do.")
```

```output
[2, 4] 3.0
[5] 5.0
[] crashes. Decide what an empty list should do.
```

## Mission

```python file="tests/__init__.py" new

```

```python file="tests/test_machines.py" new
"""Prove the machines behave, including when things go wrong."""
import unittest

from outpost.airlock import Airlock
from outpost.errors import AirlockError
from outpost.machines import Drone, Fleet, Machine, Rover


class TestMachines(unittest.TestCase):
    def test_rover_work_costs_power(self):
        rover = Rover("Pebble", battery=20)
        self.assertIn("rock-1", rover.work())
        self.assertIn("too low", rover.work())

    def test_rovers_do_not_share_samples(self):
        first, second = Rover("A"), Rover("B")
        first.work()
        self.assertEqual(second.samples, [])

    def test_bad_battery_is_refused(self):
        with self.assertRaises(ValueError):
            Machine("Pump", battery=150)

    def test_fleet_runs_every_machine(self):
        self.assertEqual(len(Fleet(Rover("A"), Drone("B")).shift()), 2)


class TestAirlock(unittest.TestCase):
    def test_outer_door_stays_shut_under_pressure(self):
        with self.assertRaises(AirlockError):
            Airlock(pressure=101).open_outer()

    def test_door_seals_even_after_a_failure(self):
        lock = Airlock()

        def lost():
            raise TimeoutError

        with self.assertRaises(AirlockError):
            lock.spacewalk(lost)
        self.assertTrue(lock.sealed)


if __name__ == "__main__":
    unittest.main()
```

```console run
python -m unittest
```

```output
......
----------------------------------------------------------------------
Ran 6 tests

OK
```

## Pro tips

- Test the edges: zero, one, empty, negative, huge. Bugs live at the borders.
- When you fix a bug, write the test that would have caught it first. Watch it fail, then fix.
- Commit small. "Add the scan order" is reviewable. "Changes" isn't.
- On AI questions, the right answer almost always keeps a human responsible for checking.

## When it breaks

- "Ran 0 tests": the file or method name doesn't start with `test`.
- `assertEqual(0.1 + 0.2, 0.3)` fails. Use `assertAlmostEqual` for floats.
