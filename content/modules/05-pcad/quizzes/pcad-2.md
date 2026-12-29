---
kind: quiz
id: pcad-2-check
lesson: pcad-2
---

## pcad-2-q1

Which clause filters groups after aggregation?

- [x] HAVING
- [ ] WHERE
- [ ] GROUP BY
- [ ] ORDER BY

Why: WHERE works on rows, before the groups exist.

## pcad-2-q2

What does this print?

```python
import sqlite3
db = sqlite3.connect(":memory:")
db.execute("CREATE TABLE t (x INTEGER)")
db.executemany("INSERT INTO t VALUES (?)", [(1,), (None,), (3,)])
print(db.execute("SELECT COUNT(*), COUNT(x), SUM(x) FROM t").fetchone())
```

- [x] (3, 2, 4)
- [ ] (3, 3, 4)
- [ ] (2, 2, 4)
- [ ] (3, 2, None)

Why: `COUNT(x)` and `SUM(x)` skip NULL.

## pcad-2-q3

How do you stop SQL injection?

- [x] Use parameterized queries
- [ ] Put quotes round the input
- [ ] Make the table name long
- [ ] Use uppercase SQL

Why: Parameters keep data separate from commands.

## pcad-2-q4

Which join keeps every row of the first table, matched or not?

- [x] LEFT JOIN
- [ ] INNER JOIN
- [ ] GROUP JOIN
- [ ] UNION

Why: Unmatched rows get NULL in the second table's columns.

## pcad-2-q5

What does `DELETE FROM readings` do?

- [x] Removes every row
- [ ] Removes the table
- [ ] Asks for confirmation
- [ ] Removes the newest row

Why: With no WHERE, it applies to all rows.

## pcad-2-q6

What does this print?

```python
from collections import Counter
c = Counter("mission")
print(c["s"], c["z"])
```

- [x] 2 0
- [ ] 2 None
- [ ] 1 0
- [ ] KeyError

Why: A Counter gives 0 for items it hasn't seen.

## pcad-2-q7

What does Python receive for a SQL NULL?

- [x] `None`
- [ ] `0`
- [ ] `""`
- [ ] `"NULL"`

Why: And `None` goes back in as NULL.
