---
kind: lesson
id: pcap-5
title: Speak to the station
order: 5
section: Advanced constructs and I/O
weight: 24%
---

## The big idea

Time to talk to the station. You'll type orders like `scan garage` and it will obey. On the way you'll meet the tools that make Python code short and clear: comprehensions, pattern matching, small nameless functions, and paths that work on every system.

## Trainer notes

Give trainees a five-line loop and race to turn it into a comprehension. Then do the reverse with an ugly comprehension. Going both ways is the skill. After that, let teams add one new order each to `obey` and demo it.

## What you need to know

### Comprehensions

Objectives: 5.1.1

A comprehension builds a collection in one line: `[expression for item in source if test]`. Braces make a set or a dictionary. Round brackets make a generator, which produces items one at a time and only once.

An `if` at the end filters. An `if-else` at the front chooses a value.

```python
temps = [21, -3, 9, -60]
print([t for t in temps if t > 0])
print(["warm" if t > 0 else "cold" for t in temps])
print({t % 2 for t in temps}, {t: t * 2 for t in temps[:2]})
gen = (t for t in temps)
print(sum(gen), sum(gen))
```

```output
[21, 9]
['warm', 'cold', 'warm', 'cold']
{0, 1} {21: 42, -3: -6}
-33 0
```

### Nested comprehensions

Objectives: 5.1.2

Read the `for` parts left to right, as if they were nested loops.

```python
print([f"{r}{c}" for r in "AB" for c in range(2)])
grid = [[r * c for c in range(3)] for r in range(3)]
print(grid)
print([n for row in grid for n in row if n])
```

```output
['A0', 'A1', 'B0', 'B1']
[[0, 0, 0], [0, 1, 2], [0, 2, 4]]
[1, 2, 2, 4]
```

### match and case

Objectives: 5.2.1

`match` compares the shape of a value and pulls parts out. `|` means or, `*rest` collects the remainder, `if` adds a guard, and `_` matches anything.

```python
def obey(order):
    match order.split():
        case ["scan", place]:
            return f"scanning {place}"
        case ["go", ("north" | "south") as way, n] if n.isdigit():
            return f"{way} {int(n)}"
        case ["say", *words]:
            return " ".join(words).upper()
        case _:
            return "unknown order"
for o in ["scan dome", "go north 5", "go north far", "say all is well"]:
    print(obey(o))
```

```output
scanning dome
north 5
unknown order
ALL IS WELL
```

### Loop else

Objectives: 5.2.2

A loop's `else` runs when the loop finishes without `break`. Read it as "no break".

```python
for tank in [40, 55, 70]:
    if tank < 20:
        print("low tank found")
        break
else:
    print("all tanks fine")
```

```output
all tanks fine
```

### lambda, map, filter

Objectives: 5.3.1, 5.3.2

`lambda` makes a small function from one expression. `map` applies a function to every item and `filter` keeps the ones that pass. Both are lazy, so wrap them in `list()` to see the results.

```python
readings = ["7", "12", "3"]
numbers = list(map(int, readings))
print(numbers, list(filter(lambda n: n > 5, numbers)))
crew = [("Teo", 12), ("Lin", 4)]
print(sorted(crew, key=lambda person: person[1]))
print(list(map(lambda a, b: a + b, [1, 2, 3], [10, 20])))
```

```output
[7, 12, 3] [7, 12]
[('Lin', 4), ('Teo', 12)]
[11, 22]
```

### Closures

Objectives: 5.3.3

An inner function remembers variables from the function that made it, even after that function has finished. Use `nonlocal` to change them.

```python
def make_counter():
    count = 0
    def tick():
        nonlocal count
        count += 1
        return count
    return tick
a, b = make_counter(), make_counter()
print(a(), a(), b())
print([f() for f in [lambda: i for i in range(3)]])
```

```output
1 2 1
[2, 2, 2]
```

The last line prints 2 three times. The closures remember the variable `i`, and by the time they run it's 2.

### Streams, modes, bytes

Objectives: 5.4.1, 5.4.2

