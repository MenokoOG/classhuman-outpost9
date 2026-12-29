---
kind: lesson
id: pcat-6
title: Red, green, refactor
order: 6
section: Test-driven and behavior-driven development
weight: 7.1%
---

## The big idea

Flip the order. Write the test first, watch it fail, then write just enough code to pass. It feels backward for a day. Then you notice that you always know what to build next and when you're finished.

You'll build the station's storm alarm this way.

## Trainer notes

Run ping-pong pairing. Person A writes a failing test, B makes it pass and writes the next failing test. The energy is great, and nobody can hide. Finish with the PCAT practice exam.

## What you need to know

### Test-driven development

Objectives: 6.1

In TDD, tests come first and drive the design. The gains: clear goals, less unused code, and a safety net from day one. The costs: a slower start, a learning curve, and weak fit for experiments where you don't know what you want yet.

### The cycle

Objectives: 6.2

Red: write one small failing test. Green: write the simplest code that passes, even if it's ugly. Refactor: clean up while the tests stay green. Then repeat. Each lap takes minutes.

```text
RED       test: 90 km/h wind means "storm"        fails, no function yet
GREEN     def alarm(wind): return "storm"         passes. Yes, really
RED       test: 10 km/h wind means "calm"         fails
GREEN     return "storm" if wind >= 90 else "calm"
REFACTOR  name the number: STORM_WIND = 90
```

### Behavior-driven development

Objectives: 6.3

BDD describes behavior in words everyone on the team can read. Given sets the scene, When is the event, Then is the result. Tools such as `behave` turn these sentences into tests, but the sentences help even without a tool.

```text
Feature: Storm alarm
  Scenario: A storm hits while a rover is outside
    Given a rover is 3 km from base
    When the wind reaches 95 km/h
    Then the alarm says "storm"
    And the rover is told to return
```

## Mission

```python file="tests/test_storm.py" new
"""Written before outpost/storm.py existed."""
import unittest

from outpost.storm import StormAlarm


class TestStormAlarm(unittest.TestCase):
    def test_calm_wind_stays_calm(self):
        self.assertEqual(StormAlarm().update(10), "calm")

    def test_one_gust_is_not_a_storm(self):
        alarm = StormAlarm()
        alarm.update(20)
        self.assertEqual(alarm.update(95), "watch")

    def test_two_strong_readings_in_a_row_are_a_storm(self):
        # Given a first strong reading
        alarm = StormAlarm()
        alarm.update(95)
        # When a second one arrives
        answer = alarm.update(97)
        # Then the alarm sounds
        self.assertEqual(answer, "storm")

    def test_the_alarm_clears_after_the_wind_drops(self):
        alarm = StormAlarm()
        for wind in (95, 97):
            alarm.update(wind)
        self.assertEqual(alarm.update(30), "calm")
```

```console run
python -m unittest tests.test_storm
```

```output
ImportError: Failed to import test module: test_storm
ModuleNotFoundError: No module named 'outpost.storm'
FAILED (errors=1)
```

```python file="outpost/storm.py" new
"""Storm alarm, grown one failing test at a time."""

STORM_WIND = 90  # km/h


class StormAlarm:
    """One strong gust is a watch. Two in a row are a storm."""

    def __init__(self):
        self._strong_in_a_row = 0

    def update(self, wind_kmh):
        if wind_kmh < STORM_WIND:
            self._strong_in_a_row = 0
            return "calm"
        self._strong_in_a_row += 1
        return "storm" if self._strong_in_a_row >= 2 else "watch"
```

```console run
python -m unittest tests.test_storm
```

```output
....
----------------------------------------------------------------------
Ran 4 tests

OK
```

## Pro tips

- If you can't write the test, you don't understand the feature yet. That discovery is the point.
- "Simplest code that passes" can be a fixed value. The next test forces you to do it properly.
- Refactor only on green. If you're red, you're fixing, not refactoring.
- BDD is about shared understanding. The exam often offers "a faster test runner" as a tempting wrong answer.

## When it breaks

- Writing ten tests first and then all the code. That loses the feedback. One at a time.
- Skipping the red step. A test that passes immediately may be testing nothing.
