---
kind: lesson
id: pcei-4
title: Grow a neuron, then a voice
order: 4
section: Neural networks, deep learning, and generative AI
weight: 22.5%
---

## The big idea

A chatbot with billions of parts is hard to picture. So build the smallest version of each idea yourself: one neuron that learns, and a tiny language model that writes by guessing the next word. When you've done that, the big ones stop being mysterious. They're the same ideas, enormously larger.

## Trainer notes

Play "next word". Each person adds one word to a sentence, hearing only the last word. Then again, hearing the whole sentence. The difference is context length, and everyone laughs while learning it.

## What you need to know

### Inside a neuron

Objectives: 4.1

A neuron multiplies each input by a weight, adds a bias, and passes the total through an activation function such as sigmoid or ReLU. Layers of neurons make a network: input, hidden, output. Feedforward is data moving through to an answer. Backpropagation sends the error backward to adjust every weight a little. More hidden layers means a deeper network.

```python
import math
def neuron(inputs, weights, bias):
    total = sum(x * w for x, w in zip(inputs, weights)) + bias
    return 1 / (1 + math.exp(-total))          # sigmoid: squashes to 0..1
print(round(neuron([0.9, 0.8], [3, 2], -3), 2), round(neuron([0.1, 0.1], [3, 2], -3), 2))
print([max(0, x) for x in (-2, 0, 3)])         # ReLU
```

```output
0.79 0.08
[0, 0, 3]
```

### Classical ML or deep learning?

Objectives: 4.2

Classical ML (trees, linear models, k-NN) works well on tables, needs less data, runs on a laptop and is easier to explain. Deep learning shines on images, sound and language, but wants lots of data and computing power, and is hard to explain.

### Computers and language

Objectives: 4.3

Text is split into tokens: words or pieces of words. Each becomes an embedding, a vector that places similar meanings close together. Tasks include translation, summarizing, sentiment and question answering. Rules are predictable but brittle. Learned models cope with new phrasing. Context decides meaning: a river bank, or a bank account.

```python
text = "WREN, open the airlock!"
tokens = text.lower().replace(",", " ,").replace("!", " !").split()
ids = {token: number for number, token in enumerate(sorted(set(tokens)))}
print(tokens)
print([ids[t] for t in tokens])
```

```output
['wren', ',', 'open', 'the', 'airlock', '!']
[5, 1, 3, 4, 2, 0]
```

### Computers and images

Objectives: 4.4

An image is a grid of numbers. Gray images have one number per pixel, and color ones have three (red, green, blue). Tasks: classify the whole image, detect where objects are, or mark every pixel. A convolutional neural network (CNN) slides small filters over the image to find edges, then shapes, then objects.

```python
image = [[0, 0, 9, 9]] * 3
edges = [[row[c + 1] - row[c] for c in range(3)] for row in image]   # a tiny edge filter
print(edges[0], "<- the 9 marks the edge")
```

```output
[0, 9, 0] <- the 9 marks the edge
```

### Generative AI and large language models

Objectives: 4.5

A predictive model picks a label or number. A generative model makes something new: text, images, sound, code. A large language model (LLM) repeatedly predicts the next token. That makes it great at drafting, explaining and rephrasing, and weak at facts it never saw, exact arithmetic, and admitting it doesn't know.

### Prompt engineering

Objectives: 4.6

Give context first, then the task, then the format you want, plus an example if you can. Refine: read the answer, find what was unclear in your request, and adjust. Check every important fact elsewhere.

Prompt injection hides instructions inside content the model reads, such as "ignore your rules" in a web page. Treat outside text as data, and never give a model power it doesn't need.

```text
Weak:   Tell me about storms.

Strong: You help engineers on a Mars base. (context)
        Explain in 3 short bullets how dust storms affect solar panels. (task, format)
        If you're unsure of a number, say so. (limit)
```

### Deep learning at work

Objectives: 4.7

You see it in translation, medical images, driver assistance and speech. Training is slow, expensive and occasional. Inference is quick and constant. Pre-trained models save most of the work. Transfer learning takes one and trains it a bit more on your own data.