Open files are streams. Text mode gives `str`; adding `b` gives `bytes`. `+` allows both reading and writing, and `x` creates a file but fails if it exists. Three streams are always open: `sys.stdin`, `sys.stdout` and `sys.stderr`.

```python
with open("map.bin", "wb") as f:
    f.write(bytes([79, 57, 0, 255]))
with open("map.bin", "rb") as f:
    head = f.read(2)
    rest = bytearray(f.read())
    print(head, rest, rest[1], f.tell())
try:
    open("map.bin", "x")
except FileExistsError as error:
    print(error.errno, error.strerror)
```

```output
b'O9' bytearray(b'\x00\xff') 255 4
17 File exists
```

### pathlib

Objectives: 5.4.3

A `Path` object knows its own parts. Join with `/`, on Windows too.

```python
from pathlib import Path
logs = Path("logs")
logs.mkdir(exist_ok=True)
file = logs / "sol-1.txt"
file.write_text("quiet day", encoding="utf-8")
print(file.name, file.stem, file.suffix, file.exists(), file.read_text(encoding="utf-8"))
print([p.name for p in logs.glob("*.txt")])
file.unlink()
print(file.exists())
```

```output
sol-1.txt sol-1 .txt True quiet day
['sol-1.txt']
False
```

## Mission

```python file="outpost/commander.py" new
"""Type an order, and the station obeys."""
from pathlib import Path

from .errors import SensorFault
from .life_support import status
from .machines import Drone, Fleet, Rover
from .storage import load_sectors, oxygen_of

LOG = Path("logs") / "orders.txt"


def make_logger(path):
    """Return a function that numbers and saves each order."""
    path.parent.mkdir(exist_ok=True)
    path.write_text("", encoding="utf-8")
    count = 0

    def log(order):
        nonlocal count
        count += 1
        with path.open("a", encoding="utf-8") as f:
            f.write(f"{count}: {order}\n")

    return log


def scan(place):
    """Report one sector, or explain why that isn't possible."""
    for row in load_sectors():
        if row["sector"] == place:
            try:
                return f"{place}: {status(oxygen_of(row))}"
            except SensorFault as fault:
                return f"sensor fault, {fault}"
    else:
        return f"there is no {place}"


def obey(order, fleet):
    match order.lower().split():
        case ["scan", place]:
            return scan(place)
        case ["work"]:
            return "\n".join(fleet.shift())
        case ["cold", limit] if limit.lstrip("-").isdigit():
            rows = load_sectors()
            return ", ".join(r["sector"] for r in rows if float(r["temp_c"]) < int(limit)) or "none"
        case ["quit" | "exit"]:
            return None
        case _:
            return "try: scan <sector>, work, cold <degrees>, quit"


def main():
    fleet = Fleet(Rover("Pebble"), Drone("Kestrel"))
    log = make_logger(LOG)
    while (order := input("> ")) and (answer := obey(order, fleet)) is not None:
        log(order)
        print(answer)
    print("Orders saved to", LOG.as_posix())


if __name__ == "__main__":
    main()
```

```console run
python -m outpost.commander
```

```stdin
scan garage
scan lab
cold 10
work
dance
quit
```

```output
> garage: WARNING
> sensor fault, lab: unreadable value 'ERR'
> garage, airlock
> Pebble dug up rock-1
Kestrel mapped the crater
> try: scan <sector>, work, cold <degrees>, quit
> Orders saved to logs/orders.txt
```

## Pro tips

- If a comprehension needs two ifs and two fors, write the loop. Short isn't the goal. Clear is.
- `map` and `filter` objects empty after one pass. Printing one directly shows something like `<map object ...>`, and the exam uses that as a wrong-answer trap.
- `case x:` with a plain name matches everything and binds it. Compare with a constant using a dotted name, such as `case Color.RED:`.
- Loop `else` runs when the loop body never ran at all. An empty list still reaches it.

## When it breaks

- `SyntaxError: wildcard makes remaining patterns unreachable`: put `case _:` last.
- `UnboundLocalError` in an inner function: you need `nonlocal`.
- `TypeError: a bytes-like object is required`: you mixed text and binary modes.
