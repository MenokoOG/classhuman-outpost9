---
kind: quiz
id: pcpp2-2-check
lesson: pcpp2-2
---

## pcpp2-2-q1

In a profile, what does `tottime` measure?

- [x] Time inside the function itself, without the functions it calls
- [ ] Time including everything it calls
- [ ] Total program time
- [ ] Time spent waiting for input

Why: `cumtime` includes the callees.

## pcpp2-2-q2

Which pdb command steps into a function call?

- [x] `s`
- [ ] `n`
- [ ] `c`
- [ ] `w`

Why: `n` runs the call without entering it.

## pcpp2-2-q3

Which tool shows what memory grew between two moments?

- [x] `tracemalloc`
- [ ] `cProfile`
- [ ] `timeit`
- [ ] `pdb`

Why: Take two snapshots and compare them.

## pcpp2-2-q4

What does `pdb.pm()` do?

- [x] Opens the debugger at the point of the last crash
- [ ] Pauses the program every minute
- [ ] Prints memory use
- [ ] Runs the program again

Why: pm stands for post-mortem.

## pcpp2-2-q5

A Python process keeps growing. What's the likeliest cause?

- [x] Something still holds references to old objects
- [ ] The garbage collector is off by default
- [ ] Variables are never freed in Python
- [ ] Too many functions

Why: Usually a cache, list or callback that never shrinks.

## pcpp2-2-q6

What does setting `PYTHONBREAKPOINT=0` do?

- [x] Makes `breakpoint()` do nothing
- [ ] Sets a breakpoint on line 0
- [ ] Removes pdb
- [ ] Stops the program at start

Why: It's handy when one was left in by accident.
