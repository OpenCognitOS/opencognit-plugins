# Webhook notify

Posts a message when an agent is done or asks something.

Supported addresses:

| Service | Address |
|---|---|
| Slack | `https://hooks.slack.com/services/…` (Incoming Webhook) |
| Discord | `https://discord.com/api/webhooks/…` |
| ntfy | `https://ntfy.sh/<your-topic>` — push to your phone with the ntfy app |

Set the address under Details → Settings; it is stored in the system keyring. “Webhook: send test message” in
the command palette checks it.

**Permissions:** sees which agents run and when they finish; network only to the four hosts above. The message
contains the agent's name and, for questions, the question text. Nothing else leaves the computer.
