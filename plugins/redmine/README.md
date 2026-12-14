# Redmine

Brings the open Redmine issues assigned to you onto the board; optionally closes them when done.

Setup: In Redmine, an admin enables Administration → Settings → API → REST web service. Then My account → API access key → Show. In OpenCognit, Details → Settings → enter the server address (you confirm it once) and the key. “Close it there” sets the status ID you name (5 = Closed by default).
“Redmine: fetch” (Ctrl+K) brings new items; “Check every … minutes” does it on its own.

**Permissions:** writes tasks to the board; connects only to the Redmine address you enter and confirm.
