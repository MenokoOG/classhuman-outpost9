---
kind: quiz
id: pcea-4-check
lesson: pcea-4
---

## pcea-4-q1

What does this print?

```python
import json
print(json.loads(json.dumps({"a": (1, 2)})))
```

- [x] {'a': [1, 2]}
- [ ] {'a': (1, 2)}
- [ ] {"a": [1, 2]}
- [ ] TypeError

Why: JSON has no tuples, so they come back as lists.

## pcea-4-q2

Which function writes JSON straight into an open file?

- [x] `json.dump`
- [ ] `json.dumps`
- [ ] `json.load`
- [ ] `json.write`

Why: `dumps` returns a string instead.

## pcea-4-q3

What does this print?

```python
import csv, io
rows = list(csv.DictReader(io.StringIO("a,b\n1,2\n3,4\n")))
print(len(rows), rows[1]["a"])
```

- [x] 2 3
- [ ] 3 1
- [ ] 2 1
- [ ] 3 3

Why: The header isn't counted as a row. Values are strings, printed as 3.

## pcea-4-q4

Which call can delete a folder that still has files in it?

- [x] `shutil.rmtree`
- [ ] `os.rmdir`
- [ ] `os.remove`
- [ ] `Path.unlink`

Why: The others refuse, or work only on files.

## pcea-4-q5

What's the safest order when archiving a file?

- [x] Copy, check the copy, then delete the original
- [ ] Delete, then copy from memory
- [ ] Move it without checking
- [ ] Rename it and hope

Why: At every moment at least one good copy exists.

## pcea-4-q6

You need to store nested settings with true and false values. Which format fits?

- [x] JSON
- [ ] CSV
- [ ] Plain text with commas
- [ ] A `.py` file with passwords

Why: JSON keeps structure and types.

## pcea-4-q7

Why write to a temporary file and then call `os.replace`?

- [x] A crash can't leave a half-written file behind
- [ ] It's faster
- [ ] It compresses the data
- [ ] It avoids needing permission

Why: The swap happens in one step.
