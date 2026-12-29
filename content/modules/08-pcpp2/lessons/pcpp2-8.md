---
kind: lesson
id: pcpp2-8
title: Mission control goes live
order: 8
section: Web frameworks and observability
weight: 15%
---

## The big idea

This is the moment. Everything you've built, the drones, the vault, the storm rules, now sits behind one live web service with a screen that mission control can watch. And when something goes wrong at 3 a.m., a trace will show exactly where the time went.

## Trainer notes

Put mission control on the big screen. While it refreshes, edit `data/sensors.csv` and let the room watch a tile change color. Then have trainees trace one request on paper, from browser to swarm and back, writing the time at each step. Finish with the PCPP2 practice exam. They've earned it.

## What you need to know

### WSGI and ASGI

Objectives: 8.1

A gateway is the agreement between a web server and a Python app. WSGI is synchronous: a callable gets `environ` and `start_response`, and returns the body in pieces. Gunicorn is a common server for it, and Flask and Django use it. ASGI is asynchronous: `async def app(scope, receive, send)`. It also handles WebSockets and long connections. Uvicorn serves it, and FastAPI is built on it.

```python
def app(environ, start_response):
    start_response("200 OK", [("Content-Type", "text/plain")])
    return [f"you asked for {environ['PATH_INFO']}".encode()]
seen = {}
body = app({"PATH_INFO": "/dome"}, lambda status, headers: seen.update(status=status))
print(seen["status"], b"".join(body))
```

```output
200 OK b'you asked for /dome'
```

### FastAPI, Pydantic, middleware

Objectives: 8.2

Pydantic models check incoming data and turn bad input into a clear 422 reply. `Depends` hands your function what it needs, such as a database or the current user, which makes testing easy. Middleware wraps every request.

```python
from pydantic import BaseModel, Field, ValidationError
class Order(BaseModel):
    cells: list[str] = Field(min_length=1)
    radios: int = Field(10, ge=1, le=50)
print(Order(cells=["A1"], radios="7"))          # "7" becomes 7
try: Order(cells=[], radios=99)
except ValidationError as e: print([x["type"] for x in e.errors()])
```

```output
cells=['A1'] radios=7
['too_short', 'less_than_equal']
```

### Performance and context

Objectives: 8.3

A blocking call in an `async def` handler freezes every user. Use an async driver, `asyncio.to_thread`, or a plain `def` handler, which FastAPI runs in a thread pool. `contextvars` keeps a value for each task, while `threading.local` keeps one per thread, and that's wrong for async, where many requests share a thread.

Pick WSGI for simple, mostly database-backed sites. Pick ASGI for many slow connections, streaming or WebSockets.

```python
import asyncio, contextvars, threading
ctx, local = contextvars.ContextVar("who"), threading.local()
async def request(name):
    ctx.set(name); local.who = name
    await asyncio.sleep(0.01)
    return f"{name}: ctx={ctx.get()} local={local.who}"
async def main(): print(await asyncio.gather(request("Teo"), request("Lin")))
asyncio.run(main())
```

```output
['Teo: ctx=Teo local=Lin', 'Lin: ctx=Lin local=Lin']
```

Teo's `threading.local` value was overwritten by Lin. In a real app, that's one user seeing another user's data.

### Tracing with OpenTelemetry

Objectives: 8.4

A trace is one request's whole journey. A span is one step, with a start, an end and attributes. The `TracerProvider` creates tracers, a `Sampler` decides what to keep, a processor batches spans, and an `Exporter` ships them. Services pass the trace ID along in the `traceparent` header, which is called context propagation.

### The cost of watching

Objectives: 8.5

Logging inside a hot loop is slow. Writing to a slow disk or network blocks the request, so use `QueueHandler` and let another thread write. Background tasks can lose the trace, so pass the context on. Sample some traffic, but always keep the errors. Index only the fields you search.

```python
import logging, queue, sys
from logging.handlers import QueueHandler, QueueListener
q = queue.Queue()
listener = QueueListener(q, logging.StreamHandler(sys.stdout)); listener.start()
log = logging.getLogger("fast"); log.addHandler(QueueHandler(q)); log.warning("written by another thread")
listener.stop()
```

```output
written by another thread
```

## Mission

