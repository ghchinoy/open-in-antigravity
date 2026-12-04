import { LitElement, html, css, nothing, type PropertyDeclarations } from 'lit';

export type OpenInAntigravityMode = 'prompt' | 'plugin' | 'custom';
export type OpenInAntigravityVariant = 'card' | 'button';

const MAX_SAFE_URI_LENGTH = 2048;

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
    heading: { type: String },
    prompt: { type: String },
    contextUrl: { type: String, attribute: 'context-url' },
    plugin: { type: String },
    marketplace: { type: String },
    href: { type: String },
    cliFallback: { type: String, attribute: 'cli-fallback' },
    confirm: { type: Boolean },
    _copiedType: { state: true },
    _showFallback: { state: true },
    _confirming: { state: true },
    _slotText: { state: true }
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
      gap: 0.45rem;
      padding: 0.48rem 0.85rem;
      border-radius: 7px;
      font-family: inherit;
      font-size: 0.82rem;
      font-weight: 600;
      line-height: 1.2;
      cursor: pointer;
      border: 1px solid transparent;
      text-decoration: none;
      transition: background-color 0.15s ease, border-color 0.15s ease, transform 0.1s ease, opacity 0.15s ease;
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
      opacity: 0.92;
      transform: translateY(-1px);
    }

    .btn-secondary {
      background: var(--ag-code-bg, var(--bg-main, var(--lustrous-surface, #ffffff)));
      color: var(--ag-fg, var(--text-main, var(--lustrous-on-surface, #18181b)));
      border-color: var(--ag-border, var(--border-main, var(--lustrous-outline-variant, #e4e4e7)));
    }

    .btn-secondary:hover {
      border-color: var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5)));
    }

    .btn-secondary.copied {
      color: #16a34a;
      border-color: #16a34a;
    }

    .btn-ghost {
      background: transparent;
      color: var(--ag-muted, var(--text-muted, var(--lustrous-on-surface-variant, #71717a)));
      padding: 0.4rem 0.55rem;
      font-size: 0.76rem;
      font-weight: 500;
      margin-left: auto;
    }

    .btn-ghost:hover {
      color: var(--ag-fg, var(--text-main, var(--lustrous-on-surface, #18181b)));
    }

    .confirm-bar,
    .fallback-panel {
      border-top: 1px dashed var(--ag-border, var(--border-main, var(--lustrous-outline-variant, #e4e4e7)));
      padding-top: 0.7rem;
      font-size: 0.78rem;
      color: var(--ag-muted, var(--text-muted, var(--lustrous-on-surface-variant, #71717a)));
      display: flex;
      flex-direction: column;
      gap: 0.5rem;
    }

    .uri-preview {
      font-family: var(--font-mono, ui-monospace, monospace);
      font-size: 0.74rem;
      padding: 0.45rem 0.65rem;
      border-radius: 6px;
      background: var(--ag-code-bg, var(--bg-main, var(--lustrous-surface, #ffffff)));
      border: 1px solid var(--ag-border, var(--border-main, var(--lustrous-outline-variant, #e4e4e7)));
      overflow-x: auto;
      white-space: nowrap;
    }

    .cli-row {
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .cli-row .uri-preview {
      flex: 1;
      min-width: 0;
    }

    .warning {
      color: #d97706;
      font-size: 0.76rem;
    }

    .download-link {
      color: var(--ag-accent, var(--brand-primary, var(--lustrous-primary, #4f46e5)));
      text-decoration: none;
      font-weight: 500;
    }

    .download-link:hover {
      text-decoration: underline;
    }

    .sr-slot {
      display: none;
    }
  `;

  mode: OpenInAntigravityMode = 'prompt';
  variant: OpenInAntigravityVariant = 'card';
  label = 'Open in Antigravity';
  heading = '';
  prompt = '';
  contextUrl = '';
  plugin = '';
  marketplace = '';
  href = '';
  cliFallback = '';
  confirm = false;

  private _copiedType: '' | 'prompt' | 'cli' = '';
  private _showFallback = false;
  private _confirming = false;
  private _slotText = '';

  private _handleSlotChange(e: Event) {
    const slot = e.target as HTMLSlotElement;
    const nodes = slot.assignedNodes({ flatten: true });
    this._slotText = nodes
      .map((n) => n.textContent || '')
      .join('')
      .trim();
  }

  get effectivePrompt(): string {
    const base = (this.prompt || this._slotText || '').trim();
    if (!this.contextUrl) return base;
    if (!base) return `Inspect ${this.contextUrl}`;
    return base.includes(this.contextUrl) ? base : `${base}\n\nReference: ${this.contextUrl}`;
  }

  get deepLinkUri(): string {
    if (this.href) return this.href;
    if (this.mode === 'plugin') {
      if (!this.plugin) return 'antigravity://customizations/marketplaces';
      const slug = encodeURIComponent(this.plugin.trim());
      if (this.marketplace) {
        return `antigravity://plugin/${slug}?marketplace=${encodeURIComponent(this.marketplace.trim())}`;
      }
      return `antigravity://plugin/${slug}`;
    }
    return `antigravity://chat?prompt=${encodeURIComponent(this.effectivePrompt)}`;
  }

  get isUriTooLong(): boolean {
    return this.deepLinkUri.length > MAX_SAFE_URI_LENGTH;
  }

  get effectiveCliCommand(): string {
    if (this.cliFallback) return this.cliFallback;
    if (this.mode === 'plugin' && this.plugin) {
      return `agy plugin install ${this.plugin.trim()}`;
    }
    const escaped = this.effectivePrompt
      .replace(/\\/g, '\\\\')
      .replace(/"/g, '\\"')
      .replace(/\n/g, ' ');
    return `agy "${escaped}"`;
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

  private _launch() {
    if (this.isUriTooLong) {
      this._showFallback = true;
      void this._copyValue(this.effectivePrompt, 'prompt');
      return;
    }
    if (this.confirm && !this._confirming) {
      this._confirming = true;
      return;
    }
    this._confirming = false;
    window.location.assign(this.deepLinkUri);
  }

  private _renderSparkleIcon() {
    return html`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3l2.2 6.8L21 12l-6.8 2.2L12 21l-2.2-6.8L3 12l6.8-2.2L12 3z"/></svg>`;
  }

  private _renderCopyIcon(isCopied: boolean) {
    if (isCopied) {
      return html`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><polyline points="20 6 9 17 4 12"></polyline></svg>`;
    }
    return html`<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="9" y="9" width="13" height="13" rx="2" ry="2"></rect><path d="M5 15H4a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h9a2 2 0 0 1 2 2v1"></path></svg>`;
  }

  override render() {
    const slotEl = html`<div class="sr-slot"><slot @slotchange=${this._handleSlotChange}></slot></div>`;

    if (this.variant === 'button') {
      return html`
        ${slotEl}
        <button type="button" class="btn btn-primary" @click=${this._launch} title=${this.deepLinkUri}>
          ${this._renderSparkleIcon()}
          <span>${this.label}</span>
        </button>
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

        ${this.isUriTooLong
          ? html`<div class="warning">This prompt exceeds safe OS deep-link length (${this.deepLinkUri.length} chars). Copy the prompt or use the CLI command below.</div>`
          : nothing}

        <div class="actions">
          <button type="button" class="btn btn-primary" @click=${this._launch}>
            ${this._renderSparkleIcon()}
            <span>${this.isUriTooLong ? 'Copy Prompt Instead' : this.label}</span>
          </button>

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

        ${this._confirming
          ? html`
              <div class="confirm-bar">
                <div>This opens your local Antigravity desktop app with the prompt pre-filled for review before sending:</div>
                <div class="uri-preview">${this.deepLinkUri}</div>
                <div class="actions">
                  <button type="button" class="btn btn-primary" @click=${this._launch}>Confirm & Launch</button>
                  <button type="button" class="btn btn-secondary" @click=${() => { this._confirming = false; }}>Cancel</button>
                </div>
              </div>
            `
          : nothing}

        ${this._showFallback
          ? html`
              <div class="fallback-panel">
                <div>No desktop app? Run via the <strong>Antigravity CLI</strong> or <a class="download-link" href="https://antigravity.google/download" target="_blank" rel="noopener noreferrer">download Antigravity</a>:</div>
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
