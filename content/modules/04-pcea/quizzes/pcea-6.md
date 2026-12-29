---
kind: quiz
id: pcea-6-check
lesson: pcea-6
---

## pcea-6-q1

What does the cron line `30 2 * * 1` mean?

- [x] Mondays at 02:30
- [ ] The 1st of each month at 02:30
- [ ] Every day at 01:30
- [ ] Every 30 minutes on Mondays

Why: Minute 30, hour 2, any day, any month, weekday 1.

## pcea-6-q2

What happens to `schedule` jobs when the Python program stops?

- [x] They stop too
- [ ] Cron takes over
- [ ] They run at the next login
- [ ] Windows keeps them

Why: The library lives inside your program. System schedulers don't.

## pcea-6-q3

A job works in your terminal and fails under cron. What's the likeliest cause?

- [x] Relative paths and missing environment settings
- [ ] Cron can't run Python
- [ ] The code has a syntax error
- [ ] Cron only works on weekends

Why: Cron starts in another folder with a minimal environment.

## pcea-6-q4

What's the safest way to give a script an email password?

- [x] An app password in an environment variable
- [ ] Your main password in the code
- [ ] A comment at the top of the file
- [ ] An argument that appears in the log

Why: App passwords can be cancelled one at a time, and the code stays clean.

## pcea-6-q5

When does a desktop notification beat an email?

- [x] When the person is at that computer and should act now
- [ ] When you need a permanent record
- [ ] When the person is traveling
- [ ] When you send a long report

Why: Pop-ups are immediate and disappear.

## pcea-6-q6

What does this print?

```python
from datetime import date
d = date(2087, 1, 5)
print(f"{d:%Y-%m-%d}", str(d) < "2087-01-12")
```

- [x] 2087-01-05 True
- [ ] 2087-1-5 True
- [ ] 2087-01-05 False
- [ ] 05-01-2087 True

Why: ISO dates have fixed width, so sorting them as text is also sorting them by time.

## pcea-6-q7

Why does the night shift create a lock file?

- [x] To stop a second run starting before the first ends
- [ ] To encrypt the report
- [ ] To make the script run faster
- [ ] To keep the report private

Why: Overlapping runs can corrupt files or send double alerts.
