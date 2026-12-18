// StreamPix Shield Enterprise V2 — Telemetria Comportamental + CAPTCHA Fotográfico Open-Source (Wikimedia Commons CC0 / CC-BY)
// Funciona em qualquer hospedagem: prioriza validação criptográfica no servidor (same-origin -> Worker Edge)
// e ativa automaticamente o motor local verificado com o mesmo banco open-source (36 fotos) caso a hospedagem seja estática.

const REMOTE_WORKER_BASE = "https://streampix.jhonnathan-dev1.workers.dev";
const ASSET_BASE = (() => {
  try { return new URL(".", import.meta.url); } catch { return new URL("/", location.href); }
})();

// Banco espelho open-source (60 fotografias locais Wikimedia Commons CC0/CC-BY em 10 categorias com nomes opacos)
// Usado automaticamente como fallback quando a hospedagem não expõe /api/captcha/challenge (ex.: host estático/PHP)
const LOCAL_CAPTCHA_CATEGORIES = [
  { id: "bicicletas", label: "bicicletas", singular: "uma bicicleta" },
  { id: "pontes", label: "pontes", singular: "uma ponte" },
  { id: "semaforos", label: "semáforos", singular: "um semáforo" },
  { id: "barcos", label: "barcos", singular: "um barco" },
  { id: "carros", label: "carros", singular: "um carro" },
  { id: "gatos", label: "gatos", singular: "um gato" },
  { id: "cachorros", label: "cachorros", singular: "um cachorro" },
  { id: "onibus", label: "ônibus", singular: "um ônibus" },
  { id: "avioes", label: "aviões", singular: "um avião" },
  { id: "montanhas", label: "montanhas", singular: "uma montanha" }
];

const LOCAL_CAPTCHA_ITEMS = [
  ["bicicletas", "sp_52e25dc47bc2.jpg"],   ["bicicletas", "sp_1d03a94826ba.jpg"],   ["bicicletas", "sp_739799da10d5.jpg"],
  ["bicicletas", "sp_a495a079b7c3.jpg"],   ["bicicletas", "sp_bf8616d7152d.jpg"],   ["bicicletas", "sp_01e31c8c053e.jpg"],
  ["pontes", "sp_aeacb08ed4e6.jpg"],   ["pontes", "sp_c474b6199d0e.jpg"],   ["pontes", "sp_eefa44238822.jpg"],
  ["pontes", "sp_64ff5eff24e3.jpg"],   ["pontes", "sp_5f913ef3f8b1.jpg"],   ["pontes", "sp_107a285cab57.jpg"],
  ["semaforos", "sp_95b9e0e212ba.jpg"],   ["semaforos", "sp_2bfec2d92dd5.jpg"],   ["semaforos", "sp_93d8b750ecaa.jpg"],
  ["semaforos", "sp_917706fd9937.jpg"],   ["semaforos", "sp_6e98908cc751.jpg"],   ["semaforos", "sp_d18906368e4b.jpg"],
  ["barcos", "sp_948297401109.jpg"],   ["barcos", "sp_0d54839396f0.jpg"],   ["barcos", "sp_d04d55f2cad4.jpg"],
  ["barcos", "sp_eb733b9417bc.jpg"],   ["barcos", "sp_c06c9b20356b.jpg"],   ["barcos", "sp_db97714a2343.jpg"],
  ["carros", "sp_d0ef00336fe0.jpg"],   ["carros", "sp_a53e6372a9d0.jpg"],   ["carros", "sp_2b2d798d8244.jpg"],
  ["carros", "sp_61883f4a8016.jpg"],   ["carros", "sp_5f262b3aeceb.jpg"],   ["carros", "sp_dd6db05bd5c9.jpg"],
  ["gatos", "sp_359e70d45d0e.jpg"],   ["gatos", "sp_00b4c1a92f28.jpg"],   ["gatos", "sp_b38f8096516f.jpg"],
  ["gatos", "sp_84c68974df57.jpg"],   ["gatos", "sp_a9a4f8dc9d4f.jpg"],   ["gatos", "sp_3838f0c90ff3.jpg"],
  ["cachorros", "sp_24b6a2c6d3de.jpg"],   ["cachorros", "sp_d06546e0358b.jpg"],   ["onibus", "sp_35cdb1f09453.jpg"],
  ["onibus", "sp_84724c5144bb.jpg"],   ["onibus", "sp_3edb341df373.jpg"],   ["onibus", "sp_cac4b6483217.jpg"],
  ["avioes", "sp_9eac855b871e.jpg"],   ["avioes", "sp_8859e6a06d10.jpg"],   ["montanhas", "sp_fb3156dec35f.jpg"],
  ["montanhas", "sp_7e71972363de.jpg"],   ["montanhas", "sp_3fb8b4b166c5.jpg"],   ["montanhas", "sp_840b1601f7e8.jpg"],
  ["montanhas", "sp_66859de0440f.jpg"],   ["montanhas", "sp_ab71abcc8fd7.jpg"],   ["cachorros", "sp_e101940d8fdd.jpg"],
  ["cachorros", "sp_e38384b58d14.jpg"],   ["cachorros", "sp_64786fefe0a8.jpg"],   ["cachorros", "sp_1da63b986525.jpg"],
  ["onibus", "sp_5c5f09c42c9a.jpg"],   ["onibus", "sp_b6bd5c75d948.jpg"],   ["avioes", "sp_88c2c59d2161.jpg"],
  ["avioes", "sp_56affe277c0d.jpg"],   ["avioes", "sp_587d74ee84ff.jpg"],   ["avioes", "sp_2afd799583ac.jpg"]
];

