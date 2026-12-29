---
kind: quiz
id: pcpp2-5-check
lesson: pcpp2-5
---

## pcpp2-5-q1

What does this print?

```python
def g():
    print("start", end=" ")
    yield 1
x = g()
print("made", end=" ")
print(next(x))
```

- [x] made start 1
- [ ] start made 1
- [ ] made 1 start
- [ ] start 1 made

Why: The body doesn't run until the first `next`.

## pcpp2-5-q2

What does this print?

```python
from itertools import groupby
print([k for k, _ in groupby([1, 1, 2, 1])])
```

- [x] [1, 2, 1]
- [ ] [1, 2]
- [ ] [1, 1, 2, 1]
- [ ] [2, 1]

Why: Only neighbors are grouped.

## pcpp2-5-q3

What does this print?

```python
def inner():
    yield 1
    return 9
def outer():
    r = yield from inner()
    yield r
print(list(outer()))
```

- [x] [1, 9]
- [ ] [1]
- [ ] [9]
- [ ] [1, None]

Why: `yield from` returns the inner generator's return value.

## pcpp2-5-q4

Which function shouldn't be cached?

- [x] One that returns the current wind speed
- [ ] One that computes a factorial
- [ ] One that converts units
- [ ] One that parses a fixed pattern

Why: Its answer changes while the arguments stay the same.

## pcpp2-5-q5

What does this print?

```python
from functools import reduce
print(reduce(lambda a, b: a - b, [10, 3, 2]))
```

- [x] 5
- [ ] 9
- [ ] 15
- [ ] 11

Why: (10 - 3) - 2.

## pcpp2-5-q6

Why does `lru_cache` reject a list argument?

- [x] Lists aren't hashable, so they can't be cache keys
- [ ] Lists are too long
- [ ] It only takes strings
- [ ] Lists are slow

Why: Pass a tuple instead.
