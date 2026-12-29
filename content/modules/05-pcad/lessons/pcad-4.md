---
kind: lesson
id: pcad-4
title: Ask better questions
order: 4
section: Data analysis and modeling
weight: 18.8%
---

## The big idea

You can now trust the data and measure doubt. Next you slice it from every angle: by site, by week, storms against calm. Then you'll build a model and test it on sols it has never seen, because a model that only remembers the past is useless on Mars.

## Trainer notes

Print a scatter of ten points. One group draws a straight line, another draws a curve that hits every point. Now reveal five new points and measure who was closer. Overfitting, felt in the hands.

## What you need to know

### Cleaning with pandas

Objectives: 4.1.1

The workhorses are `dropna`, `fillna`, `drop_duplicates`, `astype`, `rename`, `replace` and the `.str` methods. They return new tables, so assign the result.

### Merge and reshape

Objectives: 4.1.2

`merge` joins on a key, as in SQL. `concat` stacks tables. `pivot_table` turns rows into columns, and `melt` turns columns into rows.

```python
import pandas as pd
readings = pd.DataFrame({"site": ["north", "south", "cave"], "kwh": [90, 70, 5]})
panels = pd.DataFrame({"site": ["north", "south"], "panels": [40, 30]})
print(readings.merge(panels, on="site", how="left"))
long = pd.DataFrame({"week": [1, 1, 2], "site": ["n", "s", "n"], "kwh": [9, 7, 8]})
print(long.pivot_table(index="week", columns="site", values="kwh"))
```

```output
    site  kwh  panels
0  north   90    40.0
1  south   70    30.0
2   cave    5     NaN
site    n    s
week          
1     9.0  7.0
2     8.0  NaN
```

### Series and DataFrame

Objectives: 4.1.3

A Series is one labeled column. A DataFrame is a table of Series that share an index. `df["a"]` gives a Series, and `df[["a"]]` gives a one-column DataFrame.

### loc, iloc and masks

Objectives: 4.1.4

`loc` uses labels and includes the end of a slice. `iloc` uses positions and leaves it out. A mask is a column of True and False. Combine masks with `&` and `|`, and put each test in brackets.

```python
import pandas as pd
df = pd.DataFrame({"dust": [10, 60, 80], "site": ["n", "s", "n"]}, index=[101, 102, 103])
print(df.loc[101:102, "dust"].tolist(), df.iloc[0:1]["dust"].tolist())
print(df[(df.dust > 20) & (df.site == "n")])
```

```output
[10, 60] [10]
     dust site
103    80    n
```

### NumPy

Objectives: 4.1.5

A NumPy array holds one type and works on every item at once, with no loop. Broadcasting stretches a single value or row to fit. It's much faster than lists for numbers. Lists hold mixed types and grow easily.

```python
import numpy as np
a = np.array([[1, 2, 3], [4, 5, 6]])
print(a.shape, a.dtype.kind, a * 10, a.mean(axis=0), a.sum(axis=1), sep="\n")
print(a[a > 3], [1, 2] * 2, np.array([1, 2]) * 2)
```

```output
(2, 3)
i
[[10 20 30]
 [40 50 60]]
[2.5 3.5 4.5]
[ 6 15]
[4 5 6] [1, 2, 1, 2] [2 4]
```

### Group and summarize

Objectives: 4.1.6

`groupby` splits the table into piles, `agg` calculates for each, and the results are joined up again.

```python
import pandas as pd
df = pd.DataFrame({"site": ["n", "s", "n"], "kwh": [90, 70, 80]})
print(df.groupby("site")["kwh"].agg(["count", "mean", "max"]))
```

```output
      count  mean  max
site                  
n         2  85.0   90
s         1  70.0   70
```

### Descriptive statistics in code

Objectives: 4.2.1

`df.describe()`, `value_counts()`, `corr(numeric_only=True)` and `quantile()` give the quick picture.

