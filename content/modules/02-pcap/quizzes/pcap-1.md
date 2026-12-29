---
kind: quiz
id: pcap-1-check
lesson: pcap-1
---

## pcap-1-q1

A module is imported three times in one program. How often does its top-level code run?

- [x] Once
- [ ] Three times
- [ ] Never
- [ ] Once per function that uses it

Why: Python caches the module in `sys.modules` after the first import.

## pcap-1-q2

What is `__name__` inside a file that you run directly?

- [x] `"__main__"`
- [ ] The file name with `.py`
- [ ] `None`
- [ ] The folder name

Why: It's the module's own name only when the file is imported.

## pcap-1-q3

What does this print?

```python
from math import sqrt as root
print(root(16), "sqrt" in globals())
```

- [x] 4.0 False
- [ ] 4.0 True
- [ ] 4 False
- [ ] NameError

Why: The name was bound as `root`, so `sqrt` doesn't exist here.

## pcap-1-q4

Which command runs the `__main__.py` of a package called `outpost`?

- [x] `python -m outpost`
- [ ] `python outpost.py`
- [ ] `pip run outpost`
- [ ] `python --main outpost`

Why: `-m` runs a module or package by name.

## pcap-1-q5

What does `from pump import *` leave out by default?

- [x] Names that start with an underscore
- [ ] Functions
- [ ] Constants in capitals
- [ ] Nothing at all

Why: The star skips names with a leading underscore, unless the module defines `__all__`.

## pcap-1-q6

Where does Python look for modules?

- [x] In the folders listed in `sys.path`
- [ ] Only in the current folder
- [ ] In every folder on the disk
- [ ] Only in `site-packages`

Why: It searches the list in order and stops at the first match.
