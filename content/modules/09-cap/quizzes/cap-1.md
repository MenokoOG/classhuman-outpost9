---
kind: quiz
id: cap-1-check
lesson: cap-1
---

## cap-1-q1

In an agent, what actually runs a tool?

- [x] Your code, after the model asks for it
- [ ] The model itself
- [ ] The model provider's website
- [ ] The user's browser

Why: The model only produces a request.

## cap-1-q2

Why send tool errors back to the model as text?

- [x] So it can correct itself or try another way
- [ ] To hide them from the logs
- [ ] Because exceptions aren't allowed in Python
- [ ] To make the loop longer

Why: A crash ends the job. A clear message lets it recover.

## cap-1-q3

What stops an agent from opening the airlock by itself?

- [x] The code refuses risky tools without human approval
- [ ] A polite sentence in the prompt
- [ ] The model's good judgment
- [ ] A longer description

Why: Rules in code hold even when the model is fooled.

## cap-1-q4

Why have a turn limit?

- [x] To stop a confused agent from running and spending forever
- [ ] To make answers shorter
- [ ] Because models can only take 8 turns
- [ ] To save disk space

Why: It's the same endless-loop lesson from Landing, with a bill attached.
