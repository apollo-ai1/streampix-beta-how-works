// StreamPix CEO / DONO Administrative Console & Autonomous Executive AI
const CEO_EMAIL = "admin@example.com";
const ADMIN_STATE_KEY = "streampix-ceo-controls-v1";
const FLAGGED_KEY = "streampix-ceo-flagged-v1";
const API_BASE = ["streampix.investechsoftwares.com", "streampix.jhonnathan-dev1.workers.dev", "localhost", "127.0.0.1"].includes(location.hostname)
  ? ""
  : "https://streampix.jhonnathan-dev1.workers.dev";

function loadFlaggedItems() {
  try {
    const saved = JSON.parse(localStorage.getItem(FLAGGED_KEY) || "[]");
    return Array.isArray(saved) ? saved : [];
  } catch {
    return [];
  }
}

function saveFlaggedItems(items) {
  try { localStorage.setItem(FLAGGED_KEY, JSON.stringify(items)); } catch {}
}

function getAdminControls() {
  try {
    return {
      launchGate: true,
      maintenance: false,
      registrations: true,
      pixProduction: true,
      antiBotStrict: true,
      kokoroVoice: true,
      ...JSON.parse(localStorage.getItem(ADMIN_STATE_KEY) || "{}")
    };
  } catch {
    return { launchGate: true, maintenance: false, registrations: true, pixProduction: true, antiBotStrict: true, kokoroVoice: true };
  }
}

function getAuthToken() {
  try {
    return localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1") || "";
  } catch { return ""; }
}

function saveAdminControls(state) {
  try { localStorage.setItem(ADMIN_STATE_KEY, JSON.stringify(state)); } catch {}
}

function getCurrentUser() {
  try {
    return JSON.parse(localStorage.getItem("streampix-auth-session-v1") || sessionStorage.getItem("streampix-auth-session-v1") || "null");
  } catch { return null; }
}

function isCeoUser(user = getCurrentUser()) {
  if (!user) return false;
  const email = String(user.email || "").trim().toLowerCase();
  const role = String(user.role || "").trim().toLowerCase();
  return email === CEO_EMAIL || role === "ceo" || role === "admin" || user.isCeo === true || user.isAdmin === true;
}

function loadPlatformSnapshot() {
  let accounts = [];
  let ledger = [];
  let balanceCents = 0;
  try { accounts = JSON.parse(localStorage.getItem("streampix-auth-accounts-v1") || "[]"); } catch {}
  try { ledger = JSON.parse(localStorage.getItem("streampix-wallet-ledger") || "[]"); } catch {}
  try { balanceCents = Number(localStorage.getItem("streampix-wallet-balance-cents") || "0"); } catch {}
  return { accounts, ledger, balanceCents, controls: getAdminControls() };
}

class StreamPixAdminEngine {
  constructor() {
    this.active = false;
    this.tab = "controle";
    this.chatHistory = [];
    this.flaggedItems = loadFlaggedItems();
    this.syncVisibility();
    window.addEventListener("streampix:auth-change", () => this.syncVisibility());
    window.addEventListener("storage", () => this.syncVisibility());
  }

  resetLocalPlatformData() {
    const keysToClear = [
      "streampix-wallet-balance-cents",
      "streampix-wallet-ledger",
      "streampix-withdrawal-limits-v1",
      "streampix-widgets-v1",
      "streampix-polls-v1",
      "streampix-mobile-chat-sessions-v1",
      FLAGGED_KEY
    ];
    keysToClear.forEach((k) => { try { localStorage.removeItem(k); } catch {} });
    this.flaggedItems = [];
    this.chatHistory = [];
    window.dispatchEvent(new CustomEvent("streampix:ledger-updated"));
    this.renderTab(this.tab);
  }

  _mountHeaderButton() {
    if (!isCeoUser()) return;
    const actions = document.querySelector(".header-actions");
    if (!actions || document.querySelector("#header-admin-toggle")) return;
    const btn = document.createElement("button");
    btn.id = "header-admin-toggle";
    btn.type = "button";
    btn.className = "header-action sp-ceo-header-btn";
    btn.setAttribute("aria-label", "Painel CEO");
    btn.title = "Painel CEO";
    btn.innerHTML = '<i class="fa-solid fa-crown" aria-hidden="true"></i>';
    btn.addEventListener("click", () => this.setMode(true));
    actions.insertBefore(btn, actions.firstChild);
  }

  _mountAdminShell() {
    if (!isCeoUser() || document.querySelector("#sp-admin-shell")) return;
    const shell = document.createElement("div");
    shell.id = "sp-admin-shell";
    shell.className = "sp-admin-shell";
    shell.hidden = true;
    shell.innerHTML = `
      <aside class="sp-admin-sidebar">
        <div>
          <div class="sp-admin-brand">
            <img src="streampix-mark.png" alt="StreamPix">
            <div>
              <strong>StreamPix</strong>
              <span>CEO • DONO</span>
            </div>
          </div>
          <nav class="sp-admin-nav" aria-label="Navegação Administrativa">
            <button type="button" class="sp-admin-nav-btn is-active" data-admin-tab="controle"><i class="fa-solid fa-sliders"></i> Controle</button>
            <button type="button" class="sp-admin-nav-btn" data-admin-tab="saques"><i class="fa-solid fa-money-bill-transfer"></i> Saques <span class="sp-admin-pill-count" id="sp-admin-wd-count" hidden>0</span></button>
            <button type="button" class="sp-admin-nav-btn" data-admin-tab="dados"><i class="fa-solid fa-users"></i> Usuários &amp; Saldos</button>
            <button type="button" class="sp-admin-nav-btn" data-admin-tab="notificacoes"><i class="fa-solid fa-bell"></i> Notificações</button>
            <button type="button" class="sp-admin-nav-btn" data-admin-tab="metricas"><i class="fa-solid fa-chart-pie"></i> Métricas</button>
            <button type="button" class="sp-admin-nav-btn" data-admin-tab="plugins"><i class="fa-solid fa-plug"></i> Plugins</button>
            <button type="button" class="sp-admin-nav-btn" data-admin-tab="moderacao"><i class="fa-solid fa-shield-virus"></i> Moderação</button>
            <button type="button" class="sp-admin-nav-btn is-ai" data-admin-tab="chat"><i class="fa-solid fa-brain"></i> Chat IA CEO</button>
          </nav>
        </div>
        <button type="button" class="sp-secondary-btn" id="sp-admin-exit"><i class="fa-solid fa-arrow-left"></i> Voltar ao App</button>
      </aside>
      <section class="sp-admin-main">
        <header class="sp-admin-topbar">
          <div>
            <h2 id="sp-admin-title">Controle Geral</h2>
            <p id="sp-admin-subtitle">Comando central do proprietário (admin@example.com)</p>
          </div>
          <div style="display:flex;align-items:center;gap:10px;">
            <span class="sp-ceo-badge"><i class="fa-solid fa-crown"></i> CEO • DONO</span>
            <button type="button" class="sp-secondary-btn" id="sp-admin-exit-top" style="padding:0 14px;">Sair do Admin</button>
          </div>
        </header>
        <nav class="sp-admin-mobile-tabs" aria-label="Abas administrativas">
          <button type="button" class="sp-admin-mobile-tab is-active" data-admin-tab="controle"><i class="fa-solid fa-sliders"></i> Controle</button>
          <button type="button" class="sp-admin-mobile-tab" data-admin-tab="saques"><i class="fa-solid fa-money-bill-transfer"></i> Saques</button>
          <button type="button" class="sp-admin-mobile-tab" data-admin-tab="dados"><i class="fa-solid fa-users"></i> Usuários</button>
          <button type="button" class="sp-admin-mobile-tab" data-admin-tab="notificacoes"><i class="fa-solid fa-bell"></i> Notificações</button>
          <button type="button" class="sp-admin-mobile-tab" data-admin-tab="metricas"><i class="fa-solid fa-chart-pie"></i> Métricas</button>
          <button type="button" class="sp-admin-mobile-tab" data-admin-tab="plugins"><i class="fa-solid fa-plug"></i> Plugins</button>
          <button type="button" class="sp-admin-mobile-tab" data-admin-tab="moderacao"><i class="fa-solid fa-shield-virus"></i> Moderação</button>
          <button type="button" class="sp-admin-mobile-tab" data-admin-tab="chat"><i class="fa-solid fa-brain"></i> Chat IA</button>
        </nav>
        <div class="sp-admin-body" id="sp-admin-body"></div>
      </section>
    `;
    document.body.appendChild(shell);

    shell.querySelectorAll("[data-admin-tab]").forEach((btn) => {
      btn.addEventListener("click", () => this.switchTab(btn.dataset.adminTab));
    });
    shell.querySelector("#sp-admin-exit").addEventListener("click", () => this.setMode(false));
    shell.querySelector("#sp-admin-exit-top").addEventListener("click", () => this.setMode(false));
  }

  syncVisibility() {
    const ceo = isCeoUser();
    if (ceo) {
      this._mountHeaderButton();
      this._mountAdminShell();
      const btn = document.querySelector("#header-admin-toggle");
      if (btn) btn.hidden = false;
    } else {
      document.querySelector("#header-admin-toggle")?.remove();
      const shell = document.querySelector("#sp-admin-shell");
      if (shell) shell.remove();
      this.active = false;
    }
  }

  setMode(enable, tab = null) {
    if (enable && !isCeoUser()) return false;
    if (enable) this._mountAdminShell();
    this.active = Boolean(enable);
    const shell = document.querySelector("#sp-admin-shell");
    if (shell) shell.hidden = !this.active;
    if (this.active) {
      this.switchTab(tab || this.tab);
    }
    return true;
  }

  switchTab(tab) {
    this.tab = tab;
    const shell = document.querySelector("#sp-admin-shell");
    if (!shell) return;
    shell.querySelectorAll("[data-admin-tab]").forEach((b) => {
      b.classList.toggle("is-active", b.dataset.adminTab === tab);
    });
    const titles = {
      controle: ["Controle Geral", "Chaves mestras da plataforma em tempo real"],
      saques: ["Saques Solicitados (PIX)", "Aprove, marque como pago, cancele para pendente, reprove com estorno ou gere comprovante oficial"],
      dados: ["Usuários, Saldos & Beta", "Visualize, edite contas, ajuste saldos de carteiras e gerencie o Beta"],
      notificacoes: ["Central de Notificações", "Envie avisos em tempo real para um usuário específico ou para toda a plataforma"],
      metricas: ["Métricas Executivas", "Volume financeiro, receita StreamPix, processamento PIX e anti-bot"],
      plugins: ["Módulos & Serviços", "Motores ativos na infraestrutura StreamPix"],
      moderacao: ["Moderação & Antifraude", "Comportamentos suspeitos detectados pelo StreamPix Shield"],
      chat: ["Chat Executivo — StreamPix IA", "Assistente executivo para decisões, auditoria de contas e análise de riscos"]
    };
    const [t, s] = titles[tab] || titles.controle;
    shell.querySelector("#sp-admin-title").textContent = t;
    shell.querySelector("#sp-admin-subtitle").textContent = s;
    this.renderTab(tab);
  }

  renderTab(tab) {
    const body = document.querySelector("#sp-admin-body");
    const snap = loadPlatformSnapshot();
    const fmt = (c) => (c / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });

    if (tab === "controle") {
      const items = [
        ["launchGate", "Tela de Pré-Lançamento (Contagem Regressiva)", "Exibe barreira de lançamento com cadastro Beta + canais para visitantes e pendentes"],
        ["pixProduction", "Pagamentos PIX & StreamPix Pay", "Habilita geração de QR Code PIX e apoios com saldo taxa zero"],
        ["antiBotStrict", "StreamPix Shield (Modo Estrito)", "Exige verificação fotográfica open-source no acesso"],
        ["registrations", "Novos Cadastros de Criadores", "Permite criação de novas contas no StreamPix"],
        ["kokoroVoice", "Voz IA de Alertas OBS", "Leitura automática dos apoios recebidos na tela do criador"],
        ["maintenance", "Modo Manutenção", "Exibe aviso de manutenção para usuários comuns (CEO mantém acesso)"]
      ];
      body.innerHTML = items.map(([key, title, desc]) => `
        <div class="sp-admin-toggle-row">
          <div><strong>${title}</strong><span>${desc}</span></div>
          <label class="sp-switch">
            <input type="checkbox" data-ctrl="${key}" ${snap.controls[key] ? "checked" : ""}>
            <span class="sp-switch-track" aria-hidden="true"></span>
            <span class="sp-switch-text">${snap.controls[key] ? "Ativo" : "Desativado"}</span>
          </label>
        </div>
      `).join("");

      // Sincroniza estado real do servidor para launch.gate_enabled
      fetch(`${API_BASE}/api/launch/status`, { cache: "no-store" })
        .then((r) => r.ok ? r.json() : null)
        .then((launch) => {
          if (!launch?.ok) return;
          const inp = body.querySelector('[data-ctrl="launchGate"]');
          if (inp && inp.checked !== Boolean(launch.gateEnabled)) {
            inp.checked = Boolean(launch.gateEnabled);
            const txt = inp.closest(".sp-switch")?.querySelector(".sp-switch-text");
            if (txt) txt.textContent = inp.checked ? "Ativo" : "Desativado";
            const next = getAdminControls();
            next.launchGate = inp.checked;
            saveAdminControls(next);
          }
        })
        .catch(() => {});

      body.querySelectorAll("[data-ctrl]").forEach((inp) => {
        inp.addEventListener("change", async () => {
          const next = getAdminControls();
          next[inp.dataset.ctrl] = inp.checked;
          saveAdminControls(next);

          if (inp.dataset.ctrl === "launchGate") {
            try {
              await fetch(`${API_BASE}/api/server/config`, {
                method: "POST",
                headers: {
                  "content-type": "application/json",
                  ...(getAuthToken() ? { authorization: `Bearer ${getAuthToken()}` } : {})
                },
                body: JSON.stringify({ updates: { "launch.gate_enabled": String(inp.checked) } })
              });
              window.dispatchEvent(new CustomEvent("streampix:launch-config-updated", { detail: { gateEnabled: inp.checked } }));
            } catch {}
          }
          this.renderTab("controle");
        });
      });
      return;
    }

