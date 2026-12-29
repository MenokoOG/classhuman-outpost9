---
kind: lesson
id: pcap-4
title: Build the machines
order: 4
section: Object-oriented programming
weight: 28.5%
---

## The big idea

Rovers have a battery. Drones have a battery and can fly. If you kept that in dictionaries, every function would need to know every detail. A class is a blueprint that keeps the data and the actions together. An object is one machine built from it.

This is the biggest part of the PCAP exam, so take it slowly. The picture to hold on to: class is the blueprint, object is the thing, method is something the thing can do.

## Trainer notes

Print blueprint cards and object cards. Trainees fill in object cards from one blueprint, then take turns calling methods on each other. For the MRO, line people up in the real order and pass `super()` down the line like a baton.

## What you need to know

### The ideas and the parts

Objectives: 4.1.1, 4.1.2

Encapsulation keeps data and code together behind a simple surface. Inheritance lets a class build on another. Polymorphism lets different classes answer the same call in their own way. Abstraction hides detail you don't need.

Inheritance is an "is a" link: a Rover is a Machine. Composition is a "has a" link: a Rover has a Battery. When you're unsure, prefer composition.

```python
class Battery:
    def __init__(self):
        self.level = 100

class Rover:                    # a class
    def __init__(self, name):
        self.name = name        # an attribute
        self.battery = Battery()  # composition

    def drive(self):            # a method
        self.battery.level -= 10

spirit = Rover("Spirit")        # an object, or instance
spirit.drive()
print(spirit.name, spirit.battery.level)
```

```output
Spirit 90
```

### Instance and class variables

Objectives: 4.2.1

An instance variable belongs to one object. A class variable is shared by all of them. Assigning through an instance makes a new instance variable that hides the shared one.

```python
class Drone:
    count = 0
    def __init__(self, name):
        self.name = name
        Drone.count += 1
a, b = Drone("A"), Drone("B")
print(Drone.count, a.count)
a.count = 99
print(a.count, b.count, a.__dict__)
```

```output
2 2
99 2 {'name': 'A', 'count': 99}
```

### Private names

Objectives: 4.2.2

One underscore means "internal, please don't". Two underscores trigger name mangling: `__code` in class `Safe` becomes `_Safe__code`. It prevents accidents. It isn't security.

```python
class Safe:
    def __init__(self):
        self.__code = 42
s = Safe()
print(hasattr(s, "__code"), s._Safe__code)
```

```output
False 42
```

### Methods and self

Objectives: 4.3.1

A method is a function inside a class. `self` is the object it was called on. Python passes it for you, so `r.move(3)` means `Rover.move(r, 3)`.

```python
class Rover:
    def __init__(self):
        self.x = 0
    def move(self, steps):
        self.x += steps
        return self
r = Rover()
r.move(3).move(2)
Rover.move(r, 5)
print(r.x)
```

```output
10
```

### Looking inside objects

Objectives: 4.4.1, 4.4.2

`hasattr`, `getattr` and `setattr` work with names as strings. `__dict__` holds an object's own attributes. `__name__`, `__module__` and `__bases__` belong to classes. `__name__` doesn't exist on the instance.

```python
class Machine: pass
class Rover(Machine): pass
r = Rover()
setattr(r, "speed", 5)
print(getattr(r, "speed"), getattr(r, "fuel", "none"), r.__dict__)
print(Rover.__name__, type(r).__name__, Rover.__bases__, Rover.__module__)
```

```output
5 none {'speed': 5}
Rover Rover (<class '__main__.Machine'>,) __main__
```

### Inheritance and super

Objectives: 4.5.1

A subclass gets everything from its parent. Define a method again to override it. `super()` calls the parent's version, so you add to it without copying it.

```python
class Machine:
    def __init__(self, name):
        self.name = name
    def report(self):
        return f"{self.name} ready"
class Drone(Machine):
    def __init__(self, name, height):
        super().__init__(name)
        self.height = height
    def report(self):
        return super().report() + f" at {self.height} m"
print(Drone("Hawk", 30).report())
```

```output
Hawk ready at 30 m
```

### Multiple inheritance and the MRO

Objectives: 4.5.2

A class can have several parents. When a name is in more than one, Python follows the method resolution order (MRO): the class itself, then parents left to right, and a shared grandparent only after all its children. That solves the diamond.

```python
class A:
    def hi(self): return "A"
class B(A):
    def hi(self): return "B" + super().hi()
class C(A):
    def hi(self): return "C" + super().hi()
class D(B, C): pass
print(D().hi(), [k.__name__ for k in D.__mro__])
```

