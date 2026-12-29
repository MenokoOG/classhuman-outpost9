---
kind: quiz
id: pcpp2-8-check
lesson: pcpp2-8
---

## pcpp2-8-q1

Which interface supports WebSockets?

- [x] ASGI
- [ ] WSGI
- [ ] CGI
- [ ] DB-API

Why: WSGI handles one request and one response at a time.

## pcpp2-8-q2

What does FastAPI return when the body fails validation?

- [x] 422 with details about each problem
- [ ] 500
- [ ] 200 with an empty body
- [ ] 404

Why: Pydantic's errors are turned into the reply.

## pcpp2-8-q3

Why is `threading.local` wrong for per-request data in an async app?

- [x] Many requests share one thread
- [ ] It's slower
- [ ] It needs a lock
- [ ] It only holds strings

Why: `contextvars` gives each task its own value.

## pcpp2-8-q4

What is a span?

- [x] One timed step inside a trace
- [ ] A whole request journey
- [ ] A group of servers
- [ ] A log file

Why: The whole journey is the trace.

## pcpp2-8-q5

A handler must call a blocking library. What's a good option in FastAPI?

- [x] Make it a plain `def` handler, or use `asyncio.to_thread`
- [ ] Call it directly inside `async def`
- [ ] Add `await` in front of the blocking call
- [ ] Turn off the server

Why: Both move the wait off the event loop.

## pcpp2-8-q6

How does `QueueHandler` help performance?

- [x] The request only puts the record on a queue, and another thread writes it
- [ ] It drops half the logs
- [ ] It compresses the logs
- [ ] It writes logs in parallel processes

Why: Slow disks no longer hold up users.

## pcpp2-8-q7

What are the two arguments of a WSGI application?

- [x] `environ` and `start_response`
- [ ] `scope` and `receive`
- [ ] `request` and `response`
- [ ] `self` and `environ`

Why: `scope`, `receive` and `send` belong to ASGI.
