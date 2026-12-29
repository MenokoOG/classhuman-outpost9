---
kind: quiz
id: pcep-3-check
lesson: pcep-3
---

## pcep-3-q1

What does this print?

```python
a = [1, 2, 3]
b = a
b.append(4)
print(len(a))
```

- [x] 4
- [ ] 3
- [ ] 1
- [ ] None

Why: `b = a` makes a second name for the same list.

## pcep-3-q2

What does this print?

```python
s = "Mars2087"
print(s[1:4], s[-2:])
```

- [x] ars 87
- [ ] Mar 87
- [ ] ars2 87
- [ ] ars 08

Why: Slices start at the first index and stop before the second.

## pcep-3-q3

What does this print?

```python
d = {"a": 1, "b": 2}
d["a"] = 5
d["c"] = 5
print(len(d), d.get("z", 9))
```

- [x] 3 9
- [ ] 4 9
- [ ] 3 None
- [ ] KeyError

Why: Assigning to an existing key replaces the value. `get` returns the default for a missing key.

## pcep-3-q4

What does this print?

```python
t = (1, [2, 3])
t[1].append(4)
print(t)
```

- [x] (1, [2, 3, 4])
- [ ] (1, [2, 3])
- [ ] TypeError
- [ ] (1, 2, 3, 4)

Why: The tuple still holds the same list. The list itself is allowed to change.

## pcep-3-q5

What does this print?

```python
x = [3, 1, 2]
y = x.sort()
print(y)
```

- [x] None
- [ ] [1, 2, 3]
- [ ] [3, 1, 2]
- [ ] [3, 2, 1]

Why: `sort()` changes the list in place and returns `None`.

## pcep-3-q6

Which line creates an empty set?

- [x] `s = set()`
- [ ] `s = {}`
- [ ] `s = []`
- [ ] `s = ()`

Why: `{}` is an empty dictionary.

## pcep-3-q7

What does this print?

```python
print(f"{3.14159:.2f}|{5:>3}|")
```

- [x] 3.14| 5|
- [ ] 3.14|5 |
- [ ] 3.1|005|
- [ ] 3.142| 5|

Why: `.2f` means two decimals. `>3` pads on the left to a width of 3.