```python file="outpost/api.py" new
"""Mission control: a live web service over everything you've built."""
import contextvars
import html
import uuid
from collections.abc import Awaitable, Callable
from typing import Annotated

from fastapi import Depends, FastAPI, Header, HTTPException, Request, Response
from fastapi.responses import HTMLResponse
from opentelemetry import trace
from opentelemetry.sdk.trace import TracerProvider
from pydantic import BaseModel, Field

from .life_support import status
from .storage import load_sectors
from .swarm import scan_canyon
from .vault import Vault

provider = TracerProvider()
tracer = provider.get_tracer("outpost.api")
request_id: contextvars.ContextVar[str] = contextvars.ContextVar("request_id", default="-")
vault = Vault()
app = FastAPI(title="Outpost 9 mission control", version="1.0.0")


class ScanOrder(BaseModel):
    cells: list[str] = Field(min_length=1, max_length=200)
    radios: int = Field(10, ge=1, le=50)


class ScanResult(BaseModel):
    scanned: int
    lost: int
    best_cell: str | None
    ordered_by: str


def crew_member(authorization: Annotated[str, Header()] = "") -> str:
    """A dependency: any route that asks for it needs a valid badge."""
    name = vault.check(authorization.removeprefix("Bearer "))
    if name is None:
        raise HTTPException(401, "a valid badge is required")
    return name


@app.middleware("http")
async def trace_requests(request: Request, call_next: Callable[[Request], Awaitable[Response]]) -> Response:
    request_id.set(request.headers.get("x-request-id") or uuid.uuid4().hex[:8])
    with tracer.start_as_current_span(f"{request.method} {request.url.path}") as span:
        response = await call_next(request)
        span.set_attribute("http.status", response.status_code)
    response.headers["x-request-id"] = request_id.get()
    return response


@app.post("/scans")
async def start_scan(order: ScanOrder, member: Annotated[str, Depends(crew_member)]) -> ScanResult:
    with tracer.start_as_current_span("fly swarm") as span:
        scans, lost, _ = await scan_canyon(order.cells, radios=order.radios)
        span.set_attribute("drones", len(order.cells))
    best = max(scans, key=lambda s: s.ice, default=None)
    return ScanResult(scanned=len(scans), lost=len(lost), best_cell=best and best.cell, ordered_by=member)


def read_sectors() -> list[tuple[str, str]]:
    def word(raw: str) -> str:
        try:
            return status(float(raw))
        except ValueError:
            return "SENSOR FAULT"

    return [(row["sector"], word(row["oxygen"])) for row in load_sectors()]


@app.get("/", response_class=HTMLResponse)
def screen() -> str:
    """A plain def: file reading happens in a worker thread, so nobody else waits."""
    colors = {"OK": "#00d1e6", "WARNING": "#ffd166", "EVACUATE": "#ff4d7e", "SENSOR FAULT": "#b79bff"}
    tiles = "".join(
        f'<div style="background:{colors[w]};border-radius:18px;padding:24px"><h2>{html.escape(s)}</h2><b>{w}</b></div>'
        for s, w in read_sectors()
    )
    return (
        '<!doctype html><meta charset="utf-8"><meta http-equiv="refresh" content="5"><title>Outpost 9</title>'
        '<body style="margin:0;padding:40px;background:#070b2b;color:#070b2b;font-family:system-ui">'
        '<h1 style="color:#fff">Outpost 9 mission control</h1>'
        f'<div style="display:grid;gap:16px;grid-template-columns:repeat(auto-fit,minmax(200px,1fr))">{tiles}</div>'
    )
```

```python file="tests/test_api.py" new
"""The live service, tested without starting a server."""
import unittest

from fastapi.testclient import TestClient
from opentelemetry.sdk.trace.export import SimpleSpanProcessor
from opentelemetry.sdk.trace.export.in_memory_span_exporter import InMemorySpanExporter

from outpost import api

exporter = InMemorySpanExporter()
api.provider.add_span_processor(SimpleSpanProcessor(exporter))


class TestMissionControl(unittest.TestCase):
    def setUp(self) -> None:
        exporter.clear()
        self.client = TestClient(api.app)
        api.vault.enroll("teo", "valles-marineris")
        self.badge = {"Authorization": f"Bearer {api.vault.login('teo', 'valles-marineris')}"}

    def test_the_screen_shows_every_sector(self) -> None:
        page = self.client.get("/").text
        self.assertIn("greenhouse", page)
        self.assertIn("EVACUATE", page)

    def test_no_badge_no_drones(self) -> None:
        self.assertEqual(self.client.post("/scans", json={"cells": ["A1"]}).status_code, 401)

    def test_bad_orders_are_explained(self) -> None:
        answer = self.client.post("/scans", json={"cells": [], "radios": 900}, headers=self.badge)
        self.assertEqual((answer.status_code, len(answer.json()["detail"])), (422, 2))

    def test_a_scan_is_done_and_traced(self) -> None:
        answer = self.client.post(
            "/scans", json={"cells": ["A1", "A2", "A3"]}, headers=self.badge | {"x-request-id": "sol-88"}
        )
        self.assertEqual(answer.json()["ordered_by"], "teo")
        self.assertEqual(answer.headers["x-request-id"], "sol-88")
        spans = {span.name: span for span in exporter.get_finished_spans()}
        parent, child = spans["POST /scans"], spans["fly swarm"]
        self.assertEqual(child.parent.span_id, parent.context.span_id)
```

```console run
python -m pip install "fastapi[standard]" httpx opentelemetry-sdk ; python -m unittest -v tests.test_api
```

```output
test_a_scan_is_done_and_traced (tests.test_api.TestMissionControl.test_a_scan_is_done_and_traced) ... ok
test_bad_orders_are_explained (tests.test_api.TestMissionControl.test_bad_orders_are_explained) ... ok
test_no_badge_no_drones (tests.test_api.TestMissionControl.test_no_badge_no_drones) ... ok
test_the_screen_shows_every_sector (tests.test_api.TestMissionControl.test_the_screen_shows_every_sector) ... ok

----------------------------------------------------------------------
Ran 4 tests

OK
```

```console run
uvicorn outpost.api:app --reload    (then open http://127.0.0.1:8000 and /docs)
```

```output
<title>Outpost 9</title>
['/scans', '/']
```

## Pro tips

- Open `/docs`. FastAPI builds interactive documentation from your types. Show it at a job interview.
- Use `async def` only if everything slow inside is awaited. Otherwise plain `def` is the safe choice.
- Read a trace by looking for the widest span with no children. That's where the time goes.
- Logs say what happened, metrics say how often, and traces say where. You want all three, linked by one ID.

## When it breaks

- 422 on every request: the body doesn't match the model. The `detail` list tells you which field.
- The app gets slow with more users: look for a blocking call in an `async def`.
- Spans have no parent: the context was lost when a background task or thread started.