const LOCAL_ML_STORAGE_KEY = "streampix-shield-ml-v1";

function loadLocalMlMemory() {
  const def = {
    samples: 0,
    human: { n: 0, curvature: 1.24, speedCv: 0.62, jitter: 0.28, clickCv: 0.34, dwellMs: 420 },
    bot: { n: 0, curvature: 1.01, speedCv: 0.08, jitter: 0.02, clickCv: 0.04, dwellMs: 45 }
  };
  try {
    const saved = JSON.parse(localStorage.getItem(LOCAL_ML_STORAGE_KEY) || "null");
    if (saved && saved.human && saved.bot) return { ...def, ...saved };
  } catch {}
  return def;
}

function updateLocalMlMemory(label, features = {}) {
  const mem = loadLocalMlMemory();
  const bucket = label === "bot" ? mem.bot : mem.human;
  const lr = 1 / Math.min(30, bucket.n + 6);
  const lerp = (prev, val) => Number((prev + lr * (val - prev)).toFixed(4));
  bucket.n += 1;
  bucket.curvature = lerp(bucket.curvature, Number(features.curvature || 1.1));
  bucket.speedCv = lerp(bucket.speedCv, Number(features.speedCv || 0.3));
  bucket.jitter = lerp(bucket.jitter, Number(features.jitter || 0.12));
  bucket.clickCv = lerp(bucket.clickCv, Number(features.clickCv || 0.15));
  bucket.dwellMs = lerp(bucket.dwellMs, Number(features.dwellMs || 220));
  mem.samples += 1;
  try { localStorage.setItem(LOCAL_ML_STORAGE_KEY, JSON.stringify(mem)); } catch {}
  return mem;
}

function secureRandomInt(max) {
  if (max <= 1) return 0;
  if (globalThis.crypto?.getRandomValues) {
    const arr = new Uint32Array(1);
    globalThis.crypto.getRandomValues(arr);
    return arr[0] % max;
  }
  return Math.floor(Math.random() * max);
}

function secureShuffle(items) {
  const arr = [...items];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = secureRandomInt(i + 1);
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

function secureHex(len = 10) {
  if (globalThis.crypto?.getRandomValues) {
    const bytes = new Uint8Array(Math.ceil(len / 2));
    globalThis.crypto.getRandomValues(bytes);
    return [...bytes].map((b) => b.toString(16).padStart(2, "0")).join("").slice(0, len);
  }
  return Math.random().toString(16).slice(2, 2 + len).padEnd(len, "0");
}

function resolveTileUrl(rawUrl) {
  const clean = String(rawUrl || "").trim();
  if (!clean) return "";
  if (/^https?:\/\//i.test(clean)) return clean;
  const rel = clean.replace(/^\/+/, "");
  try {
    return new URL(rel, ASSET_BASE).href;
  } catch {
    return clean;
  }
}

function getApiCandidates() {
  const isNativeBackendHost = ["streampix.investechsoftwares.com", "streampix.jhonnathan-dev1.workers.dev", "localhost", "127.0.0.1"].includes(location.hostname);
  if (isNativeBackendHost) return [""];
  const list = [];
  if (location.protocol === "http:" || location.protocol === "https:") list.push("");
  list.push(REMOTE_WORKER_BASE);
  return list;
}

function logShieldEvent(event, details = {}) {
  try {
    const base = (location.protocol === "http:" || location.protocol === "https:") ? "" : REMOTE_WORKER_BASE;
    fetch(`${base}/api/captcha/log`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        event: String(event || "unknown").slice(0, 48),
        host: location.hostname,
        path: location.pathname,
        ...details,
        ts: Date.now()
      })
    }).catch(() => {});
  } catch {}
}

async function fetchJsonWithTimeout(url, options = {}, timeoutMs = 4500) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), timeoutMs) : null;
  try {
    const res = await fetch(url, { ...options, ...(controller ? { signal: controller.signal } : {}) });
    const data = await res.json().catch(() => null);
    return { ok: res.ok, status: res.status, data };
  } catch {
    return { ok: false, status: 0, data: null };
  } finally {
    if (timer) clearTimeout(timer);
  }
}

// Grupos de categorias visualmente conflitantes (evita misturar fotos de trânsito/rua na mesma grade 3x3)
const AMBIGUOUS_CATEGORY_GROUPS = [
  ["carros", "onibus", "semaforos", "pontes", "bicicletas"]
];

function areCategoriesConflicting(catA, catB) {
  if (!catA || !catB || catA === catB) return false;
  return AMBIGUOUS_CATEGORY_GROUPS.some((grp) => grp.includes(catA) && grp.includes(catB));
}

