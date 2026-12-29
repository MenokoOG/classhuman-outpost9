---
kind: lesson
id: pcad-2
title: Build the archive
order: 2
section: Programming and database skills
weight: 33.3%
---

## The big idea

A CSV is a notebook. A database is a librarian: it stores things safely and answers questions such as "which site was dustiest?" in one sentence. That sentence is written in SQL, and Python can speak it.

The first half of this section is Python you already know, so treat it as a quick check. The new part is SQL.

## Trainer notes

Run a human database. Trainees are rows holding cards. Call out "WHERE site is north" and the others sit down. "GROUP BY site", and they form clusters. "HAVING more than 2", and small clusters sit. The query order sticks for good.

## What you need to know

### Python check: flow and functions

Objectives: 2.1.1, 2.1.2

Loops, conditions, functions, default values, `*args` and scope all come up again here. If any feel shaky, revisit Landing lessons 2 and 4.

### The data science toolbox

Objectives: 2.1.3

NumPy does fast array maths. pandas handles tables. Matplotlib and Seaborn draw. SciPy and statsmodels do statistics. scikit-learn does machine learning. Jupyter notebooks mix code, output and notes.

### Core structures

Objectives: 2.1.4

Lists, tuples, sets and dictionaries, plus `collections.Counter` for counting and `defaultdict` for grouping.

```python
from collections import Counter, defaultdict
sites = ["north", "south", "north"]
print(Counter(sites).most_common(1))
groups = defaultdict(list)
for site, dust in [("north", 40), ("south", 10), ("north", 60)]:
    groups[site].append(dust)
print(dict(groups))
```

```output
[('north', 2)]
{'north': [40, 60], 'south': [10]}
```

### Style

Objectives: 2.1.5

PEP 8 covers layout and names. PEP 257 covers docstrings: a one-line summary in triple quotes, first thing inside the function. Clear names beat comments.

### Imports, pip and errors

Objectives: 2.2.1, 2.2.2

Import with the usual short names: `import numpy as np`, `import pandas as pd`. Install with `python -m pip install`. Wrap file, network and database calls in `try/except`, and close connections in `finally` or a `with` block.

### Classes for data work

Objectives: 2.3.1, 2.3.2

Encapsulation keeps a dataset and its rules together. Composition builds a report out of a loader, a cleaner and a chart. Polymorphism lets a CSV source and a database source share the same `load()`.

```python
class CsvSource:
    def load(self): return [1, 2]
class DbSource:
    def load(self): return [3]
print(sum(len(source.load()) for source in (CsvSource(), DbSource())))
```

```output
3
```

### Identity and equality

Objectives: 2.3.3

`==` compares values and `is` compares identity. Copies matter: `df2 = df` is the same table with a second name. Use `df.copy()`.

### Asking questions in SQL

Objectives: 2.4.1

Read a query in this order: FROM (which table), WHERE (which rows), GROUP BY (which piles), HAVING (which piles to keep), SELECT (which columns), ORDER BY, LIMIT. JOIN links tables on a shared column. INNER JOIN keeps matches only. LEFT JOIN keeps every row from the left table.

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.executescript("""
CREATE TABLE sites (id INTEGER PRIMARY KEY, name TEXT);
CREATE TABLE dust (site_id INTEGER, level REAL);
INSERT INTO sites VALUES (1,'north'),(2,'south'),(3,'cave');
INSERT INTO dust VALUES (1,40),(1,60),(2,10);""")
print(db.execute("""SELECT name, COUNT(*), AVG(level) FROM dust JOIN sites ON sites.id = site_id
    GROUP BY name HAVING AVG(level) > 20 ORDER BY name""").fetchall())
