// UV Risk Card for Home Assistant
// v1.17 — GUI height + min‑width + triangle base scale; real band gaps; transparent uncolored; outline width; pad; tweaks

/* eslint no-undef: 0 */

// --- robust loader for lit (works without import map) ---
let Lit;
try { Lit = await import('lit'); }
catch (_e1) {
  try { Lit = await import('/local/vendor/lit-2.8.0.js'); }
  catch (_e2) { Lit = await import('https://unpkg.com/lit@2.8.0/index.js?module'); }
}
const { LitElement, html, css, nothing, svg } = Lit;

/* ---------------- i18n + defaults ---------------- */

const I18N = {
  en: {
    current_uv: "Current UV",
    uv_risk: "UV Risk",
    low: "Low",
    moderate: "Moderate",
    high: "High",
    very_high: "Very High",
    extreme: "Extreme",
    name_default: "UV Index",
    editor: {
      entity: "Entity",
      attribute: "Attribute (optional)",
      name: "Name",
      min: "Min",
      max: "Max",
      segments: "Segments",
      decimals: "Decimals",
      gap: "Gap (px between bands)",
      svg_height: "Height (px)",
      gauge_min_width: "Min gauge width (px)",
      base_scale: "Triangle base scale (0.4–1)",
      pad: "Inner pad (px)",
      outline_width: "Outline width (px)",
      language: "Language (auto/en/cs)",
      show_name: "Show name",
      show_risk: "Show risk text",
      colors: "Colors",
      inactive: "Inactive (off)",
      thresholds: "Thresholds",
      max_value: "Max value (≤)",
      risk_key: "Risk key",
      add: "Add threshold",
      reset: "Reset defaults",
    },
  },
  cs: {
    current_uv: "Aktuální UV",
    uv_risk: "Riziko UV",
    low: "Nízké",
    moderate: "Střední",
    high: "Vysoké",
    very_high: "Velmi vysoké",
    extreme: "Extrémní",
    name_default: "UV index",
    editor: {
      entity: "Entita",
      attribute: "Atribut (volitelné)",
      name: "Název",
      min: "Min",
      max: "Max",
      segments: "Segmenty",
      decimals: "Desetinná místa",
      gap: "Mezera mezi pásy (px)",
      svg_height: "Výška (px)",
      gauge_min_width: "Min. šířka gauge (px)",
      base_scale: "Šířka základny trojúhelníku (0.4–1)",
      pad: "Vnitřní odsazení (px)",
      outline_width: "Tloušťka obrysu (px)",
      language: "Jazyk (auto/en/cs)",
      show_name: "Zobrazit název",
      show_risk: "Zobrazit text rizika",
      colors: "Barvy",
      inactive: "Neaktivní (off)",
      thresholds: "Prahy",
      max_value: "Max hodnota (≤)",
      risk_key: "Klíč rizika",
      add: "Přidat práh",
      reset: "Obnovit výchozí",
    },
  },
};

const DEFAULT_COLORS = {
  low: "#2e7d32",
  moderate: "#fbc02d",
  high: "#fb8c00",
  very_high: "#e53935",
  extreme: "#8e24aa",
  off: "#bdbdbd",
};

const DEFAULT_THRESHOLDS = [
  { max: 2, key: "low" },
  { max: 5, key: "moderate" },
  { max: 7, key: "high" },
  { max: 10, key: "very_high" },
  { max: 99, key: "extreme" }, // 11+
];

/* ---------------- utils ---------------- */

const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const parseNum = (v) => {
  if (v === "" || v === null || v === undefined) return undefined;
  const n = Number(v);
  return Number.isFinite(n) ? n : undefined;
};

/* ---------------- Card registration ---------------- */

window.customCards = window.customCards || [];
window.customCards.push({
  type: "uv-risk-card",
  name: "UV Risk Card",
  description: "Triangle gauge for UV index with risk text (EN/CZ).",
  preview: true,
});

/* ---------------- Card ---------------- */

class UvRiskCard extends LitElement {
  static get properties() { return { hass: {}, _config: {}, _lang: {} }; }

