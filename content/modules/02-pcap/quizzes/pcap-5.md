---
kind: quiz
id: pcap-5-check
lesson: pcap-5
---

## pcap-5-q1

What does this print?

```python
print([x * y for x in (1, 2) for y in (3, 4) if x != y - 2])
```

- [x] [4, 6]
- [ ] [3, 8]
- [ ] [3, 4, 6, 8]
- [ ] [4, 8]

Why: The pairs (1, 3) and (2, 4) are filtered out, leaving 1*4 and 2*3.

## pcap-5-q2

What does this print?

```python
for i in []:
    print("A", end="")
else:
    print("B", end="")
```

- [x] B
- [ ] A
- [ ] AB
- [ ] Nothing

Why: There was no `break`, so `else` runs even for an empty loop.

## pcap-5-q3

What does this print?

```python
def outer(n):
    return lambda x: x ** n
f = outer(3)
print(f(2))
```

- [x] 8
- [ ] 9
- [ ] 6
- [ ] TypeError

Why: The lambda remembers n as 3, so it's 2 to the power 3.

## pcap-5-q4

What does this print?

```python
m = map(str.upper, ["a", "b"])
print(list(m), list(m))
```

- [x] ['A', 'B'] []
- [ ] ['A', 'B'] ['A', 'B']
- [ ] ['a', 'b'] []
- [ ] TypeError

Why: A map object can be read once.

## pcap-5-q5

What does this print?

```python
match (3, 0):
    case (0, y): print("left")
    case (x, 0): print("right", x)
    case _: print("none")
```

- [x] right 3
- [ ] left
- [ ] none
- [ ] right 0

Why: The second pattern needs a 0 in second place and binds x to 3.

## pcap-5-q6

Which mode creates a new file and fails if it already exists?

- [x] `"x"`
- [ ] `"w"`
- [ ] `"a"`
- [ ] `"r+"`

Why: `"x"` stands for exclusive creation.

## pcap-5-q7

What does this print?

```python
from pathlib import Path
p = Path("logs") / "sol.tar.gz"
print(p.suffix, p.stem)
```

- [x] .gz sol.tar
- [ ] .tar.gz sol
- [ ] gz sol.tar
- [ ] .gz sol

Why: `suffix` is only the last extension.

## pcap-5-q8

What does this print?

```python
print(list(filter(None, [0, 1, "", "a", None])))
```

- [x] [1, 'a']
- [ ] [0, 1, '', 'a', None]
- [ ] []
- [ ] TypeError

Why: With `None` as the function, `filter` keeps truthy items.
