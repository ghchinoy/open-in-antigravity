import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SAFE_URI_LENGTH,
  SURFACE_STORAGE_KEY_DESKTOP,
  SURFACE_STORAGE_KEY_MOBILE,
  WEB_APP_BASE_URL,
  buildCliCommand,
  buildDeepLinkUri,
  buildEffectivePrompt,
  buildWebAppUrl,
  isDeepLinkUriTooLong,
  readStoredSurface,
  resolveActiveSurface,
  supportsWebSurface,
  writeStoredSurface
} from '../dist/deep-link.js';

describe('buildEffectivePrompt', () => {
  it('prefers explicit prompt over slot text and trims whitespace', () => {
    assert.equal(buildEffectivePrompt('  Hello  ', 'Slot fallback', ''), 'Hello');
  });

  it('falls back to slot text when prompt is empty', () => {
    assert.equal(buildEffectivePrompt('', '  From slot  ', ''), 'From slot');
  });

  it('appends Reference line when contextUrl is provided and not already present', () => {
    assert.equal(
      buildEffectivePrompt('Audit this repo', '', 'https://github.com/ghchinoy/open-in-antigravity'),
      'Audit this repo\n\nReference: https://github.com/ghchinoy/open-in-antigravity'
    );
  });

  it('does not duplicate contextUrl if already included in prompt', () => {
    const prompt = 'Inspect https://github.com/ghchinoy/open-in-antigravity carefully';
    assert.equal(
      buildEffectivePrompt(prompt, '', 'https://github.com/ghchinoy/open-in-antigravity'),
      prompt
    );
  });

  it('synthesizes Inspect prompt when only contextUrl is given', () => {
    assert.equal(
      buildEffectivePrompt('', '', 'https://example.com/docs'),
      'Inspect https://example.com/docs'
    );
  });
});

describe('buildDeepLinkUri', () => {
  it('builds encoded chat deep link in prompt mode by default', () => {
    assert.equal(
      buildDeepLinkUri({ mode: 'prompt', effectivePrompt: 'Hello world & friends' }),
      'antigravity://chat?prompt=Hello%20world%20%26%20friends'
    );
  });

  it('supports antigravity://open?prompt= when promptPath is open', () => {
    assert.equal(
      buildDeepLinkUri({
        mode: 'prompt',
        promptPath: 'open',
        effectivePrompt: '/swarm Run tests across packages'
      }),
      'antigravity://open?prompt=%2Fswarm%20Run%20tests%20across%20packages'
    );
  });

  it('builds plugin deep link with optional marketplace', () => {
    assert.equal(
      buildDeepLinkUri({ mode: 'plugin', plugin: 'chrome-devtools-plugin', effectivePrompt: '' }),
      'antigravity://plugin/chrome-devtools-plugin'
    );
    assert.equal(
      buildDeepLinkUri({
        mode: 'plugin',
        plugin: 'chrome-devtools-plugin',
        marketplace: 'antigravity-plugins-partners',
        effectivePrompt: ''
      }),
      'antigravity://plugin/chrome-devtools-plugin?marketplace=antigravity-plugins-partners'
    );
  });

  it('falls back to marketplaces home when plugin mode has no slug', () => {
    assert.equal(
      buildDeepLinkUri({ mode: 'plugin', plugin: '', effectivePrompt: '' }),
      'antigravity://customizations/marketplaces'
    );
  });

  it('respects explicit href override in any mode', () => {
    assert.equal(
      buildDeepLinkUri({
        mode: 'custom',
        href: 'antigravity://customizations/marketplaces',
        effectivePrompt: 'ignored'
      }),
      'antigravity://customizations/marketplaces'
    );
  });
});

describe('buildWebAppUrl', () => {
  it('builds encoded /remote?q= URL for non-empty prompts', () => {
    assert.equal(
      buildWebAppUrl('Summarize src/index.ts & tests'),
      `${WEB_APP_BASE_URL}?q=Summarize%20src%2Findex.ts%20%26%20tests`
    );
  });

  it('returns base remote URL when prompt is empty', () => {
    assert.equal(buildWebAppUrl('   '), WEB_APP_BASE_URL);
  });
});

