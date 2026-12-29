---
kind: lesson
id: pcep-3
title: Count the supplies
order: 3
section: Data collections: lists, tuples, sets, dictionaries, strings
weight: 26%
---

## The big idea

One number per variable won't run a base. You need crates of oxygen tanks, a crew roster, and a map of which sector holds what. Python has four containers for that, and picking the right one makes the code almost write itself.

A list is a numbered shelf you can rearrange. A tuple is a sealed shelf. A set is a bag that refuses duplicates. A dictionary is a filing cabinet: look up a label, get the contents.

## Trainer notes

Bring real objects: a pill box (list), a sealed blister pack (tuple), a bag of tokens (set), a labeled folder (dictionary). Then give five station facts and have pairs choose a container and defend the choice.

## What you need to know

### Lists: create, index, slice, copy

Objectives: 3.1.1

Counting starts at 0. Negative indexes count from the end. A slice `[start:stop:step]` gives a new list and leaves out `stop`.

`b = a` doesn't copy. Both names point at the same list. Use `a[:]` or `a.copy()` for a real copy.

```python
tanks = [90, 75, 60, 45]
print(tanks[0], tanks[-1], tanks[1:3], tanks[::-1])
alias = tanks
copy = tanks[:]
alias[0] = 0
print(tanks, copy)
```

```output
90 45 [75, 60] [45, 60, 75, 90]
[0, 75, 60, 45] [90, 75, 60, 45]
```

### Changing and searching lists

Objectives: 3.1.2

`append` adds one item, `insert` places it, `pop` removes by position and returns it, `remove` deletes the first match. `sort()` changes the list and returns `None`. `sorted()` leaves it alone and returns a new one.

```python
crew = ["Teo", "Amara"]
crew.append("Lin")
crew.insert(0, "Sol")
print(crew, len(crew), "Lin" in crew)
print(crew.pop(1), crew.index("Lin"))
crew.sort()
print(crew, sorted([3, 1, 2], reverse=True))
print([5, 6].sort())
```

```output
['Sol', 'Teo', 'Amara', 'Lin'] 4 True
Teo 2
['Amara', 'Lin', 'Sol'] [3, 2, 1]
None
```

### Grids

Objectives: 3.1.3

A list can hold lists. The first index is the row and the second is the column.

```python
grid = [[0, 1, 0],
        [1, 9, 1]]
print(grid[1][1], len(grid), len(grid[0]))
for row in grid:
    print(sum(row))
```

```output
9 2 3
1
11
```

### Tuples

Objectives: 3.2.1

A tuple can't be changed after it's made. Use it for a fixed record, such as coordinates. A one-item tuple needs a trailing comma. If a tuple contains a list, the list inside can still change.

```python
site = (18.4, 77.5)
lat, lon = site
print(lat, lon, type((5)), type((5,)))
try:
    site[0] = 0
except TypeError as error:
    print(error)
```

```output
18.4 77.5 <class 'int'> <class 'tuple'>
'tuple' object does not support item assignment
```

### Sets

Objectives: 3.3.1

A set keeps one of each value and has no order, so there's no `s[0]`. `{}` makes an empty dictionary; use `set()` for an empty set.

```python
seen = {"Teo", "Lin", "Teo"}
seen.add("Sol")
seen.discard("Nobody")          # no error if it's missing
print(len(seen), "Sol" in seen, sorted(seen))
print(type({}), type(set()))
```

```output
3 True ['Lin', 'Sol', 'Teo']
<class 'dict'> <class 'set'>
```

### Dictionaries

Objectives: 3.4.1

Look values up by key. A missing key raises `KeyError`, but `.get()` returns `None` or a default you choose. Looping over a dictionary gives you the keys.

