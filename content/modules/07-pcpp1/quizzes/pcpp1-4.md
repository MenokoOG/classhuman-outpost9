---
kind: quiz
id: pcpp1-4-check
lesson: pcpp1-4
---

## pcpp1-4-q1

What does this print?

```python
import re
print(re.findall(r"\d+", "a12b3"))
```

- [x] ['12', '3']
- [ ] ['1', '2', '3']
- [ ] [12, 3]
- [ ] ['12b3']

Why: `+` takes as many digits as it can. Results are strings.

## pcpp1-4-q2

What does this print?

```python
import re
print(re.match(r"b", "ab"), bool(re.search(r"b", "ab")))
```

- [x] None True
- [ ] b True
- [ ] None False
- [ ] True True

Why: `match` only looks at the start.

## pcpp1-4-q3

What does this print?

```python
print(f"{7:03}|{1234.5:,.2f}|{0.5:.0%}")
```

- [x] 007|1,234.50|50%
- [ ] 7  |1234.50|0.5%
- [ ] 007|1234.5|50%
- [ ] 003|1,234.50|50%

Why: Zero padding, a thousands comma with two decimals, and a percentage.

## pcpp1-4-q4

Which is safest for a template written by a user?

- [x] `string.Template`
- [ ] `eval`
- [ ] `str.format`
- [ ] An f-string built with `exec`

Why: It only swaps simple names and can't reach into objects.

## pcpp1-4-q5

What does this print?

```python
import re
print(re.sub(r"(\w+) (\w+)", r"\2 \1", "red rover"))
```

- [x] rover red
- [ ] red rover
- [ ] \2 \1
- [ ] roverred

Why: The groups are written back in the opposite order.

## pcpp1-4-q6

Which of these can be a dictionary key?

- [x] `(1, "a")`
- [ ] `[1, "a"]`
- [ ] `{1, 2}`
- [ ] `(1, [2])`

Why: Everything inside a tuple must be hashable too.
