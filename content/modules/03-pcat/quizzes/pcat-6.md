---
kind: quiz
id: pcat-6-check
lesson: pcat-6
---

## pcat-6-q1

What's the correct TDD order?

- [x] Red, green, refactor
- [ ] Green, red, refactor
- [ ] Refactor, red, green
- [ ] Red, refactor, green

Why: Fail first, then pass, then tidy up.

## pcat-6-q2

What do you write in the green step?

- [x] The simplest code that makes the test pass
- [ ] The complete final design
- [ ] More tests
- [ ] Documentation

Why: Cleaning up belongs to the refactor step.

## pcat-6-q3

In BDD, which word introduces the event being tested?

- [x] When
- [ ] Given
- [ ] Then
- [ ] And

Why: Given is the starting state and Then is the expected result.

## pcat-6-q4

Your new test passes before you've written any code. What should you think?

- [x] The test may not be checking what I meant
- [ ] Great, the feature is done
- [ ] TDD doesn't work here
- [ ] I should delete the other tests

Why: You need to see it fail for the right reason.

## pcat-6-q5

Which situation suits TDD least?

- [x] Exploring an idea you'll probably throw away
- [ ] A price calculation with clear rules
- [ ] Fixing a bug you can reproduce
- [ ] A function with known inputs and outputs

Why: When you don't know what you want, tests written first have nothing to say.
