---
kind: lesson
id: pcpp1-6
title: Open the channels
order: 6
section: Communication with services and logging
weight: 15%
---

## The big idea

So far every program has lived alone. Now the station gets a front desk: a small web service that rovers can call to report in, with a database behind it and a log of every visitor. You'll build it with nothing but the standard library, so you see exactly how the web works before a framework hides it.

## Trainer notes

Pass paper requests around the room. Clients write method, path and body on a card. The server team answers with a status and a body from a paper "database". Slip in one bad battery value and one missing ID. They'll reinvent 400 and 404 on their own.

## What you need to know

### Networks in brief

Objectives: 6.1

A socket is one end of a connection. An address is an IP plus a port: `127.0.0.1:8000`. TCP delivers everything in order. UDP is faster with no promises. A server binds, listens and accepts. A client connects. Data travels as bytes, so encode and decode. Set timeouts.

```python
import socket, threading
server = socket.create_server(("127.0.0.1", 0))
def serve():
    link, _ = server.accept()
    with link: link.sendall(link.recv(100).upper())
threading.Thread(target=serve).start()
with socket.create_connection(server.getsockname(), timeout=5) as link:
    link.sendall("hello mars".encode())
    print(link.recv(100).decode())
server.close()
```

```output
HELLO MARS
```

### HTTP

Objectives: 6.2

A request has a method, a path, headers and maybe a body. A response has a status, headers and a body. Safe methods (GET, HEAD) change nothing. Idempotent ones (GET, PUT, DELETE) give the same end state if repeated. POST doesn't promise that, so take care with retries. `requests` is the usual client, and `urllib.request` is built in.

### REST services

Objectives: 6.3

Name things with URLs, act with methods, and answer with status codes: 201 created, 204 done with nothing to say, 400 bad input, 404 no such thing, 409 conflict. Stateless means each request carries everything the server needs.

```text
GET    /reports          list them            200
GET    /reports/7        read one             200 or 404
POST   /reports          create one           201, or 400 for bad data
PUT    /reports/7        replace it           200
DELETE /reports/7        remove it            204
```

### sqlite3 from Python

Objectives: 6.4

Use the connection as a context manager to commit on success and roll back on error. It doesn't close the connection, so do that yourself. `row_factory = sqlite3.Row` lets you use column names. Parameters, always.

```python
import sqlite3
db = sqlite3.connect(":memory:"); db.row_factory = sqlite3.Row
db.execute("CREATE TABLE r (id INTEGER PRIMARY KEY, sign TEXT UNIQUE)")
try:
    with db:
        db.execute("INSERT INTO r (sign) VALUES (?)", ("RV-07",))
        db.execute("INSERT INTO r (sign) VALUES (?)", ("RV-07",))
except sqlite3.IntegrityError as error:
    print(error)
print(db.execute("SELECT COUNT(*) AS n FROM r").fetchone()["n"], "rows, both were rolled back")
```

```output
UNIQUE constraint failed: r.sign
0 rows, both were rolled back
```

### Logging, structured

Objectives: 6.5

Loggers form a tree by name: `outpost.web` passes records up to `outpost`. Handlers decide where records go, formatters how they look, filters which pass. Structured logs write each record as JSON, so machines can search them. Rotate files so they don't fill the disk.

```python
import json, logging, sys
class JsonLines(logging.Formatter):
    def format(self, record):
        return json.dumps({"level": record.levelname, "at": record.name, "msg": record.getMessage(), **getattr(record, "data", {})})
handler = logging.StreamHandler(sys.stdout); handler.setFormatter(JsonLines())
logging.getLogger("outpost").addHandler(handler)
logging.getLogger("outpost.web").warning("slow reply", extra={"data": {"ms": 912}})
```

```output
{"level": "WARNING", "at": "outpost.web", "msg": "slow reply", "ms": 912}
```

## Mission

```python file="outpost/database.py" new
"""Rover reports, kept in SQLite."""
import sqlite3
from pathlib import Path


class ReportStore:
    def __init__(self, path: str | Path) -> None:
        self._db = sqlite3.connect(path, check_same_thread=False)
        self._db.row_factory = sqlite3.Row
        with self._db:
            self._db.execute(
                """CREATE TABLE IF NOT EXISTS reports (
                    id INTEGER PRIMARY KEY,
                    sign TEXT NOT NULL,
                    battery INTEGER NOT NULL CHECK (battery BETWEEN 0 AND 100))"""
            )

    def add(self, sign: str, battery: int) -> int:
        with self._db:  # commit, or roll back on an error
            cursor = self._db.execute("INSERT INTO reports (sign, battery) VALUES (?, ?)", (sign, battery))
        return int(cursor.lastrowid or 0)

    def get(self, report_id: int) -> dict[str, object] | None:
        row = self._db.execute("SELECT * FROM reports WHERE id = ?", (report_id,)).fetchone()
        return dict(row) if row else None

    def low_battery(self, limit: int) -> list[str]:
        rows = self._db.execute("SELECT DISTINCT sign FROM reports WHERE battery < ? ORDER BY sign", (limit,))
        return [row["sign"] for row in rows]

    def close(self) -> None:
        self._db.close()
```

