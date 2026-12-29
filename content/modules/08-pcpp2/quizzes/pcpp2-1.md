---
kind: quiz
id: pcpp2-1-check
lesson: pcpp2-1
---

## pcpp2-1-q1

What does the tag `py3-none-any` tell you?

- [x] Pure Python that works on any platform with Python 3
- [ ] Compiled for Linux only
- [ ] Works with no Python version
- [ ] It's a source distribution

Why: No binary interface and no platform limit.

## pcpp2-1-q2

What's a lockfile for?

- [x] Recording exact versions so every install matches
- [ ] Stopping others editing the code
- [ ] Encrypting packages
- [ ] Listing files to ignore

Why: It turns ranges into one tested set.

## pcpp2-1-q3

What does `packaging~=24.1` allow?

- [x] 24.1 and later, below 25
- [ ] Only 24.1
- [ ] 24.1 and later, below 24.2
- [ ] Any version

Why: With two parts, the last one can grow.

## pcpp2-1-q4

Which standard puts name and version in the `[project]` table?

- [x] PEP 621
- [ ] PEP 517
- [ ] PEP 8
- [ ] PEP 404

Why: PEP 517 is about the build interface.

## pcpp2-1-q5

When is conda a better fit than venv?

- [x] When you need non-Python system libraries too
- [ ] When you want the smallest setup
- [ ] When you have no dependencies
- [ ] When you publish to PyPI

Why: Conda packages can hold compiled tools and libraries.

## pcpp2-1-q6

What does Trusted Publishing remove?

- [x] A long-lived upload token stored in CI
- [ ] The need for a version number
- [ ] The need for tests
- [ ] Wheels

Why: CI gets a short-lived credential for each release.