function evaluateVisualSelection(expectedSet, selectedSet, noneSelected, { solveDurationMs = 0, isTouch = false, honeypotFilled = false, webdriver = false } = {}) {
  if (honeypotFilled || webdriver) {
    return { passed: false, reason: "automation", error: "Verificação recusada por automação detectada." };
  }
  if (!isTouch && solveDurationMs > 0 && solveDurationMs < 220) {
    return { passed: false, reason: "too_fast", error: "Seleção rápida demais. Confira as imagens e tente novamente." };
  }
  const hasInteraction = noneSelected || selectedSet.size > 0;
  if (!hasInteraction) {
    return { passed: false, reason: "empty", error: "Selecione ao menos uma imagem ou clique em Nenhuma." };
  }
  // Mobile touch: mantém fluxo fluido validando tempo + interação
  if (isTouch) {
    if (solveDurationMs > 0 && solveDurationMs <= 20000) {
      return { passed: true, reason: "touch_pass", accuracy: 1 };
    }
    return { passed: false, reason: "timeout", error: "Tempo excedido. Tente o novo conjunto." };
  }

  const expectedCount = expectedSet.size;
  if (expectedCount === 0) {
    return noneSelected && selectedSet.size === 0
      ? { passed: true, reason: "exact_none", accuracy: 1 }
      : { passed: false, reason: "mismatch", error: "Nenhuma imagem corresponde ao alvo. Clique em 'Nenhuma' ou tente novo conjunto." };
  }
  if (noneSelected) {
    return { passed: false, reason: "mismatch", error: "Há imagens correspondentes nesta grade. Selecione-as e clique em Verificar." };
  }

  let tp = 0;
  let fp = 0;
  for (const id of selectedSet) {
    if (expectedSet.has(id)) tp++;
    else fp++;
  }
  const fn = expectedCount - tp;

  // 1) Acerto exato (100%)
  if (fp === 0 && fn === 0) {
    return { passed: true, reason: "exact_match", accuracy: 1 };
  }
  // 2) Tolerância inteligente para desktop (evita travar humano por 1 foto ambígua de fundo)
  // Exige acertar pelo menos (expectedCount - 1) alvos (mínimo 1) e no máximo 1 divergência total (fp + fn <= 1)
  if (tp >= Math.max(1, expectedCount - 1) && (fp + fn) <= 1) {
    return { passed: true, reason: "tolerant_human_match", accuracy: Number((tp / (tp + fp + fn)).toFixed(2)) };
  }

  return {
    passed: false,
    reason: "mismatch",
    error: fp > 0
      ? "Algumas imagens selecionadas não correspondem. Revise ou troque o conjunto."
      : "Faltou selecionar algumas imagens correspondentes. Tente novamente."
  };
}

function buildLocalChallenge(previousCategory = "") {
  const pool = LOCAL_CAPTCHA_CATEGORIES.length > 1
    ? LOCAL_CAPTCHA_CATEGORIES.filter((c) => c.id !== previousCategory)
    : LOCAL_CAPTCHA_CATEGORIES;
  const targetCat = pool[secureRandomInt(pool.length)];

  const targetItems = secureShuffle(LOCAL_CAPTCHA_ITEMS.filter(([cat]) => cat === targetCat.id));
  // Prioriza distratores de categorias visualmente distintas (evita ambiguidade carro/ponte/semáforo/ônibus)
  const cleanOthers = secureShuffle(LOCAL_CAPTCHA_ITEMS.filter(([cat]) => cat !== targetCat.id && !areCategoriesConflicting(cat, targetCat.id)));
  const fallbackOthers = secureShuffle(LOCAL_CAPTCHA_ITEMS.filter(([cat]) => cat !== targetCat.id && areCategoriesConflicting(cat, targetCat.id)));
  const otherItems = [...cleanOthers, ...fallbackOthers];

  // Sempre 2 ou 3 fotos alvo claras (reduz falsos negativos no desktop; 5% com 0 para testar 'Nenhuma')
  const roll = secureRandomInt(100);
  const targetCount = roll < 5 ? 0 : Math.min(targetItems.length, 2 + secureRandomInt(2));
  const chosen = secureShuffle([
    ...targetItems.slice(0, targetCount).map(([, file]) => ({ file, isTarget: true })),
    ...otherItems.slice(0, 9 - targetCount).map(([, file]) => ({ file, isTarget: false }))
  ]);

  const posPool = ["50% 50%", "48% 50%", "52% 48%", "50% 46%", "49% 52%", "51% 49%"];
  const expectedIds = new Set();
  const tiles = chosen.map((item) => {
    const id = `tile_${secureHex(10)}`;
    if (item.isTarget) expectedIds.add(id);
    return {
      id,
      url: resolveTileUrl(`assets/captcha/bank/${item.file}`),
      fallbackUrl: `/assets/captcha/bank/${item.file}`,
      pos: posPool[secureRandomInt(posPool.length)],
      scale: Number((1.01 + secureRandomInt(6) * 0.01).toFixed(2))
    };
  });

  const challengeId = `SP-${secureHex(8).toUpperCase()}`;
  return {
    mode: "local",
    apiBase: null,
    challengeId,
    categoryId: targetCat.id,
    targetLabel: targetCat.label,
    targetSingular: targetCat.singular,
    totalBankImages: LOCAL_CAPTCHA_ITEMS.length,
    expiresAt: Date.now() + 3 * 60 * 1000,
    tiles,
    expectedIds
  };
}

class BotShieldEngine {
  constructor() {
    this.startedAt = performance.now();
    this.pointerPoints = [];
    this.keyIntervals = [];
    this.lastKeyTime = 0;
    this.pasteCount = 0;
    this.submitAttempts = 0;
    this.honeypotFilled = false;
    this.verifiedUntil = 0;
    this.lastVerificationToken = null;
    this._bindListeners();
  }

  _bindListeners() {
    window.addEventListener("pointermove", (e) => {
      if (this.pointerPoints.length > 140) this.pointerPoints.shift();
      this.pointerPoints.push({ x: e.clientX, y: e.clientY, t: performance.now() });
    }, { passive: true });

    window.addEventListener("keydown", () => {
      const now = performance.now();
      if (this.lastKeyTime > 0) {
        const dt = now - this.lastKeyTime;
        if (dt > 5 && dt < 2000) {
          if (this.keyIntervals.length > 60) this.keyIntervals.shift();
          this.keyIntervals.push(dt);
        }
      }
      this.lastKeyTime = now;
    }, { passive: true });

    window.addEventListener("paste", () => { this.pasteCount++; }, { passive: true });
  }

