# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/)
and [Common Changelog](https://common-changelog.org/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [Unreleased]

### Added

- Reusable GitHub Pages launcher (`docs/index.html` and `docs/open-in-antigravity.html`) for 1-click **Open in Antigravity** badges in GitHub READMEs, plus an automated Pages deployment workflow.
- Zero-dependency `node:test` unit test suite (`npm test`) covering prompt composition, `antigravity://` URI encoding, the 2,048-character URI length guard, and `agy` CLI fallback escaping.
- GitHub Actions CI workflow pinned to Node.js `22.23.4` running typecheck, build, unit tests, and `npm audit`.

### Changed

- Expanded `README.md` with local development, publishing, troubleshooting, GitHub README badge guidance, and an unofficial-project disclaimer.

## [0.1.0] - 2026-12-04

_Initial release._

### Added

- Isolated Lit 3 Web Component (`<open-in-antigravity>`) supporting `prompt`, `plugin`, and `custom` deep-link modes (`antigravity://`) in `card` and `button` variants.
- Inline URI confirmation gate (`confirm`), one-click clipboard copy, expandable `agy` CLI fallback drawer, and automatic 2,048-character OS URI length guard.
- Shadow DOM encapsulation with light/dark CSS custom property theming (`--ag-*`, standard site tokens, and `@ghchinoy/lustrous-lit` tokens).

[Unreleased]: https://github.com/ghchinoy/open-in-antigravity/compare/v0.1.0...HEAD
[0.1.0]: https://github.com/ghchinoy/open-in-antigravity/releases/tag/v0.1.0