  static get styles() {
    return css`
      :host {
        --uv-card-padding: 16px;
        --uv-card-text-color: var(--primary-text-color);
        --uv-muted: var(--secondary-text-color);
        --uv-svg-height: 160px; /* overridable via config */
        display: block;
      }
      ha-card { padding: var(--uv-card-padding); }
      .wrap {
        display: grid;
        grid-template-columns: 1fr auto;
        gap: 16px;
        align-items: center;
      }
      .gauge { min-width: 260px; }
      .right { display: flex; flex-direction: column; align-items: flex-start; line-height: 1.2; }
      .label { color: var(--uv-muted); text-transform: uppercase; font-size: 0.8rem; letter-spacing: .06em; }
      .value { font-weight: 700; font-size: 1.8rem; color: var(--uv-card-text-color); margin: 2px 0 10px; }
      .risk { color: var(--uv-muted); text-transform: uppercase; font-size: 0.9rem; letter-spacing: .06em; }
      .name { margin-bottom: 10px; font-weight: 600; }
      svg { width: 100%; height: var(--uv-svg-height); display:block; }
      svg .uv-seg { vector-effect: non-scaling-stroke; opacity: 1; fill-opacity: 1; }
    `;
  }

  setConfig(config) {
    if (!config || !config.entity) throw new Error("Please set 'entity' (sensor with UV index).");

    const minRaw = parseNum(config.min);
    const maxRaw = parseNum(config.max);
    let min = Number.isFinite(minRaw) ? minRaw : 0;
    let max = Number.isFinite(maxRaw) ? maxRaw : 12;
    if (!(max > min)) max = min + 12;

    const segRaw = parseNum(config.segments);
    const segments = Math.max(1, Number.isFinite(segRaw) ? Math.floor(segRaw) : 12);

    const decRaw = parseNum(config.decimals);
    const decimals = Math.max(0, Number.isFinite(decRaw) ? Math.floor(decRaw) : 0);

    const svgHRaw = parseNum(config.svg_height);
    const svg_height = Number.isFinite(svgHRaw) ? Math.floor(svgHRaw) : undefined;

    const gapRaw = parseNum(config.gap);
    const gap = Math.max(0, Number.isFinite(gapRaw) ? gapRaw : 2);

    const gmwRaw = parseNum(config.gauge_min_width);
    const gauge_min_width = Number.isFinite(gmwRaw) ? Math.max(120, Math.floor(gmwRaw)) : undefined;

    const padRaw = parseNum(config.pad);
    const pad = Number.isFinite(padRaw) ? Math.max(0, Math.floor(padRaw)) : 4;

    const bwRaw = parseNum(config.outline_width);
    const outline_width = Number.isFinite(bwRaw) ? Math.max(0, Number(bwRaw)) : 1;

    const bsRaw = Number(config.base_scale);
    const base_scale = Number.isFinite(bsRaw) ? clamp(bsRaw, 0.4, 1) : 1;

    this._config = {
      type: 'custom:uv-risk-card',
      name: config.name ?? null,
      entity: config.entity,
      attribute: config.attribute || null,
      min, max, segments, decimals,
      svg_height, gauge_min_width, gap, pad, outline_width, base_scale,
      thresholds: (config.thresholds && Array.isArray(config.thresholds) && config.thresholds.length)
        ? [...config.thresholds].sort((a,b)=>a.max-b.max)
        : DEFAULT_THRESHOLDS,
      colors: { ...DEFAULT_COLORS, ...(config.colors || {}) },
      language: config.language ?? "auto",
      show_name: config.show_name ?? true,
      show_risk: config.show_risk ?? true,
    };
  }

  getCardSize() { return 3; }

  _t(key) {
    const lang =
      (this._config.language === "auto" ? this.hass?.locale?.language : this._config.language) || "en";
    const used = ["cs", "en"].includes(lang) ? lang : "en";
    return (I18N[used] && I18N[used][key]) ?? key;
  }

  _readValue() {
    const st = this.hass?.states?.[this._config.entity];
    if (!st) return NaN;

    // 1) explicit attribute from config
    if (this._config.attribute) {
      const raw = st.attributes?.[this._config.attribute];
      const n = Number(raw);
      if (Number.isFinite(n)) return n;
    }

    // 2) attempt numeric state
    {
      const n = Number(st.state);
      if (Number.isFinite(n)) return n;
    }

    // 3) common attribute keys
    for (const k of ['uv_index', 'uv', 'uvi', 'uvIndex']) {
      const raw = st.attributes?.[k];
      const n = Number(raw);
      if (Number.isFinite(n)) return n;
    }

    // 4) extract number from strings like "6 UVI" or "index: 7.3"
    for (const raw of [this._config.attribute && st.attributes?.[this._config.attribute], st.state]) {
      if (raw != null) {
        const m = String(raw).match(/-?\d+(?:[.,]\d+)?/);
        if (m) {
          const n = Number(m[0].replace(',', '.'));
          if (Number.isFinite(n)) return n;
        }
      }
    }

    return NaN;
  }

