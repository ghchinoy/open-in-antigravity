# @ghchinoy/open-in-antigravity

[![CI](https://github.com/ghchinoy/open-in-antigravity/actions/workflows/ci.yml/badge.svg)](https://github.com/ghchinoy/open-in-antigravity/actions/workflows/ci.yml)
[![npm version](https://img.shields.io/npm/v/@ghchinoy/open-in-antigravity)](https://www.npmjs.com/package/@ghchinoy/open-in-antigravity)
[![License: MIT](https://img.shields.io/npm/l/@ghchinoy/open-in-antigravity)](LICENSE)
[![Open in Antigravity](https://img.shields.io/badge/Open%20in-Antigravity-4f46e5)](https://ghchinoy.github.io/open-in-antigravity/?prompt=Clone+this+repository+and+summarize+how+%3Copen-in-antigravity%3E+works&context=https%3A%2F%2Fgithub.com%2Fghchinoy%2Fopen-in-antigravity)

An isolated [Lit 3](https://lit.dev) Web Component (`<open-in-antigravity>`) for deep-linking pre-filled prompts, Marketplace plugins, and skills directly into **Google Antigravity** from static blogs, documentation sites, and web apps.

Read the design background and see live examples in the companion post: [Open in Antigravity Web Component](https://ghc.wtf/writing/open-in-antigravity-web-component/).

> [!NOTE]
> **Disclaimer:** This is an independent, community-maintained project. It is not affiliated with, endorsed by, or an official project of Google.

## Table of Contents

- [Installation](#installation)
- [Usage](#usage)
- [Using in GitHub READMEs](#using-in-github-readmes)
- [Features](#features)
- [Configuration](#configuration)
- [Local Development](#local-development)
- [Publishing](#publishing)
- [Troubleshooting](#troubleshooting)
- [Contributing](#contributing)
- [License](#license)

## Installation

Install from npm:

```bash
npm install @ghchinoy/open-in-antigravity
```

Or load directly via CDN with zero build step:

```html
<script type="module" src="https://esm.sh/@ghchinoy/open-in-antigravity"></script>
```

## Usage

Import the component once in your app entry point (skip this if using the CDN `<script>` tag):

```ts
import '@ghchinoy/open-in-antigravity';
```

Then render `<open-in-antigravity>` with your prompt text in the default slot:

```html
<open-in-antigravity
  heading="Try in Antigravity"
  label="Open in Antigravity"
  context-url="https://github.com/ghchinoy/open-in-antigravity"
  confirm
>
  Clone the repository and run the verification script on my machine.
</open-in-antigravity>
```

This renders a self-contained prompt card with a Desktop/Web split launcher (`antigravity://chat?prompt=...` and `https://antigravity.google.com/remote?q=...`), an inline confirmation step (`confirm`), a **Copy prompt** button, 1.5s desktop launch-failure detection, and a fallback drawer with an `agy` CLI command.

### Marketplace Plugin

Link directly to an Antigravity Marketplace plugin:

```html
<open-in-antigravity
  mode="plugin"
  plugin="chrome-devtools-plugin"
  label="Open Chrome DevTools Plugin"
></open-in-antigravity>
```

For partner marketplace plugins, add `marketplace="antigravity-plugins-partners"`.

### Compact Inline Button

Use `variant="button"` for an inline trigger without the surrounding card:

```html
<open-in-antigravity
  variant="button"
  label="Open in Antigravity"
  prompt="Summarize the architecture of this project."
></open-in-antigravity>
```

### Custom Deep Link

Override the generated URI with an explicit `href`:

```html
<open-in-antigravity
  mode="custom"
  href="antigravity://customizations/marketplaces"
  label="Browse Marketplaces"
></open-in-antigravity>
```

## Using in GitHub READMEs

GitHub's Markdown sanitizer strips `<script>` tags, custom elements, and `antigravity://` links, but it allows standard `https://` badges. You can still offer a 1-click **Open in Antigravity** badge in any GitHub `README.md` by linking to the reusable launcher hosted by this repo ([docs/index.html](docs/index.html))—or by self-hosting your own copy on GitHub Pages:

### Option A: Use the hosted launcher directly

Drop a [Shields.io](https://shields.io/) badge into your `README.md` pointing at `https://ghchinoy.github.io/open-in-antigravity/` with `?prompt=`, `?context=`, `?plugin=`, `?surface=app|web`, or `?prompt_path=chat|open` query parameters:

```markdown
[![Open in Antigravity](https://img.shields.io/badge/Open%20in-Antigravity-4f46e5)](https://ghchinoy.github.io/open-in-antigravity/?prompt=Clone+this+repo+and+summarize+the+architecture&context=https%3A%2F%2Fgithub.com%2Fyour-org%2Fyour-repo)
```

### Option B: Self-host a ~20-line launcher on GitHub Pages

1. Add `docs/open-in-antigravity.html` to your repo and enable **GitHub Pages**:

   ```html
   <!doctype html>
   <meta charset="utf-8" />
   <meta name="viewport" content="width=device-width, initial-scale=1" />
   <title>Open in Antigravity</title>
   <script type="module" src="https://esm.sh/@ghchinoy/open-in-antigravity"></script>
   <main style="max-width: 680px; margin: 3rem auto; padding: 0 1rem;">
     <open-in-antigravity id="launcher" confirm></open-in-antigravity>
   </main>
   <script>
     const q = new URLSearchParams(location.search);
     const el = document.getElementById('launcher');
     if (q.get('plugin')) {
       el.setAttribute('mode', 'plugin');
       el.setAttribute('plugin', q.get('plugin'));
       if (q.get('marketplace')) el.setAttribute('marketplace', q.get('marketplace'));
     } else if (q.get('prompt')) {
       el.setAttribute('prompt', q.get('prompt'));
     }
     if (q.get('context')) el.setAttribute('context-url', q.get('context'));
     if (q.get('heading')) el.setAttribute('heading', q.get('heading'));
   </script>
   ```

   > **Tip:** Always keep `confirm` enabled on query-parameterized launchers so visitors can inspect the exact `antigravity://` URI before launching.

2. Link to it from your `README.md` with a [Shields.io](https://shields.io/) badge:

   ```markdown
   [![Open in Antigravity](https://img.shields.io/badge/Open%20in-Antigravity-4f46e5)](https://your-org.github.io/your-repo/open-in-antigravity.html?prompt=Clone+this+repo+and+summarize+the+architecture&context=https%3A%2F%2Fgithub.com%2Fyour-org%2Fyour-repo)
   ```

Visitors who click the badge land on the `<open-in-antigravity>` card with the pre-filled prompt, inline URI confirmation gate, one-click **Copy prompt**, and the `agy` CLI fallback drawer.

## Features

- **Zero-backend handoff (Desktop + Web):** Launches prompts into the desktop app (`antigravity://chat?prompt=...` or `antigravity://open?prompt=...`) or the Antigravity Web app (`https://antigravity.google.com/remote?q=...`), plus Marketplace plugins (`antigravity://plugin/<name>`).
- **Split menu with device-aware defaults & cross-card sync:** Prompt cards render a split menu to switch between **Antigravity app** and **Web app** (plus **Download Antigravity**). Automatically defaults to **Web app** on touch/mobile (`pointer: coarse`), saves the preference per device class in `localStorage`, and syncs every `surface="auto"` card on the page.
- **Active 1.5s launch-failure detection:** Watches `blur`, `pagehide`, and `visibilitychange` after launching a desktop URI. If the app doesn't take focus within 1.5s, surfaces an accessible `Didn't open? · Open in Web · Retry` status bar, morphs the CTA to **Download Antigravity** (auto-resetting after 8s), and opens the CLI fallback drawer in card mode.
- **Real `<a href>` link semantics:** Supports native right-click copy, hover URL previews, and Cmd/Ctrl/middle-click behavior.
- **Optional confirmation gate (`confirm`):** Shows the exact deep-link or Web URI inline before launching.
- **Graceful fallback for non-users:** Includes one-click **Copy prompt**, an expandable **CLI / Not installed?** drawer with a copyable `agy` command, a Web app link, and a download link.
- **OS URI length guard:** Automatically detects encoded `antigravity://` URIs exceeding 2,048 characters and falls back to clipboard copy, CLI, or switching to the Web app.
- **Shadow DOM + CSS token theming:** Inherits light/dark colors from `--ag-*`, standard site tokens (`--bg-sidebar`, `--text-main`, `--brand-primary`), or [`@ghchinoy/lustrous-lit`](https://www.npmjs.com/package/@ghchinoy/lustrous-lit) (`--lustrous-*`).

## Configuration

### Attributes

| Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `mode` | `"prompt" \| "plugin" \| "custom"` | `"prompt"` | Deep-link mode (`antigravity://chat?prompt=...`, `antigravity://plugin/...`, or explicit `href`). |
| `variant` | `"card" \| "button"` | `"card"` | Full editorial prompt card or compact inline button. |
| `surface` | `"auto" \| "app" \| "web"` | `"auto"` | Target launch surface in `prompt` mode (`auto` picks Desktop on desktop, Web on coarse-pointer/mobile, and syncs via `localStorage`). |
| `no-web` | `boolean` | `false` | Disables the Web app split menu and renders a single desktop-only CTA. |
| `prompt-path` | `"chat" \| "open"` | `"chat"` | Desktop URI path for `prompt` mode (`"chat"` focuses the prompt in the foreground window; `"open"` matches `antigravity.google` docs). |
| `label` | `string` | `"Open in Antigravity"` | Primary CTA label when launching the desktop app. |
| `web-label` | `string` | `"Open in Web"` | Primary CTA label when launching the Antigravity Web app. |
| `heading` | `string` | `"Try in Antigravity"` | Header label for `card` variant (defaults to `"Antigravity Plugin"` when `mode="plugin"`). |
| `prompt` | `string` | `""` | Prompt text (if omitted, reads trimmed text content of the default slot). |
| `context-url` | `string` | `""` | Optional public repo/doc URL displayed in the header and appended to the prompt. |
| `plugin` | `string` | `""` | Plugin slug when `mode="plugin"`. |
| `marketplace` | `string` | `""` | Optional marketplace ID (e.g., `antigravity-plugins-partners`). |
| `href` | `string` | `""` | Explicit `antigravity://` URI override. |
| `cli-fallback` | `string` | `""` | Custom `agy ...` CLI command for the fallback drawer. |
| `confirm` | `boolean` | `false` | Displays an inline confirmation step with the exact URI before launching. |

### Custom Events

All events bubble and cross Shadow DOM (`bubbles: true`, `composed: true`):

| Event | Detail | When Fired |
| :--- | :--- | :--- |
| `oia-surface-change` | `{ surface: "app" \| "web" }` | User switches launch surface in the split menu. |
| `oia-launch-opened` | `{ uri: string }` | Desktop protocol launch succeeded (window blurred or hid within 1.5s). |
| `oia-launch-fallback` | `{ uri: string }` | Desktop app did not take focus within 1.5s; fallback UI activated. |

### CSS Custom Properties

All styles are encapsulated in Shadow DOM and fall back cleanly to light/dark defaults. Override any of the following tokens on `:root` or `open-in-antigravity`:

| Token | Purpose |
| :--- | :--- |
| `--ag-bg` | Card background |
| `--ag-code-bg` | Prompt box and secondary button background |
| `--ag-fg` | Primary text color |
| `--ag-muted` | Header, context link, and helper text color |
| `--ag-border` | Card and button border color |
| `--ag-accent` | Primary CTA button and link accent color |
| `--ag-radius` | Card border radius |

## Local Development

**Prerequisites:** [Node.js](https://nodejs.org/) `>= 22.23.4` (see `engines.node` in [package.json](package.json)).

1. Clone the repository and install dependencies:

   ```bash
   git clone https://github.com/ghchinoy/open-in-antigravity.git
   cd open-in-antigravity
   npm install
   ```

2. Type-check, compile TypeScript to `dist/`, and run unit tests:

   ```bash
   npm run typecheck
   npm test
   ```

3. Preview the local demo page ([demo/index.html](demo/index.html)). Because `dist/` uses bare ESM imports (`lit`), serve it with a dev server that resolves node modules:

   ```bash
   npx @web/dev-server --node-resolve --open demo/index.html
   ```

## Publishing

Releases are published to npm under the public `@ghchinoy` scope (`publishConfig.access` is set to `"public"` and `prepublishOnly` automatically runs `npm run build`).

```bash
npm run typecheck
npm version patch   # or minor / major
git push --follow-tags
npm publish
```

## Troubleshooting

- **Prompt switches to "Copy Prompt Instead":** Encoded `antigravity://` URIs longer than 2,048 characters can be truncated by macOS/Windows URI handlers. The component detects this automatically, copies the prompt to the clipboard, and opens the `agy` CLI fallback drawer. You can also switch to **Web app** via the split menu, shorten the prompt, or pass a `context-url` pointing to a doc or repo instead.
- **Desktop app doesn't open when clicking "Open in Antigravity":** The `antigravity://` URI scheme requires the Google Antigravity desktop app. If the app doesn't take focus within 1.5s, the component automatically shows a **Didn't open? · Open in Web · Retry** status bar, switches the primary CTA to **Download Antigravity** (resetting after 8s), and opens the **CLI / Not installed?** drawer in card mode.
- **Colors don't match my dark theme:** Set the `--ag-*` tokens on `open-in-antigravity` inside your `@media (prefers-color-scheme: dark)` or theme selector (see [demo/index.html](demo/index.html) for a working light/dark example).

## Contributing

Pull requests are welcome! For major changes, please [open an issue](https://github.com/ghchinoy/open-in-antigravity/issues) first to discuss what you would like to change.

Before submitting a PR, verify that `npm run typecheck` and `npm test` pass cleanly.

## License

[MIT](LICENSE)
