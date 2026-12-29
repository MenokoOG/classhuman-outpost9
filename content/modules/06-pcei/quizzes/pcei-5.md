---
kind: quiz
id: pcei-5-check
lesson: pcei-5
---

## pcei-5-q1

What does "human in the loop" mean?

- [x] A person reviews or approves important AI decisions
- [ ] A person wrote the code
- [ ] The AI imitates a person
- [ ] People provided the training data

Why: The system can't take the key step alone.

## pcei-5-q2

Which of these is safe to paste into a public chatbot?

- [x] A made-up example with no real data
- [ ] A customer list
- [ ] Your server password, briefly
- [ ] A colleague's medical note

Why: Assume anything you paste may be stored.

## pcei-5-q3

A hiring model learned from past hires who were nearly all men. What's the likely problem?

- [x] It may repeat that bias
- [ ] It will be too slow
- [ ] It can't be used on a laptop
- [ ] None, because the data is real

Why: Real history can still be unfair history.

## pcei-5-q4

An AI answer cites a study you can't find anywhere. What do you do?

- [x] Don't rely on it until you find an independent source
- [ ] Trust it, since it gave a source
- [ ] Ask the same AI whether it's sure, and accept that
- [ ] Share it with a warning

Why: Invented references are a known failure.

## pcei-5-q5

What is explainability?

- [x] Being able to say why a system gave an answer
- [ ] Making the system faster
- [ ] Hiding how it works for security
- [ ] Publishing the user's data

Why: People affected by a decision deserve a reason.

## pcei-5-q6

What does this print?

```python
def gate(action, sure):
    return "human" if action == "airlock" or sure < 0.7 else "go"
print(gate("airlock", 0.99), gate("lights", 0.8))
```

- [x] human go
- [ ] go go
- [ ] human human
- [ ] go human

Why: The airlock always needs a person, however sure the system is.
