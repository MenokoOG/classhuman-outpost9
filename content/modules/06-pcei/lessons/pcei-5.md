---
kind: lesson
id: pcei-5
title: Teach her manners
order: 5
section: Responsible AI, ethics, and critical thinking
weight: 16.5%
---

## The big idea

WREN will soon advise people whose lives depend on it. Clever isn't enough. She has to be fair, protect private things, show her reasons, and know when to call a human.

## Trainer notes

Run a hearing. WREN refused someone's rest day. One team defends the system, one represents the crew member, one judges. They'll demand the reason, the data and the responsible person. Those demands are the four principles.

## What you need to know

### What can go wrong

Objectives: 5.1

Biased data gives biased decisions, even when nobody meant it. Personal data can leak. A wrong answer in medicine, hiring or driving can hurt someone. The same tool can be used safely or to deceive.

### Using AI safely

Objectives: 5.2

Don't paste in passwords, ID numbers, medical records, customer data or company secrets. Follow your organization's rules. Stop and get a person when the topic is safety, health, law or money, when the output seems off, or when someone may be in danger.

```python
import re
def redact(text):
    text = re.sub(r"[\w.+-]+@[\w-]+\.[\w.]+", "[email]", text)
    return re.sub(r"\b\d{3}[-. ]?\d{3}[-. ]?\d{4}\b", "[phone]", text)
print(redact("Ask Lin at lin@outpost9.example or 555-010-7788."))
```

```output
Ask Lin at [email] or [phone].
```

### Work and society

Objectives: 5.3

AI changes tasks more often than whole jobs. Some work shrinks, some grows, and new work appears. People need time and support to retrain. The digital divide means those with less access gain less, unless someone plans for it.

### Four principles and a person

Objectives: 5.4

Fairness: similar people get similar treatment. Transparency: people know they're dealing with AI, and what it was built from. Accountability: a named human is responsible. Explainability: you can say why it decided. Human in the loop means a person approves important actions before they happen.

### Thinking for yourself

Objectives: 5.5

Ask three things of any AI output. What supports this? Can I check it in an independent source? What if it's wrong? Watch for sources that don't exist, numbers that don't add up, and confident answers to impossible questions. Overrule AI when you know something it can't.

## Mission

```python file="mind/safety.py" new
"""Rules WREN can't talk her way around: privacy, fairness, and a human in charge."""
import re

SECRETS = [
    (r"[\w.+-]+@[\w-]+\.[\w.]+", "[email]"),
    (r"\b\d{3}[-. ]?\d{3}[-. ]?\d{4}\b", "[phone]"),
    (r"(?i)\b(password|pin|api key)\b\s*(is|:|=)?\s*\S+", r"\1 [removed]"),
]
NEEDS_HUMAN = {"open_airlock", "evacuate", "change_medicine"}


def redact(text):
    """Remove private details before text leaves the station."""
    for pattern, label in SECRETS:
        text = re.sub(pattern, label, text)
    return text


def gate(action, confidence, approved_by=None):
    """Decide whether WREN may act. The list matters more than her confidence."""
    if action in NEEDS_HUMAN and not approved_by:
        return "wait: a human must approve this"
    if confidence < 0.7 and not approved_by:
        return "wait: not sure enough, ask a human"
    return f"go{f', approved by {approved_by}' if approved_by else ''}"


def fairness(records):
    """Share of 'yes' answers for each group. Big gaps need an explanation."""
    groups = {}
    for group, answer in records:
        groups.setdefault(group, []).append(answer)
    return {group: round(sum(a) / len(a), 2) for group, a in groups.items()}


if __name__ == "__main__":
    print(redact("My password is Rover77, mail teo@outpost9.example"))
    print("dim lights:", gate("dim_lights", 0.92))
    print("open airlock:", gate("open_airlock", 0.99))
    print("open airlock:", gate("open_airlock", 0.99, approved_by="Amara"))
    rest_days = [("day crew", 1), ("day crew", 1), ("day crew", 0), ("night crew", 0), ("night crew", 0), ("night crew", 1)]
    print("rest days approved:", fairness(rest_days))
```

```console run
python -m mind.safety
```

```output
My password [removed] mail [email]
dim lights: go
open airlock: wait: a human must approve this
open airlock: go, approved by Amara
rest days approved: {'day crew': 0.67, 'night crew': 0.33}
```

## Pro tips

- Notice that 99% confidence doesn't open the airlock. For actions you can't undo, the rule is about the action, not how sure the machine feels.
- "The AI decided" is never an acceptable answer to "who's responsible?"
- Pattern matching misses things. Redaction lowers risk but doesn't remove it, so share less to begin with.
- When two exam answers look good, pick the one that keeps a person checking.

## When it breaks

- Treating a gap between groups as proof of bias, or as proof of nothing. It's a signal to investigate.
- Removing the "gender" column and calling the model fair. Other columns can carry the same information.
