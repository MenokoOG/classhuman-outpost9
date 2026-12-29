---
kind: lesson
id: pcpp2-7
title: Release the swarm
order: 7
section: Parallel and asynchronous processing
weight: 13%
---

## The big idea

Forty drones have to scan the canyon before the storm. One after another, that takes an hour. But a drone spends nearly all its time waiting for a signal. While one waits, talk to the next. That's concurrency, and it's how one program can run a whole swarm.

## Trainer notes

Run a kitchen. One cook, four pans: the cook starts one, and while it simmers starts the next (asyncio). Four cooks sharing one knife (threads and a lock). Four kitchens, each with its own knife (processes). Then ask which suits chopping 1,000 onions.

## What you need to know

### Choosing a model

Objectives: 7.1

Concurrency means many jobs in progress. Parallelism means many running at the same instant. Standard CPython has a global interpreter lock (GIL): only one thread runs Python code at a time. So threads don't speed up calculation, but they do help with waiting, because the lock is released during I/O. Free-threaded builds of Python drop the GIL, but they're a separate choice.

```text
Waiting on network or disk, a few jobs       threads
Waiting on network, hundreds of jobs         asyncio
Heavy calculation in Python                  processes
Heavy calculation in NumPy                   often fine as it is
```

### Threads

Objectives: 7.2

Threads share memory, so two can spoil the same data: a race condition. A `Lock` lets one in at a time. Deadlock is two threads each holding what the other needs, so always take locks in the same order. `queue.Queue` passes work safely with no locks of your own. `ThreadPoolExecutor` manages a pool for you.

```python
from concurrent.futures import ThreadPoolExecutor
from threading import Lock
import time
total, lock = 0, Lock()
def visit(n):
    global total
    time.sleep(0.05)              # waiting, so other threads run
    with lock: total += n
    return n * n
start = time.perf_counter()
with ThreadPoolExecutor(max_workers=10) as pool:
    results = list(pool.map(visit, range(10)))
print(total, results[-1], "faster than one by one:", time.perf_counter() - start < 0.4)
```

```output
45 81 faster than one by one: True
```

### Processes

Objectives: 7.3

Each process has its own memory and its own GIL, so they really compute in parallel. Data has to be pickled to cross over, which costs time. Share through `Queue`, `Pipe` or `shared_memory`. Guard the start with `if __name__ == "__main__":`, or new processes run your start-up code again.

```python
from concurrent.futures import ProcessPoolExecutor
from multiprocessing import get_context, Pipe
import math
if __name__ == "__main__":
    with ProcessPoolExecutor(2, mp_context=get_context("fork")) as pool:
        print([round(x) for x in pool.map(math.sqrt, [1e6, 4e6])])
    here, there = Pipe()
    p = get_context("fork").Process(target=there.send, args=("hello from another process",))
    p.start(); print(here.recv()); p.join()
```

```output
[1000, 2000]
hello from another process
```

This sample uses the "fork" start method so it runs as one piece on Linux. On Windows and macOS, put your functions in a file and leave that setting out.

### asyncio

Objectives: 7.4

`async def` makes a coroutine function. Calling it does nothing until you `await` it or wrap it in a task. The event loop runs one task until it reaches an `await` that has to wait, then switches. `gather` waits for many and keeps their order. `TaskGroup` cancels the rest if one fails. `Semaphore` limits how many run at once, and `asyncio.timeout` gives up.

Never block the loop. `time.sleep` or a slow calculation freezes everything. Use `await asyncio.sleep`, or push the work out with `asyncio.to_thread`.

```python
import asyncio
async def ping(name, delay):
    await asyncio.sleep(delay)
    return name
async def main():
    print(await asyncio.gather(ping("slow", 0.05), ping("fast", 0.01)))
    try:
        async with asyncio.timeout(0.02): await ping("lost", 5)
    except TimeoutError: print("gave up")
asyncio.run(main())
```

```output
['slow', 'fast']
gave up
```

## Mission

```python file="outpost/swarm.py" new
"""Forty drones, one program. Limited, timed, and honest about losses."""
import asyncio
import random
import time
from dataclasses import dataclass


@dataclass(frozen=True)
class Scan:
    drone: int
    cell: str
    ice: int  # percent


class DroneLost(Exception):
    pass


async def fly(drone: int, cell: str, rng: random.Random) -> Scan:
    """Pretend radio link: mostly waiting, sometimes silence, sometimes a crash."""
    luck = rng.random()
    await asyncio.sleep(5 if luck < 0.08 else 0.02 + luck * 0.03)
    if luck > 0.95:
        raise DroneLost(f"drone {drone} hit a wall in {cell}")
    return Scan(drone, cell, ice=round(luck * 60))


async def scan_canyon(cells: list[str], radios: int = 10, patience: float = 0.2, seed: int = 9):
    """Scan every cell. Only `radios` drones may talk at the same time."""
    channel = asyncio.Semaphore(radios)
    busy = peak = 0

    async def mission(drone: int, cell: str) -> Scan:
        nonlocal busy, peak
        async with channel:
            busy += 1
            peak = max(peak, busy)
            try:
                async with asyncio.timeout(patience):
                    return await fly(drone, cell, random.Random(seed * 1000 + drone))
            finally:
                busy -= 1

    results = await asyncio.gather(*(mission(n, c) for n, c in enumerate(cells)), return_exceptions=True)
    scans = [r for r in results if isinstance(r, Scan)]
    lost = [r for r in results if isinstance(r, Exception)]
    return scans, lost, peak


async def main() -> None:
    cells = [f"{row}{column}" for row in "ABCDE" for column in range(8)]
    start = time.perf_counter()
    scans, lost, peak = await scan_canyon(cells)
    took = time.perf_counter() - start
    print(f"{len(scans)} scans, {len(lost)} lost, never more than {peak} on the radio")
    silent = sum(isinstance(problem, TimeoutError) for problem in lost)
    print(f"{silent} went silent, {len(lost) - silent} crashed")
    best = sorted(scans, key=lambda s: -s.ice)[:3]
    print("most ice:", ", ".join(f"{s.cell} {s.ice}%" for s in best))
    print("under 1 second:", took < 1)


if __name__ == "__main__":
    asyncio.run(main())
```

```console run
python -m outpost.swarm
```

```output
30 scans, 10 lost, never more than 10 on the radio
4 went silent, 6 crashed
most ice: A6 57%, C1 56%, E0 55%
under 1 second: True
```

## Pro tips

- Ask one question first: is it waiting or thinking? Waiting goes to asyncio or threads. Thinking goes to processes.
- Limit everything. Forty drones on ten radios is a semaphore, and so is "500 API calls, at most 20 at once".
- `gather(return_exceptions=True)` gives you partial results. `TaskGroup` is all or nothing. Choose on purpose.
- This is the engine under every serious AI agent: many slow calls, limits, timeouts and partial failure.

## When it breaks

- `RuntimeWarning: coroutine 'x' was never awaited`: you called it and forgot `await`.
- A task vanishes: keep a reference to what `create_task` returns, or it can be garbage collected.
- Processes start endlessly on Windows: the `__main__` guard is missing.
