---
kind: lesson
id: pcad-3
title: Is it a pattern or luck?
order: 3
section: Statistical analysis
weight: 8.3%
---

## The big idea

Dust seems to cut your solar power. Is that real, or did you see faces in the clouds? Statistics is how you argue with yourself honestly. You'll measure how strong the link is, how sure you can be, and what to expect tomorrow.

## Trainer notes

Do a live bootstrap. Everyone writes their commute in minutes on a slip and puts it in a hat. Draw a slip, record it, put it back, and repeat until you have a full sample. Average it. Do it five times and watch the average wobble. That wobble is the interval.

## What you need to know

### Describing a set of numbers

Objectives: 3.1.1

Center: mean, median, mode. Spread: range, variance, standard deviation, IQR. Shape: a normal distribution is a symmetrical bell, where about 68% of values lie within one standard deviation of the mean and 95% within two. A right-skewed set has a long tail to the right, and its mean is above its median.

```python
import statistics as st
data = [4, 5, 5, 6, 30]
print(st.mean(data), st.median(data), st.mode(data))
print(round(st.stdev(data), 2), round(st.pstdev(data), 2))
```

```output
10 5 5
11.2 10.02
```

`stdev` divides by n - 1 (a sample). `pstdev` divides by n (the whole population).

### Relationships

Objectives: 3.1.2

Correlation (r) runs from -1 to 1. Near 1, they rise together. Near -1, one rises as the other falls. Near 0, there's no straight-line link. A scatter plot shows what r can't: curves, clusters and outliers.

Correlation isn't cause. Ice cream sales and sunburn both follow the sun.

```python
import numpy as np
dust = np.array([10, 20, 30, 40])
print(round(np.corrcoef(dust, 100 - dust)[0, 1], 2), round(np.corrcoef(dust, [5, 9, 9, 6])[0, 1], 2))
```

```output
-1.0 0.19
```

### Bootstrapping

Objectives: 3.2.1

You have one sample. How much would your answer move with another? Pretend: draw a new sample of the same size from your own data, with replacement, thousands of times. The middle 95% of the answers is a 95% confidence interval. It needs no bell curve, but it can't fix a small or biased sample.

```python
import numpy as np
rng = np.random.default_rng(9)
power = np.array([80, 95, 70, 88, 91, 60, 85, 99])
means = [rng.choice(power, size=len(power), replace=True).mean() for _ in range(5000)]
low, high = np.percentile(means, [2.5, 97.5])
print(f"mean {power.mean():.1f}, 95% interval {low:.0f} to {high:.0f}")
```

```output
mean 83.5, 95% interval 75 to 91
```

### Linear and logistic regression

Objectives: 3.2.2

Linear regression fits a straight line to predict a number: y = slope x X + intercept. R² says how much of the variation the line explains. Logistic regression predicts the chance of a yes or no. Its S-shaped curve stays between 0 and 1.

Linear regression assumes a roughly straight relationship, independent errors and even spread. Don't predict far outside the range you measured.

```python
import numpy as np
hours = np.array([1, 2, 3, 4]); score = np.array([52, 58, 68, 74])
slope, intercept = np.polyfit(hours, score, 1)
print(round(slope, 1), round(intercept, 1), "| 5 hours:", round(slope * 5 + intercept))
print("logistic:", [round(float(1 / (1 + np.exp(-z))), 2) for z in (-3, 0, 3)])
```

```output
7.6 44.0 | 5 hours: 82
logistic: [0.05, 0.5, 0.95]
```

## Mission

```python file="analysis/stats.py" new
"""Does dust really cut our power, and how sure are we?"""
import numpy as np
import pandas as pd


def fit_line(x, y):
    """Return slope, intercept and R squared."""
    slope, intercept = np.polyfit(x, y, 1)
    left_over = y - (slope * x + intercept)
    return slope, intercept, 1 - (left_over**2).sum() / ((y - y.mean()) ** 2).sum()


def bootstrap_slope(x, y, rounds=2000, seed=9):
    """Refit on resampled sols to see how much the slope moves."""
    rng = np.random.default_rng(seed)
    picks = (rng.integers(0, len(x), len(x)) for _ in range(rounds))
    return np.percentile([np.polyfit(x[p], y[p], 1)[0] for p in picks], [2.5, 97.5])


if __name__ == "__main__":
    df = pd.read_csv("data/telemetry.csv")
    dust, power = df["dust"].to_numpy(), df["power_kwh"].to_numpy()
    print(df[["dust", "power_kwh"]].describe().round(1).loc[["mean", "50%", "std", "min", "max"]])
    print(f"correlation: {np.corrcoef(dust, power)[0, 1]:.2f}")
    slope, intercept, r2 = fit_line(dust, power)
    low, high = bootstrap_slope(dust, power)
    print(f"each point of dust costs {-slope:.2f} kWh (95% interval {-high:.2f} to {-low:.2f})")
    print(f"R squared {r2:.2f}. At dust 50 expect {slope * 50 + intercept:.0f} kWh")
```

```console run
python -m analysis.stats
```

```output
      dust  power_kwh
mean  35.1       88.9
50%   33.0       94.1
std   25.3       21.9
min    5.0       46.1
max   83.5      123.2
correlation: -0.98
each point of dust costs 0.85 kWh (95% interval 0.80 to 0.90)
R squared 0.95. At dust 50 expect 76 kWh
```

## Pro tips

- Report the interval with the number. "0.85, probably between 0.80 and 0.90" is far more honest than "0.85".
- If the interval for a slope includes 0, you can't claim an effect.
- Always plot before you trust r. Four very different scatter plots can share the same r.
- "Predict a number" means linear. "Predict yes or no" means logistic, despite the word regression.

## When it breaks

- Mixing up `np.std` (divides by n) and pandas `.std()` (divides by n - 1). Their answers differ slightly.
- Predicting power at dust 300. The line goes negative. The panels can't.
