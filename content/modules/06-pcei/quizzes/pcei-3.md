---
kind: quiz
id: pcei-3-check
lesson: pcei-3
---

## pcei-3-q1

What's the Manhattan distance from (1, 1) to (4, 5)?

- [x] 7
- [ ] 5
- [ ] 25
- [ ] 12

Why: 3 steps plus 4 steps.

## pcei-3-q2

Creating "dust change since yesterday" from the dust column is what?

- [x] Feature extraction
- [ ] Feature selection
- [ ] Normalization
- [ ] Labeling

Why: A new feature is made from existing data.

## pcei-3-q3

What does this print?

```python
v = [2, 4, 10]
print([(x - min(v)) / (max(v) - min(v)) for x in v])
```

- [x] [0.0, 0.25, 1.0]
- [ ] [0.2, 0.4, 1.0]
- [ ] [0.0, 0.5, 1.0]
- [ ] [2, 4, 10]

Why: 4 is a quarter of the way from 2 to 10.

## pcei-3-q4

Two vectors point in exactly the same direction. What's their cosine similarity?

- [x] 1
- [ ] 0
- [ ] -1
- [ ] It depends on their length

Why: Cosine ignores length.

## pcei-3-q5

Your training data has photos from only one country. What's the main risk?

- [x] Poor results for people and places it has never seen
- [ ] The files are too large
- [ ] Training is too fast
- [ ] There's no risk if accuracy is high

Why: A model learns the world it's shown.

## pcei-3-q6

Which chart shows how one feature is spread out?

- [x] A histogram
- [ ] A line chart
- [ ] A scatter plot
- [ ] A network diagram

Why: It counts how many values fall into each range.
