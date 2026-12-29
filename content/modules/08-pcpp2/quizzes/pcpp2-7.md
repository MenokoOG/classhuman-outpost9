---
kind: quiz
id: pcpp2-7-check
lesson: pcpp2-7
---

## pcpp2-7-q1

You need to resize 10,000 images with pure Python maths. Which model fits?

- [x] Processes
- [ ] Threads
- [ ] asyncio
- [ ] One thread with more memory

Why: CPU-heavy work needs separate interpreters to run in parallel.

## pcpp2-7-q2

What happens if you call `time.sleep(5)` inside a coroutine?

- [x] The whole event loop stops for 5 seconds
- [ ] Only that coroutine waits
- [ ] It raises an error
- [ ] It's turned into `asyncio.sleep`

Why: It never hands control back to the loop.

## pcpp2-7-q3

What does this print?

```python
import asyncio
async def f(n):
    await asyncio.sleep(0.02 / n)
    return n
async def main():
    print(await asyncio.gather(f(1), f(2), f(4)))
asyncio.run(main())
```

- [x] [1, 2, 4]
- [ ] [4, 2, 1]
- [ ] [1, 4, 2]
- [ ] 7

Why: `gather` keeps the order you gave, not the order they finished.

## pcpp2-7-q4

What prevents deadlock when you need two locks?

- [x] Always taking them in the same order
- [ ] Using more threads
- [ ] Taking them in random order
- [ ] Never releasing them

Why: Then no two threads can each hold what the other wants.

## pcpp2-7-q5

Why do threads help with network calls despite the GIL?

- [x] The GIL is released while waiting for I/O
- [ ] Network calls don't use Python
- [ ] Threads have no GIL
- [ ] Each thread gets its own interpreter

Why: Another thread can run during the wait.

## pcpp2-7-q6

What does `Semaphore(10)` do?

- [x] Lets at most 10 tasks into the section at once
- [ ] Starts 10 threads
- [ ] Waits 10 seconds
- [ ] Repeats a task 10 times

Why: It's a counter with a queue.

## pcpp2-7-q7

What does this print?

```python
import asyncio
async def hi(): return 1
c = hi()
print(type(c).__name__)
c.close()
```

- [x] coroutine
- [ ] int
- [ ] function
- [ ] Task

Why: Calling an async function only makes a coroutine object.
