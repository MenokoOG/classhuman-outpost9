---
kind: lesson
id: pcep-1
title: Wake the station
order: 1
section: Computer programming and Python fundamentals
weight: 17%
---

## The big idea

It's 2087. You're the first engineer to reach Outpost 9, a small base on Mars. The power is on, but the station computer has no software. You're going to write it.

A program is a list of instructions. Python reads your file from top to bottom and does what each line says. Today you'll teach the station to greet you, store a few facts, and do some arithmetic with them.

Think of a variable as a sticky label. `oxygen = 82` sticks the label `oxygen` onto the value 82. You can move the label to a new value whenever you like.

## Trainer notes

Have the group predict each output on paper before anyone runs it. Then ask who was surprised and why. The two best discussion lines are `0.1 + 0.2` and `-17 // 5`. Draw variables as labels tied to boxes, because the "variable is a box" picture breaks as soon as lists arrive.

## What you need to know

### How Python runs your code

Objectives: 1.1.1

Every language has three layers. Lexis is the set of allowed words and symbols. Syntax is how they fit together. Semantics is what the result means.

Python code is first compiled to bytecode, then an interpreter runs that bytecode. A traditional compiler, as used for C, translates the whole program to machine code before it runs. That's why Python is called an interpreted language.

There are three kinds of error. A syntax error stops the program before line 1 runs. A runtime error (an exception) stops it part way. A logic error runs fine and gives the wrong answer.

```python
print("Line one runs.")
try:
    print(10 / 0)
except ZeroDivisionError as error:
    print("Runtime error:", error)
print("Average:", 4 + 6 / 2)
```

```output
Line one runs.
Runtime error: division by zero
Average: 7.0
```

The last line is a logic error. The average of 4 and 6 is 5, but division happens first.

### Program structure

Objectives: 1.2.1

Keywords such as `if`, `for` and `def` are reserved. You can't use them as names. An expression produces a value (`2 + 3`). A statement does something (`x = 2 + 3`).

Indentation is part of the grammar. Lines at the same depth form a block, and the standard is 4 spaces. A `#` starts a comment, which Python ignores.

```python
import keyword
print(keyword.iskeyword("if"), keyword.iskeyword("oxygen"))

ready = True  # a statement; the word True is an expression
if ready:
    print("This line belongs to the if.")
print("This line doesn't.")
```

```output
True False
This line belongs to the if.
This line doesn't.
```

### Literals

Objectives: 1.3.1

A literal is a value typed straight into the code. The basic types are `int` (whole numbers), `float` (decimals), `str` (text) and `bool` (`True` or `False`).

Floats are stored in binary, so some decimals can't be exact. Compare them with a tolerance, never with `==`.

```python
print(type(7), type(7.0), type("7"), type(True))
print(0.1 + 0.2)
print(0.1 + 0.2 == 0.3, abs(0.1 + 0.2 - 0.3) < 1e-9)
print(1_000_000, 0b101, 0o17, 0xFF, 3e2)
```

```output
<class 'int'> <class 'float'> <class 'str'> <class 'bool'>
0.30000000000000004
False True
1000000 5 15 255 300.0
```

### Variables and names

Objectives: 1.3.2

`=` binds a name to a value. Two names can point at the same value. Rebinding one doesn't touch the other.

Names use letters, digits and underscores, can't start with a digit, and are case-sensitive. PEP 8 style is `snake_case`.

```python
oxygen = 82
backup = oxygen
oxygen = 79
print(oxygen, backup)
print("sol_count".isidentifier(), "9lives".isidentifier())
```

```output
79 82
True False
```

### Operators and precedence

Objectives: 1.4.1

`/` always gives a float. `//` rounds down to the floor. `%` is the remainder, and `**` is power. Order from first to last: `**`, then unary minus, then `* / // %`, then `+ -`, then comparisons, then `not`, `and`, `or`.

`**` works right to left. `+` joins strings and `*` repeats them.

```python
print(17 / 5, 17 // 5, 17 % 5, 2 ** 3 ** 2)
print(-17 // 5, -17 % 5)
print(-3 ** 2, (-3) ** 2)
fuel = 10
fuel += 5
print(fuel, "=" * 10, "Out" + "post")
print(not False or 1 / 1 > 5)
```

```output
3.4 3 2 512
-4 3
-9 9
15 ========== Outpost
True
```

### Talking to the user

Objectives: 1.4.2

`print()` shows values. `input()` waits for typing and always returns a string, even if the person types digits. Convert it with `int()` or `float()` before you do arithmetic.

```python
typed = "42"          # what input() would give you
print(typed + "1", int(typed) + 1)
print(int(3.99), float("2.5"), str(9) + "!")
```

```output
421 43
3 2.5 9!
```

## Mission

```python file="boot.py" new
# Outpost 9: first boot
STATION = "Outpost 9"
SOL_MINUTES = 24 * 60 + 40  # a Mars day (a sol) is about 40 minutes longer than ours

name = input("Engineer, what's your name? ")
sols = int(input("How many sols is your mission? "))

total_minutes = sols * SOL_MINUTES
earth_days = total_minutes // (24 * 60)
extra_minutes = total_minutes % (24 * 60)

print()
print("=" * 34)
print("Welcome to " + STATION + ", " + name + ".")
print("Mission length:", sols, "sols")
print("On Earth that's", earth_days, "days and", extra_minutes, "minutes.")
print("=" * 34)
```

```console run
python boot.py
```

```stdin
Amara
30
```

```output
Engineer, what's your name? How many sols is your mission? 
==================================
Welcome to Outpost 9, Amara.
Mission length: 30 sols
On Earth that's 30 days and 1200 minutes.
==================================
```

## Pro tips

- On the exam, work out operator questions one step at a time and write the value above each operator. Most wrong answers come from skipping a step with `//` or `%` and a negative number.
- `int()` cuts toward zero, but `//` floors. So `int(-3.5)` is -3 and `-7 // 2` is -4.
- If a question shows arithmetic on `input()` with no `int()`, look for string joining or a `TypeError`.
- Constants in CAPITALS are a promise between programmers. Python won't stop you changing them.

## When it breaks

- `IndentationError`: the block under `if` isn't indented, or it mixes tabs and spaces.
- `ValueError: invalid literal for int()`: you converted text that isn't a whole number, such as "3.5".
- Using `=` where you meant `==`.
