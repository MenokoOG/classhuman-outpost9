---
kind: lesson
id: pcea-5
title: Listen to Earth
order: 5
section: Basic web and API automation
weight: 17.5%
---

## The big idea

Earth posts supply news on a web page and storm data on an API. Your script will read both. An API is a menu made for programs: ask in the right form, get clean data. Scraping means reading a page made for people and picking out what you need. When there's an API, use it.

## Trainer notes

Play restaurant. The menu is the API documentation, the waiter is the API, and the kitchen is the server. Ordering something off the menu is 404. Walking into the kitchen is 403. Asking every two seconds is 429. Ask trainees to invent 500.

## What you need to know

### Scraping or API?

Objectives: 5.1.1

An API gives structured JSON and changes rarely, with notice. HTML is built for the eye, so a redesign can break your scraper overnight. Scrape only when there's no API and you're allowed to.

### Be a good guest

Objectives: 5.1.2

Read `robots.txt` and the site's terms. Go slowly, identify yourself, and stop if you're asked to. Captchas and rate limits mean "no robots here" or "slow down". Respect them. Personal data needs consent and a legal reason.

```python
from urllib.robotparser import RobotFileParser
rules = RobotFileParser()
rules.parse(["User-agent: *", "Disallow: /private/", "Crawl-delay: 5"])
print(rules.can_fetch("OutpostBot", "https://earth.example/news"))
print(rules.can_fetch("OutpostBot", "https://earth.example/private/x"), rules.crawl_delay("*"))
```

```output
True
False 5
```

### GET and status codes

Objectives: 5.2.1

`requests.get(url, timeout=5)` fetches a page. Codes: 200 fine, 301 moved, 400 bad request, 401 not logged in, 403 forbidden, 404 not found, 429 too many requests, 500 server broke. 4xx is your side and 5xx is theirs.

A 404 doesn't raise an error by itself. Check `response.ok`, or call `raise_for_status()`.

```text
import requests
try:
    response = requests.get("https://earth.example/news", timeout=5)
    response.raise_for_status()
except requests.exceptions.Timeout:
    print("Earth is slow today")
except requests.exceptions.HTTPError as error:
    print("Earth said no:", error.response.status_code)
except requests.exceptions.RequestException as error:
    print("No connection:", error)
```

### JSON answers

Objectives: 5.2.2

`response.json()` turns the reply into dictionaries and lists. Read optional fields with `.get()`, then save what you need.

```python
reply = {"storms": [{"region": "Hellas", "wind": 97}, {"region": "Tharsis"}]}  # like response.json()
for storm in reply["storms"]:
    print(storm["region"], storm.get("wind", "no data"))
```

```output
Hellas 97
Tharsis no data
```

### BeautifulSoup

Objectives: 5.3.1

It turns HTML into a tree you can search. `find` returns the first match or `None`, and `find_all` returns a list. `.get_text()` gives the text and `tag["href"]` an attribute.

```python
from bs4 import BeautifulSoup
html = '<h1>News</h1><ul><li><a href="/a">Ship due</a></li><li><a href="/b">New drill</a></li></ul>'
soup = BeautifulSoup(html, "html.parser")
print(soup.h1.get_text(), soup.find("table"))
for link in soup.find_all("a"):
    print(link["href"], link.get_text())
```

```output
News None
/a Ship due
/b New drill
```

### Log your scraping

Objectives: 5.3.2

Log each request, its status, and how many items you found. If a page that always has 20 items suddenly gives 0, the site changed and your scraper is blind.

### REST in plain words

Objectives: 5.4.1

A URL names a thing. The method says what to do with it: GET reads, POST sends something new, PUT replaces, DELETE removes. Data travels as JSON. Private APIs need a key, usually sent in a header. Keep keys in environment variables. Rate limits cap how many calls you can make.

### From API to report

Objectives: 5.4.2

The pattern is always the same: ask, check the status, parse, pick fields, save. The mission below does all five.

## Mission

