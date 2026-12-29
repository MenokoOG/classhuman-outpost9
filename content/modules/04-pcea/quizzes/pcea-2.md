---
kind: quiz
id: pcea-2-check
lesson: pcea-2
---

## pcea-2-q1

What is `sys.argv[0]`?

- [x] The script's own name or path
- [ ] The first word the user typed after the script
- [ ] The number of arguments
- [ ] The Python version

Why: The user's arguments start at index 1.

## pcea-2-q2

What does this print?

```python
import sys
sys.argv = ["add.py", "2", "3"]
print(sys.argv[1] + sys.argv[2])
```

- [x] 23
- [ ] 5
- [ ] add.py2
- [ ] TypeError

Why: Arguments are strings, so `+` joins them.

## pcea-2-q3

What does `python job.py 2> err.txt` do?

- [x] Saves only error output to the file
- [ ] Saves only normal output to the file
- [ ] Runs the job twice
- [ ] Saves both streams

Why: Stream 2 is stderr.

## pcea-2-q4

Which exit code means success?

- [x] 0
- [ ] 1
- [ ] -1
- [ ] 100

Why: Anything other than 0 signals a problem.

## pcea-2-q5

What does this print?

```python
import os
print(os.environ.get("SURELY_NOT_SET_9", "safe"))
```

- [x] safe
- [ ] None
- [ ] KeyError
- [ ] SURELY_NOT_SET_9

Why: `get` returns the default when the variable is missing.

## pcea-2-q6

Why pass a list to `subprocess.run` rather than one string with `shell=True`?

- [x] User text can't be run as extra shell commands
- [ ] Lists run faster
- [ ] Strings can't contain spaces
- [ ] It only works on Windows

Why: Without a shell, `; rm -rf` is just an odd argument.

## pcea-2-q7

What does a shebang line do?

- [x] Tells Linux or macOS which interpreter runs the file
- [ ] Imports the standard library
- [ ] Marks the file as a test
- [ ] Turns on debugging

Why: `#!/usr/bin/env python3` finds Python through the PATH.
