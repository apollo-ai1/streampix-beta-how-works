// StreamPix AI Watchdog Lite — IA Observadora Leve em Background (Monitora Erros de Tela & Registra na Aba Moderação)
(function () {
  const LOCAL_NOTES_KEY = "streampix-ai-watchdog-notes-v1";
  const SEEN_SIGNATURES = new Set();
  const MAX_NOTES = 50;

  function getAuthToken() {
    try { return localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1") || ""; } catch { return ""; }
  }

  function getCurrentAccountLabel() {
    try {
      const u = window.StreamPixAuth?.getUser?.();
      if (u?.handle) return `@${String(u.handle).replace(/^@/, "")}`;
      if (u?.email) return u.email;
    } catch {}
    return "visitante";
  }

  function getActiveScreenLabel() {
    return document.querySelector("#section-title")?.textContent?.trim() || location.pathname || "/";
  }

  function loadLocalNotes() {
    try {
      const list = JSON.parse(localStorage.getItem(LOCAL_NOTES_KEY) || "[]");
      return Array.isArray(list) ? list : [];
    } catch { return []; }
  }

  function saveLocalNote(note) {
    const list = loadLocalNotes();
    const next = [note, ...list.filter((n) => n?.id !== note.id)].slice(0, MAX_NOTES);
    try { localStorage.setItem(LOCAL_NOTES_KEY, JSON.stringify(next)); } catch {}
    return next;
  }

  function classifyErrorLite(kind, detail) {
    const s = String(detail || "").toLowerCase();
    if (/typeerror|referenceerror|500|502|503|payment|pix|auth/.test(s)) {
      return { severity: "high", risk: 84, summary: `Erro crítico detectado (${kind}): ${detail}` };
    }
    if (/overflow|clipped|broken_img|404|timeout|reject/.test(s)) {
      return { severity: "medium", risk: 58, summary: `Anomalia visual/rede (${kind}): ${detail}` };
    }
    return { severity: "low", risk: 32, summary: `Observação técnica (${kind}): ${detail}` };
  }

  async function reportNote(kind, rawDetail) {
    const detail = String(rawDetail || "").trim().slice(0, 260);
    if (!detail) return;
    const screen = getActiveScreenLabel();
    const sig = `${kind}|${screen}|${detail.slice(0, 80)}`;
    if (SEEN_SIGNATURES.has(sig)) return;
    SEEN_SIGNATURES.add(sig);

    const analysis = classifyErrorLite(kind, detail);
    const note = {
      id: `WAI-${Date.now().toString(36).slice(-5).toUpperCase()}`,
      account: getCurrentAccountLabel(),
      screen,
      kind,
      severity: analysis.severity,
      risk: analysis.risk,
      reason: analysis.summary,
      model: "StreamPix Watchdog Lite",
      status: "Pendente",
      createdAt: new Date().toISOString()
    };

    saveLocalNote(note);
    window.dispatchEvent(new CustomEvent("streampix:watchdog-note", { detail: note }));

    try {
      const tok = getAuthToken();
      if (!tok || document.documentElement.classList.contains("sp-landing-active")) return;
      await fetch("/api/moderation/ai-notes", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${tok}`
        },
        body: JSON.stringify(note)
      });
    } catch {}
  }

  function scanVisibleScreenForUiBugs() {
    try {
      // 1. Imagens visíveis quebradas (naturalWidth === 0)
      const brokenImgs = [...document.querySelectorAll("img")].filter((img) => {
        if (!img.complete || img.naturalWidth > 0) return false;
        const r = img.getBoundingClientRect();
        return r.width > 12 && r.height > 12 && img.src && !img.src.startsWith("data:");
      });
      if (brokenImgs.length) {
        void reportNote("broken_img", `${brokenImgs.length} imagem(ns) quebrada(s) na tela (${brokenImgs[0].src.slice(0, 90)})`);
      }

      // 2. Overflow horizontal severo na viewport
      const overflowPx = document.documentElement.scrollWidth - window.innerWidth;
      if (overflowPx > 28) {
        void reportNote("layout_overflow", `Overflow horizontal de ${Math.round(overflowPx)}px detectado na tela "${getActiveScreenLabel()}"`);
      }
    } catch {}
  }

  window.addEventListener("error", (ev) => {
    if (ev?.message) void reportNote("runtime_error", `${ev.message} (${ev.filename || ""}:${ev.lineno || 0})`);
  });

  window.addEventListener("unhandledrejection", (ev) => {
    const msg = ev?.reason?.message || String(ev?.reason || "");
    if (msg && !/AbortError/i.test(msg)) void reportNote("promise_reject", msg);
  });

  // Varredura visual leve em background a cada 35s (zero impacto de performance)
  setTimeout(() => {
    scanVisibleScreenForUiBugs();
    setInterval(scanVisibleScreenForUiBugs, 35000);
  }, 5000);

  window.StreamPixAiWatchdog = {
    model: "StreamPix Watchdog Lite",
    getNotes: loadLocalNotes,
    reportNote,
    scanNow: scanVisibleScreenForUiBugs
  };
})();
