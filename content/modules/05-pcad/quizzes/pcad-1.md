---
kind: quiz
id: pcad-1-check
lesson: pcad-1
---

## pcad-1-q1

Which measure of the middle is least affected by one huge wrong value?

- [x] The median
- [ ] The mean
- [ ] The range
- [ ] The standard deviation

Why: The median depends on order, not size.

## pcad-1-q2

What does this print?

```python
import pandas as pd
s = pd.to_numeric(pd.Series(["4", "N/A", "6"]), errors="coerce")
print(s.isna().sum(), s.mean())
```

- [x] 1 5.0
- [ ] 0 5.0
- [ ] 1 3.3
- [ ] ValueError

Why: "N/A" becomes missing, and `mean` skips missing values.

## pcad-1-q3

What does min-max scaling do?

- [x] Maps values onto 0 to 1
- [ ] Gives a mean of 0 and a standard deviation of 1
- [ ] Removes outliers
- [ ] Turns categories into columns

Why: The second option describes z-scores.

## pcad-1-q4

What's a data lake?

- [x] A store of raw data in any format
- [ ] A cleaned, structured store for reports
- [ ] A single CSV file
- [ ] A backup of a database

Why: The cleaned and structured one is a warehouse.

## pcad-1-q5

You find an extreme reading. What comes first?

- [x] Find out whether it's an error or a real event
- [ ] Delete it
- [ ] Replace it with the mean
- [ ] Ignore it

Why: The most extreme point is sometimes the discovery.

## pcad-1-q6

What does this print?

```python
import pandas as pd
df = pd.DataFrame({"a": [1, 1, 2], "b": [5, 5, 5]})
print(len(df.drop_duplicates()), len(df.drop_duplicates(subset="b")))
```

- [x] 2 1
- [ ] 2 3
- [ ] 3 1
- [ ] 1 1

Why: Whole rows give two different ones. Column b alone has one distinct value.

## pcad-1-q7

Which practice protects people in your dataset best?

- [x] Collect only what you need and remove names
- [ ] Collect everything in case it's useful
- [ ] Email the raw file to the team
- [ ] Keep the names in a hidden column

Why: Data you never collected can't leak.
