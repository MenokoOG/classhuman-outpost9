---
kind: lesson
id: pcpp1-4
title: Read between the lines
order: 4
section: Advanced text processing, string formatting, and security
weight: 12%
---

## The big idea

Radio messages arrive as rough text: "RV-07 to base, 3 samples at 18.45N, battery 64%". You need the call sign, the position and the number, and you need to survive somebody sending something nasty on purpose. Regular expressions find patterns. Careful templates keep attackers out.

## Trainer notes

Give out 20 fake call signs, some valid, and have teams describe the rule in words first. Then write the pattern together, one piece at a time, testing after each. Words first is the method. The symbols come after.

## What you need to know

### Immutable types

Objectives: 4.1

Numbers, strings, bytes, tuples and frozensets can't change. That makes them safe to share, and usable as dictionary keys if everything inside them is hashable too. "Changing" one always builds a new object.

```python
def tag(items=frozenset({"ice"})): return items | {"new"}
print(sorted(tag()), sorted(tag()))
try: hash(("a", [1]))
except TypeError as e: print(e)
```

```output
['ice', 'new'] ['ice', 'new']
unhashable type: 'list'
```

### Regular expressions

Objectives: 4.2

Building blocks: `\d` digit, `\w` word character, `\s` space, `.` anything, `[abc]` one of these, `^` start, `$` end, `\b` word edge. Repeats: `*` zero or more, `+` one or more, `?` optional, `{2,4}` two to four. Add `?` to make a repeat lazy. `(...)` captures, `(?P<name>...)` names it, and `(?=...)` looks ahead.

`match` tests the start, `search` anywhere, `fullmatch` the whole string, `findall` gets all. Always use raw strings: `r"\d"`.

```python
import re
text = "RV-07 at 18.45N, DR-12 at 3.2S"
print(re.findall(r"[A-Z]{2}-\d+", text))
print([m.groupdict() for m in re.finditer(r"(?P<id>\w\w-\d+) at (?P<deg>[\d.]+)(?P<side>[NS])", text)][1])
print(re.sub(r"(\w\w)-(\d+)", r"\2\1", text)[:5], re.match(r"\d", text), re.split(r",\s*", text)[1])
print(re.search(r"<.+>", "<a><b>").group(), re.search(r"<.+?>", "<a><b>").group())
```

```output
['RV-07', 'DR-12']
{'id': 'DR-12', 'deg': '3.2', 'side': 'S'}
07RV  None DR-12 at 3.2S
<a><b> <a>
```

### Advanced formatting

Objectives: 4.3

In an f-string you can nest fields (`{x:>{width}}`), choose types (`,` `e` `%` `x` `b`), print the expression itself (`{x=}`), and use `!r` for `repr`.

```python
n, width = 1234567.891, 14
print(f"[{n:>{width},.1f}] [{0.256:.0%}] [{255:#x} {5:08b}] [{n:.2e}]")
rover = "Pebble"
print(f"{rover=} {rover!r:^12}|{rover:*<9}")
```

```output
[   1,234,567.9] [26%] [0xff 00000101] [1.23e+06]
rover='Pebble'   'Pebble'  |Pebble***
```

### Templates and injection

Objectives: 4.4

Never let outside text become code, SQL, HTML or a format string. `"...".format()` on text supplied by a user can read your object's insides. `string.Template` only swaps names, so it's safer for user-written templates. Escape HTML with `html.escape`. Python 3.14 adds t-strings (`t"..."`), which keep the values separate so a library can clean them first.

```python
import html
from string import Template
class Base: secret = "code 4471"
evil = "Hello {b.secret}"
print("format leaks:", evil.format(b=Base()))
print("Template:", Template("Hello $name, $oops").safe_substitute(name="Teo"))
print(html.escape("<script>steal()</script>"))
```

```output
format leaks: Hello code 4471
Template: Hello Teo, $oops
&lt;script&gt;steal()&lt;/script&gt;
```

## Mission

```python file="outpost/transmissions.py" new
"""Turn rough radio text into data, and data into safe messages."""
import html
import re
from dataclasses import dataclass
from string import Template

REPORT = re.compile(
    r"""
    ^(?P<sign>[A-Z]{2}-\d{2})\s+to\s+base,\s*     # who is calling
    (?P<samples>\d+)\s+samples?\s+at\s+
    (?P<lat>\d{1,2}(?:\.\d+)?)(?P<side>[NS]),\s*  # latitude
    battery\s+(?P<battery>\d{1,3})%$
    """,
    re.VERBOSE,
)
CARD = Template("<p><b>$sign</b> has $battery% battery. Note: $note</p>")


@dataclass(frozen=True)
class Report:
    sign: str
    samples: int
    latitude: float
    battery: int


def parse(text: str) -> Report | None:
    """Return a Report, or None if the text doesn't fit the format."""
    found = REPORT.match(" ".join(text.split()))
    if found is None or int(found["battery"]) > 100:
        return None
    sign = 1 if found["side"] == "N" else -1
    return Report(found["sign"], int(found["samples"]), sign * float(found["lat"]), int(found["battery"]))


def card(report: Report, note: str) -> str:
    """HTML for the crew screen. The note comes from a person, so escape it."""
    return CARD.substitute(sign=report.sign, battery=report.battery, note=html.escape(note))


if __name__ == "__main__":
    lines = [
        "RV-07 to base,  3 samples at 18.45N, battery 64%",
        "DR-12 to base, 1 sample at 4S, battery 9%",
        "RV-07 to base, 3 samples at 18.45N, battery 640%",
        "hello?",
    ]
    for line in lines:
        print(parse(line))
    first = parse(lines[0])
    if first:
        print(card(first, "<script>open_airlock()</script>"))
```

```console run
python -m outpost.transmissions
```

```output
Report(sign='RV-07', samples=3, latitude=18.45, battery=64)
Report(sign='DR-12', samples=1, latitude=-4.0, battery=9)
None
None
<p><b>RV-07</b> has 64% battery. Note: &lt;script&gt;open_airlock()&lt;/script&gt;</p>
```

## Pro tips

- `re.VERBOSE` lets you put spaces and comments inside a pattern. Your future self will be grateful.
- Compile a pattern you use often, and name your groups. `found["battery"]` survives edits. `found.group(4)` doesn't.
- Greedy takes as much as it can, lazy as little. If a match is too long, add `?`.
- Don't parse HTML or JSON with regular expressions. Use a parser.
- A pattern such as `(a+)+$` can hang on crafted input. Keep repeats simple when strangers supply the text.

## When it breaks

- `"\bword"` without the `r`: `\b` turns into a backspace character.
- `AttributeError: 'NoneType' object has no attribute 'group'`: no match. Check before you use it.
