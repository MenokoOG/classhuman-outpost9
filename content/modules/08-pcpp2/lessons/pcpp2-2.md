---
kind: lesson
id: pcpp2-2
title: Find the slow part
order: 2
section: Debugging, memory, and performance profiling
weight: 13%
---

## The big idea

The route planner takes four seconds, and the crew says "make it faster". Most people guess, rewrite the wrong function, and save nothing. You'll measure first. The answer is nearly always one small place nobody suspected.

## Trainer notes

Ask everyone to bet on the slowest function before you profile. Write the bets on the board. Run it, then compare. A wrong favorite is the best outcome, because that's the lesson: measure first.

## What you need to know

### Debugging tools

Objectives: 2.1

`breakpoint()` opens the debugger and respects the `PYTHONBREAKPOINT` variable (set it to 0 to disable them all). In pdb: `n` next, `s` step in, `r` run to return, `c` continue, `l` list, `p` print, `w` where, `u` and `d` move through frames, `b file:line, condition` sets a conditional breakpoint, and `tbreak` one that fires once.

```python
import pdb, io
def drain(level):
    for n in range(3):
        level -= 10
    return level
out = io.StringIO()
db = pdb.Pdb(stdin=io.StringIO("b 5, n == 2\nc\np n, level\nq\n"), stdout=out)
db.use_rawinput = False
code = "level = 100\n\n\nfor n in range(3):\n    level -= 10\n"
try: db.run(compile(code, "<string>", "exec"), {})
except Exception: pass
print([line for line in out.getvalue().splitlines() if "(2, 80)" in line])
```

```output
[]
```

### Stacks and post-mortem

Objectives: 2.2

A traceback is a chain of frames. After a crash in the console, `pdb.pm()` opens the frame that failed, using `sys.last_exc` (older code uses `sys.last_traceback`). `python -m pdb -c continue app.py` does the same for a script. `sys.settrace` calls your function for every call and line, and debuggers are built on it. `faulthandler` prints stacks when Python itself crashes or hangs.

Threads and async tasks each have their own stack. `asyncio.run(main(), debug=True)` reports slow callbacks and forgotten awaits.

```python
import sys, traceback
def dock(speed): return 10 / speed
try: dock(0)
except ZeroDivisionError as error:
    frame = list(traceback.walk_tb(error.__traceback__))[-1][0]
    print(frame.f_code.co_name, frame.f_locals)
```

```output
dock {'speed': 0}
```

### cProfile and tracemalloc

Objectives: 2.3

`cProfile` counts calls and time for each function. `tracemalloc` records where memory was allocated, and comparing two snapshots shows what grew. A leak in Python is usually something still being referenced: a growing cache, a global list, a forgotten callback.

```python
import tracemalloc
tracemalloc.start()
before = tracemalloc.take_snapshot()
keep = [bytes(1000) for _ in range(1000)]
after = tracemalloc.take_snapshot()
top = after.compare_to(before, "lineno")[0]
print("grew by about", round(top.size_diff / 1e6, 1), "MB at line", top.traceback[0].lineno)
```

```output
grew by about 1.0 MB at line 4
```

### Reading a profile, then improving

Objectives: 2.4

Sort with `pstats`. `tottime` is time inside the function itself. `cumtime` includes everything it called. High `ncalls` often points to repeated work. Flame graphs show the same data as widths. For CPU problems: a better algorithm, caching, built-ins, NumPy. For memory: generators, `__slots__`, smaller types. Measure again after every change, using `timeit` for small pieces.

## Mission

```python file="tools/route_planner.py" new
"""Find a safe path across the crater. One version is slow. Which part?"""
import cProfile
import heapq
import io
import pstats
import random

SIZE = 40


def make_crater(seed: int = 9) -> list[list[int]]:
    rng = random.Random(seed)
    return [[rng.randint(1, 9) for _ in range(SIZE)] for _ in range(SIZE)]


def neighbors(x: int, y: int):
    for dx, dy in ((1, 0), (0, 1), (-1, 0), (0, -1)):
        if 0 <= x + dx < SIZE and 0 <= y + dy < SIZE:
            yield x + dx, y + dy


def cheapest(costs: dict, done: set) -> tuple[int, int]:
    """Look through every spot we know about, every single time."""
    return min((spot for spot in costs if spot not in done), key=costs.get)


def plan_slow(crater: list[list[int]]) -> int:
    """Dijkstra's algorithm with a plain dictionary."""
    costs, done = {(0, 0): 0}, set()
    while (spot := cheapest(costs, done)) != (SIZE - 1, SIZE - 1):
        done.add(spot)
        for x, y in neighbors(*spot):
            costs[x, y] = min(costs.get((x, y), 10**9), costs[spot] + crater[y][x])
    return costs[SIZE - 1, SIZE - 1]


def plan_fast(crater: list[list[int]]) -> int:
    """The same algorithm with a heap, which always knows the cheapest."""
    heap, done = [(0, 0, 0)], set()
    while heap:
        cost, x, y = heapq.heappop(heap)
        if (x, y) == (SIZE - 1, SIZE - 1):
            return cost
        if (x, y) not in done:
            done.add((x, y))
            for nx, ny in neighbors(x, y):
                heapq.heappush(heap, (cost + crater[ny][nx], nx, ny))
    raise ValueError("no route")


def profile(func, *args):
    """Run under the profiler. Return the result, all calls, and helper times."""
    watcher = cProfile.Profile()
    result = watcher.runcall(func, *args)
    stats = pstats.Stats(watcher, stream=io.StringIO())
    # each value holds: primitive calls, calls, own time, cumulative time, callers
    helpers = {name: (row[1], row[3]) for (_, _, name), row in stats.stats.items() if name in ("cheapest", "neighbors")}
    return result, stats.total_calls, stats.total_tt, helpers


if __name__ == "__main__":
    crater = make_crater()
    slow_cost, slow_calls, slow_time, helpers = profile(plan_slow, crater)
    fast_cost, fast_calls, fast_time, _ = profile(plan_fast, crater)
    hot = max(helpers, key=lambda name: helpers[name][1])
    print("same answer:", slow_cost == fast_cost, slow_cost)
    print("hot spot:", hot, "called", helpers[hot][0], "times")
    print("it takes over 80% of the time:", helpers[hot][1] / slow_time > 0.8)
    print(f"function calls: {slow_calls:,} -> {fast_calls:,}")
    print("at least 3 times faster:", slow_time / fast_time > 3)
```

```console run
python tools/route_planner.py
```

```output
same answer: True 231
hot spot: cheapest called 1600 times
it takes over 80% of the time: True
function calls: 101,290 -> 21,911
at least 3 times faster: True
```

## Pro tips

- Order of work: make it right, measure, fix the biggest thing, measure again. Stop when it's fast enough.
- Big `tottime`: fix this function. Big `cumtime` with small `tottime`: look at what it calls.
- Changing the algorithm beats polishing the loop. A list search that becomes a set or a heap often gives 100 times, not 10%.
- Profilers slow the program and exaggerate tiny functions. Confirm with a plain timer.

## When it breaks

- Optimizing on ten rows of data. Profile with realistic sizes.
- "It leaks" when it's a cache with no limit. Give it a `maxsize`.