    if (tab === "dados") {
      const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
      body.innerHTML = `
        <div class="sp-admin-grid" style="margin-bottom:16px;" id="sp-admin-users-kpis">
          <div class="sp-admin-card"><h4>Usuários Cadastrados</h4><div class="sp-admin-kpi" id="sp-kpi-users">—</div></div>
          <div class="sp-admin-card"><h4>Saldo Total em Contas</h4><div class="sp-admin-kpi" style="color:#4ade80;" id="sp-kpi-balance">—</div></div>
          <div class="sp-admin-card"><h4>Total Recebido Acumulado</h4><div class="sp-admin-kpi" style="color:#67e8f9;" id="sp-kpi-received">—</div></div>
          <div class="sp-admin-card"><h4>Admins / CEO</h4><div class="sp-admin-kpi" style="color:#fbbf24;" id="sp-kpi-admins">—</div></div>
        </div>

        <div class="sp-admin-card" style="margin-bottom:16px;">
          <div class="sp-admin-toolbar">
            <div>
              <h4 style="margin:0;">Lista de Usuários do Servidor <span id="sp-users-count" style="color:#67e8f9;">(carregando...)</span></h4>
              <small style="color:#94a3b8;">Visualize saldos, canais, status e clique em Editar para alterar dados ou ajustar saldo.</small>
            </div>
            <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
              <input type="search" id="sp-admin-users-search" class="sp-admin-search" placeholder="Buscar nome, @handle, e-mail..." autocomplete="off">
              <button type="button" class="sp-secondary-btn" id="sp-admin-users-reload" style="height:36px;padding:0 12px;font-size:12px;"><i class="fa-solid fa-rotate"></i> Atualizar</button>
            </div>
          </div>
          <div class="sp-admin-table-wrap" id="sp-admin-users-table-wrap">
            <p style="margin:0;color:#94a3b8;font-size:12.5px;">Carregando usuários e saldos do banco do servidor...</p>
          </div>
        </div>

        <div class="sp-admin-card" style="margin-bottom:16px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;">
            <h4 style="margin:0;">Aplicações ao Beta &amp; Canais Salvos <span id="sp-beta-apps-count" style="color:#67e8f9;">(carregando...)</span></h4>
            <button type="button" class="sp-secondary-btn" id="sp-beta-apps-reload" style="height:32px;padding:0 12px;font-size:12px;"><i class="fa-solid fa-rotate"></i> Atualizar</button>
          </div>
          <div class="sp-admin-table-wrap" id="sp-beta-apps-container">
            <p style="margin:0;color:#94a3b8;font-size:12.5px;">Buscando inscrições salvas no banco do servidor...</p>
          </div>
        </div>

        <div class="sp-admin-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:10px;">
            <h4 style="margin:0;">Livro-Razão Local (${snap.ledger.length})</h4>
            <button type="button" class="sp-admin-danger-btn" id="sp-admin-reset-data"><i class="fa-solid fa-rotate-left"></i> Zerar dados locais</button>
          </div>
          <div class="sp-admin-table-wrap">
            <table class="sp-admin-table">
              <thead><tr><th>Referência</th><th>Bruto</th><th>Taxas (Processamento + StreamPix)</th><th>Líquido</th></tr></thead>
              <tbody>
                ${snap.ledger.length ? snap.ledger.map((l) => {
                  const totalFee = (l.totalDeductedCents ?? ((l.feeCents || 0) + (l.iofCents || 0)));
                  const detail = Number.isFinite(l.mpFeeCents) && Number.isFinite(l.platformFeeCents)
                    ? ` <small style="color:#94a3b8;">(Proc. ${fmt(l.mpFeeCents)} + SP ${fmt(l.platformFeeCents)})</small>`
                    : "";
                  return `<tr><td>${esc(l.ref)}</td><td>${fmt(l.grossCents)}</td><td>${fmt(totalFee)}${detail}</td><td style="color:#4ade80;">${fmt(l.netCents)}</td></tr>`;
                }).join("") : '<tr><td colspan="4" style="color:#64748b;">Nenhum depósito confirmado registrado localmente ainda.</td></tr>'}
              </tbody>
            </table>
          </div>
        </div>
      `;

      let cachedUsers = [];

      const openUserEditorModal = (userObj) => {
        document.querySelector("#sp-admin-user-editor")?.remove();
        const modal = document.createElement("div");
        modal.id = "sp-admin-user-editor";
        modal.className = "sp-admin-modal-overlay";
        const balReais = (Number(userObj.wallet?.availableCents || 0) / 100).toFixed(2);
        const isPrimaryCeo = String(userObj.email || "").toLowerCase() === CEO_EMAIL;
        modal.innerHTML = `
          <div class="sp-admin-modal-card" role="dialog" aria-modal="true" aria-label="Editar usuário">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;">
              <div>
                <h3 style="margin:0;font-size:18px;color:#fff;">Editar Conta &amp; Saldo</h3>
                <p style="margin:3px 0 0;font-size:12.5px;color:#94a3b8;">ID: ${esc(userObj.id)} · @${esc(userObj.handle)}</p>
              </div>
              <button type="button" class="sp-secondary-btn" id="sp-ed-close" style="height:34px;padding:0 12px;"><i class="fa-solid fa-xmark"></i></button>
            </div>
            <div id="sp-ed-status" hidden style="padding:9px 12px;border-radius:10px;font-size:12.5px;font-weight:600;"></div>
            <form id="sp-ed-form" class="sp-admin-form-grid">
              <label class="sp-admin-field"><span>Nome</span><input class="sp-admin-input" name="name" value="${esc(userObj.name)}" required></label>
              <label class="sp-admin-field"><span>@Handle</span><input class="sp-admin-input" name="handle" value="${esc(userObj.handle)}" required></label>
              <label class="sp-admin-field sp-col-2"><span>E-mail ${isPrimaryCeo ? "(CEO padrão protegido)" : ""}</span><input class="sp-admin-input" type="email" name="email" value="${esc(userObj.email)}" ${isPrimaryCeo ? "readonly" : ""} required></label>
              <label class="sp-admin-field"><span>Cargo</span>
                <select class="sp-admin-select" name="role" ${isPrimaryCeo ? "disabled" : ""}>
                  <option value="creator" ${userObj.role === "creator" ? "selected" : ""}>Criador</option>
                  <option value="admin" ${userObj.role === "admin" ? "selected" : ""}>Administrador</option>
                  <option value="ceo" ${userObj.role === "ceo" ? "selected" : ""}>CEO</option>
                </select>
              </label>
              <label class="sp-admin-field"><span>Status da Conta</span>
                <select class="sp-admin-select" name="status" ${isPrimaryCeo ? "disabled" : ""}>
                  <option value="active" ${userObj.status === "active" ? "selected" : ""}>Ativo</option>
                  <option value="suspended" ${userObj.status === "suspended" ? "selected" : ""}>Suspenso</option>
                  <option value="banned" ${userObj.status === "banned" ? "selected" : ""}>Banido</option>
                </select>
              </label>
              <label class="sp-admin-field"><span>Status Beta</span>
                <select class="sp-admin-select" name="betaStatus" ${isPrimaryCeo ? "disabled" : ""}>
                  <option value="approved" ${userObj.betaStatus === "approved" ? "selected" : ""}>Aprovado</option>
                  <option value="pending" ${userObj.betaStatus === "pending" ? "selected" : ""}>Pendente</option>
                  <option value="rejected" ${userObj.betaStatus === "rejected" ? "selected" : ""}>Recusado</option>
                </select>
              </label>
              <label class="sp-admin-field"><span>Plataforma Principal</span><input class="sp-admin-input" name="mainPlatform" value="${esc(userObj.mainPlatform || "Twitch")}"></label>

              <div class="sp-col-2" style="padding:14px;border-radius:14px;background:rgba(16,185,129,0.08);border:1px solid rgba(16,185,129,0.28);display:grid;gap:10px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;">
                  <strong style="font-size:13px;color:#6ee7b7;"><i class="fa-solid fa-wallet"></i> Carteira &amp; Ajuste de Saldo</strong>
                  <span style="font-size:12px;color:#cbd5e1;">Atual: <strong>${fmt(userObj.wallet?.availableCents || 0)}</strong></span>
                </div>
                <div class="sp-admin-form-grid">
                  <label class="sp-admin-field"><span>Novo Saldo Exato (R$)</span><input class="sp-admin-input" type="number" step="0.01" min="0" name="balanceReais" value="${balReais}"></label>
                  <label class="sp-admin-field"><span>Ou Somar / Subtrair (R$)</span><input class="sp-admin-input" type="number" step="0.01" name="deltaReais" placeholder="Ex.: 50 ou -10"></label>
                </div>
                <label class="sp-admin-field"><span>Motivo do ajuste (auditoria)</span><input class="sp-admin-input" name="balanceNote" placeholder="Ex.: Bônus de parceiro / Correção de saldo"></label>
              </div>

              <div class="sp-col-2" style="display:flex;justify-content:space-between;align-items:center;gap:10px;flex-wrap:wrap;margin-top:4px;">
                <button type="button" class="sp-secondary-btn" id="sp-ed-reset-fin" style="width:auto;height:40px;padding:0 14px;border-color:rgba(244,63,94,0.42);color:#fda4af;background:rgba(244,63,94,0.1);" title="Zera saldo, depósitos PIX, mensagens/doações, saques e métricas deste usuário no banco de dados"><i class="fa-solid fa-rotate-left"></i> Zerar financeiro (DB)</button>
                <div style="display:flex;gap:10px;">
                  <button type="button" class="sp-secondary-btn" id="sp-ed-cancel" style="width:auto;height:40px;padding:0 16px;">Cancelar</button>
                  <button type="submit" class="sp-submit-btn" id="sp-ed-save" style="height:40px;padding:0 20px;width:auto;"><i class="fa-solid fa-floppy-disk"></i> Salvar alterações</button>
                </div>
              </div>
            </form>
          </div>
        `;
        document.body.appendChild(modal);

        const close = () => modal.remove();
        modal.querySelector("#sp-ed-close").addEventListener("click", close);
        modal.querySelector("#sp-ed-cancel").addEventListener("click", close);
        modal.addEventListener("click", (ev) => { if (ev.target === modal) close(); });

        modal.querySelector("#sp-ed-reset-fin")?.addEventListener("click", async () => {
          const resetBtn = modal.querySelector("#sp-ed-reset-fin");
          const statusBox = modal.querySelector("#sp-ed-status");
          if (!confirm(`Tem certeza que deseja ZERAR saldo, depósitos PIX, doações e saques de ${userObj.name} (${userObj.email}) no banco de dados?`)) return;
          resetBtn.disabled = true;
          resetBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Zerando...`;
          try {
            const tok = getAuthToken();
            const res = await fetch(`${API_BASE}/api/admin/users/${encodeURIComponent(userObj.id)}/reset-financials`, {
              method: "POST",
              headers: { "content-type": "application/json", authorization: `Bearer ${tok}` }
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data?.ok) throw new Error(data?.error || "Não foi possível resetar os valores financeiros.");
            const current = getCurrentUser();
            if (current && (current.id === userObj.id || String(current.email || "").toLowerCase() === String(userObj.email || "").toLowerCase())) {
              try {
                localStorage.setItem("streampix-wallet-balance-cents", "0");
                localStorage.setItem("streampix-wallet-ledger", "[]");
              } catch {}
              window.StreamPixAuth?.refreshSession?.();
              window.dispatchEvent(new CustomEvent("streampix:wallet-updated", { detail: { balanceCents: 0 } }));
            }
            close();
            loadServerUsers();
          } catch (err) {
            statusBox.hidden = false;
            statusBox.style.background = "rgba(239,68,68,0.16)";
            statusBox.style.color = "#fca5a5";
            statusBox.textContent = err.message;
            resetBtn.disabled = false;
            resetBtn.innerHTML = `<i class="fa-solid fa-rotate-left"></i> Zerar financeiro (DB)`;
          }
        });

        modal.querySelector("#sp-ed-form").addEventListener("submit", async (ev) => {
          ev.preventDefault();
          const fd = new FormData(ev.currentTarget);
          const statusBox = modal.querySelector("#sp-ed-status");
          const saveBtn = modal.querySelector("#sp-ed-save");
          const tok = getAuthToken();
          const deltaRaw = String(fd.get("deltaReais") || "").trim();
          const exactRaw = String(fd.get("balanceReais") || "").trim();

          const payload = {
            name: String(fd.get("name") || "").trim(),
            handle: String(fd.get("handle") || "").trim(),
            email: isPrimaryCeo ? userObj.email : String(fd.get("email") || "").trim(),
            role: isPrimaryCeo ? "ceo" : String(fd.get("role") || userObj.role),
            status: isPrimaryCeo ? "active" : String(fd.get("status") || userObj.status),
            betaStatus: isPrimaryCeo ? "approved" : String(fd.get("betaStatus") || userObj.betaStatus),
            mainPlatform: String(fd.get("mainPlatform") || "Twitch").trim(),
            balanceNote: String(fd.get("balanceNote") || "").trim()
          };
          if (deltaRaw && Number(deltaRaw) !== 0) {
            payload.deltaCents = Math.round(Number(deltaRaw) * 100);
          } else if (exactRaw !== "") {
            payload.availableCents = Math.max(0, Math.round(Number(exactRaw) * 100));
          }

          saveBtn.disabled = true;
          saveBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Salvando...`;
          try {
            const res = await fetch(`${API_BASE}/api/admin/users/${encodeURIComponent(userObj.id)}`, {
              method: "PATCH",
              headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
              body: JSON.stringify(payload)
            });
            const data = await res.json().catch(() => ({}));
            if (!res.ok || !data?.ok) throw new Error(data?.error || "Não foi possível salvar.");
            const current = getCurrentUser();
            if (current && (current.id === userObj.id || String(current.email || "").toLowerCase() === String(userObj.email || "").toLowerCase())) {
              window.StreamPixAuth?.refreshSession?.();
            }
            close();
            loadServerUsers();
          } catch (err) {
            statusBox.hidden = false;
            statusBox.style.background = "rgba(239,68,68,0.16)";
            statusBox.style.color = "#fca5a5";
            statusBox.textContent = err.message;
            saveBtn.disabled = false;
            saveBtn.innerHTML = `<i class="fa-solid fa-floppy-disk"></i> Salvar alterações`;
          }
        });
      };

      const loadServerUsers = async (query = "") => {
        const wrap = body.querySelector("#sp-admin-users-table-wrap");
        const countEl = body.querySelector("#sp-users-count");
        if (!wrap) return;
        const tok = getAuthToken();
        if (!tok) {
          countEl.textContent = "(login necessário)";
          wrap.innerHTML = `<p style="margin:0;color:#fbbf24;font-size:12.5px;">Faça login novamente como CEO/Admin para listar e editar contas do servidor.</p>`;
          return;
        }
        try {
          const qs = query ? `?search=${encodeURIComponent(query)}` : "";
          const res = await fetch(`${API_BASE}/api/admin/users${qs}`, { headers: { authorization: `Bearer ${tok}` } });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.ok) throw new Error(data?.error || "Erro ao consultar usuários.");
          cachedUsers = data.users || [];
          const s = data.summary || {};
          body.querySelector("#sp-kpi-users").textContent = String(s.totalUsers ?? cachedUsers.length);
          body.querySelector("#sp-kpi-balance").textContent = fmt(s.totalBalanceCents || 0);
          body.querySelector("#sp-kpi-received").textContent = fmt(s.totalReceivedCents || 0);
          body.querySelector("#sp-kpi-admins").textContent = String(s.totalAdmins || 0);
          countEl.textContent = `(${cachedUsers.length})`;

          if (!cachedUsers.length) {
            wrap.innerHTML = `<p style="margin:0;color:#64748b;font-size:12.5px;">Nenhum usuário encontrado para o filtro informado.</p>`;
            return;
          }
          wrap.innerHTML = `
            <table class="sp-admin-table">
              <thead>
                <tr>
                  <th>Usuário</th>
                  <th>E-mail</th>
                  <th>Cargo / Status</th>
                  <th>Saldo Disponível</th>
                  <th>Canais</th>
                  <th>Ações</th>
                </tr>
              </thead>
              <tbody>
                ${cachedUsers.map((u) => {
                  const roleBadge = u.role === "ceo"
                    ? `<span class="sp-admin-pill is-ceo">CEO</span>`
                    : u.role === "admin"
                      ? `<span class="sp-admin-pill is-admin">ADMIN</span>`
                      : `<span class="sp-admin-pill">Criador</span>`;
                  const stBadge = u.status === "banned"
                    ? `<span class="sp-admin-pill is-danger">Banido</span>`
                    : u.status === "suspended"
                      ? `<span class="sp-admin-pill is-warn">Suspenso</span>`
                      : `<span class="sp-admin-pill is-ok">Ativo</span>`;
                  const chText = (u.channels || []).map((c) => c.name).join(", ") || u.mainPlatform || "—";
                  return `
                    <tr>
                      <td><strong>${esc(u.name)}</strong><br><small style="color:#67e8f9;">@${esc(u.handle)}</small></td>
                      <td style="font-size:12.5px;">${esc(u.email)}</td>
                      <td><div style="display:flex;gap:5px;flex-wrap:wrap;">${roleBadge}${stBadge}</div></td>
                      <td>
                        <strong style="color:#4ade80;font-size:14px;">${fmt(u.wallet?.availableCents || 0)}</strong><br>
                        <small style="color:#94a3b8;">Rec.: ${fmt(u.wallet?.totalReceivedCents || 0)} · ${u.txCount || 0} tx</small>
                      </td>
                      <td style="font-size:12px;color:#cbd5e1;max-width:150px;">${esc(chText)}</td>
                      <td>
                        <div class="sp-admin-action-group">
                          <button type="button" class="sp-secondary-btn" data-edit-user="${esc(u.id)}" style="height:29px;padding:0 10px;font-size:11.5px;"><i class="fa-solid fa-pen-to-square"></i> Editar / Saldo</button>
                          <button type="button" class="sp-secondary-btn" data-notify-user="${esc(u.id)}" style="height:29px;padding:0 10px;font-size:11.5px;border-color:rgba(34,211,238,0.45);color:#67e8f9;"><i class="fa-solid fa-bell"></i> Notificar</button>
                        </div>
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          `;

          wrap.querySelectorAll("[data-edit-user]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const target = cachedUsers.find((u) => u.id === btn.dataset.editUser);
              if (target) openUserEditorModal(target);
            });
          });
          wrap.querySelectorAll("[data-notify-user]").forEach((btn) => {
            btn.addEventListener("click", () => {
              this.prefillNotifyUserId = btn.dataset.notifyUser;
              this.switchTab("notificacoes");
            });
          });
        } catch (err) {
          countEl.textContent = "(erro)";
          wrap.innerHTML = `<p style="margin:0;color:#fca5a5;font-size:12.5px;">${esc(err.message)}</p>`;
        }
      };

      const loadBetaApps = async () => {
        const container = body.querySelector("#sp-beta-apps-container");
        const countEl = body.querySelector("#sp-beta-apps-count");
        if (!container) return;
        const tok = getAuthToken();
        if (!tok) {
          countEl.textContent = "(sessão expirada)";
          container.innerHTML = `<p style="margin:0;color:#fbbf24;font-size:12.5px;">Faça login novamente como CEO para gerenciar aplicações do banco.</p>`;
          return;
        }
        try {
          const res = await fetch(`${API_BASE}/api/beta/applications`, { headers: { authorization: `Bearer ${tok}` } });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.ok) throw new Error(data?.error || "Erro ao consultar aplicações.");
          const apps = data.applications || [];
          countEl.textContent = `(${apps.length})`;
          if (!apps.length) {
            container.innerHTML = `<p style="margin:0;color:#64748b;font-size:12.5px;">Nenhuma aplicação ao Beta registrada no servidor ainda.</p>`;
            return;
          }
          container.innerHTML = `
            <table class="sp-admin-table">
              <thead><tr><th>Criador</th><th>E-mail</th><th>Canais</th><th>Status</th><th>Ação</th></tr></thead>
              <tbody>
                ${apps.map((app) => {
                  const chText = (app.channels || []).map((c) => `${c.name}: ${c.url}`).join(" · ") || "—";
                  const statusColor = app.status === "approved" ? "#4ade80" : app.status === "rejected" ? "#f87171" : "#fbbf24";
                  const statusLabel = app.status === "approved" ? "Aprovado" : app.status === "rejected" ? "Recusado" : "Pendente";
                  return `
                    <tr>
                      <td><strong>${esc(app.name || app.displayName || "Criador")}</strong><br><small style="color:#67e8f9;">@${esc(app.handle)}</small></td>
                      <td>${esc(app.email)}</td>
                      <td style="max-width:240px;font-size:11.5px;color:#cbd5e1;word-break:break-word;">${esc(chText)}</td>
                      <td style="color:${statusColor};font-weight:700;">${statusLabel}</td>
                      <td>
                        ${app.status !== "approved"
                          ? `<button type="button" class="sp-secondary-btn" data-approve-beta="${esc(app.id)}" style="height:28px;padding:0 10px;font-size:11.5px;border-color:rgba(16,185,129,0.5);color:#6ee7b7;"><i class="fa-solid fa-check"></i> Aprovar</button>`
                          : `<button type="button" class="sp-secondary-btn" data-pending-beta="${esc(app.id)}" style="height:28px;padding:0 10px;font-size:11.5px;">Pendente</button>`}
                      </td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
          `;
          container.querySelectorAll("[data-approve-beta], [data-pending-beta]").forEach((btn) => {
            btn.addEventListener("click", async () => {
              const appId = btn.dataset.approveBeta || btn.dataset.pendingBeta;
              const decision = btn.dataset.approveBeta ? "approved" : "pending";
              btn.disabled = true;
              try {
                await fetch(`${API_BASE}/api/beta/applications/${encodeURIComponent(appId)}/review`, {
                  method: "POST",
                  headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
                  body: JSON.stringify({ status: decision })
                });
                loadBetaApps();
                loadServerUsers(body.querySelector("#sp-admin-users-search")?.value || "");
              } finally {
                btn.disabled = false;
              }
            });
          });
        } catch (err) {
          countEl.textContent = "(erro)";
          container.innerHTML = `<p style="margin:0;color:#fca5a5;font-size:12.5px;">${esc(err.message)}</p>`;
        }
      };

      let searchTimer = null;
      const searchInp = body.querySelector("#sp-admin-users-search");
      searchInp?.addEventListener("input", () => {
        clearTimeout(searchTimer);
        searchTimer = setTimeout(() => loadServerUsers(searchInp.value.trim()), 220);
      });
      body.querySelector("#sp-admin-users-reload")?.addEventListener("click", () => loadServerUsers(searchInp?.value.trim() || ""));
      body.querySelector("#sp-beta-apps-reload")?.addEventListener("click", loadBetaApps);
      body.querySelector("#sp-admin-reset-data")?.addEventListener("click", () => {
        this.resetLocalPlatformData();
      });

      loadServerUsers();
      loadBetaApps();
      return;
    }

    if (tab === "notificacoes") {
      const esc = (s) => String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", "\"": "&quot;", "'": "&#39;" }[c]));
      body.innerHTML = `
        <div class="sp-admin-card" style="margin-bottom:16px;">
          <h4 style="margin:0 0 12px;"><i class="fa-solid fa-paper-plane" style="color:#22d3ee;"></i> Enviar Nova Notificação</h4>
          <div id="sp-notif-send-feedback" hidden style="padding:10px 12px;border-radius:10px;font-size:12.5px;font-weight:600;margin-bottom:12px;"></div>
          <form id="sp-admin-notif-form" class="sp-admin-form-grid">
            <label class="sp-admin-field">
              <span>Destinatário</span>
              <select class="sp-admin-select" id="sp-notif-target" name="userId">
                <option value="all">Todos os usuários (Broadcast Geral)</option>
              </select>
            </label>
            <label class="sp-admin-field">
              <span>Nível / Estilo</span>
              <select class="sp-admin-select" name="level">
                <option value="info">Informativo (Azul/Ciano)</option>
                <option value="success">Sucesso / Novidade (Verde)</option>
                <option value="warning">Aviso Importante (Amarelo)</option>
                <option value="alert">Alerta Urgente (Vermelho)</option>
              </select>
            </label>
            <label class="sp-admin-field sp-col-2">
              <span>Título da Notificação</span>
              <input class="sp-admin-input" name="title" maxlength="140" placeholder="Ex.: Novidade liberada no StreamPix!" required>
            </label>
            <label class="sp-admin-field sp-col-2">
              <span>Mensagem</span>
              <textarea class="sp-admin-textarea" name="message" rows="3" maxlength="800" placeholder="Escreva a mensagem que aparecerá no sino de notificações do usuário..." required></textarea>
            </label>
            <div class="sp-col-2" style="display:flex;justify-content:flex-end;">
              <button type="submit" class="sp-submit-btn" id="sp-notif-submit-btn" style="height:42px;padding:0 22px;width:auto;">
                <i class="fa-solid fa-bell"></i> Enviar Notificação
              </button>
            </div>
          </form>
        </div>

        <div class="sp-admin-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:12px;margin-bottom:12px;flex-wrap:wrap;">
            <h4 style="margin:0;white-space:nowrap;">Histórico de Notificações Enviadas <span id="sp-notifs-hist-count" style="color:#67e8f9;"></span></h4>
            <button type="button" class="sp-secondary-btn" id="sp-notifs-hist-reload" style="height:34px;padding:0 14px;font-size:12px;width:auto;flex:none;display:inline-flex;align-items:center;gap:6px;"><i class="fa-solid fa-rotate"></i> Atualizar</button>
          </div>
          <div class="sp-admin-table-wrap" id="sp-notifs-hist-wrap">
            <p style="margin:0;color:#94a3b8;font-size:12.5px;">Carregando histórico...</p>
          </div>
        </div>
      `;

