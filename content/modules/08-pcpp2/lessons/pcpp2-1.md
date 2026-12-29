---
kind: lesson
id: pcpp2-1
title: Pack for launch
order: 1
section: Environment, tooling, and packaging
weight: 13%
---

## The big idea

Other bases want your software. "Copy my folder and hope" won't do. You need a sealed crate that installs the same way everywhere, with a label saying exactly what's inside and who made it. In Python that crate is called a wheel.

## Trainer notes

Bring two boxes: flat-pack furniture (an sdist) and an assembled chair (a wheel). Then show a power adapter for the wrong country, which is a platform tag. The whole section fits in that story.

## What you need to know

### Environments compared

Objectives: 1.1

`venv` is built in and isolates packages. Poetry adds dependency management and a lockfile (`poetry.lock`). `uv` does environments, resolving, locking and even Python versions, very fast. Conda also handles non-Python software, such as CUDA or GDAL, which suits science work.

```console
python -m venv .venv                       # built in
uv venv && uv sync                         # reads pyproject.toml and uv.lock
poetry install                             # reads poetry.lock
conda env create -f environment.yml        # Python and system libraries
```

### Resolving dependencies

Objectives: 1.2

Your project asks for ranges (`requests>=2.32,<3`). A resolver finds one set of exact versions that satisfies everyone. A lockfile records it, with hashes, so every machine gets the same thing. Libraries should publish ranges. Applications should ship a lockfile.

Environment markers limit a requirement to a platform. Mixing conda and pip can overwrite files: install with conda first, then pip, and rebuild if it breaks. A workspace lets several services share one lockfile.

```python
from packaging.requirements import Requirement
r = Requirement('uvloop>=0.20; sys_platform != "win32"')
print(r.name, r.specifier, "| on Windows:", r.marker.evaluate({"sys_platform": "win32"}))
print(Requirement("numpy~=2.1.3").specifier.contains("2.1.9"), Requirement("numpy~=2.1.3").specifier.contains("2.2.0"))
```

```output
uvloop >=0.20 | on Windows: False
True False
```

### Package standards

Objectives: 1.3

PEP 517 splits the front end (pip, build) from the build back end (hatchling, setuptools, flit). PEP 621 puts project details in `[project]` in `pyproject.toml`. An sdist is source that's built on arrival. A wheel is ready to unpack.

Wheel names carry tags: `outpost-1.0.0-py3-none-any.whl` means any Python 3, no binary interface, any platform. `cp313-cp313-manylinux_2_28_x86_64` means compiled for CPython 3.13 on Linux. Pure Python goes to purelib, compiled code to platlib.

### Build and release

Objectives: 1.4

`python -m build` makes both artifacts. `twine check` tests the details and `twine upload` sends them. `hatch` and `flit` can do both. From CI, use Trusted Publishing: short-lived credentials in place of a stored password. Signed attestations let users verify which workflow built a file, which is called provenance. Try TestPyPI first.

```console
python -m pip install build twine
python -m build
twine check dist/*
twine upload --repository testpypi dist/*
```

## Mission

```text file="pyproject.toml" replace
[build-system]
requires = ["hatchling>=1.27"]
build-backend = "hatchling.build"

[project]
name = "outpost-nine"
version = "1.0.0"
description = "The software that keeps a Mars base alive"
requires-python = ">=3.12"
dependencies = []

[project.optional-dependencies]
web = ["fastapi>=0.115", "uvicorn>=0.30"]
secure = ["argon2-cffi>=23.1"]
tracing = ["opentelemetry-sdk>=1.27"]

[project.scripts]
outpost = "outpost.commander:main"

[tool.hatch.build.targets.wheel]
packages = ["outpost"]

[tool.ruff]
line-length = 110

[tool.ruff.lint]
select = ["E", "F", "W", "I", "B"]

[tool.coverage.run]
branch = true
source = ["outpost"]
```

```python file="tools/inspect_wheel.py" new
"""Open the crate and read its label before anyone installs it."""
import sys
import zipfile
from email.parser import Parser
from pathlib import Path

wheel = max(Path("dist").glob("*.whl"), key=lambda p: p.stat().st_mtime)
with zipfile.ZipFile(wheel) as crate:
    names = crate.namelist()
    label = Parser().parsestr(crate.read(next(n for n in names if n.endswith("METADATA"))).decode())
    tags = Parser().parsestr(crate.read(next(n for n in names if n.endswith("/WHEEL"))).decode())

print(wheel.name)
print("name:", label["Name"], label["Version"], "| python", label["Requires-Python"])
print("tag:", tags["Tag"], "| goes to purelib:", tags["Root-Is-Purelib"])
print("extras:", label.get_all("Provides-Extra"))
strangers = [n for n in names if not n.startswith(("outpost/", "outpost_nine-"))]
print(len(names), "files, unexpected:", strangers or "none")
sys.exit(bool(strangers))
```

```console run
python -m pip install build ; python -m build --wheel ; python tools/inspect_wheel.py
```

```output
Successfully built outpost_nine-1.0.0-py3-none-any.whl
outpost_nine-1.0.0-py3-none-any.whl
name: outpost-nine 1.0.0 | python >=3.12
tag: py3-none-any | goes to purelib: true
extras: ['secure', 'tracing', 'web']
23 files, unexpected: none
```

## Pro tips

- Always open your own wheel before release. People have shipped test data, notebooks and passwords.
- `~=2.1.3` means at least 2.1.3 and below 2.2. `~=2.1` means at least 2.1 and below 3. Count the digits.
- `[project.scripts]` gives users a real command. After install, `outpost` just works.
- If pip starts compiling something, no wheel matched your platform. Read the tags to see why.

## When it breaks

- `ModuleNotFoundError` after installing your wheel: the package folder wasn't included. Check the build back end's settings.
- "File already exists" on PyPI: versions can't be replaced. Raise the number.
