---
kind: lesson
id: pcei-3
title: Feed her clean data
order: 3
section: Data handling, analysis, and visualization
weight: 16.5%
---

## The big idea

WREN learns from whatever you give her, including your mistakes. Before the clever part comes the careful part: load it, check it, measure it, put it on one scale, and look at it with your own eyes.

## Trainer notes

Have two people describe themselves with three numbers (age, height, coffees a day). Work out both distances on the board, then change height from meters to millimeters. Suddenly only height matters. That's why we normalize.

## What you need to know

### Loading and converting

Objectives: 3.1

Read CSV, JSON and text files, and turn text into numbers. Nested JSON is dictionaries inside lists inside dictionaries: take one step at a time. Fix mixed spelling with `strip()` and `lower()`.

```python
import json
text = '{"sols": [{"sol": 1, "wind": " 42 "}, {"sol": 2, "wind": "n/a"}]}'
for record in json.loads(text)["sols"]:
    raw = record["wind"].strip()
    print(record["sol"], float(raw) if raw.replace(".", "").isdigit() else None)
```

```output
1 42.0
2 None
```

### Simple analysis

Objectives: 3.2

Mean, median, minimum, maximum and frequency answer most first questions. Sort to see the extremes, group to compare.

```python
from collections import Counter
from statistics import mean, median
winds = [12, 40, 41, 95, 12]
print(mean(winds), median(winds), min(winds), max(winds), Counter(winds).most_common(1))
```

```output
40 40 12 95 [(12, 2)]
```

### Vectors and distance

Objectives: 3.3

A vector is a list of numbers that describes one thing. Euclidean distance is the straight line. Manhattan distance adds the steps along each axis, like walking city blocks. Cosine similarity compares direction and ignores length: 1 means the same direction. Normalize first, so no feature shouts over the rest.

```python
import math
a, b = (1, 2), (4, 6)
print("euclidean", math.dist(a, b), "| manhattan", sum(abs(x - y) for x, y in zip(a, b)))
def cosine(u, v):
    return sum(x * y for x, y in zip(u, v)) / (math.hypot(*u) * math.hypot(*v))
print("cosine", round(cosine((1, 2), (2, 4)), 2), round(cosine((1, 0), (0, 1)), 2))
values = [10, 20, 40]
print([round((v - min(values)) / (max(values) - min(values)), 2) for v in values])
```

```output
euclidean 5.0 | manhattan 7
cosine 1.0 0.0
[0.0, 0.33, 1.0]
```

### Preparing with pandas

Objectives: 3.4

Select columns with `df[["wind", "dust"]]`, filter with a mask, and add columns by arithmetic. Feature selection picks the useful existing columns. Feature extraction makes new ones, such as "change in dust since yesterday".

```python
import pandas as pd
df = pd.DataFrame({"dust": [20, 35, 70], "note": ["a", "b", "c"]})
df["change"] = df["dust"].diff().fillna(0)          # extraction
print(df[["dust", "change"]][df["change"] > 10])    # selection, then a filter
```

```output
   dust  change
1    35    15.0
2    70    35.0
```

### Pictures

Objectives: 3.5

A line shows change, bars compare, a histogram shows spread. Label the axes. Read the chart before you read the average: two very different shapes can share one mean.

### Is this data fit to learn from?

Objectives: 3.6

Check for missing values, duplicates, errors, too few examples of one outcome, and groups that are absent. If storms are 2% of your data, a model can look brilliant by ignoring them. If the data all came from the north site, don't trust it in the south.

## Mission

```python file="mind/features.py" new
"""Prepare WREN's training data, and refuse data that isn't fit to learn from."""
import json

import matplotlib

matplotlib.use("Agg")
import matplotlib.pyplot as plt
import pandas as pd


def prepare(df):
    """Scale features to 0..1, add a trend, and label each sol with tomorrow."""
    out = pd.DataFrame({"sol": df["sol"]})
    limits = {}
    df = df.assign(dust_change=df["dust"].diff().fillna(0))
    for name in ("wind_kmh", "dust", "dust_change"):
        low, high = float(df[name].min()), float(df[name].max())
        limits[name] = [low, high]
        out[name] = (df[name] - low) / (high - low)
    out["storm_tomorrow"] = df["storm"].shift(-1)
    return out.dropna().astype({"storm_tomorrow": int}).round(3), limits


def fit_to_learn(table, label="storm_tomorrow"):
    """List the problems. An empty list means go ahead."""
    share = table[label].mean()
    checks = {
        "missing values": table.isna().any().any(),
        "fewer than 50 rows": len(table) < 50,
        f"unbalanced: {share:.0%} storms": not 0.1 <= share <= 0.9,
    }
    return [name for name, bad in checks.items() if bad]


if __name__ == "__main__":
    raw = pd.read_csv("data/telemetry.csv")
    table, limits = prepare(raw)
    table.to_csv("data/training.csv", index=False)
    with open("data/limits.json", "w", encoding="utf-8") as f:
        json.dump(limits, f, indent=2)
    print(table.head(3))
    print("problems:", fit_to_learn(table) or "none")

    fig, ax = plt.subplots(figsize=(8, 4))
    for value, color, name in ((0, "#58c4b8", "calm next sol"), (1, "#ff6a1a", "storm next sol")):
        ax.hist(table[table["storm_tomorrow"] == value]["dust"], bins=10, range=(0, 1), color=color, alpha=0.75, label=name)
    ax.set(title="High dust today often means a storm tomorrow", xlabel="Dust today (0 to 1)", ylabel="Number of sols")
    ax.legend(frameon=False)
    fig.tight_layout()
    fig.savefig("reports/dust.png", dpi=110)
```

```console run
python -m mind.features
```

```output
   sol  wind_kmh   dust  dust_change  storm_tomorrow
0    1     0.155  0.023        0.495               0
1    2     0.295  0.297        0.887               0
2    3     0.396  0.087        0.195               0
problems: none
```

![Chart made by this mission](/content/pcei-3-dust.png)

## Pro tips

- Save the scaling limits next to the model. New data has to be scaled with the training limits, not its own.
- Straight line: Euclidean. City blocks: Manhattan. Same direction: cosine.
- Selection chooses. Extraction creates. The exam swaps the two on purpose.
- Compare text meanings with cosine similarity. That's how search in modern AI systems works, and you'll use it in the capstone.

## When it breaks

- `ZeroDivisionError` in scaling: every value in the column is the same, so high minus low is 0.
- Leaking the answer: using tomorrow's wind to predict tomorrow's storm.
