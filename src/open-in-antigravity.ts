import { LitElement, html, css, nothing, type PropertyDeclarations } from 'lit';
import {
  DOWNLOAD_URL,
  buildCliCommand,
  buildDeepLinkUri,
  buildEffectivePrompt,
  buildWebAppUrl,
  isDeepLinkUriTooLong,
  readStoredSurface,
  resolveActiveSurface,
  supportsWebSurface,
  writeStoredSurface,
  type OpenInAntigravityLaunchState,
  type OpenInAntigravityMode,
  type OpenInAntigravityPromptPath,
  type OpenInAntigravitySurface,
  type OpenInAntigravitySurfacePreference,
  type OpenInAntigravityVariant
} from './deep-link.js';
import {
  isCoarsePointerDevice,
  isPrimaryUnmodifiedClick,
  scheduleFallbackReset,
  watchProtocolLaunch
} from './launch-detector.js';

export type {
  OpenInAntigravityLaunchState,
  OpenInAntigravityMode,
  OpenInAntigravityPromptPath,
  OpenInAntigravitySurface,
  OpenInAntigravitySurfacePreference,
  OpenInAntigravityVariant
};

const connectedInstances = new Set<OpenInAntigravity>();

/**
 * `<open-in-antigravity>` — Isolated Lit 3 Web Component for launching prompts,
 * Marketplace plugins/skills, or custom `antigravity://` deep links from static
 * web pages, blogs, and documentation sites.
 */
export class OpenInAntigravity extends LitElement {
  static override properties: PropertyDeclarations = {
    mode: { type: String },
    variant: { type: String, reflect: true },
    label: { type: String },
    webLabel: { type: String, attribute: 'web-label' },
    heading: { type: String },
    prompt: { type: String },
    contextUrl: { type: String, attribute: 'context-url' },
    plugin: { type: String },
    marketplace: { type: String },
    href: { type: String },
    cliFallback: { type: String, attribute: 'cli-fallback' },
    confirm: { type: Boolean },
    surface: { type: String },
    noWeb: { type: Boolean, attribute: 'no-web' },
    promptPath: { type: String, attribute: 'prompt-path' },
    _copiedType: { state: true },
    _showFallback: { state: true },
    _confirming: { state: true },
    _confirmSurface: { state: true },
    _slotText: { state: true },
    _resolvedSurface: { state: true },
    _launchState: { state: true },
    _menuOpen: { state: true },
    _menuPlacement: { state: true }
  };

