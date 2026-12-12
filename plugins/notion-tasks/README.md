# Notion tasks

Brings open entries of a Notion database onto the board; optionally marks them done there.

- **Fetch:** “Notion tasks: fetch” in the command palette (Ctrl+K), or every few minutes (Details → Settings).
- Each item becomes one task, once; title, notes and a link back.
- **Close there when done** (optional): when the task is done on the board, it is closed in Notion tasks too.

Setup under Details → Settings; tokens are stored in the system keyring.

**Permissions:** creates tasks on the board, and sees when they are done; network only to api.notion.com (Notion API (version 2025-09-03, data sources)).