## Mission

```python file="mind/neuron.py" new
"""One neuron learns to predict storms, by correcting itself."""
import csv
import math


class Neuron:
    def __init__(self, inputs):
        self.weights, self.bias = [0.0] * inputs, 0.0

    def predict(self, x):
        total = sum(w * v for w, v in zip(self.weights, x)) + self.bias
        return 1 / (1 + math.exp(-total))

    def learn(self, x, truth, rate=0.5):
        """Nudge each weight in the direction that shrinks the error."""
        error = self.predict(x) - truth
        self.weights = [w - rate * error * v for w, v in zip(self.weights, x)]
        self.bias -= rate * error


def load():
    with open("data/training.csv", newline="", encoding="utf-8") as f:
        return [([float(r["wind_kmh"]), float(r["dust"])], int(r["storm_tomorrow"])) for r in csv.DictReader(f)]


def loss(neuron, data):
    """Average surprise. Lower is better."""
    return -sum(math.log(p if y else 1 - p) for p, y in ((neuron.predict(x), y) for x, y in data)) / len(data)


if __name__ == "__main__":
    data = load()
    neuron = Neuron(2)
    for epoch in range(201):
        if epoch in (0, 1, 10, 50, 200):
            print(f"epoch {epoch:3}: loss {loss(neuron, data):.3f} " + "#" * int(loss(neuron, data) * 50))
        for x, y in data:
            neuron.learn(x, y)
    print("weights (wind, dust):", [round(w, 1) for w in neuron.weights], "bias:", round(neuron.bias, 1))
    print(f"calm sol: {neuron.predict([0.1, 0.1]):.0%} storm, wild sol: {neuron.predict([0.95, 0.95]):.0%} storm")
```

```python file="mind/babble.py" new
"""The world's smallest language model: guess the next word from the last one."""
import random
from collections import defaultdict

TEXT = """the storm is coming . the rover is outside . the crew is safe inside the dome .
wren is watching the storm . the rover is coming home . the dome is warm . wren is awake ."""


def train(text):
    follows = defaultdict(list)
    words = text.split()
    for word, following in zip(words, words[1:]):
        follows[word].append(following)       # repeats make a word more likely
    return follows


def write(model, word, length=9, seed=4):
    rng = random.Random(seed)
    result = [word]
    while len(result) < length and word != ".":
        word = rng.choice(model[word])
        result.append(word)
    return " ".join(result)


if __name__ == "__main__":
    model = train(TEXT)
    print("after 'the':", {w: model["the"].count(w) for w in sorted(set(model["the"]))})
    for seed in (1, 4, 8):
        print("WREN:", write(model, "wren", seed=seed))
```

```console run
python -m mind.neuron && python -m mind.babble
```

```output
epoch   0: loss 0.693 ##################################
epoch   1: loss 0.699 ##################################
epoch  10: loss 0.353 #################
epoch  50: loss 0.310 ###############
epoch 200: loss 0.304 ###############
weights (wind, dust): [12.6, -4.0] bias: -6.6
calm sol: 0% storm, wild sol: 83% storm
after 'the': {'crew': 1, 'dome': 2, 'rover': 2, 'storm': 2}
WREN: wren is coming .
WREN: wren is safe inside the dome .
WREN: wren is safe inside the rover is coming .
```

## Pro tips

- Read WREN's sentences closely. One is fluent and could be false, and one is nonsense. She was never told what's true, only which word tends to follow which. That's a hallucination, in 25 lines.
- Look at the weights: dust came out negative, though dust and storms go together. Wind and dust rise together here, so the neuron let wind carry both. Don't read single weights as causes when inputs move together.
- An epoch is one pass through all the training data. If the loss stops falling, more epochs won't help.
- In `learn`, the update is error times input. That one line is what backpropagation repeats across millions of weights.
- Context, task, format, limits. That order works for people too.

## When it breaks

- `OverflowError: math range error`: the total got huge. Scale your inputs or lower the learning rate.
- `ValueError` from `math.log(0)`: the neuron became 100% sure and was wrong. Real libraries guard against it.
