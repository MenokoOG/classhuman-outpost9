---
kind: quiz
id: pcad-3-check
lesson: pcad-3
---

## pcad-3-q1

In a right-skewed set, how do the mean and median compare?

- [x] The mean is above the median
- [ ] The mean is below the median
- [ ] They're equal
- [ ] The median is always 0

Why: The long right tail pulls the mean up.

## pcad-3-q2

What makes bootstrapping work?

- [x] Drawing samples of the same size with replacement
- [ ] Drawing smaller samples without replacement
- [ ] Collecting new data
- [ ] Removing outliers first

Why: Without replacement you'd get the same set every time.

## pcad-3-q3

Which method fits "will there be a storm, yes or no"?

- [x] Logistic regression
- [ ] Linear regression
- [ ] The median
- [ ] A histogram

Why: It gives a probability between 0 and 1.

## pcad-3-q4

What does this print?

```python
import statistics as st
print(st.median([9, 1, 4, 2]), st.mode([1, 1, 2]))
```

- [x] 3.0 1
- [ ] 4 1
- [ ] 2 1
- [ ] 2.5 1

Why: Sorted: 1, 2, 4, 9. The middle two average to 3.

## pcad-3-q5

r is -0.92 between dust and power. What can you say?

- [x] More dust goes with less power, strongly
- [ ] Dust causes 92% of power loss
- [ ] There's almost no relationship
- [ ] More dust goes with more power

Why: The sign gives direction and the size gives strength. Cause needs more evidence.

## pcad-3-q6

About how much of a normal distribution lies within two standard deviations of the mean?

- [x] 95%
- [ ] 68%
- [ ] 50%
- [ ] 99.9%

Why: 68% is within one.
