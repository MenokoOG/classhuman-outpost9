---
kind: quiz
id: pcpp2-4-check
lesson: pcpp2-4
---

## pcpp2-4-q1

What does structural typing look at?

- [x] Whether an object has the needed methods and attributes
- [ ] Whether it inherits from the right class
- [ ] Its memory layout
- [ ] Its name

Why: It goes by shape. Nominal goes by family.

## pcpp2-4-q2

What does `@runtime_checkable` make `isinstance` check?

- [x] Only that the members exist
- [ ] Names and full signatures
- [ ] Return types
- [ ] Docstrings

Why: A method with the wrong parameters still passes.

## pcpp2-4-q3

What does this print?

```python
class A:
    def __new__(cls): return 5
    def __init__(self): print("init", end=" ")
print(A())
```

- [x] 5
- [ ] init 5
- [ ] None
- [ ] TypeError

Why: `__new__` returned something that isn't an A, so `__init__` never runs.

## pcpp2-4-q4

When does `__init_subclass__` run?

- [x] When a subclass is defined
- [ ] When an object is created
- [ ] When the module is deleted
- [ ] When a method is called

Why: It's a hook on the class statement itself.

## pcpp2-4-q5

Why does `class Z(X, Y)` fail when Y is a subclass of X?

- [x] A parent would come before its own child in the MRO
- [ ] Multiple inheritance is forbidden
- [ ] X has no methods
- [ ] Y must be abstract

Why: C3 can't satisfy both orders. `class Z(Y, X)` works.

## pcpp2-4-q6

What does this print?

```python
class Base:
    names = []
    def __init_subclass__(cls): Base.names.append(cls.__name__)
class B(Base): pass
class C(B): pass
print(Base.names)
```

- [x] ['B', 'C']
- [ ] ['B']
- [ ] ['Base', 'B', 'C']
- [ ] []

Why: The hook is inherited, so grandchildren trigger it as well.
