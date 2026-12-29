---
kind: quiz
id: pcpp2-6-check
lesson: pcpp2-6
---

## pcpp2-6-q1

Which is right for storing passwords?

- [x] Argon2 with a salt
- [ ] SHA-256
- [ ] Fernet encryption
- [ ] Base64

Why: It's deliberately slow and salted, so guessing is expensive.

## pcpp2-6-q2

Why use `hmac.compare_digest`?

- [x] Its timing doesn't reveal how much of the secret matched
- [ ] It's faster than `==`
- [ ] It encrypts both values
- [ ] It ignores capital letters

Why: Timing differences can leak a secret one character at a time.

## pcpp2-6-q3

What does `pip-audit` check?

- [x] Known vulnerabilities in installed packages
- [ ] Risky patterns in your own code
- [ ] Code style
- [ ] Unused imports

Why: Bandit checks your own code.

## pcpp2-6-q4

Which call is unsafe with data from a stranger?

- [x] `pickle.loads(data)`
- [ ] `json.loads(data)`
- [ ] `int(data)`
- [ ] `data.decode()`

Why: Loading a pickle can run any code.

## pcpp2-6-q5

You need to read the data again later but hide it on disk. What do you use?

- [x] Encryption, for example Fernet
- [ ] A password hash
- [ ] A signature
- [ ] Base64

Why: Hashes can't be reversed, signatures don't hide, and Base64 isn't secret.

## pcpp2-6-q6

Which module should create session tokens?

- [x] `secrets`
- [ ] `random`
- [ ] `uuid.uuid1`
- [ ] `time`

Why: `random` can be predicted from its earlier output.
