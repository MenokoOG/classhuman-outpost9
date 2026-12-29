---
kind: quiz
id: pcea-3-check
lesson: pcea-3
---

## pcea-3-q1

With no configuration, which call shows output?

- [x] `logging.warning("x")`
- [ ] `logging.info("x")`
- [ ] `logging.debug("x")`
- [ ] All three

Why: The default threshold is WARNING.

## pcea-3-q2

What does this print?

```python
import logging, sys
logging.basicConfig(stream=sys.stdout, level=logging.ERROR, format="%(message)s")
logging.warning("a")
logging.error("b")
logging.critical("c")
```

- [x] b c
- [ ] a b c
- [ ] b
- [ ] c

Why: ERROR and everything above it gets through.

## pcea-3-q3

Which of these must never go into a log?

- [x] An API key
- [ ] A file name
- [ ] A row count
- [ ] A start time

Why: Secrets in logs spread to every place the logs go.

## pcea-3-q4

What does `logging.exception("msg")` add when used in an `except` block?

- [x] The full traceback
- [ ] A desktop alert
- [ ] A retry
- [ ] The CRITICAL level

Why: It logs at ERROR level and includes the traceback.

## pcea-3-q5

A log shows "backup started" and nothing after it. What's the best reading?

- [x] The job died or hung before it finished
- [ ] The backup worked
- [ ] Logging is turned off
- [ ] The log level is too low for errors

Why: The missing "finished" line is the evidence.

## pcea-3-q6

What does a second call to `basicConfig` do by default?

- [x] Nothing
- [ ] Replaces the first setup
- [ ] Raises an error
- [ ] Doubles every line

Why: It only acts when the root logger has no handlers, unless you pass `force=True`.
