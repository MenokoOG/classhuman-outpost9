---
kind: lesson
id: pcad-5
title: Tell Earth what you found
order: 5
section: Data communication and visualization
weight: 10.4%
---

## The big idea

Mission control has 30 seconds for you. A table of 60 rows won't do it. One honest chart with one clear sentence will. This lesson is about being understood.

## Trainer notes

Each trainee gets 60 seconds to present one finding to a room playing "busy commander". The room may only answer "so what?" once. Do it twice, with a rewrite in between. Then the PCAD practice exam.

## What you need to know

### Matplotlib and Seaborn

Objectives: 5.1.1

Matplotlib draws on axes: `fig, ax = plt.subplots()`, then `ax.plot`, `ax.bar`, `ax.scatter`, `ax.hist` or `ax.boxplot`. Seaborn sits on top and draws statistical charts straight from a DataFrame, as in `sns.scatterplot(data=df, x="dust", y="power", hue="site")`.

```python
import matplotlib.pyplot as plt
fig, ax = plt.subplots()
ax.bar(["north", "south"], [82, 74])
ax.set_title("North makes more power")
ax.set_ylabel("kWh per sol")
fig.savefig("bars.png")
print(ax.get_title(), "|", len(ax.patches), "bars")
```

```output
North makes more power | 2 bars
```

### The right chart

Objectives: 5.1.2

Comparing groups: bars. Change over time: a line. Spread of one variable: a histogram or box plot. Relationship between two numbers: a scatter plot. Strength across many pairs: a heatmap. Parts of a whole: bars again, or a pie with very few slices.

### Labels and refinement

Objectives: 5.1.3

A title that states the finding. Axis names with units. Direct labels in place of a legend when you can. Colors that color-blind readers can tell apart, plus a second cue such as shape. Start bar axes at zero, because a cut axis exaggerates. Remove anything that doesn't help.

### Fit the message to the audience

Objectives: 5.2.1

Executives want the decision and its cost. Engineers want the method and the limits. The public wants plain words. Same facts, different order. Avoid jargon, offer alternative text for charts, and speak to the point of each slide without reading it out.

### Findings backed by evidence

Objectives: 5.2.2

Say what you found, the number that proves it, how sure you are, and what to do next. State limits openly. If the data surprised you, say so.

```text
Finding    Dust is costing us power.
Evidence   Each point of dust costs about 0.85 kWh (60 sols, see chart).
Limits     Two sites only. We haven't seen dust above 95.
Next step  Clean the north panels when dust passes 60.
```

## Mission

```python file="analysis/charts.py" new
"""One picture for mission control."""
import matplotlib

matplotlib.use("Agg")                      # draw to a file, no window needed
import matplotlib.pyplot as plt
import numpy as np
import pandas as pd

from analysis.stats import fit_line

CALM, STORM, INK = "#0b8f82", "#d92568", "#053a35"

df = pd.read_csv("data/telemetry.csv")
slope, intercept, _ = fit_line(df["dust"], df["power_kwh"])

fig, (left, right) = plt.subplots(1, 2, figsize=(11, 4.6), width_ratios=(3, 2))
fig.patch.set_facecolor("#fffdf2")

left.plot(df["sol"], df["power_kwh"], color=CALM, linewidth=2)
storms = df[df["storm"] == 1]
left.scatter(storms["sol"], storms["power_kwh"], color=STORM, zorder=3)
if len(storms):
    first = storms.iloc[0]
    left.annotate("storm sols", (first["sol"], first["power_kwh"]), xytext=(6, -26),
                  textcoords="offset points", color=STORM, weight="bold")
left.set(title="Power drops when storms arrive", xlabel="Sol", ylabel="Power (kWh)", ylim=(0, None))

for value, color, marker in ((0, CALM, "o"), (1, STORM, "^")):
    part = df[df["storm"] == value]
    right.scatter(part["dust"], part["power_kwh"], color=color, marker=marker, alpha=0.8)
edges = np.array([df["dust"].min(), df["dust"].max()])
right.plot(edges, slope * edges + intercept, color=INK, linestyle="--")
right.set(title=f"Each point of dust costs {-slope:.2f} kWh", xlabel="Dust level (0 to 100)", ylim=(0, None))

for ax in (left, right):
    ax.set_facecolor("#fffdf2")
    ax.spines[["top", "right"]].set_visible(False)
    ax.title.set(color=INK, weight="bold")

fig.tight_layout()
fig.savefig("reports/power.png", dpi=110)
print("saved reports/power.png")
```

```console run
python -m pip install matplotlib seaborn ; python -m analysis.charts
```

```output
saved reports/power.png
```

![Chart made by this mission](/content/pcad-5-power.png)

## Pro tips

- Write the title as the sentence you want people to remember. "Power against sol" is a label. "Power drops when storms arrive" is a finding.
- Show the chart to someone for five seconds, hide it, and ask what it said. If they can't tell you, fix it.
- Gray out everything except the point you're making.
- On chart-choice questions, find the verb. Compare: bar. Change: line. Relate: scatter. Spread: histogram.

## When it breaks

- A blank image: you called `plt.show()` before `savefig`, and some setups clear the figure.
- A 3D pie chart. It distorts every slice. Use bars.