describe('surface resolution and storage', () => {
  it('enables web surface only for prompt mode without noWeb or href override', () => {
    assert.equal(supportsWebSurface('prompt'), true);
    assert.equal(supportsWebSurface('prompt', true), false);
    assert.equal(supportsWebSurface('prompt', false, 'antigravity://custom'), false);
    assert.equal(supportsWebSurface('plugin'), false);
    assert.equal(supportsWebSurface('custom'), false);
  });

  it('defaults to app on desktop and web on coarse-pointer mobile in auto mode', () => {
    assert.equal(
      resolveActiveSurface({ preference: 'auto', mode: 'prompt', isCoarsePointer: false }),
      'app'
    );
    assert.equal(
      resolveActiveSurface({ preference: 'auto', mode: 'prompt', isCoarsePointer: true }),
      'web'
    );
  });

  it('honors stored preference in auto mode and explicit attribute overrides', () => {
    assert.equal(
      resolveActiveSurface({
        preference: 'auto',
        mode: 'prompt',
        isCoarsePointer: false,
        storedSurface: 'web'
      }),
      'web'
    );
    assert.equal(
      resolveActiveSurface({
        preference: 'app',
        mode: 'prompt',
        isCoarsePointer: true,
        storedSurface: 'web'
      }),
      'app'
    );
  });

  it('forces app surface for plugin mode even if web is requested', () => {
    assert.equal(
      resolveActiveSurface({ preference: 'web', mode: 'plugin', isCoarsePointer: true }),
      'app'
    );
  });

  it('reads and writes separate desktop and mobile storage keys safely', () => {
    const map = new Map();
    const fakeStorage = {
      getItem: (k) => map.get(k) ?? null,
      setItem: (k, v) => map.set(k, v)
    };

    writeStoredSurface(false, 'web', fakeStorage);
    writeStoredSurface(true, 'app', fakeStorage);

    assert.equal(map.get(SURFACE_STORAGE_KEY_DESKTOP), 'web');
    assert.equal(map.get(SURFACE_STORAGE_KEY_MOBILE), 'app');
    assert.equal(readStoredSurface(false, fakeStorage), 'web');
    assert.equal(readStoredSurface(true, fakeStorage), 'app');

    map.set(SURFACE_STORAGE_KEY_DESKTOP, 'invalid');
    assert.equal(readStoredSurface(false, fakeStorage), null);
  });
});

describe('isDeepLinkUriTooLong', () => {
  it('returns false at the exact 2048-character boundary and true above it', () => {
    assert.equal(isDeepLinkUriTooLong('a'.repeat(MAX_SAFE_URI_LENGTH)), false);
    assert.equal(isDeepLinkUriTooLong('a'.repeat(MAX_SAFE_URI_LENGTH + 1)), true);
  });
});

describe('buildCliCommand', () => {
  it('returns custom cliFallback verbatim when provided', () => {
    assert.equal(
      buildCliCommand({
        mode: 'prompt',
        cliFallback: 'agy --custom-flag',
        effectivePrompt: 'ignored'
      }),
      'agy --custom-flag'
    );
  });

  it('builds plugin install command in plugin mode', () => {
    assert.equal(
      buildCliCommand({
        mode: 'plugin',
        plugin: ' chrome-devtools-plugin ',
        effectivePrompt: ''
      }),
      'agy plugin install chrome-devtools-plugin'
    );
  });

  it('escapes backslashes, quotes, and newlines in prompt CLI fallback', () => {
    assert.equal(
      buildCliCommand({
        mode: 'prompt',
        effectivePrompt: 'Check "C:\\tmp"\nnow'
      }),
      'agy "Check \\"C:\\\\tmp\\" now"'
    );
  });
});