```python file="tools/fake_earth.py" new
"""A tiny stand-in for Earth, so you can practice without the internet."""
import json
import threading
from http.server import BaseHTTPRequestHandler, HTTPServer

NEWS = """<html><body><h1>Earth news</h1>
<ul><li class="item"><a href="/n/1">Supply ship leaves in 12 sols</a></li>
<li class="item"><a href="/n/2">Coffee added to cargo</a></li></ul></body></html>"""
STORMS = {"storms": [{"region": "Hellas", "wind": 97}, {"region": "Tharsis", "wind": 31}, {"region": "Elysium"}]}


class Earth(BaseHTTPRequestHandler):
    def do_GET(self):
        if self.path == "/news":
            self.reply(200, NEWS, "text/html")
        elif self.path == "/api/storms":
            allowed = self.headers.get("X-Api-Key") == "demo-key"
            self.reply(200 if allowed else 401, json.dumps(STORMS if allowed else {"error": "bad key"}), "application/json")
        else:
            self.reply(404, "not found", "text/plain")

    def reply(self, code, text, kind):
        self.send_response(code)
        self.send_header("Content-Type", kind)
        self.end_headers()
        self.wfile.write(text.encode("utf-8"))

    def log_message(self, *args):
        pass


def start():
    """Run Earth in the background and return its address."""
    server = HTTPServer(("127.0.0.1", 0), Earth)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    return f"http://127.0.0.1:{server.server_port}"
```

```python file="tools/earth_feed.py" new
"""Collect news (scraped) and storms (API), then save both."""
import csv
import json
import os
from pathlib import Path

import requests
from bs4 import BeautifulSoup

from outpost.logbook import open_logbook
from tools import fake_earth

log = open_logbook("earth-feed", clock=False)


def fetch(url, **options):
    """GET a page, or return None and log why it failed."""
    page = url.split("/", 3)[3]
    try:
        response = requests.get(url, timeout=5, **options)
        response.raise_for_status()
    except requests.exceptions.RequestException as error:
        code = getattr(error.response, "status_code", "no answer")
        log.error("GET /%s failed: %s", page, code)
        return None
    log.info("GET /%s: %d", page, response.status_code)
    return response


def main(base):
    key = {"X-Api-Key": os.environ.get("EARTH_KEY", "demo-key")}
    fetch(base + "/weather")                          # doesn't exist, handled
    news, storms = fetch(base + "/news"), fetch(base + "/api/storms", headers=key)
    if news is None or storms is None:
        return

    items = BeautifulSoup(news.text, "html.parser").find_all("li", class_="item")
    headlines = [item.get_text(strip=True) for item in items]
    log.info("found %d headlines", len(headlines))
    Path("data/news.json").write_text(json.dumps(headlines, indent=2), encoding="utf-8")

    rows = [(s["region"], s.get("wind", "")) for s in storms.json()["storms"]]
    with open("data/storms.csv", "w", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows([("region", "wind_kmh"), *rows])

    print("Headlines:", *headlines, sep="\n  ")
    print("Dangerous:", [region for region, wind in rows if wind and wind >= 90])


if __name__ == "__main__":
    main(fake_earth.start())
```

```console run
python -m pip install requests beautifulsoup4 ; python -m tools.earth_feed
```

```output
ERROR   earth-feed: GET /weather failed: 404
INFO    earth-feed: GET /news: 200
INFO    earth-feed: GET /api/storms: 200
INFO    earth-feed: found 2 headlines
Headlines:
  Supply ship leaves in 12 sols
  Coffee added to cargo
Dangerous: ['Hellas']
```

## Pro tips

- Always set `timeout`. Without it, `requests` can wait forever, and your 3 a.m. job never ends.
- Save the raw reply once and build your parser against the saved copy. It's faster for you and kinder to the site.
- On 429 or 5xx, wait and try again with longer gaps. On 400, 401 or 404, don't retry. Fix the request.
- To learn with a live API, pick one that needs no key and read its usage limits first.

## When it breaks

- `AttributeError: 'NoneType' object has no attribute 'get_text'`: `find` found nothing. Check for `None`.
- `JSONDecodeError` from `response.json()`: you got an HTML error page. Check the status code first.
- An API key in the code, then pushed to GitHub. Treat it as stolen and replace it.