  render() {
    if (!this.hass) return nothing;

    const raw = this._readValue();
    const value = Number.isFinite(raw) ? raw : 0;

    const { min, max, segments, decimals } = this._config;
    const vClamped = clamp(value, min, max);
    const frac = (vClamped - min) / (max - min);
    let coloredCount = Math.round(frac * segments);
    if (value > min && coloredCount === 0) coloredCount = 1; // show at least 1 band for small >min values

    const bucket =
      this._config.thresholds.find((t) => value <= t.max) ||
      this._config.thresholds[this._config.thresholds.length - 1];
    const colorKey = bucket.key;
    const color = this._config.colors[colorKey] || DEFAULT_COLORS[colorKey];
    const riskText = this._t(colorKey);

    const gaugeStyle = [
      this._config.svg_height ? `--uv-svg-height:${this._config.svg_height}px` : '',
      this._config.gauge_min_width ? `min-width:${this._config.gauge_min_width}px` : ''
    ].filter(Boolean).join(';');

    return html`
      <ha-card>
        ${this._config.show_name ? html`<div class="name">${this._config.name ?? this._t("name_default")}</div>` : nothing}
        <div class="wrap">
          <div class="gauge" style=${gaugeStyle || nothing}>
            ${this._triangleSvg(segments, coloredCount)}
          </div>
          <div class="right">
            <div class="label">${this._t("current_uv")}</div>
            <div class="value">${Number(value).toFixed(decimals)}</div>
            ${this._config.show_risk
              ? html`<div class="label">${this._t("uv_risk")}</div>
                     <div class="risk" style="color:${color}">${riskText}</div>` : nothing}
          </div>
        </div>
      </ha-card>
    `;
  }

  /**
   * Triangle bands with real gaps and configurable base width/outline.
   */
  _triangleSvg(segments, coloredCount) {
    // base geometry config
    const width = 200;
    const height = this._config.svg_height || 160; // viewBox height follows desired pixel height by default
    const pad = Math.max(0, Number(this._config.pad ?? 4));
    const topY = pad;
    const baseY = height - pad;
    const cx = width / 2;

    const baseScale = clamp(Number(this._config.base_scale ?? 1), 0.4, 1); // 1 = full width, 0.4 = slim triangle
    const halfBaseMax = (width - 2 * pad) / 2;
    const halfBase = halfBaseMax * baseScale;

    const seg = Math.max(1, Number.isFinite(segments) ? Math.floor(segments) : 12);
    const bandH = (baseY - topY) / seg;

    const gapCfg = Math.max(0, Number(this._config.gap ?? 2));
    const gap = Math.min(gapCfg, Math.max(0, bandH - 0.2));
    const g2 = gap / 2;

    const { min, max } = this._config;
    const ths = this._config.thresholds;
    const colors = this._config.colors;

    // helper: x position on left/right edge for a given y
    const xLeft = (y) => cx - halfBase * ((y - topY) / (baseY - topY));
    const xRight = (y) => cx + halfBase * ((y - topY) / (baseY - topY));

    const bands = [];
    for (let i = 0; i < seg; i++) {
      const yTopRaw = baseY - (i + 1) * bandH;
      const yBottomRaw = baseY - i * bandH;

      const yTop = yTopRaw + (i === seg - 1 ? 0 : g2);
      const yBottom = yBottomRaw - (i === 0 ? 0 : g2);
      if (yBottom <= yTop) continue; // skip if gap eats the band completely

      const x1 = xLeft(yTop);
      const x2 = xRight(yTop);
      const x3 = xRight(yBottom);
      const x4 = xLeft(yBottom);

      const bandValue = min + (i + 1) * (max - min) / seg;

      let fillColor = 'none'; // uncolored = transparent
      if (i < coloredCount) {
        const th = ths.find(t => bandValue <= t.max) || ths[ths.length - 1];
        fillColor = colors[th.key] || colors.off;
      }

      bands.push({ d: `M ${x1},${yTop} L ${x2},${yTop} ${x3},${yBottom} ${x4},${yBottom} Z`, fill: fillColor });
    }

    const outlineWidth = Number(this._config.outline_width ?? 1);
    const xBL = xLeft(baseY);
    const xBR = xRight(baseY);

    return svg`
      <svg viewBox="0 0 ${width} ${height}" role="img" aria-label="UV index gauge">
        ${bands.map(b => svg`<path class="uv-seg" d="${b.d}" fill="${b.fill}" stroke="none"></path>`)}
        <!-- Outline on top -->
        <path d="M ${cx},${topY} L ${xBR},${baseY} ${xBL},${baseY} Z"
              fill="none"
              stroke="var(--divider-color, #9e9e9e)"
              stroke-width="${outlineWidth}"/>
      </svg>
    `;
  }
}

