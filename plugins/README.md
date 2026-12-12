# Official plugins

One folder per plugin. Each is listed in the catalog with a fixed commit.

| Plugin | What | Permissions |
|---|---|---|
| [daily-report](daily-report) | Finished today vs. still open, on command or every evening | reads tasks |
| [webhook-notify](webhook-notify) | Slack, Discord or ntfy message when an agent is done or asks | sees agents; Slack, Discord, ntfy.sh |
| [telegram](telegram) | Agent status on Telegram, answer from your phone | messages agents; api.telegram.org |
| [pomodoro](pomodoro) | Focus timer with its own panel and notifications | none |
| [notes](notes) | One note per workspace in the side panel; hand it to an agent or make a task | messages agents, creates tasks |
| [dev-toolbox](dev-toolbox) | JSON, Base64, JWT, URL, UUID, timestamps and hashes in the side panel | none |
| [sentry-issues](sentry-issues) | Unresolved Sentry issues as tasks on the board | creates tasks; sentry.io |
| [todoist](todoist) | Open Todoist tasks onto the board; optionally closes them there | creates tasks; api.todoist.com |
| [trello](trello) | Open Trello cards assigned to you onto the board | creates tasks; api.trello.com |
| [asana](asana) | Open Asana tasks onto the board; optionally completes them there | creates tasks; app.asana.com |
| [gitlab-issues](gitlab-issues) | Open GitLab issues assigned to you, from gitlab.com or your own server; optionally closes them | creates tasks; gitlab.com + your server |
| [jira-server](jira-server) | Open issues from your own Jira Server / Data Center onto the board | creates tasks; your server |
| [gitea-issues](gitea-issues) | Open issues from Gitea, Forgejo or Codeberg; optionally closes them | creates tasks; codeberg.org + your server |
| [mattermost](mattermost) | Message in your own Mattermost channel when an agent is done or asks | sees agents; your server |
| [clickup](clickup) | Open ClickUp tasks assigned to you onto the board | creates tasks; api.clickup.com |
| [notion-tasks](notion-tasks) | Open entries of a Notion database; optionally marks them done | creates tasks; api.notion.com |
| [pushover](pushover) | Push to your phone when an agent is done or asks | sees agents; api.pushover.net |
| [google-chat](google-chat) | Google Chat message when an agent is done or asks | sees agents; chat.googleapis.com |
| [standup](standup) | Standup text from the board, to the clipboard | reads tasks |
| [weekly-report](weekly-report) | Weekly report per workspace, to the clipboard | reads tasks |
| [dracula-theme](dracula-theme) | Dracula theme for app, terminals and editor | none (data only) |
| [nord-theme](nord-theme) | Nord theme | none (data only) |
| [catppuccin-theme](catppuccin-theme) | Catppuccin in four flavors (Latte, Frappé, Macchiato, Mocha) | none (data only) |
| [tokyo-night-theme](tokyo-night-theme) | Tokyo Night: Night, Storm, Light | none (data only) |
| [gruvbox-theme](gruvbox-theme) | Gruvbox dark and light | none (data only) |
| [solarized-theme](solarized-theme) | Solarized dark and light | none (data only) |
| [one-dark-theme](one-dark-theme) | One Dark and One Light | none (data only) |
| [rose-pine-theme](rose-pine-theme) | Rosé Pine, Moon, Dawn | none (data only) |
| [everforest-theme](everforest-theme) | Everforest dark and light | none (data only) |
| [kanagawa-theme](kanagawa-theme) | Kanagawa Wave, Dragon, Lotus | none (data only) |
| [github-theme](github-theme) | GitHub Dark and Light (Primer colors, unofficial) | none (data only) |

Ported plugins keep the original license as `LICENSE-ORIGINAL` and name the original author in their README.