```python
stock = {"oxygen": 40, "water": 90}
stock["food"] = 60              # add
stock["water"] -= 5             # change
del stock["oxygen"]             # remove
print(stock.get("fuel"), stock.get("fuel", 0))
for item, amount in stock.items():
    print(item, amount)
print(list(stock.keys()), list(stock.values()), "food" in stock)
```

```output
None 0
water 85
food 60
['water', 'food'] [85, 60] True
```

### Strings are sequences

Objectives: 3.5.1

Index and slice them like lists. You can't change a string in place. Escapes: `\n` is a new line, `\t` a tab, `\\` one backslash.

```python
word = "Outpost"
print(word[0], word[-1], word[3:], len("a\nb"))
print("C:\\base")
try:
    word[0] = "X"
except TypeError as error:
    print(error)
```

```output
O t post 3
C:\base
'str' object does not support item assignment
```

### String methods

Objectives: 3.5.2

Every method returns a new string and leaves the original alone. `find` returns -1 when there's no match.

```python
raw = "  Rover-7, idle  "
print(raw.strip().upper())
print(raw.find("idle"), raw.find("lost"))
print("7,8,9".split(","), "-".join(["a", "b"]))
print(raw.replace("idle", "active").strip())
```

```output
ROVER-7, IDLE
11 -1
['7', '8', '9'] a-b
Rover-7, active
```

### Formatting text

Objectives: 3.5.3

f-strings put values straight into text. After a colon you can set width, alignment and decimals. You'll also see `.format()` and the older `%` style.

```python
name, level = "oxygen", 82.456
print(f"{name:>10}|{level:.1f}|{7:03}")
print("{} at {:.0f}%".format(name, level))
print("%s at %d" % (name, level))
```

```output
    oxygen|82.5|007
oxygen at 82%
oxygen at 82
```

## Mission

```python file="supplies.py" new
# Outpost 9: supply check
supplies = {
    "oxygen": {"amount": 420, "daily_use": 3.4, "unit": "kg"},
    "water": {"amount": 900, "daily_use": 11.0, "unit": "L"},
    "food": {"amount": 310, "daily_use": 7.2, "unit": "kg"},
}
crew = ["Amara", "Teo", "Lin", "Sol"]
grid = [["O2", "H2O", "--"],
        ["FOOD", "--", "O2"]]          # what's stored in each bay

print(f"Crew of {len(crew)}: {', '.join(crew)}")
print(f"{'item':<8}{'amount':>8}{'sols left':>11}")

shortest = None
for item, info in supplies.items():
    sols_left = info["amount"] / info["daily_use"]
    print(f"{item:<8}{info['amount']:>6}{info['unit']:>2}{sols_left:>11.1f}")
    if shortest is None or sols_left < shortest[1]:
        shortest = (item, sols_left)

print(f"First to run out: {shortest[0]}, in {shortest[1]:.0f} sols")

for r, row in enumerate(grid):
    for c, box in enumerate(row):
        if box == "O2":
            print(f"Oxygen in row {r}, bay {c}")
```

```console run
python supplies.py
```

```output
Crew of 4: Amara, Teo, Lin, Sol
item      amount  sols left
oxygen     420kg      123.5
water      900 L       81.8
food       310kg       43.1
First to run out: food, in 43 sols
Oxygen in row 0, bay 0
Oxygen in row 1, bay 2
```

## Pro tips

- Ask three questions to pick a container. Do I look things up by name? Dictionary. Do I only care whether it's in there? Set. Does order matter? List, or a tuple if it never changes.
- `x = x.sort()` is a classic trap. It leaves you with `None`.
- When a question has two names and one list, draw one box with two arrows. The answer falls out.
- Slices never raise `IndexError`. `[1, 2][5:9]` is just `[]`.

## When it breaks

- `KeyError`: that key isn't there. Check spelling and capital letters, or use `.get()`.
- `IndexError`: the last item of a 4-item list is index 3.
- `TypeError: unhashable type: 'list'`: a list can't be a dictionary key or a set member. Use a tuple.
