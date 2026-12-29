---
kind: quiz
id: pcpp1-5-check
lesson: pcpp1-5
---

## pcpp1-5-q1

Which PEP covers docstring conventions?

- [x] PEP 257
- [ ] PEP 8
- [ ] PEP 20
- [ ] PEP 1

Why: 8 is style, 20 is the Zen, 1 explains PEPs.

## pcpp1-5-q2

Which name follows PEP 8 for a class?

- [x] `SolarPanel`
- [ ] `solar_panel`
- [ ] `SOLAR_PANEL`
- [ ] `solarPanel`

Why: Classes use CapWords.

## pcpp1-5-q3

What's the PEP 8 way to test for None?

- [x] `if x is None:`
- [ ] `if x == None:`
- [ ] `if x = None:`
- [ ] `if None(x):`

Why: There's only one `None`, so identity is the right test.

## pcpp1-5-q4

What does a formatter do that a linter usually doesn't?

- [x] Rewrites the layout of your code
- [ ] Finds logic errors
- [ ] Runs your tests
- [ ] Checks passwords

Why: Linters mostly report. Formatters change.

## pcpp1-5-q5

A function has had no callers for a year. What should you do?

- [x] Delete it, since version control keeps the history
- [ ] Comment it out
- [ ] Rename it `old_function`
- [ ] Leave it in case it's needed

Why: Dead code costs every reader time.

## pcpp1-5-q6

How should the first line of a docstring read?

- [x] `"""Return the battery level."""`
- [ ] `"""This function returns the battery level"""`
- [ ] `# battery level`
- [ ] `'''returns'''`

Why: A short command that ends with a period.