  static override styles = css`
    :host {
      display: block;
      margin: var(--space-xl, 1.75rem) 0;
      font-family: var(--font-sans, 'Inter', system-ui, -apple-system, sans-serif);
      color: var(--ag-fg, var(--text-main, var(--lustrous-on-surface, #18181b)));
    }

    :host([variant="button"]) {
      display: inline-block;
      margin: 0.25rem 0;
    }

    .card {
      background: var(--ag-bg, var(--bg-sidebar, var(--lustrous-surface-container-low, #f4f4f5)));
      border: 1px solid var(--ag-border, var(--border-main, var(--lustrous-outline-variant, #e4e4e7)));
      border-radius: var(--ag-radius, var(--radius-2, 10px));
      padding: 1rem 1.15rem;
      display: flex;
      flex-direction: column;
      gap: 0.75rem;
    }

    .card-header {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.75rem;
      flex-wrap: wrap;
    }

    .brand {
      display: inline-flex;
      align-items: center;
      gap: 0.5rem;
      font-size: 0.75rem;
      font-weight: 700;
      text-transform: uppercase;
      letter-spacing: 0.06em;
      color: var(--ag-muted, var(--text-muted, var(--lustrous-on-surface-variant, #71717a)));
    }

    .brand-icon {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      width: 22px;
      height: 22px;
      border-radius: 6px;
      background: color-mix(in srgb, var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5))) 14%, transparent);
      color: var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5)));
    }

    .prompt-box {
      margin: 0;
      padding: 0.75rem 0.9rem;
      border-radius: 7px;
      background: var(--ag-code-bg, var(--bg-main, var(--lustrous-surface, #ffffff)));
      border: 1px solid var(--ag-border, var(--border-main, var(--lustrous-outline-variant, #e4e4e7)));
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
      font-size: 0.83rem;
      line-height: 1.5;
      white-space: pre-wrap;
      word-break: break-word;
      color: var(--ag-fg, var(--text-main, var(--lustrous-on-surface, #18181b)));
    }

    .context-link {
      font-size: 0.78rem;
      color: var(--ag-muted, var(--text-muted, var(--lustrous-on-surface-variant, #71717a)));
      display: inline-flex;
      align-items: center;
      gap: 0.35rem;
      word-break: break-all;
    }

    .context-link a {
      color: var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5)));
      text-decoration: none;
    }

    .context-link a:hover {
      text-decoration: underline;
    }

    .actions {
      display: flex;
      align-items: center;
      gap: 0.5rem;
      flex-wrap: wrap;
    }

    .btn {
      display: inline-flex;
      align-items: center;
      justify-content: center;
      gap: 0.42rem;
      padding: 0.48rem 0.85rem;
      border-radius: 7px;
      font-family: inherit;
      font-size: 0.84rem;
      font-weight: 600;
      line-height: 1.2;
      cursor: pointer;
      border: 1px solid transparent;
      text-decoration: none;
      box-sizing: border-box;
      transition: background 140ms ease, border-color 140ms ease, opacity 140ms ease, transform 80ms ease;
    }

    .btn:active {
      transform: translateY(1px);
    }

    .btn:focus-visible {
      outline: 2px solid var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5)));
      outline-offset: 2px;
    }

    .btn-primary {
      background: var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5)));
      color: #ffffff;
    }

    .btn-primary:hover {
      filter: brightness(1.08);
    }

    .btn-secondary {
      background: var(--ag-code-bg, var(--bg-main, var(--lustrous-surface, #ffffff)));
      color: var(--ag-fg, var(--text-main, var(--lustrous-on-surface, #18181b)));
      border-color: var(--ag-border, var(--border-main, var(--lustrous-outline-variant, #e4e4e7)));
    }

    .btn-secondary:hover {
      border-color: var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5)));
    }

    .btn-ghost {
      background: transparent;
      color: var(--ag-muted, var(--text-muted, var(--lustrous-on-surface-variant, #71717a)));
      padding: 0.45rem 0.6rem;
      font-weight: 500;
    }

    .btn-ghost:hover {
      color: var(--ag-fg, var(--text-main, var(--lustrous-on-surface, #18181b)));
    }

    /* Split launcher */
    .launcher {
      position: relative;
      display: inline-flex;
      align-items: stretch;
    }

    .split-group {
      display: inline-flex;
      align-items: stretch;
      border-radius: 7px;
    }

    .split-primary {
      border-top-right-radius: 0;
      border-bottom-right-radius: 0;
    }

    .split-toggle {
      border-top-left-radius: 0;
      border-bottom-left-radius: 0;
      border-left: 1px solid rgba(255, 255, 255, 0.24);
      padding: 0.48rem 0.52rem;
    }

    .chevron {
      display: inline-flex;
      transition: transform 140ms ease;
    }

    .split-toggle[aria-expanded="true"] .chevron {
      transform: rotate(180deg);
    }

    .surface-menu {
      position: absolute;
      top: calc(100% + 6px);
      left: 0;
      z-index: 40;
      min-width: 228px;
      padding: 0.35rem;
      border-radius: 9px;
      background: var(--ag-code-bg, var(--bg-main, var(--lustrous-surface, #ffffff)));
      border: 1px solid var(--ag-border, var(--border-main, var(--lustrous-outline-variant, #e4e4e7)));
      box-shadow: 0 10px 28px rgba(0, 0, 0, 0.16);
      display: flex;
      flex-direction: column;
      gap: 0.15rem;
    }

    .surface-menu[data-placement="top"] {
      top: auto;
      bottom: calc(100% + 6px);
    }

    .menu-item {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.65rem;
      padding: 0.5rem 0.65rem;
      border-radius: 6px;
      text-decoration: none;
      color: var(--ag-fg, var(--text-main, var(--lustrous-on-surface, #18181b)));
      font-size: 0.83rem;
      cursor: pointer;
      transition: background 120ms ease;
    }

    .menu-item:hover,
    .menu-item:focus-visible {
      background: color-mix(in srgb, var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5))) 11%, transparent);
      outline: none;
    }

    .menu-item-body {
      display: flex;
      flex-direction: column;
      gap: 0.1rem;
      text-align: left;
    }

    .menu-item-title {
      font-weight: 600;
      line-height: 1.25;
    }

    .menu-item-desc {
      font-size: 0.74rem;
      color: var(--ag-muted, var(--text-muted, var(--lustrous-on-surface-variant, #71717a)));
      line-height: 1.25;
    }

    .menu-item-trail {
      display: inline-flex;
      align-items: center;
      gap: 0.25rem;
      color: var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5)));
      flex-shrink: 0;
    }

    .menu-sep {
      height: 1px;
      margin: 0.2rem 0.35rem;
      background: var(--ag-border, var(--border-main, var(--lustrous-outline-variant, #e4e4e7)));
    }

    .menu-download {
      font-weight: 500;
      color: var(--ag-muted, var(--text-muted, var(--lustrous-on-surface-variant, #71717a)));
    }

    .menu-download:hover,
    .menu-download:focus-visible {
      color: var(--ag-fg, var(--text-main, var(--lustrous-on-surface, #18181b)));
    }

    /* Spinner for launching state */
    .spinner {
      width: 13px;
      height: 13px;
      border: 2px solid rgba(255, 255, 255, 0.35);
      border-top-color: #ffffff;
      border-radius: 50%;
      animation: oia-spin 650ms linear infinite;
      display: inline-block;
    }

    @keyframes oia-spin {
      to {
        transform: rotate(360deg);
      }
    }

    /* Inline launch status bar */
    .launch-status {
      display: inline-flex;
      align-items: center;
      gap: 0.45rem;
      flex-wrap: wrap;
      font-size: 0.79rem;
      color: var(--ag-muted, var(--text-muted, var(--lustrous-on-surface-variant, #71717a)));
      padding: 0.35rem 0.6rem;
      border-radius: 6px;
      background: color-mix(in srgb, var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5))) 8%, transparent);
    }

    .launch-status a {
      color: var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5)));
      font-weight: 600;
      text-decoration: none;
    }

    .launch-status a:hover {
      text-decoration: underline;
    }

    .button-inline-stack {
      display: inline-flex;
      flex-direction: column;
      align-items: flex-start;
      gap: 0.45rem;
    }

    .confirm-bar,
    .fallback-panel {
      padding: 0.75rem 0.9rem;
      border-radius: 7px;
      background: var(--ag-code-bg, var(--bg-main, var(--lustrous-surface, #ffffff)));
      border: 1px solid var(--ag-border, var(--border-main, var(--lustrous-outline-variant, #e4e4e7)));
      font-size: 0.82rem;
      display: flex;
      flex-direction: column;
      gap: 0.55rem;
    }

    .uri-preview {
      font-family: var(--font-mono, ui-monospace, SFMono-Regular, Menlo, monospace);
      font-size: 0.76rem;
      padding: 0.45rem 0.6rem;
      border-radius: 5px;
      background: var(--ag-bg, var(--bg-sidebar, var(--lustrous-surface-container-low, #f4f4f5)));
      word-break: break-all;
      color: var(--ag-muted, var(--text-muted, var(--lustrous-on-surface-variant, #71717a)));
    }

    .cli-row {
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 0.5rem;
      flex-wrap: wrap;
    }

    .cli-row .uri-preview {
      flex: 1 1 220px;
      color: var(--ag-fg, var(--text-main, var(--lustrous-on-surface, #18181b)));
    }

    .warning {
      font-size: 0.79rem;
      color: #b45309;
      background: rgba(245, 158, 11, 0.12);
      border: 1px solid rgba(245, 158, 11, 0.35);
      border-radius: 6px;
      padding: 0.5rem 0.7rem;
    }

    @media (prefers-color-scheme: dark) {
      .warning {
        color: #fbbf24;
      }
    }

    @media (prefers-reduced-motion: reduce) {
      .btn,
      .chevron,
      .menu-item {
        transition: none;
      }
      .spinner {
        animation: none;
      }
    }

    .copied {
      color: #16a34a;
      border-color: rgba(22, 163, 74, 0.45);
    }

    a.download-link {
      color: var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5)));
      font-weight: 600;
      text-decoration: none;
    }

    a.download-link:hover {
      text-decoration: underline;
    }

    .sr-slot {
      display: none;
    }
  `;

