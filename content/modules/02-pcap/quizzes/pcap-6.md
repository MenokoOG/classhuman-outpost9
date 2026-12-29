---
kind: quiz
id: pcap-6-check
lesson: pcap-6
---

## pcap-6-q1

Where should you start reading a traceback?

- [x] At the last line, which names the error
- [ ] At the first line
- [ ] At the longest line
- [ ] In the middle

Why: The bottom line says what happened. The lines above say where.

## pcap-6-q2

Which `unittest` check suits `0.1 + 0.2` and `0.3`?

- [x] `assertAlmostEqual`
- [ ] `assertEqual`
- [ ] `assertIs`
- [ ] `assertTrue`

Why: Floats need a tolerance.

## pcap-6-q3

What does continuous integration do?

- [x] Runs checks automatically each time code is pushed
- [ ] Writes the code for you
- [ ] Merges every branch straight away
- [ ] Backs up the database

Why: CI gives everyone quick feedback on whether a change breaks anything.

## pcap-6-q4

Two people changed the same line on different branches. What does Git report?

- [x] A merge conflict
- [ ] A syntax error
- [ ] A detached branch
- [ ] A failed test

Why: Git won't guess. A person picks the right version.

## pcap-6-q5

An assistant suggests installing a package you've never heard of. What comes first?

- [x] Check that it exists, is the right project, and is maintained
- [ ] Install it and see
- [ ] Paste your API keys so it can test the package
- [ ] Accept it, since the code looks clean

Why: Assistants can invent names, and attackers register lookalikes.

## pcap-6-q6

What does this print?

```python
import unittest
class T(unittest.TestCase):
    def test_a(self): self.assertEqual(1, 1)
    def check_b(self): self.assertEqual(1, 2)
r = unittest.TestResult()
unittest.defaultTestLoader.loadTestsFromTestCase(T).run(r)
print(r.testsRun, len(r.failures))
```

- [x] 1 0
- [ ] 2 1
- [ ] 2 0
- [ ] 1 1

Why: `check_b` doesn't start with `test`, so it never runs.
