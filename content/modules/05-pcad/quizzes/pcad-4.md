---
kind: quiz
id: pcad-4-check
lesson: pcad-4
---

## pcad-4-q1

What does this print?

```python
import pandas as pd
s = pd.Series([5, 6, 7, 8])
print(len(s.loc[1:2]), len(s.iloc[1:2]))
```

- [x] 2 1
- [ ] 1 1
- [ ] 2 2
- [ ] 1 2

Why: `loc` includes the end label. `iloc` stops before the end position.

## pcad-4-q2

A model scores 99% on training data and 61% on test data. What is it?

- [x] Overfitting
- [ ] Underfitting
- [ ] Well balanced
- [ ] Unsupervised

Why: It memorized the training data.

## pcad-4-q3

What does this print?

```python
import numpy as np
print(np.array([1, 2, 3]) + 1, [1, 2] + [1])
```

- [x] [2 3 4] [1, 2, 1]
- [ ] [2 3 4] [2, 3]
- [ ] [1 2 3 1] [1, 2, 1]
- [ ] TypeError

Why: Arrays add to each item. Lists join.

## pcad-4-q4

Which merge keeps rows from the left table that have no match?

- [x] `how="left"`
- [ ] `how="inner"`
- [ ] `how="right"`
- [ ] `how="cross"`

Why: Missing details from the right appear as NaN.

## pcad-4-q5

What does this print?

```python
import pandas as pd
df = pd.DataFrame({"g": ["a", "b", "a"], "v": [1, 5, 3]})
print(df.groupby("g")["v"].mean().to_dict())
```

- [x] {'a': 2.0, 'b': 5.0}
- [ ] {'a': 4, 'b': 5}
- [ ] {'a': 1.0, 'b': 5.0}
- [ ] {'g': 3.0}

Why: The two a values, 1 and 3, average to 2.

## pcad-4-q6

How should you split data that has a time order?

- [x] Train on earlier data and test on later data
- [ ] Shuffle, then split
- [ ] Train and test on everything
- [ ] Test on earlier data

Why: The real job is predicting the future from the past.

## pcad-4-q7

What does high variance mean for a model?

- [x] Small changes in training data change it a lot
- [ ] It's too simple
- [ ] It has no errors
- [ ] It ignores the training data

Why: High bias is the "too simple" one.
