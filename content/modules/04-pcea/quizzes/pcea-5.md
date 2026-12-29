---
kind: quiz
id: pcea-5-check
lesson: pcea-5
---

## pcea-5-q1

Which status code means "too many requests"?

- [x] 429
- [ ] 404
- [ ] 401
- [ ] 500

Why: Slow down and try later.

## pcea-5-q2

What does `requests.get()` do on a 404?

- [x] Returns a response whose status code is 404
- [ ] Raises `HTTPError` straight away
- [ ] Returns `None`
- [ ] Retries until it works

Why: It raises only if you call `raise_for_status()`.

## pcea-5-q3

What does this print?

```python
from bs4 import BeautifulSoup
s = BeautifulSoup("<p>a</p><p class='x'>b</p>", "html.parser")
print(len(s.find_all("p")), s.find("p", class_="x").get_text())
```

- [x] 2 b
- [ ] 1 b
- [ ] 2 a
- [ ] 1 a

Why: `find_all` gets both paragraphs. The class filter picks the second.

## pcea-5-q4

Where should an API key live?

- [x] In an environment variable or a secret store
- [ ] In the source code
- [ ] In the log file
- [ ] In the URL you share

Why: Code and logs get copied. Keys must not travel with them.

## pcea-5-q5

A site offers both HTML pages and a documented JSON API. Which should your script use?

- [x] The API
- [ ] The HTML, because it's visible
- [ ] Both, to compare them
- [ ] Neither

Why: Structured data is more reliable and lighter for the site.

## pcea-5-q6

Which method normally sends new data to a REST API?

- [x] POST
- [ ] GET
- [ ] HEAD
- [ ] FETCH

Why: GET only reads.
