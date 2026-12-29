---
kind: lesson
id: pcei-1
title: What is a mind, anyway?
order: 1
section: AI fundamentals
weight: 14%
---

## The big idea

The station assistant is called WREN. Right now she's a name on a screen. Over this track you'll give her a mind, starting with the simplest kind: a few rules.

AI isn't magic, and it isn't a person. It's software that does tasks we link with intelligence, such as recognizing, predicting, deciding and writing. Knowing what's really inside makes you better at using it, and harder to fool.

## Trainer notes

Sort cards into "AI", "not AI" and "it depends": spam filter, calculator, chess program, thermostat, chatbot, spreadsheet. The thermostat always starts an argument, and that argument teaches the word "agent".

## What you need to know

### The basic words

Objectives: 1.1

An agent is anything that senses its environment and acts on it. Inference means using a trained model to get an answer. Narrow AI does one kind of job, and it's all we have today. General AI, able to do anything a person can, is still an idea.

A system has inputs (sensors, text), a model or rules, and outputs. Everyday examples are spam filters, maps, voice assistants and photo search.

```python
def thermostat(temperature):           # sense
    return "heat" if temperature < 19 else "off"   # decide
for reading in (15, 22):
    print(reading, "->", thermostat(reading))      # act
```

```output
15 -> heat
22 -> off
```

### The family

Objectives: 1.2

Machine learning (ML) learns from data. Deep learning is ML with many-layered neural networks. Natural language processing (NLP) handles text and speech. Computer vision handles images. Robotics acts in the physical world. Generative AI makes new content, and is mostly built with deep learning.

```text
AI
 └─ machine learning
     └─ deep learning
         └─ generative AI (large language models, image makers)
Uses that cut across: NLP, computer vision, robotics
```

### Learning from data

Objectives: 1.3

Features are what you know (wind, dust). A label is the answer you want (storm or not). Labeled data has answers and unlabeled data doesn't. Training finds patterns and inference uses them. Poor data teaches poor lessons.

A feedback loop feeds results back in. It can improve a system, or lock in its mistakes.

### Good at, bad at

Objectives: 1.4

Good at patterns, scale, speed and never getting bored. Bad at common sense, situations unlike its training, and knowing when it's wrong. Language models can hallucinate: state false things fluently. Avoid AI where mistakes are dangerous and nobody checks, or where a simple rule already works.

### Before you build

Objectives: 1.5

Write down the problem, who uses the answer, what "good enough" means as a number, and what happens when it's wrong. "Catch 9 of 10 storms, with fewer than 5 false alarms a month" is a goal. "Use AI" isn't.

## Mission

```python file="mind/__init__.py" new

```

```python file="mind/rules.py" new
"""WREN version 1: hand-written rules. Simple, honest, and easy to explain."""


def wren_v1(wind, dust):
    """Return (will it storm?, why). A person chose these limits."""
    if wind >= 70 and dust >= 60:
        return True, "strong wind and thick dust"
    if wind >= 85:
        return True, "very strong wind"
    return False, "nothing unusual"


if __name__ == "__main__":
    for wind, dust in [(20, 15), (74, 66), (90, 30), (69, 70)]:
        storm, why = wren_v1(wind, dust)
        print(f"wind {wind}, dust {dust}: {'STORM' if storm else 'calm '} ({why})")
```

```console run
python -m mind.rules
```

```output
wind 20, dust 15: calm  (nothing unusual)
wind 74, dust 66: STORM (strong wind and thick dust)
wind 90, dust 30: STORM (very strong wind)
wind 69, dust 70: calm  (nothing unusual)
```

## Pro tips

- Ask "where did the rules come from?" If a person typed them, it's rule-based. If they came from examples, it's machine learning.
- Deep learning sits inside ML, and ML sits inside AI. Picture boxes in boxes and those questions become free marks.
- The last test case, wind 69 with dust 70, shows the weakness of hard limits: one step under the line and WREN sees nothing.

## When it breaks

- Calling every program AI. A calculator isn't.
- Assuming a confident tone means a correct answer.