  mode: OpenInAntigravityMode = 'prompt';
  variant: OpenInAntigravityVariant = 'card';
  label = 'Open in Antigravity';
  webLabel = 'Open in Web';
  heading = '';
  prompt = '';
  contextUrl = '';
  plugin = '';
  marketplace = '';
  href = '';
  cliFallback = '';
  confirm = false;
  surface: OpenInAntigravitySurfacePreference = 'auto';
  noWeb = false;
  promptPath: OpenInAntigravityPromptPath = 'chat';

  private _copiedType: '' | 'prompt' | 'cli' = '';
  private _showFallback = false;
  private _confirming = false;
  private _confirmSurface: OpenInAntigravitySurface = 'app';
  private _slotText = '';
  private _resolvedSurface: OpenInAntigravitySurface = 'app';
  private _launchState: OpenInAntigravityLaunchState = 'idle';
  private _menuOpen = false;
  private _menuPlacement: 'bottom' | 'top' = 'bottom';
  private _isCoarse = false;

  private _cleanupLaunchWatch: (() => void) | null = null;
  private _cleanupFallbackReset: (() => void) | null = null;
  private _cleanupMenuListeners: (() => void) | null = null;

  override connectedCallback() {
    super.connectedCallback();
    connectedInstances.add(this);
    this._isCoarse = isCoarsePointerDevice();
    this._syncSurfaceFromPreference();
  }

