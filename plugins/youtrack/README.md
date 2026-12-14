# YouTrack

Brings your unresolved YouTrack issues onto the board; optionally resolves them when done. YouTrack Cloud or your own server.

Setup: In YouTrack, Profile → Account Security → New token (scope YouTrack). In OpenCognit, Details → Settings → enter the address (e.g. `example.youtrack.cloud`, you confirm it once) and the token. The default query is `for: me #Unresolved`; “Close it there” sets the state to Fixed.
“YouTrack: fetch” (Ctrl+K) brings new items; “Check every … minutes” does it on its own.

**Permissions:** writes tasks to the board; connects only to the YouTrack address you enter and confirm.
