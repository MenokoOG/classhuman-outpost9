---
kind: quiz
id: pcat-3-check
lesson: pcat-3
---

## pcat-3-q1

What does this print?

```python
def d(f):
    def w():
        return f() + 1
    return w
@d
@d
def g(): return 5
print(g())
```

- [x] 7
- [ ] 6
- [ ] 5
- [ ] TypeError

Why: The decorator is applied twice, adding 1 each time.

## pcat-3-q2

What does this print?

```python
class C:
    def __enter__(self):
        print("in", end=" ")
    def __exit__(self, *a):
        print("out", end=" ")
        return True
with C():
    raise ValueError
print("end")
```

- [x] in out end
- [ ] in out ValueError
- [ ] in end
- [ ] ValueError

Why: `__exit__` returned `True`, so the exception was swallowed.

## pcat-3-q3

Which decorator gives a method the class as its first argument?

- [x] `@classmethod`
- [ ] `@staticmethod`
- [ ] `@property`
- [ ] `@wraps`

Why: By custom that argument is called `cls`.

## pcat-3-q4

What happens to `assert` statements when Python runs with `-O`?

- [x] They're removed
- [ ] They run twice
- [ ] They become warnings
- [ ] They raise `SystemExit`

Why: That's why asserts mustn't guard real input.

## pcat-3-q5

What does this print?

```python
class T:
    @staticmethod
    def add(a, b): return a + b
print(T.add(2, 3), T().add(2, 3))
```

- [x] 5 5
- [ ] 5 TypeError
- [ ] TypeError
- [ ] 5 None

Why: A static method works from the class or an object and gets no extra argument.