customElements.define("uv-risk-card", UvRiskCard);

/* ---------------- GUI EDITOR (standard HA controls) ---------------- */

class UvRiskCardEditor extends LitElement {
  static get properties() { return { hass: {}, _config: {} }; }

  constructor() {
    super();
    this._config = { type: 'custom:uv-risk-card' };
    this._keys = ["low", "moderate", "high", "very_high", "extreme"];
  }

  setConfig(config) {
    const num = (v, dflt) => {
      const n = parseNum(v);
      return Number.isFinite(n) ? n : dflt;
    };
    const merged = {
      type: 'custom:uv-risk-card',
      entity: config.entity || "",
      attribute: config.attribute || "",
      name: config.name ?? "",
      min: num(config.min, 0),
      max: num(config.max, 12),
      segments: Math.max(1, Math.floor(num(config.segments, 12))),
      decimals: Math.max(0, Math.floor(num(config.decimals, 0))),
      gap: Math.max(0, Math.floor(num(config.gap, 2))),
      svg_height: parseNum(config.svg_height),
      gauge_min_width: parseNum(config.gauge_min_width),
      base_scale: Number.isFinite(Number(config.base_scale)) ? Number(config.base_scale) : 1,
      pad: Math.max(0, Math.floor(num(config.pad, 4))),
      outline_width: num(config.outline_width, 1),
      language: config.language ?? "auto",
      show_name: config.show_name ?? true,
      show_risk: config.show_risk ?? true,
      colors: {
        low: (config.colors && config.colors.low) || DEFAULT_COLORS.low,
        moderate: (config.colors && config.colors.moderate) || DEFAULT_COLORS.moderate,
        high: (config.colors && config.colors.high) || DEFAULT_COLORS.high,
        very_high: (config.colors && config.colors.very_high) || DEFAULT_COLORS.very_high,
        extreme: (config.colors && config.colors.extreme) || DEFAULT_COLORS.extreme,
        off: (config.colors && config.colors.off) || DEFAULT_COLORS.off,
      },
      thresholds: (config.thresholds && Array.isArray(config.thresholds) && config.thresholds.length)
        ? [...config.thresholds].sort((a, b) => a.max - b.max)
        : [...DEFAULT_THRESHOLDS],
    };
    if (!(merged.max > merged.min)) merged.max = merged.min + 12;
    this._config = merged;
  }

