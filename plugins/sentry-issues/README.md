# Sentry issues

Brings unresolved Sentry issues onto the board as tasks. Each issue is added once, with level, count, culprit and
a link in the notes, so an agent can pick it up.

Setup under Details → Settings: region, organization slug and an auth token with `event:read`. Fetch with
“Fetch Sentry issues” (Ctrl+K) or every few minutes.

Only sentry.io (and its EU/US hosts) for now; self-hosted Sentry needs its host in the manifest.

**Permissions:** creates tasks on the board; network only to sentry.io, de.sentry.io and us.sentry.io. The token is
stored in the system keyring.

The Sentry API part is ported from [orca-sentry-issues](https://github.com/Vladislav009/orca-sentry-issues) by
Vladislav009, MIT License (see `LICENSE-ORIGINAL`).
