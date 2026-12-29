---
kind: lesson
id: pcad-1
title: Dig out the data
order: 1
section: Data acquisition and pre-processing
weight: 29.2%
---

## The big idea

The base has recorded 60 sols of weather and power. It's a mess: missing values, a broken sensor that says 999, the same sol logged twice, and sector names typed three different ways.

Analysts say most of the job is cleaning, and they're right. Dirty data gives confident wrong answers. Today you turn the mess into something you can trust.

## Trainer notes

Hand out a printed messy table and colored pens. Groups mark every problem they find, then vote on how to fix each one. They'll disagree about filling gaps. Good. Make them write down the reason.

## What you need to know

### Collecting data, and doing it fairly

Objectives: 1.1.1

Data comes from surveys, interviews, sensors, logs, scraping, databases and APIs. Check that your sample represents the group you care about. Get consent, collect only what you need, remove names where you can, and follow privacy law such as GDPR. Say where the data came from.

### Joining sources

Objectives: 1.1.2

Aggregating means combining sources into one view. Agree on units, names and time zones first. Watch for the same record in two sources and for fields that share a name but mean different things.

### Where data lives

Objectives: 1.1.3

CSV files are simple and portable. A database handles many users and questions. A data warehouse holds cleaned, structured history for reporting. A data lake holds raw data of any shape. Cloud storage scales easily, but you manage access and cost.

### Structured or not

Objectives: 1.2.1

Structured data fits rows and columns. Unstructured data, such as photos, audio and free text, doesn't. JSON and XML sit between them: they have tags but no fixed table.

### Finding and fixing bad data

Objectives: 1.2.2

Look for missing values, duplicates, wrong types, impossible values and mixed spelling. For missing data, ask why it's missing. You can drop rows if there are few, fill with the median or a nearby value, or keep a "was missing" flag. An outlier may be an error or the most important thing in the file, so investigate before you delete.

A common outlier rule: outside Q1 - 1.5 x IQR to Q3 + 1.5 x IQR, where IQR is Q3 - Q1.

```python
import pandas as pd
s = pd.Series([20, 21, 19, 22, 999, None, 20])
q1, q3 = s.quantile([0.25, 0.75])
iqr = q3 - q1
print("missing", s.isna().sum(), "| outliers", s[(s < q1 - 1.5 * iqr) | (s > q3 + 1.5 * iqr)].tolist())
print("mean", round(s.mean(), 1), "| median", s.median())
```

```output
missing 1 | outliers [999.0]
mean 183.5 | median 20.5
```

One bad value moved the mean from about 20 to 183. The median didn't notice.

### Scaling and encoding

Objectives: 1.2.3

Min-max scaling squeezes values into 0 to 1. Z-score scaling centers on 0 with a standard deviation of 1. Scale when columns have very different ranges and a method compares distances. One-hot encoding turns categories into 0/1 columns.

```python
import pandas as pd
df = pd.DataFrame({"kwh": [10, 20, 40], "site": ["dome", "cave", "dome"]})
df["minmax"] = (df.kwh - df.kwh.min()) / (df.kwh.max() - df.kwh.min())
df["z"] = (df.kwh - df.kwh.mean()) / df.kwh.std()
print(df.round(2))
print(pd.get_dummies(df.site, dtype=int))
```

```output
   kwh  site  minmax     z
0   10  dome    0.00 -0.87
1   20  cave    0.33 -0.22
2   40  dome    1.00  1.09
   cave  dome
0     0     1
1     1     0
2     0     1
```

### A repeatable cleaning order

Objectives: 1.2.4

Trim and standardize text, convert types, remove duplicates, deal with impossible values, then fill gaps. Keep the raw file untouched and do every change in code, so you can run it again.

### Validation and integrity

Objectives: 1.3.1, 1.3.2

Check types, ranges and cross-references ("does every reading name a real sector?"). Integrity rules keep data consistent: a unique ID for each row, required fields never empty, and links that point at something real.

```python
import pandas as pd
df = pd.DataFrame({"sol": [1, 2, 2], "temp": [20.5, -300, 21]})
print("unique sols:", df.sol.is_unique)
print("in range:", df.temp.between(-140, 40).tolist())
```

```output
unique sols: False
in range: [True, False, True]
```

### Formats and datasets

Objectives: 1.4.1, 1.4.2

Know CSV (tables), JSON and XML (nested), and TXT (free text). `pd.read_csv`, `pd.read_json` and `pd.read_excel` load them, and `df.to_csv` saves. Good public datasets come with a description, a license and a date.

