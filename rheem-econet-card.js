/**
 * Rheem EcoNet water heater card for Home Assistant.
 *
 *   type: custom:rheem-econet-card
 *   entity: water_heater.your_water_heater
 *
 * Styled after Bubble Card by Clooos (https://github.com/Clooos/Bubble-Card) and
 * follows its theme variables, but does not need it. Bubble Card's license is below.
 *
 * The other EcoNet entities are found from the water heater's entity id.
 * If you renamed any, set them under `entities:` (keys are in ENTITY_MAP).
 */

/*
 * The theme variable fallbacks in STYLE come from Bubble Card, used under this license:
 *
 * MIT License
 *
 * Copyright (c) 2023 Cloos
 *
 * Permission is hereby granted, free of charge, to any person obtaining a copy
 * of this software and associated documentation files (the "Software"), to deal
 * in the Software without restriction, including without limitation the rights
 * to use, copy, modify, merge, publish, distribute, sublicense, and/or sell
 * copies of the Software, and to permit persons to whom the Software is
 * furnished to do so, subject to the following conditions:
 *
 * The above copyright notice and this permission notice shall be included in all
 * copies or substantial portions of the Software.
 *
 * THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR
 * IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,
 * FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE
 * AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER
 * LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM,
 * OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE
 * SOFTWARE.
 */
const VERSION = "1.0.0";

// key: [domain, possible entity id suffixes]
const ENTITY_MAP = {
  running: ["binary_sensor", ["running"]],
  valve: ["binary_sensor", ["shutoff_valve"]],
  alerts: ["sensor", ["alert_count"]],
  hot_water: ["sensor", ["available_hot_water"]],
  compressor: ["sensor", ["compressor_health"]],
  energy: ["sensor", ["energy_usage_today", "power_usage_today"]],
  override: ["sensor", ["override_status"]],
  running_state: ["sensor", ["running_state"]],
  tank_health: ["sensor", ["tank_health"]],
  water: ["sensor", ["water_usage_today"]],
};

const MODES = {
  off: ["Off", "mdi:power"],
  electric: ["Electric", "mdi:lightning-bolt"],
  eco: ["Eco", "mdi:leaf"],
  heat_pump: ["Heat pump", "mdi:heat-pump"],
  high_demand: ["High demand", "mdi:speedometer"],
  performance: ["Performance", "mdi:rocket-launch"],
  gas: ["Gas", "mdi:fire"],
};

const TILES = [
  ["energy", "Energy today", "mdi:lightning-bolt"],
  ["water", "Water today", "mdi:water"],
  ["tank_health", "Tank health", "mdi:heart-pulse"],
  ["compressor", "Compressor", "mdi:heat-pump"],
  ["valve", "Water valve", "mdi:pipe-valve"],
];

const AWAY_MODE_FEATURE = 4;
const SEND_DELAY = 900; // wait for the last +/- tap before sending
const PENDING_TIMEOUT = 15000; // then show whatever the heater reports
const CONFIRM_TIMEOUT = 4000;

// EcoNet reports missing values as unknown, blank or None.
const hasValue = (value) =>
  value !== undefined &&
  value !== null &&
  !["", "unknown", "unavailable", "none"].includes(String(value).trim().toLowerCase());

const numberOf = (value) =>
  hasValue(value) && Number.isFinite(Number(value)) ? Number(value) : null;

const sentence = (text) => {
  const clean = String(text).trim().replace(/_/g, " ");
  return clean.charAt(0).toUpperCase() + clean.slice(1);
};

