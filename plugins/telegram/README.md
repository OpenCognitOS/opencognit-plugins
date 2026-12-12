# Telegram

Your agents on Telegram: a message when one is done or asks something, and answers from your phone.

## Setup

1. In Telegram, write to **@BotFather**: `/newbot`, pick a name, copy the token.
2. OpenCognit → Plugins → Telegram → Details → Settings: paste the token, save.
3. Write `/start` to your new bot. It answers with your Telegram ID (and OpenCognit shows it too).
4. Enter that ID under “Allowed Telegram user IDs”, save.

## In Telegram

| | |
|---|---|
| `/agents` | open agents with their state |
| `/use 2` | your messages go to agent 2 |
| `/status` | same as `/agents` |
| reply to a notification | goes to exactly that agent |
| plain message | goes to the picked agent |

Messages to agents pass OpenCognit's guardrails like typed input. Anyone not on the allowlist only gets their
own ID back. Polling runs on your computer; no public address, no server.

**Permissions:** sees agents and can send them messages; network only to api.telegram.org. The bot token is
stored in the system keyring. Agent names, the text of questions and your replies go through Telegram.

Built after [orca-telegram-bridge](https://github.com/HenryMa96/orca-telegram-bridge) by HenryMa96, MIT License
(see `LICENSE-ORIGINAL`).
