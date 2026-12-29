---
kind: lesson
id: pcei-6
title: Launch WREN 1.0
order: 6
section: AI projects, collaboration, and communication
weight: 14%
---

## The big idea

You have rules, a learner, a neuron and a conscience. Which one should run the storm alarm? A professional answers with evidence and cost, writes down the limits, and explains it so the crew understands. That's this mission.

## Trainer notes

Capstone for this track: each trainee presents a model card in two minutes to "the crew", in plain words. The crew asks one hard question: "when will it be wrong?" Then take the PCEI practice exam.

## What you need to know

### Picking a real problem

Objectives: 6.1

A good AI problem has data, a clear measure of success, and room for some mistakes. If a fixed rule solves it, use the rule. If the rules are too many or too fuzzy to write, consider ML. Check feasibility: data, skills, time, money and permission.

### What it costs

Objectives: 6.2

Costs come from data (collecting, labeling), computing, model or API fees, people, and upkeep. Free and small models are often enough. Start with the cheapest thing that could work, and pay more only when you've measured the benefit.

```python
calls_per_day, tokens, price_per_million = 2000, 1500, 0.50     # an example price
print(f"{calls_per_day * tokens / 1e6 * price_per_million * 30:.2f} per month")
```

```output
45.00 per month
```

### A small project, end to end

Objectives: 6.3

Gather, prepare, build something simple, evaluate, list the limits, improve. A plain version that works this week beats a perfect plan.

### Working together

Objectives: 6.4

Roles include domain expert, data person, developer, reviewer and project owner. Use version control and review for data code too. Make results reproducible: fix the random seed, pin versions, and record which data you used.

### Explaining it

Objectives: 6.5

Say what it does, how well, when it fails, and what people should do. Match the audience. "Catches most storms, and about one alarm in five is false, so check the window too" helps more than "0.8 precision".

## Mission

```python file="mind/wren.py" new
"""WREN 1.0: compare the candidates fairly, choose one, and write her model card."""
from pathlib import Path

from mind.knn import leave_one_out, load as load_knn, score
from mind.neuron import Neuron, load as load_scaled
from mind.rules import wren_v1


def neuron_guesses(data):
    """Leave one sol out, train on the rest, and predict the missing one."""
    guesses = []
    for i, (x, _) in enumerate(data):
        neuron = Neuron(2)
        for _ in range(60):
            for other, label in data[:i] + data[i + 1:]:
                neuron.learn(other, label)
        guesses.append(int(neuron.predict(x) >= 0.5))
    return guesses


def compare():
    data = load_knn()
    truth = [label for _, label in data]
    return {
        "rules": score(truth, [int(wren_v1(*x)[0]) for x, _ in data]),
        "k-NN": score(truth, leave_one_out(data)),
        "one neuron": score(truth, neuron_guesses(load_scaled())),
    }


def choose(results):
    """Missed storms hurt most, so rank by recall, then precision."""
    return max(results, key=lambda name: (results[name]["recall"], results[name]["precision"]))


CARD = """# WREN 1.0 model card

- Job: warn the crew about a storm on the next sol
- Method: {name}
- Tested on: {n} sols, each predicted without seeing its own answer
- Catches {recall:.0%} of storms. {precision:.0%} of its warnings are right.
- Limits: two sites, 60 sols, one season. Not tested beyond that.
- When it warns: a human looks at the sky and decides.
- Responsible person: the sol's duty engineer
"""

if __name__ == "__main__":
    results = compare()
    for name, r in results.items():
        print(f"{name:<11} recall {r['recall']:.2f}  precision {r['precision']:.2f}  missed {r['missed']}  false alarms {r['false alarms']}")
    winner = choose(results)
    best = results[winner]
    Path("docs/model_card.md").write_text(
        CARD.format(name=winner, n=len(load_knn()), recall=best["recall"], precision=best["precision"]), encoding="utf-8")
    print("chosen:", winner)
    print(Path("docs/model_card.md").read_text(encoding="utf-8"))
```

```console run
python -m mind.wren
```

```output
rules       recall 0.50  precision 0.88  missed 7  false alarms 1
k-NN        recall 0.43  precision 0.46  missed 8  false alarms 7
one neuron  recall 0.50  precision 0.70  missed 7  false alarms 3
chosen: rules
# WREN 1.0 model card

- Job: warn the crew about a storm on the next sol
- Method: rules
- Tested on: 59 sols, each predicted without seeing its own answer
- Catches 50% of storms. 88% of its warnings are right.
- Limits: two sites, 60 sols, one season. Not tested beyond that.
- When it warns: a human looks at the sky and decides.
- Responsible person: the sol's duty engineer
```

## Pro tips

- The hand-written rules won. That happens a lot with small data: 59 sols can't teach a model much. Shipping the rules, collecting more sols and trying again later is the professional answer.
- Decide how you'll choose the winner before you see the results. Otherwise you'll pick the one you like and invent a reason.
- If two models tie, take the simpler one. It's easier to explain, cheaper to run and faster to fix.
- A model card is a good portfolio piece. It shows judgment, and that's rarer than code.
- With only 59 examples, a difference of one or two storms could be luck. Say so.

## When it breaks

- Presenting accuracy alone to people who'll act on it.
- "It worked on my machine": no pinned versions, no seed, no record of the data.
