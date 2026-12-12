# Mattermost

A message in your own Mattermost channel when an agent is done or asks something.

Setup: in Mattermost, Integrations → Incoming webhooks → add one. In OpenCognit, Details → Settings → enter the
server address (you confirm it once) and the webhook key (the part after `/hooks/`, or paste the whole URL).
“Mattermost: send test message” (Ctrl+K) checks it.

**Permissions:** sees when agents finish or ask; connects only to the server address you enter and confirm.
