# OpenCognit Plugins

Official plugins for [OpenCognit](https://opencognit.com), the API reference and a template to build your own.

OpenCognit plugins run **isolated**: each one in its own sandboxed process without Node, without free network
access and without file access. A plugin only gets the permissions listed in its manifest **and** confirmed by
the user when installing. Messages to agents still pass the guardrails.

> Status: alpha. The API can still change.

## Contents

| Folder | What |
|---|---|
| [`docs/api.md`](docs/api.md) | Manifest, permissions, the `opencognit` API, events, limits |
| [`types/opencognit.d.ts`](types/opencognit.d.ts) | Types for editor autocompletion |
| [`template/hello-world`](template/hello-world) | Smallest working plugin, copy it to start |
| [`plugins/`](plugins) | Official plugins by OpenCognit |

## Try a plugin locally

1. Copy `template/hello-world` somewhere.
2. In OpenCognit: **Plugins → Add plugin → From folder** and pick the folder.
3. The plugin runs in developer mode and reloads on every change. Its log is under **Details**.

## Get listed in the catalog

The catalog lives in [`opencognit-plugin-catalog`](https://github.com/OpenCognitOS/opencognit-plugin-catalog).
Open a pull request there with one entry pointing to your public repo and a fixed commit. We review it and sign
the catalog; only signed entries show as reviewed in the app.

## License

MIT for everything in this repository. OpenCognit itself is not covered by this license.