print(db.execute("SELECT name, level FROM sites LEFT JOIN dust ON sites.id = site_id WHERE level IS NULL").fetchall())
```

```output
[('north', 2, 50.0)]
[('cave', None)]
```

### CRUD

Objectives: 2.4.2

Create, read, update, delete: `INSERT`, `SELECT`, `UPDATE`, `DELETE`. An `UPDATE` or `DELETE` without `WHERE` changes every row.

### Connecting from Python

Objectives: 2.4.3

`sqlite3` is built in and stores the database in one file. For MySQL, `pymysql.connect(host=..., user=..., password=..., database=...)` gives the same kind of connection. The steps are always connect, get a cursor, execute, fetch, commit, close.

### Parameters stop SQL injection

Objectives: 2.4.4, 2.4.6

Never build SQL by gluing in user text. Use placeholders: `?` in sqlite3, `%s` in pymysql. The driver then treats input as data and never as commands. Give each program only the database rights it needs.

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE crew (name TEXT, pin TEXT)")
db.executemany("INSERT INTO crew VALUES (?, ?)", [("Teo", "1"), ("Lin", "2")])
attack = "x' OR '1'='1"
print("glued:", db.execute(f"SELECT name FROM crew WHERE pin = '{attack}'").fetchall())
print("safe: ", db.execute("SELECT name FROM crew WHERE pin = ?", (attack,)).fetchall())
```

```output
glued: [('Teo',), ('Lin',)]
safe:  []
```

### Types across the border

Objectives: 2.4.5

SQL NULL becomes `None`, INTEGER becomes `int`, REAL becomes `float` and TEXT becomes `str`. SQLite has no real date type, so store dates as ISO text and convert.

## Mission

```python file="analysis/store.py" new
"""Keep clean telemetry in a database and ask it questions."""
import sqlite3
from contextlib import closing

import pandas as pd

DB = "data/outpost.db"


def build(db, table):
    db.executescript("""
        DROP TABLE IF EXISTS readings;
        CREATE TABLE readings (
            sol INTEGER PRIMARY KEY,
            site TEXT NOT NULL,
            wind REAL NOT NULL,
            dust REAL NOT NULL CHECK (dust BETWEEN 0 AND 100),
            power REAL NOT NULL,
            storm INTEGER NOT NULL
        );""")
    rows = table[["sol", "site", "wind_kmh", "dust", "power_kwh", "storm"]].values.tolist()
    db.executemany("INSERT INTO readings VALUES (?, ?, ?, ?, ?, ?)", rows)
    db.commit()


def dusty_sols(db, site, limit):
    """The site name comes from a person, so it goes in as a parameter."""
    query = "SELECT sol, dust, power FROM readings WHERE site = ? ORDER BY dust DESC LIMIT ?"
    return db.execute(query, (site, limit)).fetchall()


if __name__ == "__main__":
    with closing(sqlite3.connect(DB)) as db:
        build(db, pd.read_csv("data/telemetry.csv"))
        print("dustiest north sols:", dusty_sols(db, "north", 3))
        print("attack finds:", dusty_sols(db, "north' OR '1'='1", 3))
        print(pd.read_sql("""
            SELECT site, COUNT(*) AS sols, ROUND(AVG(power), 1) AS avg_power, SUM(storm) AS storms
            FROM readings GROUP BY site HAVING sols > 5 ORDER BY avg_power DESC""", db))
```

```console run
python -m analysis.store
```

```output
dustiest north sols: [(11, 83.5, 46.1), (21, 77.3, 55.8), (19, 75.9, 57.0)]
attack finds: []
    site  sols  avg_power  storms
0  north    38       89.6       9
1  south    22       87.7       5
```

## Pro tips

- WHERE filters rows before grouping. HAVING filters groups after. That's the most common SQL exam question.
- Write the SELECT version of a DELETE first. Check the rows it returns, then change the word.
- `COUNT(*)` counts rows. `COUNT(column)` skips NULLs.
- `= NULL` never matches anything. Write `IS NULL`.

## When it breaks

- Your inserts vanish: you forgot `db.commit()`.
- `sqlite3.ProgrammingError: Incorrect number of bindings`: a single value still needs a tuple, as in `(site,)`.
- `IntegrityError`: you broke a rule such as PRIMARY KEY or NOT NULL. The database just saved you.
