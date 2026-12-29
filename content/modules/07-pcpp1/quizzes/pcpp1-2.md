---
kind: quiz
id: pcpp1-2-check
lesson: pcpp1-2
---

## pcpp1-2-q1

When does Python complain about a missing abstract method?

- [x] When you try to create an object
- [ ] When the class is defined
- [ ] When the missing method is called
- [ ] When the file is saved

Why: The subclass itself can be defined and stays abstract.

## pcpp1-2-q2

What does this print?

```python
X = type("X", (int,), {"double": lambda self: self * 2})
print(X(4).double(), X.__name__)
```

- [x] 8 X
- [ ] 44 X
- [ ] 8 type
- [ ] TypeError

Why: `type` with three arguments builds a subclass of int.

## pcpp1-2-q3

What does `raise NewError() from None` do?

- [x] Hides the original error in the traceback
- [ ] Deletes the new error
- [ ] Raises `None`
- [ ] Makes both errors visible

Why: It suppresses the context when Python prints the traceback.

## pcpp1-2-q4

A group holds two `ValueError`s and one `KeyError`. Which blocks run: `except* ValueError`, `except* KeyError`?

- [x] Both, once each
- [ ] Only the first
- [ ] The first runs twice
- [ ] Neither

Why: Each `except*` gets a sub-group of the errors that match.

## pcpp1-2-q5

What is the metaclass of an ordinary class?

- [x] `type`
- [ ] `object`
- [ ] `class`
- [ ] `ABC`

Why: `type(MyClass)` is `type`.

## pcpp1-2-q6

What does this print?

```python
try:
    try:
        1 / 0
    except ZeroDivisionError:
        raise KeyError("k")
except KeyError as e:
    print(e.__cause__, type(e.__context__).__name__)
```

- [x] None ZeroDivisionError
- [ ] ZeroDivisionError None
- [ ] None None
- [ ] division by zero ZeroDivisionError

Why: Without `from`, only `__context__` is set.
