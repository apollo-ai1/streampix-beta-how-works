// StreamPix Real-Time YouTube Live Monitor (1920x1080 / 1080x1920 Shorts + YouTube Chat + Live Donates Feed)
(function () {
  const LIVE_POLL_MS = 45000;
  const DONATES_POLL_MS = 8000;

  let pollTimer = null;
  let donatesTimer = null;
  let chatTimer = null;
  let chatVideoId = "";
  let chatContinuation = "";
  let chatSeenIds = new Set();
  let chatMessages = [];
  let chatAutoScroll = true;
  let currentLiveData = null;
  let currentAspect = "16:9"; // "16:9" (1920x1080) | "9:16" (1080x1920 Shorts Live)
  let manualExpanded = false;

  function getAuthToken() {
    try { return localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1") || ""; } catch { return ""; }
  }

  function fmtBRL(cents) {
    return (Number(cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
  }

  function findConfiguredYouTubeUrl() {
    try {
      const user = window.StreamPixAuth?.getUser?.();
      const handle = String(user?.handle || user?.username || "").toLowerCase();
      const keys = [
        handle ? `streampix-profile-platforms-${handle}-v1` : "",
        "streampix-profile-platforms-anonymous-v1"
      ].filter(Boolean);
      for (const k of keys) {
        const list = JSON.parse(localStorage.getItem(k) || "[]");
        if (Array.isArray(list)) {
          const yt = list.find((p) => String(p?.id || p?.name || "").toLowerCase().includes("youtube") && p?.url);
          if (yt?.url) return String(yt.url).trim();
        }
      }
      // Fallback: check DOM profile platform card link
      const domLink = document.querySelector('[data-platform-card="youtube"] .profile-platform-link');
      if (domLink && domLink.href && !domLink.hidden) return domLink.href;
    } catch {}
    return "";
  }

  function injectStyles() {
    if (document.getElementById("sp-live-monitor-style")) return;
    const style = document.createElement("style");
    style.id = "sp-live-monitor-style";
    style.textContent = `
      .sp-live-monitor {
        margin: 0 0 18px;
        border-radius: 18px;
        border: 1px solid rgba(56, 189, 248, 0.24);
        background: linear-gradient(180deg, rgba(10, 18, 32, 0.94), rgba(6, 11, 22, 0.96));
        box-shadow: 0 18px 46px rgba(0, 0, 0, 0.36);
        overflow: hidden;
      }
      .sp-live-monitor[hidden] { display: none !important; }
      .sp-lm-header {
        padding: 12px 16px;
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
      }
      .sp-lm-title-group { display: flex; align-items: center; gap: 10px; min-width: 0; }
      .sp-lm-live-pill {
        display: inline-flex; align-items: center; gap: 6px;
        padding: 4px 10px; border-radius: 999px;
        background: rgba(239, 68, 68, 0.2); border: 1px solid rgba(248, 113, 113, 0.45);
        color: #fca5a5; font-size: 11px; font-weight: 800; letter-spacing: 0.04em;
      }
      .sp-lm-live-pill.is-offline {
        background: rgba(148, 163, 184, 0.14); border-color: rgba(148, 163, 184, 0.28); color: #cbd5e1;
      }
      .sp-lm-live-dot { width: 7px; height: 7px; border-radius: 50%; background: #ef4444; box-shadow: 0 0 10px #ef4444; }
      .sp-lm-live-pill.is-offline .sp-lm-live-dot { background: #94a3b8; box-shadow: none; }
      .sp-lm-title-copy { min-width: 0; }
      .sp-lm-title-copy strong { display: block; font-size: 13.5px; color: #f8fafc; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; max-width: 420px; }
      .sp-lm-title-copy small { display: block; font-size: 11px; color: #94a3b8; }
      .sp-lm-controls { display: flex; align-items: center; gap: 8px; flex-wrap: wrap; }
      .sp-lm-aspect-group {
        display: inline-flex; padding: 3px; border-radius: 10px;
        background: rgba(255, 255, 255, 0.05); border: 1px solid rgba(255, 255, 255, 0.09);
      }
      .sp-lm-aspect-btn {
        height: 28px; padding: 0 10px; border: 0; border-radius: 7px;
        background: transparent; color: #94a3b8; font-size: 11px; font-weight: 700; cursor: pointer;
      }
      .sp-lm-aspect-btn.is-active {
        background: rgba(20, 211, 224, 0.22); color: #e0f2fe;
      }
      .sp-lm-btn {
        height: 32px; padding: 0 11px; border-radius: 9px;
        border: 1px solid rgba(255, 255, 255, 0.12); background: rgba(255, 255, 255, 0.05);
        color: #e2e8f0; font-size: 11.5px; font-weight: 650; cursor: pointer;
        display: inline-flex; align-items: center; gap: 6px;
      }
      .sp-lm-btn:hover { background: rgba(255, 255, 255, 0.1); }
      .sp-lm-grid {
        display: grid;
        grid-template-columns: minmax(0, 1.6fr) minmax(240px, 0.85fr) minmax(240px, 0.85fr);
        gap: 12px; padding: 14px;
        align-items: stretch;
      }
      .sp-lm-grid.is-shorts {
        grid-template-columns: minmax(260px, 340px) minmax(0, 1fr) minmax(0, 1fr);
      }
      @media (max-width: 1080px) {
        .sp-lm-grid, .sp-lm-grid.is-shorts { grid-template-columns: 1fr; }
      }
      .sp-lm-stage-panel {
        border-radius: 14px; background: #020611;
        border: 1px solid rgba(255, 255, 255, 0.08);
        display: flex; flex-direction: column; overflow: hidden;
      }
      .sp-lm-canvas-wrap {
        position: relative; width: 100%; aspect-ratio: 16 / 9;
        background: radial-gradient(circle at 50% 40%, rgba(20, 211, 224, 0.14), #020611 70%);
        display: flex; align-items: center; justify-content: center; overflow: hidden;
      }
      .sp-lm-grid.is-shorts .sp-lm-canvas-wrap {
        aspect-ratio: 9 / 16; max-height: 560px; margin: 0 auto;
      }
      .sp-lm-canvas-wrap iframe {
        position: absolute; inset: 0; width: 100%; height: 100%; border: 0;
      }
      .sp-lm-empty-stage {
        padding: 24px; text-align: center; color: #94a3b8; display: grid; gap: 8px; place-items: center;
      }
      .sp-lm-empty-stage i { font-size: 28px; color: #f87171; }
      .sp-lm-side-panel {
        border-radius: 14px; background: rgba(7, 13, 25, 0.86);
        border: 1px solid rgba(255, 255, 255, 0.08);
        display: flex; flex-direction: column; min-height: 360px; max-height: 560px; overflow: hidden;
      }
      .sp-lm-side-head {
        padding: 10px 12px; border-bottom: 1px solid rgba(255, 255, 255, 0.07);
        display: flex; align-items: center; justify-content: space-between;
        font-size: 12px; font-weight: 750; color: #e2e8f0;
      }
      .sp-lm-chat-frame { width: 100%; flex: 1; border: 0; min-height: 320px; background: #0f0f0f; }
      .sp-lm-chat-feed {
        flex: 1; overflow-y: auto; padding: 10px; display: flex; flex-direction: column; gap: 7px;
        scroll-behavior: smooth; position: relative;
      }
      .sp-lm-chat-msg {
        display: flex; align-items: flex-start; gap: 8px;
        padding: 7px 9px; border-radius: 10px;
        background: rgba(255, 255, 255, 0.032);
        border: 1px solid rgba(255, 255, 255, 0.05);
        animation: spChatFadeIn 0.24s ease;
      }
      .sp-lm-chat-msg.is-superchat {
        background: linear-gradient(135deg, rgba(245, 158, 11, 0.22), rgba(234, 88, 12, 0.14));
        border-color: rgba(251, 191, 36, 0.45);
      }
      @keyframes spChatFadeIn {
        from { opacity: 0; transform: translateY(6px); }
        to { opacity: 1; transform: translateY(0); }
      }
      .sp-lm-chat-avatar {
        width: 24px; height: 24px; border-radius: 50%; object-fit: cover; flex-shrink: 0;
        background: rgba(56, 189, 248, 0.18); color: #bae6fd;
        display: grid; place-items: center; font-size: 11px; font-weight: 800;
      }
      .sp-lm-chat-body { min-width: 0; flex: 1; }
      .sp-lm-chat-meta { display: flex; align-items: center; gap: 6px; flex-wrap: wrap; margin-bottom: 2px; }
      .sp-lm-chat-author { font-size: 11.5px; font-weight: 750; color: #e2e8f0; }
      .sp-lm-chat-author.is-owner { color: #fbbf24; }
      .sp-lm-chat-author.is-mod { color: #60a5fa; }
      .sp-lm-chat-author.is-member { color: #34d399; }
      .sp-lm-chat-badge {
        font-size: 9px; font-weight: 800; padding: 1px 5px; border-radius: 4px; letter-spacing: 0.03em;
      }
      .sp-lm-chat-badge.owner { background: rgba(251, 191, 36, 0.2); color: #fde68a; }
      .sp-lm-chat-badge.mod { background: rgba(96, 165, 250, 0.2); color: #bfdbfe; }
      .sp-lm-chat-badge.member { background: rgba(52, 211, 153, 0.2); color: #a7f3d0; }
      .sp-lm-chat-sc {
        font-size: 10px; font-weight: 800; padding: 1px 6px; border-radius: 999px;
        background: rgba(251, 191, 36, 0.28); color: #fef08a;
      }
      .sp-lm-chat-time { margin-left: auto; font-size: 9.5px; color: #64748b; }
      .sp-lm-chat-text { font-size: 12px; color: #cbd5e1; line-height: 1.38; word-break: break-word; }
      .sp-lm-donates-list {
        flex: 1; overflow-y: auto; padding: 10px; display: grid; gap: 8px; align-content: start;
      }
      .sp-lm-donate-item {
        padding: 9px 11px; border-radius: 11px;
        background: rgba(255, 255, 255, 0.04); border: 1px solid rgba(52, 211, 153, 0.22);
        display: grid; gap: 3px;
      }
      .sp-lm-donate-top {
        display: flex; align-items: center; justify-content: space-between; gap: 8px;
      }
      .sp-lm-donate-top strong { font-size: 12.5px; color: #f8fafc; }
      .sp-lm-donate-amount { font-size: 12px; font-weight: 800; color: #34d399; }
      .sp-lm-donate-msg { font-size: 11.5px; color: #cbd5e1; line-height: 1.38; word-break: break-word; }
      .sp-lm-donate-time { font-size: 10px; color: #64748b; }
    `;
    document.head.appendChild(style);
  }

  function ensureMonitorDom() {
    injectStyles();
    let el = document.getElementById("sp-live-monitor-section");
    if (el) return el;
    const overview = document.querySelector(".overview-content");
    if (!overview) return null;

    el = document.createElement("section");
    el.id = "sp-live-monitor-section";
    el.className = "sp-live-monitor";
    el.hidden = true;
    el.setAttribute("aria-label", "Monitor de Live em Tempo Real");
    el.innerHTML = `
      <header class="sp-lm-header">
        <div class="sp-lm-title-group">
          <span class="sp-lm-live-pill is-offline" id="sp-lm-live-pill"><span class="sp-lm-live-dot"></span><span id="sp-lm-pill-text">AGUARDANDO LIVE</span></span>
          <div class="sp-lm-title-copy">
            <strong id="sp-lm-title">Monitor de Transmissão YouTube</strong>
            <small id="sp-lm-sub">Conecte seu canal do YouTube no Perfil para detectar lives automaticamente.</small>
          </div>
        </div>
        <div class="sp-lm-controls">
          <div class="sp-lm-aspect-group" role="group" aria-label="Formato da transmissão">
            <button type="button" class="sp-lm-aspect-btn is-active" data-lm-aspect="16:9">1920×1080</button>
            <button type="button" class="sp-lm-aspect-btn" data-lm-aspect="9:16">Shorts 1080×1920</button>
          </div>
          <button type="button" class="sp-lm-btn" id="sp-lm-refresh-btn"><i class="fa-solid fa-rotate"></i> Atualizar</button>
          <button type="button" class="sp-lm-btn" id="sp-lm-close-btn" title="Minimizar monitor"><i class="fa-solid fa-chevron-up"></i></button>
        </div>
      </header>
      <div class="sp-lm-grid" id="sp-lm-grid">
        <div class="sp-lm-stage-panel">
          <div class="sp-lm-canvas-wrap" id="sp-lm-canvas-wrap">
            <div class="sp-lm-empty-stage">
              <i class="fa-brands fa-youtube"></i>
              <strong>Nenhuma live ativa no momento</strong>
              <small>Assim que você iniciar uma transmissão no YouTube, ela aparecerá aqui em tempo real.</small>
            </div>
          </div>
        </div>
        <div class="sp-lm-side-panel">
          <div class="sp-lm-side-head">
            <span><i class="fa-brands fa-youtube" style="color:#f87171;margin-right:6px;"></i>Chat do YouTube</span>
            <small id="sp-lm-chat-status" style="color:#38bdf8;">Tempo real</small>
          </div>
          <div id="sp-lm-chat-container" style="flex:1;display:flex;flex-direction:column;min-height:0;overflow:hidden;">
            <div class="sp-lm-empty-stage" style="margin:auto;">
              <small>O chat em tempo real (webscraping) carrega automaticamente quando a live começar.</small>
            </div>
          </div>
        </div>
        <div class="sp-lm-side-panel">
          <div class="sp-lm-side-head">
            <span><i class="fa-solid fa-bolt" style="color:#34d399;margin-right:6px;"></i>Donates da Live</span>
            <small id="sp-lm-donates-count" style="color:#34d399;">0 recentes</small>
          </div>
          <div class="sp-lm-donates-list" id="sp-lm-donates-list">
            <div class="sp-lm-empty-stage" style="margin:auto;">
              <small>As doações recebidas aparecerão aqui ao vivo com nome e mensagem.</small>
            </div>
          </div>
        </div>
      </div>
    `;
    overview.prepend(el);

    el.querySelectorAll("[data-lm-aspect]").forEach((btn) => {
      btn.addEventListener("click", () => {
        currentAspect = btn.dataset.lmAspect === "9:16" ? "9:16" : "16:9";
        el.querySelectorAll("[data-lm-aspect]").forEach((b) => b.classList.toggle("is-active", b === btn));
        el.querySelector("#sp-lm-grid")?.classList.toggle("is-shorts", currentAspect === "9:16");
      });
    });

    el.querySelector("#sp-lm-refresh-btn")?.addEventListener("click", () => {
      void refreshLiveStatus({ forceShow: true });
      void refreshDonatesFeed();
    });

    el.querySelector("#sp-lm-close-btn")?.addEventListener("click", () => {
      manualExpanded = false;
      el.hidden = true;
    });

    return el;
  }

  function renderLiveStage(data) {
    const el = ensureMonitorDom();
    if (!el) return;
    currentLiveData = data;
    const pill = el.querySelector("#sp-lm-live-pill");
    const pillText = el.querySelector("#sp-lm-pill-text");
    const titleEl = el.querySelector("#sp-lm-title");
    const subEl = el.querySelector("#sp-lm-sub");
    const wrap = el.querySelector("#sp-lm-canvas-wrap");
    const chatBox = el.querySelector("#sp-lm-chat-container");
    const grid = el.querySelector("#sp-lm-grid");

    if (data?.isLive && data?.videoId) {
      el.hidden = false;
      if (data.isShorts) {
        currentAspect = "9:16";
      } else if (!manualExpanded) {
        currentAspect = "16:9";
      }
      grid.classList.toggle("is-shorts", currentAspect === "9:16");
      el.querySelectorAll("[data-lm-aspect]").forEach((b) => b.classList.toggle("is-active", b.dataset.lmAspect === currentAspect));

      pill.classList.remove("is-offline");
      pillText.textContent = data.concurrentViewers ? `AO VIVO · ${Number(data.concurrentViewers).toLocaleString("pt-BR")} assistindo` : "AO VIVO";
      titleEl.textContent = data.title || "Transmissão ao vivo no YouTube";
      subEl.textContent = `${data.channelTitle || "Seu canal"} · Formato ${currentAspect === "9:16" ? "Shorts Live 1080×1920" : "1920×1080"}`;

      const embedSrc = `https://www.youtube.com/embed/${encodeURIComponent(data.videoId)}?autoplay=1&mute=1&rel=0&modestbranding=1&playsinline=1`;
      if (wrap.dataset.videoId !== data.videoId) {
        wrap.dataset.videoId = data.videoId;
        wrap.innerHTML = `<iframe src="${embedSrc}" allow="autoplay; encrypted-media; picture-in-picture" allowfullscreen title="Transmissão YouTube ao vivo"></iframe>`;
      }

      if (chatBox.dataset.videoId !== data.videoId) {
        chatBox.dataset.videoId = data.videoId;
        startLiveChatScraping(data.videoId);
      }
    } else {
      stopLiveChatScraping();
      pill.classList.add("is-offline");
      pillText.textContent = "AGUARDANDO LIVE";
      titleEl.textContent = data?.channelTitle ? `${data.channelTitle} · Monitor de Live` : "Monitor de Transmissão YouTube";
      subEl.textContent = data?.channelUrl ? `Monitorando ${data.channelUrl} via WebScraping` : "Configure seu canal do YouTube na aba Meu Perfil.";
      if (!manualExpanded) el.hidden = true;
    }
  }

  function escHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function stopLiveChatScraping() {
    if (chatTimer) { clearTimeout(chatTimer); chatTimer = null; }
    chatVideoId = "";
    chatContinuation = "";
  }

  function renderScrapedChat(statusLabel = "") {
    const el = document.getElementById("sp-live-monitor-section");
    if (!el) return;
    const chatBox = el.querySelector("#sp-lm-chat-container");
    const statusEl = el.querySelector("#sp-lm-chat-status");
    if (statusEl && statusLabel) statusEl.textContent = statusLabel;
    if (!chatBox) return;

    let feed = chatBox.querySelector(".sp-lm-chat-feed");
    if (!feed) {
      chatBox.innerHTML = `<div class="sp-lm-chat-feed" id="sp-lm-chat-feed"></div>`;
      feed = chatBox.querySelector(".sp-lm-chat-feed");
      feed.addEventListener("scroll", () => {
        const nearBottom = feed.scrollHeight - feed.scrollTop - feed.clientHeight < 48;
        chatAutoScroll = nearBottom;
      }, { passive: true });
    }

    if (!chatMessages.length) {
      feed.innerHTML = `<div class="sp-lm-empty-stage" style="margin:auto;"><small>Conectado ao chat ao vivo via WebScraping. Aguardando novas mensagens...</small></div>`;
      return;
    }

    feed.innerHTML = chatMessages.map((m) => {
      const roleClass = m.isOwner ? "is-owner" : m.isModerator ? "is-mod" : m.isMember ? "is-member" : "";
      const badge = m.isOwner
        ? `<span class="sp-lm-chat-badge owner">DONO</span>`
        : m.isModerator
          ? `<span class="sp-lm-chat-badge mod">MOD</span>`
          : m.isMember
            ? `<span class="sp-lm-chat-badge member">MEMBRO</span>`
            : "";
      const scBadge = m.superChat ? `<span class="sp-lm-chat-sc">${escHtml(m.superChat)}</span>` : "";
      const time = m.timestamp ? new Date(m.timestamp).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
      const avatarHtml = m.avatar
        ? `<img class="sp-lm-chat-avatar" src="${escHtml(m.avatar)}" alt="" loading="lazy">`
        : `<span class="sp-lm-chat-avatar">${escHtml((m.author || "E").slice(0, 1).toUpperCase())}</span>`;
      return `
        <article class="sp-lm-chat-msg ${m.superChat ? "is-superchat" : ""}">
          ${avatarHtml}
          <div class="sp-lm-chat-body">
            <div class="sp-lm-chat-meta">
              <span class="sp-lm-chat-author ${roleClass}">${escHtml(m.author || "Espectador")}</span>
              ${badge}${scBadge}
              <span class="sp-lm-chat-time">${time}</span>
            </div>
            <div class="sp-lm-chat-text">${escHtml(m.text)}</div>
          </div>
        </article>
      `;
    }).join("");

    if (chatAutoScroll) {
      feed.scrollTop = feed.scrollHeight;
    }
  }

  async function pollLiveChatOnce(videoId) {
    if (!videoId || chatVideoId !== videoId) return;
    const el = document.getElementById("sp-live-monitor-section");
    if (!el || el.hidden) {
      chatTimer = setTimeout(() => pollLiveChatOnce(videoId), 5000);
      return;
    }

    let nextDelay = 3000;
    try {
      const qs = new URLSearchParams({ videoId, mode: "scrape" });
      if (chatContinuation) qs.set("continuation", chatContinuation);
      const res = await fetch(`/api/youtube/live-chat?${qs.toString()}`, { cache: "no-store" });
      if (res.ok) {
        const data = await res.json().catch(() => null);
        if (data?.ok) {
          if (data.nextContinuation) chatContinuation = data.nextContinuation;
          nextDelay = Math.max(2200, Math.min(6000, Number(data.pollingIntervalMs) || 3000));
          const incoming = Array.isArray(data.messages) ? data.messages : [];
          const newlyAdded = [];
          for (const m of incoming) {
            const id = String(m.id || `${m.author}_${m.timestamp}_${m.text}`);
            if (chatSeenIds.has(id)) continue;
            chatSeenIds.add(id);
            chatMessages.push(m);
            newlyAdded.push(m);
          }
          if (chatMessages.length > 120) {
            chatMessages = chatMessages.slice(-120);
          }
          renderScrapedChat(`● Ao vivo (${chatMessages.length} msgs)`);
          if (newlyAdded.length > 0 && window.StreamPixCallAI?.pushLiveChatMessages) {
            try { window.StreamPixCallAI.pushLiveChatMessages(newlyAdded); } catch {}
          }
          if (newlyAdded.length > 0 && window.StreamPixMinecraftBridge?.pushChatMessages) {
            try { window.StreamPixMinecraftBridge.pushChatMessages(newlyAdded); } catch {}
          }
        }
      }
    } catch {
      nextDelay = 4500;
    }

    if (chatVideoId === videoId) {
      chatTimer = setTimeout(() => pollLiveChatOnce(videoId), nextDelay);
    }
  }

  function startLiveChatScraping(videoId) {
    stopLiveChatScraping();
    chatVideoId = videoId;
    chatContinuation = "";
    chatSeenIds = new Set();
    chatMessages = [];
    chatAutoScroll = true;
    renderScrapedChat("Conectando chat...");
    void pollLiveChatOnce(videoId);
  }

  async function refreshDonatesFeed() {
    const el = document.getElementById("sp-live-monitor-section");
    if (!el || el.hidden) return;
    const listEl = el.querySelector("#sp-lm-donates-list");
    const countEl = el.querySelector("#sp-lm-donates-count");
    const tok = getAuthToken();
    if (!tok || !listEl) return;
    try {
      const res = await fetch("/api/alerts/me", { headers: { authorization: `Bearer ${tok}` } });
      if (!res.ok) return;
      const data = await res.json().catch(() => null);
      const items = Array.isArray(data?.items) ? data.items.slice(0, 30) : [];
      if (countEl) countEl.textContent = `${items.length} ${items.length === 1 ? "donate" : "donates"}`;
      if (!items.length) {
        listEl.innerHTML = `<div class="sp-lm-empty-stage" style="margin:auto;"><small>Nenhuma donate recebida ainda nesta live.</small></div>`;
        return;
      }
      listEl.innerHTML = items.map((it) => {
        const sender = String(it.senderName || "Apoiador").replace(/</g, "&lt;");
        const msg = String(it.messageText || "").replace(/</g, "&lt;");
        const time = it.createdAt ? new Date(it.createdAt).toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" }) : "";
        return `
          <article class="sp-lm-donate-item">
            <div class="sp-lm-donate-top">
              <strong>${sender}</strong>
              <span class="sp-lm-donate-amount">${fmtBRL(it.amountCents)}</span>
            </div>
            ${msg ? `<div class="sp-lm-donate-msg">${msg}</div>` : ""}
            <span class="sp-lm-donate-time">${time}</span>
          </article>
        `;
      }).join("");
    } catch {}
  }

  async function refreshLiveStatus({ forceShow = false, channelOverride = "" } = {}) {
    const channelUrl = channelOverride || findConfiguredYouTubeUrl();
    if (forceShow) {
      manualExpanded = true;
      const el = ensureMonitorDom();
      if (el) el.hidden = false;
    }
    if (!channelUrl) {
      if (forceShow) renderLiveStage({ isLive: false });
      return null;
    }
    try {
      const res = await fetch(`/api/youtube/live-status?channel=${encodeURIComponent(channelUrl)}`, { cache: "no-store" });
      if (!res.ok) return null;
      const data = await res.json().catch(() => null);
      if (data?.ok) {
        renderLiveStage(data);
        if (data.isLive || forceShow) void refreshDonatesFeed();
        return data;
      }
    } catch {}
    return null;
  }

  try {
    const bc = new BroadcastChannel("streampix-alerts-sync");
    bc.onmessage = () => { void refreshDonatesFeed(); };
  } catch {}

  window.StreamPixLiveMonitor = {
    open: (channelOverride = "") => refreshLiveStatus({ forceShow: true, channelOverride }),
    refresh: () => refreshLiveStatus(),
    setAspect: (aspect) => {
      currentAspect = aspect === "9:16" ? "9:16" : "16:9";
      const el = ensureMonitorDom();
      el?.querySelector(`[data-lm-aspect="${currentAspect}"]`)?.click();
    },
    getState: () => ({ currentLiveData, currentAspect, manualExpanded })
  };

  function boot() {
    setTimeout(() => {
      void refreshLiveStatus();
      pollTimer = setInterval(() => { void refreshLiveStatus(); }, LIVE_POLL_MS);
      donatesTimer = setInterval(() => { void refreshDonatesFeed(); }, DONATES_POLL_MS);
    }, 1400);
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
