// Obrázková karta s odznaky pro Home Assistant. Velikosti jsou v poměru k šířce karty.
const VERSION = '1.0.0';
const ORANGE = [255, 152, 0], WHITE = [255, 255, 255];
const BADGE = { style: 'kolecko', x: 50, y: 50, size: 100, color: ORANGE, name_position: 'pod',
  text_size: 100, text_color: WHITE, text_background: true, name_width: 12, tap_action: 'auto', animation: true };
const TOGGLE = ['switch', 'light', 'input_boolean', 'fan', 'automation'];

const css = (c, fallback) => Array.isArray(c) ? `rgb(${c.join(',')})` : c || css(fallback || WHITE);
const num = (v, d) => (v === undefined || v === '' || isNaN(Number(v)) ? d : Number(v));
// "39%" i 39 = výška jako procento šířky (stejně jako u picture-elements)
const ratio = v => { const n = parseFloat(v); return n > 0 ? n : 0; };

// Ikona čerpadla: trubka s trojúhelníčky ve směru filtrace a voda protékající čerpadlem.
const PIPE = 'M38 60V31Q38 21 48 21H67Q77 21 77 31V58Q77 68 67 68H44';
const ARROW = 'M-3 -3.6L3.6 0L-3 3.6Z';
const STILL_ARROWS = [[38,44,-90],[38,31,-90],[50,21,0],[65,21,0],[77,35,90],[77,50,90],[70,68,180],[58,68,180]];

function pumpSvg(on, run) {
  const color = on ? '#29b6f6' : '#777';
  const arrows = run
    ? Array.from({ length: 11 }, (_, i) => `<path d="${ARROW}" fill="${color}"><animateMotion path="${PIPE}" rotate="auto" dur="6s" begin="-${(i * 6 / 11).toFixed(3)}s" repeatCount="indefinite"/></path>`).join('')
    : STILL_ARROWS.map(([x, y, r]) => `<path d="${ARROW}" fill="${color}" transform="translate(${x} ${y}) rotate(${r})"/>`).join('');
  const flow = !on ? '' : `<path d="M53 68H48A10 10 0 1 1 38 58V50" fill="none" stroke="#29b6f6" stroke-width="7" pathLength="100" ${run
    ? 'stroke-dasharray="55 45"><animate attributeName="stroke-dashoffset" from="100" to="0" dur="2s" repeatCount="indefinite"/></path>' : '/>'}`;
  const spin = run ? '<animateTransform attributeName="transform" type="rotate" from="0 38 68" to="360 38 68" dur="2s" repeatCount="indefinite"/>' : '';
  return `<svg viewBox="0 0 100 100" aria-hidden="true"><g transform="translate(104.5 0) scale(-1 1)">
    <path d="${PIPE}" fill="none" stroke="#b0bec5" stroke-width="14"/><path d="${PIPE}" fill="none" stroke="#10202c" stroke-width="10"/>${arrows}
    <path d="M25 87H51L47 80H29Z" fill="#78909c"/><rect x="31" y="48" width="14" height="5" rx="1" fill="#cfd8dc"/><rect x="52" y="61" width="5" height="14" rx="1" fill="#cfd8dc"/>
    <circle cx="38" cy="68" r="16" fill="#263238" stroke="#cfd8dc" stroke-width="2.5"/>${flow}
    <g fill="${on ? '#fff' : '#999'}">${spin}${[0, 120, 240].map(a => `<path transform="rotate(${a} 38 68)" d="M38 66C34 61 36 56 42 57C45 61 43 65 39 68Z"/>`).join('')}</g>
    <circle cx="38" cy="68" r="3" fill="${color}"/></g></svg>`;
}

class ObrazkovaKarta extends HTMLElement {
  // Animace běží jen tehdy, když je karta vidět.
  connectedCallback() {
    this._onPage = () => this.playback();
    document.addEventListener('visibilitychange', this._onPage);
    if (window.IntersectionObserver) {
      this._observer = new IntersectionObserver(entries => {
        this._hidden = !entries[entries.length - 1].isIntersecting;
        this.playback();
      });
      this._observer.observe(this);
    }
  }

  disconnectedCallback() {
    document.removeEventListener('visibilitychange', this._onPage);
    this._observer?.disconnect();
  }

  playback() {
    const pause = this._hidden || document.hidden;
    this.shadowRoot?.querySelectorAll('.cerpadlo svg').forEach(svg => (pause ? svg.pauseAnimations() : svg.unpauseAnimations()));
  }

