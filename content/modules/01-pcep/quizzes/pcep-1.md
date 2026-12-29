---
kind: quiz
id: pcep-1-check
lesson: pcep-1
---

## pcep-1-q1

What does this print?

```python
print(7 // 2 * 2 + 7 % 2)
```

- [x] 7
- [ ] 8
- [ ] 7.0
- [ ] 6

Why: `7 // 2` is 3, times 2 is 6, plus the remainder 1 gives 7. All ints, so no decimal point.

## pcep-1-q2

What does this print?

```python
print(2 ** 3 ** 2)
```

- [x] 512
- [ ] 64
- [ ] 12
- [ ] 36

Why: Power works right to left: 3 ** 2 is 9, then 2 ** 9 is 512.

## pcep-1-q3

What does this print?

```python
a = "3"
b = 2
print(a * b)
```

- [x] 33
- [ ] 6
- [ ] 5
- [ ] TypeError

Why: A string times an int repeats the string.

## pcep-1-q4

What does this print?

```python
print(-7 // 2, int(-7 / 2))
```

- [x] -4 -3
- [ ] -3 -3
- [ ] -4 -4
- [ ] -3 -4

Why: `//` floors down to -4. `int()` cuts -3.5 toward zero, giving -3.

## pcep-1-q5

A program runs to the end without a message but reports the wrong oxygen level. What kind of error is it?

- [x] A logic error
- [ ] A syntax error
- [ ] A runtime error
- [ ] An indentation error

Why: Python can't detect a logic error. The code is legal; the thinking behind it is wrong.

## pcep-1-q6

Which name is a legal variable name?

- [x] `_sol9`
- [ ] `9sol`
- [ ] `sol-9`
- [ ] `class`

Why: A name can start with an underscore. It can't start with a digit, contain a hyphen, or be a keyword.
