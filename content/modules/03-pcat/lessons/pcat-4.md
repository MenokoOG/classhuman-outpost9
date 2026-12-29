---
kind: lesson
id: pcat-4
title: Write tests people trust
order: 4
section: Foundations of unit testing
weight: 28.6%
---

## The big idea

A test that sometimes fails for no reason is worse than no test, because people learn to ignore it. This lesson is about tests that are fast, honest, and so clearly named that they double as the manual.

## Trainer notes

Read test names aloud, with the code hidden, and ask trainees to describe the module. If they can, the tests are good documentation. If they can't, rename them together.

## What you need to know

### F.I.R.S.T.

Objectives: 4.1

Fast: you run them constantly. Independent: no test needs another, and any order works. Repeatable: same result on any machine, any day. Self-validating: pass or fail, with nobody reading output. Timely: written with the code, not months later.

### The xUnit parts

Objectives: 4.2

A test case is one check. A suite is a group of them. A fixture is the prepared state they need. A runner finds the tests, runs them and reports. Tests live in their own files, away from the code they check. This shape is called xUnit and exists in most languages.

### Ways to run tests

Objectives: 4.3

`unittest` ships with Python. `pytest` is the most popular add-on: it runs unittest classes too, and lets you use plain `assert`. `doctest` runs the examples in your docstrings.

```console
python -m unittest                         # find and run everything
python -m unittest tests.test_signals      # one file
python -m unittest -v                      # show each test name
python -m pytest -q                        # after: pip install pytest
python -m doctest outpost/life_support.py
```

### Files and names

Objectives: 4.4

Put tests in a `tests` folder, one test file per module, named `test_<module>.py`. Name each test for the behavior it checks: `test_outer_door_stays_shut_under_pressure` beats `test_1`.

### Specialized assertions

Objectives: 4.5

Use the assertion that says what you mean. Its failure message is far more helpful than `assertTrue`.

```python
import unittest
class T(unittest.TestCase):
    def test_all(self):
        self.assertEqual(2 + 2, 4)
        self.assertAlmostEqual(0.1 + 0.2, 0.3, places=7)
        self.assertTrue("a"); self.assertFalse([])
        a = b = []
        self.assertIs(a, b); self.assertIsNone(None)
        self.assertIn("O2", ["O2"]); self.assertGreater(5, 3); self.assertLess(3, 5)
        with self.assertRaises(KeyError):
            {}["x"]
r = unittest.TestResult(); T("test_all").run(r)
print("passed:", r.wasSuccessful())
```

```output
passed: True
```

### Tests as documentation

Objectives: 4.6

A good test shows how to call the code and what to expect. Unlike a document, it can't quietly go out of date, because it turns red. When you meet strange code, read its tests first.

### AAA in practice

Objectives: 4.7

Arrange, act, assert, with one act. If the arrange part is long, move it into `setUp` or a helper, and keep the one detail that matters visible in the test.

### setUp, tearDown, discovery

Objectives: 4.8

`setUp` runs before every test method and `tearDown` after every one, even when the test fails. Discovery looks for files named `test*.py` and methods that start with `test`. Methods run in alphabetical order, so never depend on order.

```python
import unittest
class T(unittest.TestCase):
    def setUp(self): print("up", end=" ")
    def tearDown(self): print("down", end=" ")
    def test_b(self): print("B", end=" ")
    def test_a(self): print("A", end=" ")
unittest.defaultTestLoader.loadTestsFromTestCase(T).run(unittest.TestResult())
```

```output
up A down up B down
```

## Mission

```python file="tests/test_life_support.py" new
"""How the oxygen rules behave, written so the crew could read it."""
import unittest

from outpost.life_support import hours_left, status


class TestStatus(unittest.TestCase):
    def test_edges_of_each_band(self):
        self.assertEqual(status(15.9), "EVACUATE")
        self.assertEqual(status(16), "WARNING")
        self.assertEqual(status(18.9), "WARNING")
        self.assertEqual(status(19), "OK")


class TestHoursLeft(unittest.TestCase):
    def setUp(self):
        self.tank_kg = 14

    def test_a_full_tank_lasts_four_people_100_hours(self):
        self.assertAlmostEqual(hours_left(self.tank_kg), 100)

    def test_a_leak_shortens_the_time(self):
        self.assertLess(hours_left(self.tank_kg, 4, 0.05), hours_left(self.tank_kg))

    def test_fewer_people_last_longer(self):
        self.assertGreater(hours_left(self.tank_kg, crew=2), hours_left(self.tank_kg, crew=4))

    def test_an_empty_tank_means_zero(self):
        self.assertEqual(hours_left(0), 0)

    def test_empty_station_is_an_error(self):
        with self.assertRaises(ZeroDivisionError):
            hours_left(self.tank_kg, crew=0)
```

```console run
python -m unittest -v tests.test_life_support
```

```output
test_a_full_tank_lasts_four_people_100_hours (tests.test_life_support.TestHoursLeft.test_a_full_tank_lasts_four_people_100_hours) ... ok
test_a_leak_shortens_the_time (tests.test_life_support.TestHoursLeft.test_a_leak_shortens_the_time) ... ok
test_an_empty_tank_means_zero (tests.test_life_support.TestHoursLeft.test_an_empty_tank_means_zero) ... ok
test_empty_station_is_an_error (tests.test_life_support.TestHoursLeft.test_empty_station_is_an_error) ... ok
test_fewer_people_last_longer (tests.test_life_support.TestHoursLeft.test_fewer_people_last_longer) ... ok
test_edges_of_each_band (tests.test_life_support.TestStatus.test_edges_of_each_band) ... ok

----------------------------------------------------------------------
Ran 6 tests

OK
```

## Pro tips

- Break the code on purpose once, and watch the test fail. A test you've never seen fail might not be checking anything.
- `assertIs` checks identity and `assertEqual` checks value. For `None`, use `assertIsNone`.
- Anything that reads the clock, the network or random numbers isn't repeatable. The next lesson shows how to replace it.

## When it breaks

- A test passes alone and fails in the suite: tests share state. Build it fresh in `setUp`.
- `setup` with a small u never runs. It's `setUp`.
