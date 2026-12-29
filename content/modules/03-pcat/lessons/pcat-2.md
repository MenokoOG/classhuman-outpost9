---
kind: lesson
id: pcat-2
title: Clean up without breaking anything
order: 2
section: Test automation and code refactoring
weight: 9.5%
---

## The big idea

Refactoring means changing how code is built without changing what it does. Like rewiring the station while the lights stay on, it's only safe if something tells you the moment a light goes out. That something is an automated test suite.

## Trainer notes

Do a live refactor with the group calling out changes. Run the tests after each one. Then make a change that breaks a test and undo it calmly. Seeing an undo done without drama is the real lesson.

## What you need to know

### Why automate

Objectives: 2.1

A machine repeats the same checks in seconds, the same way every time, on every change. You get fast feedback, fewer old bugs returning (regressions), and time for exploring by hand. The costs are writing the tests and keeping them current. Things that change daily, or need human judgment, often stay manual.

### The refactoring loop

Objectives: 2.2

Run the tests (green). Make one small change. Run the tests again. If they fail, undo it. Repeat. Never mix refactoring with new behavior in the same step, because then a red test tells you nothing.

```python
def label_v1(p):
    if p < 16: return "EVACUATE"
    else:
        if p < 19: return "WARNING"
        else: return "OK"
def label_v2(p):
    for limit, word in ((16, "EVACUATE"), (19, "WARNING")):
        if p < limit:
            return word
    return "OK"
same = all(label_v1(p / 10) == label_v2(p / 10) for p in range(0, 300))
print("behavior unchanged:", same)
```

```output
behavior unchanged: True
```

### Arrange, act, assert

Objectives: 2.3

Every clear test has three parts. Arrange sets things up. Act does one thing. Assert checks the result. Leave a blank line between them.

```python
from collections import deque
def test_queue_keeps_order():
    queue = deque(["Teo"])          # arrange

    queue.append("Lin")             # act

    assert list(queue) == ["Teo", "Lin"]   # assert
test_queue_keeps_order()
print("passed")
```

```output
passed
```

### DRY and KISS

Objectives: 2.4

DRY: don't repeat yourself. A rule should live in one place. KISS: keep it simple. Don't build a framework for two lines. They pull against each other. A little repetition in tests is fine if it keeps each test readable alone.

## Mission

```python file="outpost/signals.py" replace
"""Decode messages and check call signs."""
import re

LETTERS = 26
CALL_SIGN = re.compile(r"[A-Z]{2}-\d+")


def _shift_letter(letter, amount):
    if not (letter.isascii() and letter.isalpha()):
        return letter
    start = ord("A") if letter.isupper() else ord("a")
    return chr((ord(letter) - start + amount) % LETTERS + start)


def shift(text, amount):
    """Move each letter along the alphabet, wrapping round at the end."""
    return "".join(_shift_letter(letter, amount) for letter in text)


def crack(secret, known_word):
    """Try all 26 shifts and return (shift, message) for the one that fits."""
    for amount in range(LETTERS):
        guess = shift(secret, amount)
        if known_word in guess.lower():
            return amount, guess
    return None


def valid_call_sign(sign):
    """Two capital letters, a dash, then digits: RV-07."""
    return CALL_SIGN.fullmatch(sign) is not None
```

```python file="tests/test_signals.py" new
"""These tests were green before the refactor and must stay green after it."""
import unittest

from outpost.signals import crack, shift, valid_call_sign


class TestSignals(unittest.TestCase):
    def test_shift_and_back_gives_the_same_text(self):
        message = "Storm at Dome 9!"

        round_trip = shift(shift(message, 5), -5)

        self.assertEqual(round_trip, message)

    def test_shift_wraps_past_z(self):
        self.assertEqual(shift("xyz", 3), "abc")

    def test_crack_finds_the_message(self):
        secret = shift("rover is home", 11)

        amount, message = crack(secret, "rover")

        self.assertEqual((amount, message), (15, "rover is home"))

    def test_crack_gives_none_when_nothing_fits(self):
        self.assertIsNone(crack("abc", "rover"))

    def test_call_signs(self):
        self.assertTrue(valid_call_sign("RV-07"))
        self.assertFalse(valid_call_sign("rv-07"))
```

```console run
python -m unittest tests.test_signals
```

```output
.....
----------------------------------------------------------------------
Ran 5 tests

OK
```

## Pro tips

- Before you refactor code that has no tests, write a few that pin down what it does today, even if today's behavior is odd.
- One reason to fail per test. When it goes red, the name alone should tell you what broke.
- Three copies is the usual point to remove repetition. Two may be coincidence.

## When it breaks

- "I refactored and fixed a bug too." Split it into two commits, or you can't tell which one broke something.
- Several act steps in one test. The first failure hides the rest.