### Why hold back a test set

Objectives: 4.2.2

Train on one part and test on another the model has never seen, often 80% and 20%. For data in time order, train on the past and test on the future. Shuffling would let the model peek.

### Supervised learning, overfitting, bias and variance

Objectives: 4.2.3

Supervised learning learns from examples with known answers. Overfitting is memorizing: great on training data, poor on new data. Underfitting is too simple for either. High bias means too simple. High variance means too sensitive to the exact training data. You want the balance in between.

```python
import numpy as np
rng = np.random.default_rng(1)
x = np.linspace(0, 1, 20); y = 2 * x + rng.normal(0, 0.2, 20)
train, test = np.arange(20) % 2 == 0, np.arange(20) % 2 == 1
for degree in (0, 1, 9):
    fit = np.polyfit(x[train], y[train], degree)
    err = [float(np.mean((np.polyval(fit, x[s]) - y[s]) ** 2)) for s in (train, test)]
    print(f"degree {degree}: train {err[0]:.3f}, test {err[1]:.3f}")
```

```output
degree 0: train 0.293, test 0.384
degree 1: train 0.006, test 0.020
degree 9: train 0.000, test 1.236
```

Degree 0 underfits. Degree 9 hits every training point exactly and does worst on new ones.

## Mission

```python file="analysis/model.py" new
"""Slice the telemetry, then predict power on sols the model has never seen."""
import numpy as np
import pandas as pd
from sklearn.linear_model import LinearRegression
from sklearn.metrics import mean_absolute_error

SITES = pd.DataFrame({"site": ["north", "south"], "panels": [44, 40], "lead": ["Amara", "Teo"]})


def explore(df):
    table = df.merge(SITES, on="site", how="left")
    table["week"] = (table["sol"] - 1) // 7 + 1
    table["sky"] = np.where(table["storm"] == 1, "storm", "calm")
    print(table.groupby("sky")["power_kwh"].agg(["count", "mean", "min"]).round(1))
    print(table[table["week"] <= 3].pivot_table(index="week", columns="site", values="power_kwh").round(1))
    worst = table.loc[table["power_kwh"].idxmin()]
    print(f"worst sol: {worst['sol']} ({worst['power_kwh']} kWh), site lead {worst['lead']}")


def test_model(df):
    past, future = df[df["sol"] <= 48], df[df["sol"] > 48]      # never shuffle time
    features = ["dust", "wind_kmh"]
    model = LinearRegression().fit(past[features], past["power_kwh"])
    baseline = [past["power_kwh"].mean()] * len(future)
    for name, guess in (("always the average", baseline), ("our model", model.predict(future[features]))):
        print(f"{name}: off by {mean_absolute_error(future['power_kwh'], guess):.1f} kWh on average")


if __name__ == "__main__":
    data = pd.read_csv("data/telemetry.csv")
    explore(data)
    test_model(data)
```

```console run
python -m pip install scikit-learn ; python -m analysis.model
```

```output
       count  mean   min
sky                     
calm      46  97.8  66.7
storm     14  59.9  46.1
site  north  south
week              
1     104.3  108.5
2      67.6   73.5
3      62.4   60.5
worst sol: 11 (46.1 kWh), site lead Amara
always the average: off by 29.5 kWh on average
our model: off by 3.6 kWh on average
```

## Pro tips

- Always compare a model with a dumb baseline, such as "always guess the average". If it can't beat that, stop.
- Chain tests as `(a) & (b)`. Writing `and` between two columns raises "The truth value of a Series is ambiguous".
- `loc` includes the end and `iloc` doesn't. The exam checks it nearly every time.
- After a merge, compare row counts. If you have more rows than before, your key wasn't unique.

## When it breaks

- `ChainedAssignmentError` warnings or changes that don't stick: set values with `df.loc[mask, "col"] = value`.
- Your model is perfect: the answer is probably hiding in one of the features.
