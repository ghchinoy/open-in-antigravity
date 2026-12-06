export type OpenInAntigravityMode = 'prompt' | 'plugin' | 'custom';
export type OpenInAntigravityVariant = 'card' | 'button';
export type OpenInAntigravitySurface = 'app' | 'web';
export type OpenInAntigravitySurfacePreference = 'auto' | OpenInAntigravitySurface;
export type OpenInAntigravityPromptPath = 'chat' | 'open';
export type OpenInAntigravityLaunchState = 'idle' | 'launching' | 'fallback';

export const MAX_SAFE_URI_LENGTH = 2048;
export const WEB_APP_BASE_URL = 'https://antigravity.google.com/remote';
export const DOWNLOAD_URL = 'https://antigravity.google/download';
export const SURFACE_STORAGE_KEY_DESKTOP = 'oia:surface:desktop';
export const SURFACE_STORAGE_KEY_MOBILE = 'oia:surface:mobile';

export interface DeepLinkOptions {
  mode: OpenInAntigravityMode;
  href?: string;
  plugin?: string;
  marketplace?: string;
  effectivePrompt: string;
  promptPath?: OpenInAntigravityPromptPath;
}

export interface CliFallbackOptions {
  mode: OpenInAntigravityMode;
  cliFallback?: string;
  plugin?: string;
  effectivePrompt: string;
}

export interface SurfaceResolutionOptions {
  preference: OpenInAntigravitySurfacePreference;
  mode: OpenInAntigravityMode;
  noWeb?: boolean;
  isCoarsePointer: boolean;
  storedSurface?: OpenInAntigravitySurface | null;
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
  const path = options.promptPath === 'open' ? 'open' : 'chat';
  return `antigravity://${path}?prompt=${encodeURIComponent(options.effectivePrompt)}`;
}

export function buildWebAppUrl(effectivePrompt: string, baseUrl: string = WEB_APP_BASE_URL): string {
  const cleanBase = (baseUrl || WEB_APP_BASE_URL).replace(/\?.*$/, '');
  const trimmed = (effectivePrompt || '').trim();
  return trimmed ? `${cleanBase}?q=${encodeURIComponent(trimmed)}` : cleanBase;
}

export function isDeepLinkUriTooLong(uri: string): boolean {
  return uri.length > MAX_SAFE_URI_LENGTH;
}

export function supportsWebSurface(mode: OpenInAntigravityMode, noWeb = false, href = ''): boolean {
  return mode === 'prompt' && !noWeb && !href;
}

export function resolveActiveSurface(options: SurfaceResolutionOptions): OpenInAntigravitySurface {
  if (!supportsWebSurface(options.mode, options.noWeb)) {
    return 'app';
  }
  if (options.preference === 'app' || options.preference === 'web') {
    return options.preference;
  }
  if (options.storedSurface === 'app' || options.storedSurface === 'web') {
    return options.storedSurface;
  }
  return options.isCoarsePointer ? 'web' : 'app';
}

export function getSurfaceStorageKey(isCoarsePointer: boolean): string {
  return isCoarsePointer ? SURFACE_STORAGE_KEY_MOBILE : SURFACE_STORAGE_KEY_DESKTOP;
}

export function readStoredSurface(
  isCoarsePointer: boolean,
  storage?: Pick<Storage, 'getItem'> | null
): OpenInAntigravitySurface | null {
  const target = storage ?? getSafeLocalStorage();
  if (!target) return null;
  try {
    const val = target.getItem(getSurfaceStorageKey(isCoarsePointer));
    return val === 'app' || val === 'web' ? val : null;
  } catch {
    return null;
  }
}

export function writeStoredSurface(
  isCoarsePointer: boolean,
  surface: OpenInAntigravitySurface,
  storage?: Pick<Storage, 'setItem'> | null
): void {
  const target = storage ?? getSafeLocalStorage();
  if (!target) return;
  try {
    target.setItem(getSurfaceStorageKey(isCoarsePointer), surface);
  } catch {
    // Ignore storage quota or private-browsing errors.
  }
}

function getSafeLocalStorage(): Storage | null {
  try {
    return typeof localStorage !== 'undefined' ? localStorage : null;
  } catch {
    return null;
  }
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
