# @ghchinoy/open-in-antigravity

An isolated [Lit 3](https://lit.dev) Web Component (`<open-in-antigravity>`) for deep-linking pre-filled prompts, Marketplace plugins, and skills directly into **Google Antigravity** from static blogs, documentation sites, and web apps.

## Features

- **Zero-backend handoff:** Uses Antigravity's stateless `antigravity://chat?prompt=...` and `antigravity://plugin/<name>` URI schemes.
- **Optional confirmation gate (`confirm`):** Shows the exact deep-link URI inline before launching the desktop client.
- **Graceful fallback for non-users:** Includes one-click **Copy prompt**, an expandable **CLI / Not installed?** drawer with a copyable `agy` command, and a download link.
- **OS URI length guard:** Automatically detects encoded URIs exceeding 2,048 characters and falls back to clipboard + CLI.
- **Shadow DOM + CSS token theming:** Inherits light/dark colors from `--ag-*`, standard site tokens (`--bg-sidebar`, `--text-main`, `--brand-primary`), or `@ghchinoy/lustrous-lit` (`--lustrous-*`).

## Quick Start (CDN, Zero Build Step)

```html
<script type="module" src="https://esm.sh/@ghchinoy/open-in-antigravity"></script>

<open-in-antigravity
  heading="Try in Antigravity"
  label="Open in Antigravity"
  context-url="https://github.com/ghchinoy/open-in-antigravity"
  confirm
>
  Clone the repository and run the verification script on my machine.
</open-in-antigravity>
```

## Quick Start (npm)

```bash
npm install @ghchinoy/open-in-antigravity
```

```ts
import '@ghchinoy/open-in-antigravity';
```

## Modes & Variants

### Marketplace Plugin

```html
<open-in-antigravity
  mode="plugin"
  plugin="chrome-devtools-plugin"
  label="Open Chrome DevTools Plugin"
></open-in-antigravity>
```

For partner marketplace plugins, add `marketplace="antigravity-plugins-partners"`.

### Compact Inline Button

```html
<open-in-antigravity
  variant="button"
  label="Open in Antigravity"
  prompt="Summarize the architecture of this project."
></open-in-antigravity>
```

## Attributes

| Attribute | Type | Default | Description |
| :--- | :--- | :--- | :--- |
| `mode` | `"prompt" \| "plugin" \| "custom"` | `"prompt"` | Deep-link mode (`antigravity://chat?prompt=...`, `antigravity://plugin/...`, or explicit `href`). |
| `variant` | `"card" \| "button"` | `"card"` | Full editorial prompt card or compact inline button. |
| `label` | `string` | `"Open in Antigravity"` | Primary CTA button label. |
| `heading` | `string` | `"Try in Antigravity"` | Header label for `card` variant. |
| `prompt` | `string` | `""` | Prompt text (if omitted, reads trimmed text content of the default slot). |
| `context-url` | `string` | `""` | Optional public repo/doc URL displayed in the header and appended to the prompt. |
| `plugin` | `string` | `""` | Plugin slug when `mode="plugin"`. |
| `marketplace` | `string` | `""` | Optional marketplace ID (e.g., `antigravity-plugins-partners`). |
| `href` | `string` | `""` | Explicit `antigravity://` URI override. |
| `cli-fallback` | `string` | `""` | Custom `agy ...` CLI command for the fallback drawer. |
| `confirm` | `boolean` | `false` | Displays an inline confirmation step with the exact URI before launching. |

## CSS Custom Properties

| Token | Purpose |
| :--- | :--- |
| `--ag-bg` | Card background |
| `--ag-code-bg` | Prompt box and secondary button background |
| `--ag-fg` | Primary text color |
| `--ag-muted` | Header, context link, and helper text color |
| `--ag-border` | Card and button border color |
| `--ag-accent` | Primary CTA button and link accent color |
| `--ag-radius` | Card border radius |

## License

MIT
