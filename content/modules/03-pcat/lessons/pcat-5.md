---
kind: lesson
id: pcat-5
title: Fake the universe
order: 5
section: Advanced unit testing techniques
weight: 26.2%
---

## The big idea

You can't order a dust storm to test the storm alarm. You can't call Earth in every test either. So you fake them. A stunt double takes the dangerous part, and your code can't tell the difference.

## Trainer notes

Have one person play "Earth" with a script of replies on cards (`side_effect`). Another is the code calling Earth. A third keeps a tally of calls (`call_count`). Everyone sees that the mock is just a scripted actor with a notebook.

## What you need to know

### Fixtures for method, class and module

Objectives: 5.1

`setUp` runs per test. `setUpClass` runs once per class and needs `@classmethod`. `setUpModule` runs once per file. Share only expensive, read-only things.

```python
import unittest, sys
def setUpModule(): print("module", end=" ")
class T(unittest.TestCase):
    @classmethod
    def setUpClass(cls): print("class", end=" ")
    def setUp(self): print("test", end=" ")
    def test_a(self): pass
    def test_b(self): pass
unittest.defaultTestLoader.loadTestsFromModule(sys.modules["__main__"]).run(unittest.TestResult())
```

```output
module class test test
```

### Parameterized tests

Objectives: 5.2

`subTest` runs many inputs in one method. Every failure is reported, and the loop carries on.

```python
import unittest
class T(unittest.TestCase):
    def test_even(self):
        for n in (2, 3, 4, 5):
            with self.subTest(n=n):
                self.assertEqual(n % 2, 0)
r = unittest.TestResult(); T("test_even").run(r)
print(r.testsRun, "test,", len(r.failures), "failing inputs")
```

```output
1 test, 2 failing inputs
```

### Skipping

Objectives: 5.3

`@unittest.skip("why")` always skips. `skipIf` and `skipUnless` depend on a condition. `expectedFailure` marks a known bug: the test counts as fine while it fails, and complains if it starts passing.

```python
import unittest, sys
class T(unittest.TestCase):
    @unittest.skip("needs a real rover")
    def test_a(self): self.fail()
    @unittest.skipIf(sys.version_info < (3, 0), "old Python")
    def test_b(self): pass
    @unittest.expectedFailure
    def test_c(self): self.assertEqual(1, 2)
r = unittest.TestResult(); unittest.defaultTestLoader.loadTestsFromTestCase(T).run(r)
print(r.testsRun, len(r.skipped), len(r.expectedFailures), r.wasSuccessful())
```

```output
3 1 1 True
```

### Running only some tests

Objectives: 5.4

Pick by path, or by pattern with `-k`.

```console
python -m unittest tests.test_machines.TestAirlock
python -m unittest tests.test_machines.TestAirlock.test_door_seals_even_after_a_failure
python -m unittest -k battery -k airlock
python -m unittest discover -s tests -p "test_s*.py"
```

### Mock and MagicMock

Objectives: 5.5

A `Mock` accepts any call and remembers it. Set `return_value` for an answer, or `side_effect` for an error or a series of answers. `MagicMock` also supports special methods such as `len()` and `with`.

```python
from unittest.mock import Mock, MagicMock
radio = Mock()
radio.send.return_value = "ack"
print(radio.send("hello"), radio.send.call_count)
radio.send.assert_called_once_with("hello")
radio.read.side_effect = ["a", TimeoutError("lost")]
print(radio.read())
try: radio.read()
except TimeoutError as e: print(e)
box = MagicMock(); box.__len__.return_value = 3
print(len(box))
```

```output
ack 1
a
lost
3
```

### patch

Objectives: 5.6

`patch` swaps something for a mock while the test runs, then puts the real one back. Patch the name where it's used, not where it was defined. If `commander.py` says `from .storage import load_sectors`, patch `outpost.commander.load_sectors`.

