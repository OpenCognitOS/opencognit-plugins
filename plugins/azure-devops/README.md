# Azure DevOps Boards

Brings the Azure DevOps work items assigned to you onto the board; optionally closes them when done.

Setup: In Azure DevOps, User settings → Personal access tokens → New token with Work Items: Read (Read & write if it should close items). In OpenCognit, Details → Settings → organization, project and token. “Close it there” sets the state you name (Done, Closed or Resolved, depending on your process).
“Azure DevOps Boards: fetch” (Ctrl+K) brings new items; “Check every … minutes” does it on its own.

**Permissions:** writes tasks to the board; connects only to dev.azure.com.
