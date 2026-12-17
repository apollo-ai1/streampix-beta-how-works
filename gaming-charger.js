/**
 * StreamPix Web — [Gaming Charger] (BETA)
 * - Detecta o app PC isolado (127.0.0.1:47891) em tempo real
 * - Sincroniza automaticamente a conta logada do StreamPix no navegador para o app PC
 * - Abre lista de formas de download (.exe não assinado, .zip completo, .apk companion)
 * - Permite solicitar conexão da "StreamPix AI" no Minecraft direto pela Web (quando o app PC está executando)
 */
(function () {
  const GC_BASE = "http://127.0.0.1:47891";
  let gcOnline = false;
  let gcStatusTimer = null;

  function getWebAuthSession() {
    try {
      const token = localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1") || "";
      const user = window.StreamPixAuth?.getUser?.() || null;
      return { token, user };
    } catch {
      return { token: "", user: null };
    }
  }

  async function syncAccountToDesktopApp() {
    const { token, user } = getWebAuthSession();
    if (!token && !user) return false;
    try {
      const res = await fetch(`${GC_BASE}/api/session/sync`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ token, user }),
        signal: AbortSignal.timeout(2500)
      });
      return res.ok;
    } catch {
      return false;
    }
  }

  function injectStyles() {
    if (document.getElementById("sp-gc-style")) return;
    const style = document.createElement("style");
    style.id = "sp-gc-style";
    style.textContent = `
      .sp-gc-beta-tag {
        margin-left: auto;
        font-size: 9.5px;
        font-weight: 800;
        padding: 2px 6px;
        border-radius: 999px;
        background: rgba(0, 229, 255, 0.16);
        border: 1px solid rgba(0, 229, 255, 0.45);
        color: #67e8f9;
        letter-spacing: 0.04em;
      }
      .sp-gc-backdrop {
        position: fixed; inset: 0; z-index: 9999;
        background: rgba(2, 6, 14, 0.8); backdrop-filter: blur(10px);
        display: grid; place-items: center; padding: 18px;
      }
      .sp-gc-backdrop[hidden] { display: none !important; }
      .sp-gc-modal {
        width: 100%; max-width: 720px; max-height: 90vh; overflow-y: auto;
        border-radius: 20px; padding: 24px;
        background: linear-gradient(180deg, rgba(12, 18, 30, 0.98), rgba(7, 10, 18, 0.99));
        border: 1px solid rgba(0, 229, 255, 0.28);
        box-shadow: 0 28px 70px rgba(0, 0, 0, 0.72), 0 0 36px rgba(0, 229, 255, 0.12);
        color: #f8fafc; position: relative;
      }
      .sp-gc-head {
        display: flex; align-items: flex-start; justify-content: space-between; gap: 14px; margin-bottom: 18px;
      }
      .sp-gc-head h2 { font-size: 1.3rem; margin: 0 0 4px; display: flex; align-items: center; gap: 8px; }
      .sp-gc-head p { font-size: 0.86rem; color: #94a3b8; margin: 0; }
      .sp-gc-close {
        width: 34px; height: 34px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.12);
        background: rgba(255,255,255,0.05); color: #e2e8f0; font-size: 20px; cursor: pointer;
      }
      .sp-gc-status-banner {
        display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
        padding: 13px 16px; border-radius: 14px; margin-bottom: 18px;
        background: rgba(245, 158, 11, 0.1); border: 1px solid rgba(245, 158, 11, 0.35);
      }
      .sp-gc-status-banner.is-online {
        background: rgba(16, 185, 129, 0.12); border-color: rgba(16, 185, 129, 0.42);
      }
      .sp-gc-dl-list { display: grid; gap: 10px; margin-bottom: 18px; }
      .sp-gc-dl-item {
        display: flex; align-items: center; justify-content: space-between; gap: 12px; flex-wrap: wrap;
        padding: 14px 16px; border-radius: 14px;
        background: rgba(255, 255, 255, 0.035); border: 1px solid rgba(255, 255, 255, 0.08);
      }
      .sp-gc-dl-item strong { display: block; font-size: 0.94rem; color: #f8fafc; }
      .sp-gc-dl-item small { display: block; font-size: 0.78rem; color: #94a3b8; margin-top: 2px; }
      .sp-gc-btn {
        padding: 9px 14px; border-radius: 10px; border: 1px solid rgba(255,255,255,0.14);
        background: rgba(255,255,255,0.06); color: #f8fafc; font-size: 0.82rem; font-weight: 700;
        cursor: pointer; text-decoration: none; display: inline-flex; align-items: center; gap: 7px;
      }
      .sp-gc-btn.primary {
        background: linear-gradient(135deg, #00e5ff, #6366f1); color: #030712; border: none;
      }
      .sp-gc-btn.emerald {
        background: rgba(16, 185, 129, 0.2); border-color: rgba(16, 185, 129, 0.45); color: #6ee7b7;
      }
      .sp-gc-remote {
        padding: 16px; border-radius: 14px; background: rgba(4, 8, 16, 0.8);
        border: 1px solid rgba(0, 229, 255, 0.22);
      }
      .sp-gc-remote h3 { font-size: 0.98rem; margin: 0 0 10px; color: #67e8f9; }
      .sp-gc-form-row { display: grid; grid-template-columns: 1.4fr 0.7fr 0.9fr; gap: 8px; margin-bottom: 10px; }
      @media (max-width: 640px) { .sp-gc-form-row { grid-template-columns: 1fr; } }
      .sp-gc-remote input, .sp-gc-remote select {
        padding: 9px 11px; border-radius: 9px; border: 1px solid rgba(255,255,255,0.12);
        background: #060a14; color: #fff; font-size: 0.84rem;
      }
      .sp-gc-note { font-size: 0.76rem; color: #94a3b8; margin-top: 10px; line-height: 1.45; }
      /* Container de Call de Voz com a IA do Minecraft dentro do Modo Call do StreamPix */
      .sp-gc-call-dock {
        position: fixed;
        right: 20px;
        bottom: 20px;
        z-index: 10050;
        width: min(360px, calc(100vw - 24px));
        padding: 14px 16px;
        border-radius: 16px;
        background: rgba(10, 10, 13, 0.94);
        border: 1px solid rgba(255, 255, 255, 0.14);
        box-shadow: 0 20px 50px rgba(0, 0, 0, 0.75);
        backdrop-filter: blur(18px);
        color: #fafafa;
        font-family: Inter, system-ui, sans-serif;
      }
      .sp-gc-call-dock[hidden] { display: none !important; }
      .sp-gc-call-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; margin-bottom: 8px; }
      .sp-gc-call-head strong { font-size: 0.88rem; display: inline-flex; align-items: center; gap: 7px; }
      .sp-gc-call-pill {
        font-size: 0.68rem; font-weight: 700; padding: 2px 8px; border-radius: 999px;
        background: rgba(16, 185, 129, 0.16); color: #6ee7b7; border: 1px solid rgba(16, 185, 129, 0.4);
      }
      .sp-gc-call-pill.off { background: rgba(255,255,255,0.06); color: #a1a1aa; border-color: rgba(255,255,255,0.12); }
      .sp-gc-call-log {
        font-size: 0.76rem; color: #a1a1aa; background: #050507; border: 1px solid rgba(255,255,255,0.08);
        border-radius: 10px; padding: 8px 10px; margin: 8px 0 10px; min-height: 44px; max-height: 86px; overflow-y: auto;
      }
      .sp-gc-call-actions { display: flex; gap: 6px; flex-wrap: wrap; }
      .sp-gc-call-btn {
        padding: 7px 11px; border-radius: 999px; border: 1px solid rgba(255,255,255,0.14);
        background: #16161b; color: #fafafa; font-size: 0.74rem; font-weight: 700; cursor: pointer;
      }
      .sp-gc-call-btn.active { background: #ffffff; color: #000000; border-color: #ffffff; }
      .sp-gc-call-btn.stop { background: rgba(239,68,68,0.18); border-color: rgba(239,68,68,0.45); color: #fca5a5; }
    `;
    document.head.appendChild(style);
  }

  function ensureModal() {
    injectStyles();
    let el = document.getElementById("sp-gc-modal-backdrop");
    if (el) return el;

    el = document.createElement("div");
    el.id = "sp-gc-modal-backdrop";
    el.className = "sp-gc-backdrop";
    el.hidden = true;
    el.innerHTML = `
      <div class="sp-gc-modal" role="dialog" aria-modal="true" aria-label="Gaming Charger Beta">
        <div class="sp-gc-head">
          <div>
            <h2><i class="fa-solid fa-gamepad" style="color:#00e5ff;"></i> [Gaming Charger] <span class="sp-gc-beta-tag">BETA</span></h2>
            <p>Conecte a <strong>StreamPix AI</strong> para jogar Minecraft (LAN ou Aternos/Externo) em tempo real com sua live.</p>
          </div>
          <button type="button" class="sp-gc-close" id="sp-gc-close">&times;</button>
        </div>

        <div class="sp-gc-status-banner" id="sp-gc-status-banner">
          <div>
            <strong id="sp-gc-status-title">App Desktop não detectado no PC</strong>
            <div id="sp-gc-status-sub" style="font-size:0.78rem;color:#cbd5e1;margin-top:2px;">
              Execute o <code>StreamPix-Gaming-Charger.exe</code> no seu computador para liberar o controle pela Web.
            </div>
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="sp-gc-btn" id="sp-gc-recheck">Verificar novamente</button>
            <a href="${GC_BASE}/" target="_blank" rel="noopener" class="sp-gc-btn emerald" id="sp-gc-open-desktop" style="display:none;">Abrir App Desktop</a>
          </div>
        </div>

        <h3 style="font-size:0.9rem;color:#cbd5e1;margin:0 0 10px;">Formas de Download — Gaming Charger</h3>
        <div class="sp-gc-dl-list">
          <div class="sp-gc-dl-item">
            <div>
              <strong>Windows Executável (.exe — Não Assinado)</strong>
              <small>Lançador nativo compilado. Organiza e inicia o app local + ponte Minecraft automaticamente.</small>
            </div>
            <a href="/gaming-charger-app/dist/StreamPix-Gaming-Charger.exe" download="StreamPix-Gaming-Charger.exe" class="sp-gc-btn primary">
              <i class="fa-brands fa-windows"></i> Baixar .EXE
            </a>
          </div>
          <div class="sp-gc-dl-item">
            <div>
              <strong>Pacote Completo Portátil (.zip — Win64)</strong>
              <small>Contém o .exe não assinado + motor Node/Mineflayer + interface Desktop isolada.</small>
            </div>
            <a href="/gaming-charger-app/dist/StreamPix-Gaming-Charger-Win64.zip" download="StreamPix-Gaming-Charger-Win64.zip" class="sp-gc-btn">
              <i class="fa-solid fa-file-zipper"></i> Baixar .ZIP
            </a>
          </div>
          <div class="sp-gc-dl-item">
            <div>
              <strong>Android Companion (.apk — Beta)</strong>
              <small>Controle remoto da StreamPix AI pelo celular (requer o app PC rodando na rede).</small>
            </div>
            <button type="button" class="sp-gc-btn" id="sp-gc-apk-info">
              <i class="fa-brands fa-android"></i> Info .APK
            </button>
          </div>
        </div>

        <div class="sp-gc-remote" id="sp-gc-remote-panel">
          <h3>Solicitar Entrada da StreamPix AI no Minecraft (via App PC)</h3>
          <form id="sp-gc-mc-form">
            <div class="sp-gc-form-row">
              <input type="text" id="sp-gc-host" value="127.0.0.1" placeholder="IP / Aternos (ex: 127.0.0.1)" required>
              <input type="number" id="sp-gc-port" value="25565" placeholder="Porta" required>
              <select id="sp-gc-version">
                <option value="auto">Versão: Auto</option>
                <option value="26.4" selected>26.4 (Hospedado)</option>
                <option value="26.3">26.3</option>
                <option value="26.1">26.1</option>
                <option value="1.21.11">1.21.11</option>
                <option value="1.21.4">1.21.4</option>
                <option value="1.21.1">1.21.1</option>
                <option value="1.20.4">1.20.4</option>
                <option value="1.20.1">1.20.1</option>
                <option value="1.19.4">1.19.4</option>
                <option value="1.18.2">1.18.2</option>
                <option value="1.16.5">1.16.5</option>
                <option value="1.12.2">1.12.2</option>
                <option value="1.8.9">1.8.9</option>
              </select>
            </div>
            <div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;">
              <button type="submit" class="sp-gc-btn primary" id="sp-gc-connect-btn">Conectar StreamPix AI</button>
              <button type="button" class="sp-gc-btn" id="sp-gc-disconnect-btn">Desconectar</button>
              <span id="sp-gc-feedback" style="font-size:0.8rem;color:#67e8f9;"></span>
            </div>
          </form>
          <p class="sp-gc-note">
            <strong>Aviso SmartScreen:</strong> Como o executável <code>.exe</code> é <em>não assinado</em> (versão Beta), o Windows pode exibir um aviso ao abrir pela primeira vez — clique em <em>Mais informações → Executar assim mesmo</em>.
          </p>
        </div>
      </div>
    `;
    document.body.appendChild(el);

    el.querySelector("#sp-gc-close").addEventListener("click", () => { el.hidden = true; });
    el.addEventListener("click", (e) => { if (e.target === el) el.hidden = true; });
    el.querySelector("#sp-gc-recheck").addEventListener("click", () => void checkDesktopApp());
    el.querySelector("#sp-gc-apk-info").addEventListener("click", () => {
      alert("O companion Android (.apk) controla o Gaming Charger do seu PC remotamente e está em preparação para a próxima build Beta. No momento, use o executável Windows (.exe) no PC!");
    });

    el.querySelector("#sp-gc-mc-form").addEventListener("submit", async (e) => {
      e.preventDefault();
      const fb = el.querySelector("#sp-gc-feedback");
      if (!gcOnline) {
        fb.textContent = "Abra o StreamPix-Gaming-Charger.exe no PC primeiro!";
        return;
      }
      fb.textContent = "Solicitando entrada da StreamPix AI...";
      try {
        const res = await fetch(`${GC_BASE}/api/minecraft/connect`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({
            host: el.querySelector("#sp-gc-host").value.trim(),
            port: Number(el.querySelector("#sp-gc-port").value) || 25565,
            version: el.querySelector("#sp-gc-version").value,
            username: "StreamPix_AI"
          })
        });
        const data = await res.json();
        fb.textContent = data.ok ? "StreamPix AI conectando ao servidor Minecraft!" : (data.error || "Erro ao conectar.");
      } catch {
        fb.textContent = "Não foi possível falar com o app PC (127.0.0.1:47891).";
      }
    });

    el.querySelector("#sp-gc-disconnect-btn").addEventListener("click", async () => {
      const fb = el.querySelector("#sp-gc-feedback");
      try {
        await fetch(`${GC_BASE}/api/minecraft/disconnect`, { method: "POST" });
        fb.textContent = "StreamPix AI desconectada.";
      } catch {
        fb.textContent = "App PC offline.";
      }
    });

    return el;
  }

  async function checkDesktopApp() {
    const el = document.getElementById("sp-gc-modal-backdrop");
    try {
      const res = await fetch(`${GC_BASE}/api/health`, { signal: AbortSignal.timeout(1800) });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        gcOnline = true;
        // Restaura/sincroniza conta do navegador automaticamente para o App PC
        if (!data.hasAccount) await syncAccountToDesktopApp();
        if (el) {
          el.querySelector("#sp-gc-status-banner").classList.add("is-online");
          el.querySelector("#sp-gc-status-title").textContent = "✓ Gaming Charger conectado no seu PC!";
          el.querySelector("#sp-gc-status-sub").textContent = `Bot: ${data.botDisplayName || "StreamPix AI"} (${data.botStatus || "pronto"}) • Sessão sincronizada.`;
          el.querySelector("#sp-gc-open-desktop").style.display = "inline-flex";
        }
        return true;
      }
    } catch {}
    gcOnline = false;
    if (el) {
      el.querySelector("#sp-gc-status-banner").classList.remove("is-online");
      el.querySelector("#sp-gc-status-title").textContent = "App Desktop não detectado no PC";
      el.querySelector("#sp-gc-status-sub").innerHTML = "Execute o <code>StreamPix-Gaming-Charger.exe</code> no seu computador para liberar o controle pela Web.";
      el.querySelector("#sp-gc-open-desktop").style.display = "none";
    }
    return false;
  }

  function openGamingChargerModal() {
    const el = ensureModal();
    el.hidden = false;
    void checkDesktopApp();
  }

  /* =====================================================================
     INTEGRAÇÃO COM O MODO CALL DE VOZ DO SITE STREAMPIX
     Ao entrar no modo Call, exibe container para ir call com a IA do Minecraft!
  ===================================================================== */
  let voiceRec = null;
  let voiceCallRunning = false;

  function speakVoiceReply(text) {
    try {
      if (!window.speechSynthesis || !text) return;
      window.speechSynthesis.cancel();
      const u = new SpeechSynthesisUtterance(String(text));
      u.lang = "pt-BR";
      u.rate = 1.12;
      window.speechSynthesis.speak(u);
    } catch {}
  }

  function ensureCallModeDock() {
    injectStyles();
    let dock = document.getElementById("sp-gc-call-dock");
    if (dock) return dock;

    dock = document.createElement("aside");
    dock.id = "sp-gc-call-dock";
    dock.className = "sp-gc-call-dock";
    dock.hidden = true;
    dock.innerHTML = `
      <div class="sp-gc-call-head">
        <strong><i class="fa-solid fa-gamepad"></i> Call Minecraft IA</strong>
        <span class="sp-gc-call-pill off" id="sp-gc-call-status">Verificando PC...</span>
      </div>
      <div class="sp-gc-call-log" id="sp-gc-call-log">Fale comandos ao vivo para a StreamPix AI no Minecraft (ex: "para", "joga bedwars", "faz uma escada", "atira de arco").</div>
      <div class="sp-gc-call-actions">
        <button type="button" class="sp-gc-call-btn active" id="sp-gc-voice-toggle">🎙️ Ir Call com a IA</button>
        <button type="button" class="sp-gc-call-btn stop" data-gc-quick="stop">■ PARAR</button>
        <button type="button" class="sp-gc-call-btn" data-gc-quick="bedwars">🛏️ BedWars</button>
        <button type="button" class="sp-gc-call-btn" data-gc-quick="stairs">🪜 Escada</button>
        <button type="button" class="sp-gc-call-btn" data-gc-quick="bow">🏹 Arco</button>
      </div>
    `;
    document.body.appendChild(dock);

    const logEl = dock.querySelector("#sp-gc-call-log");
    const toggleBtn = dock.querySelector("#sp-gc-voice-toggle");

    async function sendVoiceTranscript(transcript) {
      logEl.textContent = `🎙️ Você: "${transcript}" — enviando para a IA...`;
      try {
        const res = await fetch(`${GC_BASE}/api/minecraft/voice`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ transcript }),
          signal: AbortSignal.timeout(9000)
        });
        const data = await res.json();
        const reply = data.reply || data.error || "Executado!";
        logEl.textContent = `🤖 StreamPix AI: ${reply}`;
        speakVoiceReply(reply);
      } catch {
        logEl.textContent = "App Gaming Charger offline no PC (127.0.0.1:47891).";
      }
    }

    function stopVoiceCall() {
      voiceCallRunning = false;
      try { voiceRec?.stop(); } catch {}
      toggleBtn.textContent = "🎙️ Ir Call com a IA";
      toggleBtn.classList.add("active");
    }

    toggleBtn.addEventListener("click", () => {
      if (voiceCallRunning) {
        stopVoiceCall();
        logEl.textContent = "Call de voz com a IA pausada.";
        return;
      }
      const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
      if (!SR) {
        logEl.textContent = "Seu navegador não suporta reconhecimento de voz (use Chrome ou Edge).";
        return;
      }
      voiceCallRunning = true;
      toggleBtn.textContent = "🔴 Encerrar Call IA";
      toggleBtn.classList.remove("active");
      logEl.textContent = "🎙️ Ouvindo em tempo real... fale qualquer comando!";

      voiceRec = new SR();
      voiceRec.lang = "pt-BR";
      voiceRec.continuous = true;
      voiceRec.interimResults = false;
      voiceRec.onresult = (ev) => {
        const last = ev.results[ev.results.length - 1];
        if (last?.isFinal && last[0]?.transcript) {
          void sendVoiceTranscript(last[0].transcript.trim());
        }
      };
      voiceRec.onerror = () => {};
      voiceRec.onend = () => {
        if (voiceCallRunning) {
          try { voiceRec.start(); } catch {}
        }
      };
      try { voiceRec.start(); } catch {}
    });

    dock.querySelectorAll("[data-gc-quick]").forEach((btn) => {
      btn.addEventListener("click", async () => {
        const q = btn.dataset.gcQuick;
        const payload = q === "stairs" ? { action: "build", structure: "escada" }
          : q === "bow" ? { action: "shoot_bow" }
          : { action: q };
        try {
          await fetch(`${GC_BASE}/api/minecraft/action`, {
            method: "POST",
            headers: { "content-type": "application/json" },
            body: JSON.stringify(payload)
          });
          logEl.textContent = `⚡ Comando "${q}" enviado para a StreamPix AI!`;
        } catch {
          logEl.textContent = "Abra o Gaming Charger no PC primeiro.";
        }
      });
    });

    return dock;
  }

  async function syncCallModeVisibility() {
    const overlay = document.getElementById("sp-call-ai-overlay");
    const isCallOpen = Boolean(overlay && !overlay.hidden && document.body.classList.contains("sp-call-ai-open"));
    const dock = ensureCallModeDock();
    dock.hidden = !isCallOpen;
    if (isCallOpen) {
      const ok = await checkDesktopApp();
      const pill = dock.querySelector("#sp-gc-call-status");
      if (pill) {
        pill.textContent = ok ? "● PC Conectado" : "PC Offline";
        pill.classList.toggle("off", !ok);
      }
    }
  }

  function boot() {
    injectStyles();
    const navBtn = document.getElementById("nav-gaming-charger");
    if (navBtn) {
      navBtn.addEventListener("click", (e) => {
        e.preventDefault();
        openGamingChargerModal();
      });
    }

    // Escuta abertura/fechamento do Modo Call do StreamPix Web
    window.addEventListener("streampix:call-ai-state", () => void syncCallModeVisibility());
    const bodyObs = new MutationObserver(() => void syncCallModeVisibility());
    bodyObs.observe(document.body, { attributes: true, attributeFilter: ["class"] });

    // Se aberto com ?gc_sync=1 a partir do app Desktop, sincroniza conta imediatamente
    if (new URLSearchParams(location.search).get("gc_sync") === "1") {
      setTimeout(async () => {
        const ok = await syncAccountToDesktopApp();
        if (ok) openGamingChargerModal();
      }, 900);
    } else {
      // Sincronização silenciosa em segundo plano se o app PC já estiver aberto
      setTimeout(() => void checkDesktopApp(), 2200);
    }

    if (!gcStatusTimer) {
      gcStatusTimer = setInterval(() => {
        const el = document.getElementById("sp-gc-modal-backdrop");
        if (el && !el.hidden) void checkDesktopApp();
      }, 4500);
    }
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
