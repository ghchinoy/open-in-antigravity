import { describe, it } from 'node:test';
import assert from 'node:assert/strict';
import {
  MAX_SAFE_URI_LENGTH,
  buildCliCommand,
  buildDeepLinkUri,
  buildEffectivePrompt,
  isDeepLinkUriTooLong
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
  it('builds encoded chat deep link in prompt mode', () => {
    assert.equal(
      buildDeepLinkUri({ mode: 'prompt', effectivePrompt: 'Hello world & friends' }),
      'antigravity://chat?prompt=Hello%20world%20%26%20friends'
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
