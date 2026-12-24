// StreamPix — Ponte Avançada Chat da Live & Doações → Chat do Minecraft
(function () {
  const STORAGE_KEY = "streampix-minecraft-bridge-v1";
  const MC_COLOR_HEX = {
    aqua: "#55FFFF",
    green: "#55FF55",
    gold: "#FFAA00",
    yellow: "#FFFF55",
    light_purple: "#FF55FF",
    dark_purple: "#AA00AA",
    blue: "#5555FF",
    red: "#FF5555",
    white: "#FFFFFF",
    gray: "#AAAAAA"
  };

  const MC_COLOR_OPTIONS = [
    ["aqua", "Azul Ciano"],
    ["light_purple", "Roxo Claro"],
    ["green", "Verde"],
    ["gold", "Dourado"],
    ["yellow", "Amarelo"],
    ["blue", "Azul"],
    ["red", "Vermelho"],
    ["white", "Branco"],
    ["gray", "Cinza"]
  ];

  function genToken() {
    try {
      const a = new Uint8Array(12);
      crypto.getRandomValues(a);
      return "mc_" + [...a].map((b) => b.toString(16).padStart(2, "0")).join("");
    } catch {
      return "mc_" + Math.random().toString(36).slice(2) + Date.now().toString(36);
    }
  }

  const DEFAULT_CFG = {
    enabled: false,
    mode: "rcon", // "rcon" | "bridge"
    rconHost: "127.0.0.1",
    rconPort: 25575,
    rconPassword: "",
    target: "@a",
    commandMode: "tellraw", // "tellraw" | "say"
    bridgeToken: genToken(),
    prefix: "[LIVE]",
    prefixColor: "aqua",
    authorColor: "light_purple",
    messageColor: "white",
    showRoles: true,
    mirrorDonations: true,
    playSound: true,
    soundOnAllMessages: false,
    ignoreCommands: true,
    cooldownSec: 2,
    maxChars: 160,
    blockedWords: ""
  };

  function loadCfg() {
    try {
      const parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      if (parsed && typeof parsed === "object") {
        return { ...DEFAULT_CFG, ...parsed, bridgeToken: parsed.bridgeToken || genToken() };
      }
    } catch {}
    const fresh = { ...DEFAULT_CFG, bridgeToken: genToken() };
    saveCfg(fresh);
    return fresh;
  }

  function saveCfg(next) {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(next)); } catch {}
  }

  let cfg = loadCfg();
  const seenIds = new Set();
  const userCooldownMap = new Map();
  const recentLog = [];
  const stats = { sent: 0, queued: 0, filtered: 0 };
  let rconHealthy = false;
  let mounted = false;

  function escHtml(v) {
    return String(v ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));
  }

  function getAuthToken() {
    try { return localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1") || ""; } catch { return ""; }
  }

  function buildPollUrl() {
    return `${location.origin}/api/minecraft/poll?token=${encodeURIComponent(cfg.bridgeToken)}`;
  }

  function passesFilters(msg) {
    const text = String(msg?.text || "").trim();
    if (!text) return false;
    if (cfg.ignoreCommands && text.startsWith("!") && !msg.isDonation) return false;

    const blocked = String(cfg.blockedWords || "")
      .split(",")
      .map((w) => w.trim().toLowerCase())
      .filter(Boolean);
    if (blocked.length) {
      const low = text.toLowerCase();
      if (blocked.some((w) => low.includes(w))) return false;
    }

    if (!msg.isDonation && Number(cfg.cooldownSec) > 0) {
      const key = String(msg.author || "anon").toLowerCase();
      const now = Date.now();
      const prev = userCooldownMap.get(key) || 0;
      if ((now - prev) < Number(cfg.cooldownSec) * 1000) return false;
      userCooldownMap.set(key, now);
    }
    return true;
  }

  function renderMcLineHtml(msg) {
    const isDonation = Boolean(msg.isDonation || msg.superChat);
    const amountLabel = msg.amountLabel || msg.superChat || "";
    const roleBadge = cfg.showRoles
      ? (msg.isOwner ? "[DONO]" : msg.isModerator ? "[MOD]" : msg.isMember ? "[MEMBRO]" : "")
      : "";
    const roleColor = msg.isOwner ? MC_COLOR_HEX.gold : msg.isModerator ? MC_COLOR_HEX.blue : MC_COLOR_HEX.green;
    const pColor = isDonation ? MC_COLOR_HEX.gold : (MC_COLOR_HEX[cfg.prefixColor] || MC_COLOR_HEX.aqua);
    const aColor = isDonation ? MC_COLOR_HEX.yellow : (MC_COLOR_HEX[cfg.authorColor] || MC_COLOR_HEX.light_purple);
    const mColor = MC_COLOR_HEX[cfg.messageColor] || MC_COLOR_HEX.white;
    const cleanText = String(msg.text || "").slice(0, Number(cfg.maxChars) || 160);

    return `<div class="sp-mc-chat-line">` +
      (cfg.prefix ? `<span style="color:${pColor};font-weight:700;">${escHtml(cfg.prefix)} </span>` : "") +
      (isDonation && amountLabel ? `<span style="color:${MC_COLOR_HEX.green};font-weight:700;">[PIX ${escHtml(amountLabel)}] </span>` : "") +
      (roleBadge ? `<span style="color:${roleColor};font-weight:700;">${escHtml(roleBadge)} </span>` : "") +
      `<span style="color:${aColor};font-weight:700;">${escHtml(msg.author || "Espectador")}</span>` +
      `<span style="color:#aaaaaa;">: </span>` +
      `<span style="color:${mColor};">${escHtml(cleanText)}</span>` +
      `</div>`;
  }

  function updateHudAndStats() {
    const logEl = document.getElementById("sp-mc-chat-log");
    if (logEl) {
      if (!recentLog.length) {
        logEl.innerHTML = renderMcLineHtml({
          author: "LucasGamer",
          text: "salve! entrando na live agora",
          isMember: true
        }) + renderMcLineHtml({
          author: "ClaraMod",
          text: "bem-vindos ao chat! manda mensagem que aparece no Mine!",
          isModerator: true
        }) + renderMcLineHtml({
          author: "ApolloFan",
          text: "toma esse cafézinho pra live!",
          isDonation: true,
          amountLabel: "R$ 10,00"
        });
      } else {
        logEl.innerHTML = recentLog.slice(-14).map(renderMcLineHtml).join("");
        logEl.scrollTop = logEl.scrollHeight;
      }
    }
    const sSent = document.getElementById("sp-mc-stat-sent");
    const sQueued = document.getElementById("sp-mc-stat-queued");
    const sFiltered = document.getElementById("sp-mc-stat-filtered");
    if (sSent) sSent.textContent = String(stats.sent);
    if (sQueued) sQueued.textContent = String(stats.queued);
    if (sFiltered) sFiltered.textContent = String(stats.filtered);

    const pill = document.getElementById("sp-mc-status-pill");
    if (pill) {
      const online = cfg.enabled && (cfg.mode === "bridge" || rconHealthy);
      pill.classList.toggle("is-online", online);
      pill.innerHTML = !cfg.enabled
        ? '<i class="fa-solid fa-circle-pause" aria-hidden="true"></i><span>Desativado</span>'
        : cfg.mode === "bridge"
          ? '<i class="fa-solid fa-satellite-dish" aria-hidden="true"></i><span>Ponte API Ativa</span>'
          : rconHealthy
            ? '<i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>RCON Conectado</span>'
            : '<i class="fa-solid fa-plug" aria-hidden="true"></i><span>Ativo · Aguardando RCON</span>';
    }
  }

  async function dispatchMessagesToMinecraft(messages, { force = false } = {}) {
    if (!force && !cfg.enabled) return { ok: false, skipped: true };
    const accepted = [];
    for (const raw of (Array.isArray(messages) ? messages : [messages])) {
      if (!raw || !String(raw.text || "").trim()) continue;
      const msgId = String(raw.id || `${raw.author}_${raw.timestamp || ""}_${raw.text}`);
      if (!force && seenIds.has(msgId)) continue;
      if (!force) seenIds.add(msgId);
      if (seenIds.size > 600) {
        const first = seenIds.values().next().value;
        seenIds.delete(first);
      }
      if (!force && !passesFilters(raw)) {
        stats.filtered += 1;
        continue;
      }
      accepted.push({
        id: msgId,
        author: String(raw.author || "Espectador").slice(0, 40),
        text: String(raw.text || "").slice(0, Number(cfg.maxChars) || 160),
        isOwner: Boolean(raw.isOwner),
        isModerator: Boolean(raw.isModerator),
        isMember: Boolean(raw.isMember),
        isDonation: Boolean(raw.isDonation || raw.superChat),
        amountLabel: raw.amountLabel || raw.superChat || ""
      });
    }

    if (!accepted.length) {
      updateHudAndStats();
      return { ok: true, sent: 0 };
    }

    accepted.forEach((m) => recentLog.push(m));
    if (recentLog.length > 40) recentLog.splice(0, recentLog.length - 40);
    updateHudAndStats();

    const payload = {
      token: cfg.bridgeToken,
      rcon: {
        host: cfg.rconHost,
        port: Number(cfg.rconPort) || 25575,
        password: cfg.rconPassword
      },
      options: {
        target: cfg.target,
        commandMode: cfg.commandMode,
        prefix: cfg.prefix,
        prefixColor: cfg.prefixColor,
        authorColor: cfg.authorColor,
        messageColor: cfg.messageColor,
        showRoles: cfg.showRoles,
        playSound: cfg.playSound,
        soundOnAllMessages: cfg.soundOnAllMessages,
        maxChars: Number(cfg.maxChars) || 160
      },
      messages: accepted
    };

    const endpoint = cfg.mode === "rcon" ? "/api/minecraft/rcon-send" : "/api/minecraft/queue";
    try {
      const tok = getAuthToken();
      const res = await fetch(endpoint, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(tok ? { authorization: `Bearer ${tok}` } : {})
        },
        body: JSON.stringify(payload)
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) {
        if (cfg.mode === "rcon") {
          rconHealthy = true;
          stats.sent += accepted.length;
        } else {
          stats.queued += accepted.length;
        }
        updateHudAndStats();
        return data;
      }
      return { ok: false, error: data?.error || `Erro HTTP ${res.status}` };
    } catch (err) {
      return { ok: false, error: err?.message || "Falha ao enviar para o servidor Minecraft." };
    }
  }

  function buildConnectorScript() {
    const url = buildPollUrl();
    return `// StreamPix -> Minecraft Ponte Local (rode com: node streampix-mc.mjs)\n` +
      `// Ative enable-rcon=true e rcon.port=${cfg.rconPort} no server.properties do seu Minecraft\n` +
      `import { sendMinecraftRconCommands } from "./servidor/minecraft-rcon.mjs";\n` +
      `setInterval(async () => {\n` +
      `  const r = await fetch(${JSON.stringify(url)}).then(x => x.json()).catch(() => null);\n` +
      `  if (r?.commands?.length) await sendMinecraftRconCommands({ host: ${JSON.stringify(cfg.rconHost)}, port: ${Number(cfg.rconPort) || 25575}, password: "SUA_SENHA_RCON", commands: r.commands });\n` +
      `}, 1500);\n`;
  }

  function mountModsPanel() {
    const panel = document.querySelector('[data-settings-panel="mods"]');
    if (!panel || mounted) return;
    mounted = true;

    const colorOptsHtml = (selected) => MC_COLOR_OPTIONS.map(([val, label]) =>
      `<option value="${val}" ${val === selected ? "selected" : ""}>${label}</option>`
    ).join("");

    panel.innerHTML = `
      <div class="sp-mc-root" id="sp-mc-root">
        <section class="sp-mc-hero">
          <div class="sp-mc-hero-left">
            <span class="sp-mc-cube-badge" aria-hidden="true"><i class="fa-solid fa-cubes"></i></span>
            <div class="sp-mc-hero-copy">
              <h3>Chat da Live no Minecraft</h3>
              <p>Reflita automaticamente as mensagens do chat da transmissão (e doações PIX) direto no chat do Minecraft, mostrando quem enviou, cargo e mensagem colorida.</p>
            </div>
          </div>
          <div class="sp-mc-hero-right">
            <span class="sp-mc-status-pill" id="sp-mc-status-pill"></span>
            <label class="sp-mc-master-toggle">
              <input type="checkbox" id="sp-mc-enabled">
              <span>Ativar reflexo no jogo</span>
            </label>
          </div>
        </section>

        <div class="sp-mc-grid">
          <div class="sp-mc-col">
            <section class="sp-mc-card">
              <div class="sp-mc-card-head">
                <strong><i class="fa-solid fa-plug-circle-bolt" style="color:#10b981;" aria-hidden="true"></i> Modo de Conexão com o Minecraft</strong>
                <small>Java Edition · Paper · Spigot · Forge · Fabric</small>
              </div>
              <div class="sp-mc-mode-pills" role="group" aria-label="Modo de conexão Minecraft">
                <button type="button" class="sp-mc-mode-btn" data-mc-mode="rcon">
                  <strong>RCON Direto (Recomendado)</strong>
                  <small>Envia /tellraw direto para seu servidor Minecraft local ou VPS</small>
                </button>
                <button type="button" class="sp-mc-mode-btn" data-mc-mode="bridge">
                  <strong>Ponte API / Mod (Token)</strong>
                  <small>Fila em tempo real para Mod, Plugin ou script acompanhante</small>
                </button>
              </div>

              <div id="sp-mc-rcon-fields" style="display:grid;gap:10px;">
                <div class="sp-mc-field-row is-3">
                  <div class="sp-mc-field">
                    <label for="sp-mc-host">Host / IP do Minecraft</label>
                    <input id="sp-mc-host" class="sp-mc-input" type="text" placeholder="127.0.0.1">
                  </div>
                  <div class="sp-mc-field">
                    <label for="sp-mc-port">Porta RCON</label>
                    <input id="sp-mc-port" class="sp-mc-input" type="number" min="1" max="65535" placeholder="25575">
                  </div>
                  <div class="sp-mc-field">
                    <label for="sp-mc-pass">Senha RCON</label>
                    <input id="sp-mc-pass" class="sp-mc-input" type="password" autocomplete="off" placeholder="rcon.password">
                  </div>
                </div>
                <div class="sp-mc-field-row">
                  <div class="sp-mc-field">
                    <label for="sp-mc-target">Destinatário no jogo</label>
                    <input id="sp-mc-target" class="sp-mc-input" type="text" placeholder="@a (todos) ou seu nick">
                  </div>
                  <div class="sp-mc-field">
                    <label for="sp-mc-cmd-mode">Formato do comando</label>
                    <select id="sp-mc-cmd-mode" class="sp-mc-select">
                      <option value="tellraw">/tellraw (Colorido avançado)</option>
                      <option value="say">/say (Texto simples universal)</option>
                    </select>
                  </div>
                </div>
                <div class="sp-mc-btn-row">
                  <button type="button" class="sp-mc-btn" id="sp-mc-test-rcon-btn"><i class="fa-solid fa-satellite-dish" aria-hidden="true"></i> Testar conexão RCON</button>
                  <span class="sp-mc-feedback" id="sp-mc-rcon-feedback"></span>
                </div>
              </div>

              <div id="sp-mc-bridge-fields" style="display:grid;gap:9px;" hidden>
                <div class="sp-mc-field">
                  <label>Endpoint de Polling para seu Mod / Plugin / Script</label>
                  <div class="sp-mc-code-box">
                    <code id="sp-mc-poll-url"></code>
                    <button type="button" class="sp-mc-btn is-ghost" id="sp-mc-copy-poll" style="height:28px;padding:0 10px;font-size:11px;">Copiar</button>
                  </div>
                </div>
                <div class="sp-mc-btn-row">
                  <button type="button" class="sp-mc-btn is-ghost" id="sp-mc-copy-script"><i class="fa-regular fa-file-code" aria-hidden="true"></i> Copiar script ponte Node.js</button>
                  <button type="button" class="sp-mc-btn is-ghost" id="sp-mc-regen-token"><i class="fa-solid fa-key" aria-hidden="true"></i> Gerar novo token</button>
                  <span class="sp-mc-feedback" id="sp-mc-bridge-feedback"></span>
                </div>
              </div>
            </section>

            <section class="sp-mc-card">
              <div class="sp-mc-card-head">
                <strong><i class="fa-solid fa-palette" style="color:#14d3e0;" aria-hidden="true"></i> Aparência &amp; Filtros do Chat</strong>
                <small>Personalize cores, cargos, som e proteção anti-spam</small>
              </div>
              <div class="sp-mc-field-row">
                <div class="sp-mc-field">
                  <label for="sp-mc-prefix">Prefixo no chat</label>
                  <input id="sp-mc-prefix" class="sp-mc-input" type="text" maxlength="24" placeholder="[LIVE]">
                </div>
                <div class="sp-mc-field">
                  <label for="sp-mc-prefix-color">Cor do prefixo</label>
                  <select id="sp-mc-prefix-color" class="sp-mc-select">${colorOptsHtml(cfg.prefixColor)}</select>
                </div>
              </div>
              <div class="sp-mc-field-row">
                <div class="sp-mc-field">
                  <label for="sp-mc-author-color">Cor do nome (quem mandou)</label>
                  <select id="sp-mc-author-color" class="sp-mc-select">${colorOptsHtml(cfg.authorColor)}</select>
                </div>
                <div class="sp-mc-field">
                  <label for="sp-mc-msg-color">Cor da mensagem</label>
                  <select id="sp-mc-msg-color" class="sp-mc-select">${colorOptsHtml(cfg.messageColor)}</select>
                </div>
              </div>
              <div class="sp-mc-field-row">
                <div class="sp-mc-field">
                  <label for="sp-mc-cooldown">Anti-spam por usuário (segundos)</label>
                  <input id="sp-mc-cooldown" class="sp-mc-input" type="number" min="0" max="60">
                </div>
                <div class="sp-mc-field">
                  <label for="sp-mc-max-chars">Máximo de caracteres</label>
                  <input id="sp-mc-max-chars" class="sp-mc-input" type="number" min="40" max="240">
                </div>
              </div>
              <div class="sp-mc-field">
                <label for="sp-mc-blocked-words">Palavras bloqueadas <span style="font-weight:400;opacity:.75;">(separadas por vírgula)</span></label>
                <input id="sp-mc-blocked-words" class="sp-mc-input" type="text" placeholder="Ex.: spoiler, link, spam">
              </div>

              <div class="sp-mc-toggle-list">
                <label class="sp-mc-toggle-item">
                  <span><strong>Mostrar selos de cargo ([DONO], [MOD], [MEMBRO])</strong><small>Destaca moderadores e membros no chat do Minecraft.</small></span>
                  <input type="checkbox" id="sp-mc-show-roles">
                </label>
                <label class="sp-mc-toggle-item">
                  <span><strong>Refletir também doações PIX com destaque</strong><small>Mostra [PIX R$ XX,XX] + autor + mensagem em destaque dourado.</small></span>
                  <input type="checkbox" id="sp-mc-mirror-donates">
                </label>
                <label class="sp-mc-toggle-item">
                  <span><strong>Tocar efeito sonoro no Minecraft (/playsound)</strong><small>Som sutil de XP/conquista quando chegar mensagem especial.</small></span>
                  <input type="checkbox" id="sp-mc-play-sound">
                </label>
                <label class="sp-mc-toggle-item">
                  <span><strong>Ignorar comandos iniciados com "!"</strong><small>Evita poluir o chat do Minecraft com comandos de bot (!loja, !discord).</small></span>
                  <input type="checkbox" id="sp-mc-ignore-cmds">
                </label>
              </div>
            </section>
          </div>

          <div class="sp-mc-col">
            <section class="sp-mc-card">
              <div class="sp-mc-card-head">
                <strong><i class="fa-solid fa-terminal" style="color:#22c55e;" aria-hidden="true"></i> Prévia ao vivo · Chat do Minecraft</strong>
                <small>Atualiza em tempo real</small>
              </div>
              <div class="sp-mc-hud-stage">
                <span class="sp-mc-hud-label">MINECRAFT HUD PREVIEW</span>
                <div class="sp-mc-chat-log" id="sp-mc-chat-log" aria-live="polite"></div>
              </div>

              <div class="sp-mc-stats-strip">
                <div class="sp-mc-stat-box"><strong id="sp-mc-stat-sent">0</strong><small>Enviadas (RCON)</small></div>
                <div class="sp-mc-stat-box"><strong id="sp-mc-stat-queued">0</strong><small>Na fila (Mod/API)</small></div>
                <div class="sp-mc-stat-box"><strong id="sp-mc-stat-filtered">0</strong><small>Filtradas</small></div>
              </div>

              <div class="sp-mc-field-row">
                <div class="sp-mc-field">
                  <label for="sp-mc-test-author">Testar autor</label>
                  <input id="sp-mc-test-author" class="sp-mc-input" type="text" value="ApolloViewer" placeholder="Nome de quem mandou">
                </div>
                <div class="sp-mc-field">
                  <label for="sp-mc-test-msg">Mensagem de teste</label>
                  <input id="sp-mc-test-msg" class="sp-mc-input" type="text" value="Salve! O chat do Minecraft está funcionando!" placeholder="Digite uma mensagem">
                </div>
              </div>
              <div class="sp-mc-btn-row">
                <button type="button" class="sp-mc-btn" id="sp-mc-send-test-btn"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Enviar teste para o Minecraft</button>
                <span class="sp-mc-feedback" id="sp-mc-test-feedback"></span>
              </div>
            </section>
          </div>
        </div>
      </div>
    `;

    syncFormFromCfg();
    bindPanelEvents(panel);
    updateHudAndStats();
  }

  function syncFormFromCfg() {
    const q = (id) => document.getElementById(id);
    if (!q("sp-mc-enabled")) return;
    q("sp-mc-enabled").checked = Boolean(cfg.enabled);
    q("sp-mc-host").value = cfg.rconHost || "127.0.0.1";
    q("sp-mc-port").value = Number(cfg.rconPort) || 25575;
    q("sp-mc-pass").value = cfg.rconPassword || "";
    q("sp-mc-target").value = cfg.target || "@a";
    q("sp-mc-cmd-mode").value = cfg.commandMode || "tellraw";
    q("sp-mc-prefix").value = cfg.prefix ?? "[LIVE]";
    q("sp-mc-prefix-color").value = cfg.prefixColor || "aqua";
    q("sp-mc-author-color").value = cfg.authorColor || "light_purple";
    q("sp-mc-msg-color").value = cfg.messageColor || "white";
    q("sp-mc-cooldown").value = Number(cfg.cooldownSec) || 0;
    q("sp-mc-max-chars").value = Number(cfg.maxChars) || 160;
    q("sp-mc-blocked-words").value = cfg.blockedWords || "";
    q("sp-mc-show-roles").checked = cfg.showRoles !== false;
    q("sp-mc-mirror-donates").checked = cfg.mirrorDonations !== false;
    q("sp-mc-play-sound").checked = cfg.playSound !== false;
    q("sp-mc-ignore-cmds").checked = cfg.ignoreCommands !== false;

    const isRcon = cfg.mode !== "bridge";
    const rconBox = q("sp-mc-rcon-fields");
    const bridgeBox = q("sp-mc-bridge-fields");
    if (rconBox) rconBox.hidden = !isRcon;
    if (bridgeBox) bridgeBox.hidden = isRcon;
    document.querySelectorAll("[data-mc-mode]").forEach((b) => {
      const active = b.dataset.mcMode === (isRcon ? "rcon" : "bridge");
      b.classList.toggle("is-active", active);
      b.setAttribute("aria-pressed", String(active));
    });
    const pollEl = q("sp-mc-poll-url");
    if (pollEl) pollEl.textContent = buildPollUrl();
  }

  function readCfgFromForm() {
    const q = (id) => document.getElementById(id);
    if (!q("sp-mc-enabled")) return;
    cfg.enabled = Boolean(q("sp-mc-enabled").checked);
    cfg.rconHost = String(q("sp-mc-host").value || "127.0.0.1").trim();
    cfg.rconPort = Math.max(1, Math.min(65535, Number(q("sp-mc-port").value) || 25575));
    cfg.rconPassword = String(q("sp-mc-pass").value || "");
    cfg.target = String(q("sp-mc-target").value || "@a").trim() || "@a";
    cfg.commandMode = q("sp-mc-cmd-mode").value === "say" ? "say" : "tellraw";
    cfg.prefix = String(q("sp-mc-prefix").value || "").slice(0, 24);
    cfg.prefixColor = q("sp-mc-prefix-color").value || "aqua";
    cfg.authorColor = q("sp-mc-author-color").value || "light_purple";
    cfg.messageColor = q("sp-mc-msg-color").value || "white";
    cfg.cooldownSec = Math.max(0, Math.min(60, Number(q("sp-mc-cooldown").value) || 0));
    cfg.maxChars = Math.max(40, Math.min(240, Number(q("sp-mc-max-chars").value) || 160));
    cfg.blockedWords = String(q("sp-mc-blocked-words").value || "");
    cfg.showRoles = Boolean(q("sp-mc-show-roles").checked);
    cfg.mirrorDonations = Boolean(q("sp-mc-mirror-donates").checked);
    cfg.playSound = Boolean(q("sp-mc-play-sound").checked);
    cfg.ignoreCommands = Boolean(q("sp-mc-ignore-cmds").checked);
    saveCfg(cfg);
    updateHudAndStats();
  }

  function bindPanelEvents(panel) {
    panel.addEventListener("input", readCfgFromForm);
    panel.addEventListener("change", readCfgFromForm);

    panel.querySelectorAll("[data-mc-mode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        cfg.mode = btn.dataset.mcMode === "bridge" ? "bridge" : "rcon";
        saveCfg(cfg);
        syncFormFromCfg();
        updateHudAndStats();
      });
    });

    panel.querySelector("#sp-mc-test-rcon-btn")?.addEventListener("click", async () => {
      readCfgFromForm();
      const fb = panel.querySelector("#sp-mc-rcon-feedback");
      if (fb) { fb.textContent = "Conectando no Minecraft..."; fb.className = "sp-mc-feedback"; }
      try {
        const res = await fetch("/api/minecraft/rcon-test", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            host: cfg.rconHost,
            port: Number(cfg.rconPort) || 25575,
            password: cfg.rconPassword,
            target: cfg.target
          })
        });
        const data = await res.json().catch(() => ({}));
        if (res.ok && data?.ok) {
          rconHealthy = true;
          updateHudAndStats();
          if (fb) { fb.textContent = `Conectado ao Minecraft (${data.latencyMs ?? 0}ms)!`; fb.className = "sp-mc-feedback is-ok"; }
        } else {
          rconHealthy = false;
          updateHudAndStats();
          if (fb) { fb.textContent = data?.error || "Não foi possível conectar no RCON."; fb.className = "sp-mc-feedback is-err"; }
        }
      } catch (err) {
        rconHealthy = false;
        updateHudAndStats();
        if (fb) { fb.textContent = err?.message || "Erro de rede ao testar RCON."; fb.className = "sp-mc-feedback is-err"; }
      }
    });

    panel.querySelector("#sp-mc-send-test-btn")?.addEventListener("click", async () => {
      readCfgFromForm();
      const author = String(panel.querySelector("#sp-mc-test-author")?.value || "Apoiador").trim();
      const text = String(panel.querySelector("#sp-mc-test-msg")?.value || "Teste de chat no Minecraft!").trim();
      const fb = panel.querySelector("#sp-mc-test-feedback");
      if (fb) { fb.textContent = "Enviando..."; fb.className = "sp-mc-feedback"; }
      const result = await dispatchMessagesToMinecraft([{ author, text, isModerator: false }], { force: true });
      if (result?.ok) {
        if (fb) {
          fb.textContent = cfg.mode === "rcon"
            ? "Mensagem enviada no chat do Minecraft!"
            : "Mensagem adicionada à fila da ponte Minecraft!";
          fb.className = "sp-mc-feedback is-ok";
        }
      } else if (fb) {
        fb.textContent = result?.error || "Exibido na prévia. Conecte o RCON ou Ponte API para enviar ao jogo.";
        fb.className = "sp-mc-feedback is-err";
      }
    });

    panel.querySelector("#sp-mc-copy-poll")?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(buildPollUrl()); } catch {}
      const fb = panel.querySelector("#sp-mc-bridge-feedback");
      if (fb) { fb.textContent = "URL de polling copiada!"; fb.className = "sp-mc-feedback is-ok"; }
    });

    panel.querySelector("#sp-mc-copy-script")?.addEventListener("click", async () => {
      try { await navigator.clipboard.writeText(buildConnectorScript()); } catch {}
      const fb = panel.querySelector("#sp-mc-bridge-feedback");
      if (fb) { fb.textContent = "Script ponte Node.js copiado!"; fb.className = "sp-mc-feedback is-ok"; }
    });

    panel.querySelector("#sp-mc-regen-token")?.addEventListener("click", () => {
      cfg.bridgeToken = genToken();
      saveCfg(cfg);
      syncFormFromCfg();
      const fb = panel.querySelector("#sp-mc-bridge-feedback");
      if (fb) { fb.textContent = "Novo token gerado com sucesso."; fb.className = "sp-mc-feedback is-ok"; }
    });
  }

  window.StreamPixMinecraftBridge = {
    pushChatMessages(messages) {
      if (!cfg.enabled || !Array.isArray(messages) || !messages.length) return;
      void dispatchMessagesToMinecraft(messages, { force: false });
    },
    pushDonationAlert(alert) {
      if (!cfg.enabled || !cfg.mirrorDonations || !alert) return;
      const amountLabel = (Number(alert.amountCents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
      void dispatchMessagesToMinecraft([{
        id: `don_${alert.id || Date.now()}`,
        author: alert.senderName || "Apoiador",
        text: alert.messageText || "Enviou um apoio via PIX!",
        isDonation: true,
        amountLabel
      }], { force: false });
    },
    getConfig: () => ({ ...cfg }),
    mount: mountModsPanel
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", mountModsPanel);
  } else {
    mountModsPanel();
  }
})();
