---
kind: lesson
id: pcep-2
title: Cycle the airlock
order: 2
section: Control flow: conditional blocks and loops
weight: 23%
---

## The big idea

You can't open an airlock door just because someone pressed a button. The computer has to check the pressure, decide, and keep checking. That's control flow: choosing which lines run, and how many times.

`if` picks a path. `while` repeats as long as something is true. `for` walks through a collection one item at a time.

## Trainer notes

Run the airlock with people. One person is `pressure`, one is the condition, one is the light. Step through a pass out loud. Then change PUMP_RATE to 0 and ask what happens. An infinite loop acted out is never forgotten.

## What you need to know

### if, elif, else

Objectives: 2.1.1, 2.1.2

Python tests each branch from top to bottom and runs only the first one that's true. So order matters: put the strictest test first.

```python
oxygen = 17
if oxygen < 16:
    print("EVACUATE")
elif oxygen < 19:
    print("WARNING")
else:
    print("OK")
```

```output
WARNING
```

If you swapped the first two tests, 12% would print WARNING and nobody would run.

### Compound and nested conditions

Objectives: 2.1.3

`and` needs both sides true, `or` needs one, `not` flips. Python stops early once the answer is known, which is called short-circuiting. You can chain comparisons: `16 <= x < 23`.

```python
pressure, door_locked = 101, True
if 95 <= pressure <= 105 and door_locked:
    print("Safe to cycle")
crew = 0
print(crew != 0 and 100 / crew > 5)   # the division never happens
```

```output
Safe to cycle
False
```

### while, sentinels and the walrus

Objectives: 2.2.1

`while` checks its condition before every pass. If nothing inside changes the condition, it runs forever. A sentinel is a special value that means stop.

The walrus `:=` assigns and returns a value in one step, which is handy for reading until a sentinel.

```python
signals = iter(["ping", "ping", "stop", "ping"])
count = 0
while (signal := next(signals)) != "stop":
    count += 1
    print("got", signal)
print("total", count)
```

```output
got ping
got ping
total 2
```

### for and range

Objectives: 2.2.2, 2.2.3

`for` gives you each item in turn. `range(start, stop, step)` counts and never includes `stop`. A negative step counts down.

```python
for letter in "O2":
    print(letter, end=" ")
for name in ["Amara", "Teo"]:
    print(name, end=" ")
print(list(range(4)), list(range(2, 10, 3)), list(range(3, 0, -1)))
print(list(range(5, 1)))
```

```output
O 2 Amara Teo [0, 1, 2, 3] [2, 5, 8] [3, 2, 1]
[]
```

An impossible range is simply empty. It isn't an error.

### Nested loops

Objectives: 2.2.4

The inner loop runs completely for every single pass of the outer loop. Two loops of 3 and 2 make 6 passes.

```python
for deck in range(1, 4):
    for bay in "AB":
        print(f"{deck}{bay}", end=" ")
```

```output
1A 1B 2A 2B 3A 3B
```

### break, continue, pass

Objectives: 2.2.5

`break` leaves the loop. `continue` jumps to the next pass. `pass` does nothing and fills a spot where Python needs a line.

```python
for reading in [101, -1, 99, 0, 98]:
    if reading == -1:
        continue        # bad sensor, skip it
    if reading == 0:
        break           # sensor died, stop
    print(reading, end=" ")
```

```output
101 99
```

## Mission

```python file="airlock.py" new
# Outpost 9: airlock control
TARGET = 101   # kPa, normal pressure inside
PUMP_RATE = 23

pressure = 0
cycle = 0

while pressure < TARGET:
    cycle += 1
    pressure += PUMP_RATE
    if pressure > TARGET:
        pressure = TARGET      # never over-fill

    if pressure < 40:
        light = "RED"
    elif pressure < TARGET:
        light = "AMBER"
    else:
        light = "GREEN"

    bar = "#" * (pressure // 10)
    print(f"cycle {cycle}: {pressure:3} kPa {light:5} {bar}")

for n in range(3, 0, -1):
    print(n, end="... ")
print("door open. Welcome inside.")
```

```console run
python airlock.py
```

```output
cycle 1:  23 kPa RED   ##
cycle 2:  46 kPa AMBER ####
cycle 3:  69 kPa AMBER ######
cycle 4:  92 kPa AMBER #########
cycle 5: 101 kPa GREEN ##########
3... 2... 1... door open. Welcome inside.
```

## Pro tips

- Trace loops with a small table: one column per variable, one row per pass. On the exam it's faster than thinking, because you never redo work.
- For `range` questions, ask "what's the first value that fails?" The answer is everything before it.
- A `while` question with no change to its variable is testing whether you spot an infinite loop.
- `if x = 5:` is a syntax error in Python, so an option that says "assigns 5" is always wrong there.

## When it breaks

- An infinite loop: press Ctrl+C, then find the line that should have changed the condition.
- Off by one: `range(1, 5)` stops at 4.
- `if x == 1 or 2:` is always true, because 2 on its own counts as true.
