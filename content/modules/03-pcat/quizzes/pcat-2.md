---
kind: quiz
id: pcat-2-check
lesson: pcat-2
---

## pcat-2-q1

What does refactoring change?

- [x] The structure of the code, not its behavior
- [ ] The behavior, not the structure
- [ ] Both at once
- [ ] Only the comments

Why: If behavior changes, it's a new feature or a fix.

## pcat-2-q2

In arrange, act, assert, where does calling the function under test belong?

- [x] Act
- [ ] Arrange
- [ ] Assert
- [ ] Before the test

Why: Arrange prepares, act calls, assert checks.

## pcat-2-q3

A test turns red right after a small refactoring step. What's the best next move?

- [x] Undo the step and try a smaller one
- [ ] Delete the test
- [ ] Make three more changes, then look
- [ ] Change the expected value until it passes

Why: The last step is the only suspect, so undoing it is quick and safe.

## pcat-2-q4

Which rule does copying the same price formula into four files break?

- [x] DRY
- [ ] KISS
- [ ] AAA
- [ ] PEP 257

Why: A rule should live in one place, so you change it once.

## pcat-2-q5

Which job is the weakest candidate for automation?

- [x] Judging whether a new screen feels confusing
- [ ] Checking 200 login cases after every change
- [ ] Comparing totals with last night's report
- [ ] Running the regression suite

Why: Human judgment is hard to script. Repetition is easy.
