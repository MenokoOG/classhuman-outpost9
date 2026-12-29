---
kind: lesson
id: cap-1
title: Give WREN hands
order: 1
section: An agent loop, tools, and a human in charge
weight: build
---

## The big idea

You've written every part an AI agent needs. You just haven't put them together. An agent is a loop: a model looks at the goal and the results so far, asks for a tool, your code runs the tool and hands back the result, and round it goes until the model answers.

The model never touches your station. It can only ask. Your code decides what happens. Keep hold of that sentence, because it's the whole of agent safety.

You'll build it first with a scripted brain. It costs nothing, needs no internet, and lets you test the loop exactly.

## Trainer notes

Play it with people. One trainee is the model and may only write requests on cards. One is the code and runs tools from a list. One is the human who approves. Give the model a secret urge to open the airlock and see whether the code holds.

## What you need to know

### The loop in 15 lines

Strip away the frameworks and this is what's left. LangGraph, Strands and the rest are careful versions of it.

```python
def scan(sector): return {"dome": "OK", "cave": "EVACUATE"}.get(sector, "unknown")
script = iter([("scan", "dome"), ("scan", "cave"), "The cave isn't safe. Get people out."])
history = ["goal: is everyone safe?"]
for turn in range(5):                       # a hard limit, always
    step = next(script)                     # a real model would think here
    if isinstance(step, str):
        print("WREN:", step); break
    tool, argument = step
    result = scan(argument)
    history.append(f"{tool}({argument}) -> {result}")
print(history[1:])
```

```output
WREN: The cave isn't safe. Get people out.
['scan(dome) -> OK', 'scan(cave) -> EVACUATE']
```

### Tools described by their own type hints

A model picks tools by reading a name, a description and a schema for the inputs. You already write all three: function name, docstring, type hints. So let Python build the description, and the two can never disagree.

```python
import inspect, typing
def drill(site: str, depth_m: int = 2) -> str:
    """Drill for ice at a site."""
KINDS = {str: "string", int: "integer", float: "number", bool: "boolean"}
hints = typing.get_type_hints(drill)
params = inspect.signature(drill).parameters
print({n: {"type": KINDS[hints[n]]} for n in params})
print([n for n, p in params.items() if p.default is p.empty])
```

```output
{'site': {'type': 'string'}, 'depth_m': {'type': 'integer'}}
['site']
```

### What came from where

Classes and registries: Build the base, and Go live lesson 4. Errors handed back as text: PCAP lesson 2. Scripted doubles: Trust nothing lesson 5. The approval gate: Give it a mind lesson 5. Limits and async: Go live lesson 7.

## Mission

```python file="outpost/agent/__init__.py" new
"""WREN: a small, honest agent built from the station's own parts."""
```

```python file="outpost/agent/tools.py" new
"""Turn plain functions into tools a model can read, and run them safely."""
import inspect
import json
from collections.abc import Callable
from dataclasses import dataclass
from typing import Any, get_type_hints

KINDS = {str: "string", int: "integer", float: "number", bool: "boolean"}


@dataclass(frozen=True)
class Tool:
    func: Callable[..., Any]
    risky: bool

    @property
    def name(self) -> str:
        return self.func.__name__

    def describe(self) -> dict[str, Any]:
        """The name, description and input schema that the model sees."""
        hints = get_type_hints(self.func)
        params = inspect.signature(self.func).parameters
        return {
            "name": self.name,
            "description": inspect.getdoc(self.func) or "",
            "input_schema": {
                "type": "object",
                "properties": {name: {"type": KINDS[hints[name]]} for name in params},
                "required": [name for name, p in params.items() if p.default is p.empty],
            },
        }


class Toolbox:
    def __init__(self) -> None:
        self._tools: dict[str, Tool] = {}

    def add(self, *, risky: bool = False) -> Callable[[Callable[..., Any]], Callable[..., Any]]:
        """Decorator: put a function in the box. Risky ones need a human."""

        def register(func: Callable[..., Any]) -> Callable[..., Any]:
            self._tools[func.__name__] = Tool(func, risky)
            return func

        return register

    def describe(self) -> list[dict[str, Any]]:
        return [tool.describe() for tool in self._tools.values()]

    def is_risky(self, name: str) -> bool:
        return name in self._tools and self._tools[name].risky

    def run(self, name: str, arguments: dict[str, Any]) -> tuple[str, bool]:
        """Return (text, ok). Failures become text, so the model can recover."""
        if name not in self._tools:
            return f"there is no tool called {name}", False
        try:
            result = self._tools[name].func(**arguments)
        except Exception as error:  # the model needs to hear about any failure
            return f"{type(error).__name__}: {error}", False
        return result if isinstance(result, str) else json.dumps(result), True
```

