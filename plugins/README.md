# Official plugins

One folder per plugin. Each is listed in the catalog with a fixed commit.

| Plugin | What | Permissions |
|---|---|---|
| [daily-report](daily-report) | Finished today vs. still open, on command or every evening | reads tasks |
| [webhook-notify](webhook-notify) | Slack, Discord or ntfy message when an agent is done or asks | sees agents; Slack, Discord, ntfy.sh |
| [telegram](telegram) | Agent status on Telegram, answer from your phone | messages agents; api.telegram.org |
| [pomodoro](pomodoro) | Focus timer with notifications | none |
| [sentry-issues](sentry-issues) | Unresolved Sentry issues as tasks on the board | creates tasks; sentry.io |

Ported plugins keep the original license as `LICENSE-ORIGINAL` and name the original author in their README.
