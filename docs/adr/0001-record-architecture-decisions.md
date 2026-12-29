# 1. Record architecture decisions

Date: 2026-12-29

## Status

Accepted

## Context

This project makes choices that later readers will need to understand: a static export with no backend, a progress file format, and how the browser is hardened without response headers. Decisions made in chat or in a pull request are hard to find a year later.

## Decision

We record architecture decisions as Architecture Decision Records, in the format Michael Nygard described.

- Each record is one Markdown file in `docs/adr/`, named `NNNN-title.md`, numbered in order.
- Each record has a Status, Context, Decision and Consequences section.
- A record is never rewritten after it is accepted. A later record supersedes it and says so.

## Consequences

- A reader can follow why the project is shaped the way it is, in order.
- Each decision that changes structure, a dependency, a file format or security posture costs one short file.
- Records can go stale. A superseded record keeps its file and gets a status line that points at its replacement.