```output
BCA ['D', 'B', 'C', 'A', 'object']
```

Notice that `super()` in B went to C, not to A. It means "next in the MRO".

### Type and identity checks

Objectives: 4.5.3

`isinstance(obj, Class)` accepts subclasses. `issubclass` compares two classes. `is` asks whether two names are the same object. `==` asks whether the values are equal.

```python
class Machine: pass
class Rover(Machine): pass
r = Rover()
print(isinstance(r, Machine), type(r) == Machine, issubclass(Rover, Machine))
a, b = [1], [1]
print(a == b, a is b, None is None)
```

```output
True False True
True False True
```

### Safe initialization

Objectives: 4.6.1, 4.6.2

`__init__` prepares a new object and must return `None`. If a subclass writes its own `__init__`, the parent's doesn't run unless you call it. Use defaults for flexible setup, and check values early so a bad object never exists.

```python
class Tank:
    def __init__(self, size, tags=None):
        if size <= 0:
            raise ValueError("size must be positive")
        self.size = size
        self.tags = [] if tags is None else list(tags)
print(Tank(50).tags, Tank(5, ["O2"]).tags)
try:
    Tank(-1)
except ValueError as error:
    print(error)
```

```output
[] ['O2']
size must be positive
```

## Mission

```python file="outpost/machines.py" new
"""Every machine at Outpost 9."""


class Machine:
    """Anything with a battery and a name."""

    built = 0

    def __init__(self, name, battery=100):
        if not 0 <= battery <= 100:
            raise ValueError("battery must be 0 to 100")
        self.name = name
        self._battery = battery
        Machine.built += 1

    def use(self, amount):
        """Spend power. Return False if there isn't enough."""
        if amount > self._battery:
            return False
        self._battery -= amount
        return True

    def work(self):
        return f"{self.name} hums quietly"

    def __str__(self):
        return f"{type(self).__name__} {self.name} [{self._battery}%]"


class SolarMixin:
    """Adds sunlight charging to any machine."""

    def charge(self, sun_hours):
        self._battery = min(100, self._battery + sun_hours * 8)


class Rover(SolarMixin, Machine):
    def __init__(self, name, battery=100):
        super().__init__(name, battery)
        self.samples = []            # each rover needs its own list

    def work(self):
        if not self.use(15):
            return f"{self.name} is too low on power"
        self.samples.append(f"rock-{len(self.samples) + 1}")
        return f"{self.name} dug up {self.samples[-1]}"


class Drone(Machine):
    def work(self):
        if not self.use(30):
            return f"{self.name} stays on the pad"
        return f"{self.name} mapped the crater"


class Fleet:
    """Composition: a fleet has machines."""

    def __init__(self, *machines):
        self.machines = list(machines)

    def shift(self):
        return [machine.work() for machine in self.machines]


if __name__ == "__main__":
    fleet = Fleet(Rover("Pebble", 40), Drone("Kestrel", 50), Machine("Pump"))
    for n in (1, 2):
        print(f"shift {n}:", *fleet.shift(), sep="\n  ")
    fleet.machines[0].charge(sun_hours=6)
    for machine in fleet.machines:
        print(machine)
    print("Machines built:", Machine.built)
    print("MRO:", [c.__name__ for c in Rover.__mro__])
```

```console run
python -m outpost.machines
```

```output
shift 1:
  Pebble dug up rock-1
  Kestrel mapped the crater
  Pump hums quietly
shift 2:
  Pebble dug up rock-2
  Kestrel stays on the pad
  Pump hums quietly
Rover Pebble [58%]
Drone Kestrel [20%]
Machine Pump [100%]
Machines built: 3
MRO: ['Rover', 'SolarMixin', 'Machine', 'object']
```

## Pro tips

- Look at `Fleet.shift`. It never asks what kind of machine it has. Adding a submarine needs zero changes there. That's what polymorphism buys you.
- For MRO questions, write the list: the class, then parents left to right, then move any shared grandparent to the end.
- A list as a class variable is shared by every object. If each object needs its own, create it in `__init__`.
- Print `obj.__dict__` whenever attribute behavior confuses you. It shows what the object really owns.

## When it breaks

- `TypeError: move() takes 1 positional argument but 2 were given`: you forgot `self`.
- `AttributeError` for something the parent sets: your `__init__` didn't call `super().__init__()`.
- `TypeError: Cannot create a consistent method resolution order`: you listed a parent before its own child.
