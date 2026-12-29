---
kind: quiz
id: pcpp1-3-check
lesson: pcpp1-3
---

## pcpp1-3-q1

What does this print?

```python
import copy
a = [[1], [2]]
b = copy.copy(a)
b[0].append(9)
b.append([3])
print(a)
```

- [x] [[1, 9], [2]]
- [ ] [[1], [2]]
- [ ] [[1, 9], [2], [3]]
- [ ] [[1], [2], [3]]

Why: The outer list is new, but the inner lists are shared.

## pcpp1-3-q2

Why is loading an unknown pickle dangerous?

- [x] It can run code while loading
- [ ] It may be too large
- [ ] Pickles expire
- [ ] It changes your Python version

Why: Use JSON for data from others.

## pcpp1-3-q3

What does this print?

```python
from dataclasses import dataclass
@dataclass
class P:
    x: int
    y: int = 0
print(P(1), P(1) == P(1, 0))
```

- [x] P(x=1, y=0) True
- [ ] P(1, 0) True
- [ ] P(x=1, y=0) False
- [ ] TypeError

Why: The generated `__eq__` compares field values.

## pcpp1-3-q4

What do type hints do when the program runs?

- [x] Nothing; tools such as mypy check them beforehand
- [ ] Convert values to the right type
- [ ] Raise `TypeError` on a mismatch
- [ ] Make the code faster

Why: They're information for people and tools.

## pcpp1-3-q5

What does returning `True` from `__exit__` do?

- [x] Swallows the exception
- [ ] Raises it again
- [ ] Runs the block again
- [ ] Closes the program

Why: Returning `None` or `False` lets the error continue.

## pcpp1-3-q6

Which lets a dataclass field start as a new empty list?

- [x] `field(default_factory=list)`
- [ ] `= []`
- [ ] `= list`
- [ ] `field(default=[])`

Why: The factory runs for each new object.

## pcpp1-3-q7

What does this print?

```python
import xml.etree.ElementTree as ET
r = ET.fromstring('<a><b k="1">x</b><b>y</b></a>')
print(r.find("b").get("k"), len(r.findall("b")))
```

- [x] 1 2
- [ ] x 2
- [ ] 1 1
- [ ] None 2

Why: `find` returns the first match. `get` reads an attribute as a string.