const STYLE = `
  :host { display: block;
    --hot: var(--rheem-hot-color, #f4792b);
    --alert: var(--error-color, #db4437);
    --radius: var(--bubble-border-radius, calc(var(--row-height, 56px) / 2));
    --outer: var(--bubble-main-background-color, var(--background-color-2, var(--secondary-background-color)));
    --inner: var(--bubble-icon-background-color, var(--bubble-secondary-background-color,
      var(--card-background-color, var(--ha-card-background)))); }
  ha-card { display: grid; gap: 8px; container-type: inline-size; padding: 0; background: none;
    border: 0; box-shadow: none; color: var(--primary-text-color); }
  button { font: inherit; color: inherit; background: none; border: 0; padding: 0; margin: 0;
    cursor: pointer; text-align: inherit; -webkit-tap-highlight-color: transparent; }
  button:focus-visible { outline: 2px solid var(--primary-color); outline-offset: 2px; }
  button:disabled { cursor: default; opacity: .45; }
  [hidden] { display: none !important; }

  .bubble { box-sizing: border-box; min-width: 0; background: var(--outer);
    border: var(--bubble-border, none); border-radius: var(--radius);
    box-shadow: var(--bubble-box-shadow, none); }
  .pill { display: flex; align-items: center; gap: 10px; width: 100%; min-height: 56px;
    padding: 7px 16px 7px 7px; }
  .icon { width: 42px; height: 42px; flex-shrink: 0; display: grid; place-items: center;
    border-radius: var(--bubble-icon-border-radius, var(--bubble-border-radius, 50%));
    background: var(--inner); }
  .icon ha-icon { --mdc-icon-size: 22px; }
  .text { min-width: 0; }
  .title, .detail { display: block; line-height: 18px; overflow: hidden; text-overflow: ellipsis;
    white-space: nowrap; }
  .title { font-size: 13px; font-weight: 600; }
  .detail { font-size: 12px; opacity: .7; }
  .heating .head .icon { background: var(--hot); color: #1c1c1c; }
  .notice { background: color-mix(in srgb, var(--alert) 18%, var(--outer)); font-size: 13px; }
  .notice .icon { color: var(--alert); }

  .body { display: grid; grid-template-columns: minmax(0, 2fr) minmax(0, 3fr); gap: 16px;
    align-items: center; padding: 16px; }
  .tank { display: block; width: 100%; }
  .tank svg { display: block; width: 100%; max-width: 150px; height: auto; margin: 0 auto; overflow: visible; }
  .line { fill: none; stroke: currentColor; stroke-width: 2; stroke-linecap: round; stroke-linejoin: round; }
  .thin { stroke-width: 1.25; opacity: .55; }
  .solid { fill: var(--outer); }
  .shell { fill: var(--inner); }
  .level { transition: transform .8s ease; }
  .fill { fill: var(--hot); fill-opacity: .32; }
  .surface { fill: none; stroke: var(--hot); stroke-width: 2; }
  .idle-off .fill { fill: currentColor; fill-opacity: .12; }
  .idle-off .surface { stroke: currentColor; stroke-opacity: .4; }
  .display { fill: currentColor; font-size: 13px; font-weight: 600; text-anchor: middle; }
  .coil { stroke: var(--hot); stroke-width: 3; opacity: 0; }
  .heating .coil { opacity: 1; animation: glow 2.4s ease-in-out infinite; }
  .valve-closed .shutoff { stroke: var(--alert); fill: var(--alert); }
  @keyframes glow { 50% { opacity: .5; } }

  .controls { display: grid; gap: 8px; min-width: 0; }
  .hot { padding: 0 4px 8px; }
  .big { font-size: 36px; line-height: 1.1; font-weight: 600; font-variant-numeric: tabular-nums; }
  .hot .sub { font-size: 13px; opacity: .7; margin-top: 2px; }
  .setpoint { display: flex; align-items: center; justify-content: space-between; height: 44px;
    border-radius: var(--bubble-sub-button-border-radius, var(--radius)); background: var(--inner); }
  .target { font-size: 15px; font-weight: 600; font-variant-numeric: tabular-nums; }
  .target.pending { opacity: .6; }
  .step { width: 44px; height: 44px; display: grid; place-items: center; border-radius: 50%; }
  .step ha-icon { --mdc-icon-size: 18px; }

  .modes { display: flex; flex-wrap: wrap; gap: 8px; }
  .mode { flex: 1 1 88px; min-height: 40px; padding: 0 10px; display: flex; align-items: center;
    justify-content: center; gap: 6px; font-size: 12px; font-weight: 600; background: var(--inner);
    border-radius: var(--bubble-sub-button-border-radius, var(--radius)); }
  .mode ha-icon { --mdc-icon-size: 18px; flex-shrink: 0; }
  .mode[aria-pressed="true"] { background: var(--hot); color: #1c1c1c; }
  .mode[data-mode="off"][aria-pressed="true"] { background: var(--primary-text-color); color: var(--outer); }
  .mode.confirm { background: color-mix(in srgb, var(--alert) 30%, var(--inner)); }

  .tiles { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 8px; }
  .tile.warn .icon { color: var(--alert); }

  @container (min-width: 620px) { .tiles { grid-template-columns: repeat(4, minmax(0, 1fr)); } }
  @container (max-width: 299px) {
    .body { grid-template-columns: minmax(0, 1fr); }
    .tank svg { max-width: 110px; }
    .tiles { grid-template-columns: minmax(0, 1fr); }
  }
  @media (prefers-reduced-motion: reduce) {
    .level { transition: none; }
    .heating .coil { animation: none; }
  }
`;

