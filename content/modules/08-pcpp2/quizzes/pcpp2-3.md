---
kind: quiz
id: pcpp2-3-check
lesson: pcpp2-3
---

## pcpp2-3-q1

What does `__slots__` remove from each object?

- [x] The per-object `__dict__`
- [ ] Its methods
- [ ] Its class
- [ ] Its hash

Why: Attributes live in fixed places instead.

## pcpp2-3-q2

In which order does Python look up a name?

- [x] Local, enclosing, global, built-in
- [ ] Global, local, built-in, enclosing
- [ ] Built-in, global, enclosing, local
- [ ] Local, global, enclosing, built-in

Why: Remember LEGB.

## pcpp2-3-q3

What does this print?

```python
class V:
    def __len__(self): return 0
    def __format__(self, s): return s.upper()
print(bool(V()), f"{V():abc}")
```

- [x] False ABC
- [ ] True ABC
- [ ] False abc
- [ ] TypeError

Why: With no `__bool__`, truth comes from `__len__`.

## pcpp2-3-q4

When does a module-level `__getattr__` run?

- [x] When a name isn't found in the module the normal way
- [ ] On every attribute access
- [ ] Only during import
- [ ] When a name is assigned

Why: That makes it right for lazy loading.

## pcpp2-3-q5

What does this print?

```python
class A: __slots__ = ("a",)
class B(A): pass
b = B(); b.z = 5
print(b.__dict__)
```

- [x] {'z': 5}
- [ ] AttributeError
- [ ] {}
- [ ] {'a': None, 'z': 5}

Why: B didn't define slots, so its objects have a dictionary again.

## pcpp2-3-q6

What does `__all__` control?

- [x] Which names `import *` brings in
- [ ] Which names can be imported at all
- [ ] Which files are installed
- [ ] Which tests run

Why: It also documents what's public.
