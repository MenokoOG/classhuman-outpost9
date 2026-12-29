---
kind: quiz
id: pcep-2-check
lesson: pcep-2
---

## pcep-2-q1

What does this print?

```python
total = 0
for n in range(1, 8, 3):
    total += n
print(total)
```

- [x] 12
- [ ] 28
- [ ] 11
- [ ] 5

Why: The values are 1, 4 and 7. They add to 12.

## pcep-2-q2

What does this print?

```python
n = 5
while n > 0:
    n -= 2
    if n == 1:
        break
print(n)
```

- [x] 1
- [ ] -1
- [ ] 3
- [ ] 0

Why: 5 becomes 3, then 1, and `break` leaves the loop with n still 1.

## pcep-2-q3

What does this print?

```python
for i in range(3):
    for j in range(i):
        print(j, end="")
```

- [x] 001
- [ ] 012
- [ ] 000102
- [ ] 0123

Why: When i is 0 the inner range is empty. Then you get 0, then 0 and 1.

## pcep-2-q4

What does this print?

```python
x = 15
if x > 5:
    print("A", end="")
elif x > 10:
    print("B", end="")
if x > 12:
    print("C", end="")
```

- [x] AC
- [ ] ABC
- [ ] A
- [ ] BC

Why: The `elif` is skipped once the `if` matched. The second `if` is a separate test.

## pcep-2-q5

What does `pass` do inside a loop?

- [x] Nothing; the loop carries on with the next line
- [ ] Skips to the next pass
- [ ] Leaves the loop
- [ ] Ends the program

Why: `pass` is a placeholder. `continue` skips ahead and `break` leaves.

## pcep-2-q6

What does this print?

```python
print(list(range(10, 0, -4)))
```

- [x] [10, 6, 2]
- [ ] [10, 6, 2, -2]
- [ ] [0, 4, 8]
- [ ] []

Why: It counts down by 4 and stops before reaching 0.
