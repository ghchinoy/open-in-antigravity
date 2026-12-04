import { OpenInAntigravity } from './open-in-antigravity.js';

export { OpenInAntigravity } from './open-in-antigravity.js';
export type { OpenInAntigravityMode, OpenInAntigravityVariant } from './open-in-antigravity.js';

if (typeof customElements !== 'undefined' && !customElements.get('open-in-antigravity')) {
  customElements.define('open-in-antigravity', OpenInAntigravity);
}
