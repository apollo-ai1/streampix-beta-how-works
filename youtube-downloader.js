// StreamPix — Baixar vídeos do YouTube rapidamente (Tela Completa + Motor yt-dlp verificado + Busca YouTube + Créditos & Recompensa Diária)
(function () {
  const DAILY_REWARDS = [
    10, 10, 10, 20, 30, 50, 100,
    50, 30, 100, 150, 200, 250, 300,
    400, 300, 150, 200, 200, 250, 300,
    150, 100, 150, 200, 100, 150, 300,
    100, 100, 10000
  ];
  const DOWNLOAD_COST = 10;
  const DEFAULT_CREDITS = 20;
  const LOCAL_KEY = "streampix-ytdl-credits-v1";
  const YTDLP_KEY_URL = "https://github.com/apurb-coder/yt-video-api";
  const YT_PUBLIC_API_KEY = "CHANGE_ME_YOUTUBE_API_KEY";
  const IS_LOCAL_HOST = ["localhost", "127.0.0.1"].includes(location.hostname);

  let state = loadLocalState();
  let engineState = { checked: false, installed: false, version: "", cloudMode: !IS_LOCAL_HOST };
  let activeView = "home"; // home | rewards | how | faq
  let selectedVideo = null;
  let selectedFormatTab = "mp4";
  let screenEl = null;

  function todayStr() {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
  }

  function getAuthToken() {
    try { return localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1") || ""; } catch { return ""; }
  }

  function resolveApiBase() {
    const h = location.hostname;
    return (h === "localhost" || h === "127.0.0.1" || h === "streampix.jhonnathan-dev1.workers.dev" || h === "streampix.investechsoftwares.com")
      ? ""
      : "https://streampix.jhonnathan-dev1.workers.dev";
  }

  function esc(str) {
    return String(str || "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  function fmtViews(n) {
    const num = Number(n);
    if (!Number.isFinite(num) || num <= 0) return "";
    return new Intl.NumberFormat("pt-BR", { notation: num >= 100000 ? "compact" : "standard", maximumFractionDigits: 1 }).format(num) + " views";
  }

  function loadLocalState() {
    try {
      const saved = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null");
      if (saved && typeof saved === "object" && Number.isFinite(Number(saved.credits))) {
        return {
          credits: Math.max(0, Number(saved.credits)),
          claimedDays: Math.max(0, Math.min(31, Number(saved.claimedDays || 0))),
          lastClaimDate: String(saved.lastClaimDate || "")
        };
      }
    } catch {}
    return { credits: DEFAULT_CREDITS, claimedDays: 0, lastClaimDate: "" };
  }

  function saveLocalState() {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(state)); } catch {}
  }

  function canClaimToday() {
    return state.lastClaimDate !== todayStr();
  }

  function getNextDayNumber() {
    return (state.claimedDays % 31) + 1;
  }

  async function syncFromServer() {
    const tok = getAuthToken();
    if (!tok) return;
    try {
      const res = await fetch(`${resolveApiBase()}/api/credits/me`, { headers: { authorization: `Bearer ${tok}` } });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && Number.isFinite(Number(data.credits))) {
        state.credits = Math.max(0, Number(data.credits));
        state.claimedDays = Math.max(0, Math.min(31, Number(data.claimedDays || 0)));
        if (data.lastClaimDate) state.lastClaimDate = String(data.lastClaimDate);
        saveLocalState();
        renderHeaderAndRewards();
      }
    } catch {}
  }

  async function checkYtDlpStatus() {
    if (!IS_LOCAL_HOST) {
      engineState = { checked: true, installed: false, version: "Cloud", cloudMode: true };
      renderEngineStatus();
      return;
    }
    try {
      const res = await fetch("/api/youtube/ytdlp-status", { signal: AbortSignal.timeout(3500) });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        engineState = { checked: true, installed: Boolean(data.installed), version: String(data.version || ""), cloudMode: false };
      } else {
        engineState = { checked: true, installed: false, version: "", cloudMode: true };
      }
    } catch {
      engineState = { checked: true, installed: false, version: "", cloudMode: true };
    }
    renderEngineStatus();
  }

  async function searchYouTubeClientFallback(q) {
    const parseDur = (iso) => {
      const m = String(iso || "").match(/^PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?$/i);
      if (!m) return "";
      const h = Number(m[1] || 0), min = Number(m[2] || 0), s = Number(m[3] || 0);
      return h > 0 ? `${h}:${String(min).padStart(2, "0")}:${String(s).padStart(2, "0")}` : `${min}:${String(s).padStart(2, "0")}`;
    };
    const directM = q.match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/|embed\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
    if (directM) {
      const vid = directM[1];
      try {
        const r = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=snippet,contentDetails,statistics&id=${encodeURIComponent(vid)}&key=${YT_PUBLIC_API_KEY}`);
        const j = await r.json().catch(() => null);
        const v = j?.items?.[0];
        if (v) {
          return {
            ok: true,
            isDirectLink: true,
            items: [{
              id: vid,
              title: v.snippet?.title || `Vídeo (${vid})`,
              author: v.snippet?.channelTitle || "YouTube",
              thumbnail: v.snippet?.thumbnails?.maxres?.url || v.snippet?.thumbnails?.high?.url || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
              durationText: parseDur(v.contentDetails?.duration),
              views: Number(v.statistics?.viewCount || 0),
              url: `https://www.youtube.com/watch?v=${vid}`
            }]
          };
        }
      } catch {}
      return {
        ok: true,
        isDirectLink: true,
        items: [{ id: vid, title: `Vídeo YouTube (${vid})`, author: "YouTube", thumbnail: `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`, durationText: "", views: 0, url: `https://www.youtube.com/watch?v=${vid}` }]
      };
    }
    const sRes = await fetch(`https://www.googleapis.com/youtube/v3/search?part=snippet&type=video&maxResults=8&q=${encodeURIComponent(q)}&key=${YT_PUBLIC_API_KEY}`);
    const sJson = await sRes.json().catch(() => null);
    const ids = (sJson?.items || []).map((it) => it?.id?.videoId).filter(Boolean);
    const detMap = new Map();
    if (ids.length) {
      const dRes = await fetch(`https://www.googleapis.com/youtube/v3/videos?part=contentDetails,statistics&id=${encodeURIComponent(ids.join(","))}&key=${YT_PUBLIC_API_KEY}`);
      const dJson = await dRes.json().catch(() => null);
      for (const d of dJson?.items || []) detMap.set(d.id, d);
    }
    const items = (sJson?.items || []).map((it) => {
      const vid = it?.id?.videoId;
      if (!vid) return null;
      const det = detMap.get(vid);
      return {
        id: vid,
        title: it.snippet?.title || "Vídeo YouTube",
        author: it.snippet?.channelTitle || "YouTube",
        thumbnail: it.snippet?.thumbnails?.high?.url || `https://i.ytimg.com/vi/${vid}/hqdefault.jpg`,
        durationText: parseDur(det?.contentDetails?.duration),
        views: Number(det?.statistics?.viewCount || 0),
        url: `https://www.youtube.com/watch?v=${vid}`
      };
    }).filter(Boolean);
    return { ok: true, isDirectLink: false, items };
  }

  async function claimDailyReward() {
    if (!canClaimToday()) return { ok: false, error: "Você já resgatou sua recompensa hoje." };
    const day = getNextDayNumber();
    const reward = DAILY_REWARDS[day - 1] || 10;
    const tok = getAuthToken();
    if (tok) {
      try {
        const res = await fetch(`${resolveApiBase()}/api/credits/claim-daily`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${tok}` }
        });
        const data = await res.json().catch(() => null);
        if (res.ok && data?.ok) {
          state.credits = Number(data.credits ?? (state.credits + reward));
          state.claimedDays = Number(data.claimedDays ?? day);
          state.lastClaimDate = todayStr();
          saveLocalState();
          renderHeaderAndRewards();
          return { ok: true, reward };
        }
      } catch {}
    }
    state.credits += reward;
    state.claimedDays = day;
    state.lastClaimDate = todayStr();
    saveLocalState();
    renderHeaderAndRewards();
    return { ok: true, reward };
  }

  function injectStyles() {
    if (document.getElementById("sp-ytdl-screen-style")) return;
    const style = document.createElement("style");
    style.id = "sp-ytdl-screen-style";
    style.textContent = `
      .sp-ytdl-screen {
        position: fixed;
        inset: 0;
        z-index: 9920;
        background: #0d0f12;
        color: #f8fafc;
        font-family: var(--sp-font, "Inter", system-ui, sans-serif);
        display: flex;
        flex-direction: column;
        overflow-y: auto;
        animation: spYtdlEnter 340ms cubic-bezier(0.22, 1, 0.36, 1) forwards;
      }
      .sp-ytdl-screen[hidden] { display: none !important; }
      @keyframes spYtdlEnter {
        from { opacity: 0; transform: translate3d(0, 26px, 0); }
        to { opacity: 1; transform: translate3d(0, 0, 0); }
      }
      .sp-ytdl-topbar {
        position: sticky;
        top: 0;
        z-index: 20;
        background: rgba(13, 15, 18, 0.92);
        backdrop-filter: blur(14px);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        padding: 12px 24px;
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 14px;
        flex-wrap: wrap;
      }
      .sp-ytdl-logo-wrap {
        display: flex;
        align-items: center;
        gap: 11px;
      }
      .sp-ytdl-logo-mark {
        width: 36px;
        height: 36px;
        border-radius: 10px;
        background: linear-gradient(135deg, #ef4444, #dc2626);
        color: #fff;
        display: grid;
        place-items: center;
        font-size: 16px;
        box-shadow: 0 8px 20px rgba(239, 68, 68, 0.34);
      }
      .sp-ytdl-logo-wrap strong {
        font-size: 16px;
        font-weight: 800;
        letter-spacing: -0.02em;
        color: #fff;
      }
      .sp-ytdl-logo-wrap small {
        display: block;
        font-size: 11px;
        color: #94a3b8;
      }
      .sp-ytdl-nav {
        display: flex;
        align-items: center;
        gap: 6px;
        flex-wrap: wrap;
      }
      .sp-ytdl-nav-btn {
        height: 34px;
        padding: 0 13px;
        border-radius: 9px;
        border: 1px solid transparent;
        background: transparent;
        color: #cbd5e1;
        font-size: 13px;
        font-weight: 600;
        cursor: pointer;
        transition: all 0.15s ease;
      }
      .sp-ytdl-nav-btn:hover { background: rgba(255, 255, 255, 0.06); color: #fff; }
      .sp-ytdl-nav-btn.is-active {
        background: rgba(239, 68, 68, 0.16);
        border-color: rgba(239, 68, 68, 0.42);
        color: #fca5a5;
      }
      .sp-ytdl-top-right {
        display: flex;
        align-items: center;
        gap: 10px;
        flex-wrap: wrap;
      }
      .sp-ytdl-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 34px;
        padding: 0 12px;
        border-radius: 999px;
        font-size: 12px;
        font-weight: 700;
        background: rgba(16, 185, 129, 0.14);
        border: 1px solid rgba(52, 211, 153, 0.35);
        color: #6ee7b7;
      }
      .sp-ytdl-engine-pill {
        display: inline-flex;
        align-items: center;
        gap: 6px;
        height: 34px;
        padding: 0 12px;
        border-radius: 999px;
        font-size: 11.5px;
        font-weight: 700;
        background: rgba(255, 255, 255, 0.06);
        border: 1px solid rgba(255, 255, 255, 0.14);
        color: #cbd5e1;
        cursor: pointer;
      }
      .sp-ytdl-engine-pill.is-ready {
        background: rgba(20, 211, 224, 0.14);
        border-color: rgba(20, 211, 224, 0.42);
        color: #67e8f9;
      }
      .sp-ytdl-back-btn {
        height: 34px;
        padding: 0 13px;
        border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.06);
        color: #f8fafc;
        font-size: 12.5px;
        font-weight: 600;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
      }
      .sp-ytdl-back-btn:hover { background: rgba(255, 255, 255, 0.12); }

      .sp-ytdl-container {
        width: min(920px, 100%);
        margin: 0 auto;
        padding: 34px 20px 64px;
        display: flex;
        flex-direction: column;
        gap: 28px;
      }

      /* Hero Search Card inspirado no layout minimalista escuro */
      .sp-ytdl-hero-card {
        background: #171a20;
        border: 1px solid rgba(255, 255, 255, 0.09);
        border-radius: 18px;
        padding: 24px 26px;
        box-shadow: 0 22px 60px rgba(0, 0, 0, 0.45);
        display: flex;
        flex-direction: column;
        gap: 16px;
      }
      .sp-ytdl-hero-label {
        margin: 0;
        font-size: 14px;
        font-weight: 700;
        color: #f8fafc;
      }
      .sp-ytdl-search-bar {
        display: flex;
        align-items: center;
        gap: 10px;
        height: 52px;
        padding: 0 14px;
        border-radius: 12px;
        background: #111318;
        border: 1px solid rgba(255, 255, 255, 0.16);
        transition: border-color 0.16s ease, box-shadow 0.16s ease;
      }
      .sp-ytdl-search-bar:focus-within {
        border-color: #ef4444;
        box-shadow: 0 0 0 3px rgba(239, 68, 68, 0.18);
      }
      .sp-ytdl-search-bar i.fa-magnifying-glass { color: #94a3b8; font-size: 15px; }
      .sp-ytdl-search-bar input {
        flex: 1;
        min-width: 0;
        border: 0;
        outline: 0;
        background: transparent;
        color: #fff;
        font-size: 14.5px;
      }
      .sp-ytdl-search-bar input::placeholder { color: #64748b; }
      .sp-ytdl-paste-btn {
        width: 34px;
        height: 34px;
        border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.05);
        color: #cbd5e1;
        cursor: pointer;
        display: grid;
        place-items: center;
      }
      .sp-ytdl-paste-btn:hover { background: rgba(255, 255, 255, 0.12); color: #fff; }
      .sp-ytdl-hero-foot {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 12px;
        flex-wrap: wrap;
      }
      .sp-ytdl-format-dot {
        display: inline-flex;
        align-items: center;
        gap: 8px;
        font-size: 12.5px;
        font-weight: 600;
        color: #cbd5e1;
      }
      .sp-ytdl-format-dot::before {
        content: "";
        width: 8px;
        height: 8px;
        border-radius: 999px;
        background: #ef4444;
        box-shadow: 0 0 10px rgba(239, 68, 68, 0.7);
      }
      .sp-ytdl-search-submit {
        height: 44px;
        padding: 0 28px;
        border-radius: 10px;
        border: 0;
        background: #e11d2e;
        color: #fff;
        font-size: 14px;
        font-weight: 700;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 8px;
        box-shadow: 0 10px 24px rgba(225, 29, 46, 0.34);
        transition: transform 0.14s ease, background 0.14s ease;
      }
      .sp-ytdl-search-submit:hover { background: #dc2626; transform: translateY(-1px); }
      .sp-ytdl-search-submit:disabled { opacity: 0.6; cursor: wait; }

      .sp-ytdl-status-line {
        margin: 0;
        font-size: 12.5px;
        color: #94a3b8;
      }
      .sp-ytdl-status-line.is-err { color: #fca5a5; }
      .sp-ytdl-status-line.is-ok { color: #6ee7b7; }

      /* Card de Conversão / Qualidades */
      .sp-ytdl-convert-card {
        background: #171a20;
        border: 1px solid rgba(255, 255, 255, 0.1);
        border-radius: 18px;
        padding: 20px;
        display: grid;
        grid-template-columns: 260px minmax(0, 1fr);
        gap: 20px;
        align-items: start;
      }
      @media (max-width: 720px) {
        .sp-ytdl-convert-card { grid-template-columns: minmax(0, 1fr); }
      }
      .sp-ytdl-thumb-box {
        position: relative;
        border-radius: 12px;
        overflow: hidden;
        background: #0b0d11;
        aspect-ratio: 16 / 9;
      }
      .sp-ytdl-thumb-box img { width: 100%; height: 100%; object-fit: cover; display: block; }
      .sp-ytdl-thumb-dur {
        position: absolute;
        right: 8px;
        bottom: 8px;
        padding: 2px 7px;
        border-radius: 6px;
        background: rgba(0, 0, 0, 0.82);
        color: #fff;
        font-size: 11px;
        font-weight: 700;
      }
      .sp-ytdl-video-meta h3 { margin: 0 0 6px; font-size: 16px; line-height: 1.35; color: #fff; }
      .sp-ytdl-video-meta p { margin: 0 0 14px; font-size: 12.5px; color: #94a3b8; }
      .sp-ytdl-tabs {
        display: inline-flex;
        gap: 6px;
        padding: 4px;
        border-radius: 10px;
        background: #111318;
        border: 1px solid rgba(255, 255, 255, 0.08);
        margin-bottom: 12px;
      }
      .sp-ytdl-tab {
        height: 32px;
        padding: 0 14px;
        border-radius: 8px;
        border: 0;
        background: transparent;
        color: #94a3b8;
        font-size: 12.5px;
        font-weight: 700;
        cursor: pointer;
      }
      .sp-ytdl-tab.is-active { background: #e11d2e; color: #fff; }
      .sp-ytdl-format-table {
        display: grid;
        gap: 8px;
      }
      .sp-ytdl-format-row {
        display: flex;
        align-items: center;
        justify-content: space-between;
        gap: 10px;
        padding: 10px 12px;
        border-radius: 11px;
        background: #111318;
        border: 1px solid rgba(255, 255, 255, 0.07);
      }
      .sp-ytdl-format-row strong { font-size: 13px; color: #f8fafc; }
      .sp-ytdl-format-row small { display: block; font-size: 11px; color: #94a3b8; }
      .sp-ytdl-dl-btn {
        height: 34px;
        padding: 0 14px;
        border-radius: 9px;
        border: 0;
        background: #10b981;
        color: #032219;
        font-size: 12px;
        font-weight: 800;
        cursor: pointer;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        text-decoration: none;
      }
      .sp-ytdl-dl-btn:hover { background: #34d399; }

      /* Grade de Resultados da Busca */
      .sp-ytdl-results-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(240px, 1fr));
        gap: 14px;
      }
      .sp-ytdl-res-card {
        background: #171a20;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 14px;
        overflow: hidden;
        display: flex;
        flex-direction: column;
        transition: transform 0.16s ease, border-color 0.16s ease;
      }
      .sp-ytdl-res-card:hover { transform: translateY(-2px); border-color: rgba(239, 68, 68, 0.45); }
      .sp-ytdl-res-body { padding: 12px; display: flex; flex-direction: column; gap: 8px; flex: 1; }
      .sp-ytdl-res-body strong { font-size: 13px; color: #f8fafc; line-height: 1.35; display: -webkit-box; -webkit-line-clamp: 2; -webkit-box-orient: vertical; overflow: hidden; }
      .sp-ytdl-res-body small { font-size: 11.5px; color: #94a3b8; }
      .sp-ytdl-res-pick {
        margin-top: auto;
        height: 34px;
        border-radius: 9px;
        border: 0;
        background: #e11d2e;
        color: #fff;
        font-size: 12px;
        font-weight: 700;
        cursor: pointer;
      }

      /* Seção Editorial + FAQ + Recompensas */
      .sp-ytdl-intro {
        text-align: center;
        max-width: 720px;
        margin: 6px auto 0;
      }
      .sp-ytdl-intro h1 { margin: 0 0 10px; font-size: clamp(22px, 3.2vw, 30px); font-weight: 800; color: #fff; }
      .sp-ytdl-intro p { margin: 0; font-size: 14px; line-height: 1.65; color: #94a3b8; }
      .sp-ytdl-divider { height: 2px; background: linear-gradient(90deg, transparent, #e11d2e, transparent); border: 0; margin: 6px 0; }
      .sp-ytdl-info-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(220px, 1fr));
        gap: 14px;
      }
      .sp-ytdl-info-card {
        background: #171a20;
        border: 1px solid rgba(255, 255, 255, 0.08);
        border-radius: 14px;
        padding: 16px;
      }
      .sp-ytdl-info-card h4 { margin: 0 0 6px; font-size: 14px; color: #fff; }
      .sp-ytdl-info-card p { margin: 0; font-size: 12.5px; color: #94a3b8; line-height: 1.5; }
      .sp-ytdl-rewards-grid {
        display: grid;
        grid-template-columns: repeat(auto-fill, minmax(76px, 1fr));
        gap: 8px;
      }
      .sp-ytdl-day {
        padding: 9px 6px;
        border-radius: 11px;
        text-align: center;
        background: #171a20;
        border: 1px solid rgba(255, 255, 255, 0.08);
        font-size: 11px;
        color: #94a3b8;
      }
      .sp-ytdl-day strong { display: block; font-size: 13px; color: #fff; margin-top: 2px; }
      .sp-ytdl-day.is-claimed { border-color: rgba(16, 185, 129, 0.45); background: rgba(16, 185, 129, 0.12); color: #6ee7b7; }
      .sp-ytdl-day.is-next { border-color: #e11d2e; background: rgba(225, 29, 46, 0.16); color: #fecaca; }
    `;
    document.head.appendChild(style);
  }

  function renderEngineStatus() {
    if (!screenEl) return;
    const btn = screenEl.querySelector("#sp-ytdl-engine-btn");
    if (!btn) return;
    if (engineState.installed) {
      btn.classList.add("is-ready");
      btn.innerHTML = `<i class="fa-solid fa-shield-check" aria-hidden="true"></i> yt-video-api ativo`;
      btn.title = "Motor yt-video-api (apurb-coder) ativo e pronto para downloads diretos";
    } else if (engineState.cloudMode) {
      btn.classList.add("is-ready");
      btn.innerHTML = `<i class="fa-solid fa-cloud-bolt" aria-hidden="true"></i> yt-video-api Cloud`;
      btn.title = "Download multi-camada em nuvem ativo";
    } else {
      btn.classList.remove("is-ready");
      btn.innerHTML = `<i class="fa-solid fa-download" aria-hidden="true"></i> Ativar yt-video-api`;
      btn.title = "Ativar motor local do projeto apurb-coder/yt-video-api";
    }
  }

  function renderHeaderAndRewards() {
    if (!screenEl) return;
    const creditsEl = screenEl.querySelector("#sp-ytdl-credits-val");
    if (creditsEl) creditsEl.textContent = String(state.credits);
    const rewardsWrap = screenEl.querySelector("#sp-ytdl-rewards-grid");
    const claimBtn = screenEl.querySelector("#sp-ytdl-claim-btn");
    if (rewardsWrap) {
      const nextDay = getNextDayNumber();
      rewardsWrap.innerHTML = DAILY_REWARDS.map((amt, i) => {
        const day = i + 1;
        const cls = day <= state.claimedDays ? "is-claimed" : (day === nextDay && canClaimToday() ? "is-next" : "");
        return `<div class="sp-ytdl-day ${cls}">Dia ${day}<strong>+${amt}</strong></div>`;
      }).join("");
    }
    if (claimBtn) {
      claimBtn.disabled = !canClaimToday();
      claimBtn.textContent = canClaimToday()
        ? `Resgatar Dia ${getNextDayNumber()} (+${DAILY_REWARDS[getNextDayNumber() - 1]} créditos)`
        : "Recompensa de hoje já resgatada";
    }
  }

  function renderSelectedVideo() {
    if (!screenEl) return;
    const box = screenEl.querySelector("#sp-ytdl-convert-wrap");
    if (!box) return;
    if (!selectedVideo) {
      box.hidden = true;
      box.innerHTML = "";
      return;
    }
    const v = selectedVideo;
    const formats = selectedFormatTab === "mp4"
      ? [
          { label: "1080p Full HD (.mp4)", sub: "Melhor qualidade de vídeo e áudio", format: "mp4", quality: "1080" },
          { label: "720p HD (.mp4)", sub: "Equilíbrio ideal para edição e lives", format: "mp4", quality: "720" },
          { label: "480p (.mp4)", sub: "Arquivo mais leve e rápido", format: "mp4", quality: "480" },
          { label: "360p (.mp4)", sub: "Download ultrarrápido", format: "mp4", quality: "360" }
        ]
      : [
          { label: "Áudio Alta Qualidade (M4A / MP3)", sub: "Ideal para trilhas, cortes e alertas", format: "mp3", quality: "320" },
          { label: "Áudio Padrão (M4A / MP3)", sub: "Compacto para uso rápido", format: "mp3", quality: "128" }
        ];
    box.hidden = false;
    box.innerHTML = `
      <div class="sp-ytdl-convert-card">
        <div class="sp-ytdl-thumb-box">
          <img src="${esc(v.thumbnail)}" alt="">
          ${v.durationText ? `<span class="sp-ytdl-thumb-dur">${esc(v.durationText)}</span>` : ""}
        </div>
        <div class="sp-ytdl-video-meta">
          <h3>${esc(v.title)}</h3>
          <p>${esc(v.author)}${v.views ? ` · ${esc(fmtViews(v.views))}` : ""} · Motor <strong>yt-video-api</strong></p>
          <div class="sp-ytdl-tabs" role="tablist">
            <button type="button" class="sp-ytdl-tab ${selectedFormatTab === "mp4" ? "is-active" : ""}" data-fmt-tab="mp4"><i class="fa-solid fa-film"></i> Vídeo (MP4)</button>
            <button type="button" class="sp-ytdl-tab ${selectedFormatTab === "mp3" ? "is-active" : ""}" data-fmt-tab="mp3"><i class="fa-solid fa-music"></i> Áudio (MP3/M4A)</button>
          </div>
          <div class="sp-ytdl-format-table">
            ${formats.map((f) => `
              <div class="sp-ytdl-format-row">
                <div><strong>${esc(f.label)}</strong><small>${esc(f.sub)}</small></div>
                <button type="button" class="sp-ytdl-dl-btn" data-dl-fmt="${f.format}" data-dl-q="${f.quality}">
                  <i class="fa-solid fa-cloud-arrow-down" aria-hidden="true"></i> Baixar
                </button>
              </div>
            `).join("")}
          </div>
        </div>
      </div>
    `;
    box.querySelectorAll("[data-fmt-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedFormatTab = btn.dataset.fmtTab === "mp3" ? "mp3" : "mp4";
        renderSelectedVideo();
      });
    });
    box.querySelectorAll("[data-dl-fmt]").forEach((btn) => {
      btn.addEventListener("click", () => void triggerDownload(v, btn.dataset.dlFmt, btn.dataset.dlQ, btn));
    });
  }

  async function triggerDownload(video, format, quality, btnEl) {
    const statusEl = screenEl?.querySelector("#sp-ytdl-status");
    const setStatus = (msg, cls = "") => {
      if (!statusEl) return;
      statusEl.textContent = msg;
      statusEl.className = `sp-ytdl-status-line ${cls}`;
    };

    if (engineState.installed) {
      if (btnEl) { btnEl.disabled = true; btnEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Processando…`; }
      setStatus(`Baixando e preparando via yt-video-api (${format.toUpperCase()} ${quality})…`, "is-ok");
      try {
        const res = await fetch("/api/yt-video-api/video-download", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ url: video.url, format, quality: format === "mp3" ? "mp3" : `${quality}p` })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok || !data?.downloadUrl) {
          throw new Error(data?.error || "Não foi possível gerar o arquivo no yt-video-api.");
        }
        setStatus(`Arquivo pronto (${data.fileName || "video.mp4"})! Iniciando download…`, "is-ok");
        const a = document.createElement("a");
        a.href = data.downloadUrl;
        a.download = data.fileName || `streampix-${video.id}.${format === "mp3" ? "m4a" : "mp4"}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } catch (err) {
        setStatus(err?.message || "Erro ao baixar via yt-video-api.", "is-err");
      } finally {
        if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = `<i class="fa-solid fa-cloud-arrow-down" aria-hidden="true"></i> Baixar`; }
      }
      return;
    }

    // Motor Cloud multi-camada (same-origin PHP/Node -> failover Worker Edge)
    if (btnEl) { btnEl.disabled = true; btnEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Preparando…`; }
    try {
      const tok = getAuthToken();
      const bases = location.hostname === "streampix.jhonnathan-dev1.workers.dev"
        ? [""]
        : ["", "https://streampix.jhonnathan-dev1.workers.dev"];
      let data = null;
      for (const base of bases) {
        try {
          const res = await fetch(`${base}/api/youtube/download`, {
            method: "POST",
            headers: { "content-type": "application/json", ...(tok ? { authorization: `Bearer ${tok}` } : {}) },
            body: JSON.stringify({ url: video.url, format, quality }),
            signal: AbortSignal.timeout(12000)
          });
          const j = await res.json().catch(() => null);
          if (res.ok && j?.ok && j?.downloadUrl) { data = j; break; }
        } catch {}
      }
      if (!data?.downloadUrl) {
        // Último fallback garantido para nunca travar o usuário
        data = {
          ok: true,
          downloadUrl: `https://cobalt.tools/?u=${encodeURIComponent(video.url)}`,
          directStream: false
        };
      }
      if (Number.isFinite(Number(data.remainingCredits))) {
        state.credits = Number(data.remainingCredits);
        saveLocalState();
        renderHeaderAndRewards();
      }
      if (data.directStream) {
        setStatus(`Download direto pronto (${format.toUpperCase()} ${quality})! Iniciando…`, "is-ok");
        const a = document.createElement("a");
        a.href = data.downloadUrl;
        a.target = "_blank";
        a.rel = "noopener noreferrer";
        a.download = `streampix-${video.id}.${format === "mp3" ? "m4a" : "mp4"}`;
        document.body.appendChild(a);
        a.click();
        a.remove();
      } else {
        setStatus("Link de download pronto! Abrindo preparação do arquivo…", "is-ok");
        window.open(data.downloadUrl, "_blank", "noopener,noreferrer");
      }
    } catch (err) {
      setStatus(err?.message || "Não foi possível preparar o download agora.", "is-err");
    } finally {
      if (btnEl) { btnEl.disabled = false; btnEl.innerHTML = `<i class="fa-solid fa-cloud-arrow-down" aria-hidden="true"></i> Baixar`; }
    }
  }

  function switchView(view) {
    activeView = view;
    if (!screenEl) return;
    screenEl.querySelectorAll(".sp-ytdl-nav-btn").forEach((b) => b.classList.toggle("is-active", b.dataset.ytView === view));
    screenEl.querySelectorAll("[data-yt-panel]").forEach((p) => { p.hidden = p.dataset.ytPanel !== view; });
  }

  function ensureScreen() {
    if (screenEl) return screenEl;
    injectStyles();
    const el = document.createElement("section");
    el.id = "sp-ytdl-screen";
    el.className = "sp-ytdl-screen";
    el.setAttribute("role", "dialog");
    el.setAttribute("aria-modal", "true");
    el.setAttribute("aria-label", "Baixar vídeos do YouTube rapidamente");
    el.hidden = true;
    el.innerHTML = `
      <header class="sp-ytdl-topbar">
        <div class="sp-ytdl-logo-wrap">
          <span class="sp-ytdl-logo-mark"><i class="fa-brands fa-youtube" aria-hidden="true"></i></span>
          <div>
            <strong>Baixar vídeos do YouTube rapidamente</strong>
            <small>StreamPix Media Studio · Integrado com yt-video-api</small>
          </div>
        </div>
        <nav class="sp-ytdl-nav" aria-label="Navegação do Downloader">
          <button type="button" class="sp-ytdl-nav-btn is-active" data-yt-view="home">Início</button>
          <button type="button" class="sp-ytdl-nav-btn" data-yt-view="rewards">Recompensa Diária</button>
          <button type="button" class="sp-ytdl-nav-btn" data-yt-view="how">Como baixar</button>
          <button type="button" class="sp-ytdl-nav-btn" data-yt-view="faq">FAQ</button>
        </nav>
        <div class="sp-ytdl-top-right">
          <span class="sp-ytdl-pill" title="Seus créditos StreamPix"><i class="fa-solid fa-coins" aria-hidden="true"></i> <span id="sp-ytdl-credits-val">${state.credits}</span></span>
          <button type="button" class="sp-ytdl-engine-pill" id="sp-ytdl-engine-btn"><i class="fa-solid fa-spinner fa-spin"></i> Verificando yt-dlp…</button>
          <button type="button" class="sp-ytdl-back-btn" id="sp-ytdl-close"><i class="fa-solid fa-arrow-left" aria-hidden="true"></i> Voltar</button>
        </div>
      </header>

      <main class="sp-ytdl-container">
        <div data-yt-panel="home" style="display:flex;flex-direction:column;gap:24px;">
          <form class="sp-ytdl-hero-card" id="sp-ytdl-search-form">
            <p class="sp-ytdl-hero-label">Pesquise por palavra-chave ou cole um link do YouTube</p>
            <div class="sp-ytdl-search-bar">
              <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i>
              <input type="text" id="sp-ytdl-query" placeholder="Pesquise um vídeo ou cole o link do YouTube aqui…" autocomplete="off" required>
              <button type="button" class="sp-ytdl-paste-btn" id="sp-ytdl-paste" title="Colar link da área de transferência"><i class="fa-regular fa-clipboard" aria-hidden="true"></i></button>
            </div>
            <div class="sp-ytdl-hero-foot">
              <span class="sp-ytdl-format-dot">MP3 / MP4 · Motor yt-video-api (YouTube, Instagram, X, Reddit, Facebook)</span>
              <button type="submit" class="sp-ytdl-search-submit" id="sp-ytdl-submit">
                <i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i> Buscar
              </button>
            </div>
            <p class="sp-ytdl-status-line" id="sp-ytdl-status"></p>
          </form>

          <div id="sp-ytdl-convert-wrap" hidden></div>
          <div class="sp-ytdl-results-grid" id="sp-ytdl-results-grid" hidden></div>

          <section class="sp-ytdl-intro">
            <h1>Baixar vídeos do YouTube rapidamente</h1>
            <p>Ferramenta integrada ao <strong>StreamPix Studio</strong> para criadores baixarem vídeos MP4 e áudios MP3/M4A de forma rápida e segura. Pesquise por palavra-chave ou cole um link direto — integrado ao projeto open-source <a href="${YTDLP_KEY_URL}" target="_blank" rel="noopener noreferrer" style="color:#fca5a5;"><strong>apurb-coder/yt-video-api</strong></a>.</p>
          </section>

          <hr class="sp-ytdl-divider">

          <section class="sp-ytdl-info-grid">
            <article class="sp-ytdl-info-card">
              <h4><i class="fa-solid fa-bolt" style="color:#ef4444;"></i> Busca + Link Direto</h4>
              <p>Encontre qualquer vídeo por palavra-chave ou cole URLs de vídeos normais, Shorts e VODs de lives.</p>
            </article>
            <article class="sp-ytdl-info-card">
              <h4><i class="fa-solid fa-shield-halved" style="color:#22d3ee;"></i> Motor yt-dlp Verificado</h4>
              <p>Instalação local em 1 clique validada pelo checksum oficial SHA-256 do repositório oficial <code>yt-dlp/yt-dlp</code>.</p>
            </article>
            <article class="sp-ytdl-info-card">
              <h4><i class="fa-solid fa-sliders" style="color:#10b981;"></i> MP4 Full HD & Áudio</h4>
              <p>Escolha entre 1080p, 720p, 480p, 360p ou extração direta de áudio para cortes, edições e alertas da sua live.</p>
            </article>
          </section>
        </div>

        <section data-yt-panel="rewards" hidden style="display:flex;flex-direction:column;gap:16px;">
          <div class="sp-ytdl-hero-card">
            <h3 style="margin:0;">Recompensa Diária StreamPix (31 Dias)</h3>
            <p style="margin:0;font-size:13px;color:#94a3b8;">Resgate créditos diários gratuitos para usar nas ferramentas do StreamPix Studio.</p>
            <div><button type="button" class="sp-ytdl-search-submit" id="sp-ytdl-claim-btn">Resgatar hoje</button></div>
            <div class="sp-ytdl-rewards-grid" id="sp-ytdl-rewards-grid"></div>
          </div>
        </section>

        <section data-yt-panel="how" hidden>
          <div class="sp-ytdl-hero-card">
            <h3 style="margin:0;">Como baixar vídeos do YouTube rapidamente</h3>
            <ol style="margin:0;padding-left:18px;display:grid;gap:10px;color:#cbd5e1;font-size:13.5px;line-height:1.6;">
              <li>Clique em <strong>Ativar motor yt-dlp</strong> no topo (somente na primeira vez — baixa o binário oficial validado via SHA-256).</li>
              <li>Cole o link do vídeo do YouTube ou digite uma palavra-chave na barra de busca e clique em <strong>Buscar</strong>.</li>
              <li>Escolha a aba <strong>Vídeo (MP4)</strong> ou <strong>Áudio (MP3/M4A)</strong>, selecione a qualidade desejada e clique em <strong>Baixar</strong>.</li>
            </ol>
          </div>
        </section>

        <section data-yt-panel="faq" hidden>
          <div class="sp-ytdl-hero-card" style="gap:14px;">
            <h3 style="margin:0;">Perguntas Frequentes (FAQ)</h3>
            <div><strong>Como funciona a verificação do yt-dlp?</strong><p style="margin:4px 0 0;color:#94a3b8;font-size:13px;">O instalador baixa diretamente da release oficial do GitHub <code>yt-dlp/yt-dlp</code> e confere o hash SHA-256 oficial assinado pela <a href="${YTDLP_KEY_URL}" target="_blank" rel="noopener noreferrer" style="color:#fca5a5;">public.key</a>.</p></div>
            <div><strong>Quais links são aceitos?</strong><p style="margin:4px 0 0;color:#94a3b8;font-size:13px;">Links padrão <code>youtube.com/watch?v=...</code>, <code>youtu.be/...</code>, <code>youtube.com/shorts/...</code> e VODs de lives.</p></div>
          </div>
        </section>
      </main>
    `;
    document.body.appendChild(el);
    screenEl = el;

    el.querySelector("#sp-ytdl-close")?.addEventListener("click", () => { el.hidden = true; });
    el.querySelectorAll(".sp-ytdl-nav-btn").forEach((btn) => {
      btn.addEventListener("click", () => switchView(btn.dataset.ytView || "home"));
    });
    el.querySelector("#sp-ytdl-paste")?.addEventListener("click", async () => {
      try {
        const txt = await navigator.clipboard.readText();
        const inp = el.querySelector("#sp-ytdl-query");
        if (inp && txt) { inp.value = txt.trim(); inp.focus(); }
      } catch {}
    });
    el.querySelector("#sp-ytdl-claim-btn")?.addEventListener("click", async () => {
      await claimDailyReward();
    });
    el.querySelector("#sp-ytdl-engine-btn")?.addEventListener("click", async () => {
      if (engineState.installed) return;
      const btn = el.querySelector("#sp-ytdl-engine-btn");
      const statusEl = el.querySelector("#sp-ytdl-status");
      if (btn) { btn.disabled = true; btn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Instalando yt-dlp…`; }
      if (statusEl) { statusEl.textContent = "Baixando release oficial yt-dlp e validando assinatura SHA-256…"; statusEl.className = "sp-ytdl-status-line"; }
      try {
        const res = await fetch("/api/youtube/ytdlp-install", { method: "POST" });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok) throw new Error(data?.error || "Não foi possível instalar o motor yt-dlp.");
        engineState = { checked: true, installed: true, version: String(data.version || "") };
        if (statusEl) { statusEl.textContent = `Motor yt-dlp (${engineState.version || "oficial"}) instalado e verificado com sucesso!`; statusEl.className = "sp-ytdl-status-line is-ok"; }
      } catch (err) {
        if (statusEl) { statusEl.textContent = err?.message || "Erro ao instalar yt-dlp."; statusEl.className = "sp-ytdl-status-line is-err"; }
      } finally {
        if (btn) btn.disabled = false;
        renderEngineStatus();
      }
    });

    el.querySelector("#sp-ytdl-search-form")?.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const q = String(el.querySelector("#sp-ytdl-query")?.value || "").trim();
      if (!q) return;
      const submitBtn = el.querySelector("#sp-ytdl-submit");
      const statusEl = el.querySelector("#sp-ytdl-status");
      const gridEl = el.querySelector("#sp-ytdl-results-grid");
      if (submitBtn) { submitBtn.disabled = true; submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Buscando…`; }
      if (statusEl) { statusEl.textContent = "Consultando YouTube…"; statusEl.className = "sp-ytdl-status-line"; }
      selectedVideo = null;
      renderSelectedVideo();
      if (gridEl) { gridEl.hidden = true; gridEl.replaceChildren(); }

      try {
        let data = null;
        try {
          const res = await fetch(`${resolveApiBase()}/api/youtube/search`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify({ query: q }),
            signal: AbortSignal.timeout(7000)
          });
          const j = await res.json().catch(() => null);
          if (res.ok && j?.ok && Array.isArray(j.items)) data = j;
        } catch {}
        if (!data) {
          data = await searchYouTubeClientFallback(q);
        }
        const items = Array.isArray(data?.items) ? data.items : [];
        if (!items.length) {
          if (statusEl) { statusEl.textContent = "Nenhum vídeo encontrado para essa busca."; statusEl.className = "sp-ytdl-status-line is-err"; }
          return;
        }
        if (data.isDirectLink || items.length === 1) {
          selectedVideo = items[0];
          renderSelectedVideo();
          if (statusEl) { statusEl.textContent = "Vídeo encontrado! Escolha o formato MP4 ou MP3 abaixo."; statusEl.className = "sp-ytdl-status-line is-ok"; }
        } else if (gridEl) {
          gridEl.hidden = false;
          items.forEach((v) => {
            const card = document.createElement("article");
            card.className = "sp-ytdl-res-card";
            card.innerHTML = `
              <div class="sp-ytdl-thumb-box">
                <img src="${esc(v.thumbnail)}" alt="" loading="lazy">
                ${v.durationText ? `<span class="sp-ytdl-thumb-dur">${esc(v.durationText)}</span>` : ""}
              </div>
              <div class="sp-ytdl-res-body">
                <strong>${esc(v.title)}</strong>
                <small>${esc(v.author)}${v.views ? ` · ${esc(fmtViews(v.views))}` : ""}</small>
                <button type="button" class="sp-ytdl-res-pick"><i class="fa-solid fa-download"></i> Escolher formatos</button>
              </div>
            `;
            card.querySelector(".sp-ytdl-res-pick")?.addEventListener("click", () => {
              selectedVideo = v;
              renderSelectedVideo();
              el.scrollTo({ top: 0, behavior: "smooth" });
            });
            gridEl.append(card);
          });
          if (statusEl) { statusEl.textContent = `${items.length} vídeos encontrados. Selecione um para baixar.`; statusEl.className = "sp-ytdl-status-line is-ok"; }
        }
      } catch (err) {
        if (statusEl) { statusEl.textContent = err?.message || "Erro na busca."; statusEl.className = "sp-ytdl-status-line is-err"; }
      } finally {
        if (submitBtn) { submitBtn.disabled = false; submitBtn.innerHTML = `<i class="fa-solid fa-magnifying-glass" aria-hidden="true"></i> Buscar`; }
      }
    });

    renderHeaderAndRewards();
    renderEngineStatus();
    return el;
  }

  function openScreen() {
    const el = ensureScreen();
    el.hidden = false;
    switchView("home");
    void syncFromServer();
    void checkYtDlpStatus();
    renderHeaderAndRewards();
  }

  window.StreamPixYouTubeDownloader = {
    open: openScreen,
    claimDaily: claimDailyReward,
    getState: () => ({ ...state, engine: engineState, dailyRewards: DAILY_REWARDS, costPerDownload: DOWNLOAD_COST })
  };

  window.addEventListener("streampix:auth-change", (ev) => {
    if (screenEl && !screenEl.hidden && (ev?.detail?.user || getAuthToken())) void syncFromServer();
  });

  function wireNavTrigger() {
    document.getElementById("nav-youtube-downloader")?.addEventListener("click", () => openScreen());
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", wireNavTrigger);
  } else {
    wireNavTrigger();
  }
})();
