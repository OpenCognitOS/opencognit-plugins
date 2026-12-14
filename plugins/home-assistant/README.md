# Home Assistant

Triggers a Home Assistant automation when an agent is done or asks something: flash a lamp, play a sound, anything.

Setup: In Home Assistant, create an automation with the trigger “Webhook” and copy its ID. In the actions use `{{ trigger.json.event }}` (`done`, `question` or `test`), `{{ trigger.json.agent }}` and `{{ trigger.json.text }}`, e.g. flash a lamp on `question`. In OpenCognit, Details → Settings → enter the address (in your home network e.g. `http://homeassistant.local:8123`, you confirm it once) and the webhook ID.
“Home Assistant: send test message” (Ctrl+K) checks it.

**Permissions:** sees when agents finish or ask; connects only to the Home Assistant address you enter and confirm.