  setConfig(config) {
    if (config.badges && !Array.isArray(config.badges)) throw new Error('badges musí být seznam');
    this.config = config;
    this.badges = (config.badges || []).map(b => ({ ...BADGE, ...b }));
    this.shadowRoot || this.attachShadow({ mode: 'open' });
    this.build();
    if (this._hass) this.hass = this._hass;
  }

  build() {
    const h = ratio(this.config.aspect_ratio);
    this.shadowRoot.innerHTML = `<style>
      ha-card { overflow: hidden; }
      .wrap { position: relative; container-type: inline-size; min-height: 40px; }
      img { display: block; width: 100%; height: auto; }
      .fixed img { position: absolute; inset: 0; height: 100%; object-fit: cover; }
      .error { position: absolute; inset: 0; display: flex; align-items: center; justify-content: center; text-align: center; padding: 8px; }
      .badge { position: absolute; width: 0; height: 0; }
      .body { position: absolute; transform: translate(-50%, -50%); display: flex; flex-direction: column; align-items: center; justify-content: center;
        box-sizing: border-box; cursor: pointer; color: #fff; white-space: nowrap; font-family: var(--primary-font-family, sans-serif); }
      .none .body { cursor: default; }
      .kolecko .body { width: calc(var(--s) * 10cqw); height: calc(var(--s) * 10cqw); border-radius: 50%;
        border: calc(var(--s) * .5cqw) solid var(--c); background: rgba(28,28,40,.85); }
      .kolecko .value { font-size: calc(var(--s) * 3.3cqw); line-height: 1; }
      .kolecko .unit { position: absolute; bottom: calc(var(--s) * -1.3cqw); background: var(--c); border-radius: 9em; padding: 0 .8em;
        font-size: calc(var(--s) * 1.9cqw); font-weight: bold; line-height: 1.5; }
      .box .body { padding: calc(var(--s) * 1cqw) calc(var(--s) * 2cqw); border-radius: calc(var(--s) * 2cqw);
        border: calc(var(--s) * .35cqw) solid var(--c); background: rgba(28,28,40,.75); font-size: calc(var(--s) * 3.3cqw); }
      .ikona .body { width: calc(var(--s) * 8cqw); height: calc(var(--s) * 8cqw); border-radius: 50%; background: rgba(28,28,40,.8);
        border: calc(var(--s) * .4cqw) solid var(--c); }
      .cerpadlo .body { width: calc(var(--s) * 10cqw); height: calc(var(--s) * 10cqw); border-radius: 50%;
        border: calc(var(--s) * .5cqw) solid var(--c); background: rgba(28,28,40,.85); }
      .cerpadlo svg { display: block; width: 100%; height: 100%; }
      .ikona ha-icon { display: flex; color: var(--c); --mdc-icon-size: calc(var(--s) * 4.8cqw); }
      .name { position: absolute; left: 0; width: max-content; max-width: calc(var(--nw) * var(--t) * 1cqw); white-space: normal; text-align: center; transform: translateX(min(max(-50%, calc(var(--x) * -1cqw)), calc((100 - var(--x)) * 1cqw - 100%))); cursor: pointer; line-height: 1.3;
        font: calc(var(--t) * 2.6cqw)/1.3 var(--primary-font-family, sans-serif); color: var(--tc); text-shadow: 0 0 3px #000, 0 0 3px #000; }
      .name.bg { background: rgba(0,0,0,.6); border-radius: .5em; padding: 0 .5em; text-shadow: none; }
      .pod .name { top: calc(var(--half) + 1.6cqw); }
      .nad .name { bottom: calc(var(--half) + .8cqw); }
    </style>
    <ha-card><div class="wrap${h ? ' fixed' : ''}" ${h ? `style="padding-top:${h}%"` : ''}></div></ha-card>`;

    const wrap = this.shadowRoot.querySelector('.wrap');
    const img = wrap.appendChild(document.createElement('img'));
    img.alt = '';
    img.onerror = () => {
      const msg = document.createElement('div');
      msg.className = 'error';
      msg.textContent = `Obrázek nenalezen: ${this.config.image}`;
      wrap.prepend(msg);
    };
    if (this.config.image) img.src = this.config.image;
    else {
      // bez obrázku ukázat nápovědu místo prázdné karty
      img.remove();
      const msg = wrap.appendChild(document.createElement('div'));
      msg.className = 'error';
      msg.textContent = 'V editoru karty zadejte cestu k obrázku, například /local/obrazek.jpg';
      if (!h) wrap.style.minHeight = '160px';
    }

    this.els = this.badges.map(b => {
      const el = wrap.appendChild(document.createElement('div'));
      const s = num(b.size, 100) / 100;
      const half = { kolecko: 5, box: 3.2, ikona: 4, cerpadlo: 5 }[b.style] || 5;
      el.className = `badge ${b.style} ${b.name_position}`;
      el.style.cssText = `--nw:${num(b.name_width, 12)};--x:${num(b.x, 50)};left:${num(b.x, 50)}%;top:${num(b.y, 50)}%;--s:${s};--half:${half * s}cqw;--t:${num(b.text_size, 100) / 100};--tc:${css(b.text_color)}`;
      const body = el.appendChild(document.createElement('div'));
      body.className = 'body';
      if (b.style === 'ikona') body.appendChild(document.createElement('ha-icon'));
      else if (b.style !== 'cerpadlo') {
        body.appendChild(document.createElement('span')).className = 'value';
        if (b.style === 'kolecko') body.appendChild(document.createElement('span')).className = 'unit';
      }
      if (b.name) {
        const name = el.appendChild(document.createElement('div'));
        name.className = `name${b.text_background !== false ? ' bg' : ''}`;
        name.textContent = b.name;
      }
      if (this.action(b) === 'none') el.classList.add('none');
      el.addEventListener('click', () => this.tap(b));
      return el;
    });
  }

