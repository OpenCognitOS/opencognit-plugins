# Microsoft Teams

A message in a Teams channel when an agent is done or asks something, through a Workflows webhook.

Setup: In Teams, open the channel → ⋯ → Workflows → “Post to a channel when a webhook request is received”, finish the steps and copy the URL. In OpenCognit, Details → Settings → enter the server part of the URL (e.g. `prod-12.westeurope.logic.azure.com`, you confirm it once) and paste the full URL.
“Microsoft Teams: send test message” (Ctrl+K) checks it.

**Permissions:** sees when agents finish or ask; connects only to the webhook server you enter and confirm.