  render() {
    if (!this.hass) return nothing;
    const ed = (k) => {
      const lang = this.hass?.locale?.language;
      const used = ["cs", "en"].includes(lang) ? lang : "en";
      return I18N[used]?.editor?.[k] ?? I18N.en.editor[k] ?? k;
    };

    return html`
      <div class="editor">
        <div class="row">
          <label>${ed('entity')}</label>
          <ha-entity-picker
            .hass=${this.hass}
            .value=${this._config.entity}
            .includeDomains=${['sensor','weather','number']}
            allow-custom-entity
            @value-changed=${(e)=>this._update('entity', e.detail.value)}
          ></ha-entity-picker>
        </div>

        ${this._text(ed('attribute'), 'attribute', this._config.attribute, 'uv_index')}
        ${this._text(ed('name'), 'name', this._config.name)}
        ${this._num(ed('min'), 'min', this._config.min, {min: -50})}
        ${this._num(ed('max'), 'max', this._config.max, {min: -49})}
        ${this._num(ed('segments'), 'segments', this._config.segments, {min:1, step:1})}
        ${this._num(ed('decimals'), 'decimals', this._config.decimals, {min:0, step:1})}
        ${this._num(ed('gap'), 'gap', this._config.gap, {min:0, step:1})}
        ${this._num(ed('svg_height'), 'svg_height', this._config.svg_height, {min:80, step:1})}
        ${this._num(ed('gauge_min_width'), 'gauge_min_width', this._config.gauge_min_width, {min:120, step:10})}
        ${this._num(ed('base_scale'), 'base_scale', this._config.base_scale, {min:0.4, max:1, step:0.05})}
        ${this._num(ed('pad'), 'pad', this._config.pad, {min:0, step:1})}
        ${this._num(ed('outline_width'), 'outline_width', this._config.outline_width, {min:0, step:0.5})}
        ${this._text(ed('language'), 'language', this._config.language, 'auto')}

        <mwc-formfield .label=${ed('show_name')}>
          <mwc-switch
            ?checked=${this._config.show_name ?? true}
            @change=${(e) => this._update("show_name", e.target.checked)}
          ></mwc-switch>
        </mwc-formfield>
        <mwc-formfield .label=${ed('show_risk')}>
          <mwc-switch
            ?checked=${this._config.show_risk ?? true}
            @change=${(e) => this._update("show_risk", e.target.checked)}
          ></mwc-switch>
        </mwc-formfield>

        <div class="section-title">${ed('colors')}</div>
        ${this._colorRow("Low", "low")}
        ${this._colorRow("Moderate", "moderate")}
        ${this._colorRow("High", "high")}
        ${this._colorRow("Very High", "very_high")}
        ${this._colorRow("Extreme", "extreme")}
        ${this._colorRow(ed('inactive'), "off")}

        <div class="section-title">${ed('thresholds')}</div>
        ${this._thresholdsTable(ed('max_value'), ed('risk_key'))}
        <div class="btns">
          <mwc-button @click=${this._addThreshold}>${ed('add')}</mwc-button>
          <mwc-button @click=${this._resetThresholds}>${ed('reset')}</mwc-button>
        </div>
      </div>
    `;
  }

  /* ---------- UI helpers ---------- */

  _text(label, key, value, placeholder='') {
    return html`
      <div class="row">
        <label>${label}</label>
        <ha-textfield
          .value=${value ?? ''}
          .placeholder=${placeholder}
          @input=${(e)=>this._update(key, e.target.value)}
        ></ha-textfield>
      </div>
    `;
  }
  _num(label, key, value, opts={}) {
    return html`
      <div class="row">
        <label>${label}</label>
        <ha-textfield
          type="number"
          .value=${value === undefined || value === null ? '' : String(value)}
          .min=${opts.min ?? undefined}
          .max=${opts.max ?? undefined}
          .step=${opts.step ?? 'any'}
          @input=${(e)=>{
            const v = e.target.value;
            if (v === '') { this._update(key, undefined); return; }
            this._update(key, Number(v));
          }}
        ></ha-textfield>
      </div>
    `;
  }
  _colorRow(label, key) {
    const val = (this._config.colors && this._config.colors[key]) || "#000000";
    return html`
      <div class="row">
        <label>${label}</label>
        <input type="color" .value=${val} @input=${(e) => this._updateNested("colors", key, e.target.value)} />
      </div>
    `;
  }
  _thresholdsTable(lblMax, lblKey) {
    const ths = this._config.thresholds || [];
    return html`
      <div class="table">
        <div class="thead">
          <div>${lblMax}</div>
          <div>${lblKey}</div>
          <div></div>
        </div>
        ${ths.map(
          (t, i) => html`
            <div class="trow">
              <div>
                <ha-textfield type="number" .value=${String(t.max ?? 0)}
                  @input=${(e) => this._updateThreshold(i, "max", Number(e.target.value))}></ha-textfield>
              </div>
              <div>
                <select .value=${t.key} @change=${(e) => this._updateThreshold(i, "key", e.target.value)}>
                  ${this._keys.map((k) => html`<option value=${k}>${k}</option>`)}
                </select>
              </div>
              <div class="actions">
                <mwc-button dense @click=${() => this._removeThreshold(i)}>Remove</mwc-button>
              </div>
            </div>
          `
        )}
      </div>
    `;
  }

