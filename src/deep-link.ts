export type OpenInAntigravityMode = 'prompt' | 'plugin' | 'custom';

export const MAX_SAFE_URI_LENGTH = 2048;

export interface DeepLinkOptions {
  mode: OpenInAntigravityMode;
  href?: string;
  plugin?: string;
  marketplace?: string;
  effectivePrompt: string;
}

export interface CliFallbackOptions {
  mode: OpenInAntigravityMode;
  cliFallback?: string;
  plugin?: string;
  effectivePrompt: string;
}

export function buildEffectivePrompt(prompt: string, slotText: string, contextUrl: string): string {
  const base = (prompt || slotText || '').trim();
  if (!contextUrl) return base;
  if (!base) return `Inspect ${contextUrl}`;
  return base.includes(contextUrl) ? base : `${base}\n\nReference: ${contextUrl}`;
}

export function buildDeepLinkUri(options: DeepLinkOptions): string {
  if (options.href) return options.href;
  if (options.mode === 'plugin') {
    if (!options.plugin) return 'antigravity://customizations/marketplaces';
    const slug = encodeURIComponent(options.plugin.trim());
    if (options.marketplace) {
      return `antigravity://plugin/${slug}?marketplace=${encodeURIComponent(options.marketplace.trim())}`;
    }
    return `antigravity://plugin/${slug}`;
  }
  return `antigravity://chat?prompt=${encodeURIComponent(options.effectivePrompt)}`;
}

export function isDeepLinkUriTooLong(uri: string): boolean {
  return uri.length > MAX_SAFE_URI_LENGTH;
}

export function buildCliCommand(options: CliFallbackOptions): string {
  if (options.cliFallback) return options.cliFallback;
  if (options.mode === 'plugin' && options.plugin) {
    return `agy plugin install ${options.plugin.trim()}`;
  }
  const escaped = options.effectivePrompt
    .replace(/\\/g, '\\\\')
    .replace(/"/g, '\\"')
    .replace(/\n/g, ' ');
  return `agy "${escaped}"`;
}
