---
kind: quiz
id: pcep-4-check
lesson: pcep-4
---

## pcep-4-q1

What does this print?

```python
def f(a, b=2):
    return a * b
print(f(3) + f(2, 5))
```

- [x] 16
- [ ] 13
- [ ] 12
- [ ] TypeError

Why: f(3) uses the default: 6. f(2, 5) is 10.

## pcep-4-q2

What does this print?

```python
def f(x):
    x + 1
print(f(4))
```

- [x] None
- [ ] 5
- [ ] 4
- [ ] TypeError

Why: There's no `return`, so the call gives `None`.

## pcep-4-q3

What does this print?

```python
x = 1
def f():
    x = 2
f()
print(x)
```

- [x] 1
- [ ] 2
- [ ] None
- [ ] NameError

Why: The assignment inside `f` makes a separate local name.

## pcep-4-q4

What does this print?

```python
def f(*args, **kwargs):
    print(len(args), len(kwargs))
f(1, 2, a=3)
```

- [x] 2 1
- [ ] 3 0
- [ ] 1 2
- [ ] TypeError

Why: Two positional arguments go to `args`, one named argument goes to `kwargs`.

## pcep-4-q5

What does this print?

```python
try:
    print("A", end="")
    print([1, 2][2], end="")
    print("B", end="")
except KeyError:
    print("C", end="")
except IndexError:
    print("D", end="")
```

- [x] AD
- [ ] ABD
- [ ] AC
- [ ] D

Why: A prints, the bad index raises `IndexError`, B is skipped, and the matching branch prints D.

## pcep-4-q6

Which exception does `"5" + 5` raise?

- [x] `TypeError`
- [ ] `ValueError`
- [ ] `NameError`
- [ ] `ArithmeticError`

Why: The types don't work together. `ValueError` means the type is right but the value is bad, as in `int("x")`.
