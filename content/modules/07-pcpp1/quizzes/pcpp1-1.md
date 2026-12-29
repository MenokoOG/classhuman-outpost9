---
kind: quiz
id: pcpp1-1-check
lesson: pcpp1-1
---

## pcpp1-1-q1

What does this print?

```python
class A:
    def __repr__(self): return "R"
a = A()
print(a, [a], str(a))
```

- [x] R [R] R
- [ ] R [A] R
- [ ] A [R] A
- [ ] TypeError

Why: With no `__str__`, Python uses `__repr__`. Containers always use `__repr__`.

## pcpp1-1-q2

`a + b` where `a.__add__` returns `NotImplemented`. What happens next?

- [x] Python tries `b.__radd__(a)`
- [ ] It raises `NotImplementedError`
- [ ] It returns `None`
- [ ] It tries `a.__iadd__(b)`

Why: If that also declines, you get a `TypeError`.

## pcpp1-1-q3

What does this print?

```python
class P:
    def __init__(self): self._v = 1
    @property
    def v(self): return self._v * 10
p = P()
p._v = 3
print(p.v)
```

- [x] 30
- [ ] 10
- [ ] 3
- [ ] AttributeError

Why: The property calculates each time it's read.

## pcpp1-1-q4

Which methods make a class a data descriptor?

- [x] `__get__` and `__set__`
- [ ] `__init__` and `__call__`
- [ ] `__enter__` and `__exit__`
- [ ] `__getitem__` and `__setitem__`

Why: The last pair is for `obj[key]`.

## pcpp1-1-q5

What does this print?

```python
class C:
    def __eq__(self, o): return True
try:
    print(len({C()}))
except TypeError:
    print("unhashable")
```

- [x] unhashable
- [ ] 1
- [ ] 0
- [ ] True

Why: Defining `__eq__` alone sets `__hash__` to `None`.

## pcpp1-1-q6

Why prefer `UserDict` over `dict` for a custom dictionary?

- [x] Its methods call your overridden `__setitem__`
- [ ] It's faster
- [ ] It keeps keys sorted
- [ ] It allows duplicate keys

Why: Built-in `dict.update` bypasses your override.
