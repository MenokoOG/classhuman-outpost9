---
kind: quiz
id: pcep-5-check
lesson: pcep-5
---

## pcep-5-q1

What does this print?

```python
with open("a.txt", "w") as f:
    f.write("one\n")
with open("a.txt", "w") as f:
    f.write("two\n")
print(open("a.txt").read().strip())
```

- [x] two
- [ ] one two
- [ ] one
- [ ] onetwo

Why: Mode `"w"` wipes the file each time it's opened.

## pcep-5-q2

What does this print?

```python
import math
print(math.ceil(-1.5), math.floor(-1.5), math.trunc(-1.5))
```

- [x] -1 -2 -1
- [ ] -2 -1 -1
- [ ] -2 -2 -1
- [ ] -1 -2 -2

Why: Up from -1.5 is -1, down is -2, and cutting off the decimals is -1.

## pcep-5-q3

What type does each value from `csv.reader` have?

- [x] `str`
- [ ] `int` when it looks like a number
- [ ] `float`
- [ ] `bytes`

Why: The csv module doesn't guess types. You convert them.

## pcep-5-q4

What does this print?

```python
import random
random.seed(1)
a = random.random()
random.seed(1)
b = random.random()
print(a == b)
```

- [x] True
- [ ] False
- [ ] None
- [ ] It changes every run

Why: The same seed gives the same sequence.

## pcep-5-q5

What happens when you open a missing file with mode `"a"`?

- [x] Python creates it
- [ ] `FileNotFoundError`
- [ ] `PermissionError`
- [ ] It returns `None`

Why: Only reading needs the file to exist. `"w"` and `"a"` create it.

## pcep-5-q6

What does this print?

```python
from math import sqrt
print(math.sqrt(9))
```

- [x] NameError
- [ ] 3.0
- [ ] 3
- [ ] ImportError

Why: `from math import sqrt` brings in `sqrt` only. The name `math` was never created.
