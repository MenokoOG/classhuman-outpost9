---
kind: lesson
id: pcea-1
title: Is it worth a robot?
order: 1
section: Fundamentals of automation
weight: 13%
---

## The big idea

Every morning someone at Outpost 9 copies sensor readings into a log by hand. It takes 20 minutes, and by Friday they make mistakes. That's a job for a script.

But not everything should be automated. Before you build a robot, do the arithmetic: how much time does it save, and what does it cost to build and look after?

## Trainer notes

Each trainee lists three chores from their own week and scores them for frequency, rules and judgment. Pick the best one from the room and automate it by the end of this track. Real chores beat any example here.

## What you need to know

### What to automate

Objectives: 1.1.1

Good candidates are repetitive, rule-based and frequent: backups, file renaming, reports, reminders. Poor candidates need creativity or judgment, happen once, or change every time: writing a speech, deciding whom to hire.

### What you gain

Objectives: 1.2.1

Consistency, accuracy, speed, and scale: doing 1,000 files costs about the same effort as doing 10. IT uses it for backups and account setup, finance for reconciling payments, manufacturing for quality checks. People move to work that needs a person.

### What it costs

Objectives: 1.2.2

Setup time, maintenance when the systems around it change, and mistakes at machine speed. A script with a bug can damage a thousand files before lunch. Keep a human in charge of exceptions, sensitive decisions and anything that can't be undone.

### Script, process, orchestration

Objectives: 1.3.1

A script does one task. Process automation runs a whole workflow, often started by a scheduler. Orchestration coordinates many processes and systems, handling order, failures and dependencies between them.

```text
script          rename today's sensor file
process         every night: collect, check, back up, report
orchestration   20 sites, 3 systems, retries, "don't report until all backups finish"
```

### Measuring value

Objectives: 1.4.1

Savings are hours saved times the hourly cost. ROI (return on investment) is (gain minus cost) divided by cost. Break-even is the cost divided by the savings per month. Also count errors avoided.

```python
hours_saved, rate, build_cost = 6.5, 40, 1200      # per month, per hour, once
monthly = hours_saved * rate
print("saves", monthly, "a month")
print("break-even in", round(build_cost / monthly, 1), "months")
print("first-year ROI", f"{(monthly * 12 - build_cost) / build_cost:.0%}")
```

```output
saves 260.0 a month
break-even in 4.6 months
first-year ROI 160%
```

### Why Python

Objectives: 1.5.1

It reads almost like English, runs on every system, and has a large standard library and community. For automation you'll use `os`, `shutil`, `pathlib`, `subprocess`, `logging`, `csv`, `json`, `smtplib`, plus `requests`, `beautifulsoup4` and `schedule` from PyPI.

## Mission

```python file="tools/worth_it.py" new
"""Should we automate it? Rank the station's chores by payback."""

CHORES = [
    # name, minutes each time, times a month, hours to build, needs judgment?
    ("copy sensor log", 20, 30, 6, False),
    ("back up mission files", 15, 30, 3, False),
    ("write a letter home", 60, 4, 40, True),
    ("clean old photos", 90, 1, 8, False),
]


def payback_months(minutes, times, build_hours):
    """Months until the time saved equals the time spent building."""
    return build_hours / (minutes * times / 60)


print(f"{'chore':<24}{'saved/month':>12}{'payback':>10}  verdict")
for name, minutes, times, build, judgment in sorted(CHORES, key=lambda c: payback_months(*c[1:4])):
    months = payback_months(minutes, times, build)
    verdict = "keep human" if judgment else "automate" if months <= 3 else "maybe later"
    print(f"{name:<24}{minutes * times / 60:>10.1f} h{months:>8.1f} m  {verdict}")
```

```console run
python tools/worth_it.py
```

```output
chore                    saved/month   payback  verdict
back up mission files          7.5 h     0.4 m  automate
copy sensor log               10.0 h     0.6 m  automate
clean old photos               1.5 h     5.3 m  maybe later
write a letter home            4.0 h    10.0 m  keep human
```

## Pro tips

- Do the job by hand three times and write down each step before you script it. The steps you forgot to mention are the bugs you'd have shipped.
- On ROI questions, check the units first. Minutes against hours is the usual trap.
- Automating a messy process gives you a fast messy process. Simplify first.

## When it breaks

- Forgetting maintenance. A script that breaks each month may never pay back.
- Automating a rare job because it's annoying, not because it's frequent.