### Databases, APIs, web pages

Objectives: 1.4.3

Use `pd.read_sql` for databases, `requests` for APIs and BeautifulSoup for pages. You met the last two in the automation track. In every case, check the row count against what you expected.

### Preparing the table

Objectives: 1.4.4, 1.4.5

In a spreadsheet: one header row, one kind of value per column, no merged cells, no colors that carry meaning. For analysis: sort, filter, name columns clearly, and split the data into training and test parts before you learn anything from it.

## Mission

```python file="analysis/__init__.py" new

```

```python file="analysis/make_telemetry.py" new
"""Create 60 sols of realistic, badly kept telemetry."""
import csv
import random

rng = random.Random(9)
rows, dust = [], 20.0
for sol in range(1, 61):
    dust = max(5, min(95, dust + rng.gauss(0, 14)))
    wind = max(3, dust * 0.9 + rng.gauss(8, 9))
    power = 118 - 0.85 * dust + rng.gauss(0, 5)
    storm = int(wind + dust > 120)
    site = rng.choice(["North", "north ", "South", "SOUTH"])
    rows.append([sol, site, round(wind, 1), round(dust, 1), round(power, 1), storm])

rows[7][4] = ""            # power reading lost
rows[21][2] = "N/A"        # wind reading lost
rows[33][4] = 999          # stuck sensor
rows[48][3] = ""           # dust reading lost
rows.insert(15, list(rows[14]))   # logged twice
rows.insert(40, list(rows[39]))

with open("data/telemetry_raw.csv", "w", newline="", encoding="utf-8") as f:
    csv.writer(f).writerows([["Sol", " Site", "Wind_KMH", "Dust", "Power_kWh", "Storm"], *rows])
print(len(rows), "raw rows written")
```

```python file="analysis/clean.py" new
"""Turn raw telemetry into a table we can trust, and say what changed."""
import pandas as pd

RAW, CLEAN = "data/telemetry_raw.csv", "data/telemetry.csv"


def clean(df):
    notes = []
    df = df.rename(columns=lambda name: name.strip().lower())
    df["site"] = df["site"].str.strip().str.lower()

    before = len(df)
    df = df.drop_duplicates(subset="sol").reset_index(drop=True)
    notes.append(f"removed {before - len(df)} duplicate sols")

    numbers = ["wind_kmh", "dust", "power_kwh"]
    df[numbers] = df[numbers].apply(pd.to_numeric, errors="coerce")

    stuck = df["power_kwh"] > 200           # panels can't make this much
    df.loc[stuck, "power_kwh"] = None
    notes.append(f"blanked {stuck.sum()} impossible power reading")

    gaps = int(df[numbers].isna().sum().sum())
    df["was_missing"] = df[numbers].isna().any(axis=1)
    df[numbers] = df[numbers].interpolate().round(1)
    notes.append(f"filled {gaps} gaps from neighboring sols")
    return df, notes


def validate(df):
    assert df["sol"].is_unique, "duplicate sols"
    assert not df.isna().any().any(), "missing values"
    assert df["dust"].between(0, 100).all(), "dust out of range"
    assert set(df["site"]) == {"north", "south"}, "unknown site"


if __name__ == "__main__":
    table, changes = clean(pd.read_csv(RAW))
    validate(table)
    table.to_csv(CLEAN, index=False)
    print(*changes, sep="\n")
    print(table.head(4))
    print("shape", table.shape)
```

```console run
python -m pip install pandas ; python -m analysis.make_telemetry ; python -m analysis.clean
```

```output
62 raw rows written
removed 2 duplicate sols
blanked 1 impossible power reading
filled 4 gaps from neighboring sols
   sol   site  wind_kmh  dust  power_kwh  storm  was_missing
0    1  north      16.2   6.8      118.7      0        False
1    2  north      28.2  28.3       98.7      0        False
2    3  north      36.8  11.8      105.5      0        False
3    4  south       9.7   5.0      108.5      0        False
shape (60, 7)
```

## Pro tips

- Never edit the raw file. When someone asks "what did you change?", your script is the answer.
- Look first: `df.info()`, `df.describe()`, `df.isna().sum()` and `value_counts()` on every text column. Two minutes there saves hours.
- `errors="coerce"` turns bad text into missing values. Count them, or it hides problems silently.
- Fit scaling on training data only, then apply it to test data. Otherwise the test leaks into the training.

## When it breaks

- `KeyError: 'site'`: the header had a space in it. Print `df.columns.tolist()`.
- A number column with type `object` or `str`: one cell holds text such as "N/A".