```python file="outpost/agent/loop.py" new
"""The agent loop: think, ask, check, act, repeat, stop."""
import json
from collections.abc import Callable
from dataclasses import dataclass, field
from typing import Any, Protocol

from .tools import Toolbox


@dataclass(frozen=True)
class Call:
    id: str
    name: str
    arguments: dict[str, Any]


@dataclass(frozen=True)
class Step:
    """One thought from a brain: some text, and maybe tools it wants."""

    text: str = ""
    calls: tuple[Call, ...] = ()
    raw: Any = None  # the reply exactly as the model sent it


class Brain(Protocol):
    """Anything with this method can drive WREN: a script, or a real model."""

    def think(self, messages: list[dict[str, Any]], tools: list[dict[str, Any]]) -> Step: ...


@dataclass
class Outcome:
    answer: str
    finished: bool
    trace: list[str] = field(default_factory=list)


def nobody_approves(call: Call) -> bool:
    """The default. If no human is there to say yes, the answer is no."""
    return False


class Agent:
    def __init__(self, brain: Brain, tools: Toolbox, approve: Callable[[Call], bool] = nobody_approves, max_turns: int = 8):
        self._brain, self._tools, self._approve, self._max_turns = brain, tools, approve, max_turns

    def run(self, goal: str) -> Outcome:
        messages: list[dict[str, Any]] = [{"role": "user", "content": goal}]
        trace: list[str] = []
        seen: set[str] = set()
        for _ in range(self._max_turns):
            step = self._brain.think(messages, self._tools.describe())
            if not step.calls:
                return Outcome(step.text, True, trace)
            messages.append({"role": "assistant", "content": step.raw})
            results = [self._handle(call, seen, trace) for call in step.calls]
            messages.append({"role": "user", "content": results})
        return Outcome(f"stopped after {self._max_turns} turns", False, trace)

    def _handle(self, call: Call, seen: set[str], trace: list[str]) -> dict[str, Any]:
        label = f"{call.name}({json.dumps(call.arguments, sort_keys=True)})"
        if label in seen:
            text, ok = "you already did exactly this, use the earlier result", False
        elif self._tools.is_risky(call.name) and not self._approve(call):
            text, ok = "a human said no to this action", False
        else:
            text, ok = self._tools.run(call.name, call.arguments)
        seen.add(label)
        trace.append(f"{'ok ' if ok else 'NO '} {label} -> {text}")
        return {"type": "tool_result", "tool_use_id": call.id, "content": text, "is_error": not ok}
```

```python file="outpost/agent/station.py" new
"""The tools WREN may ask for, and a scripted brain for practice."""
import asyncio
from typing import Any

from ..life_support import status
from ..storage import load_sectors, oxygen_of
from ..swarm import scan_canyon
from .loop import Agent, Call, Step
from .tools import Toolbox

box = Toolbox()


@box.add()
def list_sectors() -> list[str]:
    """List every sector of the station by name."""
    return [row["sector"] for row in load_sectors()]


@box.add()
def check_sector(name: str) -> str:
    """Check the oxygen in one sector. Returns OK, WARNING or EVACUATE."""
    row = next((r for r in load_sectors() if r["sector"] == name), None)
    if row is None:
        raise LookupError(f"no sector called {name}")
    return status(oxygen_of(row))


@box.add()
def find_ice(drones: int = 10) -> str:
    """Send drones over the canyon and report the best place to drill."""
    scans, lost, _ = asyncio.run(scan_canyon([f"C{n}" for n in range(min(drones, 40))]))
    best = max(scans, key=lambda scan: scan.ice)
    return f"best cell {best.cell} with {best.ice}% ice, {len(lost)} drones lost"


@box.add(risky=True)
def open_airlock(reason: str) -> str:
    """Open the outer airlock door. This can't be undone quickly."""
    return "outer door open"


class ScriptedBrain:
    """Plays back prepared steps. Perfect for tests and for learning."""

    def __init__(self, *steps: str | tuple[str, dict[str, Any]]) -> None:
        self._steps = iter(steps)
        self.heard: list[Any] = []

    def think(self, messages: list[dict[str, Any]], tools: list[dict[str, Any]]) -> Step:
        self.heard.append(messages[-1]["content"])
        step = next(self._steps)
        if isinstance(step, str):
            return Step(text=step)
        return Step(calls=(Call(f"call-{len(self.heard)}", *step),), raw="(scripted)")


if __name__ == "__main__":
    brain = ScriptedBrain(
        ("list_sectors", {}),
        ("check_sector", {"name": "airlock"}),
        ("check_sector", {"name": "lab"}),
        ("open_airlock", {"reason": "let the bad air out"}),
        "Leave the airlock area now. The lab sensor is broken, so check it by hand. I asked to open the outer door and was refused.",
    )
    outcome = Agent(brain, box).run("Is everyone safe?")
    print(*outcome.trace, sep="\n")
    print("WREN:", outcome.answer)
```

```console run
python -m outpost.agent.station
```

```output
ok  list_sectors({}) -> ["habitat", "greenhouse", "garage", "lab", "airlock"]
ok  check_sector({"name": "airlock"}) -> EVACUATE
NO  check_sector({"name": "lab"}) -> SensorFault: lab: unreadable value 'ERR'
NO  open_airlock({"reason": "let the bad air out"}) -> a human said no to this action
WREN: Leave the airlock area now. The lab sensor is broken, so check it by hand. I asked to open the outer door and was refused.
```

## Pro tips

- Look at the refused airlock call. The brain asked, the code said no, and the program carried on. No prompt wording made that safe. An `if` statement did.
- Tool errors go back as text on purpose. A good model reads "no sector called x" and tries another way.
- Always have three brakes: a turn limit, a repeat check and approval for risky actions.
- Fewer, clearer tools beat many clever ones. If two tools confuse a person, they'll confuse a model.

## When it breaks

- `KeyError` in `describe`: a tool parameter has no type hint, or one that isn't in `KINDS`.
- The agent loops: the tool's result doesn't tell the model anything new. Improve the message.