  action(b) {
    if (b.tap_action && b.tap_action !== 'auto') return b.tap_action;
    return TOGGLE.includes((b.entity || '').split('.')[0]) ? 'toggle' : 'more-info';
  }

  tap(b) {
    const action = this.action(b);
    if (!b.entity || !this._hass || action === 'none') return;
    if (action === 'toggle') this._hass.callService('homeassistant', 'toggle', { entity_id: b.entity });
    else this.dispatchEvent(new CustomEvent('hass-more-info', { detail: { entityId: b.entity }, bubbles: true, composed: true }));
  }

  set hass(hass) {
    this._hass = hass;
    this.els?.forEach((el, n) => {
      const b = this.badges[n], s = hass.states[b.entity];
      const missing = !s || ['unknown', 'unavailable'].includes(s.state);
      const domain = (b.entity || '').split('.')[0];
      // vypnutý spínač zešedne
      const off = TOGGLE.concat('binary_sensor').includes(domain) && s?.state !== 'on';
      // čerpadlo má i ve vypnutém stavu barevný prstenec (výchozí oranžový)
      const offColor = b.color_off ? css(b.color_off) : b.style === 'cerpadlo' ? css(ORANGE) : '#888';
      el.style.setProperty('--c', missing ? '#888' : off ? offColor : css(b.color, ORANGE));
      el.title = b.name || s?.attributes.friendly_name || b.entity || '';
      if (b.style === 'ikona') {
        el.querySelector('ha-icon').setAttribute('icon', b.icon || s?.attributes.icon || 'mdi:flash');
        return;
      }
      if (b.style === 'cerpadlo') {
        const on = s?.state === 'on';
        const run = on && b.animation !== false && !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        const body = el.querySelector('.body');
        // překreslit jen při změně, jinak by se animace stále spouštěla od začátku
        if (body.dataset.state !== `${on} ${run}`) {
          body.dataset.state = `${on} ${run}`;
          body.innerHTML = pumpSvg(on, run);
          this.playback();
        }
        return;
      }
      const unit = s?.attributes.unit_of_measurement || '';
      let value = missing ? '–' : hass.formatEntityState ? hass.formatEntityState(s) : `${s.state} ${unit}`.trim();
      if (b.style === 'kolecko') {
        if (unit) value = value.replace(unit, '').trim();
        const tag = el.querySelector('.unit');
        tag.textContent = unit;
        tag.hidden = !unit;
      }
      el.querySelector('.value').textContent = value;
    });
  }

  getCardSize() { return 4; }
  getGridOptions() { return { columns: 12, min_columns: 6, rows: 'auto' }; }
  static getConfigElement() { return document.createElement('obrazkova-karta-editor'); }
  static getStubConfig() { return { image: '', aspect_ratio: '', badges: [] }; }
}

