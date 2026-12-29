---
kind: lesson
id: pcpp2-5
title: Rivers of data
order: 5
section: Advanced control flow and functional constructs
weight: 10%
---

## The big idea

The telemetry never stops, so you can't load it all. Picture a river with small mills along it. Each mill takes a bucket, does one job, and passes it on. In Python those mills are generators, and you can handle endless data in a few kilobytes of memory.

## Trainer notes

Line up five people as stages, passing paper "readings" one at a time. The last person asks for one, and the request travels back up the line. Then do it "list style": each stage must finish all 30 papers first. Compare how many papers are on the floor.

## What you need to know

### Generators, properly

Objectives: 5.1

Calling a generator function runs nothing. Each `next()` runs to the next `yield`, then freezes with its variables intact. `send(value)` resumes it and makes `yield` return that value, but you must start it with `next()` first. `throw()` raises an error inside, and `close()` ends it by raising `GeneratorExit`. `yield from` hands over to another generator and gives back its return value.

```python
def average():
    total = n = 0
    value = yield
    while value is not None:
        total += value; n += 1
        value = yield total / n
    return total
def boss():
    result = yield from average()
    yield f"sum was {result}"
g = boss(); next(g)
print(g.send(10), g.send(20), g.send(None))
```

```output
10.0 15.0 sum was 30
```

Generators save memory and start at once. Lists win when you need the data twice, or its length.

### itertools and functools

Objectives: 5.2

`chain` joins, `islice` cuts, `accumulate` keeps running totals, `starmap` unpacks arguments, `groupby` groups neighbors, `batched` makes chunks. `partial` fills in some arguments early. `reduce` folds a sequence into one value.

`groupby` only groups items that are next to each other, so sort by the same key first. Its groups also share the source: use each one before you move on.

```python
from functools import partial, reduce
from itertools import accumulate, chain, groupby, islice, count, starmap
print(list(accumulate([3, 1, 4])), list(islice(count(10, 5), 3)), list(starmap(pow, [(2, 3), (3, 2)])))
print([(k, len(list(g))) for k, g in groupby("aabba")], [(k, len(list(g))) for k, g in groupby(sorted("aabba"))])
print(reduce(lambda a, b: a * b, [1, 2, 3, 4]), partial(int, base=2)("101"), list(chain([1], (2, 3))))
```

```output
[3, 4, 8] [10, 15, 20] [8, 9]
[('a', 2), ('b', 2), ('a', 1)] [('a', 3), ('b', 2)]
24 5 [1, 2, 3]
```

### Caching

Objectives: 5.3

`@cache` remembers every result forever. `@lru_cache(maxsize=128)` keeps the most recently used. Arguments must be hashable. Don't cache functions that depend on time, files or other changing state. On methods, the cache holds `self` and keeps objects alive.

```python
from functools import lru_cache
@lru_cache(maxsize=2)
def scan(site): return site.upper()
for s in ("a", "b", "a", "c", "b"): scan(s)
print(scan.cache_info())
try: scan(["list"])
except TypeError as e: print(e)
```

```output
CacheInfo(hits=1, misses=4, maxsize=2, currsize=2)
unhashable type: 'list'
```

## Mission

```python file="outpost/stream.py" new
"""A telemetry pipeline that never holds more than a few readings."""
import math
import random
from collections import deque
from collections.abc import Iterable, Iterator
from functools import cache, partial, reduce
from itertools import count, groupby, islice


def sensor(seed: int = 9) -> Iterator[float | None]:
    """An endless sensor. Now and then it sends nothing."""
    rng = random.Random(seed)
    for tick in count():
        yield None if rng.random() < 0.1 else round(20 + 8 * math.sin(tick / 9) + rng.gauss(0, 1), 1)


def drop_gaps(stream: Iterable[float | None]) -> Iterator[float]:
    yield from (value for value in stream if value is not None)


def smooth(stream: Iterable[float], window: int) -> Iterator[float]:
    recent: deque[float] = deque(maxlen=window)
    for value in stream:
        recent.append(value)
        if len(recent) == window:
            yield round(sum(recent) / window, 2)


@cache
def zone(degrees: int) -> str:
    return "cold" if degrees < 16 else "hot" if degrees > 24 else "fine"


def spells(stream: Iterable[float]) -> Iterator[tuple[str, int]]:
    """Neighboring readings in the same zone form one spell."""
    for name, group in groupby(stream, key=lambda value: zone(round(value))):
        yield name, sum(1 for _ in group)


def pipeline(source, *steps):
    """Feed the output of each step into the next."""
    return reduce(lambda stream, step: step(stream), steps, source)


if __name__ == "__main__":
    flow = pipeline(sensor(), drop_gaps, partial(smooth, window=5), spells)
    print("nothing has run yet:", zone.cache_info().misses == 0)
    for name, length in islice(flow, 6):
        print(f"{name:<5}{'=' * length} {length}")
    print("cache:", zone.cache_info())
```

```console run
python -m outpost.stream
```

```output
nothing has run yet: True
fine === 3
hot  =============== 15
fine ========= 9
cold =============== 15
fine ========== 10
hot  ============== 14
cache: CacheInfo(hits=49, misses=18, maxsize=None, currsize=18)
```

## Pro tips

- Each stage does one thing and can be tested with a plain list. That's why pipelines stay easy to change.
- You need `next(g)` before the first `g.send(x)`. Sending to a fresh generator raises `TypeError`.
- When `groupby` gives strange results, the data wasn't sorted by the same key. It's an exam classic.
- To see inside a lazy pipeline, add a stage that prints and passes on. Take it out afterward.

## When it breaks

- `StopIteration` inside a generator turns into `RuntimeError`. Use `return` to stop.
- Reading a generator twice. The second pass is empty.
