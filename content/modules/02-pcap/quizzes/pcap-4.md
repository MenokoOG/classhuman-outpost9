---
kind: quiz
id: pcap-4-check
lesson: pcap-4
---

## pcap-4-q1

What does this print?

```python
class A:
    n = 1
x, y = A(), A()
x.n = 5
A.n = 9
print(x.n, y.n)
```

- [x] 5 9
- [ ] 9 9
- [ ] 5 1
- [ ] 5 5

Why: `x` has its own `n`. `y` still reads the class variable.

## pcap-4-q2

What does this print?

```python
class A:
    def who(self): return "A"
class B(A): pass
class C(A):
    def who(self): return "C"
class D(B, C): pass
print(D().who())
```

- [x] C
- [ ] A
- [ ] B
- [ ] TypeError

Why: The MRO is D, B, C, A. B has no `who`, so C answers before A.

## pcap-4-q3

What does this print?

```python
class Box:
    def __init__(self):
        self.__v = 7
b = Box()
print(b._Box__v)
```

- [x] 7
- [ ] AttributeError
- [ ] None
- [ ] __v

Why: Mangling stores the attribute as `_Box__v`.

## pcap-4-q4

What does this print?

```python
class P:
    def __init__(self): self.x = 1
class Q(P):
    def __init__(self): self.y = 2
print(hasattr(Q(), "x"))
```

- [x] False
- [ ] True
- [ ] AttributeError
- [ ] None

Why: Q's `__init__` replaced the parent's and never called it.

## pcap-4-q5

What does this print?

```python
class M: pass
class R(M): pass
r = R()
print(isinstance(r, M), type(r) is M, R.__bases__[0].__name__)
```

- [x] True False M
- [ ] True True M
- [ ] False False M
- [ ] True False R

Why: `isinstance` accepts parents. `type()` gives the exact class.

## pcap-4-q6

A Rover "has a" Battery. What relationship is that?

- [x] Composition
- [ ] Inheritance
- [ ] Polymorphism
- [ ] Mangling

Why: "Has a" is composition. "Is a" is inheritance.

## pcap-4-q7

What does this print?

```python
class T:
    items = []
a, b = T(), T()
a.items.append(1)
print(b.items)
```

- [x] [1]
- [ ] []
- [ ] None
- [ ] AttributeError

Why: Nothing was assigned on `a`. Both objects share the one class list.

## pcap-4-q8

What does this print?

```python
class S:
    pass
s = S()
print(hasattr(s, "__name__"), hasattr(S, "__name__"))
```

- [x] False True
- [ ] True True
- [ ] True False
- [ ] False False

Why: `__name__` belongs to the class.
