---
kind: lesson
id: pcat-1
title: Think like a tester
order: 1
section: Software testing essentials
weight: 16.7%
---

## The big idea

A builder asks "does it work?" A tester asks "how could this fail, and who gets hurt?" On Mars that's the more useful question.

Testing can't prove software is perfect. It lowers the risk by finding problems while they're still cheap. This lesson gives you the vocabulary, which both testing exams (PCET and PCAT) ask about directly.

## Trainer notes

Hand out a paper airplane and a one-line spec: "flies 5 meters". Teams list as many tests as they can in three minutes, then label each unit, system or acceptance. Someone always tests the paper alone, which is a perfect unit test.

## What you need to know

### What testing is

Objectives: 1.1

Testing means checking a product against what it should do, to find problems and give people confidence to decide. It covers static testing (reading code and documents, running linters) and dynamic testing (running the program).

Verification asks "did we build it right?" Validation asks "did we build the right thing?"

### Four levels

Objectives: 1.2

Unit tests check one function or class alone. Integration tests check that parts work together. System tests check the whole product. Acceptance tests check that the customer or user agrees it does the job.

```text
unit         status(12) returns EVACUATE
integration  load_sectors() feeds status() correctly
system       python -m outpost prints every sector
acceptance   the crew can tell in 5 seconds which sector to leave
```

### Error, defect, failure

Objectives: 1.3

A person makes an error (a mistake). That puts a defect, also called a bug, in the code. When the defective line runs, users may see a failure. A defect in code that never runs causes no failure, but it's still there.

```python
def status(percent):
    return "EVACUATE" if percent < 1.6 else "OK"   # defect: a typo for 16
print(status(20))   # no failure yet
print(status(12))   # the failure: the crew is told OK
```

```output
OK
OK
```

### Seven principles

Objectives: 1.4

1. Testing shows defects are present, never that none exist. 2. Testing everything is impossible. 3. Testing early saves time and money. 4. Defects cluster in a few places. 5. The pesticide paradox: the same tests stop finding new bugs, so refresh them. 6. Testing depends on context. 7. The absence-of-errors fallacy: a bug-free product nobody needs is still a failure.

### When to start and stop

Objectives: 1.5

Entry criteria say when testing can start: the build runs, test data is ready, requirements are clear. Exit criteria say when to stop: planned tests ran, no serious defects are open, coverage reached the target, or the time and risk are acceptable. "We ran out of ideas" isn't an exit criterion.

### The test pyramid

Objectives: 1.6

Have many unit tests, fewer integration tests, and a few end-to-end (e2e) tests. Unit tests are fast and point at the exact fault. End-to-end tests are slow and fragile, but they prove the real path works. An upside-down pyramid is slow to run and hard to debug.

### Coverage and dead code

Objectives: 1.7

Coverage measures how much code the tests ran. Line coverage counts lines. Branch coverage also asks whether each `if` went both ways. Dead code can never run, such as lines after `return`.

100% coverage means every line ran. It doesn't mean every answer was checked.

```python
def hours(kg, crew):
    if crew:
        return kg / crew
    return 0
    print("dead code")     # never runs
assert hours(8, 2) == 4    # 1 of 2 branches covered
print("passed, but crew=0 was never tested")
```

```output
passed, but crew=0 was never tested
```

## Mission

```text file="docs/test_plan.md" new
# Outpost 9 test plan

Goal: nobody gets hurt because of our software.

| Risk | Level | How we test it |
|---|---|---|
| Wrong oxygen warning | High | Unit tests at 15.9, 16, 18.9 and 19 |
| Airlock opens under pressure | High | Unit tests that expect AirlockError |
| Bad sensor data crashes the station | Medium | Integration test with a broken CSV |
| Report looks untidy | Low | A quick look by hand |

Start when: the program runs and sample data exists.
Stop when: all high-risk tests pass and branch coverage is 85% or more.
```

```console run
python -m pip install coverage ; coverage run --branch -m unittest ; coverage report --include="outpost/*"
```

```output
Name                  Stmts   Miss Branch BrPart  Cover
-------------------------------------------------------
outpost/__init__.py       1      0      0      0   100%
outpost/airlock.py       33     14      4      1    59%
outpost/errors.py         6      2      0      0    67%
outpost/machines.py      48     12     14      2    71%
-------------------------------------------------------
TOTAL                    88     28     18      3    67%
```

## Pro tips

- For PCET, also learn the test doubles by name: dummy (just fills a slot), stub (canned answer), fake (simple working version), spy (records calls), mock (checks calls).
- For PCET, know the black-box techniques: equivalence partitioning (one value per group), boundary value analysis (values at the edges), decision tables, and state transitions.
- White-box means you use the code to choose tests. Black-box means you use only the requirements.
- Spend test time where risk is highest. That sentence answers a surprising number of exam questions.

## When it breaks

- Chasing 100% coverage with tests that check nothing.
- Mixing up defect and failure. The defect sits in the code. The failure is what people see.
