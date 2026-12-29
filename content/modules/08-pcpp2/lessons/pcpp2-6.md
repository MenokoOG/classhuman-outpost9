---
kind: lesson
id: pcpp2-6
title: Guard the vault
order: 6
section: Operational security
weight: 10%
---

## The big idea

The base is on a network now, so assume somebody is trying the doors. You don't need to be a codebreaker. You need to know the handful of mistakes that let attackers in, and to use tools that experts already built.

The golden rule: never invent your own cryptography.

## Trainer notes

Red team, blue team. Give red the `danger.py` file and five minutes to describe an attack in words. Blue writes the fix. Then swap with a SQL example. Keep it to code you own, and say so out loud: testing systems without permission is a crime.

## What you need to know

### Two famous holes

Objectives: 6.1

Unpickling untrusted data runs the attacker's code, because a pickle can name any function to call. Use JSON for outside data. SQL glued together from user text lets them rewrite your query. Use parameters. The same idea applies to `eval`, `exec`, `yaml.load` without a safe loader, and `shell=True`.

```python
import pickle
class Trap:
    def __reduce__(self): return (print, ("your computer just ran my code",))
pickle.loads(pickle.dumps(Trap()))
```

```output
your computer just ran my code
```

### Passwords, tokens and keys

Objectives: 6.2

Never store passwords. Store a slow, salted hash made by Argon2 (`argon2-cffi`) or bcrypt. A fast hash such as SHA-256 lets attackers try billions of guesses. The salt makes equal passwords look different.

Compare secrets with `hmac.compare_digest`, which takes the same time wherever they differ. Plain `==` can leak how much matched. Create tokens with `secrets`, not `random`. For encryption, `cryptography`'s Fernet is a safe ready-made recipe. The low-level "hazmat" parts are for specialists.

```python
import hashlib, hmac, secrets
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError
from cryptography.fernet import Fernet
ph = PasswordHasher()
a, b = ph.hash("red-planet"), ph.hash("red-planet")
print(a[:9], "same text, different hash:", a != b, ph.verify(a, "red-planet"))
try: ph.verify(a, "guess")
except VerifyMismatchError: print("wrong password")
print(hmac.compare_digest("token-1", "token-2"), len(secrets.token_urlsafe(32)))
box = Fernet(Fernet.generate_key())
print(box.decrypt(box.encrypt(b"launch at dawn")))
```

```output
$argon2id same text, different hash: True True
wrong password
False 43
b'launch at dawn'
```

### Scanning

Objectives: 6.3

`bandit -r outpost` looks for risky code patterns. `pip-audit` compares your installed packages, including the ones your packages pulled in, with known vulnerabilities (CVEs). Run both in CI. Pin and hash dependencies, and check the spelling of new names, because typosquatting is real.

## Mission

```python file="outpost/vault.py" new
"""Crew logins done properly: slow hashes, signed badges, no clever tricks."""
import base64
import hashlib
import hmac
import json
import secrets
import time

from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError


class Vault:
    def __init__(self, key: bytes | None = None) -> None:
        self._hasher = PasswordHasher()
        self._key = key or secrets.token_bytes(32)
        self._crew: dict[str, str] = {}
        # Checked for unknown names, so replies take the same time either way.
        self._decoy = self._hasher.hash(secrets.token_hex(16))

    def enroll(self, name: str, password: str) -> None:
        if len(password) < 12:
            raise ValueError("use at least 12 characters")
        self._crew[name] = self._hasher.hash(password)

    def login(self, name: str, password: str, minutes: int = 30) -> str | None:
        """Return a signed badge, or None. Never say which part was wrong."""
        try:
            self._hasher.verify(self._crew.get(name, self._decoy), password)
        except VerifyMismatchError:
            return None
        body = json.dumps({"name": name, "until": int(time.time()) + minutes * 60}).encode()
        text = base64.urlsafe_b64encode(body).decode()
        return f"{text}.{self._sign(text)}"

    def check(self, badge: str) -> str | None:
        """Return the crew name if the badge is genuine and still valid."""
        text, _, signature = badge.partition(".")
        if not hmac.compare_digest(signature, self._sign(text)):
            return None
        claims = json.loads(base64.urlsafe_b64decode(text))  # safe: we signed it
        return claims["name"] if claims["until"] > time.time() else None

    def _sign(self, text: str) -> str:
        return hmac.new(self._key, text.encode(), hashlib.sha256).hexdigest()


if __name__ == "__main__":
    vault = Vault()
    vault.enroll("amara", "olympus-mons-26km")
    print("wrong password:", vault.login("amara", "password123"))
    print("unknown person:", vault.login("nobody", "olympus-mons-26km"))
    badge = vault.login("amara", "olympus-mons-26km") or ""
    print("real badge:", vault.check(badge))
    text, _, signature = badge.partition(".")
    forged = base64.urlsafe_b64encode(b'{"name": "commander", "until": 9999999999}').decode()
    print("forged badge:", vault.check(f"{forged}.{signature}"))
    old = vault.login("amara", "olympus-mons-26km", minutes=-1) or ""
    print("expired badge:", vault.check(old))
```

```python file="messy/danger.py" new
import pickle
import subprocess


def restore(data, name):
    subprocess.run("restore " + name, shell=True)
    return pickle.loads(data)
```

```console run
python -m pip install argon2-cffi ; python -m outpost.vault
```

```output
wrong password: None
unknown person: None
real badge: amara
forged badge: None
expired badge: None
```

```console run
python -m pip install bandit pip-audit ; bandit -r messy ; pip-audit
```

```output
1: B403 LOW Consider possible security implications associated with pickle module.
2: B404 LOW Consider possible security implications associated with the subprocess module.
6: B602 HIGH subprocess call with shell=True identified, security issue.
7: B301 MEDIUM Pickle and modules that wrap it can be unsafe when used to deserialize untrusted data, possible
```

## Pro tips

- Hashing is one-way, for passwords. Encryption is two-way, for data you need back. Signing proves who made it and that nobody changed it. Know which one you need.
- "Wrong name or password" is the right message. "No such user" gives attackers a list of who exists.
- In real projects use a maintained login library or service. Building this one is for understanding.
- Fix order for scan results: reachable from outside first, then severity.

## When it breaks

- Secrets in Git history. Deleting the line isn't enough, so replace the secret.
- `random` for tokens. It's predictable. Use `secrets`.