```python
from unittest.mock import patch
import random
def launch_day(): return "go" if random.random() > 0.5 else "wait"
with patch("random.random", return_value=0.9):
    print(launch_day())
with patch("random.random", return_value=0.1):
    print(launch_day())
```

```output
go
wait
```

### Testing errors

Objectives: 5.7

Use `assertRaises` as a context manager to check the type, then look at `caught.exception`. `assertRaisesRegex` checks the message too. Also test what your code does after it catches an error.

```python
import unittest
def dock(speed):
    if speed > 5: raise ValueError(f"too fast: {speed}")
class T(unittest.TestCase):
    def test_fast(self):
        with self.assertRaises(ValueError) as caught: dock(9)
        self.assertIn("9", str(caught.exception))
        with self.assertRaisesRegex(ValueError, r"too fast: \d+"): dock(7)
r = unittest.TestResult(); T("test_fast").run(r); print(r.wasSuccessful())
```

```output
True
```

## Mission

```python file="tests/test_commander.py" new
"""The commander, tested with a fake planet."""
import unittest
from unittest.mock import Mock, patch

from outpost.commander import obey

FAKE_SECTORS = [
    {"sector": "dome", "oxygen": "21", "temp_c": "20"},
    {"sector": "cave", "oxygen": "12", "temp_c": "-40"},
    {"sector": "mast", "oxygen": "???", "temp_c": "-60"},
]


class TestObey(unittest.TestCase):
    def setUp(self):
        self.fleet = Mock()
        swap = patch("outpost.commander.load_sectors", return_value=FAKE_SECTORS)
        self.load = swap.start()
        self.addCleanup(swap.stop)

    def test_scan_answers(self):
        cases = {
            "scan dome": "dome: OK",
            "SCAN CAVE": "cave: EVACUATE",
            "scan moon": "there is no moon",
        }
        for order, expected in cases.items():
            with self.subTest(order=order):
                self.assertEqual(obey(order, self.fleet), expected)

    def test_a_broken_sensor_is_reported_not_raised(self):
        self.assertIn("sensor fault", obey("scan mast", self.fleet))

    def test_cold_lists_only_colder_sectors(self):
        self.assertEqual(obey("cold -30", self.fleet), "cave, mast")

    def test_work_uses_the_fleet_once_and_no_sensors(self):
        self.fleet.shift.return_value = ["dug", "flew"]

        answer = obey("work", self.fleet)

        self.assertEqual(answer, "dug\nflew")
        self.fleet.shift.assert_called_once_with()
        self.load.assert_not_called()

    @unittest.skip("voice orders arrive in version 2")
    def test_voice(self):
        self.fail("not built yet")
```

```console run
python -m unittest -v tests.test_commander
```

```output
test_a_broken_sensor_is_reported_not_raised (tests.test_commander.TestObey.test_a_broken_sensor_is_reported_not_raised) ... ok
test_cold_lists_only_colder_sectors (tests.test_commander.TestObey.test_cold_lists_only_colder_sectors) ... ok
test_scan_answers (tests.test_commander.TestObey.test_scan_answers) ... ok
test_voice (tests.test_commander.TestObey.test_voice) ... skipped 'voice orders arrive in version 2'
test_work_uses_the_fleet_once_and_no_sensors (tests.test_commander.TestObey.test_work_uses_the_fleet_once_and_no_sensors) ... ok

----------------------------------------------------------------------
Ran 5 tests

OK (skipped=1)
```

## Pro tips

- "Patch where it's looked up" is the most tested fact in this section. Say it until it's automatic.
- `Mock` happily accepts misspelled methods. `Mock(spec=Fleet)` raises an error when the real class has no such name.
- `addCleanup` runs even if `setUp` fails half way. `tearDown` doesn't.
- If a test needs five mocks, the code under test does too much. Listen to that.

## When it breaks

- `AttributeError: 'called_once_with' is not a valid assertion`: the method is `assert_called_once_with`.
- The patch has no effect: you patched the module that defines the function, and your code had already imported the name.