// The body of the tank, also used to clip the hot water level.
const TANK = "M18 56Q18 44 64 44T110 56V240Q110 252 64 252T18 240Z";
const TANK_HEIGHT = 220;

const TEMPLATE = `
  <style>${STYLE}</style>
  <ha-card>
    <button class="head bubble pill" data-info="heater">
      <span class="icon"><ha-icon></ha-icon></span>
      <span class="text"><span class="title name"></span><span class="detail status" role="status"></span></span>
    </button>
    <button class="notice bubble pill" hidden>
      <span class="icon"><ha-icon icon="mdi:alert-circle"></ha-icon></span><span class="message"></span>
    </button>
    <div class="body bubble">
      <button class="tank" data-info="hot_water" aria-label="Hot water history">
        <svg viewBox="4 2 128 264" aria-hidden="true">
          <defs><clipPath id="body"><path d="${TANK}"/></clipPath></defs>
          <!-- hot outlet, cold inlet with shutoff valve, junction box -->
          <path class="line" d="M34 47V6M44 46V6M31 30h16v8H31zM84 46V34M94 47V34M84 14V6M94 14V6"/>
          <rect class="line solid" x="56" y="35" width="16" height="11" rx="2"/>
          <rect class="line solid" x="77" y="14" width="24" height="20" rx="3"/>
          <path class="line shutoff" d="M82 19l14 10V19L82 29z"/>
          <!-- feet -->
          <path class="line" d="M30 249v11h12v-9M98 249v11H86v-9"/>
          <!-- tank and hot water -->
          <path class="shell" d="${TANK}"/>
          <g clip-path="url(#body)"><g class="level">
            <path class="fill" d="M10 32Q64 44 118 32V470H10z"/><path class="surface" d="M10 32Q64 44 118 32"/>
          </g></g>
          <path class="line coil" d="M34 150h10l5-8 8 16 8-16 8 16 8-16 5 8h8"/>
          <path class="line" d="${TANK}"/>
          <path class="line thin" d="M18 64Q64 76 110 64M18 230Q64 242 110 230"/>
          <!-- control panel -->
          <rect class="line solid" x="40" y="88" width="48" height="32" rx="5"/>
          <text class="display" x="64" y="108.5"></text>
          <!-- lower access panel -->
          <rect class="line solid" x="46" y="180" width="36" height="32" rx="4"/>
          <path class="line thin" d="M64 185v.01M64 207v.01M54 192h20M54 200h20"/>
          <!-- relief valve and discharge pipe -->
          <path class="line" d="M110 82h8M118 77h9v10h-9zM122 77v-6h7M119.5 87v44M125.5 87v44"/>
          <!-- drain valve -->
          <path class="line" d="M18 222h-7v8M11 222v-5M8 217h6"/>
        </svg>
      </button>
      <div class="controls">
        <button class="hot" data-info="hot_water"><div class="big"></div><div class="sub"></div></button>
        <div class="setpoint" role="group" aria-label="Set temperature">
          <button class="step" data-step="-1" aria-label="Lower set temperature"><ha-icon icon="mdi:minus"></ha-icon></button>
          <div class="target"></div>
          <button class="step" data-step="1" aria-label="Raise set temperature"><ha-icon icon="mdi:plus"></ha-icon></button>
        </div>
        <div class="modes"></div>
      </div>
    </div>
    <div class="tiles"></div>
  </ha-card>
`;

class RheemEconetCard extends HTMLElement {
  static getStubConfig(hass) {
    const ids = Object.keys(hass?.states ?? {}).filter((id) => id.startsWith("water_heater."));
    const econet = ids.find((id) => hass.entities?.[id]?.platform === "econet");
    return { entity: econet ?? ids[0] ?? "" };
  }

  static getConfigForm() {
    const labels = {
      entity: "Water heater",
      name: "Name",
      show_modes: "Show mode buttons",
      show_away: "Show away button",
      hide_unknown: "Hide readings with no data",
    };
    return {
      schema: [
        { name: "entity", required: true, selector: { entity: { domain: "water_heater" } } },
        { name: "name", selector: { text: {} } },
        { name: "show_modes", default: true, selector: { boolean: {} } },
        { name: "show_away", default: true, selector: { boolean: {} } },
        { name: "hide_unknown", selector: { boolean: {} } },
      ],
      computeLabel: (field) => labels[field.name],
    };
  }