```python file="outpost/front_desk.py" new
"""A tiny REST service from the standard library, so nothing is hidden."""
import json
import logging
import sys
import threading
import urllib.error
import urllib.request
from http.server import BaseHTTPRequestHandler, HTTPServer
from typing import Any

from .database import ReportStore

log = logging.getLogger("outpost.front_desk")


class FrontDesk(BaseHTTPRequestHandler):
    store: ReportStore

    def do_GET(self) -> None:
        match self.path.strip("/").split("/"):
            case ["reports", number] if number.isdigit():
                report = self.store.get(int(number))
                self._reply(200, report) if report else self._reply(404, {"error": "no such report"})
            case _:
                self._reply(404, {"error": "unknown path"})

    def do_POST(self) -> None:
        if self.path != "/reports":
            return self._reply(404, {"error": "unknown path"})
        try:
            body = json.loads(self.rfile.read(int(self.headers.get("Content-Length", 0))))
            sign, battery = str(body["sign"]), int(body["battery"])
            if not 0 <= battery <= 100:
                raise ValueError("battery must be 0 to 100")
        except (KeyError, TypeError, ValueError) as error:
            return self._reply(400, {"error": str(error)})
        self._reply(201, {"id": self.store.add(sign, battery)})

    def _reply(self, status: int, body: dict[str, Any]) -> None:
        data = json.dumps(body).encode()
        self.send_response(status)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(data)))
        self.end_headers()
        self.wfile.write(data)
        log.info("%s %s -> %d", self.command, self.path, status)

    def log_message(self, *args: object) -> None:
        """Silence the built-in log; we write our own."""


def call(url: str, body: dict[str, Any] | None = None) -> tuple[int, Any]:
    """A small client. Sends POST when there's a body, GET when there isn't."""
    data = json.dumps(body).encode() if body is not None else None
    request = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json"})
    try:
        with urllib.request.urlopen(request, timeout=5) as response:
            return response.status, json.load(response)
    except urllib.error.HTTPError as error:
        return error.code, json.load(error)


if __name__ == "__main__":
    logging.basicConfig(stream=sys.stdout, level="INFO", format="%(levelname)s %(name)s | %(message)s")
    FrontDesk.store = ReportStore(":memory:")
    server = HTTPServer(("127.0.0.1", 0), FrontDesk)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    base = f"http://127.0.0.1:{server.server_port}"

    print(call(f"{base}/reports", {"sign": "RV-07", "battery": 64}))
    print(call(f"{base}/reports", {"sign": "DR-12", "battery": 9}))
    print(call(f"{base}/reports", {"sign": "DR-12", "battery": 900}))
    print(call(f"{base}/reports/1"))
    print(call(f"{base}/reports/99"))
    print("needs charging:", FrontDesk.store.low_battery(20))
    server.shutdown()
```

```console run
python -m outpost.front_desk
```

```output
INFO outpost.front_desk | POST /reports -> 201
(201, {'id': 1})
INFO outpost.front_desk | POST /reports -> 201
(201, {'id': 2})
INFO outpost.front_desk | POST /reports -> 400
(400, {'error': 'battery must be 0 to 100'})
INFO outpost.front_desk | GET /reports/1 -> 200
(200, {'id': 1, 'sign': 'RV-07', 'battery': 64})
INFO outpost.front_desk | GET /reports/99 -> 404
(404, {'error': 'no such report'})
needs charging: ['DR-12']
```

## Pro tips

- 4xx says "you did something wrong". 5xx says "I did". Get that right and debugging between teams gets much calmer.
- `with connection:` manages the transaction, not the connection. It's a favorite exam trap.
- In a library, log through `getLogger(__name__)` and never call `basicConfig`. The program that uses it decides.
- Make POST safe to retry by letting the client send a unique ID. If you see it twice, return the first answer.

## When it breaks

- `OSError: Address already in use`: an old server is still running, or you need port 0 (pick any free port).
- `TypeError: a bytes-like object is required`: you sent a string through a socket. Encode it.
- The client hangs: wrong `Content-Length`, or no timeout.
