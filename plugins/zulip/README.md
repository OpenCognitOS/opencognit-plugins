# Zulip

A message in a Zulip stream when an agent is done or asks something; zulipchat.com or your own server.

Setup: In Zulip, Settings → Personal → Bots → Add a new bot of type “Incoming webhook”, copy its email and API key, and subscribe it to your stream. In OpenCognit, Details → Settings → enter the address (you confirm it once), the bot email, the key, the stream and a topic.
“Zulip: send test message” (Ctrl+K) checks it.

**Permissions:** sees when agents finish or ask; connects only to the Zulip address you enter and confirm.
