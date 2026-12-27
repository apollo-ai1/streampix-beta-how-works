// StreamPix — Novo Hub de Widgets OBS (Grade visual à esquerda + Card de Histórico e Ações à direita)
(function () {
  const WIDGET_STORAGE_KEY = "streampix-widgets-v1";
  const SESSION_KEY = "streampix-auth-session-v1";

  const ICONS = {
    qrcode: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><linearGradient id="spWgQrGrad" x1="8" y1="8" x2="56" y2="56" gradientUnits="userSpaceOnUse"><stop stop-color="#38f9ff"/><stop offset="1" stop-color="#7c3aed"/></linearGradient></defs>
      <path d="M12 20V14C12 12.895 12.895 12 14 12H20M44 12H50C51.105 12 52 12.895 52 14V20M52 44V50C52 51.105 51.105 52 50 52H44M20 52H14C12.895 52 12 51.105 12 50V44" stroke="url(#spWgQrGrad)" stroke-width="4.2" stroke-linecap="round"/>
      <rect x="17" y="17" width="12" height="12" rx="4" stroke="url(#spWgQrGrad)" stroke-width="3.8"/>
      <rect x="35" y="17" width="12" height="12" rx="4" stroke="url(#spWgQrGrad)" stroke-width="3.8"/>
      <rect x="17" y="35" width="12" height="12" rx="4" stroke="url(#spWgQrGrad)" stroke-width="3.8"/>
      <rect x="35" y="35" width="12" height="12" rx="4" stroke="url(#spWgQrGrad)" stroke-width="3.8"/>
    </svg>`,
    alerts: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <path d="M44 37V28C44 21.373 38.627 16 32 16C25.373 16 20 21.373 20 28V37L15 44H49L44 37Z" stroke="#5ef2ff" stroke-width="3.8" stroke-linejoin="round"/>
      <path d="M27 48C28.1 50.4 30 52 32 52C34 52 35.9 50.4 37 48" stroke="#5ef2ff" stroke-width="3.8" stroke-linecap="round"/>
      <circle cx="46" cy="18" r="10" fill="#10293b" stroke="#5ef2ff" stroke-width="3.6"/>
      <path d="M46 13.5V19.5" stroke="#5ef2ff" stroke-width="3.2" stroke-linecap="round"/>
      <circle cx="46" cy="23.2" r="1.7" fill="#5ef2ff"/>
    </svg>`,
    dynamic_ad: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <defs><linearGradient id="spWgAdGrad" x1="10" y1="10" x2="54" y2="54" gradientUnits="userSpaceOnUse"><stop stop-color="#38f9ff"/><stop offset="1" stop-color="#8b5cf6"/></linearGradient></defs>
      <rect x="10" y="13" width="44" height="38" rx="7" stroke="url(#spWgAdGrad)" stroke-width="3.8"/>
      <path d="M39 14V50M11 40H39" stroke="url(#spWgAdGrad)" stroke-width="3.4"/>
      <rect x="43" y="21" width="7" height="7" rx="1.6" fill="#5ef2ff"/>
      <path d="M16 45H32" stroke="#5ef2ff" stroke-width="3" stroke-linecap="round"/>
    </svg>`,
    goal: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <circle cx="32" cy="32" r="20" stroke="#5ef2ff" stroke-width="3.6"/>
      <circle cx="32" cy="32" r="11.5" stroke="#8b5cf6" stroke-width="3.6"/>
      <circle cx="32" cy="32" r="4" fill="#5ef2ff"/>
    </svg>`,
    automations: `<svg viewBox="0 0 64 64" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true">
      <rect x="10" y="13" width="38" height="32" rx="5" stroke="#5ef2ff" stroke-width="3.4"/>
      <path d="M10 22H48" stroke="#5ef2ff" stroke-width="3.2"/>
      <circle cx="15.5" cy="17.5" r="1.4" fill="#5ef2ff"/>
      <circle cx="20.5" cy="17.5" r="1.4" fill="#5ef2ff"/>
      <circle cx="25.5" cy="17.5" r="1.4" fill="#5ef2ff"/>
      <circle cx="29" cy="33.5" r="5.5" stroke="#5ef2ff" stroke-width="3.2"/>
      <path d="M29 25V27.5M29 39.5V42M20.5 33.5H23M35 33.5H37.5M23 27.5L24.8 29.3M33.2 37.7L35 39.5M35 27.5L33.2 29.3M24.8 37.7L23 39.5" stroke="#5ef2ff" stroke-width="2.6" stroke-linecap="round"/>
      <path d="M48 27H53C54.1 27 55 27.9 55 29V49C55 50.1 54.1 51 53 51H26C24.9 51 24 50.1 24 49V45" stroke="#5ef2ff" stroke-width="3.2" stroke-linecap="round"/>
    </svg>`
  };

  const CATEGORIES = [
    {
      id: "qrcode",
      label: "QRCode Clássico",
      singular: "QRCode Clássico",
      overlayKey: "qr",
      desc: "Exibe o QR Code do seu canal ao vivo no OBS com atualização em tempo real."
    },
    {
      id: "alerts",
      label: "Alertas",
      singular: "Alerta",
      overlayKey: "alerts",
      desc: "Notificador ao vivo com voz de IA, efeitos sonoros e leitura de mensagens PIX."
    },
    {
      id: "dynamic_ad",
      label: "Anúncio Dinâmico",
      singular: "Anúncio Dinâmico",
      overlayKey: "ad",
      desc: "Banner L-Bar com Pixel-Art e texto programado ou comercial em vídeo Chroma Key."
    },
    {
      id: "goal",
      label: "Meta Dinâmica",
      singular: "Meta Dinâmica",
      overlayKey: "goal",
      desc: "Barra de meta em tempo real sincronizada com as doações recebidas na live."
    },
    {
      id: "automations",
      label: "Automações",
      singular: "Automação",
      overlayKey: "",
      desc: "Conecte o chat da live ao Minecraft (RCON/Mod) e Webhooks do Discord."
    }
  ];

  let selectedCategoryId = "qrcode";
  let selectedItemKey = "";
  let cachedWidgets = [];

  function escHtml(v) {
    return String(v ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function readUserDisplayName() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || "null");
      const name = String(s?.name || s?.username || s?.handle || "").trim();
      if (name && name.toLowerCase() !== "anonymous") return name.split(" ")[0];
    } catch {}
    const domName = document.querySelector("#profile-display-name, #sidebar-user-name")?.textContent?.trim();
    if (domName && domName.toLowerCase() !== "visitante" && domName.toLowerCase() !== "entrar") {
      return domName.split(" ")[0];
    }
    return "usuário";
  }

  function readUserHandle() {
    try {
      const s = JSON.parse(localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || "null");
      const h = String(s?.handle || s?.username || "").trim().replace(/^@/, "");
      if (h && h.toLowerCase() !== "anonymous") return h;
    } catch {}
    return "seucanal";
  }

  function loadAllHistoryItems() {
    let list = Array.isArray(cachedWidgets) && cachedWidgets.length ? cachedWidgets.slice() : [];
    if (!list.length) {
      try {
        const stored = JSON.parse(localStorage.getItem(WIDGET_STORAGE_KEY) || "[]");
        if (Array.isArray(stored)) list = stored.slice();
      } catch {}
    }

    // Garante que itens salvos em storages dedicados também apareçam no histórico
    const hasType = (t) => list.some((w) => w.type === t);
    try {
      const ad = JSON.parse(localStorage.getItem("streampix-dynamic-ad-v1") || "null");
      if (ad && !hasType("dynamic_ad")) {
        list.push({
          type: "dynamic_ad",
          name: ad.name || "anuncio-dinamico-01",
          title: ad.adMode === "chromakey" ? "Comercial Vídeo Chroma Key" : "Banner L-Bar · Pixel-Art & QR"
        });
      }
    } catch {}
    try {
      const goal = JSON.parse(localStorage.getItem("streampix-goal-widget-v1") || "null");
      if (goal && !hasType("goal")) {
        const targetBrl = (Number(goal.targetCents || 50000) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
        list.push({
          type: "goal",
          name: goal.name || "meta-dinamica-live",
          title: `${goal.title || "Meta da Live"} · ${targetBrl}`
        });
      }
    } catch {}
    try {
      const mc = JSON.parse(localStorage.getItem("streampix-minecraft-bridge-v1") || "null");
      if (mc && mc.enabled && !hasType("automations")) {
        list.push({
          type: "automations",
          name: "Chat da Live → Minecraft",
          title: mc.mode === "rcon" ? `RCON ${mc.rconHost || "127.0.0.1"}:${mc.rconPort || 25575}` : "Ponte API / Mod ativa",
          action: "mods"
        });
      }
    } catch {}
    try {
      const wh = JSON.parse(localStorage.getItem("streampix-discord-webhook-v1") || "null");
      if (wh && wh.webhookUrl && !list.some((w) => w.type === "automations" && w.action === "discord")) {
        list.push({
          type: "automations",
          name: "Webhook do Discord",
          title: "Notificações e divulgações automáticas",
          action: "discord"
        });
      }
    } catch {}

    return list;
  }

  function getItemsForCategory(catId) {
    const all = loadAllHistoryItems();
    return all.filter((w) => w && w.type === catId);
  }

  function openCategoryAction(catId, mode = "create", item = null) {
    if (catId === "qrcode") {
      window.StreamPixOpenWidgetEditor?.("qrcode");
      return;
    }
    if (catId === "dynamic_ad") {
      window.StreamPixOpenWidgetEditor?.("dynamic_ad");
      return;
    }
    if (catId === "goal") {
      window.StreamPixOpenWidgetEditor?.("goal");
      return;
    }
    if (catId === "alerts") {
      document.querySelector("#nav-alerts")?.click();
      return;
    }
    if (catId === "automations") {
      if (item?.action === "discord") {
        document.querySelector("#nav-profile")?.click();
        setTimeout(() => document.getElementById("sp-profile-discord-webhook")?.scrollIntoView({ behavior: "smooth", block: "center" }), 180);
        return;
      }
      document.querySelector("#nav-settings")?.click();
      setTimeout(() => {
        document.querySelector('#sp-settings-tabs [data-settings-tab="mods"]')?.click();
      }, 60);
    }
  }

  function buildOverlayUrl(overlayKey) {
    if (!overlayKey) return "";
    const handle = encodeURIComponent(readUserHandle());
    return `${location.origin}/overlay/${overlayKey}/${handle}`;
  }

  function renderHub() {
    const greetingName = document.getElementById("sp-wh-user-name");
    const gridEl = document.getElementById("sp-wh-tile-grid");
    const inspectorEl = document.getElementById("sp-wh-inspector");
    if (!gridEl || !inspectorEl) return;

    if (greetingName) greetingName.textContent = readUserDisplayName();

    const activeCat = CATEGORIES.find((c) => c.id === selectedCategoryId) || CATEGORIES[0];
    const items = getItemsForCategory(activeCat.id);
    if (selectedItemKey && !items.some((it) => `${it.type}:${it.name}` === selectedItemKey)) {
      selectedItemKey = "";
    }

    // Esquerda: Grade visual
    gridEl.innerHTML = CATEGORIES.map((cat) => {
      const isSelected = cat.id === activeCat.id;
      const count = getItemsForCategory(cat.id).length;
      return `
        <button type="button" class="sp-wh-tile ${isSelected ? "is-active" : ""}" data-wh-cat="${cat.id}" aria-pressed="${isSelected}">
          ${count > 0 ? `<span class="sp-wh-tile-count" title="${count} criado(s)">${count}</span>` : ""}
          <span class="sp-wh-tile-icon">${ICONS[cat.id] || ""}</span>
          <span class="sp-wh-tile-foot">${escHtml(cat.label)}</span>
        </button>
      `;
    }).join("");

    gridEl.querySelectorAll("[data-wh-cat]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedCategoryId = btn.dataset.whCat;
        selectedItemKey = "";
        renderHub();
      });
    });

    // Direita: Card de opção selecionada + histórico + ações
    const overlayUrl = buildOverlayUrl(activeCat.overlayKey);
    const selectedItem = items.find((it) => `${it.type}:${it.name}` === selectedItemKey) || null;
    const canEdit = Boolean(selectedItem) || activeCat.id === "alerts" || activeCat.id === "automations";
    const editLabel = selectedItem
      ? `Editar "${selectedItem.name}"`
      : activeCat.id === "alerts"
        ? "Configurar Alertas & Vozes"
        : activeCat.id === "automations"
          ? "Abrir Automações (Mods)"
          : "Selecione uma opção para Editar";

    const historyContentHtml = items.length
      ? `
        <div class="sp-wh-history-header">
          <span>Histórico de ${escHtml(activeCat.label)}</span>
          <small>${items.length} ${items.length === 1 ? "item" : "itens"}</small>
        </div>
        <div class="sp-wh-history-list" role="listbox" aria-label="Histórico de ${escHtml(activeCat.label)}">
          ${items.map((it) => {
            const key = `${it.type}:${it.name}`;
            const isSel = key === selectedItemKey;
            return `
              <button type="button" class="sp-wh-history-item ${isSel ? "is-selected" : ""}" data-wh-item="${escHtml(key)}" role="option" aria-selected="${isSel}">
                <span class="sp-wh-history-dot" aria-hidden="true"></span>
                <span class="sp-wh-history-meta">
                  <strong>${escHtml(it.name)}</strong>
                  <small>${escHtml(it.title || activeCat.desc)}</small>
                </span>
                <i class="fa-solid ${isSel ? "fa-circle-check" : "fa-chevron-right"}" aria-hidden="true"></i>
              </button>
            `;
          }).join("")}
        </div>
      `
      : `
        <p class="sp-wh-empty-lead">
          O histórico está vazio agora,<br>
          tente criar um novo ${escHtml(activeCat.singular)} agora mesmo.
        </p>
        <div class="sp-wh-empty-slot">
          <span>Nenhum ${escHtml(activeCat.singular)} foi criado.</span>
        </div>
      `;

    inspectorEl.innerHTML = `
      <div class="sp-wh-inspector-head">
        <div class="sp-wh-inspector-title">
          <span class="sp-wh-inspector-mini-icon">${ICONS[activeCat.id] || ""}</span>
          <h3>${escHtml(activeCat.label)}</h3>
        </div>
        ${overlayUrl ? `
          <div class="sp-wh-inspector-quick">
            <button type="button" class="sp-wh-quick-btn" id="sp-wh-copy-obs" title="Copiar link do overlay OBS">
              <i class="fa-regular fa-copy" aria-hidden="true"></i>
            </button>
            <button type="button" class="sp-wh-quick-btn" id="sp-wh-open-obs" title="Abrir overlay OBS em nova aba">
              <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i>
            </button>
          </div>
        ` : ""}
      </div>

      <div class="sp-wh-history-surface">
        <div class="sp-wh-history-body">
          ${historyContentHtml}
        </div>

        <div class="sp-wh-action-dock">
          <button type="button" class="sp-wh-btn-create" id="sp-wh-btn-create">
            Criar um novo
          </button>
          <button type="button" class="sp-wh-btn-edit ${canEdit ? "is-ready" : ""}" id="sp-wh-btn-edit" ${canEdit ? "" : "disabled"}>
            ${escHtml(editLabel)}
          </button>
        </div>
      </div>
    `;

    inspectorEl.querySelectorAll("[data-wh-item]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedItemKey = btn.dataset.whItem === selectedItemKey ? "" : btn.dataset.whItem;
        renderHub();
      });
      btn.addEventListener("dblclick", () => {
        const found = items.find((it) => `${it.type}:${it.name}` === btn.dataset.whItem);
        openCategoryAction(activeCat.id, "edit", found);
      });
    });

    inspectorEl.querySelector("#sp-wh-btn-create")?.addEventListener("click", () => {
      openCategoryAction(activeCat.id, "create", null);
    });

    inspectorEl.querySelector("#sp-wh-btn-edit")?.addEventListener("click", () => {
      if (!canEdit) return;
      openCategoryAction(activeCat.id, "edit", selectedItem);
    });

    inspectorEl.querySelector("#sp-wh-copy-obs")?.addEventListener("click", async (e) => {
      try { await navigator.clipboard.writeText(overlayUrl); } catch {}
      const btn = e.currentTarget;
      btn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i>';
      setTimeout(() => { btn.innerHTML = '<i class="fa-regular fa-copy" aria-hidden="true"></i>'; }, 1400);
    });

    inspectorEl.querySelector("#sp-wh-open-obs")?.addEventListener("click", () => {
      if (overlayUrl) window.open(overlayUrl, "_blank", "noopener,noreferrer");
    });
  }

  window.addEventListener("streampix:widgets-updated", (ev) => {
    if (Array.isArray(ev?.detail?.widgets)) {
      cachedWidgets = ev.detail.widgets.slice();
    }
    renderHub();
  });

  window.addEventListener("storage", (ev) => {
    if (ev.key === WIDGET_STORAGE_KEY || ev.key === SESSION_KEY || ev.key === "streampix-dynamic-ad-v1" || ev.key === "streampix-goal-widget-v1") {
      renderHub();
    }
  });

  window.StreamPixRefreshWidgetsHub = renderHub;

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", renderHub);
  } else {
    renderHub();
  }
})();