  constructor() {
    super();
    this.attachShadow({ mode: "open" }).innerHTML = TEMPLATE;
    this._pending = {};
    this._timers = {};
    this.shadowRoot.addEventListener("click", (event) => this._onClick(event));
  }

  setConfig(config) {
    if (!config?.entity?.startsWith("water_heater.")) {
      throw new Error("Set `entity` to your water heater, for example water_heater.my_water_heater");
    }
    if (this._config && this._config.entity !== config.entity) this._reset();
    this._config = { show_modes: true, show_away: true, hide_unknown: false, ...config };
    this._last = null;
    this._render();
  }

  set hass(hass) {
    this._hass = hass;
    this._render();
  }

  disconnectedCallback() {
    // A change tapped just before leaving the page is still sent.
    if (this._timers.send) this._sendTemperature();
    this._reset();
  }

  getCardSize() {
    return 7;
  }

  getGridOptions() {
    return { columns: 12, min_columns: 6 };
  }

  _reset() {
    Object.values(this._timers).forEach(clearTimeout);
    this._timers = {};
    this._pending = {};
    this._confirmOff = false;
    this._last = null;
  }

  _entityId(key) {
    if (key === "heater") return this._config.entity;
    const custom = this._config.entities?.[key];
    if (custom) return custom;
    const [domain, suffixes] = ENTITY_MAP[key];
    const base = this._config.entity.split(".")[1];
    const ids = suffixes.map((suffix) => `${domain}.${base}_${suffix}`);
    return ids.find((id) => this._hass.states[id]) ?? ids[0];
  }

  _state(key) {
    return this._hass.states[this._entityId(key)];
  }

  // The value just requested, until the heater reports it or the wait runs out.
  _settle(key, actual) {
    if (!(key in this._pending)) return actual;
    if (this._pending[key] === actual && !this._timers.send) {
      this._clearPending(key);
      return actual;
    }
    return this._pending[key];
  }

  _clearPending(key) {
    clearTimeout(this._timers[key]);
    delete this._timers[key];
    delete this._pending[key];
  }

  _request(key, value, service, data) {
    this._pending[key] = value;
    clearTimeout(this._timers[key]);
    const giveUp = () => {
      if (this._pending[key] !== value) return;
      this._clearPending(key);
      this._refresh();
    };
    this._timers[key] = setTimeout(giveUp, PENDING_TIMEOUT);
    this._refresh();
    // Home Assistant shows its own error message when a call fails.
    Promise.resolve(
      this._hass.callService("water_heater", service, { entity_id: this._config.entity, ...data })
    ).catch(giveUp);
  }

  _onClick(event) {
    const button = event.target.closest?.("button");
    if (!button || button.disabled || !this._hass) return;
    const { info, step, mode } = button.dataset;
    if (step) this._stepTemperature(Number(step));
    else if (mode) this._chooseMode(mode);
    else if (button.dataset.away) this._toggleAway();
    else if (info) this._moreInfo(info);
  }

  _moreInfo(key) {
    const entityId = this._entityId(key);
    if (!this._hass.states[entityId]) return;
    this.dispatchEvent(
      new CustomEvent("hass-more-info", { bubbles: true, composed: true, detail: { entityId } })
    );
  }

  _stepTemperature(direction) {
    const { temperature, min_temp, max_temp, target_temp_step } = this._state("heater").attributes;
    const current = this._pending.temperature ?? numberOf(temperature);
    if (current === null) return;
    const next = current + direction * (target_temp_step || 1);
    this._pending.temperature = Math.min(max_temp ?? next, Math.max(min_temp ?? next, next));
    clearTimeout(this._timers.temperature);
    clearTimeout(this._timers.send);
    this._timers.send = setTimeout(() => this._sendTemperature(), SEND_DELAY);
    this._refresh();
  }

  _sendTemperature() {
    clearTimeout(this._timers.send);
    delete this._timers.send;
    const temperature = this._pending.temperature;
    if (temperature === numberOf(this._state("heater")?.attributes.temperature)) {
      this._clearPending("temperature");
      this._refresh();
      return;
    }
    this._request("temperature", temperature, "set_temperature", { temperature });
  }

