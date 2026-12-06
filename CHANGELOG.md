# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and [Common Changelog](https://common-changelog.org/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

## [0.2.0] - 2026-12-06

### Added

- Split menu launcher for `prompt` mode allowing users to switch between the **Antigravity desktop app** and the **Antigravity Web app** (`https://antigravity.google.com/remote?q=...`), with automatic mobile (`pointer: coarse`) Web defaulting, per-device `localStorage` persistence, and cross-card synchronization on the page.
- Active 1.5s protocol launch-failure detection (`blur`, `pagehide`, `visibilitychange`) that automatically surfaces an accessible `Didn't open? · Open in Web · Retry` status bar, morphs the CTA to **Download Antigravity**, expands the CLI fallback drawer in card mode, and emits `oia-launch-opened` / `oia-launch-fallback` / `oia-surface-change` custom events.
- Configurable `surface`, `web-label`, `no-web`, and `prompt-path` (`"chat" | "open"`) attributes.
- Reusable GitHub Pages launcher (`docs/index.html` and `docs/open-in-antigravity.html`) for 1-click **Open in Antigravity** badges in GitHub READMEs, plus an automated Pages deployment workflow.
- Zero-dependency `node:test` unit test suite (`npm test`) covering prompt composition, `antigravity://` URI encoding, Web app URLs, surface resolution/storage, launch-failure detection, the 2,048-character URI length guard, and `agy` CLI fallback escaping.
- GitHub Actions CI workflow pinned to Node.js `22.23.4` running typecheck, build, unit tests, and `npm audit`.

### Changed

- Upgraded primary launch CTAs and split-menu options to semantic `<a href>` elements so native browser gestures (hover URL preview, right-click copy, Cmd/Ctrl/middle-click) work out of the box.
- Expanded `README.md` with local development, publishing, troubleshooting, GitHub README badge guidance, custom events documentation, companion blog link, and an unofficial-project disclaimer.

## [0.1.0] - 2026-12-04

_Initial release._

### Added

- Isolated Lit 3 Web Component (`<open-in-antigravity>`) supporting `prompt`, `plugin`, and `custom` deep-link modes (`antigravity://`) in `card` and `button` variants.
- Inline URI confirmation gate (`confirm`), one-click clipboard copy, expandable `agy` CLI fallback drawer, and automatic 2,048-character OS URI length guard.
- Shadow DOM encapsulation with light/dark CSS custom property theming (`--ag-*`, standard site tokens, and `@ghchinoy/lustrous-lit` tokens).

[Unreleased]: https://github.com/ghchinoy/open-in-antigravity/compare/v0.2.0...HEAD
[0.2.0]: https://github.com/ghchinoy/open-in-antigravity/compare/v0.1.0...v0.2.0
[0.1.0]: https://github.com/ghchinoy/open-in-antigravity/releases/tag/v0.1.0
