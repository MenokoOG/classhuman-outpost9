---
kind: lesson
id: pcep-4
title: Automate life support
order: 4
section: Functions and exceptions
weight: 20%
---

## The big idea

You've started repeating yourself, and repeated code is where bugs hide. A function is a machine you build once: ingredients go in, a result comes out, and you never think about the insides again.

Sensors also break. An exception is Python's way of pulling the alarm. If you catch it, the station keeps running.

## Trainer notes

Play "function machine". One trainee is the function and follows a written rule. Others pass in cards and get cards back. Then hand over a card that breaks the rule and ask what the machine should do. That's `try` and `except`.

## What you need to know

### Define, call, return

Objectives: 4.1.1, 4.1.2

`def` builds the function and nothing runs until you call it. `return` ends the function and hands back a value. Without a `return`, you get `None`. Several values come back as a tuple.

```python
def stats(values):
    return min(values), max(values)

low, high = stats([3, 9, 4])
print(low, high)

def silent():
    2 + 2
print(silent())
```

```output
3 9
None
```

### Parameters and arguments

Objectives: 4.1.3

Parameters are the names in `def`. Arguments are the values you pass. Pass them by position or by name, with positional ones first. A default is used when you leave the argument out.

```python
def hours_left(oxygen_kg, crew=4):
    return oxygen_kg / (crew * 0.035)

print(round(hours_left(7)), round(hours_left(7, crew=2)))
print("a", "b", sep="-", end="!\n")
```

```output
50 100
a-b!
```

Never use a list as a default value. It's created once and shared by every call.

```python
def add(item, box=[]):
    box.append(item)
    return box
add("tank")
print(add("filter"))
```

```output
['tank', 'filter']
```

### *args and **kwargs

Objectives: 4.1.4

`*args` collects extra positional arguments into a tuple. `**kwargs` collects extra named ones into a dictionary. The order in `def` is: normal, `*args`, keyword-only, `**kwargs`.

```python
def report(title, *readings, unit="kPa", **notes):
    print(title, readings, unit, notes)

report("Dome", 101, 99, unit="psi", by="Teo")
numbers = [1, 2, 3]
print(*numbers)
```

```output
Dome (101, 99) psi {'by': 'Teo'}
1 2 3
```

### Scope

Objectives: 4.1.5

A name assigned inside a function is local to it. It can shadow, meaning hide, a global of the same name. `global` lets you rebind the outer one, but returning a value is nearly always cleaner.

```python
level = 100
def shadow():
    level = 5          # a new local name
def drain():
    global level
    level -= 10
shadow()
print(level)
drain()
print(level)
```

```output
100
90
```

### Common exceptions

Objectives: 4.2.1

Learn which mistake raises which name. The exam asks this directly.

```python
tests = ["int('x')", "'a' + 1", "1 / 0", "[1][5]", "{}['k']", "missing"]
for code in tests:
    try:
        eval(code)
    except Exception as error:
        print(f"{code:10} {type(error).__name__}")
```

```output
int('x')   ValueError
'a' + 1    TypeError
1 / 0      ZeroDivisionError
[1][5]     IndexError
{}['k']    KeyError
missing    NameError
```

### try and except

Objectives: 4.2.2

Python runs the `try` block. If something fails, it jumps to the first matching `except` and skips the rest of the block. Put specific exceptions above general ones.

```python
def read(text):
    try:
        value = float(text)
        return 100 / value
    except ValueError:
        return "not a number"
    except ZeroDivisionError:
        return "zero reading"

print(read("50"), read("??"), read("0"))
```

```output
2.0 not a number zero reading
```

## Mission

```python file="life_support.py" new
# Outpost 9: life support rules
OXYGEN_PER_PERSON_HOUR = 0.035   # kg


def hours_left(oxygen_kg, crew=4, *leaks):
    """Hours of air left. Each extra argument is a leak in kg per hour."""
    use = crew * OXYGEN_PER_PERSON_HOUR + sum(leaks)
    return oxygen_kg / use


def status(percent):
    """Turn an oxygen percentage into a word the crew can act on."""
    if percent < 16:
        return "EVACUATE"
    if percent < 19:
        return "WARNING"
    return "OK"


def parse_reading(text, default=None):
    """Turn sensor text into a number, or give back the default."""
    try:
        return float(text)
    except ValueError:
        return default


if __name__ == "__main__":
    print(f"Normal: {hours_left(14):.0f} hours")
    print(f"With two leaks: {hours_left(14, 4, 0.05, 0.02):.0f} hours")
    for raw in ["20.9", "17.5", "12", "ERR"]:
        value = parse_reading(raw)
        print(raw, "->", "sensor fault" if value is None else status(value))
```

```console run
python life_support.py
```

```output
Normal: 100 hours
With two leaks: 67 hours
20.9 -> OK
17.5 -> WARNING
12 -> EVACUATE
ERR -> sensor fault
```

## Pro tips

- A function that prints is hard to reuse. A function that returns can be printed, tested, saved or combined. Return first and print at the edge.
- `if __name__ == "__main__":` means "only when this file is run directly". You'll need it in the next lesson, when another file imports this one.
- On the exam, a function with no `return` whose result is printed gives `None`. Look for it every time.
- Bare `except:` also catches Ctrl+C. Name the exception you expect.

## When it breaks

- `UnboundLocalError`: you assigned a name somewhere in the function, so Python treats it as local everywhere in that function.
- Forgetting the brackets: `status` is the function, `status(12)` is the answer.
- `SyntaxError: positional argument follows keyword argument`: put named arguments last.
