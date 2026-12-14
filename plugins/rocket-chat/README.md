# Rocket.Chat

A message in your own Rocket.Chat channel when an agent is done or asks something.

Setup: In Rocket.Chat, Administration → Integrations → New → Incoming, choose a channel, save and copy the webhook URL. In OpenCognit, Details → Settings → enter the server address (you confirm it once) and the key (the part after `/hooks/`, or paste the whole URL).
“Rocket.Chat: send test message” (Ctrl+K) checks it.

**Permissions:** sees when agents finish or ask; connects only to the server address you enter and confirm.
