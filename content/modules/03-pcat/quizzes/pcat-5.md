---
kind: quiz
id: pcat-5-check
lesson: pcat-5
---

## pcat-5-q1

`ship.py` contains `from radio import send`. What should you patch when testing `ship`?

- [x] `ship.send`
- [ ] `radio.send`
- [ ] `send`
- [ ] `radio.ship.send`

Why: Patch the name where it's looked up. `ship` has its own copy of the name.

## pcat-5-q2

What does this print?

```python
from unittest.mock import Mock
m = Mock(side_effect=[1, 2])
print(m() + m(), m.call_count)
```

- [x] 3 2
- [ ] 2 2
- [ ] 3 1
- [ ] 12 2

Why: `side_effect` with a list returns the next item on each call.

## pcat-5-q3

Which hook runs once for a whole class?

- [x] `setUpClass`
- [ ] `setUp`
- [ ] `setUpModule`
- [ ] `addCleanup`

Why: It must also be marked `@classmethod`.

## pcat-5-q4

Three of five inputs fail inside `subTest`. What do you see?

- [x] Three failures reported, and all five inputs ran
- [ ] One failure, and the loop stopped
- [ ] Five failures
- [ ] The test is skipped

Why: `subTest` records each failure and carries on.

## pcat-5-q5

What does `@unittest.expectedFailure` report if the test passes?

- [x] An unexpected success, which counts as a problem
- [ ] A normal pass
- [ ] A skip
- [ ] An error in the test loader

Why: It tells you the known bug may be fixed, so the marker should go.

## pcat-5-q6

What does this print?

```python
from unittest.mock import MagicMock, Mock
print(len(MagicMock()))
```

- [x] 0
- [ ] 1
- [ ] TypeError
- [ ] None

Why: `MagicMock` supports special methods and gives `len` a default of 0. A plain `Mock` would raise `TypeError`.

## pcat-5-q7

What does `with self.assertRaises(ValueError) as caught:` let you do afterward?

- [x] Inspect the error through `caught.exception`
- [ ] Run the block again
- [ ] Ignore other exceptions
- [ ] Read the call count

Why: Useful for checking the message or extra attributes.