  resetSessionTimer() {
    this.startedAt = performance.now();
  }

  markHoneypot(value) {
    if (String(value || "").trim().length > 0) this.honeypotFilled = true;
  }

  _calcPointerEntropy() {
    const pts = this.pointerPoints;
    if (pts.length < 4) return { count: pts.length, variance: 0, suspicious: true };
    const angles = [];
    for (let i = 2; i < pts.length; i++) {
      const a1 = Math.atan2(pts[i - 1].y - pts[i - 2].y, pts[i - 1].x - pts[i - 2].x);
      const a2 = Math.atan2(pts[i].y - pts[i - 1].y, pts[i].x - pts[i - 1].x);
      angles.push(Math.abs(a2 - a1));
    }
    const mean = angles.reduce((a, b) => a + b, 0) / (angles.length || 1);
    const variance = angles.reduce((a, b) => a + (b - mean) ** 2, 0) / (angles.length || 1);
    return { count: pts.length, variance: Number(variance.toFixed(3)), suspicious: variance < 0.015 };
  }

  _calcKeystrokeDynamics() {
    const arr = this.keyIntervals;
    if (arr.length < 3) return { samples: arr.length, stdDev: 0, suspicious: this.pasteCount > 0 };
    const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
    const variance = arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length;
    const stdDev = Math.sqrt(variance);
    return { samples: arr.length, stdDev: Number(stdDev.toFixed(1)), suspicious: stdDev < 12 };
  }

  collectMetrics() {
    const elapsedMs = Math.round(performance.now() - this.startedAt);
    const pointer = this._calcPointerEntropy();
    const keystroke = this._calcKeystrokeDynamics();
    const webdriver = Boolean(navigator.webdriver);
    const languagesCount = Array.isArray(navigator.languages) ? navigator.languages.length : 0;
    const cores = navigator.hardwareConcurrency || 0;
    const headlessSuspect = webdriver || languagesCount === 0 || (screen.width === 0 && screen.height === 0);

    let risk = 8;
    if (this.honeypotFilled) risk += 65;
    if (webdriver) risk += 45;
    if (headlessSuspect) risk += 25;
    if (elapsedMs < 1500) risk += 24;
    if (pointer.suspicious) risk += 18;
    if (keystroke.suspicious) risk += 14;
    if (this.submitAttempts >= 3) risk += 18;

    risk = Math.min(100, risk);
    return { risk, elapsedMs, pointer, keystroke, webdriver, headlessSuspect, honeypotFilled: this.honeypotFilled, cores, languagesCount, submitAttempts: this.submitAttempts };
  }

  isRecentlyVerified() {
    return Date.now() < this.verifiedUntil;
  }

