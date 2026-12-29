---
kind: quiz
id: pcap-3-check
lesson: pcap-3
---

## pcap-3-q1

What does this print?

```python
print(chr(ord("C") + 3))
```

- [x] F
- [ ] C3
- [ ] 70
- [ ] f

Why: C is 67, plus 3 is 70, which is F.

## pcap-3-q2

What does this print?

```python
print("Mars" < "earth", "2" < "10")
```

- [x] True False
- [ ] False True
- [ ] True True
- [ ] False False

Why: Capitals come first. As text, "2" is greater than "1", the first character of "10".

## pcap-3-q3

What does this print?

```python
print("abc".index("d"))
```

- [x] ValueError
- [ ] -1
- [ ] None
- [ ] IndexError

Why: `find` returns -1. `index` raises.

## pcap-3-q4

What does this print?

```python
print(len("é"), len("é".encode("utf-8")))
```

- [x] 1 2
- [ ] 1 1
- [ ] 2 2
- [ ] 2 1

Why: One character, two bytes in UTF-8.

## pcap-3-q5

What does this print?

```python
print("A1".isalpha(), "A1".isalnum(), "".isdigit())
```

- [x] False True False
- [ ] True True False
- [ ] False True True
- [ ] False False False

Why: `isalpha` fails on the digit. Empty strings always give `False`.

## pcap-3-q6

What does `sorted("cab")` return?

- [x] `['a', 'b', 'c']`
- [ ] `'abc'`
- [ ] `('a', 'b', 'c')`
- [ ] `None`

Why: `sorted` always returns a list.
