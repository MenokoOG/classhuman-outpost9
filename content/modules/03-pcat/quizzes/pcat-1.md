---
kind: quiz
id: pcat-1-check
lesson: pcat-1
---

## pcat-1-q1

A typo is in a function that nobody calls yet. What do you have?

- [x] A defect without a failure
- [ ] A failure without a defect
- [ ] An error in production
- [ ] Nothing, because the code never ran

Why: The defect exists in the code. A failure appears only when it runs.

## pcat-1-q2

Which principle says that repeated identical tests stop finding new bugs?

- [x] The pesticide paradox
- [ ] Defect clustering
- [ ] The absence-of-errors fallacy
- [ ] Early testing

Why: Like insects and pesticide, the surviving bugs are the ones your tests miss.

## pcat-1-q3

Where should most tests sit in the pyramid?

- [x] At the unit level
- [ ] At the end-to-end level
- [ ] At the acceptance level
- [ ] Spread evenly

Why: They're fast, cheap and point straight at the fault.

## pcat-1-q4

A suite has 100% line coverage. What does that prove?

- [x] Every line ran at least once
- [ ] There are no bugs
- [ ] Every branch and value was checked
- [ ] The product meets user needs

Why: Running a line isn't the same as checking its result.

## pcat-1-q5

Which question describes validation?

- [x] Did we build the right product?
- [ ] Did we build the product right?
- [ ] Does the code compile?
- [ ] Is coverage above 80%?

Why: Validation is about user need. Verification is about the specification.

## pcat-1-q6

Oxygen under 16 means EVACUATE. Which inputs are boundary values?

- [x] 15.9 and 16
- [ ] 1 and 100
- [ ] 10 and 30
- [ ] 0 and -5

Why: Boundary tests sit right at the edge, where off-by-one mistakes live.

## pcat-1-q7

What does this print?

```python
def f(x):
    return x
    x = 5
print(f(1))
```

- [x] 1
- [ ] 5
- [ ] None
- [ ] UnboundLocalError

Why: The line after `return` is dead code. `x` is a parameter, so it already has a value.
