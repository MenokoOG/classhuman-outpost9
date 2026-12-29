---
kind: quiz
id: pcap-2-check
lesson: pcap-2
---

## pcap-2-q1

What does this print?

```python
def f():
    try:
        return "A"
    finally:
        print("B", end=" ")
print(f())
```

- [x] B A
- [ ] A B
- [ ] A
- [ ] B

Why: `finally` runs before the function actually returns.

## pcap-2-q2

What does this print?

```python
try:
    x = 1
except:
    print("E", end="")
else:
    print("L", end="")
finally:
    print("F", end="")
```

- [x] LF
- [ ] EF
- [ ] F
- [ ] ELF

Why: No error, so `else` runs, then `finally`.

## pcap-2-q3

What does this print?

```python
try:
    {}["k"]
except LookupError:
    print("lookup")
except KeyError:
    print("key")
```

- [x] lookup
- [ ] key
- [ ] lookup key
- [ ] KeyError

Why: `KeyError` is a child of `LookupError`, and the first match wins.

## pcap-2-q4

What is the usual parent for your own exception?

- [x] `Exception`
- [ ] `BaseException`
- [ ] `Error`
- [ ] `object`

Why: `BaseException` is reserved for things like `KeyboardInterrupt`.

## pcap-2-q5

What does `raise SensorFault() from error` do?

- [x] Raises the new error and records the old one as `__cause__`
- [ ] Raises both errors at the same time
- [ ] Raises the old error only
- [ ] Hides the old error completely

Why: The link shows up in the traceback, which helps you debug.

## pcap-2-q6

What does this print?

```python
try:
    raise ValueError("a", 2)
except ValueError as e:
    print(e.args)
```

- [x] ('a', 2)
- [ ] a 2
- [ ] ('a',)
- [ ] ValueError

Why: Everything you pass to the exception lands in `args`.
