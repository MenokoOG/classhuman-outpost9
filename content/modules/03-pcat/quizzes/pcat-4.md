---
kind: quiz
id: pcat-4-check
lesson: pcat-4
---

## pcat-4-q1

What does the I in F.I.R.S.T. stand for?

- [x] Independent
- [ ] Integrated
- [ ] Iterative
- [ ] Immediate

Why: Any test should pass alone and in any order.

## pcat-4-q2

How often does `setUp` run in a class with four test methods?

- [x] Four times
- [ ] Once
- [ ] Five times
- [ ] Only when a test fails

Why: It runs before each test method. `setUpClass` runs once.

## pcat-4-q3

What does this print?

```python
import unittest
class T(unittest.TestCase):
    def setUp(self): self.items = []
    def test_a(self):
        self.items.append(1); self.assertEqual(len(self.items), 1)
    def test_b(self):
        self.assertEqual(len(self.items), 0)
r = unittest.TestResult()
unittest.defaultTestLoader.loadTestsFromTestCase(T).run(r)
print(r.testsRun, r.wasSuccessful())
```

- [x] 2 True
- [ ] 2 False
- [ ] 1 True
- [ ] 1 False

Why: Each test gets a new list from `setUp`.

## pcat-4-q4

Which assertion checks that two names are the same object?

- [x] `assertIs`
- [ ] `assertEqual`
- [ ] `assertIn`
- [ ] `assertTrue`

Why: `assertIs(a, b)` tests `a is b`.

## pcat-4-q5

Which file will default discovery find?

- [x] `test_airlock.py`
- [ ] `airlock_tests.py`
- [ ] `check_airlock.py`
- [ ] `airlock.test`

Why: The default pattern is `test*.py`.

## pcat-4-q6

A test passes in the morning and fails after midnight. Which quality is missing?

- [x] Repeatable
- [ ] Fast
- [ ] Timely
- [ ] Self-validating

Why: It depends on the clock, so the result changes with the time.

## pcat-4-q7

What is a fixture?

- [x] The prepared state a test needs
- [ ] A failed test
- [ ] The tool that runs tests
- [ ] A group of test files

Why: `setUp` builds fixtures and `tearDown` clears them away.
