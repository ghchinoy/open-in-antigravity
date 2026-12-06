import { OpenInAntigravity } from './open-in-antigravity.js';

export { OpenInAntigravity } from './open-in-antigravity.js';
export {
  DOWNLOAD_URL,
  MAX_SAFE_URI_LENGTH,
  WEB_APP_BASE_URL,
  buildCliCommand,
  buildDeepLinkUri,
  buildEffectivePrompt,
  buildWebAppUrl,
  isDeepLinkUriTooLong,
  resolveActiveSurface,
  supportsWebSurface
} from './deep-link.js';
export type {
  OpenInAntigravityLaunchState,
  OpenInAntigravityMode,
  OpenInAntigravityPromptPath,
  OpenInAntigravitySurface,
  OpenInAntigravitySurfacePreference,
  OpenInAntigravityVariant
} from './deep-link.js';

if (typeof customElements !== 'undefined' && !customElements.get('open-in-antigravity')) {
  customElements.define('open-in-antigravity', OpenInAntigravity);
}