      const tok = getAuthToken();
      const targetSel = body.querySelector("#sp-notif-target");
      const histWrap = body.querySelector("#sp-notifs-hist-wrap");
      const histCount = body.querySelector("#sp-notifs-hist-count");
      const fb = body.querySelector("#sp-notif-send-feedback");

      const loadTargetUsers = async () => {
        if (!tok) return;
        try {
          const res = await fetch(`${API_BASE}/api/admin/users`, { headers: { authorization: `Bearer ${tok}` } });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.ok) return;
          const opts = ['<option value="all">Todos os usuários (Broadcast Geral)</option>']
            .concat((data.users || []).map((u) => `<option value="${esc(u.id)}">${esc(u.name)} (@${esc(u.handle)}) — ${esc(u.email)}</option>`));
          targetSel.innerHTML = opts.join("");
          if (this.prefillNotifyUserId) {
            targetSel.value = this.prefillNotifyUserId;
            this.prefillNotifyUserId = null;
          }
        } catch {}
      };

      const loadNotifHistory = async () => {
        if (!tok) {
          histWrap.innerHTML = `<p style="margin:0;color:#fbbf24;font-size:12.5px;">Sessão administrativa necessária.</p>`;
          return;
        }
        try {
          const res = await fetch(`${API_BASE}/api/admin/notifications`, { headers: { authorization: `Bearer ${tok}` } });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.ok) throw new Error(data?.error || "Erro ao consultar histórico.");
          const list = data.notifications || [];
          histCount.textContent = `(${list.length})`;
          if (!list.length) {
            histWrap.innerHTML = `<p style="margin:0;color:#64748b;font-size:12.5px;">Nenhuma notificação enviada ainda.</p>`;
            return;
          }
          const levelMap = { info: ["Info", "is-admin"], success: ["Sucesso", "is-ok"], warning: ["Aviso", "is-warn"], alert: ["Alerta", "is-danger"] };
          histWrap.innerHTML = `
            <table class="sp-admin-table">
              <thead><tr><th>Destinatário</th><th>Origem &amp; Nível</th><th>Título &amp; Mensagem</th><th>Interações</th><th>Enviada em</th></tr></thead>
              <tbody>
                ${list.map((n) => {
                  const [lbl, cls] = levelMap[n.level] || levelMap.info;
                  const dt = new Date(n.createdAt).toLocaleString("pt-BR");
                  const isManual = n.isManualModerator !== false && n.origin !== "system";
                  const repCount = Number(n.replyCount || (n.replies || []).length || 0);
                  const starCount = Number(n.starredCount || 0);
                  return `
                    <tr>
                      <td><strong>${esc(n.targetLabel)}</strong></td>
                      <td>
                        <div style="display:flex;flex-wrap:wrap;gap:5px;">
                          <span class="sp-admin-pill ${cls}">${lbl}</span>
                          <span class="sp-admin-pill ${isManual ? "is-admin" : ""}" style="${isManual ? "" : "background:rgba(148,163,184,0.14);color:#94a3b8;"}">${isManual ? "Manual" : "Sistema"}</span>
                        </div>
                      </td>
                      <td><strong>${esc(n.title)}</strong><br><small style="color:#94a3b8;">${esc(n.message)}</small></td>
                      <td style="white-space:nowrap;">
                        <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
                          ${starCount > 0 ? `<span class="sp-admin-pill is-warn" title="Favoritada por ${starCount} usuário(s)">★ ${starCount}</span>` : ""}
                          ${isManual ? `<button type="button" class="sp-secondary-btn" data-open-replies="${esc(n.id)}" style="height:28px;padding:0 10px;font-size:11.5px;${repCount > 0 ? "border-color:rgba(34,211,238,0.55);color:#67e8f9;" : ""}"><i class="fa-regular fa-comments"></i> ${repCount > 0 ? `Respostas (${repCount})` : "Conversa"}</button>` : `<small style="color:#64748b;">Somente leitura</small>`}
                        </div>
                      </td>
                      <td style="font-size:12px;color:#94a3b8;white-space:nowrap;">${esc(dt)}</td>
                    </tr>
                  `;
                }).join("")}
              </tbody>
            </table>
            <div id="sp-admin-notif-thread-drawer" hidden style="margin-top:14px;padding:14px;border-radius:12px;border:1px solid rgba(34,211,238,0.28);background:rgba(15,23,42,0.55);"></div>
          `;

          const drawer = histWrap.querySelector("#sp-admin-notif-thread-drawer");
          const openReplyDrawer = (notifObj) => {
            if (!drawer || !notifObj) return;
            const reps = Array.isArray(notifObj.replies) ? notifObj.replies : [];
            // Coleta destinatários únicos que responderam (útil em broadcast) ou destinatário direto
            const threadUsers = new Map();
            if (notifObj.userId) threadUsers.set(notifObj.userId, notifObj.targetLabel);
            reps.forEach((r) => {
              if (r.userId && !threadUsers.has(r.userId)) {
                threadUsers.set(r.userId, `${r.userName || "Usuário"}${r.userHandle ? ` (@${r.userHandle})` : ""}`);
              }
            });
            const userOpts = [...threadUsers.entries()];
            drawer.hidden = false;
            drawer.innerHTML = `
              <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
                <div>
                  <strong style="font-size:13.5px;color:#f8fafc;"><i class="fa-solid fa-comments" style="color:#22d3ee;"></i> Conversa: ${esc(notifObj.title)}</strong>
                  <div style="font-size:11.5px;color:#94a3b8;margin-top:2px;">Destinatário: ${esc(notifObj.targetLabel)}</div>
                </div>
                <button type="button" class="sp-secondary-btn" id="sp-close-notif-drawer" style="height:28px;padding:0 10px;font-size:11.5px;">Fechar</button>
              </div>
              <div style="display:grid;gap:8px;max-height:240px;overflow-y:auto;padding:8px;border-radius:10px;background:rgba(2,6,23,0.45);margin-bottom:10px;">
                ${reps.length ? reps.map((r) => `
                  <div style="padding:9px 11px;border-radius:10px;border:1px solid ${r.authorRole === "moderator" ? "rgba(34,211,238,0.3)" : "rgba(255,255,255,0.09)"};background:${r.authorRole === "moderator" ? "rgba(6,182,212,0.12)" : "rgba(30,41,59,0.65)"};">
                    <div style="display:flex;justify-content:space-between;gap:8px;font-size:11.5px;margin-bottom:4px;">
                      <strong style="color:${r.authorRole === "moderator" ? "#67e8f9" : "#f8fafc"};">${r.authorRole === "moderator" ? "Moderação · " : ""}${esc(r.authorName)}${r.userHandle && r.authorRole !== "moderator" ? ` (@${esc(r.userHandle)})` : ""}</strong>
                      <span style="color:#94a3b8;">${esc(new Date(r.createdAt).toLocaleString("pt-BR"))}</span>
                    </div>
                    <div style="font-size:12.5px;color:#e2e8f0;white-space:pre-wrap;">${esc(r.message)}</div>
                  </div>
                `).join("") : `<p style="margin:6px 4px;color:#94a3b8;font-size:12px;">O usuário ainda não respondeu a esta notificação.</p>`}
              </div>
              ${userOpts.length ? `
                <form id="sp-admin-reply-form" style="display:grid;gap:8px;">
                  ${userOpts.length > 1 ? `
                    <select class="sp-admin-select" name="targetUserId" style="height:36px;">
                      ${userOpts.map(([uid, lbl]) => `<option value="${esc(uid)}">Responder para: ${esc(lbl)}</option>`).join("")}
                    </select>
                  ` : `<input type="hidden" name="targetUserId" value="${esc(userOpts[0][0])}">`}
                  <div style="display:flex;gap:8px;">
                    <input class="sp-admin-input" name="message" maxlength="800" placeholder="Escreva uma resposta da moderação..." required style="flex:1;height:38px;">
                    <button type="submit" class="sp-submit-btn" style="height:38px;padding:0 16px;width:auto;"><i class="fa-solid fa-paper-plane"></i> Responder</button>
                  </div>
                </form>
              ` : `<p style="margin:0;color:#94a3b8;font-size:12px;">Aguardando resposta de um criador para iniciar conversa neste broadcast.</p>`}
            `;
            drawer.querySelector("#sp-close-notif-drawer")?.addEventListener("click", () => { drawer.hidden = true; });
            drawer.querySelector("#sp-admin-reply-form")?.addEventListener("submit", async (ev) => {
              ev.preventDefault();
              const f = ev.currentTarget;
              const fd = new FormData(f);
              const msg = String(fd.get("message") || "").trim();
              const targetUserId = String(fd.get("targetUserId") || "").trim();
              if (!msg || !targetUserId) return;
              const btn = f.querySelector("button[type='submit']");
              if (btn) btn.disabled = true;
              try {
                const r = await fetch(`${API_BASE}/api/admin/notifications/reply`, {
                  method: "POST",
                  headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
                  body: JSON.stringify({ notificationId: notifObj.id, targetUserId, message: msg })
                });
                const d = await r.json().catch(() => ({}));
                if (!r.ok || !d?.ok) throw new Error(d?.error || "Erro ao responder.");
                await loadNotifHistory();
                const updated = (d.notifications || []).find((x) => x.id === notifObj.id);
                if (updated) {
                  const newBtn = histWrap.querySelector(`[data-open-replies="${notifObj.id}"]`);
                  newBtn?.click();
                }
                window.dispatchEvent(new CustomEvent("streampix:notifications-refresh"));
              } catch (err) {
                alert(err.message);
              } finally {
                if (btn) btn.disabled = false;
              }
            });
          };

          histWrap.querySelectorAll("[data-open-replies]").forEach((btn) => {
            btn.addEventListener("click", () => {
              const id = btn.dataset.openReplies;
              const found = list.find((x) => x.id === id);
              openReplyDrawer(found);
            });
          });
        } catch (err) {
          histWrap.innerHTML = `<p style="margin:0;color:#fca5a5;font-size:12.5px;">${esc(err.message)}</p>`;
        }
      };

      body.querySelector("#sp-admin-notif-form").addEventListener("submit", async (ev) => {
        ev.preventDefault();
        const form = ev.currentTarget;
        const fd = new FormData(form);
        const btn = body.querySelector("#sp-notif-submit-btn");
        btn.disabled = true;
        btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Enviando...`;
        fb.hidden = true;
        try {
          const res = await fetch(`${API_BASE}/api/admin/notifications`, {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
            body: JSON.stringify({
              userId: String(fd.get("userId") || "all"),
              level: String(fd.get("level") || "info"),
              title: String(fd.get("title") || "").trim(),
              message: String(fd.get("message") || "").trim()
            })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.ok) throw new Error(data?.error || "Falha ao enviar notificação.");
          fb.hidden = false;
          fb.style.background = "rgba(16,185,129,0.16)";
          fb.style.color = "#6ee7b7";
          fb.textContent = `Notificação enviada com sucesso para: ${data.notification?.targetLabel || "destinatário"}!`;
          form.reset();
          loadNotifHistory();
          window.dispatchEvent(new CustomEvent("streampix:notifications-refresh"));
        } catch (err) {
          fb.hidden = false;
          fb.style.background = "rgba(239,68,68,0.16)";
          fb.style.color = "#fca5a5";
          fb.textContent = err.message;
        } finally {
          btn.disabled = false;
          btn.innerHTML = `<i class="fa-solid fa-bell"></i> Enviar Notificação`;
        }
      });

      body.querySelector("#sp-notifs-hist-reload")?.addEventListener("click", loadNotifHistory);
      loadTargetUsers();
      loadNotifHistory();
      return;
    }

    if (tab === "saques") {
      let currentFilter = "all";
      let cachedWithdrawals = [];
      const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
      const typeLabels = { cpf: "CPF", phone: "Telefone", email: "E-mail", random: "Chave aleatória" };

      body.innerHTML = `
        <div class="sp-admin-grid" style="margin-bottom:16px;" id="sp-wd-summary-grid">
          <div class="sp-admin-card"><h4>Pendentes de pagamento</h4><div class="sp-admin-kpi" style="color:#fbbf24;" id="sp-wd-kpi-pending">—</div><small id="sp-wd-kpi-pending-sub" style="color:#a1a1aa;">carregando...</small></div>
          <div class="sp-admin-card"><h4>Total pago via PIX</h4><div class="sp-admin-kpi" style="color:#34d399;" id="sp-wd-kpi-paid">—</div><small id="sp-wd-kpi-paid-sub" style="color:#a1a1aa;">liquidações concluídas</small></div>
          <div class="sp-admin-card"><h4>Reprovados / estornados</h4><div class="sp-admin-kpi" style="color:#f87171;" id="sp-wd-kpi-rej">—</div><small style="color:#a1a1aa;">saldo devolvido à carteira</small></div>
        </div>
        <div class="sp-admin-card sp-wd-panel">
          <div class="sp-wd-toolbar">
            <div class="sp-wd-segmented" id="sp-wd-filters">
              <button type="button" class="sp-wd-filter-btn is-active" data-wd-filter="all">Todos</button>
              <button type="button" class="sp-wd-filter-btn" data-wd-filter="pending">Pendentes</button>
              <button type="button" class="sp-wd-filter-btn" data-wd-filter="paid">Pagos</button>
              <button type="button" class="sp-wd-filter-btn" data-wd-filter="rejected">Reprovados</button>
            </div>
            <button type="button" class="sp-wd-reload-btn" id="sp-wd-reload"><i class="fa-solid fa-rotate"></i> Atualizar fila</button>
          </div>
          <div id="sp-wd-feedback" hidden style="margin-bottom:12px;padding:10px 12px;border-radius:10px;font-size:12.5px;"></div>
          <div id="sp-wd-list" style="display:grid;gap:10px;">
            <p style="margin:0;color:#a1a1aa;font-size:13px;">Carregando solicitações de saque...</p>
          </div>
        </div>
      `;

      const fb = body.querySelector("#sp-wd-feedback");
      const showFb = (msg, ok = true) => {
        if (!fb) return;
        fb.hidden = false;
        fb.style.background = ok ? "rgba(16,185,129,0.14)" : "rgba(239,68,68,0.14)";
        fb.style.border = ok ? "1px solid rgba(16,185,129,0.35)" : "1px solid rgba(239,68,68,0.35)";
        fb.style.color = ok ? "#6ee7b7" : "#fca5a5";
        fb.textContent = msg;
      };

      const renderList = () => {
        const listEl = body.querySelector("#sp-wd-list");
        if (!listEl) return;
        const rows = currentFilter === "all" ? cachedWithdrawals : cachedWithdrawals.filter((w) => w.status === currentFilter);
        if (!rows.length) {
          listEl.innerHTML = `<div class="sp-admin-empty" style="padding:26px 12px;"><i class="fa-solid fa-money-bill-transfer" style="font-size:24px;color:#71717a;margin-bottom:8px;"></i><strong>Nenhuma solicitação neste filtro</strong><p style="margin:4px 0 0;color:#a1a1aa;font-size:12.5px;">Quando criadores solicitarem saque via PIX, os pedidos aparecerão aqui com chave PIX e ações rápidas.</p></div>`;
          return;
        }
        listEl.innerHTML = rows.map((w) => {
          const stMap = {
            pending: { label: "Pendente", bg: "rgba(245,158,11,0.16)", border: "rgba(245,158,11,0.4)", color: "#fbbf24" },
            paid: { label: "Pago", bg: "rgba(16,185,129,0.16)", border: "rgba(16,185,129,0.4)", color: "#34d399" },
            rejected: { label: "Reprovado", bg: "rgba(239,68,68,0.16)", border: "rgba(239,68,68,0.4)", color: "#f87171" }
          }[w.status] || { label: w.status, bg: "rgba(255,255,255,0.08)", border: "rgba(255,255,255,0.15)", color: "#e4e4e7" };
          const dt = w.createdAt ? new Date(w.createdAt).toLocaleString("pt-BR") : "—";
          return `
            <article class="sp-wd-row-card" style="padding:14px 16px;border-radius:12px;border:1px solid ${stMap.border};background:rgba(255,255,255,0.025);display:grid;gap:10px;">
              <div style="display:flex;align-items:flex-start;justify-content:space-between;gap:12px;flex-wrap:wrap;">
                <div>
                  <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;">
                    <strong style="font-size:14.5px;color:#f4f4f5;">${esc(w.userName)}</strong>
                    <span style="font-size:12px;color:#a1a1aa;">@${esc(w.userHandle)} · ${esc(w.userEmail)}</span>
                    <span style="padding:2px 9px;border-radius:999px;font-size:11px;font-weight:700;background:${stMap.bg};border:1px solid ${stMap.border};color:${stMap.color};">${stMap.label}</span>
                  </div>
                  <div style="margin-top:6px;display:flex;align-items:center;gap:10px;flex-wrap:wrap;font-size:12.5px;color:#d4d4d8;">
                    <span><strong style="color:#a1a1aa;">Ref:</strong> <code>${esc(w.ref)}</code></span>
                    <span><strong style="color:#a1a1aa;">Chave PIX (${esc(typeLabels[w.pixType] || w.pixType)}):</strong> <code style="color:#67e8f9;font-weight:700;">${esc(w.pixKey)}</code></span>
                    <button type="button" class="sp-link-btn" data-copy-pix="${esc(w.pixKey)}" style="font-size:11.5px;"><i class="fa-regular fa-copy"></i> Copiar chave</button>
                  </div>
                  <small style="display:block;margin-top:4px;color:#71717a;font-size:11.5px;">Solicitado em ${dt}${w.paidAt ? ` · Pago em ${new Date(w.paidAt).toLocaleString("pt-BR")}` : ""}${w.adminNote ? ` · Obs: ${esc(w.adminNote)}` : ""}</small>
                </div>
                <div style="text-align:right;">
                  <div style="font-size:21px;font-weight:800;color:${w.status === "paid" ? "#34d399" : w.status === "rejected" ? "#f87171" : "#fbbf24"};font-variant-numeric:tabular-nums;">${fmt(w.amountCents)}</div>
                  <small style="color:#71717a;font-size:11px;">Comprovante: ${esc(w.receiptCode || "—")}</small>
                </div>
              </div>
              <div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;padding-top:8px;border-top:1px solid rgba(255,255,255,0.07);">
                ${w.status === "pending" ? `
                  <button type="button" class="sp-submit-btn" data-wd-action="pay" data-wd-id="${esc(w.id)}" style="width:auto;height:34px;padding:0 14px;font-size:12px;background:linear-gradient(135deg,#10b981,#059669);color:#021610;"><i class="fa-solid fa-check"></i> Marcar como Pago</button>
                  <button type="button" class="sp-secondary-btn" data-wd-action="reject" data-wd-id="${esc(w.id)}" style="height:34px;padding:0 13px;font-size:12px;border-color:rgba(239,68,68,0.45);color:#fca5a5;"><i class="fa-solid fa-xmark"></i> Reprovar</button>
                ` : ""}
                ${w.status === "paid" ? `
                  <button type="button" class="sp-secondary-btn" data-wd-action="revert_pending" data-wd-id="${esc(w.id)}" style="height:34px;padding:0 13px;font-size:12px;border-color:rgba(245,158,11,0.45);color:#fde68a;"><i class="fa-solid fa-rotate-left"></i> Cancelar (Voltar p/ Pendente)</button>
                  <button type="button" class="sp-secondary-btn" data-wd-action="reject" data-wd-id="${esc(w.id)}" style="height:34px;padding:0 13px;font-size:12px;border-color:rgba(239,68,68,0.45);color:#fca5a5;"><i class="fa-solid fa-ban"></i> Reprovar &amp; Estornar</button>
                ` : ""}
                <button type="button" class="sp-secondary-btn" data-wd-receipt="${esc(w.id)}" style="height:34px;padding:0 13px;font-size:12px;margin-left:auto;"><i class="fa-solid fa-file-invoice-dollar"></i> Gerar comprovante</button>
              </div>
            </article>
          `;
        }).join("");

        listEl.querySelectorAll("[data-copy-pix]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            try { await navigator.clipboard.writeText(btn.dataset.copyPix || ""); } catch {}
            btn.innerHTML = `<i class="fa-solid fa-check"></i> Copiada!`;
            setTimeout(() => { btn.innerHTML = `<i class="fa-regular fa-copy"></i> Copiar chave`; }, 1500);
          });
        });

        listEl.querySelectorAll("[data-wd-receipt]").forEach((btn) => {
          btn.addEventListener("click", () => {
            const item = cachedWithdrawals.find((x) => x.id === btn.dataset.wdReceipt);
            if (item) window.StreamPixReceipt?.open(item);
          });
        });

        listEl.querySelectorAll("[data-wd-action]").forEach((btn) => {
          btn.addEventListener("click", async () => {
            const action = btn.dataset.wdAction;
            const id = btn.dataset.wdId;
            let note = "";
            if (action === "reject") {
              note = window.prompt("Motivo da reprovação (opcional — o saldo será estornado automaticamente para o usuário):", "Chave PIX divergente ou revisão necessária") ?? "";
            } else if (action === "revert_pending") {
              note = "Marcação de pago cancelada pela administração; voltou para Pendente.";
            }
            btn.disabled = true;
            try {
              const res = await fetch(`${API_BASE}/api/admin/withdrawals/${encodeURIComponent(id)}`, {
                method: "PATCH",
                headers: { "content-type": "application/json", authorization: `Bearer ${getAuthToken()}` },
                body: JSON.stringify({ action, note })
              });
              const data = await res.json().catch(() => ({}));
              if (!res.ok || !data?.ok) throw new Error(data?.error || "Falha ao atualizar status do saque.");
              const msgMap = {
                pay: `Saque ${data.withdrawal.ref} marcado como PAGO! Usuário notificado automaticamente.`,
                revert_pending: `Pagamento cancelado: saque ${data.withdrawal.ref} voltou para PENDENTE.`,
                reject: `Saque ${data.withdrawal.ref} REPROVADO e valor integral estornado ao saldo do usuário.`
              };
              showFb(msgMap[action] || "Status atualizado!", true);
              await loadWithdrawals();
              window.dispatchEvent(new CustomEvent("streampix:ledger-updated"));
              window.dispatchEvent(new CustomEvent("streampix:notifications-refresh"));
            } catch (err) {
              showFb(err.message, false);
              btn.disabled = false;
            }
          });
        });
      };

      const loadWithdrawals = async () => {
        try {
          const res = await fetch(`${API_BASE}/api/admin/withdrawals?_=${Date.now()}`, {
            headers: { authorization: `Bearer ${getAuthToken()}` },
            cache: "no-store"
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.ok) throw new Error(data?.error || "Não foi possível carregar saques.");
          cachedWithdrawals = Array.isArray(data.withdrawals) ? data.withdrawals : [];
          const s = data.summary || {};
          const kP = body.querySelector("#sp-wd-kpi-pending");
          const kPSub = body.querySelector("#sp-wd-kpi-pending-sub");
          const kPd = body.querySelector("#sp-wd-kpi-paid");
          const kPdSub = body.querySelector("#sp-wd-kpi-paid-sub");
          const kR = body.querySelector("#sp-wd-kpi-rej");
          if (kP) kP.textContent = fmt(s.pendingTotalCents || 0);
          if (kPSub) kPSub.textContent = `${s.pendingCount || 0} solicitação(ões) aguardando PIX`;
          if (kPd) kPd.textContent = fmt(s.paidTotalCents || 0);
          if (kPdSub) kPdSub.textContent = `${s.paidCount || 0} saque(s) liquidado(s)`;
          if (kR) kR.textContent = String(s.rejectedCount || 0);
          const badge = document.querySelector("#sp-admin-wd-count");
          if (badge) {
            badge.textContent = String(s.pendingCount || 0);
            badge.hidden = !(s.pendingCount > 0);
          }
          renderList();
        } catch (err) {
          showFb(err.message, false);
        }
      };

      body.querySelectorAll("[data-wd-filter]").forEach((b) => {
        b.addEventListener("click", () => {
          currentFilter = b.dataset.wdFilter;
          body.querySelectorAll("[data-wd-filter]").forEach((x) => x.classList.toggle("is-active", x === b));
          renderList();
        });
      });
      body.querySelector("#sp-wd-reload")?.addEventListener("click", loadWithdrawals);
      loadWithdrawals();
      return;
    }

    if (tab === "metricas") {
      const totalGross = snap.ledger.reduce((s, l) => s + (l.grossCents || 0), 0);
      const totalPlatformRev = snap.ledger.reduce((s, l) => s + (Number.isFinite(l.platformFeeCents) ? l.platformFeeCents : 0), 0);
      const totalMpCost = snap.ledger.reduce((s, l) => s + (Number.isFinite(l.mpFeeCents) ? l.mpFeeCents : (l.feeCents || 0)), 0);
      body.innerHTML = `
        <div class="sp-admin-grid" style="margin-bottom:16px;">
          <div class="sp-admin-card"><h4>Saldo em Carteira</h4><div class="sp-admin-kpi">${fmt(snap.balanceCents)}</div></div>
          <div class="sp-admin-card"><h4>Volume PIX Processado</h4><div class="sp-admin-kpi">${fmt(totalGross)}</div></div>
          <div class="sp-admin-card"><h4>Receita StreamPix (0,20% / 0,05%)</h4><div class="sp-admin-kpi" style="color:#34d399;">${fmt(totalPlatformRev)}</div></div>
          <div class="sp-admin-card"><h4>Custo Processamento PIX (0,99%)</h4><div class="sp-admin-kpi" style="color:#67e8f9;">${fmt(totalMpCost)}</div></div>
        </div>
        <div class="sp-admin-card">
          <h4>Política de Taxas PIX & StreamPix Pay</h4>
          <table class="sp-admin-table">
            <thead><tr><th>Modalidade</th><th>Processamento</th><th>Taxa StreamPix</th><th>Total Efetivo</th></tr></thead>
            <tbody>
              <tr><td>PIX Valor baixo (&lt; R$ 100,00)</td><td>0,99%</td><td style="color:#67e8f9;font-weight:700;">+ 0,20%</td><td><strong>1,19%</strong> (sem IOF)</td></tr>
              <tr><td>PIX Valor alto (≥ R$ 100,00)</td><td>0,99%</td><td style="color:#34d399;font-weight:700;">+ 0,05%</td><td><strong>1,04%</strong> (sem IOF)</td></tr>
              <tr><td>StreamPix Pay (Saldo em conta)</td><td>0,00%</td><td style="color:#34d399;font-weight:700;">0,00%</td><td><strong>Taxa Zero (100% líquido)</strong></td></tr>
            </tbody>
          </table>
        </div>
      `;
      return;
    }

    if (tab === "plugins") {
      const plugins = [
        ["Gateway PIX Instantâneo", "Ativo • Aprovação 24h", "Processamento PIX transparente (0,99% + 0,20%/0,05%) + StreamPix Pay taxa zero"],
        ["StreamPix IA", "Ativo • Assistente Multimodal", "Assistente inteligente para criadores e painel executivo"],
        ["Voz IA de Alertas (PT-BR)", "Ativo • 4 vozes selecionáveis", "Leitura automática de apoios no notificador OBS"],
        ["StreamPix Shield Enterprise", "Ativo • Banco Open-Source (36 fotos CC0/CC-BY)", "CAPTCHA fotográfico 3×3 assinado por HMAC-SHA256 no servidor"]
      ];
      body.innerHTML = `<div class="sp-admin-grid">${plugins.map(([n, st, d]) => `
        <div class="sp-admin-card">
          <h4 style="color:#67e8f9;">${n}</h4>
          <p style="margin:0 0 8px;font-size:12.5px;color:#cbd5e1;">${d}</p>
          <span style="font-size:11.5px;color:#4ade80;font-weight:700;">● ${st}</span>
          ${n.includes("Shield") ? `<div style="margin-top:12px;"><button type="button" class="sp-secondary-btn" id="sp-ceo-test-captcha" style="height:34px;padding:0 12px;font-size:12px;"><i class="fa-solid fa-shield-halved"></i> Testar CAPTCHA agora</button></div>` : ""}
        </div>
      `).join("")}</div>`;
      body.querySelector("#sp-ceo-test-captcha")?.addEventListener("click", () => {
        window.StreamPixBotShield?.openInvestigator({ forceSuspect: true });
      });
      return;
    }

    if (tab === "moderacao") {
      const localWatchdog = window.StreamPixAiWatchdog?.getNotes?.() || [];
      const combinedWatchdog = [...(this._watchdogNotes || []), ...localWatchdog].filter((v, i, arr) => v?.id && arr.findIndex((x) => x?.id === v.id) === i).slice(0, 40);
      if (!this._watchdogLoaded) {
        this._watchdogLoaded = true;
        fetch("/api/moderation/ai-notes").then((r) => r.json()).then((d) => {
          if (d?.ok && Array.isArray(d.notes)) {
            this._watchdogNotes = d.notes;
            if (this.currentTab === "moderacao") this.renderTab("moderacao");
          }
        }).catch(() => {});
      }
      const watchdogCardHtml = `
        <div class="sp-admin-card" style="margin-bottom:14px;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;margin-bottom:10px;">
            <h4 style="margin:0;"><i class="fa-solid fa-eye" style="color:#22d3ee;margin-right:6px;"></i>Anotações da IA Observadora em Background (${combinedWatchdog.length})</h4>
            <span style="font-size:11px;color:#67e8f9;background:rgba(20,211,224,0.14);padding:3px 9px;border-radius:999px;font-weight:700;">StreamPix Watchdog Lite · Ativo</span>
          </div>
          ${combinedWatchdog.length ? `
            <table class="sp-admin-table">
              <thead><tr><th>ID</th><th>Tela</th><th>Conta</th><th>Anotação da IA</th><th>Severidade</th></tr></thead>
              <tbody>
                ${combinedWatchdog.map((n) => `
                  <tr>
                    <td>${n.id}</td>
                    <td>${n.screen || "/"}</td>
                    <td><strong>${n.account || "visitante"}</strong></td>
                    <td>${n.reason || ""}</td>
                    <td style="color:${n.severity === "high" ? "#f87171" : n.severity === "medium" ? "#fbbf24" : "#34d399"};font-weight:700;text-transform:uppercase;">${n.severity || "low"}</td>
                  </tr>
                `).join("")}
              </tbody>
            </table>
          ` : `<p style="margin:0;color:#94a3b8;font-size:12.5px;">Nenhuma anomalia visual ou erro de tela detectado pela IA observadora até o momento.</p>`}
        </div>
      `;
      if (!this.flaggedItems.length) {
        body.innerHTML = watchdogCardHtml + `
          <div class="sp-admin-card sp-admin-empty">
            <span class="studio-empty-icon is-shield"><i class="fa-solid fa-shield-halved"></i></span>
            <strong>Nenhum comportamento suspeito registrado</strong>
            <p>O StreamPix Shield está ativo e monitorando acessos e pagamentos em tempo real. Quando algum risco for sinalizado, ele aparecerá aqui.</p>
          </div>
        `;
        return;
      }
      body.innerHTML = watchdogCardHtml + `
        <div class="sp-admin-card">
          <h4>Fila de Comportamentos Suspeitos (${this.flaggedItems.length})</h4>
          <table class="sp-admin-table">
            <thead><tr><th>ID</th><th>Conta</th><th>Motivo</th><th>Risco</th><th>Status</th><th>Ações</th></tr></thead>
            <tbody>
              ${this.flaggedItems.map((item, idx) => `
                <tr>
                  <td>${item.id}</td>
                  <td><strong>${item.account}</strong></td>
                  <td>${item.reason}</td>
                  <td style="color:${item.risk >= 75 ? "#f87171" : "#fbbf24"};font-weight:700;">${item.risk}%</td>
                  <td>${item.status}</td>
                  <td style="display:flex;gap:6px;">
                    <button type="button" class="sp-link-btn" data-mod-approve="${idx}">Aprovar</button>
                    <button type="button" class="sp-link-btn" style="color:#f87171;" data-mod-block="${idx}">Bloquear</button>
                    <button type="button" class="sp-link-btn" style="color:#fbbf24;" data-mod-ai="${idx}">Analisar IA</button>
                  </td>
                </tr>
              `).join("")}
            </tbody>
          </table>
        </div>
      `;
      body.querySelectorAll("[data-mod-approve]").forEach((b) => b.addEventListener("click", () => {
        this.flaggedItems[Number(b.dataset.modApprove)].status = "Aprovado";
        saveFlaggedItems(this.flaggedItems);
        this.renderTab("moderacao");
      }));
      body.querySelectorAll("[data-mod-block]").forEach((b) => b.addEventListener("click", () => {
        this.flaggedItems[Number(b.dataset.modBlock)].status = "Bloqueado";
        saveFlaggedItems(this.flaggedItems);
        this.renderTab("moderacao");
      }));
      body.querySelectorAll("[data-mod-ai]").forEach((b) => b.addEventListener("click", () => {
        const item = this.flaggedItems[Number(b.dataset.modAi)];
        this.switchTab("chat");
        this.sendExecutiveMessage(`Analise o caso suspeito ${item.id} da conta ${item.account} (risco ${item.risk}%): "${item.reason}". Recomende se devo aprovar, monitorar ou bloquear.`);
      }));
      return;
    }

    if (tab === "chat") {
      const hasMessages = this.chatHistory.length > 0;
      body.innerHTML = `
        <div class="sp-ceo-chat-wrap">
          <div class="sp-ceo-chat-toolbar">
            <span><i class="fa-solid fa-brain"></i> StreamPix IA • Modo Executivo</span>
            ${hasMessages ? '<button type="button" class="sp-link-btn sp-link-muted" id="sp-ceo-chat-clear">Limpar conversa</button>' : ""}
          </div>
          <div class="sp-ceo-chat-messages" id="sp-ceo-chat-messages">
            ${hasMessages
              ? this.chatHistory.map((m) => `<div class="sp-ceo-msg ${m.role === "user" ? "is-user" : "is-ai"}">${m.content}</div>`).join("")
              : `
                <div class="sp-ceo-chat-empty">
                  <span class="studio-empty-icon"><i class="fa-solid fa-crown"></i></span>
                  <strong>Assistente Executivo Pronto</strong>
                  <p>Nenhuma mensagem nesta sessão. Pergunte sobre métricas, segurança, taxas PIX ou peça uma análise estratégica.</p>
                  <div class="sp-ceo-prompts">
                    <button type="button" class="sp-ceo-prompt-chip" data-ceo-prompt="Faça um resumo do status atual da plataforma e próximos passos para escalar.">Resumo estratégico da plataforma</button>
                    <button type="button" class="sp-ceo-prompt-chip" data-ceo-prompt="Revise nossas configurações de segurança e anti-bot atuais.">Auditar segurança e anti-bot</button>
                    <button type="button" class="sp-ceo-prompt-chip" data-ceo-prompt="Como otimizar a conversão de apoios PIX e StreamPix Pay para os criadores?">Otimizar conversão PIX</button>
                  </div>
                </div>
              `
            }
          </div>
          <form class="sp-ceo-chat-form" id="sp-ceo-chat-form">
            <input id="sp-ceo-chat-input" type="text" placeholder="Pergunte sobre contas, riscos, métricas ou peça uma ação executiva..." autocomplete="off">
            <button type="submit" class="sp-submit-btn" style="width:auto;padding:0 18px;height:42px;">Enviar <i class="fa-solid fa-paper-plane"></i></button>
          </form>
        </div>
      `;
      const box = body.querySelector("#sp-ceo-chat-messages");
      box.scrollTop = box.scrollHeight;
      body.querySelector("#sp-ceo-chat-clear")?.addEventListener("click", () => {
        this.chatHistory = [];
        this.renderTab("chat");
      });
      body.querySelectorAll("[data-ceo-prompt]").forEach((btn) => {
        btn.addEventListener("click", () => this.sendExecutiveMessage(btn.dataset.ceoPrompt));
      });
      body.querySelector("#sp-ceo-chat-form").addEventListener("submit", (e) => {
        e.preventDefault();
        const inp = body.querySelector("#sp-ceo-chat-input");
        const text = inp.value.trim();
        if (!text) return;
        inp.value = "";
        this.sendExecutiveMessage(text);
      });
    }
  }

  async sendExecutiveMessage(text) {
    this.chatHistory.push({ role: "user", content: text });
    if (this.tab === "chat") this.renderTab("chat");

    const snap = loadPlatformSnapshot();
    const ceoSystem = `Você está conversando diretamente com Jhonnathan (admin@example.com), DONO e CEO do StreamPix.
Você é a StreamPix IA (Modo Executivo Autônomo).
Contexto ao vivo da plataforma:
- Contas cadastradas: ${JSON.stringify(snap.accounts.map((a) => ({ name: a.name, handle: a.handle, email: a.email })))}
- Saldo atual em centavos: ${snap.balanceCents}
- Depósitos registrados: ${snap.ledger.length}
- Fila de moderação suspeita: ${JSON.stringify(this.flaggedItems)}
- Controles ativos: ${JSON.stringify(snap.controls)}
Ajude o CEO a tomar decisões estratégicas, auditar contas e investigar comportamentos suspeitos de forma direta, analítica e autônoma.
Você tem acesso administrativo real via ferramentas: switchAdminTab (abas do painel), listWithdrawals / updateWithdrawal (saques), listPlatformUsers (usuários e saldos), sendPlatformNotification (avisos), closeAdminPanel, **reprogramAppPreview** (reprograma ao vivo o visual, CSS, variáveis de cor, layout, textos ou tema do app StreamPix para o CEO testar primeiro com confirmação independente de 5s no canto da tela — se o CEO não clicar em Aplicar em 5s, desfaz automaticamente!), **revertAppModification** (desfaz todas as modificações ao vivo), além de todas as ferramentas do app (tema, carteira, navegação, cliques e campos). Execute as ferramentas imediatamente em vez de explicar passos manuais. Para pagar, reprovar ou reverter saque e enviar notificação global, confirme com o CEO antes e só então use confirmed=true.`;

    const adminFetch = async (path, init = {}) => {
      const res = await fetch(`${API_BASE}${path}`, {
        ...init,
        headers: { "content-type": "application/json", authorization: `Bearer ${getAuthToken()}`, ...(init.headers || {}) },
        cache: "no-store"
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || data?.ok === false) throw new Error(data?.error || `HTTP ${res.status}`);
      return data;
    };
    const baseTools = window.StreamPixAI?.createTools?.(null) || {};
    const adminTools = {
      ...baseTools,
      switchAdminTab: {
        description: "Abre uma aba do Painel CEO: controle, saques, dados (usuários e saldos), notificacoes, metricas, plugins, moderacao, chat.",
        parameters: { type: "object", properties: { tab: { type: "string", enum: ["controle", "saques", "dados", "notificacoes", "metricas", "plugins", "moderacao", "chat"] } }, required: ["tab"] },
        execute: async ({ tab }) => { this.setMode(true, tab); return { success: true, tab }; }
      },
      closeAdminPanel: {
        description: "Fecha o Painel CEO e volta ao painel normal do criador.",
        parameters: { type: "object", properties: {} },
        execute: async () => { this.setMode(false); return { success: true }; }
      },
      listWithdrawals: {
        description: "Lista os saques PIX da plataforma (pendentes, pagos, reprovados) com id, ref, valor, chave PIX e usuário, além do resumo.",
        parameters: { type: "object", properties: { status: { type: "string", enum: ["all", "pending", "paid", "rejected"] } } },
        execute: async ({ status = "all" } = {}) => {
          const data = await adminFetch(`/api/admin/withdrawals?_=${Date.now()}`);
          const list = (data.withdrawals || []).filter((w) => status === "all" || w.status === status).slice(0, 25)
            .map((w) => ({ id: w.id, ref: w.ref, status: w.status, valor: (Number(w.amountCents || 0) / 100).toFixed(2), chavePix: w.pixKey, usuario: w.username || w.userEmail || w.userId, criadoEm: w.createdAt }));
          return { success: true, summary: data.summary || {}, withdrawals: list };
        }
      },
      updateWithdrawal: {
        description: "Atualiza um saque: action pay (marcar como pago), revert_pending (cancelar pagamento e voltar a pendente) ou reject (reprovar com estorno). Exige confirmed=true após confirmação explícita do CEO.",
        parameters: { type: "object", properties: { id: { type: "string" }, action: { type: "string", enum: ["pay", "revert_pending", "reject"] }, note: { type: "string" }, confirmed: { type: "boolean" } }, required: ["id", "action"] },
        execute: async ({ id, action, note = "", confirmed }) => {
          if (!confirmed) return { success: false, needsConfirmation: true, error: "Peça confirmação explícita ao CEO antes de alterar o saque." };
          const data = await adminFetch(`/api/admin/withdrawals/${encodeURIComponent(id)}`, { method: "PATCH", body: JSON.stringify({ action, note }) });
          window.dispatchEvent(new CustomEvent("streampix:ledger-updated"));
          window.dispatchEvent(new CustomEvent("streampix:notifications-refresh"));
          return { success: true, ref: data.withdrawal?.ref, status: data.withdrawal?.status };
        }
      },
      listPlatformUsers: {
        description: "Lista usuários da plataforma com nome, handle, e-mail, papel, status beta e saldo.",
        parameters: { type: "object", properties: { query: { type: "string" } } },
        execute: async ({ query = "" } = {}) => {
          const data = await adminFetch(`/api/admin/users?_=${Date.now()}`);
          const q = String(query).toLowerCase();
          const users = (data.users || []).filter((u) => !q || JSON.stringify(u).toLowerCase().includes(q)).slice(0, 30)
            .map((u) => ({ id: u.id, nome: u.displayName || u.name, handle: u.handle || u.username, email: u.email, papel: u.role, beta: u.betaStatus, saldo: (Number(u.balanceCents ?? u.availableCents ?? 0) / 100).toFixed(2) }));
          return { success: true, total: (data.users || []).length, users };
        }
      },
      sendPlatformNotification: {
        description: "Envia notificação para um usuário (userId) ou para todos (target=all). Exige confirmed=true após confirmação do CEO.",
        parameters: { type: "object", properties: { title: { type: "string" }, message: { type: "string" }, userId: { type: "string" }, target: { type: "string", enum: ["user", "all"] }, confirmed: { type: "boolean" } }, required: ["title", "message"] },
        execute: async ({ title, message, userId, target = userId ? "user" : "all", confirmed }) => {
          if (!confirmed) return { success: false, needsConfirmation: true, error: "Confirme com o CEO antes de enviar a notificação." };
          await adminFetch("/api/admin/notifications", { method: "POST", body: JSON.stringify({ title, message, body: message, userId: target === "user" ? userId : null, target, broadcast: target === "all" }) });
          return { success: true, target };
        }
      },
      reprogramAppPreview: {
        description: "Reprograma ao vivo o aplicativo StreamPix para o CEO testar em tempo real (CSS customizado, variáveis CSS --sp-*, tema ou patches de texto/classe no DOM). Exibe automaticamente o card independente no canto da tela 'Manter modificação?' com botões 'Aplicar' e 'Desfazer' — se não interagir em 5 segundos, desfaz automaticamente.",
        parameters: {
          type: "object",
          properties: {
            title: { type: "string", maxLength: 80 },
            summary: { type: "string", maxLength: 180 },
            css: { type: "string", maxLength: 6000 },
            cssVars: { type: "object" },
            theme: { type: "string", enum: ["dark", "light"] },
            domPatches: {
              type: "array",
              items: {
                type: "object",
                properties: {
                  selector: { type: "string" },
                  text: { type: "string" },
                  addClass: { type: "string" },
                  removeClass: { type: "string" },
                  style: { type: "string" }
                },
                required: ["selector"]
              }
            },
            minimizeCeoPanel: { type: "boolean" }
          },
          required: ["title"]
        },
        execute: async (args) => {
          if (!window.StreamPixCeoLiveMod) return { success: false, error: "Sandbox CEO indisponível." };
          return window.StreamPixCeoLiveMod.previewModification(args, this);
        }
      },
      revertAppModification: {
        description: "Reverte imediatamente modificações ao vivo aplicadas pela IA do CEO no aplicativo, restaurando o padrão original.",
        parameters: { type: "object", properties: {} },
        execute: async () => {
          if (!window.StreamPixCeoLiveMod) return { success: false, error: "Sandbox CEO indisponível." };
          window.StreamPixCeoLiveMod.clearAllApplied();
          return { success: true, reverted: true };
        }
      }
    };

    const errorBox = (title, msg, details = "") => `<div class="sp-ai-error-box"><strong><i class="fa-solid fa-circle-exclamation"></i> ${title}</strong><span>${msg}</span>${details ? `<small>Diagnóstico: ${details}</small>` : ""}</div>`;
    const history = this.chatHistory.filter((m) => m.role === "user" || m.role === "assistant").slice(-12).map((m) => ({ role: m.role, content: m.content }));
    try {
      let reply = null;
      if (window.StreamPixAI?.instant) reply = await window.StreamPixAI.instant(text, adminTools).catch(() => null);
      if (!reply && window.StreamPixAI?.run) {
        reply = await window.StreamPixAI.run({ instructions: ceoSystem, messages: history, toolMap: adminTools });
      } else if (!reply) {
        const res = await fetch(`${API_BASE}/api/ai-chat`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ instructions: ceoSystem, messages: history })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.reply) {
          const err = new Error(data?.error || "A IA não conseguiu responder agora.");
          err.errorType = data?.errorType || (res.status >= 500 ? "server" : "app");
          err.httpStatus = res.status;
          err.errorDetails = data?.details || "";
          throw err;
        }
        reply = data.reply;
      }
      this.chatHistory.push({ role: "assistant", content: reply });
    } catch (err) {
      const status = err?.httpStatus;
      const title = err?.errorType === "security" ? "Bloqueio de Segurança"
        : err?.errorType === "server" ? `Erro do Servidor${status ? ` (HTTP ${status})` : ""}`
          : `Erro do App${status ? ` (HTTP ${status})` : " / Conexão"}`;
      this.chatHistory.push({ role: "error", content: errorBox(title, err?.message || "Falha ao contactar a StreamPix IA.", err?.errorDetails || "") });
    }
    if (this.tab === "chat") this.renderTab("chat");
  }
}

// ============================================================================
// CEO LIVE APP REPROGRAMMING SANDBOX ("Manter modificação?" — Auto-Undo 5s)
// ============================================================================
const CEO_LIVE_MOD_KEY = "streampix-ceo-live-mods-v1";
window.StreamPixCeoLiveMod = (() => {
  let pendingTimer = null;
  let pendingTick = null;
  let activeRollback = null;

  const ensureStyleTag = () => {
    let el = document.getElementById("sp-ceo-live-mod-style");
    if (!el) {
      el = document.createElement("style");
      el.id = "sp-ceo-live-mod-style";
      document.head.appendChild(el);
    }
    return el;
  };

  const loadAppliedMods = () => {
    try { return JSON.parse(localStorage.getItem(CEO_LIVE_MOD_KEY) || "[]"); } catch { return []; }
  };

  const applySavedMods = () => {
    const mods = loadAppliedMods();
    if (!mods.length) return;
    const styleEl = ensureStyleTag();
    const cssParts = [];
    for (const mod of mods) {
      if (mod.css) cssParts.push(`/* ${mod.title || "CEO Mod"} */\n${mod.css}`);
      if (mod.cssVars && typeof mod.cssVars === "object") {
        for (const [k, v] of Object.entries(mod.cssVars)) {
          if (/^--[a-z0-9-]+$/i.test(k)) document.documentElement.style.setProperty(k, String(v));
        }
      }
      if (Array.isArray(mod.domPatches)) {
        for (const p of mod.domPatches) {
          try {
            document.querySelectorAll(p.selector).forEach((node) => {
              if (typeof p.text === "string") node.textContent = p.text;
              if (p.addClass) node.classList.add(...String(p.addClass).split(/\s+/).filter(Boolean));
              if (p.removeClass) node.classList.remove(...String(p.removeClass).split(/\s+/).filter(Boolean));
              if (p.style) node.setAttribute("style", `${node.getAttribute("style") || ""};${p.style}`);
            });
          } catch {}
        }
      }
    }
    styleEl.textContent = cssParts.join("\n\n");
  };

  const removeToast = () => {
    clearTimeout(pendingTimer);
    clearInterval(pendingTick);
    pendingTimer = null;
    pendingTick = null;
    document.getElementById("sp-ceo-mod-confirm-toast")?.remove();
  };

  const previewModification = (spec = {}, ceoController = null) => {
    if (activeRollback) {
      try { activeRollback(); } catch {}
      activeRollback = null;
    }
    removeToast();

    const styleEl = ensureStyleTag();
    const prevCss = styleEl.textContent || "";
    const prevTheme = document.body.dataset.theme || "dark";
    const prevVars = {};
    const domBackups = [];
    const wasCeoOpen = Boolean(ceoController?.active);

    // 1. Aplica CSS + variáveis + tema + DOM patches com snapshot atômico
    if (spec.css) {
      const safeCss = String(spec.css).replace(/<\/style/gi, "");
      styleEl.textContent = `${prevCss}\n/* Preview: ${spec.title || "CEO"} */\n${safeCss}`.trim();
    }
    if (spec.cssVars && typeof spec.cssVars === "object") {
      for (const [k, v] of Object.entries(spec.cssVars)) {
        if (/^--[a-z0-9-]+$/i.test(k)) {
          prevVars[k] = document.documentElement.style.getPropertyValue(k);
          document.documentElement.style.setProperty(k, String(v));
        }
      }
    }
    if (spec.theme === "dark" || spec.theme === "light") {
      document.body.dataset.theme = spec.theme;
      document.documentElement.dataset.theme = spec.theme;
    }
    if (Array.isArray(spec.domPatches)) {
      for (const p of spec.domPatches.slice(0, 16)) {
        if (!p?.selector || /script|iframe|object|embed/i.test(p.selector)) continue;
        try {
          document.querySelectorAll(p.selector).forEach((node) => {
            domBackups.push({
              node,
              text: node.textContent,
              className: node.className,
              style: node.getAttribute("style")
            });
            if (typeof p.text === "string") node.textContent = p.text;
            if (p.addClass) node.classList.add(...String(p.addClass).split(/\s+/).filter(Boolean));
            if (p.removeClass) node.classList.remove(...String(p.removeClass).split(/\s+/).filter(Boolean));
            if (p.style) node.setAttribute("style", `${node.getAttribute("style") || ""};${p.style}`);
          });
        } catch {}
      }
    }

    // Minimiza temporariamente o painel CEO para o CEO visualizar o app modificado em tempo real
    if (spec.minimizeCeoPanel !== false && wasCeoOpen && ceoController?.setMode) {
      ceoController.setMode(false);
    }

    try { window.StreamPixAiControlAura?.pulse(`Preview CEO: ${spec.title || "Modificação ao vivo"}`, 2200); } catch {}
    try { window.StreamPixCallSfx?.play("control"); } catch {}

    const rollback = (autoReverted = false) => {
      removeToast();
      styleEl.textContent = prevCss;
      for (const [k, oldVal] of Object.entries(prevVars)) {
        if (oldVal) document.documentElement.style.setProperty(k, oldVal);
        else document.documentElement.style.removeProperty(k);
      }
      if (spec.theme) {
        document.body.dataset.theme = prevTheme;
        document.documentElement.dataset.theme = prevTheme;
      }
      for (let i = domBackups.length - 1; i >= 0; i--) {
        const b = domBackups[i];
        try {
          b.node.textContent = b.text;
          b.node.className = b.className;
          if (b.style === null) b.node.removeAttribute("style");
          else b.node.setAttribute("style", b.style);
        } catch {}
      }
      activeRollback = null;
      if (wasCeoOpen && ceoController?.setMode) ceoController.setMode(true, "chat");
      try { window.StreamPixCallSfx?.play("close"); } catch {}
      if (autoReverted) {
        window.dispatchEvent(new CustomEvent("streampix:ceo-mod-reverted", { detail: { title: spec.title, auto: true } }));
      }
    };
    activeRollback = rollback;

    const commit = () => {
      removeToast();
      const mods = loadAppliedMods();
      mods.push({
        id: `mod_${Date.now().toString(36)}`,
        title: String(spec.title || "Modificação CEO").slice(0, 80),
        summary: String(spec.summary || "").slice(0, 180),
        css: spec.css || "",
        cssVars: spec.cssVars || null,
        domPatches: Array.isArray(spec.domPatches) ? spec.domPatches.slice(0, 16) : null,
        theme: spec.theme || null,
        appliedAt: new Date().toISOString()
      });
      try { localStorage.setItem(CEO_LIVE_MOD_KEY, JSON.stringify(mods.slice(-20))); } catch {}
      activeRollback = null;
      try { window.StreamPixCallSfx?.play("task"); } catch {}
    };

    // 2. Card independente no canto da tela: "Manter modificação?" + "Aplicar" + "Desfazer" (auto-desfaz em 5s!)
    const toast = document.createElement("aside");
    toast.id = "sp-ceo-mod-confirm-toast";
    toast.className = "sp-ceo-mod-toast";
    toast.setAttribute("role", "alertdialog");
    toast.setAttribute("aria-label", "Manter modificação?");
    const safeTitle = String(spec.title || "Modificação do app").replace(/[<>&]/g, "");
    const safeSummary = String(spec.summary || "Teste a alteração ao vivo. Desfazendo automaticamente em 5s se não confirmar.").replace(/[<>&]/g, "");
    toast.innerHTML = `
      <div class="sp-ceo-mod-toast-head">
        <div>
          <strong>Manter modificação?</strong>
          <span>${safeTitle}</span>
        </div>
        <span class="sp-ceo-mod-timer" id="sp-ceo-mod-countdown">5s</span>
      </div>
      <p class="sp-ceo-mod-toast-desc">${safeSummary}</p>
      <div class="sp-ceo-mod-progress"><i class="sp-ceo-mod-progress-fill"></i></div>
      <div class="sp-ceo-mod-actions">
        <button type="button" class="sp-ceo-mod-btn is-apply" id="sp-ceo-mod-apply">
          <i class="fa-solid fa-check" aria-hidden="true"></i> Aplicar
        </button>
        <button type="button" class="sp-ceo-mod-btn is-undo" id="sp-ceo-mod-undo">
          <i class="fa-solid fa-rotate-left" aria-hidden="true"></i> Desfazer
        </button>
      </div>
    `;
    document.body.appendChild(toast);
    requestAnimationFrame(() => toast.classList.add("is-visible"));

    const cdEl = toast.querySelector("#sp-ceo-mod-countdown");
    let remain = 5;
    pendingTick = setInterval(() => {
      remain = Math.max(0, remain - 1);
      if (cdEl) cdEl.textContent = `${remain}s`;
    }, 1000);

    // Se o usuário NÃO interagir em 5s, desfaz automaticamente!
    pendingTimer = setTimeout(() => rollback(true), 5000);

    toast.querySelector("#sp-ceo-mod-apply").addEventListener("click", () => commit());
    toast.querySelector("#sp-ceo-mod-undo").addEventListener("click", () => rollback(false));

    return {
      success: true,
      previewActive: true,
      autoRevertSeconds: 5,
      message: `Prévia "${safeTitle}" aplicada no app. Clique em "Aplicar" em até 5 segundos para manter ou "Desfazer" para reverter.`
    };
  };

  const clearAllApplied = () => {
    if (activeRollback) { try { activeRollback(false); } catch {} activeRollback = null; }
    removeToast();
    try { localStorage.removeItem(CEO_LIVE_MOD_KEY); } catch {}
    const styleEl = document.getElementById("sp-ceo-live-mod-style");
    if (styleEl) styleEl.textContent = "";
  };

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", applySavedMods, { once: true });
  else applySavedMods();

  return { previewModification, clearAllApplied, loadAppliedMods };
})();

// ============================================================================
// GERADOR OFICIAL DE COMPROVANTE STREAMPIX PREMIUM (DOAÇÃO / SAQUE PIX)
// ============================================================================
window.StreamPixReceipt = {
  open(w = {}) {
    const fmt = (c) => (Math.max(0, Number(c || 0)) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
    const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
    const isDonation = w.kind === "donation";
    const statusMap = {
      paid: { label: isDonation ? "DOAÇÃO CONFIRMADA" : "TRANSFERÊNCIA PAGA", color: "#34d399", bg: "rgba(16,185,129,0.16)", border: "rgba(16,185,129,0.38)", icon: "fa-circle-check" },
      pending: { label: "PAGAMENTO PENDENTE", color: "#fbbf24", bg: "rgba(245,158,11,0.16)", border: "rgba(245,158,11,0.38)", icon: "fa-clock" },
      rejected: { label: "SOLICITAÇÃO REPROVADA", color: "#f87171", bg: "rgba(239,68,68,0.16)", border: "rgba(239,68,68,0.38)", icon: "fa-circle-xmark" }
    };
    const st = statusMap[w.status] || statusMap.paid;
    const typeLabels = { cpf: "CPF", phone: "Telefone", email: "E-mail", random: "Chave aleatória" };
    const code = w.receiptCode || w.ref || `SPX-${Date.now().toString(36).toUpperCase()}`;
    const grossCents = Number(w.grossCents ?? w.amountCents ?? w.netCents ?? 0);
    const feeCents = Number(w.feeCents ?? 0);
    const netCents = Number(w.netCents ?? w.amountCents ?? grossCents);
    const amountStr = fmt(isDonation ? netCents : (w.amountCents ?? netCents));
    const createdStr = w.createdAt || w.creditedAt ? new Date(w.createdAt || w.creditedAt).toLocaleString("pt-BR") : new Date().toLocaleString("pt-BR");
    const paidStr = w.paidAt ? new Date(w.paidAt).toLocaleString("pt-BR") : (w.status === "paid" ? createdStr : "Aguardando liquidação");
    const headingTitle = isDonation ? "Comprovante de Doação" : "Comprovante de Saque PIX";

    const detailRows = isDonation
      ? [
          ["Apoiador", w.senderName || "Apoiador"],
          ["Criador beneficiado", `${w.userName || "Criador StreamPix"}${w.userHandle ? ` (@${w.userHandle})` : ""}`],
          ["Método", w.paymentMethod || "PIX"],
          ["Valor bruto", fmt(grossCents)],
          ["Taxa aplicada", feeCents > 0 ? `- ${fmt(feeCents)}` : "R$ 0,00 (Isento)"],
          ["Crédito líquido", fmt(netCents)],
          ["Referência", w.ref || "—"],
          ["Data e hora", createdStr]
        ]
      : [
          ["Beneficiário", `${w.userName || "Criador StreamPix"}${w.userHandle ? ` (@${w.userHandle})` : ""}`],
          [`Chave PIX (${typeLabels[w.pixType] || w.pixType || "PIX"})`, w.pixKey || "—"],
          ["Referência", w.ref || "—"],
          ["Solicitado em", createdStr],
          ["Liquidação", paidStr],
          ...(w.adminNote ? [["Observação", w.adminNote]] : [])
        ];

    let modal = document.querySelector("#sp-receipt-modal");
    if (!modal) {
      modal = document.createElement("div");
      modal.id = "sp-receipt-modal";
      modal.className = "sp-bot-overlay";
      document.body.appendChild(modal);
    }

    modal.innerHTML = `
      <div class="sp-bot-dialog sp-rcpt-dialog" style="width:min(490px,96vw);max-height:min(92dvh,780px);display:flex;flex-direction:column;padding:0;border-radius:22px;background:linear-gradient(165deg,#0c1526 0%,#070d18 100%);border:1px solid rgba(20,211,224,0.28);color:#f1f5f9;overflow:hidden;box-shadow:0 30px 90px rgba(0,0,0,0.72);" role="dialog" aria-modal="true" aria-label="${esc(headingTitle)} StreamPix">
        <div style="flex-shrink:0;display:flex;align-items:center;justify-content:space-between;gap:12px;padding:15px 20px;background:radial-gradient(circle at top left,rgba(20,211,224,0.16),transparent 62%);border-bottom:1px solid rgba(148,163,184,0.12);">
          <div style="display:flex;align-items:center;gap:11px;min-width:0;">
            <div style="width:36px;height:36px;flex-shrink:0;border-radius:11px;background:rgba(20,211,224,0.12);border:1px solid rgba(20,211,224,0.3);display:grid;place-items:center;">
              <img src="streampix-mark.png" alt="StreamPix" style="width:22px;height:22px;object-fit:contain;">
            </div>
            <div style="min-width:0;">
              <strong style="display:block;font-size:15px;letter-spacing:-0.01em;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(headingTitle)}</strong>
              <small style="color:#94a3b8;font-size:11.5px;">StreamPix · Investech Softwares</small>
            </div>
          </div>
          <button type="button" class="sp-auth-close" id="sp-receipt-close" style="position:static;flex-shrink:0;" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        </div>

        <div style="flex:1 1 auto;min-height:0;overflow-y:auto;overscroll-behavior:contain;padding:16px 20px;scrollbar-width:thin;">
          <div id="sp-receipt-printable" style="position:relative;padding:16px;border-radius:16px;background:rgba(15,23,42,0.72);border:1px solid rgba(148,163,184,0.16);display:grid;gap:12px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;">
              <span style="display:inline-flex;align-items:center;gap:6px;padding:4px 10px;border-radius:999px;font-size:10.5px;font-weight:800;letter-spacing:.05em;background:${st.bg};color:${st.color};border:1px solid ${st.border};"><i class="fa-solid ${st.icon}"></i> ${st.label}</span>
              <code style="font-size:11px;color:#22d3ee;background:rgba(20,211,224,0.1);padding:4px 9px;border-radius:8px;border:1px solid rgba(20,211,224,0.22);">${esc(code)}</code>
            </div>

            <div style="text-align:center;padding:8px 0 12px;border-bottom:1.5px dashed rgba(148,163,184,0.22);">
              <span style="display:block;font-size:10.5px;color:#94a3b8;text-transform:uppercase;letter-spacing:.08em;margin-bottom:4px;">${isDonation ? "Crédito líquido recebido" : "Valor da transferência"}</span>
              <strong style="font-size:clamp(26px,5vw,32px);font-weight:900;background:linear-gradient(135deg,#ffffff 30%,#67e8f9 100%);-webkit-background-clip:text;-webkit-text-fill-color:transparent;letter-spacing:-0.03em;font-variant-numeric:tabular-nums;">${esc(amountStr)}</strong>
            </div>

            <div style="display:grid;gap:8px;font-size:12.5px;">
              ${detailRows.map(([k, v]) => `
                <div style="display:flex;justify-content:space-between;align-items:baseline;gap:12px;">
                  <span style="color:#94a3b8;flex-shrink:0;">${esc(k)}</span>
                  <strong style="text-align:right;color:${k.includes("Chave") || k.includes("Crédito") ? "#67e8f9" : "#f1f5f9"};word-break:break-word;min-width:0;">${esc(v)}</strong>
                </div>
              `).join("")}
            </div>

            ${w.messageText ? `
              <div style="padding:10px 12px;border-radius:11px;background:rgba(7,13,24,0.68);border-left:3px solid #14d3e0;font-size:12.5px;color:#e2e8f0;line-height:1.45;word-break:break-word;">
                <small style="display:block;font-size:10.5px;color:#94a3b8;margin-bottom:3px;">Mensagem do apoiador</small>
                "${esc(w.messageText)}"
              </div>
            ` : ""}

            <div style="padding-top:10px;border-top:1px solid rgba(148,163,184,0.12);font-size:11px;color:#64748b;display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:6px;">
              <span><i class="fa-solid fa-shield-halved" style="color:#14d3e0;"></i> Autenticado pelo StreamPix</span>
              <span>streampix.investechsoftwares.com</span>
            </div>
          </div>
        </div>

        <div style="flex-shrink:0;padding:12px 20px 16px;border-top:1px solid rgba(148,163,184,0.14);background:rgba(4,8,16,0.55);display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px;">
          <button type="button" class="sp-submit-btn" id="sp-receipt-download-png" style="height:40px;font-size:12px;padding:0 10px;"><i class="fa-solid fa-download"></i> PNG</button>
          <button type="button" class="sp-secondary-btn" id="sp-receipt-copy" style="height:40px;font-size:12px;padding:0 10px;"><i class="fa-regular fa-copy"></i> Copiar</button>
          <button type="button" class="sp-secondary-btn" id="sp-receipt-print" style="height:40px;font-size:12px;padding:0 10px;"><i class="fa-solid fa-print"></i> PDF</button>
        </div>
      </div>
    `;

    requestAnimationFrame(() => modal.classList.add("is-open"));
    const close = () => {
      modal.classList.remove("is-open");
      setTimeout(() => { modal.innerHTML = ""; }, 200);
    };
    modal.querySelector("#sp-receipt-close")?.addEventListener("click", close);
    modal.addEventListener("click", (e) => { if (e.target === modal) close(); });

    modal.querySelector("#sp-receipt-copy")?.addEventListener("click", async (ev) => {
      const summary = [
        `${headingTitle} — StreamPix`,
        `Status: ${st.label}`,
        `Código: ${code}`,
        `Valor: ${amountStr}`,
        ...detailRows.map(([k, v]) => `${k}: ${v}`),
        ...(w.messageText ? [`Mensagem: "${w.messageText}"`] : [])
      ].join("\n");
      try {
        await navigator.clipboard.writeText(summary);
        ev.currentTarget.innerHTML = '<i class="fa-solid fa-check"></i> Copiado';
        setTimeout(() => { ev.currentTarget.innerHTML = '<i class="fa-regular fa-copy"></i> Copiar'; }, 1800);
      } catch {}
    });

    modal.querySelector("#sp-receipt-print")?.addEventListener("click", () => {
      const win = window.open("", "_blank", "width=560,height=740");
      if (!win) return;
      win.document.write(`<!doctype html><html><head><meta charset="utf-8"><title>${esc(headingTitle)} ${esc(code)}</title><style>body{font-family:Inter,Arial,sans-serif;background:#fff;color:#0f172a;padding:32px;max-width:480px;margin:0 auto;}h2{margin:0 0 6px;font-size:20px;}table{width:100%;border-collapse:collapse;margin-top:16px;}td{padding:10px 0;border-bottom:1px solid #e2e8f0;font-size:13px;}td:last-child{text-align:right;font-weight:700;}.val{font-size:32px;font-weight:800;margin:14px 0;color:#0f172a;}.st{display:inline-block;padding:4px 10px;border-radius:999px;font-size:11px;font-weight:700;background:#ecfdf5;color:#047857;}.msg{margin-top:14px;padding:10px 12px;background:#f8fafc;border-left:3px solid #0ea5e9;font-size:13px;}</style></head><body><h2>StreamPix · ${esc(headingTitle)}</h2><span class="st">${esc(st.label)}</span><div class="val">${esc(amountStr)}</div><table><tr><td>Autenticação</td><td>${esc(code)}</td></tr>${detailRows.map(([k, v]) => `<tr><td>${esc(k)}</td><td>${esc(v)}</td></tr>`).join("")}</table>${w.messageText ? `<div class="msg"><strong>Mensagem:</strong> "${esc(w.messageText)}"</div>` : ""}<p style="margin-top:22px;font-size:11px;color:#64748b;">Documento oficial StreamPix · Investech Softwares · https://streampix.investechsoftwares.com/</p><script>window.onload=()=>window.print();</script></body></html>`);
      win.document.close();
    });

    modal.querySelector("#sp-receipt-download-png")?.addEventListener("click", () => {
      const c = document.createElement("canvas");
      c.width = 960;
      c.height = 1120;
      const ctx = c.getContext("2d");
      const bgGrad = ctx.createLinearGradient(0, 0, c.width, c.height);
      bgGrad.addColorStop(0, "#050b16");
      bgGrad.addColorStop(1, "#091527");
      ctx.fillStyle = bgGrad;
      ctx.fillRect(0, 0, c.width, c.height);

      ctx.fillStyle = "#0e1a2e";
      ctx.strokeStyle = "rgba(20,211,224,0.34)";
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.roundRect(52, 52, 856, 1016, 32);
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = "#14d3e0";
      ctx.font = "800 32px Inter, Arial, sans-serif";
      ctx.fillText(`StreamPix · ${headingTitle}`, 100, 134);
      ctx.fillStyle = st.color;
      ctx.font = "700 20px Inter, Arial, sans-serif";
      ctx.fillText(`${st.label}  ·  ${code}`, 100, 178);

      ctx.fillStyle = "#ffffff";
      ctx.font = "900 66px Inter, Arial, sans-serif";
      ctx.fillText(amountStr, 100, 276);

      let y = 356;
      detailRows.slice(0, 8).forEach(([k, v]) => {
        ctx.strokeStyle = "rgba(148,163,184,0.14)";
        ctx.beginPath();
        ctx.moveTo(100, y - 34);
        ctx.lineTo(860, y - 34);
        ctx.stroke();
        ctx.fillStyle = "#94a3b8";
        ctx.font = "500 22px Inter, Arial, sans-serif";
        ctx.fillText(String(k), 100, y);
        ctx.fillStyle = "#f1f5f9";
        ctx.font = "700 22px Inter, Arial, sans-serif";
        const str = String(v).slice(0, 38);
        const tw = ctx.measureText(str).width;
        ctx.fillText(str, 860 - tw, y);
        y += 70;
      });
      ctx.fillStyle = "#64748b";
      ctx.font = "500 18px Inter, Arial, sans-serif";
      ctx.fillText("Autenticado pelo StreamPix · Investech Softwares · streampix.investechsoftwares.com", 100, 1014);

      const link = document.createElement("a");
      link.download = `comprovante-${code}.png`;
      link.href = c.toDataURL("image/png");
      link.click();
    });
  }
};

window.StreamPixAdmin = new StreamPixAdminEngine();