const list = o => ({ select: { mode: 'dropdown', options: Object.entries(o).map(([value, label]) => ({ value, label })) } });
const slider = (min, max, step = 1) => ({ number: { min, max, step, mode: 'slider' } });
const MAIN_SCHEMA = [
  { name: 'image', selector: { text: {} } },
  { name: 'aspect_ratio', selector: { text: {} } },
];
const BADGE_SCHEMA = [
  { name: 'entity', selector: { entity: {} } },
  { name: 'style', selector: list({ kolecko: 'Kulatý odznak', box: 'Štítek s hodnotou', ikona: 'Tlačítko s ikonou', cerpadlo: 'Čerpadlo (animované)' }) },
  { name: 'x', selector: slider(0, 100, 0.5) },
  { name: 'y', selector: slider(0, 100, 0.5) },
  { name: 'size', selector: slider(40, 250, 5) },
  { name: 'color', selector: { color_rgb: {} } },
  { name: 'color_off', selector: { color_rgb: {} } },
  { name: 'icon', selector: { icon: {} } },
  { name: 'name', selector: { text: {} } },
  { name: 'name_position', selector: list({ pod: 'Pod odznakem', nad: 'Nad odznakem' }) },
  { name: 'text_size', selector: slider(50, 250, 5) },
  { name: 'name_width', selector: slider(6, 50) },
  { name: 'text_color', selector: { color_rgb: {} } },
  { name: 'text_background', selector: { boolean: {} } },
  { name: 'animation', selector: { boolean: {} } },
  { name: 'tap_action', selector: list({ auto: 'Automaticky', toggle: 'Přepnout', 'more-info': 'Detail entity', none: 'Nic' }) },
];
const LABELS = { image: 'Cesta k obrázku', aspect_ratio: 'Poměr stran (výška v % šířky)', entity: 'Entita', style: 'Vzhled',
  x: 'Vodorovně (%)', y: 'Svisle (%)', size: 'Velikost odznaku (%)', color: 'Barva odznaku', color_off: 'Barva ve vypnutém stavu', icon: 'Ikona (jen tlačítko)',
  name: 'Vlastní název', name_position: 'Umístění názvu', text_size: 'Velikost názvu (%)', name_width: 'Šířka pro zalomení názvu (% karty)', text_color: 'Barva názvu',
  text_background: 'Název s pozadím', tap_action: 'Po klepnutí', animation: 'Animace (jen čerpadlo)' };

class ObrazkovaKartaEditor extends HTMLElement {
  setConfig(config) { this._config = JSON.parse(JSON.stringify(config)); this.render(); }
  set hass(hass) { this._hass = hass; this.shadowRoot?.querySelectorAll('ha-form').forEach(f => { f.hass = hass; }); }

  emit(config) {
    this._config = config;
    this.dispatchEvent(new CustomEvent('config-changed', { detail: { config }, bubbles: true, composed: true }));
    this.render();
  }

  update(n, change) {
    const badges = [...this._config.badges];
    badges[n] = { ...badges[n], ...change };
    this.emit({ ...this._config, badges });
  }

  form(parent, schema, data, onChange) {
    const f = document.createElement('ha-form');
    f.hass = this._hass; f.schema = schema; f.data = data;
    f.computeLabel = s => LABELS[s.name] || s.name;
    f.computeHelper = s => ({ image: 'Soubor z /config/www/ zadejte jako /local/nazev.jpg',
      aspect_ratio: 'Například 39%. Prázdné = podle obrázku.' })[s.name];
    f.addEventListener('value-changed', ev => { ev.stopPropagation(); onChange(ev.detail.value); });
    return parent.appendChild(f);
  }

  title(b, n) { return `${n + 1}. ${b.name || b.entity || 'Nový odznak'}`; }

  render() {
    this.shadowRoot || this.attachShadow({ mode: 'open' });
    const badges = this._config.badges || [];
    const data = [
      { image: this._config.image || '', aspect_ratio: String(this._config.aspect_ratio || '') },
      ...badges.map(b => ({ ...BADGE, color_off: b.style === 'cerpadlo' ? ORANGE : [136, 136, 136], ...b })),
    ];
    // Formuláře se vytvářejí znovu jen při změně počtu odznaků, aby se při psaní neztrácel kurzor.
    if (this._count !== badges.length) this.create(badges, data);
    this.shadowRoot.querySelectorAll('ha-form').forEach((f, n) => { f.data = data[n]; });
    this.shadowRoot.querySelectorAll('summary').forEach((el, n) => { el.textContent = this.title(badges[n], n); });
    this.drawMap(badges);
  }

