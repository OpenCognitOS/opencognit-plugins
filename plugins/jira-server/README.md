# Jira Server

“Jira Server: fetch” (Ctrl+K) brings the open issues assigned to you from your own **Jira Server or Data Center**
onto the board, each once. Optional JQL filter and automatic checks every few minutes.

Setup: Details → Settings → enter your Jira address (you confirm it once) and a personal access token
(Jira → Profile → Personal Access Tokens). For Jira Cloud, use the Jira import built into OpenCognit.

**Permissions:** creates tasks; connects only to the server address you enter and confirm. The token is stored
encrypted in the system keyring.
