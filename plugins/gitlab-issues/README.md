# GitLab issues

Brings the open gitlab.com issues assigned to you onto the board; optionally closes them when done.

- **Fetch:** “GitLab issues: fetch” in the command palette (Ctrl+K), or every few minutes (Details → Settings).
- Each item becomes one task, once; title, notes and a link back.
- **Close there when done** (optional): when the task is done on the board, it is closed in GitLab issues too.

Setup under Details → Settings; tokens are stored in the system keyring.

**Permissions:** creates tasks on the board, and sees when they are done; network only to gitlab.com (GitLab REST API v4).
