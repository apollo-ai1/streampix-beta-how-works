// StreamPix AI — Discord Webhook Integration (Aprovação Manual, Agendamento por Horário & Edição ao Vivo)
(function () {
  const LOCAL_KEY = "streampix-discord-webhook-v1";
  const SCHEDULE_KEY = "streampix-discord-scheduled-v1";
  let pendingCardCtrl = null;

  function getAuthToken() {
    try { return localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1") || ""; } catch { return ""; }
  }

  function loadLocalConfig() {
    try {
      const cfg = JSON.parse(localStorage.getItem(LOCAL_KEY) || "null");
      if (cfg && typeof cfg === "object") return cfg;
    } catch {}
    return { webhookUrl: "", watchedCreators: "", autoNotifyPosts: true };
  }

  function saveLocalConfig(cfg) {
    try { localStorage.setItem(LOCAL_KEY, JSON.stringify(cfg)); } catch {}
  }

  function loadScheduledJobs() {
    try {
      const list = JSON.parse(localStorage.getItem(SCHEDULE_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch { return []; }
  }

  function saveScheduledJobs(list) {
    try { localStorage.setItem(SCHEDULE_KEY, JSON.stringify(list.slice(0, 30))); } catch {}
  }

  function injectStyles() {
    if (document.getElementById("sp-discord-wh-style")) return;
    const style = document.createElement("style");
    style.id = "sp-discord-wh-style";
    style.textContent = `
      .sp-dc-profile-box {
        margin-top: 20px;
        padding-top: 20px;
        border-top: 1px solid rgba(15, 23, 42, 0.1);
        display: grid;
        gap: 12px;
      }
      body[data-theme="dark"] .sp-dc-profile-box {
        border-top-color: rgba(255, 255, 255, 0.08);
      }
      .sp-dc-profile-card {
        padding: 16px;
        border-radius: 16px;
        border: 1px solid rgba(88, 101, 242, 0.24);
        background: linear-gradient(155deg, rgba(88, 101, 242, 0.07), rgba(20, 211, 224, 0.04));
        display: grid;
        gap: 12px;
      }
      body[data-theme="dark"] .sp-dc-profile-card {
        border-color: rgba(88, 101, 242, 0.32);
        background: linear-gradient(155deg, rgba(88, 101, 242, 0.11), rgba(9, 15, 28, 0.72));
      }
      .sp-dc-profile-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 10px; flex-wrap: wrap; }
      .sp-dc-profile-eyebrow {
        display: inline-block;
        font-size: 10px;
        font-weight: 800;
        letter-spacing: 0.09em;
        text-transform: uppercase;
        color: #5865F2;
        margin-bottom: 3px;
      }
      body[data-theme="dark"] .sp-dc-profile-eyebrow { color: #818cf8; }
      .sp-dc-profile-head h3 { margin: 0; font-size: 15.5px; font-weight: 750; color: #1e293b; display: flex; align-items: center; gap: 8px; }
      body[data-theme="dark"] .sp-dc-profile-head h3 { color: #f8fafc; }
      .sp-dc-profile-head small { color: #64748b; font-size: 11.5px; display: block; margin-top: 3px; line-height: 1.45; }
      body[data-theme="dark"] .sp-dc-profile-head small { color: #94a3b8; }
      .sp-dc-status-pill {
        flex: none;
        padding: 5px 10px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
        display: inline-flex;
        align-items: center;
        gap: 6px;
        border: 1px solid rgba(148, 163, 184, 0.25);
        background: rgba(148, 163, 184, 0.12);
        color: #64748b;
      }
      body[data-theme="dark"] .sp-dc-status-pill { color: #94a3b8; }
      .sp-dc-status-pill.is-connected {
        border-color: rgba(16, 185, 129, 0.38);
        background: rgba(16, 185, 129, 0.14);
        color: #059669;
      }
      body[data-theme="dark"] .sp-dc-status-pill.is-connected { color: #34d399; }
      .sp-dc-field { display: grid; gap: 5px; }
      .sp-dc-field label { font-size: 11.5px; font-weight: 650; color: #475569; }
      body[data-theme="dark"] .sp-dc-field label { color: #cbd5e1; }
      .sp-dc-input-wrap {
        position: relative;
        display: flex;
        align-items: center;
        gap: 6px;
      }
      .sp-dc-input {
        width: 100%; height: 38px; padding: 0 12px; border-radius: 11px;
        border: 1px solid rgba(15, 23, 42, 0.14); background: #ffffff;
        color: #0f172a; font-size: 12.5px; box-sizing: border-box;
        transition: border-color 140ms ease, box-shadow 140ms ease;
      }
      .sp-dc-input:focus {
        outline: none;
        border-color: #5865F2;
        box-shadow: 0 0 0 3px rgba(88, 101, 242, 0.18);
      }
      body[data-theme="dark"] .sp-dc-input {
        border-color: rgba(255, 255, 255, 0.12); background: rgba(4, 9, 18, 0.78);
        color: #f8fafc;
      }
      .sp-dc-eye-btn {
        flex: none;
        width: 38px;
        height: 38px;
        border-radius: 11px;
        border: 1px solid rgba(15, 23, 42, 0.14);
        background: rgba(15, 23, 42, 0.04);
        color: #475569;
        display: grid;
        place-items: center;
        cursor: pointer;
      }
      body[data-theme="dark"] .sp-dc-eye-btn {
        border-color: rgba(255, 255, 255, 0.12);
        background: rgba(255, 255, 255, 0.05);
        color: #cbd5e1;
      }
      .sp-dc-textarea {
        width: 100%; padding: 8px 11px; border-radius: 10px;
        border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(4, 9, 18, 0.85);
        color: #f8fafc; font-size: 12px; font-family: inherit; resize: vertical; box-sizing: border-box;
      }
      .sp-dc-row { display: flex; gap: 8px; flex-wrap: wrap; align-items: center; }
      .sp-dc-btn {
        height: 36px; padding: 0 15px; border-radius: 10px; border: 0;
        background: linear-gradient(135deg, #5865F2, #14d3e0); color: #fff;
        font: 750 12px/1 Inter, sans-serif; cursor: pointer;
        display: inline-flex; align-items: center; gap: 6px;
        transition: filter 140ms ease, transform 120ms ease;
      }
      .sp-dc-btn:hover { filter: brightness(1.07); transform: translateY(-1px); }
      .sp-dc-btn.is-ghost {
        background: rgba(15, 23, 42, 0.05); border: 1px solid rgba(15, 23, 42, 0.14); color: #1e293b;
      }
      body[data-theme="dark"] .sp-dc-btn.is-ghost {
        background: rgba(255, 255, 255, 0.06); border: 1px solid rgba(255, 255, 255, 0.14); color: #e2e8f0;
      }
      .sp-dc-btn.is-danger {
        background: rgba(239, 68, 68, 0.1); border: 1px solid rgba(239, 68, 68, 0.28); color: #dc2626;
      }
      body[data-theme="dark"] .sp-dc-btn.is-danger { color: #fca5a5; }
      .sp-dc-save-msg { font-size: 11.5px; font-weight: 600; color: #64748b; }
      body[data-theme="dark"] .sp-dc-save-msg { color: #94a3b8; }
      .sp-dc-save-msg.is-ok { color: #10b981; }
      .sp-dc-save-msg.is-err { color: #ef4444; }
      .sp-dc-preview-card {
        margin-top: 10px; border-radius: 16px; overflow: hidden;
        border: 1px solid rgba(88, 101, 242, 0.45);
        background: linear-gradient(180deg, #1a1f2e 0%, #131722 100%);
        color: #f2f3f5; font-family: Inter, system-ui, sans-serif;
        box-shadow: 0 18px 44px rgba(0, 0, 0, 0.48);
      }
      .sp-dc-prev-top {
        padding: 10px 14px; background: rgba(88, 101, 242, 0.16);
        border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
        font-size: 11.5px; font-weight: 700; color: #c7d2fe;
      }
      .sp-dc-top-right { display: flex; align-items: center; gap: 8px; }
      .sp-dc-edit-toggle {
        height: 26px; padding: 0 10px; border-radius: 999px;
        border: 1px solid rgba(255, 255, 255, 0.16); background: rgba(255, 255, 255, 0.07);
        color: #e2e8f0; font-size: 11px; font-weight: 650; cursor: pointer;
        display: inline-flex; align-items: center; gap: 5px;
      }
      .sp-dc-edit-toggle:hover { background: rgba(255, 255, 255, 0.14); }
      .sp-dc-edit-panel {
        padding: 12px 14px; border-bottom: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(5, 9, 18, 0.55); display: grid; gap: 8px;
      }
      .sp-dc-edit-panel[hidden] { display: none !important; }
      .sp-dc-edit-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
      @media (max-width: 540px) { .sp-dc-edit-grid { grid-template-columns: 1fr; } }
      .sp-dc-embed-wrap { padding: 13px 14px; display: grid; gap: 9px; }
      .sp-dc-bot-line { display: flex; align-items: center; gap: 7px; font-size: 12.5px; font-weight: 750; color: #fff; }
      .sp-dc-bot-tag {
        font-size: 9.5px; font-weight: 800; padding: 2px 6px; border-radius: 4px;
        background: #5865F2; color: #fff; text-transform: uppercase;
      }
      .sp-dc-embed {
        display: grid; gap: 6px; padding: 4px 2px;
      }
      .sp-dc-embed h4 { margin: 0; font-size: 19px; font-weight: 850; color: #fff; letter-spacing: -0.02em; line-height: 1.2; }
      .sp-dc-embed h5 { margin: 2px 0 0; font-size: 13.5px; font-weight: 750; color: #f2f3f5; line-height: 1.35; }
      .sp-dc-embed p { margin: 0; font-size: 12.5px; line-height: 1.45; color: #dbdee1; white-space: pre-wrap; }
      .sp-dc-quote-link {
        display: block; padding: 2px 0 2px 10px; border-left: 3px solid #6d7484;
        color: #60a5fa; text-decoration: none; font-size: 12.5px; word-break: break-all;
      }
      .sp-dc-quote-link:hover { text-decoration: underline; }
      .sp-dc-yt-unfold {
        margin-top: 6px; max-width: 340px; border-left: 4px solid #ff0000; border-radius: 6px;
        background: #2b2d31; padding: 9px 11px; display: grid; gap: 6px;
      }
      .sp-dc-yt-unfold small { font-size: 10.5px; color: #94a3b8; }
      .sp-dc-yt-unfold img { width: 100%; border-radius: 6px; display: block; max-height: 170px; object-fit: cover; }
      .sp-dc-embed > img { max-width: 100%; max-height: 220px; border-radius: 9px; object-fit: cover; margin-top: 4px; }
      .sp-dc-schedule-bar {
        padding: 10px 14px; border-top: 1px solid rgba(255, 255, 255, 0.07);
        background: rgba(8, 12, 22, 0.52);
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      }
      .sp-dc-schedule-bar input[type="datetime-local"] {
        height: 32px; padding: 0 9px; border-radius: 8px;
        border: 1px solid rgba(255, 255, 255, 0.14); background: rgba(4, 9, 18, 0.85);
        color: #f8fafc; font-size: 11.5px; color-scheme: dark;
      }
      .sp-dc-prev-actions {
        padding: 11px 14px; border-top: 1px solid rgba(255, 255, 255, 0.08);
        background: rgba(0, 0, 0, 0.25);
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      }
      .sp-dc-prev-btns { display: flex; gap: 7px; flex-wrap: wrap; }
      .sp-dc-abort-btn {
        height: 33px; padding: 0 12px; border-radius: 9px;
        border: 1px solid rgba(248, 113, 113, 0.42); background: rgba(239, 68, 68, 0.14);
        color: #fecaca; font: 700 11.5px/1 Inter, sans-serif; cursor: pointer;
      }
      .sp-dc-sched-btn {
        height: 33px; padding: 0 12px; border-radius: 9px;
        border: 1px solid rgba(99, 102, 241, 0.5); background: rgba(88, 101, 242, 0.22);
        color: #e0e7ff; font: 750 11.5px/1 Inter, sans-serif; cursor: pointer;
        display: inline-flex; align-items: center; gap: 6px;
      }
      .sp-dc-send-btn {
        height: 33px; padding: 0 14px; border-radius: 9px; border: 0;
        background: linear-gradient(135deg, #14d3e0, #10b981); color: #031518;
        font: 800 12px/1 Inter, sans-serif; cursor: pointer;
        display: inline-flex; align-items: center; gap: 6px;
      }
      .sp-dc-abort-btn:disabled, .sp-dc-sched-btn:disabled, .sp-dc-send-btn:disabled { opacity: 0.45; cursor: not-allowed; }
    `;
    document.head.appendChild(style);
  }

  function extractDiscordBlock(rawText = "") {
    const str = String(rawText || "");
    const re = /\[send(?:In\d+)?onDiscord\]([\s\S]*?)\[\/\]/i;
    const m = str.match(re);
    if (!m) return null;
    const inner = String(m[1] || "").trim();
    const cleanSpokenText = str.replace(re, "").trim();

    let title = "";
    let subtitle = "";
    let imageUrl = "";
    let linkLabel = "";
    let linkUrl = "";
    const paragraphs = [];

    const lines = inner.split(/\r?\n/).map((l) => l.trim()).filter(Boolean);
    for (const line of lines) {
      const imgMd = line.match(/!\[[^\]]*\]\((https?:\/\/[^\s)]+|\/api\/chat-media\/[^\s)]+)\)/i);
      if (imgMd) { imageUrl = imgMd[1]; continue; }
      const rawImg = line.match(/^(https?:\/\/\S+\.(?:png|jpe?g|webp|gif)(?:\?\S*)?|https?:\/\/\S+\/api\/chat-media\/\S+|\/api\/chat-media\/\S+)$/i);
      if (rawImg) { imageUrl = rawImg[1]; continue; }
      const linkMd = line.match(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/i);
      if (linkMd && /^\[[^\]]+\]\(https?:\/\/[^\s)]+\)$/.test(line)) {
        linkLabel = linkMd[1];
        linkUrl = linkMd[2];
        continue;
      }
      if (!title && /^#\s+/.test(line)) { title = line.replace(/^#\s+/, "").trim(); continue; }
      if (!subtitle && /^##\s+/.test(line)) { subtitle = line.replace(/^##\s+/, "").trim(); continue; }
      if (!title) { title = line.replace(/^\*\*|\*\*$/g, "").trim(); continue; }
      if (!subtitle && paragraphs.length === 0 && line.length <= 90 && !linkMd) { subtitle = line.replace(/^\*\*|\*\*$/g, "").trim(); continue; }
      if (linkMd && !linkUrl) { linkLabel = linkMd[1]; linkUrl = linkMd[2]; }
      paragraphs.push(line.replace(/\[([^\]]+)\]\((https?:\/\/[^\s)]+)\)/g, "$1"));
    }

    if (imageUrl && imageUrl.startsWith("/")) {
      imageUrl = `${location.origin}${imageUrl}`;
    }

    return {
      rawContent: inner,
      cleanSpokenText,
      parsed: {
        title: title || "Aviso · StreamPix AI",
        subtitle,
        description: paragraphs.join("\n"),
        imageUrl,
        linkLabel: linkLabel || (linkUrl ? "Clique aqui" : ""),
        linkUrl
      }
    };
  }

  async function uploadChatImage(dataUrl) {
    if (!dataUrl || !String(dataUrl).startsWith("data:image/")) return "";
    try {
      const tok = getAuthToken();
      const res = await fetch("/api/chat-media/upload", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(tok ? { authorization: `Bearer ${tok}` } : {})
        },
        body: JSON.stringify({ dataUrl })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok && data?.url) {
        return data.url.startsWith("http") ? data.url : `${location.origin}${data.url}`;
      }
    } catch {}
    return "";
  }

  async function dispatchToDiscord(parsedPayload) {
    const cfg = loadLocalConfig();
    const tok = getAuthToken();
    const webhookUrl = String(parsedPayload?.webhookUrl || cfg.webhookUrl || "").trim();
    if (!/^https:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\//i.test(webhookUrl)) {
      throw new Error("Configure um Webhook válido do Discord na aba Meu Perfil primeiro.");
    }

    let apiErrMsg = "";
    try {
      const res = await fetch("/api/discord-webhook/send", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          ...(tok ? { authorization: `Bearer ${tok}` } : {})
        },
        body: JSON.stringify({ webhookUrl, ...parsedPayload })
      });
      const data = await res.json().catch(() => ({}));
      if (res.ok && data?.ok) return data;
      if (res.status >= 400 && res.status < 500 && res.status !== 404) {
        apiErrMsg = data?.error || `Falha no envio (HTTP ${res.status}).`;
      }
    } catch {}

    if (apiErrMsg) {
      throw new Error(apiErrMsg);
    }

    if (!webhookUrl || !/^https:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\//i.test(webhookUrl)) {
      throw new Error("Configure um Webhook válido do Discord na aba Meu Perfil antes de enviar.");
    }

    const title = String(parsedPayload?.title || "Aviso · StreamPix AI").slice(0, 200);
    const subtitle = String(parsedPayload?.subtitle || "").slice(0, 260);
    const desc = String(parsedPayload?.description || "").slice(0, 1400);
    const linkUrl = String(parsedPayload?.linkUrl || "").trim().slice(0, 400);
    const imageUrl = String(parsedPayload?.imageUrl || "").trim().slice(0, 500);

    // Formato nativo Discord Markdown (igual ao print: # Título, ### Subtítulo, parágrafo, > link com preview YouTube nativo)
    const contentLines = [
      title ? `# ${title}` : "",
      subtitle ? `### ${subtitle}` : "",
      desc || "",
      linkUrl ? `> ${linkUrl}` : ""
    ].filter(Boolean);

    const payloadBody = {
      username: "StreamPix AI",
      content: contentLines.join("\n").slice(0, 1980)
    };
    if (imageUrl && /^https?:\/\//i.test(imageUrl)) {
      payloadBody.embeds = [{ color: 0x14d3e0, image: { url: imageUrl } }];
    }

    const dcRes = await fetch(webhookUrl, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(payloadBody)
    });
    if (!dcRes.ok) {
      throw new Error(`Discord recusou o webhook (HTTP ${dcRes.status}). Verifique se a URL está ativa.`);
    }
    return { ok: true, direct: true };
  }

  function processScheduledJobs() {
    const jobs = loadScheduledJobs();
    if (!jobs.length) return;
    const now = Date.now();
    const remaining = [];
    for (const job of jobs) {
      if (job.status === "scheduled" && Number(job.sendAtMs) <= now) {
        void dispatchToDiscord(job.payload).then(() => {
          window.dispatchEvent(new CustomEvent("streampix:notification-added", {
            detail: {
              title: "Agendamento enviado ao Discord",
              message: `A mensagem "${job.payload?.title || "Aviso"}" foi publicada pela StreamPix AI.`,
              level: "success"
            }
          }));
        }).catch(() => {});
      } else {
        remaining.push(job);
      }
    }
    if (remaining.length !== jobs.length) saveScheduledJobs(remaining);
  }

  setInterval(processScheduledJobs, 15000);

  function mountDiscordPreviewCard(container, block, { fallbackImageUrl = "" } = {}) {
    injectStyles();
    if (!block) return null;
    const draft = { ...block.parsed };
    if (fallbackImageUrl && !draft.imageUrl) draft.imageUrl = fallbackImageUrl;

    let settled = false;
    const defaultSched = new Date(Date.now() + 30 * 60000);
    const pad = (n) => String(n).padStart(2, "0");
    const defaultLocalIso = `${defaultSched.getFullYear()}-${pad(defaultSched.getMonth() + 1)}-${pad(defaultSched.getDate())}T${pad(defaultSched.getHours())}:${pad(defaultSched.getMinutes())}`;

    const card = document.createElement("div");
    card.className = "sp-dc-preview-card";
    card.innerHTML = `
      <div class="sp-dc-prev-top">
        <span><i class="fa-brands fa-discord" style="margin-right:6px;"></i>Rascunho · Discord Webhook</span>
        <div class="sp-dc-top-right">
          <span data-dc-badge style="color:#67e8f9;">Aguardando aprovação</span>
          <button type="button" class="sp-dc-edit-toggle" data-dc-edit-btn><i class="fa-solid fa-pen"></i> Editar</button>
        </div>
      </div>
      <div class="sp-dc-edit-panel" data-dc-edit-panel hidden>
        <div class="sp-dc-edit-grid">
          <input type="text" class="sp-dc-input" data-dc-f-title placeholder="Título" value="${String(draft.title || "").replace(/"/g, "&quot;")}">
          <input type="text" class="sp-dc-input" data-dc-f-sub placeholder="Subtítulo" value="${String(draft.subtitle || "").replace(/"/g, "&quot;")}">
        </div>
        <textarea class="sp-dc-textarea" rows="2" data-dc-f-desc placeholder="Mensagem / parágrafo...">${String(draft.description || "").replace(/</g, "&lt;")}</textarea>
        <div class="sp-dc-edit-grid">
          <input type="url" class="sp-dc-input" data-dc-f-img placeholder="Link da imagem (opcional)" value="${String(draft.imageUrl || "").replace(/"/g, "&quot;")}">
          <input type="url" class="sp-dc-input" data-dc-f-link placeholder="Link do botão (opcional)" value="${String(draft.linkUrl || "").replace(/"/g, "&quot;")}">
        </div>
      </div>
      <div class="sp-dc-embed-wrap">
        <div class="sp-dc-bot-line">
          <span>StreamPix AI</span>
          <span class="sp-dc-bot-tag">APP</span>
        </div>
        <div class="sp-dc-embed" data-dc-embed></div>
      </div>
      <div class="sp-dc-schedule-bar">
        <span style="font-size:11.5px;color:#cbd5e1;"><i class="fa-regular fa-clock" style="color:#818cf8;margin-right:5px;"></i>Agendar horário (opcional):</span>
        <input type="datetime-local" data-dc-datetime value="${defaultLocalIso}">
      </div>
      <div class="sp-dc-prev-actions">
        <small data-dc-status style="color:#94a3b8;font-size:11px;">Só envia quando você aprovar ou agendar um horário.</small>
        <div class="sp-dc-prev-btns">
          <button type="button" class="sp-dc-abort-btn" data-dc-abort>Cancelar</button>
          <button type="button" class="sp-dc-sched-btn" data-dc-sched><i class="fa-regular fa-calendar-check"></i> Agendar</button>
          <button type="button" class="sp-dc-send-btn" data-dc-send><i class="fa-solid fa-paper-plane"></i> Enviar agora</button>
        </div>
      </div>
    `;
    container.appendChild(card);

    const badgeEl = card.querySelector("[data-dc-badge]");
    const stEl = card.querySelector("[data-dc-status]");
    const embedEl = card.querySelector("[data-dc-embed]");
    const editPanel = card.querySelector("[data-dc-edit-panel]");
    const editBtn = card.querySelector("[data-dc-edit-btn]");
    const abortBtn = card.querySelector("[data-dc-abort]");
    const schedBtn = card.querySelector("[data-dc-sched]");
    const sendBtn = card.querySelector("[data-dc-send]");
    const dtInput = card.querySelector("[data-dc-datetime]");

    const renderEmbed = () => {
      const ytM = String(draft.linkUrl || "").match(/(?:youtube\.com\/(?:watch\?.*v=|shorts\/|live\/)|youtu\.be\/)([A-Za-z0-9_-]{11})/i);
      const ytUnfoldHtml = ytM
        ? `<div class="sp-dc-yt-unfold"><small>YouTube</small><img src="https://i.ytimg.com/vi/${ytM[1]}/hqdefault.jpg" alt="Prévia YouTube"></div>`
        : "";
      embedEl.innerHTML = `
        <h4>${String(draft.title || "Aviso · StreamPix AI").replace(/</g, "&lt;")}</h4>
        ${draft.subtitle ? `<h5>${String(draft.subtitle).replace(/</g, "&lt;")}</h5>` : ""}
        ${draft.description ? `<p>${String(draft.description).replace(/</g, "&lt;")}</p>` : ""}
        ${draft.linkUrl ? `<a class="sp-dc-quote-link" href="${String(draft.linkUrl).replace(/"/g, "&quot;")}" target="_blank" rel="noopener noreferrer">${String(draft.linkUrl).replace(/</g, "&lt;")}</a>` : ""}
        ${ytUnfoldHtml}
        ${draft.imageUrl ? `<img src="${String(draft.imageUrl).replace(/"/g, "&quot;")}" alt="Imagem anexada">` : ""}
      `;
    };
    renderEmbed();

    editBtn.addEventListener("click", () => { editPanel.hidden = !editPanel.hidden; });
    card.querySelector("[data-dc-f-title]")?.addEventListener("input", (e) => { draft.title = e.target.value; renderEmbed(); });
    card.querySelector("[data-dc-f-sub]")?.addEventListener("input", (e) => { draft.subtitle = e.target.value; renderEmbed(); });
    card.querySelector("[data-dc-f-desc]")?.addEventListener("input", (e) => { draft.description = e.target.value; renderEmbed(); });
    card.querySelector("[data-dc-f-img]")?.addEventListener("input", (e) => { draft.imageUrl = e.target.value.trim(); renderEmbed(); });
    card.querySelector("[data-dc-f-link]")?.addEventListener("input", (e) => { draft.linkUrl = e.target.value.trim(); renderEmbed(); });

    const finishSend = async () => {
      if (settled) return;
      settled = true;
      abortBtn.disabled = true;
      schedBtn.disabled = true;
      sendBtn.disabled = true;
      badgeEl.textContent = "Enviando…";
      stEl.textContent = "Disparando mensagem via Webhook do Discord...";
      try {
        await dispatchToDiscord(draft);
        badgeEl.textContent = "Enviado ✓";
        badgeEl.style.color = "#6ee7b7";
        stEl.textContent = "Mensagem entregue com sucesso no Discord!";
      } catch (err) {
        settled = false;
        abortBtn.disabled = false;
        schedBtn.disabled = false;
        sendBtn.disabled = false;
        badgeEl.textContent = "Erro";
        badgeEl.style.color = "#fca5a5";
        stEl.textContent = err?.message || "Falha ao enviar para o Discord.";
      }
      if (pendingCardCtrl?.card === card) pendingCardCtrl = null;
    };

    const scheduleSend = () => {
      if (settled) return;
      const dtVal = dtInput?.value;
      const targetMs = dtVal ? new Date(dtVal).getTime() : 0;
      if (!Number.isFinite(targetMs) || targetMs <= Date.now() + 10000) {
        stEl.textContent = "Escolha uma data e horário futuros para agendar.";
        return;
      }
      settled = true;
      abortBtn.disabled = true;
      schedBtn.disabled = true;
      sendBtn.disabled = true;
      const jobs = loadScheduledJobs();
      jobs.push({ id: `dc_${Date.now().toString(36)}`, sendAtMs: targetMs, status: "scheduled", payload: { ...draft } });
      saveScheduledJobs(jobs);
      const fmt = new Date(targetMs).toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit" });
      badgeEl.textContent = `Agendado · ${fmt}`;
      badgeEl.style.color = "#a5b4fc";
      stEl.textContent = `Envio agendado para ${fmt}! Você pode continuar conversando normalmente.`;
      if (pendingCardCtrl?.card === card) pendingCardCtrl = null;
    };

    const abortSend = () => {
      if (settled) return;
      settled = true;
      abortBtn.disabled = true;
      schedBtn.disabled = true;
      sendBtn.disabled = true;
      badgeEl.textContent = "Cancelado";
      badgeEl.style.color = "#fca5a5";
      stEl.textContent = "Rascunho descartado. Nenhuma mensagem foi enviada ao Discord.";
      if (pendingCardCtrl?.card === card) pendingCardCtrl = null;
    };

    abortBtn.addEventListener("click", abortSend);
    schedBtn.addEventListener("click", scheduleSend);
    sendBtn.addEventListener("click", () => { void finishSend(); });

    pendingCardCtrl = { card, confirm: finishSend, schedule: scheduleSend, abort: abortSend };
    return card;
  }

  function injectProfileWebhookCard() {
    const platformsSection = document.querySelector("#profile-panel .profile-platforms, .profile-platforms");
    const profileCardBody = platformsSection?.parentElement
      || document.querySelector("#profile-panel .profile-card-body")
      || document.querySelector(".profile-card-body");
    if (!profileCardBody || document.getElementById("sp-profile-discord-webhook")) return;
    injectStyles();
    const cfg = loadLocalConfig();
    const isValidWh = (u) => /^https:\/\/(?:canary\.|ptb\.)?discord(?:app)?\.com\/api\/webhooks\//i.test(String(u || "").trim());

    const sec = document.createElement("section");
    sec.id = "sp-profile-discord-webhook";
    sec.className = "sp-dc-profile-box";
    sec.setAttribute("aria-labelledby", "sp-dc-wh-title");
    sec.innerHTML = `
      <div class="sp-dc-profile-card">
        <div class="sp-dc-profile-head">
          <div>
            <span class="sp-dc-profile-eyebrow">INTEGRAÇÕES &amp; AUTOMAÇÃO</span>
            <h3 id="sp-dc-wh-title"><i class="fa-brands fa-discord" style="color:#5865F2;"></i> Webhooks do Discord</h3>
            <small>Conecte o webhook do seu servidor para enviar avisos de live, divulgações e alertas personalizados direto no Discord.</small>
          </div>
          <span class="sp-dc-status-pill ${isValidWh(cfg.webhookUrl) ? "is-connected" : ""}" id="sp-dc-status-pill">
            <i class="fa-solid ${isValidWh(cfg.webhookUrl) ? "fa-circle-check" : "fa-circle-dot"}" aria-hidden="true"></i>
            <span>${isValidWh(cfg.webhookUrl) ? "Conectado" : "Não configurado"}</span>
          </span>
        </div>

        <div class="sp-dc-field">
          <label for="sp-dc-webhook-url">URL do Webhook do Discord</label>
          <div class="sp-dc-input-wrap">
            <input type="password" class="sp-dc-input" id="sp-dc-webhook-url" autocomplete="off" spellcheck="false" placeholder="https://discord.com/api/webhooks/..." value="${String(cfg.webhookUrl || "").replace(/"/g, "&quot;")}">
            <button type="button" class="sp-dc-eye-btn" id="sp-dc-toggle-eye" title="Mostrar ou ocultar URL (seguro para lives)" aria-label="Mostrar ou ocultar URL do webhook">
              <i class="fa-regular fa-eye" aria-hidden="true"></i>
            </button>
          </div>
        </div>

        <div class="sp-dc-field">
          <label for="sp-dc-watched-creators">Criadores monitorados <span style="font-weight:400;opacity:.75;">(opcional)</span></label>
          <input type="text" class="sp-dc-input" id="sp-dc-watched-creators" placeholder="Ex.: @canal1, @canal2" value="${String(cfg.watchedCreators || "").replace(/"/g, "&quot;")}">
        </div>

        <div class="sp-dc-row">
          <button type="button" class="sp-dc-btn" id="sp-dc-save-btn"><i class="fa-solid fa-floppy-disk" aria-hidden="true"></i> Salvar Webhook</button>
          <button type="button" class="sp-dc-btn is-ghost" id="sp-dc-test-btn"><i class="fa-solid fa-paper-plane" aria-hidden="true"></i> Testar envio</button>
          <button type="button" class="sp-dc-btn is-danger" id="sp-dc-clear-btn" ${cfg.webhookUrl ? "" : "hidden"}><i class="fa-regular fa-trash-can" aria-hidden="true"></i> Remover</button>
          <span id="sp-dc-save-status" class="sp-dc-save-msg"></span>
        </div>
      </div>
    `;

    if (platformsSection && platformsSection.parentElement === profileCardBody) {
      platformsSection.insertAdjacentElement("afterend", sec);
    } else {
      profileCardBody.appendChild(sec);
    }

    const urlIn = sec.querySelector("#sp-dc-webhook-url");
    const watchIn = sec.querySelector("#sp-dc-watched-creators");
    const statusEl = sec.querySelector("#sp-dc-save-status");
    const pillEl = sec.querySelector("#sp-dc-status-pill");
    const clearBtn = sec.querySelector("#sp-dc-clear-btn");
    const eyeBtn = sec.querySelector("#sp-dc-toggle-eye");

    const setStatusMsg = (text, kind = "") => {
      statusEl.textContent = text;
      statusEl.className = `sp-dc-save-msg${kind ? ` is-${kind}` : ""}`;
    };

    const syncPill = (url) => {
      const ok = isValidWh(url);
      pillEl.classList.toggle("is-connected", ok);
      pillEl.innerHTML = ok
        ? '<i class="fa-solid fa-circle-check" aria-hidden="true"></i><span>Conectado</span>'
        : '<i class="fa-solid fa-circle-dot" aria-hidden="true"></i><span>Não configurado</span>';
      if (clearBtn) clearBtn.hidden = !String(url || "").trim();
    };

    eyeBtn?.addEventListener("click", () => {
      const isHidden = urlIn.type === "password";
      urlIn.type = isHidden ? "text" : "password";
      eyeBtn.innerHTML = isHidden
        ? '<i class="fa-regular fa-eye-slash" aria-hidden="true"></i>'
        : '<i class="fa-regular fa-eye" aria-hidden="true"></i>';
    });

    const persistWebhookConfig = async (next, successMsg) => {
      saveLocalConfig(next);
      syncPill(next.webhookUrl);
      setStatusMsg("Salvando...");
      const tok = getAuthToken();
      if (tok) {
        try {
          await fetch("/api/discord-webhook/me", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
            body: JSON.stringify(next)
          });
        } catch {}
      }
      setStatusMsg(successMsg, "ok");
    };

    sec.querySelector("#sp-dc-save-btn")?.addEventListener("click", async () => {
      const webhookUrl = String(urlIn.value || "").trim();
      if (webhookUrl && !isValidWh(webhookUrl)) {
        setStatusMsg("URL inválida. Use um link https://discord.com/api/webhooks/...", "err");
        return;
      }
      const next = {
        webhookUrl,
        watchedCreators: String(watchIn.value || "").trim(),
        autoNotifyPosts: true
      };
      await persistWebhookConfig(next, webhookUrl ? "Webhook salvo com sucesso!" : "Webhook removido.");
    });

    clearBtn?.addEventListener("click", async () => {
      urlIn.value = "";
      const next = {
        webhookUrl: "",
        watchedCreators: String(watchIn.value || "").trim(),
        autoNotifyPosts: true
      };
      await persistWebhookConfig(next, "Webhook removido.");
    });

    sec.querySelector("#sp-dc-test-btn")?.addEventListener("click", async () => {
      const webhookUrl = String(urlIn.value || "").trim();
      if (!webhookUrl) { setStatusMsg("Cole a URL do Webhook do Discord primeiro.", "err"); return; }
      if (!isValidWh(webhookUrl)) { setStatusMsg("URL de webhook inválida.", "err"); return; }
      saveLocalConfig({ webhookUrl, watchedCreators: String(watchIn.value || "").trim(), autoNotifyPosts: true });
      syncPill(webhookUrl);
      setStatusMsg("Enviando teste...");
      try {
        await dispatchToDiscord({
          webhookUrl,
          title: "StreamPix conectada!",
          subtitle: "Teste de Webhook do Discord",
          description: "Tudo pronto! Seu webhook do Discord está ativo e pronto para receber alertas e divulgações do StreamPix.",
          linkLabel: "Abrir StreamPix",
          linkUrl: location.origin
        });
        setStatusMsg("Teste enviado com sucesso no Discord!", "ok");
      } catch (err) {
        setStatusMsg(err?.message || "Erro ao testar webhook.", "err");
      }
    });

    const tok = getAuthToken();
    if (tok && !document.documentElement.classList.contains("sp-landing-active")) {
      fetch("/api/discord-webhook/me", { headers: { authorization: `Bearer ${tok}` } })
        .then((r) => (r.ok ? r.json() : null))
        .then((d) => {
          if (d?.ok && d?.config) {
            saveLocalConfig(d.config);
            if (urlIn && d.config.webhookUrl) urlIn.value = d.config.webhookUrl;
            if (watchIn && d.config.watchedCreators) watchIn.value = d.config.watchedCreators;
            syncPill(d.config.webhookUrl);
          }
        })
        .catch(() => {});
    }
  }

  window.StreamPixDiscord = {
    extractDiscordBlock,
    mountDiscordPreviewCard,
    uploadChatImage,
    getConfig: loadLocalConfig,
    getScheduled: loadScheduledJobs,
    confirmPending: () => pendingCardCtrl?.confirm?.(),
    abortPending: () => pendingCardCtrl?.abort?.()
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", injectProfileWebhookCard);
  } else {
    injectProfileWebhookCard();
  }
})();