  override disconnectedCallback() {
    super.disconnectedCallback();
    connectedInstances.delete(this);
    this._clearLaunchTimers();
    this._detachMenuListeners();
  }

  override willUpdate(changedProperties: Map<PropertyKey, unknown>) {
    if (
      changedProperties.has('surface') ||
      changedProperties.has('mode') ||
      changedProperties.has('noWeb') ||
      changedProperties.has('href')
    ) {
      this._syncSurfaceFromPreference();
    }
  }

  private _syncSurfaceFromPreference() {
    const stored = this.surface === 'auto' ? readStoredSurface(this._isCoarse) : null;
    this._resolvedSurface = resolveActiveSurface({
      preference: this.surface,
      mode: this.mode,
      noWeb: this.noWeb || Boolean(this.href),
      isCoarsePointer: this._isCoarse,
      storedSurface: stored
    });
  }

  private _handleSlotChange(e: Event) {
    const slot = e.target as HTMLSlotElement;
    const nodes = slot.assignedNodes({ flatten: true });
    this._slotText = nodes
      .map((n) => n.textContent || '')
      .join('')
      .trim();
  }

  get effectivePrompt(): string {
    return buildEffectivePrompt(this.prompt, this._slotText, this.contextUrl);
  }

  get deepLinkUri(): string {
    return buildDeepLinkUri({
      mode: this.mode,
      href: this.href,
      plugin: this.plugin,
      marketplace: this.marketplace,
      effectivePrompt: this.effectivePrompt,
      promptPath: this.promptPath
    });
  }

  get webAppUrl(): string {
    return buildWebAppUrl(this.effectivePrompt);
  }

  get hasWebSurface(): boolean {
    return supportsWebSurface(this.mode, this.noWeb, this.href);
  }

  get activeSurface(): OpenInAntigravitySurface {
    return this.hasWebSurface ? this._resolvedSurface : 'app';
  }

  get activeLaunchUrl(): string {
    return this.activeSurface === 'web' ? this.webAppUrl : this.deepLinkUri;
  }

  get isUriTooLong(): boolean {
    return isDeepLinkUriTooLong(this.deepLinkUri);
  }

  get isActiveLaunchTooLong(): boolean {
    return this.activeSurface === 'app' && this.isUriTooLong;
  }

  get effectiveCliCommand(): string {
    return buildCliCommand({
      mode: this.mode,
      cliFallback: this.cliFallback,
      plugin: this.plugin,
      effectivePrompt: this.effectivePrompt
    });
  }

  private _clearLaunchTimers() {
    this._cleanupLaunchWatch?.();
    this._cleanupLaunchWatch = null;
    this._cleanupFallbackReset?.();
    this._cleanupFallbackReset = null;
  }

  private _startProtocolLaunchWatch() {
    this._clearLaunchTimers();
    this._launchState = 'launching';
    this._cleanupLaunchWatch = watchProtocolLaunch({
      onOpened: () => {
        this._cleanupLaunchWatch = null;
        this._launchState = 'idle';
        this.dispatchEvent(
          new CustomEvent('oia-launch-opened', {
            bubbles: true,
            composed: true,
            detail: { uri: this.deepLinkUri }
          })
        );
      },
      onFallback: () => {
        this._cleanupLaunchWatch = null;
        this._launchState = 'fallback';
        if (this.variant === 'card') {
          this._showFallback = true;
        }
        this.dispatchEvent(
          new CustomEvent('oia-launch-fallback', {
            bubbles: true,
            composed: true,
            detail: { uri: this.deepLinkUri }
          })
        );
        this._cleanupFallbackReset = scheduleFallbackReset(() => {
          this._cleanupFallbackReset = null;
          this._launchState = 'idle';
        });
      }
    });
  }