  /* ---------- state updates ---------- */

  _update(key, val) {
    let next = { ...this._config, [key]: val };
    if (key === 'segments') next.segments = Math.max(1, Math.floor(parseNum(val) ?? 12));
    if (key === 'decimals') next.decimals = Math.max(0, Math.floor(parseNum(val) ?? 0));
    if (key === 'gap') next.gap = Math.max(0, Math.floor(parseNum(val) ?? 2));
    if (key === 'svg_height') next.svg_height = Number.isFinite(val) ? Math.max(50, Math.floor(val)) : undefined;
    if (key === 'gauge_min_width') next.gauge_min_width = Number.isFinite(val) ? Math.max(120, Math.floor(val)) : undefined;
    if (key === 'base_scale') next.base_scale = clamp(Number(val), 0.4, 1);
    if (key === 'pad') next.pad = Math.max(0, Math.floor(parseNum(val) ?? 4));
    if (key === 'outline_width') next.outline_width = Math.max(0, Number(val) || 0);
    if (key === 'min' || key === 'max') {
      const min = parseNum(key==='min'?val:next.min); const max = parseNum(key==='max'?val:next.max);
      if (!(Number.isFinite(min) && Number.isFinite(max) && max > min)) {
        next.min = Number.isFinite(min) ? min : 0;
        next.max = Number.isFinite(max) ? max : (next.min + 12);
        if (!(next.max > next.min)) next.max = next.min + 12;
      }
    }
    this._config = next;
    this._emit();
  }

  _updateNested(section, key, val) {
    const next = { ...(this._config[section] || {}) };
    next[key] = val;
    this._config = { ...this._config, [section]: next };
    this._emit();
  }

  _updateThreshold(index, field, val) {
    const ths = [...(this._config.thresholds || [])];
    ths[index] = { ...ths[index], [field]: val };
    const cleaned = ths.filter((t) => Number.isFinite(t.max) && t.key).sort((a, b) => a.max - b.max);
    this._config = { ...this._config, thresholds: cleaned };
    this._emit();
  }

  _removeThreshold(index) {
    const ths = [...(this._config.thresholds || [])];
    ths.splice(index, 1);
    this._config = { ...this._config, thresholds: ths };
    this._emit();
  }

  _addThreshold = () => {
    const ths = [...(this._config.thresholds || [])];
    const lastMax = ths.length ? ths[ths.length - 1].max : 0;
    ths.push({ max: lastMax + 1, key: "low" });
    this._config = { ...this._config, thresholds: ths };
    this._emit();
  };

  _resetThresholds = () => {
    this._config = { ...this._config, thresholds: [...DEFAULT_THRESHOLDS] };
    this._emit();
  }

  _emit() {
    const full = { type: 'custom:uv-risk-card', ...this._config };
    this.dispatchEvent(new CustomEvent("config-changed", { detail: { config: full } }));
  }

  static get styles() {
    return css`
      .row { display: grid; grid-template-columns: 220px 1fr; align-items: center; gap: 12px; margin: 8px 0; }
      .section-title { margin: 18px 0 8px; font-weight: 600; }
      .table { display: grid; gap: 6px; }
      .thead, .trow { display: grid; grid-template-columns: 1fr 1fr auto; gap: 8px; align-items: center; }
      .thead { font-size: .9em; color: var(--secondary-text-color); }
      .actions { text-align: right; }
      select, input[type="color"] { width: 100%; min-height: 36px; }
      .btns { display: flex; gap: 8px; margin-top: 8px; }
    `;
  }
}
customElements.define("uv-risk-card-editor", UvRiskCardEditor);

/* ---------------- Hooks for HA ---------------- */

UvRiskCard.getConfigElement = () => document.createElement("uv-risk-card-editor");
UvRiskCard.getStubConfig = () => ({ entity: "sensor.uv_index" });

/* ---------------- Console banner ---------------- */

console.info(
  `%c UV-RISK-CARD %c v1.17 loaded `,
  "color: white; background: #8e24aa; font-weight: bold; padding:2px 4px;",
  "color: #222; background: #eee; padding:2px 4px;"
);
