---
kind: quiz
id: pcpp1-6-check
lesson: pcpp1-6
---

## pcpp1-6-q1

Which method isn't idempotent?

- [x] POST
- [ ] GET
- [ ] PUT
- [ ] DELETE

Why: Sending it twice may create two things.

## pcpp1-6-q2

Which status fits "your new report was created"?

- [x] 201
- [ ] 200
- [ ] 204
- [ ] 301

Why: 200 is general success. 201 says something was created.

## pcpp1-6-q3

What does `with sqlite3_connection:` do at the end of the block?

- [x] Commits, or rolls back if there was an error
- [ ] Closes the connection
- [ ] Deletes temporary tables
- [ ] Nothing

Why: You still have to close it.

## pcpp1-6-q4

How do TCP and UDP differ?

- [x] TCP guarantees ordered delivery; UDP doesn't
- [ ] UDP is encrypted; TCP isn't
- [ ] TCP works only on local networks
- [ ] UDP needs a connection first

Why: UDP trades promises for speed.

## pcpp1-6-q5

A client sends a battery value of 900. What should the server return?

- [x] 400
- [ ] 404
- [ ] 500
- [ ] 200

Why: The request itself is bad.

## pcpp1-6-q6

What does this print?

```python
import logging, sys
logging.basicConfig(stream=sys.stdout, level="INFO", format="%(name)s")
logging.getLogger("a.b").info("x")
```

- [x] a.b
- [ ] a
- [ ] root
- [ ] x

Why: The record keeps the name of the logger that made it, even when a parent handles it.

## pcpp1-6-q7

Why log as JSON?

- [x] Tools can search and filter the fields
- [ ] It takes less space
- [ ] It's encrypted
- [ ] Python requires it

Why: Structure turns logs into data.