  _chooseMode(mode) {
    const current = this._pending.mode ?? this._state("heater").state;
    clearTimeout(this._timers.confirm);
    if (mode === "off" && current !== "off" && !this._confirmOff) {
      this._confirmOff = true;
      this._timers.confirm = setTimeout(() => {
        this._confirmOff = false;
        this._refresh();
      }, CONFIRM_TIMEOUT);
      this._refresh();
      return;
    }
    this._confirmOff = false;
    if (mode === current) this._refresh();
    else this._request("mode", mode, "set_operation_mode", { operation_mode: mode });
  }

  _toggleAway() {
    const away = !(this._pending.away ?? this._state("heater").attributes.away_mode === "on");
    this._request("away", away, "set_away_mode", { away_mode: away });
  }

  _refresh() {
    this._last = null;
    this._render();
  }

  _render() {
    if (!this._hass || !this._config) return;
    const keys = ["heater", ...Object.keys(ENTITY_MAP)];
    const states = keys.map((key) => this._state(key));
    if (this._last && states.every((state, i) => state === this._last[i])) return;
    this._last = states;

    const $ = (selector) => this.shadowRoot.querySelector(selector);
    const heater = states[0];
    const attrs = heater?.attributes ?? {};
    const online = Boolean(heater) && heater.state !== "unavailable";
    const mode = online ? this._settle("mode", heater.state) : null;
    const away = this._settle("away", attrs.away_mode === "on");
    const heating = online && this._state("running")?.state === "on";

    $(".name").textContent = this._config.name || attrs.friendly_name || "Water heater";
    const card = $("ha-card");
    card.classList.toggle("heating", heating);
    card.classList.toggle("valve-closed", this._state("valve")?.state === "off");
    card.classList.toggle("idle-off", !online || (mode === "off" && !heating));

    this._renderStatus($, { heater, online, mode, away, heating });
    this._renderNotice($, heater);
    this._renderHotWater($);
    this._renderTemperature($, attrs, online);
    this._renderModes($, attrs, { online, mode, away });
    this._renderTiles($);
  }

  _renderStatus($, { heater, online, mode, away, heating }) {
    let status = ["Standby", "mdi:water-boiler"];
    if (!heater) status = ["Not found", "mdi:help-circle-outline"];
    else if (!online) status = ["Unavailable", "mdi:cloud-off-outline"];
    else if (heating) {
      const detail = this._state("running_state")?.state;
      status = [hasValue(detail) ? sentence(detail) : "Heating", "mdi:fire"];
    } else if (mode === "off") status = ["Off", "mdi:power"];
    else if (away) status = ["Away", "mdi:home-export-outline"];
    $(".status").textContent = status[0];
    $(".head ha-icon").setAttribute("icon", status[1]);
  }

  _renderNotice($, heater) {
    const alerts = numberOf(this._state("alerts")?.state) ?? 0;
    const override = this._state("override")?.state;
    let notice = null;
    if (!heater) notice = [`${this._config.entity} was not found. Check the card settings.`, "heater"];
    else if (alerts > 0) {
      const count = alerts === 1 ? "1 active alert" : `${alerts} active alerts`;
      notice = [`${count}. See the EcoNet app for details.`, "alerts"];
    } else if (this._state("valve")?.state === "off") {
      notice = ["The water shutoff valve is closed.", "valve"];
    } else if (hasValue(override)) notice = [sentence(override), "override"];

    const element = $(".notice");
    element.hidden = !notice;
    if (!notice) return;
    element.querySelector(".message").textContent = notice[0];
    element.dataset.info = notice[1];
  }

  _renderHotWater($) {
    const raw = numberOf(this._state("hot_water")?.state);
    const percent = raw === null ? null : Math.min(100, Math.max(0, raw));
    // EcoNet only reports four levels: 0, 33, 66 and 100.
    let text = "Hot water level not reported";
    if (percent !== null) {
      if (percent >= 90) text = "Hot water, full tank";
      else if (percent >= 50) text = "Hot water, about ⅔ left";
      else if (percent >= 15) text = "Hot water, about ⅓ left";
      else text = "Out of hot water";
    }
    $(".big").textContent = percent === null ? "–" : `${percent}%`;
    $(".hot .sub").textContent = text;
    $(".level").style.transform = `translateY(${(1 - (percent ?? 0) / 100) * TANK_HEIGHT}px)`;
  }

  _renderTemperature($, attrs, online) {
    const actual = numberOf(attrs.temperature);
    const target = online ? this._settle("temperature", actual) : actual;
    const unit = this._hass.config?.unit_system?.temperature ?? attrs.temperature_unit ?? "°F";
    const element = $(".target");
    element.textContent = target === null ? "–" : `${target}${unit}`;
    element.classList.toggle("pending", "temperature" in this._pending);
    $(".display").textContent = target === null ? "" : `${target}°`;
    $('[data-step="-1"]').disabled = !online || target === null || target <= attrs.min_temp;
    $('[data-step="1"]').disabled = !online || target === null || target >= attrs.max_temp;
  }