  private _applySyncedSurface(next: OpenInAntigravitySurface) {
    if (!this.hasWebSurface) return;
    if (this.surface === 'auto') {
      this._clearLaunchTimers();
      this._launchState = 'idle';
      this._resolvedSurface = next;
    }
  }

  private _selectSurface(next: OpenInAntigravitySurface) {
    this._clearLaunchTimers();
    this._launchState = 'idle';
    this._resolvedSurface = next;
    if (this.surface === 'auto') {
      writeStoredSurface(this._isCoarse, next);
      for (const instance of connectedInstances) {
        if (instance !== this) {
          instance._applySyncedSurface(next);
        }
      }
    }
    this.dispatchEvent(
      new CustomEvent('oia-surface-change', {
        bubbles: true,
        composed: true,
        detail: { surface: next }
      })
    );
  }

  private _detachMenuListeners() {
    this._cleanupMenuListeners?.();
    this._cleanupMenuListeners = null;
  }

  private _closeMenu(restoreFocus = false) {
    if (!this._menuOpen) return;
    this._menuOpen = false;
    this._detachMenuListeners();
    if (restoreFocus) {
      this.renderRoot.querySelector<HTMLButtonElement>('.split-toggle')?.focus();
    }
  }

  private _openMenu(focusTarget: 'selected' | 'first' | 'last' = 'selected') {
    if (this._menuOpen) return;
    for (const instance of connectedInstances) {
      if (instance !== this) instance._closeMenu(false);
    }

    const toggle = this.renderRoot.querySelector<HTMLElement>('.split-toggle');
    if (toggle && typeof window !== 'undefined') {
      const rect = toggle.getBoundingClientRect();
      const estimatedHeight = 190;
      this._menuPlacement =
        window.innerHeight - rect.bottom < estimatedHeight && rect.top > estimatedHeight
          ? 'top'
          : 'bottom';
    } else {
      this._menuPlacement = 'bottom';
    }

    this._menuOpen = true;

    const handlePointerDown = (e: PointerEvent) => {
      if (!e.composedPath().includes(this)) {
        this._closeMenu(false);
      }
    };
    const handleDocKeydown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.preventDefault();
        this._closeMenu(true);
      }
    };
    if (typeof document !== 'undefined') {
      document.addEventListener('pointerdown', handlePointerDown, true);
      document.addEventListener('keydown', handleDocKeydown, true);
      this._cleanupMenuListeners = () => {
        document.removeEventListener('pointerdown', handlePointerDown, true);
        document.removeEventListener('keydown', handleDocKeydown, true);
      };
    }

    void this.updateComplete.then(() => {
      const items = this._getMenuItems();
      if (items.length === 0) return;
      let target = items[0];
      if (focusTarget === 'last') {
        target = items[items.length - 1];
      } else if (focusTarget === 'selected') {
        const checked = items.find((el) => el.getAttribute('aria-checked') === 'true');
        if (checked) target = checked;
      }
      target.focus();
    });
  }

  private _getMenuItems(): HTMLElement[] {
    return Array.from(
      this.renderRoot.querySelectorAll<HTMLElement>('.surface-menu [role="menuitemradio"], .surface-menu [role="menuitem"]')
    );
  }

  private _handleToggleClick(e: MouseEvent) {
    e.stopPropagation();
    if (this._menuOpen) {
      this._closeMenu(false);
    } else {
      this._openMenu('selected');
    }
  }

  private _handleToggleKeydown(e: KeyboardEvent) {
    if (e.key === 'ArrowDown') {
      e.preventDefault();
      this._openMenu('first');
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      this._openMenu('last');
    } else if (e.key === 'Escape' && this._menuOpen) {
      e.preventDefault();
      this._closeMenu(true);
    }
  }

  private _handleMenuKeydown(e: KeyboardEvent) {
    const items = this._getMenuItems();
    if (items.length === 0) return;
    const active = this.shadowRoot?.activeElement as HTMLElement | null;
    const idx = active ? items.indexOf(active) : -1;

    if (e.key === 'ArrowDown') {
      e.preventDefault();
      items[(idx + 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'ArrowUp') {
      e.preventDefault();
      items[(idx - 1 + items.length) % items.length]?.focus();
    } else if (e.key === 'Home') {
      e.preventDefault();
      items[0]?.focus();
    } else if (e.key === 'End') {
      e.preventDefault();
      items[items.length - 1]?.focus();
    } else if (e.key === 'Escape') {
      e.preventDefault();
      e.stopPropagation();
      this._closeMenu(true);
    } else if (e.key === 'Tab') {
      this._closeMenu(false);
    } else if (e.key === ' ' && active) {
      e.preventDefault();
      active.click();
    }
  }

  private async _copyValue(value: string, type: 'prompt' | 'cli') {
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(value);
      } else {
        const ta = document.createElement('textarea');
        ta.value = value;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
      }
      this._copiedType = type;
      setTimeout(() => {
        if (this._copiedType === type) this._copiedType = '';
      }, 2000);
    } catch (err) {
      console.error('[open-in-antigravity] Copy failed:', err);
    }
  }

  private _handleTooLongClick() {
    this._closeMenu(false);
    this._showFallback = true;
    void this._copyValue(this.effectivePrompt, 'prompt');
  }

  private _handlePrimaryClick(e: MouseEvent) {
    this._closeMenu(false);
    if (!isPrimaryUnmodifiedClick(e)) return;

    if (this._launchState === 'fallback') {
      this._clearLaunchTimers();
      this._launchState = 'idle';
      return;
    }

    if (this._launchState === 'launching') {
      e.preventDefault();
      return;
    }

    if (this.confirm && !this._confirming) {
      e.preventDefault();
      this._confirmSurface = this.activeSurface;
      this._confirming = true;
      return;
    }

    this._confirming = false;
    if (this.activeSurface === 'app') {
      this._startProtocolLaunchWatch();
    }
  }

  private _handleSurfaceOptionClick(e: MouseEvent, targetSurface: OpenInAntigravitySurface) {
    this._closeMenu(false);
    if (!isPrimaryUnmodifiedClick(e)) return;

    this._selectSurface(targetSurface);

    if (targetSurface === 'app' && this.isUriTooLong) {
      e.preventDefault();
      this._showFallback = true;
      void this._copyValue(this.effectivePrompt, 'prompt');
      return;
    }

    if (this.confirm) {
      e.preventDefault();
      this._confirmSurface = targetSurface;
      this._confirming = true;
      return;
    }

    this._confirming = false;
    if (targetSurface === 'app') {
      this._startProtocolLaunchWatch();
    }
  }

  private _handleConfirmLaunchClick(e: MouseEvent) {
    if (!isPrimaryUnmodifiedClick(e)) return;
    const targetSurface = this._confirmSurface;
    this._confirming = false;
    if (targetSurface === 'app') {
      this._startProtocolLaunchWatch();
    }
  }

  private _handleRetryClick(e: MouseEvent) {
    if (!isPrimaryUnmodifiedClick(e)) return;
    this._startProtocolLaunchWatch();
  }

  private _handleWebFallbackClick() {
    this._clearLaunchTimers();
    this._launchState = 'idle';
  }

  private _renderSparkleIcon() {
    return html`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z"/></svg>`;
  }

  private _renderExternalIcon() {
    return html`<svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 17L17 7"/><path d="M7 7h10v10"/></svg>`;
  }

  private _renderChevronIcon() {
    return html`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="6 9 12 15 18 9"></polyline></svg>`;
  }

  private _renderCheckIcon() {
    return html`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
  }

  private _renderCopyIcon(isCopied: boolean) {
    if (isCopied) {
      return this._renderCheckIcon();
    }
    return html`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
  }

  private _renderPrimaryCta(isSplit: boolean) {
    const splitClass = isSplit ? 'split-primary' : '';

    if (this.isActiveLaunchTooLong) {
      return html`
        <button
          type="button"
          class="btn btn-primary ${splitClass}"
          @click=${this._handleTooLongClick}
        >
          ${this._renderSparkleIcon()}
          <span>Copy Prompt Instead</span>
        </button>
      `;
    }

    const isFallback = this._launchState === 'fallback';
    const isLaunching = this._launchState === 'launching';
    const isWeb = !isFallback && this.activeSurface === 'web';
    const href = isFallback ? DOWNLOAD_URL : this.activeLaunchUrl;
    const ctaText = isFallback
      ? 'Download Antigravity'
      : isLaunching
        ? 'Opening…'
        : isWeb
          ? this.webLabel
          : this.label;

    return html`
      <a
        class="btn btn-primary ${splitClass}"
        href=${href}
        target=${isWeb || isFallback ? '_blank' : nothing}
        rel=${isWeb || isFallback ? 'noopener noreferrer' : nothing}
        title=${href}
        aria-busy=${String(isLaunching)}
        @click=${this._handlePrimaryClick}
      >
        ${isLaunching ? html`<span class="spinner" aria-hidden="true"></span>` : this._renderSparkleIcon()}
        <span>${ctaText}</span>
        ${isWeb || isFallback ? this._renderExternalIcon() : nothing}
      </a>
    `;
  }

  private _renderSurfaceMenuOption(surface: OpenInAntigravitySurface) {
    const selected = this.activeSurface === surface;
    const isWeb = surface === 'web';
    const href = isWeb ? this.webAppUrl : this.deepLinkUri;
    const title = isWeb ? 'Web app' : 'Antigravity app';
    const desc = isWeb ? 'Opens in browser' : 'Installed desktop app';

    return html`
      <a
        class="menu-item"
        role="menuitemradio"
        tabindex="-1"
        aria-checked=${String(selected)}
        href=${href}
        target=${isWeb ? '_blank' : nothing}
        rel=${isWeb ? 'noopener noreferrer' : nothing}
        @click=${(e: MouseEvent) => this._handleSurfaceOptionClick(e, surface)}
      >
        <span class="menu-item-body">
          <span class="menu-item-title">${title}</span>
          <span class="menu-item-desc">${desc}</span>
        </span>
        <span class="menu-item-trail" aria-hidden="true">
          ${selected ? this._renderCheckIcon() : nothing}
          ${isWeb ? this._renderExternalIcon() : nothing}
        </span>
      </a>
    `;
  }

  private _renderLauncher() {
    if (!this.hasWebSurface) {
      return this._renderPrimaryCta(false);
    }

    const orderedSurfaces: OpenInAntigravitySurface[] = this._isCoarse ? ['web', 'app'] : ['app', 'web'];

    return html`
      <div class="launcher">
        <div class="split-group">
          ${this._renderPrimaryCta(true)}
          <button
            type="button"
            class="btn btn-primary split-toggle"
            aria-haspopup="menu"
            aria-expanded=${String(this._menuOpen)}
            aria-controls="surface-menu"
            aria-label="Choose where to open prompt"
            @click=${this._handleToggleClick}
            @keydown=${this._handleToggleKeydown}
          >
            <span class="chevron">${this._renderChevronIcon()}</span>
          </button>
        </div>

        ${this._menuOpen
          ? html`
              <div
                id="surface-menu"
                class="surface-menu"
                role="menu"
                aria-label="Choose where to open prompt"
                data-placement=${this._menuPlacement}
                @keydown=${this._handleMenuKeydown}
              >
                ${orderedSurfaces.map((s) => this._renderSurfaceMenuOption(s))}
                <div class="menu-sep" role="separator"></div>
                <a
                  class="menu-item menu-download"
                  role="menuitem"
                  tabindex="-1"
                  href=${DOWNLOAD_URL}
                  target="_blank"
                  rel="noopener noreferrer"
                  @click=${() => this._closeMenu(false)}
                >
                  <span>Download Antigravity</span>
                  ${this._renderExternalIcon()}
                </a>
              </div>
            `
          : nothing}
      </div>
    `;
  }

  private _renderLaunchStatus() {
    if (this._launchState !== 'fallback') return nothing;
    return html`
      <div class="launch-status" role="status" aria-live="polite">
        <span>Didn't open?</span>
        ${this.hasWebSurface
          ? html`
              <a
                href=${this.webAppUrl}
                target="_blank"
                rel="noopener noreferrer"
                @click=${this._handleWebFallbackClick}
              >Open in Web</a>
              <span aria-hidden="true">·</span>
            `
          : nothing}
        <a href=${this.deepLinkUri} @click=${this._handleRetryClick}>Retry</a>
      </div>
    `;
  }

  private _renderConfirmBar() {
    if (!this._confirming) return nothing;
    const isWeb = this._confirmSurface === 'web';
    const targetUri = isWeb ? this.webAppUrl : this.deepLinkUri;
    const intro = isWeb
      ? 'This opens the Antigravity Web app in a new tab with the prompt pre-filled:'
      : 'This opens your local Antigravity desktop app with the prompt pre-filled for review before sending:';

    return html`
      <div class="confirm-bar">
        <div>${intro}</div>
        <div class="uri-preview">${targetUri}</div>
        <div class="actions">
          <a
            class="btn btn-primary"
            href=${targetUri}
            target=${isWeb ? '_blank' : nothing}
            rel=${isWeb ? 'noopener noreferrer' : nothing}
            @click=${this._handleConfirmLaunchClick}
          >Confirm &amp; Launch</a>
          <button
            type="button"
            class="btn btn-secondary"
            @click=${() => {
              this._confirming = false;
            }}
          >Cancel</button>
        </div>
      </div>
    `;
  }

  override render() {
    const slotEl = html`<div class="sr-slot"><slot @slotchange=${this._handleSlotChange}></slot></div>`;

    if (this.variant === 'button') {
      return html`
        ${slotEl}
        <div class="button-inline-stack">
          ${this._renderLauncher()}
          ${this._renderLaunchStatus()}
          ${this._renderConfirmBar()}
        </div>
      `;
    }

    const headingText = this.heading || (this.mode === 'plugin' ? 'Antigravity Plugin' : 'Try in Antigravity');
    const promptCopied = this._copiedType === 'prompt';
    const cliCopied = this._copiedType === 'cli';

    return html`
      ${slotEl}
      <div class="card">
        <div class="card-header">
          <div class="brand">
            <span class="brand-icon">${this._renderSparkleIcon()}</span>
            <span>${headingText}</span>
          </div>
          ${this.contextUrl
            ? html`
                <div class="context-link">
                  <span>Context:</span>
                  <a href=${this.contextUrl} target="_blank" rel="noopener noreferrer">${this.contextUrl.replace(/^https?:\/\//, '')}</a>
                </div>
              `
            : nothing}
        </div>

        ${this.mode === 'prompt' && this.effectivePrompt
          ? html`<pre class="prompt-box">${this.effectivePrompt}</pre>`
          : nothing}

        ${this.isActiveLaunchTooLong
          ? html`<div class="warning">This prompt exceeds safe OS deep-link length (${this.deepLinkUri.length} chars). Copy the prompt, use the CLI command below, or switch to the Web app.</div>`
          : nothing}

        <div class="actions">
          ${this._renderLauncher()}

          ${this.mode === 'prompt' && this.effectivePrompt
            ? html`
                <button
                  type="button"
                  class="btn btn-secondary ${promptCopied ? 'copied' : ''}"
                  @click=${() => this._copyValue(this.effectivePrompt, 'prompt')}
                >
                  ${this._renderCopyIcon(promptCopied)}
                  <span>${promptCopied ? 'Copied' : 'Copy prompt'}</span>
                </button>
              `
            : nothing}

          <button
            type="button"
            class="btn btn-ghost"
            aria-expanded=${String(this._showFallback)}
            @click=${() => {
              this._showFallback = !this._showFallback;
            }}
          >
            ${this._showFallback ? 'Hide CLI / setup' : 'CLI / Not installed?'}
          </button>
        </div>

        ${this._renderLaunchStatus()}
        ${this._renderConfirmBar()}

        ${this._showFallback
          ? html`
              <div class="fallback-panel">
                <div>
                  No desktop app?
                  ${this.hasWebSurface
                    ? html`Open in the <a class="download-link" href=${this.webAppUrl} target="_blank" rel="noopener noreferrer">Web app</a>, run via the <strong>Antigravity CLI</strong>, or `
                    : html`Run via the <strong>Antigravity CLI</strong> or `}
                  <a class="download-link" href=${DOWNLOAD_URL} target="_blank" rel="noopener noreferrer">download Antigravity</a>:
                </div>
                <div class="cli-row">
                  <div class="uri-preview">${this.effectiveCliCommand}</div>
                  <button
                    type="button"
                    class="btn btn-secondary ${cliCopied ? 'copied' : ''}"
                    @click=${() => this._copyValue(this.effectiveCliCommand, 'cli')}
                  >
                    ${this._renderCopyIcon(cliCopied)}
                    <span>${cliCopied ? 'Copied' : 'Copy'}</span>
                  </button>
                </div>
              </div>
            `
          : nothing}
      </div>
    `;
  }
}

declare global {
  interface HTMLElementTagNameMap {
    'open-in-antigravity': OpenInAntigravity;
  }
}
