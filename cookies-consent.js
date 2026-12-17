// StreamPix — Banner LGPD & Cookies Não Bloqueante (B15)
// Essenciais ativos por padrão; consentimento explícito para preferências opcionais.
(function () {
  const STORAGE_KEY = "streampix-cookies-consent-v2";

  const CATEGORIES = [
    {
      id: "essential",
      name: "Essenciais (Sessão, Pix & StreamPix Shield)",
      tag: "Sempre ativo",
      required: true,
      desc: "Necessários para autenticação, segurança anti-bot, processamento de doações via Pix e envio privado de recibo por e-mail ao apoiador (jamais exposto ao criador)."
    },
    {
      id: "experience",
      name: "Preferências & Interface",
      tag: "Opcional",
      required: false,
      desc: "Lembra tema escuro/claro, atalhos do painel e preferências de visualização."
    },
    {
      id: "integrations",
      name: "Integrações de Mídia & Voz IA",
      tag: "Opcional",
      required: false,
      desc: "Recursos opcionais de player de mídia, YouTube e síntese de voz IA nos alertas."
    }
  ];

  function getSavedConsent() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (raw && raw.version === 2 && raw.essential === true) return raw;
    } catch {}
    return null;
  }

  function saveConsent(prefs) {
    const record = {
      version: 2,
      essential: true,
      experience: Boolean(prefs.experience),
      integrations: Boolean(prefs.integrations),
      acceptedAll: Boolean(prefs.experience && prefs.integrations),
      acceptedAt: new Date().toISOString()
    };
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(record)); } catch {}
    window.dispatchEvent(new CustomEvent("streampix:cookies-accepted", { detail: record }));
    return record;
  }

  function injectStyles() {
    if (document.getElementById("sp-cookie-consent-style")) return;
    const style = document.createElement("style");
    style.id = "sp-cookie-consent-style";
    style.textContent = `
      .sp-cookie-banner {
        position: fixed;
        left: 16px;
        right: 16px;
        bottom: calc(16px + env(safe-area-inset-bottom, 0px));
        z-index: 9980;
        max-width: 780px;
        margin: 0 auto;
        background: rgba(11, 18, 32, 0.96);
        backdrop-filter: blur(14px);
        -webkit-backdrop-filter: blur(14px);
        border: 1px solid rgba(56, 189, 248, 0.28);
        border-radius: 16px;
        padding: 14px 16px;
        color: #e2e8f0;
        font-family: Inter, system-ui, -apple-system, sans-serif;
        box-shadow: 0 20px 54px rgba(0, 0, 0, 0.55);
        display: grid;
        gap: 12px;
      }
      .sp-cookie-banner[hidden] { display: none !important; }
      .sp-cookie-row {
        display: flex;
        align-items: flex-start;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
      }
      .sp-cookie-copy {
        flex: 1 1 320px;
        font-size: 12.5px;
        line-height: 1.5;
        color: #cbd5e1;
      }
      .sp-cookie-copy strong { color: #f8fafc; }
      .sp-cookie-copy a { color: #67e8f9; text-decoration: underline; }
      .sp-cookie-btns {
        display: flex;
        align-items: center;
        gap: 8px;
        flex-wrap: wrap;
      }
      .sp-cookie-btn {
        min-height: 40px;
        padding: 0 14px;
        border-radius: 10px;
        font: 700 12.5px/1 Inter, system-ui, sans-serif;
        cursor: pointer;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.06);
        color: #f8fafc;
      }
      .sp-cookie-btn:hover { background: rgba(255, 255, 255, 0.12); }
      .sp-cookie-btn.is-primary {
        border-color: transparent;
        background: linear-gradient(135deg, #14d3e0, #10b981);
        color: #031518;
      }
      .sp-cookie-prefs {
        display: grid;
        gap: 8px;
        padding-top: 10px;
        border-top: 1px solid rgba(255, 255, 255, 0.08);
      }
      .sp-cookie-prefs[hidden] { display: none !important; }
      .sp-cookie-pref-item {
        display: flex;
        align-items: flex-start;
        gap: 10px;
        padding: 9px 10px;
        border-radius: 10px;
        background: rgba(255, 255, 255, 0.03);
        border: 1px solid rgba(255, 255, 255, 0.07);
        font-size: 12px;
        color: #cbd5e1;
      }
      .sp-cookie-pref-item input { width: 17px; height: 17px; margin-top: 2px; accent-color: #14d3e0; flex: none; }
      .sp-cookie-pref-item strong { color: #fff; display: block; margin-bottom: 2px; }
      @media (max-width: 600px) {
        .sp-cookie-banner { left: 10px; right: 10px; padding: 12px; }
        .sp-cookie-btns { width: 100%; }
        .sp-cookie-btn { flex: 1 1 auto; }
      }
    `;
    document.head.appendChild(style);
  }

  function openBanner({ force = false } = {}) {
    if (!force && getSavedConsent()) return;
    injectStyles();
    let banner = document.getElementById("sp-cookie-banner");
    if (banner) {
      banner.hidden = false;
      return;
    }

    const saved = getSavedConsent() || { essential: true, experience: true, integrations: true };
    banner = document.createElement("aside");
    banner.id = "sp-cookie-banner";
    banner.className = "sp-cookie-banner";
    banner.setAttribute("role", "region");
    banner.setAttribute("aria-label", "Preferências de cookies e privacidade");

    const prefsHtml = CATEGORIES.map((c) => `
      <label class="sp-cookie-pref-item">
        <input type="checkbox" data-cookie-cat="${c.id}" ${c.required ? "checked disabled" : (saved[c.id] ? "checked" : "")}>
        <span>
          <strong>${c.name} <small style="color:#67e8f9;font-weight:700;">(${c.tag})</small></strong>
          ${c.desc}
        </span>
      </label>
    `).join("");

    banner.innerHTML = `
      <div class="sp-cookie-row">
        <div class="sp-cookie-copy">
          <strong>Privacidade &amp; Cookies (LGPD):</strong> usamos cookies essenciais para login, segurança e pagamentos Pix. O e-mail informado em doações serve exclusivamente para envio de recibo privado ao apoiador. Leia nossos
          <a href="/termos" target="_blank" rel="noopener noreferrer">Termos de Uso</a> e
          <a href="/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</a>.
        </div>
        <div class="sp-cookie-btns">
          <button type="button" class="sp-cookie-btn" id="sp-cookie-customize">Personalizar</button>
          <button type="button" class="sp-cookie-btn" id="sp-cookie-essential">Apenas essenciais</button>
          <button type="button" class="sp-cookie-btn is-primary" id="sp-cookie-accept-all">Aceitar tudo</button>
        </div>
      </div>
      <div class="sp-cookie-prefs" id="sp-cookie-prefs" hidden>
        ${prefsHtml}
        <div style="display:flex;justify-content:flex-end;">
          <button type="button" class="sp-cookie-btn is-primary" id="sp-cookie-save-prefs">Salvar preferências</button>
        </div>
      </div>
    `;

    document.body.appendChild(banner);

    const prefsBox = banner.querySelector("#sp-cookie-prefs");
    banner.querySelector("#sp-cookie-customize").addEventListener("click", () => {
      prefsBox.hidden = !prefsBox.hidden;
    });
    banner.querySelector("#sp-cookie-essential").addEventListener("click", () => {
      saveConsent({ experience: false, integrations: false });
      banner.hidden = true;
    });
    banner.querySelector("#sp-cookie-accept-all").addEventListener("click", () => {
      saveConsent({ experience: true, integrations: true });
      banner.hidden = true;
    });
    banner.querySelector("#sp-cookie-save-prefs").addEventListener("click", () => {
      const experience = Boolean(banner.querySelector('[data-cookie-cat="experience"]')?.checked);
      const integrations = Boolean(banner.querySelector('[data-cookie-cat="integrations"]')?.checked);
      saveConsent({ experience, integrations });
      banner.hidden = true;
    });
  }

  window.StreamPixCookies = {
    open: (opts) => openBanner({ force: true, ...(opts || {}) }),
    getConsent: getSavedConsent,
    categories: CATEGORIES
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => openBanner());
  } else {
    openBanner();
  }
})();