  _renderModes($, attrs, { online, mode, away }) {
    const buttons = [];
    if (this._config.show_modes) {
      // Heating modes first, Off last.
      const modes = [...(attrs.operation_list ?? [])].sort((a, b) => (a === "off") - (b === "off"));
      for (const id of modes) {
        const [label, icon] = MODES[id] ?? [sentence(id), "mdi:water-boiler"];
        const confirm = id === "off" && this._confirmOff;
        buttons.push({
          key: `mode-${id}`, data: ["mode", id], icon, confirm, on: mode === id,
          label: confirm ? "Tap to turn off" : label,
        });
      }
    }
    if (this._config.show_away && (attrs.supported_features ?? 0) & AWAY_MODE_FEATURE) {
      buttons.push({
        key: "away", data: ["away", "toggle"], icon: "mdi:home-export-outline", label: "Away", on: away,
      });
    }
    const row = $(".modes");
    row.hidden = !buttons.length;
    this._sync(row, buttons, "mode", (element, button) => {
      element.dataset[button.data[0]] = button.data[1];
      element.disabled = !online;
      element.setAttribute("aria-pressed", String(Boolean(button.on)));
      element.classList.toggle("confirm", Boolean(button.confirm));
      element.querySelector("ha-icon").setAttribute("icon", button.icon);
      element.querySelector("span").textContent = button.label;
    }, "<ha-icon></ha-icon><span></span>");
  }

  _renderTiles($) {
    const tiles = [];
    for (const [key, label, icon] of TILES) {
      const state = this._state(key);
      if (!state) continue;
      const known = hasValue(state.state);
      // Electric-only heaters have no compressor, so it shows only with a reading.
      if (!known && (key === "compressor" || this._config.hide_unknown)) continue;
      let value = "No data";
      if (known && key === "valve") value = state.state === "on" ? "Open" : "Closed";
      else if (known) value = this._format(state);
      const warn = key === "valve" && state.state === "off";
      tiles.push({ key, label, icon, value, warn });
    }
    const grid = $(".tiles");
    grid.hidden = !tiles.length;
    this._sync(grid, tiles, "tile bubble pill", (element, tile) => {
      element.dataset.info = tile.key;
      element.classList.toggle("warn", tile.warn);
      element.querySelector("ha-icon").setAttribute("icon", tile.icon);
      element.querySelector(".title").textContent = tile.label;
      element.querySelector(".detail").textContent = tile.value;
    }, '<span class="icon"><ha-icon></ha-icon></span>' +
      '<span class="text"><span class="title"></span><span class="detail"></span></span>');
  }

  _format(state) {
    if (this._hass.formatEntityState) return this._hass.formatEntityState(state);
    const unit = state.attributes.unit_of_measurement;
    if (!unit) return state.state;
    return unit === "%" ? `${state.state}%` : `${state.state} ${unit}`;
  }

  // Reuse buttons between updates so focus and taps are not lost.
  _sync(parent, items, className, update, inner) {
    const existing = new Map([...parent.children].map((child) => [child.dataset.key, child]));
    items.forEach((item, index) => {
      let element = existing.get(item.key);
      existing.delete(item.key);
      if (!element) {
        element = document.createElement("button");
        element.className = className;
        element.dataset.key = item.key;
        element.innerHTML = inner;
      }
      if (parent.children[index] !== element) parent.insertBefore(element, parent.children[index] ?? null);
      update(element, item);
    });
    existing.forEach((element) => element.remove());
  }
}

if (!customElements.get("rheem-econet-card")) {
  customElements.define("rheem-econet-card", RheemEconetCard);
  window.customCards = window.customCards || [];
  window.customCards.push({
    type: "rheem-econet-card",
    name: "Rheem EcoNet Water Heater",
    description: "Hot water level, set temperature, mode and health for a Rheem EcoNet water heater.",
    preview: true,
    getEntitySuggestion: (hass, entityId) =>
      entityId.startsWith("water_heater.") && hass.entities?.[entityId]?.platform === "econet"
        ? { config: { type: "custom:rheem-econet-card", entity: entityId } }
        : null,
  });
  console.info(`rheem-econet-card ${VERSION}`);
}
