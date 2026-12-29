---
kind: lesson
id: pcei-2
title: Teach her to see storms
order: 2
section: Machine learning fundamentals
weight: 16.5%
---

## The big idea

Rules need someone to pick the limits. What if WREN could look at past sols and work it out? The simplest way to learn is to remember. When a new sol arrives, find the few past sols most like it and copy their outcome. That's k-nearest neighbors, and you'll build it in about ten lines.

## Trainer notes

Make the floor a graph. People stand by height and shoe size, wearing a colored sticker for the class. A new person walks in, the nearest three vote on their color. That's k-NN. Remove the stickers and ask them to form two groups: k-means.

## What you need to know

### Three ways to learn

Objectives: 2.1

Supervised: learn from labeled examples (storm or not). Unsupervised: find groups with no labels (sols that look alike). Reinforcement: an agent tries actions in an environment and learns from rewards, as a rover does when it learns to drive.

### The workflow

Objectives: 2.2

Define the problem, collect data, clean it, split it into training and test sets, train, evaluate, improve, then use it and keep watching. Never test on the data you trained on. That's grading someone with the answer sheet in their hand.

### The usual algorithms

Objectives: 2.3

Linear models predict with a weighted sum. Decision trees ask yes-or-no questions in turn. k-NN copies the nearest examples. k-means groups data into k clusters. Naive Bayes uses probabilities and is popular for spam. k-means is the unsupervised one here.

### Learning in plain Python

Objectives: 2.4

Euclidean distance is the straight-line distance: square the differences, add, take the root. That's all k-NN needs. k-means repeats two steps: join the nearest center, then move each center to the middle of its group.

```python
import math
print(math.dist((0, 0), (3, 4)))
points = [1, 2, 3, 20, 21, 25]
centers = [1, 25]
for _ in range(5):
    groups = [[], []]
    for p in points:
        groups[0 if abs(p - centers[0]) <= abs(p - centers[1]) else 1].append(p)
    centers = [sum(g) / len(g) for g in groups]
print(groups, centers)
```

```output
5.0
[[1, 2, 3], [20, 21, 25]] [2.0, 22.0]
```

### Is it any good?

Objectives: 2.5

A confusion matrix counts four cases: true positive (storm, and we said storm), false positive (false alarm), false negative (missed storm), true negative. Accuracy is the share that's right. Precision asks "when it says storm, how often is it right?" Recall asks "of the real storms, how many did it catch?"

```python
truth = [1, 0, 0, 0, 0, 0, 0, 0, 0, 1]
lazy  = [0] * 10                        # always says "no storm"
accuracy = sum(t == g for t, g in zip(truth, lazy)) / 10
recall = sum(t and g for t, g in zip(truth, lazy)) / sum(truth)
print(f"accuracy {accuracy:.0%}, recall {recall:.0%}")
```

```output
accuracy 80%, recall 0%
```

80% accurate, and it misses every storm. With rare events, accuracy alone misleads you.

Overfitting memorizes the training data. Underfitting is too simple to learn even that.

## Mission

```python file="mind/knn.py" new
"""WREN version 2: learn from past sols with k-nearest neighbors."""
import csv
import math


def load(path="data/telemetry.csv"):
    """Return ((wind, dust), storm) pairs. Tomorrow's storm is the label."""
    with open(path, newline="", encoding="utf-8") as f:
        rows = list(csv.DictReader(f))
    today = [(float(r["wind_kmh"]), float(r["dust"])) for r in rows[:-1]]
    tomorrow = [int(r["storm"]) for r in rows[1:]]
    return list(zip(today, tomorrow))


def predict(examples, point, k=5):
    """Vote among the k past sols closest to this one."""
    nearest = sorted(examples, key=lambda pair: math.dist(pair[0], point))[:k]
    return int(sum(label for _, label in nearest) > k / 2)


def score(truth, guesses):
    pairs = list(zip(truth, guesses))
    tp, fp = pairs.count((1, 1)), pairs.count((0, 1))
    fn, tn = pairs.count((1, 0)), pairs.count((0, 0))
    return {
        "caught": tp, "false alarms": fp, "missed": fn, "quiet and right": tn,
        "accuracy": round((tp + tn) / len(pairs), 2),
        "precision": round(tp / (tp + fp), 2) if tp + fp else 0.0,
        "recall": round(tp / (tp + fn), 2) if tp + fn else 0.0,
    }


def leave_one_out(data, k=5):
    """Test each sol using all the others, so nothing is graded on itself."""
    return [predict(data[:i] + data[i + 1:], point, k) for i, (point, _) in enumerate(data)]


if __name__ == "__main__":
    data = load()
    truth = [label for _, label in data]
    print("always calm:", score(truth, [0] * len(truth)))
    print("WREN v2:    ", score(truth, leave_one_out(data)))
```

```console run
python -m mind.knn
```

```output
always calm: {'caught': 0, 'false alarms': 0, 'missed': 14, 'quiet and right': 45, 'accuracy': 0.76, 'precision': 0.0, 'recall': 0.0}
WREN v2:     {'caught': 6, 'false alarms': 7, 'missed': 8, 'quiet and right': 38, 'accuracy': 0.75, 'precision': 0.46, 'recall': 0.43}
```

## Pro tips

- Compare the two lines of output. Accuracy is almost the same, yet one version catches 6 storms and the other catches none. Accuracy hid the difference.
- Missing a storm costs more than a false alarm, so recall matters most here. For a spam filter, precision does. Always ask which mistake hurts.
- Use an odd k so votes can't tie.
- Scale your features if their ranges differ a lot. Otherwise the biggest numbers decide everything.
- Learn precision and recall by their starting point: precision starts from the predictions, recall from the truth.

## When it breaks

- Testing on training data. k-NN with k=1 scores 100% that way and has learned nothing.
- Mixing up k in k-NN (neighbors) and k in k-means (clusters).
