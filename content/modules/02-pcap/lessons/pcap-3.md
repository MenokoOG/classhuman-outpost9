---
kind: lesson
id: pcap-3
title: Decode the signal
order: 3
section: Strings
weight: 9.5%
---

## The big idea

A transmission arrives from Earth, scrambled. To a computer, text is just numbers with a lookup table. Once you see the numbers, you can shift them, sort them and check them. That's how you'll crack the message.

## Trainer notes

Give pairs a printed A to Z strip and a shifted message. Let them crack it by hand first. Then the code is only a faster version of what they already did.

## What you need to know

### Code points and encoding

Objectives: 3.1.1

Unicode gives every character a number, its code point. `ord()` gets the number and `chr()` goes back. An encoding such as UTF-8 turns code points into bytes. UTF-8 uses 1 to 4 bytes per character.

```python
print(ord("A"), ord("a"), chr(66), chr(ord("a") + 2))
text = "Olé"
data = text.encode("utf-8")
print(len(text), len(data), data)
print(data.decode("utf-8"))
```

```output
65 97 B c
3 4 b'Ol\xc3\xa9'
Olé
```

### Immutable, and compared by number

Objectives: 3.2.1

You can't change a string, only build a new one. Comparison goes character by character using code points. All capitals come before all lowercase letters, and digits come before both.

```python
print("Zebra" < "apple", "10" < "9", "sol" < "sols")
s = "rover"
t = s.replace("r", "R", 1)
print(s, t, s is t)
```

```output
True True True
rover Rover False
```

### The is-methods

Objectives: 3.2.2

These ask what kind of characters a string has. All of them return `False` for an empty string.

```python
print("R7".isalnum(), "R7".isalpha(), "77".isdigit())
print("  ".isspace(), "ABC1".isupper(), "abc".islower(), "".isalpha())
print("-5".isdigit(), "3.5".isdigit())
```

```output
True False True
True True True False
False False
```

### Search and order

Objectives: 3.2.3

`find` and `index` both search. `find` returns -1 when it fails and `index` raises `ValueError`. `rfind` searches from the right. `sorted("text")` gives a list of characters.

```python
msg = "dust storm at dusk"
print(msg.find("dus"), msg.rfind("dus"), msg.count("dus"), "storm" in msg)
print(msg.startswith("dust"), msg.endswith("k"))
print(sorted("rover"), "".join(sorted("rover")))
print(sorted(["b", "A", "c"]), sorted(["b", "A", "c"], key=str.lower))
```

```output
0 14 2 True
True True
['e', 'o', 'r', 'r', 'v'] eorrv
['A', 'b', 'c'] ['A', 'b', 'c']
```

## Mission

```python file="outpost/signals.py" new
"""Decode messages and check call signs."""


def shift(text, amount):
    """Move each letter along the alphabet, wrapping round at the end."""
    result = ""
    for letter in text:
        if letter.isalpha() and letter.isascii():
            start = ord("A") if letter.isupper() else ord("a")
            letter = chr((ord(letter) - start + amount) % 26 + start)
        result += letter
    return result


def crack(secret, known_word):
    """Try all 26 shifts and return (shift, message) for the one that fits."""
    for amount in range(26):
        guess = shift(secret, amount)
        if known_word in guess.lower():
            return amount, guess
    return None


def valid_call_sign(sign):
    """Two capital letters, a dash, then digits: RV-07."""
    prefix, dash, number = sign.partition("-")
    return len(prefix) == 2 and prefix.isalpha() and prefix.isupper() and dash == "-" and number.isdigit()


if __name__ == "__main__":
    secret = "Khoor Rxwsrvw 9. Vwrup duulyhv lq 3 vrov."
    print(crack(secret, "storm"))
    for sign in ["RV-07", "rv-07", "R7", "DR-x"]:
        print(sign, valid_call_sign(sign))
```

```console run
python -m outpost.signals
```

```output
(23, 'Hello Outpost 9. Storm arrives in 3 sols.')
RV-07 True
rv-07 False
R7 False
DR-x False
```

## Pro tips

- Learn two anchors: `ord("A")` is 65 and `ord("a")` is 97. The gap is 32. The exam loves it.
- Use `casefold()` to compare text people typed. It handles more languages than `lower()`.
- Building a long string with `+=` in a loop is slow. Collect pieces in a list and `"".join()` them.
- `isdigit()` says no to "-5" and "3.5". To check a number, try converting it and catch the error.

## When it breaks

- `UnicodeDecodeError`: the bytes were written in another encoding. Find out which, and don't guess.
- `TypeError: ord() expected a character`: `ord` takes exactly one character.
