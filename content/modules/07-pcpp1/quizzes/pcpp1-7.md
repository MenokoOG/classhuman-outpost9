---
kind: quiz
id: pcpp1-7-check
lesson: pcpp1-7
---

## pcpp1-7-q1

Version 2.4.1 gets a new feature that breaks nothing. What's the next version?

- [x] 2.5.0
- [ ] 3.0.0
- [ ] 2.4.2
- [ ] 2.4.1a

Why: New and compatible means MINOR, and PATCH resets to 0.

## pcpp1-7-q2

When should you not rebase a branch?

- [x] When others are already working from it
- [ ] When it has one commit
- [ ] When main has moved on
- [ ] When tests pass

Why: Rebasing rewrites commits that they depend on.

## pcpp1-7-q3

Who's accountable for AI-written code in production?

- [x] The person who approved and merged it
- [ ] The AI tool's vendor
- [ ] Nobody
- [ ] The AI

Why: Accountability stays with people.

## pcpp1-7-q4

What belongs in a decision record?

- [x] Context, options, decision and consequences
- [ ] Every line of code changed
- [ ] The team's phone numbers
- [ ] Only the final choice

Why: The reasons are the valuable part a year later.

## pcpp1-7-q5

What do feature flags let you do?

- [x] Merge unfinished work that stays switched off
- [ ] Skip testing
- [ ] Hide code from reviewers
- [ ] Avoid version control

Why: They separate deploying code from releasing a feature.

## pcpp1-7-q6

What's the safest way to undo a bad commit on a shared branch?

- [x] `git revert`
- [ ] `git reset --hard` and force-push
- [ ] Delete the repository
- [ ] Edit the history by hand

Why: It adds a new commit that reverses the change and keeps the history.
