// StreamPix — Estúdio de Meta Dinâmica (Widgets OBS)
(function () {
  const STORAGE_KEY = "streampix-goal-widget-v1";
  const DEFAULT_GOAL = {
    name: "meta-dinamica-live",
    title: "Meta da Live · Novo Setup",
    subtitle: "Cada apoio via PIX aparece ao vivo na tela!",
    targetCents: 50000,
    initialCents: 0,
    autoSyncDonations: true,
    allowOverflow: true,
    showPercentage: true,
    showAmounts: true,
    showLastDonor: true,
    shimmer: true,
    celebrateOnComplete: true,
    skin: "default",
    style: "neon",
    primaryColor: "#a855f7",
    secondaryColor: "#14d3e0",
    bgColor: "#0b1322",
    textColor: "#f8fafc",
    startedAt: new Date().toISOString()
  };

  let goalState = loadLocalGoal();
  let simulatedExtraCents = 0;
  let lastSimulatedDonor = "Apoiador da Live";
  let mounted = false;
  let activeSkinEngine = null;

  const GOAL_SKINS = [
    { id: "fire", label: "Fogo", icon: "fa-solid fa-fire-flame-curved", color: "#fb923c", ready: true, badge: "Novo" },
    { id: "winter", label: "Inverno", icon: "fa-regular fa-snowflake", color: "#7dd3fc", ready: false, badge: "Em breve" },
    { id: "water", label: "Água", icon: "fa-solid fa-droplet", color: "#38bdf8", ready: false, badge: "Em breve" },
    { id: "nature", label: "Natureza", icon: "fa-solid fa-leaf", color: "#4ade80", ready: false, badge: "Em breve" },
    { id: "air", label: "Ar", icon: "fa-solid fa-wind", color: "#e2e8f0", ready: false, badge: "Em breve" },
    { id: "volcano", label: "Vulcões", icon: "fa-solid fa-volcano", color: "#f87171", ready: false, badge: "Em breve" },
    { id: "universe", label: "Universo", icon: "fa-solid fa-meteor", color: "#c084fc", ready: false, badge: "Em breve" },
    { id: "default", label: "Padrão", icon: "fa-solid fa-sparkles", color: "#22d3ee", ready: true, badge: "Ativo" }
  ];

  function getAuthToken() {
    try { return localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1") || ""; } catch { return ""; }
  }

  function getCurrentHandle() {
    try {
      const u = window.StreamPixAuth?.getUser?.();
      if (u?.handle) return String(u.handle).replace(/^@/, "");
    } catch {}
    const fromDom = document.querySelector("#profile-handle-text, #obs-qr-url-display")?.textContent || "";
    const m = fromDom.match(/@([a-z0-9._-]+)/i) || fromDom.match(/\/overlay\/qr\/([a-z0-9._-]+)/i);
    return (m?.[1] || "seucanal").toLowerCase();
  }

  function loadLocalGoal() {
    try {
      const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (raw && typeof raw === "object") return { ...DEFAULT_GOAL, ...raw };
    } catch {}
    return { ...DEFAULT_GOAL };
  }

  function saveLocalGoal(cfg, { broadcast = true } = {}) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(cfg)); } catch {}
    if (broadcast) {
      try {
        const bc = new BroadcastChannel("streampix-goal-sync");
        bc.postMessage({ handle: getCurrentHandle(), config: { ...cfg }, ts: Date.now() });
        bc.close();
      } catch {}
    }
  }

  function fmtBRL(cents) {
    return (Number(cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function escHtml(v) {
    return String(v ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function buildGoalOverlayUrl() {
    const handle = getCurrentHandle();
    return `${location.origin}/overlay/goal/${encodeURIComponent(handle)}`;
  }

  function mountGoalStudio() {
    const root = document.getElementById("goal-settings");
    if (!root) return;
    if (mounted) {
      syncFormFromState();
      renderPreview();
      return;
    }
    mounted = true;

    root.innerHTML = `
      <div class="goal-studio-layout">
        <form class="goal-studio-form" id="goal-settings-form">
          <div class="goal-section-card">
            <header class="goal-section-head">
              <span class="goal-step-badge">01</span>
              <div>
                <strong>Identidade da Meta Dinâmica</strong>
                <small>Defina o nome interno, título exibido na live e uma frase opcional de recompensa.</small>
              </div>
            </header>
            <div class="goal-field-grid">
              <div class="goal-field">
                <label for="goal-widget-name">Nome do widget</label>
                <input id="goal-widget-name" class="goal-input" type="text" maxlength="60" placeholder="Ex.: meta-dinamica-live">
              </div>
              <div class="goal-field">
                <label for="goal-title-input">Título da meta</label>
                <input id="goal-title-input" class="goal-input" type="text" maxlength="90" placeholder="Ex.: Meta da Live · Novo Microfone">
              </div>
            </div>
            <div class="goal-field">
              <label for="goal-subtitle-input">Subtítulo / recompensa <span style="font-weight:400;opacity:.75;">(opcional)</span></label>
              <input id="goal-subtitle-input" class="goal-input" type="text" maxlength="120" placeholder="Ex.: Ao bater 100%, fazemos sorteio ao vivo!">
            </div>
          </div>

          <div class="goal-section-card">
            <header class="goal-section-head">
              <span class="goal-step-badge">02</span>
              <div>
                <strong>Valores &amp; Sincronização em Tempo Real</strong>
                <small>A barra acompanha suas doações PIX e StreamPix Pay automaticamente no OBS.</small>
              </div>
            </header>
            <div class="goal-field-grid">
              <div class="goal-field">
                <label for="goal-target-brl">Valor alvo (R$)</label>
                <input id="goal-target-brl" class="goal-input" type="number" min="1" max="1000000" step="0.01" inputmode="decimal">
              </div>
              <div class="goal-field">
                <label for="goal-initial-brl">Valor inicial / base (R$)</label>
                <input id="goal-initial-brl" class="goal-input" type="number" min="0" max="1000000" step="0.01" inputmode="decimal">
              </div>
            </div>
            <div class="goal-toggle-list">
              <label class="goal-toggle-row">
                <span>
                  <strong>Somar doações recebidas automaticamente</strong>
                  <small>Sincroniza doações confirmadas a partir do início desta meta.</small>
                </span>
                <input type="checkbox" id="goal-auto-sync">
              </label>
              <label class="goal-toggle-row">
                <span>
                  <strong>Permitir ultrapassar 100%</strong>
                  <small>Exibe porcentagem acima de 100% com brilho dourado ao bater a meta.</small>
                </span>
                <input type="checkbox" id="goal-allow-overflow">
              </label>
              <label class="goal-toggle-row">
                <span>
                  <strong>Mostrar último apoiador</strong>
                  <small>Exibe discretamente quem enviou a doação mais recente.</small>
                </span>
                <input type="checkbox" id="goal-show-last-donor">
              </label>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
              <button type="button" class="goal-btn-ghost" id="goal-reset-counter-btn">
                <i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Zerar contagem a partir de agora
              </button>
              <small id="goal-started-label" style="font-size:11px;color:#64748b;"></small>
            </div>
          </div>

          <div class="goal-section-card">
            <header class="goal-section-head">
              <span class="goal-step-badge">03</span>
              <div>
                <strong>Aparência &amp; Animação OBS</strong>
                <small>Escolha o estilo visual, paleta de cores e efeitos luminosos.</small>
              </div>
            </header>
            <div class="goal-style-grid" id="goal-style-grid" role="group" aria-label="Estilo da meta">
              <button type="button" class="goal-style-btn" data-goal-style="neon">
                <span><strong>Neon StreamPix</strong><small>Gradiente vibrante com brilho dinâmico</small></span>
                <i class="fa-solid fa-sparkles" aria-hidden="true"></i>
              </button>
              <button type="button" class="goal-style-btn" data-goal-style="glass">
                <span><strong>Minimal Glass</strong><small>Vidro translúcido elegante na live</small></span>
                <i class="fa-regular fa-gem" aria-hidden="true"></i>
              </button>
              <button type="button" class="goal-style-btn" data-goal-style="pill">
                <span><strong>Cyber Pill</strong><small>Formato pílula compacto de alto impacto</small></span>
                <i class="fa-solid fa-capsules" aria-hidden="true"></i>
              </button>
              <button type="button" class="goal-style-btn" data-goal-style="classic">
                <span><strong>Clássico OBS</strong><small>Alto contraste nítido em qualquer jogo</small></span>
                <i class="fa-solid fa-tv" aria-hidden="true"></i>
              </button>
            </div>

            <div class="goal-color-grid">
              <label class="goal-color-chip">
                <input type="color" id="goal-color-primary">
                <span>Cor 1</span>
              </label>
              <label class="goal-color-chip">
                <input type="color" id="goal-color-secondary">
                <span>Cor 2</span>
              </label>
              <label class="goal-color-chip">
                <input type="color" id="goal-color-bg">
                <span>Fundo</span>
              </label>
              <label class="goal-color-chip">
                <input type="color" id="goal-color-text">
                <span>Texto</span>
              </label>
            </div>

            <div class="goal-toggle-list">
              <label class="goal-toggle-row">
                <span><strong>Mostrar porcentagem (%)</strong><small>Exibe o percentual no topo direito da barra.</small></span>
                <input type="checkbox" id="goal-show-pct">
              </label>
              <label class="goal-toggle-row">
                <span><strong>Mostrar valores (atual / alvo)</strong><small>Exibe R$ arrecadado e o objetivo embaixo.</small></span>
                <input type="checkbox" id="goal-show-amounts">
              </label>
              <label class="goal-toggle-row">
                <span><strong>Brilho contínuo na barra (Shimmer)</strong><small>Onda luminosa suave percorrendo o progresso.</small></span>
                <input type="checkbox" id="goal-shimmer">
              </label>
            </div>
          </div>

          <div class="goal-section-card">
            <header class="goal-section-head">
              <span class="goal-step-badge">04</span>
              <div>
                <strong>Skins e Personalizações</strong>
                <small>Aplique efeitos elementais ao vivo. Na skin Fogo, a barra vira plasma, acende chamas reativas acima de 80% e incendeia por completo aos 100%.</small>
              </div>
            </header>
            <div class="goal-skins-grid" id="goal-skins-grid" role="group" aria-label="Skins e Personalizações">
              ${GOAL_SKINS.map((sk) => `
                <button type="button" class="goal-skin-card ${sk.id === "fire" ? "is-fire-card" : ""}" data-goal-skin="${sk.id}" ${sk.ready ? "" : "disabled"}>
                  <span class="goal-skin-icon" style="color:${sk.color};"><i class="${sk.icon}" aria-hidden="true"></i></span>
                  <strong>${sk.label}</strong>
                  <span class="goal-skin-badge ${sk.id === "fire" ? "is-live" : ""}">${sk.badge}</span>
                </button>
              `).join("")}
            </div>
          </div>

          <div class="goal-actions-bar">
            <button type="submit" class="goal-btn-primary" id="goal-save-btn">
              <i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Salvar &amp; Sincronizar OBS
            </button>
            <span class="goal-save-status" id="goal-save-status" role="status" aria-live="polite"></span>
          </div>
        </form>

        <aside class="goal-preview-aside">
          <div class="goal-stage-card">
            <div class="goal-stage-head">
              <strong><i class="fa-solid fa-bullseye" style="color:#14d3e0;" aria-hidden="true"></i> Prévia ao vivo no OBS</strong>
              <div style="display:flex;gap:5px;flex-wrap:wrap;">
                <button type="button" class="goal-btn-ghost" id="goal-sim-donate-btn" style="height:28px;padding:0 9px;font-size:11px;">
                  <i class="fa-solid fa-bolt" style="color:#14d3e0;" aria-hidden="true"></i> +R$ 25
                </button>
                <button type="button" class="goal-btn-ghost" data-goal-sim-pct="50" style="height:28px;padding:0 8px;font-size:11px;">50%</button>
                <button type="button" class="goal-btn-ghost" data-goal-sim-pct="85" style="height:28px;padding:0 8px;font-size:11px;">85% 🔥</button>
                <button type="button" class="goal-btn-ghost" data-goal-sim-pct="100" style="height:28px;padding:0 8px;font-size:11px;">100% 🔥</button>
                <button type="button" class="goal-btn-ghost" id="goal-sim-reset-btn" style="height:28px;padding:0 8px;font-size:11px;" title="Resetar simulação">
                  <i class="fa-solid fa-rotate-left" aria-hidden="true"></i>
                </button>
              </div>
            </div>
            <div class="goal-stage-canvas" id="goal-preview-stage"></div>
          </div>

          <div class="goal-stage-card">
            <div class="goal-stage-head">
              <strong><i class="fa-solid fa-link" style="color:#a855f7;" aria-hidden="true"></i> Fonte de Navegador OBS</strong>
              <small style="font-size:11px;color:#64748b;">600 × 180 px · fundo transparente</small>
            </div>
            <div class="goal-obs-url-box">
              <code id="goal-obs-url-display"></code>
              <button type="button" class="goal-btn-ghost" id="goal-copy-url-btn" style="height:30px;padding:0 10px;font-size:11px;">
                <i class="fa-regular fa-copy" aria-hidden="true"></i> Copiar
              </button>
            </div>
            <div style="display:flex;gap:8px;flex-wrap:wrap;">
              <button type="button" class="goal-btn-ghost" id="goal-open-overlay-btn" style="flex:1;justify-content:center;">
                <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i> Abrir overlay OBS
              </button>
            </div>
          </div>
        </aside>
      </div>
    `;

    bindGoalEvents(root);
    syncFormFromState();
    renderPreview();
    void loadGoalFromServer();
  }

  function syncFormFromState() {
    const q = (id) => document.getElementById(id);
    if (!q("goal-widget-name")) return;
    q("goal-widget-name").value = goalState.name || DEFAULT_GOAL.name;
    q("goal-title-input").value = goalState.title || "";
    q("goal-subtitle-input").value = goalState.subtitle || "";
    q("goal-target-brl").value = (Math.max(100, Number(goalState.targetCents) || 50000) / 100).toFixed(2);
    q("goal-initial-brl").value = (Math.max(0, Number(goalState.initialCents) || 0) / 100).toFixed(2);
    q("goal-auto-sync").checked = goalState.autoSyncDonations !== false;
    q("goal-allow-overflow").checked = goalState.allowOverflow !== false;
    q("goal-show-last-donor").checked = goalState.showLastDonor !== false;
    q("goal-show-pct").checked = goalState.showPercentage !== false;
    q("goal-show-amounts").checked = goalState.showAmounts !== false;
    q("goal-shimmer").checked = goalState.shimmer !== false;
    q("goal-color-primary").value = goalState.primaryColor || DEFAULT_GOAL.primaryColor;
    q("goal-color-secondary").value = goalState.secondaryColor || DEFAULT_GOAL.secondaryColor;
    q("goal-color-bg").value = goalState.bgColor || DEFAULT_GOAL.bgColor;
    q("goal-color-text").value = goalState.textColor || DEFAULT_GOAL.textColor;

    document.querySelectorAll("#goal-style-grid .goal-style-btn").forEach((b) => {
      const active = b.dataset.goalStyle === (goalState.style || "neon");
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });

    document.querySelectorAll("#goal-skins-grid .goal-skin-card").forEach((b) => {
      const active = b.dataset.goalSkin === (goalState.skin || "default");
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });

    const startedLabel = q("goal-started-label");
    if (startedLabel && goalState.startedAt) {
      const dt = new Date(goalState.startedAt);
      startedLabel.textContent = Number.isFinite(dt.getTime())
        ? `Contando desde ${dt.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" })}`
        : "";
    }

    const urlEl = q("goal-obs-url-display");
    if (urlEl) urlEl.textContent = buildGoalOverlayUrl();
  }

  function readStateFromForm() {
    const q = (id) => document.getElementById(id);
    if (!q("goal-widget-name")) return;
    goalState.name = String(q("goal-widget-name").value || "").trim() || DEFAULT_GOAL.name;
    goalState.title = String(q("goal-title-input").value || "").trim() || "Meta da Live";
    goalState.subtitle = String(q("goal-subtitle-input").value || "").trim();
    goalState.targetCents = Math.max(100, Math.round(Number(q("goal-target-brl").value || 500) * 100));
    goalState.initialCents = Math.max(0, Math.round(Number(q("goal-initial-brl").value || 0) * 100));
    goalState.autoSyncDonations = Boolean(q("goal-auto-sync").checked);
    goalState.allowOverflow = Boolean(q("goal-allow-overflow").checked);
    goalState.showLastDonor = Boolean(q("goal-show-last-donor").checked);
    goalState.showPercentage = Boolean(q("goal-show-pct").checked);
    goalState.showAmounts = Boolean(q("goal-show-amounts").checked);
    goalState.shimmer = Boolean(q("goal-shimmer").checked);
    goalState.primaryColor = q("goal-color-primary").value || DEFAULT_GOAL.primaryColor;
    goalState.secondaryColor = q("goal-color-secondary").value || DEFAULT_GOAL.secondaryColor;
    goalState.bgColor = q("goal-color-bg").value || DEFAULT_GOAL.bgColor;
    goalState.textColor = q("goal-color-text").value || DEFAULT_GOAL.textColor;
    saveLocalGoal(goalState);
  }

  let lastPreviewSkinId = "";

  function renderPreview(deltaCents = 0) {
    const stage = document.getElementById("goal-preview-stage");
    if (!stage) return;
    const target = Math.max(100, Number(goalState.targetCents) || 50000);
    const current = Math.max(0, (Number(goalState.initialCents) || 0) + simulatedExtraCents);
    const rawPct = (current / target) * 100;
    const displayPct = goalState.allowOverflow ? Math.round(rawPct) : Math.min(100, Math.round(rawPct));
    const barPct = Math.min(100, Math.max(0, rawPct));
    const completed = rawPct >= 100;
    const skinId = goalState.skin || "default";

    let widgetEl = stage.querySelector(".sp-goal-widget");
    const needFullMount = !widgetEl || lastPreviewSkinId !== skinId;

    if (needFullMount) {
      if (activeSkinEngine) {
        try { activeSkinEngine.destroy(); } catch {}
        activeSkinEngine = null;
      }
      stage.innerHTML = `
        <div class="sp-goal-widget">
          <div class="sp-goal-top">
            <h4 class="sp-goal-title"></h4>
            <span class="sp-goal-pct"></span>
          </div>
          <p class="sp-goal-sub"></p>
          <div class="sp-goal-bar-track">
            <div class="sp-goal-bar-fill" style="width:${barPct.toFixed(1)}%;"></div>
          </div>
          <div class="sp-goal-foot">
            <span class="sp-goal-amounts"></span>
            <span class="sp-goal-last-donor"></span>
          </div>
        </div>
      `;
      widgetEl = stage.querySelector(".sp-goal-widget");
      lastPreviewSkinId = skinId;
    }

    // Atualiza classes, cores, textos e barra IN-PLACE (transição suave sem destruir o canvas de fogo!)
    widgetEl.className = `sp-goal-widget is-style-${goalState.style || "neon"} is-skin-${skinId} ${goalState.shimmer && skinId === "default" ? "is-shimmer" : ""} ${completed ? "is-completed" : ""}`;
    widgetEl.style.setProperty("--goal-c1", goalState.primaryColor || "#a855f7");
    widgetEl.style.setProperty("--goal-c2", goalState.secondaryColor || "#14d3e0");
    widgetEl.style.setProperty("--goal-bg", goalState.bgColor || "#0b1322");
    widgetEl.style.setProperty("--goal-text", goalState.textColor || "#f8fafc");

    const titleEl = widgetEl.querySelector(".sp-goal-title");
    const pctEl = widgetEl.querySelector(".sp-goal-pct");
    const subEl = widgetEl.querySelector(".sp-goal-sub");
    const fillEl = widgetEl.querySelector(".sp-goal-bar-fill");
    const footEl = widgetEl.querySelector(".sp-goal-foot");
    const amountsEl = widgetEl.querySelector(".sp-goal-amounts");
    const donorEl = widgetEl.querySelector(".sp-goal-last-donor");

    if (titleEl) titleEl.textContent = goalState.title || "Meta da Live";
    if (pctEl) {
      pctEl.hidden = !goalState.showPercentage;
      pctEl.textContent = `${displayPct}%`;
    }
    if (subEl) {
      subEl.hidden = !goalState.subtitle;
      subEl.textContent = goalState.subtitle || "";
    }
    if (fillEl) {
      fillEl.style.width = `${barPct.toFixed(1)}%`;
    }
    if (footEl) footEl.hidden = !goalState.showAmounts && !goalState.showLastDonor;
    if (amountsEl) {
      amountsEl.innerHTML = goalState.showAmounts ? `${fmtBRL(current)} <span style="opacity:.65;font-weight:500;">/ ${fmtBRL(target)}</span>` : "";
    }
    if (donorEl) {
      donorEl.hidden = !goalState.showLastDonor;
      donorEl.innerHTML = `<i class="fa-solid fa-heart" style="color:${escHtml(skinId === "fire" ? "#fb923c" : goalState.secondaryColor)};font-size:10px;" aria-hidden="true"></i> ${escHtml(lastSimulatedDonor)}`;
    }

    if (deltaCents > 0) {
      const pop = document.createElement("span");
      pop.className = "sp-goal-delta-pop";
      pop.textContent = `+${fmtBRL(deltaCents)}`;
      widgetEl.appendChild(pop);
      setTimeout(() => pop.remove(), 1500);
    }

    if (skinId !== "default" && window.StreamPixGoalSkins?.mount) {
      if (!activeSkinEngine) {
        activeSkinEngine = window.StreamPixGoalSkins.mount(widgetEl, skinId, { pct: rawPct });
      } else {
        activeSkinEngine.update?.(rawPct);
      }
      if (deltaCents > 0) activeSkinEngine.triggerBurst?.();
    }
  }

  function bindGoalEvents(root) {
    const form = root.querySelector("#goal-settings-form");
    const statusEl = root.querySelector("#goal-save-status");

    form?.addEventListener("input", () => {
      readStateFromForm();
      renderPreview();
    });
    form?.addEventListener("change", () => {
      readStateFromForm();
      renderPreview();
    });

    root.querySelectorAll("#goal-style-grid .goal-style-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        goalState.style = btn.dataset.goalStyle || "neon";
        saveLocalGoal(goalState);
        syncFormFromState();
        renderPreview();
      });
    });

    root.querySelectorAll("#goal-skins-grid .goal-skin-card").forEach((btn) => {
      btn.addEventListener("click", () => {
        if (btn.disabled) return;
        goalState.skin = btn.dataset.goalSkin || "default";
        saveLocalGoal(goalState);
        syncFormFromState();
        renderPreview();
      });
    });

    root.querySelectorAll("[data-goal-sim-pct]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const pctTarget = Number(btn.dataset.goalSimPct || 50);
        const target = Math.max(100, Number(goalState.targetCents) || 50000);
        const initial = Math.max(0, Number(goalState.initialCents) || 0);
        simulatedExtraCents = Math.max(0, Math.round((target * pctTarget) / 100) - initial);
        renderPreview(1000);
      });
    });

    root.querySelector("#goal-reset-counter-btn")?.addEventListener("click", () => {
      goalState.startedAt = new Date().toISOString();
      goalState.initialCents = 0;
      simulatedExtraCents = 0;
      saveLocalGoal(goalState);
      syncFormFromState();
      renderPreview();
      if (statusEl) statusEl.textContent = "Contagem zerada! Clique em Salvar para aplicar no OBS.";
    });

    root.querySelector("#goal-sim-donate-btn")?.addEventListener("click", () => {
      const names = ["Lucas", "Clara", "ApolloFan", "BielTV", "Mika"];
      lastSimulatedDonor = names[Math.floor(Math.random() * names.length)];
      simulatedExtraCents += 2500;
      renderPreview(2500);
    });

    root.querySelector("#goal-sim-reset-btn")?.addEventListener("click", () => {
      simulatedExtraCents = 0;
      renderPreview(0);
    });

    root.querySelector("#goal-copy-url-btn")?.addEventListener("click", async () => {
      const url = buildGoalOverlayUrl();
      try { await navigator.clipboard.writeText(url); } catch {}
      const btn = root.querySelector("#goal-copy-url-btn");
      if (btn) {
        const orig = btn.innerHTML;
        btn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i> Copiado!';
        setTimeout(() => { btn.innerHTML = orig; }, 1600);
      }
    });

    root.querySelector("#goal-open-overlay-btn")?.addEventListener("click", () => {
      window.open(buildGoalOverlayUrl(), "_blank", "noopener,noreferrer");
    });

    form?.addEventListener("submit", async (e) => {
      e.preventDefault();
      readStateFromForm();
      if (statusEl) statusEl.textContent = "Salvando e sincronizando com o OBS...";
      const tok = getAuthToken();
      try {
        if (tok) {
          const res = await fetch("/api/widgets", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
            body: JSON.stringify({
              widgetType: "goal",
              type: "goal",
              name: goalState.name,
              config: { ...goalState }
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.ok) throw new Error(data?.error || "Falha ao salvar Meta Dinâmica.");
        }
        saveLocalGoal(goalState, { broadcast: true });
        window.StreamPixUpsertLocalWidgetCard?.({
          type: "goal",
          name: goalState.name,
          title: `${goalState.title} · ${fmtBRL(goalState.targetCents)}`
        });
        if (statusEl) statusEl.textContent = "Meta Dinâmica salva e sincronizada em tempo real com o OBS!";
      } catch (err) {
        if (statusEl) statusEl.textContent = err?.message || "Salvo localmente. Faça login para sincronizar no servidor.";
      }
    });
  }

  async function loadGoalFromServer() {
    const tok = getAuthToken();
    if (!tok) return;
    try {
      const res = await fetch("/api/widgets", { headers: { authorization: `Bearer ${tok}` } });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok || !Array.isArray(data.widgets)) return;
      const found = data.widgets.find((w) => w.type === "goal");
      if (found?.config && typeof found.config === "object") {
        goalState = { ...DEFAULT_GOAL, ...found.config, name: found.name || found.config.name || DEFAULT_GOAL.name };
        saveLocalGoal(goalState);
        syncFormFromState();
        renderPreview();
      }
    } catch {}
  }

  window.addEventListener("streampix:open-dynamic-goal", mountGoalStudio);
  window.StreamPixMountDynamicGoal = mountGoalStudio;
})();