  create(badges, data) {
    const added = this._count !== undefined && badges.length > this._count;
    this._count = badges.length;
    this.shadowRoot.innerHTML = `<style>
      details { border: 1px solid var(--divider-color,#ccc); border-radius: 8px; padding: 10px; margin: 10px 0; }
      summary { cursor: pointer; font-weight: bold; }
      button { padding: 8px 14px; border-radius: 8px; border: 1px solid var(--divider-color,#ccc); background: none; color: inherit; cursor: pointer; margin: 8px 8px 0 0; }
      .map { position: relative; margin: 12px 0; border-radius: 8px; overflow: hidden; background: #555; }
      .map img { display: block; width: 100%; height: 100%; object-fit: cover; position: absolute; inset: 0; }
      .dot { position: absolute; width: 28px; height: 28px; border-radius: 50%; transform: translate(-50%,-50%); background: #03a9f4; color: #fff;
        border: 2px solid #fff; box-sizing: border-box; display: flex; align-items: center; justify-content: center; font: bold 13px sans-serif; cursor: grab; touch-action: none; }
    </style>`;
    this.form(this.shadowRoot, MAIN_SCHEMA, data[0], v => this.emit({ ...this._config, ...v }));
    this.shadowRoot.appendChild(document.createElement('div')).textContent = 'Umístění: přetáhněte číslo myší nebo prstem.';
    this.shadowRoot.appendChild(document.createElement('div')).className = 'map';

    badges.forEach((b, n) => {
      const p = this.shadowRoot.appendChild(document.createElement('details'));
      p.open = added && n === badges.length - 1;
      p.appendChild(document.createElement('summary'));
      this.form(p, BADGE_SCHEMA, data[n + 1], v => this.update(n, v));
      const button = (text, onClick) => {
        const el = p.appendChild(document.createElement('button'));
        el.textContent = text;
        el.onclick = onClick;
      };
      button('Duplikovat', () => {
        const c = this._config.badges[n];
        this.emit({ ...this._config, badges: [...this._config.badges, { ...c, x: Math.min(100, num(c.x, 50) + 5) }] });
      });
      button('Odstranit', () => this.emit({ ...this._config, badges: this._config.badges.filter((_, i) => i !== n) }));
    });
    const add = this.shadowRoot.appendChild(document.createElement('button'));
    add.textContent = '+ Přidat odznak';
    add.onclick = () => this.emit({ ...this._config, badges: [...(this._config.badges || []), { x: 50, y: 50 }] });
  }

  // Zmenšený náhled s body, které se dají přetahovat.
  drawMap(badges) {
    const map = this.shadowRoot.querySelector('.map');
    map.style.paddingTop = `${ratio(this._config.aspect_ratio) || this._natural || 56}%`;
    let img = map.querySelector('img');
    if (!img) {
      img = map.appendChild(document.createElement('img'));
      img.alt = '';
      img.draggable = false;
      img.onload = () => {
        this._natural = img.naturalHeight / img.naturalWidth * 100;
        if (!ratio(this._config.aspect_ratio)) map.style.paddingTop = `${this._natural}%`;
      };
    }
    if (this._config.image && img.getAttribute('src') !== this._config.image) img.src = this._config.image;
    map.querySelectorAll('.dot').forEach(d => d.remove());

    badges.forEach((b, n) => {
      const dot = map.appendChild(document.createElement('div'));
      dot.className = 'dot';
      dot.textContent = n + 1;
      dot.style.left = `${num(b.x, 50)}%`;
      dot.style.top = `${num(b.y, 50)}%`;
      const position = ev => {
        const r = map.getBoundingClientRect();
        const pct = v => Math.round(Math.min(1, Math.max(0, v)) * 200) / 2;
        return { x: pct((ev.clientX - r.left) / r.width), y: pct((ev.clientY - r.top) / r.height) };
      };
      dot.onpointerdown = ev => {
        ev.preventDefault();
        dot.setPointerCapture(ev.pointerId);
        let last;
        dot.onpointermove = e => { last = position(e); dot.style.left = `${last.x}%`; dot.style.top = `${last.y}%`; };
        // konfigurace se uloží až po puštění
        dot.onpointerup = dot.onpointercancel = () => {
          dot.onpointermove = dot.onpointerup = dot.onpointercancel = null;
          if (last) this.update(n, last);
        };
      };
    });
  }
}

if (!customElements.get('obrazkova-karta')) customElements.define('obrazkova-karta', ObrazkovaKarta);
if (!customElements.get('obrazkova-karta-editor')) customElements.define('obrazkova-karta-editor', ObrazkovaKartaEditor);
window.customCards = window.customCards || [];
if (!window.customCards.some(c => c.type === 'obrazkova-karta'))
  window.customCards.push({ type: 'obrazkova-karta', name: 'Obrázková karta s odznaky', description: 'Vlastní obrázek s nastavitelnými odznaky', preview: false,
    documentationURL: 'https://github.com/GeroComp/obrazkova-karta' });
console.info(`Obrázková karta s odznaky ${VERSION}`);