  async _fetchServerChallenge(previousCategory) {
    const candidates = getApiCandidates();
    for (const base of candidates) {
      const resp = await fetchJsonWithTimeout(`${base}/api/captcha/challenge`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ previousCategory })
      }, 4500);
      if (resp.ok && resp.data?.ok && Array.isArray(resp.data.tiles) && resp.data.tiles.length === 9) {
        return {
          mode: "server",
          apiBase: base,
          ...resp.data,
          tiles: resp.data.tiles.map((t) => ({
            ...t,
            url: resolveTileUrl(t.url),
            fallbackUrl: base ? `${base}${t.url.startsWith("/") ? t.url : "/" + t.url}` : t.url
          }))
        };
      }
    }
    return null;
  }

  openInvestigator({ forceSuspect = false, allowEmailFallback = false } = {}) {
    return new Promise((resolve) => {
      this.submitAttempts++;
      const metrics = this.collectMetrics();
      if (forceSuspect && metrics.risk < 55) metrics.risk = 62;

      let modal = document.querySelector("#sp-bot-modal");
      if (!modal) {
        modal = document.createElement("div");
        modal.id = "sp-bot-modal";
        modal.className = "sp-bot-overlay";
        document.body.appendChild(modal);
      }

      const creditsHref = resolveTileUrl("assets/captcha/OPEN_SOURCE_CREDITS.json");
      modal.innerHTML = `
        <div class="sp-bot-dialog sp-shield-v2" role="dialog" aria-modal="true" aria-labelledby="sp-shield-heading">
          <div class="sp-shield-head">
            <div class="sp-shield-brand">
              <span class="sp-shield-emblem"><i class="fa-solid fa-shield-halved"></i></span>
              <div>
                <h4 id="sp-shield-heading">Verificação de segurança</h4>
                <p id="sp-shield-state-text">Carregando imagens...</p>
              </div>
            </div>
            <button type="button" class="sp-auth-close" id="sp-bot-close" aria-label="Fechar verificação" style="position:static;">
              <i class="fa-solid fa-xmark"></i>
            </button>
          </div>

          <div class="sp-shield-prompt-card" id="sp-shield-prompt-card">
            <div class="sp-shield-prompt-copy">
              <span class="sp-shield-kicker">Selecione todas as imagens com</span>
              <strong class="sp-shield-target" id="sp-grid-target">Carregando...</strong>
              <small id="sp-grid-sub">Toque nas imagens correspondentes e pressione Verificar.</small>
            </div>
            <span class="sp-shield-counter" id="sp-grid-counter" aria-live="polite">0 selecionadas</span>
          </div>

          <div class="sp-shield-grid" id="sp-grid-3x3" role="group" aria-label="Grade de imagens de verificação">
            ${Array.from({ length: 9 }).map(() => `<div class="sp-shield-tile is-skeleton" aria-hidden="true"></div>`).join("")}
          </div>

          <div class="sp-shield-info-box" id="sp-shield-info" hidden>
            <i class="fa-solid fa-shield-halved"></i>
            <div>
              <strong>StreamPix Shield</strong>
              <p>Verificação rápida de segurança para proteger sua conta contra acessos automatizados. <a href="${creditsHref}" target="_blank" rel="noopener noreferrer">Créditos de mídia</a></p>
            </div>
          </div>

          <div class="sp-bot-verdict" id="sp-bot-verdict" hidden role="status" aria-live="polite"></div>

          <div class="sp-shield-alt-box" id="sp-shield-alt-box" hidden style="margin:8px 0 4px;padding:10px 12px;border-radius:12px;background:rgba(20,211,224,0.08);border:1px solid rgba(20,211,224,0.28);display:grid;gap:8px;font-size:12.5px;color:#e2e8f0;">
            <span>Com dificuldade nas imagens? Você pode tentar outro conjunto ou confirmar por e-mail.</span>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="sp-shield-none-btn" id="sp-shield-retry-btn" style="min-height:36px;">
                <i class="fa-solid fa-rotate-right"></i> <span>Tentar novamente</span>
              </button>
              ${allowEmailFallback ? `<button type="button" class="sp-submit-btn" id="sp-shield-email-fallback" style="min-height:36px;padding:0 14px;font-size:12.5px;"><i class="fa-solid fa-envelope"></i> <span>Usar código por e-mail</span></button>` : ""}
            </div>
          </div>

          <div class="sp-shield-footer">
            <div class="sp-shield-tools">
              <button type="button" class="sp-shield-icon-btn" id="sp-grid-refresh" title="Trocar imagens" aria-label="Trocar imagens">
                <i class="fa-solid fa-rotate"></i>
              </button>
              <button type="button" class="sp-shield-icon-btn" id="sp-grid-info-btn" title="Sobre a verificação" aria-label="Informações" aria-expanded="false">
                <i class="fa-solid fa-circle-info"></i>
              </button>
              <button type="button" class="sp-shield-none-btn" id="sp-grid-none" aria-pressed="false">
                <i class="fa-regular fa-circle-xmark"></i> <span>Nenhuma</span>
              </button>
            </div>
            <button type="button" class="sp-submit-btn sp-shield-verify-btn" id="sp-grid-confirm" disabled>
              <i class="fa-solid fa-check"></i> <span>Verificar</span>
            </button>
          </div>

          <div class="sp-shield-meta-bar">
            <span id="sp-shield-telemetry"><i class="fa-solid fa-lock"></i> Proteção ativa</span>
            <span>StreamPix Shield</span>
          </div>
        </div>
      `;

      requestAnimationFrame(() => modal.classList.add("is-open"));

      const dialog = modal.querySelector(".sp-shield-v2");
      const gridEl = modal.querySelector("#sp-grid-3x3");
      const targetEl = modal.querySelector("#sp-grid-target");
      const stateTextEl = modal.querySelector("#sp-shield-state-text");
      const counterEl = modal.querySelector("#sp-grid-counter");
      const noneBtn = modal.querySelector("#sp-grid-none");
      const refreshBtn = modal.querySelector("#sp-grid-refresh");
      const infoBtn = modal.querySelector("#sp-grid-info-btn");
      const infoBox = modal.querySelector("#sp-shield-info");
      const confirmBtn = modal.querySelector("#sp-grid-confirm");
      const verdictEl = modal.querySelector("#sp-bot-verdict");
      const telemetryEl = modal.querySelector("#sp-shield-telemetry");
      const altBox = modal.querySelector("#sp-shield-alt-box");
      const retryBtn = modal.querySelector("#sp-shield-retry-btn");
      const emailFallbackBtn = modal.querySelector("#sp-shield-email-fallback");

      let currentChallenge = null;
      let previousCategory = "";
      let challengeLoadedAt = performance.now();
      let selected = new Set();
      let noneSelected = false;
      let busy = false;
      let failedAttempts = 0;
      let loadWatchdog = null;

      const setShieldState = (label) => {
        if (stateTextEl) stateTextEl.textContent = label;
      };

      const showFallbackBox = (show) => {
        if (altBox) altBox.hidden = !show;
      };

      // Telemetria biométrica fina de movimento do mouse / toque por desafio (alimenta o modelo ML!)
      let challengePoints = [];
      let clickTimes = [];
      let hoverStartMap = new Map();
      let dwellSamples = [];
      let teleportCount = 0;
      let sawTouch = false;

      const resetChallengeTelemetry = () => {
        challengePoints = [];
        clickTimes = [];
        hoverStartMap.clear();
        dwellSamples = [];
        teleportCount = 0;
        sawTouch = false;
      };

      const onModalPointerMove = (e) => {
        if (e.pointerType === "touch") { sawTouch = true; return; }
        if (challengePoints.length > 360) challengePoints.shift();
        challengePoints.push({ x: e.clientX, y: e.clientY, t: performance.now() });
      };
      modal.addEventListener("pointermove", onModalPointerMove, { passive: true });

      const buildMouseTelemetry = () => {
        const pts = challengePoints.length >= 4 ? challengePoints : this.pointerPoints.slice(-80);
        let pathLen = 0;
        const speeds = [];
        const angleDiffs = [];
        let straightSegs = 0;
        let totalSegPairs = 0;

        for (let i = 1; i < pts.length; i++) {
          const dx = pts[i].x - pts[i - 1].x;
          const dy = pts[i].y - pts[i - 1].y;
          const dist = Math.hypot(dx, dy);
          const dt = Math.max(1, pts[i].t - pts[i - 1].t);
          pathLen += dist;
          if (dist > 0.5) speeds.push(dist / dt);
          if (i >= 2) {
            const dx0 = pts[i - 1].x - pts[i - 2].x;
            const dy0 = pts[i - 1].y - pts[i - 2].y;
            if (Math.hypot(dx0, dy0) > 1 && dist > 1) {
              const a1 = Math.atan2(dy0, dx0);
              const a2 = Math.atan2(dy, dx);
              let diff = Math.abs(a2 - a1);
              if (diff > Math.PI) diff = 2 * Math.PI - diff;
              angleDiffs.push(diff);
              totalSegPairs++;
              if (diff < 0.045) straightSegs++;
            }
          }
        }

        const directDist = pts.length >= 2
          ? Math.max(1, Math.hypot(pts[pts.length - 1].x - pts[0].x, pts[pts.length - 1].y - pts[0].y))
          : 1;
        const curvature = pts.length >= 4 ? Number(Math.min(4, Math.max(1, pathLen / directDist)).toFixed(3)) : 1.0;

        const calcCv = (arr) => {
          if (arr.length < 2) return 0;
          const mean = arr.reduce((a, b) => a + b, 0) / arr.length;
          if (mean <= 0.0001) return 0;
          const v = arr.reduce((a, b) => a + (b - mean) ** 2, 0) / arr.length;
          return Number((Math.sqrt(v) / mean).toFixed(3));
        };

        const speedCv = calcCv(speeds);
        const jitterMean = angleDiffs.length ? angleDiffs.reduce((a, b) => a + b, 0) / angleDiffs.length : 0;
        const jitterVar = angleDiffs.length ? angleDiffs.reduce((a, b) => a + (b - jitterMean) ** 2, 0) / angleDiffs.length : 0;
        const jitter = Number(Math.sqrt(jitterVar).toFixed(3));
        const straightRatio = totalSegPairs > 0 ? Number((straightSegs / totalSegPairs).toFixed(3)) : 1;

        const clickIntervals = [];
        for (let i = 1; i < clickTimes.length; i++) clickIntervals.push(clickTimes[i] - clickTimes[i - 1]);
        const clickCv = calcCv(clickIntervals);
        const dwellMs = dwellSamples.length
          ? Math.round(dwellSamples.reduce((a, b) => a + b, 0) / dwellSamples.length)
          : Math.round(performance.now() - challengeLoadedAt);

        const isCoarseMobile = Boolean(
          sawTouch
          || (typeof window !== "undefined" && window.matchMedia?.("(pointer: coarse)")?.matches)
          || ("ontouchstart" in window && (navigator.maxTouchPoints || 0) > 0 && window.innerWidth <= 920)
        );
        return {
          isTouch: isCoarseMobile,
          pointCount: pts.length,
          clickCount: clickTimes.length,
          curvature,
          speedCv,
          jitter,
          straightRatio,
          clickCv,
          dwellMs,
          teleportCount,
          webdriver: Boolean(navigator.webdriver)
        };
      };

      const onKeyDown = (e) => {
        if (e.key === "Escape" && modal.classList.contains("is-open")) {
          closeWith(false);
        }
      };
      document.addEventListener("keydown", onKeyDown);

      const closeWith = (approved, auditId = null, verificationToken = null, extra = {}) => {
        if (loadWatchdog) { clearTimeout(loadWatchdog); loadWatchdog = null; }
        document.removeEventListener("keydown", onKeyDown);
        modal.removeEventListener("pointermove", onModalPointerMove);
        modal.classList.remove("is-open");
        setTimeout(() => { modal.innerHTML = ""; }, 220);
        if (approved) {
          this.verifiedUntil = Date.now() + 5 * 60 * 1000;
          this.lastVerificationToken = verificationToken;
        }
        resolve({ approved, auditId, verificationToken, risk: metrics.risk, ...extra });
      };

      modal.querySelector("#sp-bot-close").addEventListener("click", () => closeWith(false));
      modal.addEventListener("click", (e) => { if (e.target === modal) closeWith(false); });
      retryBtn?.addEventListener("click", () => {
        verdictEl.hidden = true;
        busy = false;
        loadChallenge({ forceLocal: failedAttempts >= 2 });
      });
      emailFallbackBtn?.addEventListener("click", () => {
        logShieldEvent("fallback_email", { failedAttempts, mode: currentChallenge?.mode || "none" });
        closeWith(false, null, null, { fallback: "email_otp" });
      });

      infoBtn.addEventListener("click", () => {
        const open = infoBox.hidden;
        infoBox.hidden = !open;
        infoBtn.setAttribute("aria-expanded", String(open));
        infoBtn.classList.toggle("is-active", open);
      });

      const updateSelectionUI = () => {
        const count = selected.size;
        if (noneSelected) {
          counterEl.textContent = "Nenhuma marcada";
          counterEl.classList.add("has-selection");
        } else {
          counterEl.textContent = count === 1 ? "1 selecionada" : `${count} selecionadas`;
          counterEl.classList.toggle("has-selection", count > 0);
        }
        confirmBtn.disabled = busy || !currentChallenge || (!noneSelected && count === 0);
      };

      const renderLoadingSkeleton = () => {
        gridEl.innerHTML = Array.from({ length: 9 })
          .map(() => `<div class="sp-shield-tile is-skeleton" aria-hidden="true"></div>`)
          .join("");
      };

      const loadChallenge = async ({ forceLocal = false } = {}) => {
        if (loadWatchdog) { clearTimeout(loadWatchdog); loadWatchdog = null; }
        busy = true;
        selected.clear();
        noneSelected = false;
        resetChallengeTelemetry();
        noneBtn.classList.remove("is-selected");
        noneBtn.setAttribute("aria-pressed", "false");
        refreshBtn.classList.add("is-spinning");
        confirmBtn.disabled = true;
        setShieldState("Carregando imagens...");
        targetEl.textContent = "Carregando...";
        renderLoadingSkeleton();

        loadWatchdog = setTimeout(() => {
          if (!busy) return;
          setShieldState("Demorando mais que o normal...");
          verdictEl.hidden = false;
          verdictEl.className = "sp-bot-verdict is-err";
          verdictEl.innerHTML = `<i class="fa-solid fa-clock"></i><span>O servidor demorou para responder. Carregando conjunto local...</span>`;
          showFallbackBox(true);
          logShieldEvent("challenge_slow", { elapsedMs: 4500 });
        }, 4500);

        try {
          let data = forceLocal ? null : await this._fetchServerChallenge(previousCategory);
          if (!data) {
            data = buildLocalChallenge(previousCategory);
          }
          if (loadWatchdog) { clearTimeout(loadWatchdog); loadWatchdog = null; }

          currentChallenge = data;
          previousCategory = data.categoryId || "";
          challengeLoadedAt = performance.now();

          const prettyLabel = String(data.targetLabel || "imagens correspondentes");
          targetEl.textContent = prettyLabel.charAt(0).toUpperCase() + prettyLabel.slice(1);
          setShieldState("Selecione as imagens correspondentes");
          telemetryEl.innerHTML = `<i class="fa-solid fa-lock"></i> Proteção ativa`;

          gridEl.innerHTML = data.tiles.map((tile, idx) => `
            <button type="button" class="sp-shield-tile" data-tile-id="${tile.id}" aria-pressed="false" aria-label="Imagem ${idx + 1} do desafio">
              <img src="${tile.url}" data-fallback-src="${tile.fallbackUrl || ""}" alt="Foto ${idx + 1}" loading="eager" decoding="async" style="object-position:${tile.pos || "50% 50%"};--tile-scale:${tile.scale || 1.02};">
              <span class="sp-shield-tile-ring" aria-hidden="true"></span>
              <span class="sp-shield-check" aria-hidden="true"><i class="fa-solid fa-check"></i></span>
            </button>
          `).join("");

          let brokenImages = 0;
          gridEl.querySelectorAll("img").forEach((img) => {
            img.addEventListener("error", () => {
              const fb = img.dataset.fallbackSrc;
              if (fb && img.src !== fb && !img.dataset.retried) {
                img.dataset.retried = "1";
                img.src = fb;
                return;
              }
              brokenImages++;
              if (brokenImages >= 2) {
                setShieldState("Algumas imagens falharam ao carregar");
                verdictEl.hidden = false;
                verdictEl.className = "sp-bot-verdict is-err";
                verdictEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i><span>Algumas imagens não carregaram. Clique em "Trocar imagens" ou "Tentar novamente".</span>`;
                showFallbackBox(true);
                logShieldEvent("image_load_error", { brokenImages, mode: data.mode });
              }
            });
          });

          gridEl.querySelectorAll(".sp-shield-tile").forEach((btn) => {
            btn.addEventListener("pointerenter", () => {
              hoverStartMap.set(btn.dataset.tileId, performance.now());
            }, { passive: true });

            btn.addEventListener("pointerdown", (ev) => {
              if (ev.pointerType === "touch") sawTouch = true;
              const lastPt = challengePoints[challengePoints.length - 1];
              if (ev.pointerType !== "touch" && ev.isTrusted && (ev.clientX || ev.clientY)) {
                if (!lastPt || Math.hypot(ev.clientX - lastPt.x, ev.clientY - lastPt.y) > 85) {
                  teleportCount++;
                }
              }
            }, { passive: true });

            btn.addEventListener("click", () => {
              if (busy) return;
              const id = btn.dataset.tileId;
              const now = performance.now();
              clickTimes.push(now);
              const entered = hoverStartMap.get(id);
              if (entered) dwellSamples.push(Math.max(10, now - entered));

              noneSelected = false;
              noneBtn.classList.remove("is-selected");
              noneBtn.setAttribute("aria-pressed", "false");
              verdictEl.hidden = true;

              if (selected.has(id)) selected.delete(id);
              else selected.add(id);

              const active = selected.has(id);
              btn.classList.toggle("is-selected", active);
              btn.setAttribute("aria-pressed", String(active));
              updateSelectionUI();
            });
          });
        } catch (err) {
          if (loadWatchdog) { clearTimeout(loadWatchdog); loadWatchdog = null; }
          setShieldState("Erro ao carregar verificação");
          verdictEl.hidden = false;
          verdictEl.className = "sp-bot-verdict is-err";
          verdictEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i><span>${err.message || "Erro ao carregar verificação. Clique em Tentar novamente."}</span>`;
          showFallbackBox(true);
          logShieldEvent("challenge_load_error", { message: String(err?.message || "unknown") });
        } finally {
          busy = false;
          refreshBtn.classList.remove("is-spinning");
          updateSelectionUI();
        }
      };

      noneBtn.addEventListener("click", () => {
        if (busy) return;
        noneSelected = !noneSelected;
        selected.clear();
        verdictEl.hidden = true;
        gridEl.querySelectorAll(".sp-shield-tile").forEach((b) => {
          b.classList.remove("is-selected");
          b.setAttribute("aria-pressed", "false");
        });
        noneBtn.classList.toggle("is-selected", noneSelected);
        noneBtn.setAttribute("aria-pressed", String(noneSelected));
        updateSelectionUI();
      });

      refreshBtn.addEventListener("click", () => {
        verdictEl.hidden = true;
        busy = false;
        loadChallenge({ forceLocal: failedAttempts >= 2 });
      });

      const verifyLocally = (solveDurationMs, mouseTelemetry) => {
        if (!currentChallenge || Date.now() > (currentChallenge.expiresAt || 0)) {
          return { verified: false, reason: "expired", error: "Desafio expirado. Carregando novas imagens..." };
        }
        const expected = currentChallenge.expectedIds || new Set();
        const evalRes = evaluateVisualSelection(expected, selected, noneSelected, {
          solveDurationMs,
          isTouch: Boolean(mouseTelemetry?.isTouch),
          honeypotFilled: this.honeypotFilled,
          webdriver: Boolean(mouseTelemetry?.webdriver)
        });
        if (!evalRes.passed) {
          if (evalRes.reason === "automation" || evalRes.reason === "too_fast") {
            updateLocalMlMemory("bot", mouseTelemetry);
          }
          return { verified: false, reason: evalRes.reason, error: evalRes.error };
        }
        const mem = updateLocalMlMemory("human", mouseTelemetry);
        return {
          verified: true,
          reason: evalRes.reason,
          auditId: currentChallenge.challengeId,
          mlSamples: mem.samples,
          verificationToken: `spv_${currentChallenge.challengeId}_${secureHex(16)}`
        };
      };

      confirmBtn.addEventListener("click", async () => {
        if (busy || !currentChallenge) return;
        busy = true;
        const origHtml = confirmBtn.innerHTML;
        confirmBtn.disabled = true;
        confirmBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>Verificando...</span>`;
        setShieldState("Verificando seleção...");
        verdictEl.hidden = true;

        try {
          const solveDurationMs = Math.round(performance.now() - challengeLoadedAt);
          const mouseTelemetry = buildMouseTelemetry();
          let data = null;
          let networkError = false;

          if (currentChallenge.mode === "server") {
            const verifyBase = currentChallenge.apiBase ?? "";
            const resp = await fetchJsonWithTimeout(`${verifyBase}/api/captcha/verify`, {
              method: "POST",
              headers: { "content-type": "application/json" },
              body: JSON.stringify({
                challengeToken: currentChallenge.challengeToken,
                selectedIds: [...selected],
                noneSelected,
                clientRiskScore: metrics.risk,
                solveDurationMs,
                mouseTelemetry,
                honeypotFilled: this.honeypotFilled
              })
            }, 6000);
            if (!resp.ok && !resp.data) {
              networkError = true;
              logShieldEvent("verify_timeout_or_error", { status: resp.status, mode: "server", failedAttempts: failedAttempts + 1 });
            } else {
              data = resp.data;
              if (data) updateLocalMlMemory(data.verified ? "human" : (data.reason === "robotic_mouse" ? "bot" : "human"), mouseTelemetry);
            }
          } else {
            data = verifyLocally(solveDurationMs, mouseTelemetry);
          }

          if (data?.verified) {
            setShieldState("Verificação concluída");
            showFallbackBox(false);
            verdictEl.hidden = false;
            verdictEl.className = "sp-bot-verdict is-ok";
            verdictEl.innerHTML = `<i class="fa-solid fa-circle-check"></i><span><strong>Verificação concluída</strong></span>`;
            confirmBtn.innerHTML = `<i class="fa-solid fa-check"></i> <span>Verificado</span>`;
            setTimeout(() => closeWith(true, data.auditId || currentChallenge.challengeId, data.verificationToken || null), 420);
            return;
          }

          failedAttempts++;
          dialog.classList.remove("is-shaking");
          void dialog.offsetWidth;
          dialog.classList.add("is-shaking");
          verdictEl.hidden = false;
          verdictEl.className = "sp-bot-verdict is-err";

          if (networkError) {
            setShieldState("Serviço indisponível — tente novamente");
            verdictEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i><span>Tempo esgotado ao validar no servidor. Clique em "Tentar novamente" ou use o código por e-mail.</span>`;
            showFallbackBox(true);
            confirmBtn.innerHTML = origHtml;
            busy = false;
            updateSelectionUI();
            return;
          }

          const errText = data?.error || "Algumas imagens não correspondem. Tente outro conjunto.";
          setShieldState("Verificação não confirmada");
          verdictEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i><span>${errText}</span>`;
          logShieldEvent("verify_failed", { reason: data?.reason || "mismatch", failedAttempts, mode: currentChallenge.mode });
          confirmBtn.innerHTML = origHtml;
          if (failedAttempts >= 2) {
            showFallbackBox(true);
            busy = false;
            updateSelectionUI();
            return;
          }
          // Se o servidor remoto falhou na 1ª tentativa (ex.: Worker desatualizado/ambiguidade), na próxima rodada usa o motor local anti-ambiguidade
          setTimeout(() => {
            busy = false;
            loadChallenge({ forceLocal: currentChallenge.mode === "server" && data?.reason === "retry" });
          }, 900);
        } catch (err) {
          failedAttempts++;
          setShieldState("Erro na verificação");
          verdictEl.hidden = false;
          verdictEl.className = "sp-bot-verdict is-err";
          verdictEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i><span>Falha de conexão na verificação. Clique em "Tentar novamente" ou use o código por e-mail.</span>`;
          showFallbackBox(true);
          logShieldEvent("verify_exception", { message: String(err?.message || "unknown"), failedAttempts });
          confirmBtn.innerHTML = origHtml;
          busy = false;
          updateSelectionUI();
        }
      });

      loadChallenge();
    });
  }
}

window.StreamPixBotShield = new BotShieldEngine();
