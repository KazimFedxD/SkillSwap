# SkillSwap data snapshot

Runtime data captured from the live deployment on the teardown date, so the demo
state (skills, categories, exchanges, favours, reviews and the user records with
their ratings and reputation) survives after the temporary hosting is removed.

## What was sanitised

The live data carried working credentials, so they were removed before this
snapshot was written:

- `refreshToken` and `refreshTokenExpiryTime` are null on every user. These were
  live session tokens and must never be committed.
- `passwordHash` was rotated to a fresh random password for every account. The
  password is stored locally in `~/.config/skillswap/demo-credentials.txt`
  (mode 600) and is deliberately not in this repository.

Everything else - ids, usernames, bios, ratings, reputation, favour points and
all exchange / favour / review records - is copied verbatim, so the id
relationships between the files still line up.

## Restoring the snapshot

```bash
cp backend/Data/Seed/*.json backend/Data/Data/
```

`backend/Data/Data/` is gitignored in this repo; it is the app's live data
directory. Copying the seed back in restores the captured demo state. The
seeded accounts log in with the password from the local credentials file.
