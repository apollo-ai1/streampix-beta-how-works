// StreamPix AI Autonomy: Auto Gaming Mode, Auto J.A.R.V.I.S. Persona & Proactive Contextual Insights
(function () {
  const GAMING_KEY = "streampix-ai-gaming-mode-v1";
  const ACTIVE_CHAR_KEY = "streampix-ai-action-active-char-v1";

  const JARVIS_CHAR = {
    id: "preset-jarvis",
    name: "J.A.R.V.I.S.",
    creatorHandle: "@streampix",
    inspiration: "J.A.R.V.I.S. (Homem de Ferro)",
    personality: "Sério, analítico, extremamente eficiente, pouco emotivo, pronto para automações, telemetria e comandos diretos.",
    speechStyle: "Formal, conciso, calmo, objetivo e sem exageros emocionais.",
    allowSwear: false,
    visibility: "public",
    defaultEmotion: "neutro",
    voiceId: "alex"
  };

  const SECTION_INSIGHTS = {
    "alertas": {
      title: "Insights de Alertas",
      offer: "Posso analisar seus alertas e sugerir melhorias de engajamento e voz para sua live?",
      prompt: "Busque insights práticos sobre meus alertas de doação, horários de pico e como aumentar o engajamento da live com voz IA."
    },
    "carteira": {
      title: "Insights da Carteira",
      offer: "Quer que eu busque insights sobre seu saldo, taxas PIX e metas de receita?",
      prompt: "Analise minha carteira e gere insights práticos sobre ganhos, economia com StreamPix Pay e otimização de saques PIX."
    },
    "extrato": {
      title: "Insights do Extrato",
      offer: "Posso gerar um resumo analítico das suas entradas e tendências de apoio?",
      prompt: "Busque insights do meu extrato de doações, identificando padrões de valor médio e oportunidades para crescer minhas receitas."
    },
    "sacar dinheiro": {
      title: "Insights de Saque",
      offer: "Quer recomendações rápidas para organizar seus saques PIX com eficiência?",
      prompt: "Me dê insights objetivos sobre gestão de saques PIX e planejamento financeiro para criadores de conteúdo."
    },
    "widgets obs": {
      title: "Insights de Widgets OBS",
      offer: "Posso sugerir posicionamento ideal de QR Code e alertas para converter mais doações?",
      prompt: "Busque insights de conversão para meus Widgets OBS (QR Code, Alertas e Anúncio Dinâmico) para aumentar os apoios na transmissão."
    },
    "tela de doações": {
      title: "Insights da Tela de Doações",
      offer: "Quer insights sobre valores mínimos, promoção 50% OFF e visual da sua página de doações?",
      prompt: "Analise minha Tela de Doações e gere insights sobre precificação de texto, áudio, promoção 50% OFF e identidade visual para converter mais apoiadores."
    },
    "meu perfil": {
      title: "Insights do Perfil & Canais",
      offer: "Posso analisar seu perfil e canais conectados para buscar insights de crescimento?",
      prompt: "Busque insights de otimização para meu perfil público e canais conectados no StreamPix para atrair mais apoiadores."
    },
    "mensagens": {
      title: "Insights da Comunidade",
      offer: "Quer insights sobre o engajamento e mensagens da sua comunidade?",
      prompt: "Gere insights sobre as mensagens recebidas da minha comunidade e ideias de resposta para fidelizar apoiadores."
    }
  };

  let gamingMode = false;
  try { gamingMode = localStorage.getItem(GAMING_KEY) === "1"; } catch {}
  let lastInsightSection = "";
  let insightHideTimer = null;

  function injectStyles() {
    if (document.getElementById("sp-ai-autonomy-style")) return;
    const style = document.createElement("style");
    style.id = "sp-ai-autonomy-style";
    style.textContent = `
      body.sp-gaming-mode-active .sp-call-emotion-wave { opacity: 0.45 !important; animation-duration: 24s !important; }
      .sp-ai-mode-hud {
        position: fixed; top: 68px; right: 20px; z-index: 9940;
        display: flex; align-items: center; gap: 7px; flex-wrap: wrap;
        pointer-events: none;
      }
      .sp-ai-mode-badge {
        pointer-events: auto;
        display: inline-flex; align-items: center; gap: 6px;
        height: 28px; padding: 0 11px; border-radius: 999px;
        font: 750 11px/1 Inter, system-ui, sans-serif;
        backdrop-filter: blur(12px); -webkit-backdrop-filter: blur(12px);
        cursor: pointer; transition: transform 140ms ease, opacity 140ms ease;
      }
      .sp-ai-mode-badge:hover { transform: translateY(-1px); }
      .sp-ai-mode-badge.is-gaming {
        background: rgba(16, 185, 129, 0.2); border: 1px solid rgba(52, 211, 153, 0.5); color: #a7f3d0;
      }
      .sp-ai-mode-badge.is-jarvis {
        background: rgba(14, 165, 233, 0.2); border: 1px solid rgba(56, 189, 248, 0.5); color: #bae6fd;
      }
      .sp-ai-insight-pill {
        position: fixed; right: 20px; bottom: 86px; z-index: 9935;
        width: min(370px, calc(100vw - 28px));
        padding: 12px 14px; border-radius: 15px;
        border: 1px solid rgba(56, 189, 248, 0.34);
        background: linear-gradient(180deg, rgba(10, 18, 32, 0.96), rgba(6, 11, 22, 0.98));
        box-shadow: 0 18px 46px rgba(0, 0, 0, 0.52);
        color: #f1f5f9; font-family: Inter, system-ui, sans-serif;
        display: grid; gap: 9px;
        animation: spInsightIn 220ms cubic-bezier(.2,.8,.2,1);
      }
      .sp-ai-insight-pill[hidden] { display: none !important; }
      @keyframes spInsightIn { from { opacity: 0; transform: translateY(10px) scale(0.98); } to { opacity: 1; transform: translateY(0) scale(1); } }
      .sp-ai-insight-head { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
      .sp-ai-insight-kicker {
        font-size: 10.5px; font-weight: 800; letter-spacing: 0.05em; text-transform: uppercase;
        color: #67e8f9; display: inline-flex; align-items: center; gap: 6px;
      }
      .sp-ai-insight-close {
        width: 24px; height: 24px; border-radius: 50%; border: 0;
        background: rgba(255, 255, 255, 0.08); color: #94a3b8; cursor: pointer;
        display: grid; place-items: center; font-size: 12px;
      }
      .sp-ai-insight-text { margin: 0; font-size: 12.5px; line-height: 1.42; color: #cbd5e1; }
      .sp-ai-insight-actions { display: flex; align-items: center; justify-content: flex-end; gap: 8px; }
      .sp-ai-insight-btn {
        height: 32px; padding: 0 13px; border-radius: 9px; border: 0;
        background: linear-gradient(135deg, #14d3e0, #10b981); color: #031518;
        font: 800 12px/1 Inter, sans-serif; cursor: pointer;
        display: inline-flex; align-items: center; gap: 6px;
      }
      @media (max-width: 760px) {
        .sp-ai-insight-pill { bottom: 96px; right: 14px; }
      }
    `;
    document.head.appendChild(style);
  }

  function isJarvisActive() {
    if (window.StreamPixCallAI?.activeCharacter?.id === "preset-jarvis") return true;
    try { return localStorage.getItem(ACTIVE_CHAR_KEY) === "preset-jarvis"; } catch { return false; }
  }

  function renderModeHud() {
    injectStyles();
    let hud = document.getElementById("sp-ai-mode-hud");
    if (!hud) {
      hud = document.createElement("div");
      hud.id = "sp-ai-mode-hud";
      hud.className = "sp-ai-mode-hud";
      document.body.appendChild(hud);
    }
    const items = [];
    if (gamingMode) {
      items.push(`<button type="button" class="sp-ai-mode-badge is-gaming" id="sp-hud-gaming-pill" title="Clique para desativar Gaming Mode"><i class="fa-solid fa-gamepad"></i> Gaming Mode · ON</button>`);
    }
    if (isJarvisActive()) {
      items.push(`<button type="button" class="sp-ai-mode-badge is-jarvis" id="sp-hud-jarvis-pill" title="Clique para voltar ao modo padrão"><i class="fa-solid fa-microchip"></i> J.A.R.V.I.S. · Automações</button>`);
    }
    hud.innerHTML = items.join("");
    hud.querySelector("#sp-hud-gaming-pill")?.addEventListener("click", () => setGamingMode(false));
    hud.querySelector("#sp-hud-jarvis-pill")?.addEventListener("click", () => deactivateJarvis());
  }

  function setGamingMode(enabled) {
    gamingMode = Boolean(enabled);
    try { localStorage.setItem(GAMING_KEY, gamingMode ? "1" : "0"); } catch {}
    document.body.classList.toggle("sp-gaming-mode-active", gamingMode);
    renderModeHud();
    window.dispatchEvent(new CustomEvent("streampix:ai-gaming-mode", { detail: { active: gamingMode } }));
    return gamingMode;
  }

  function activateJarvis() {
    try { localStorage.setItem(ACTIVE_CHAR_KEY, "preset-jarvis"); } catch {}
    try { localStorage.setItem("streampix-call-voice-v1", "alex"); } catch {}
    if (window.StreamPixCallAI) {
      window.StreamPixCallAI.activeCharacter = { ...JARVIS_CHAR };
      window.StreamPixCallAI.voiceId = "alex";
      window.StreamPixCallAI.setEmotionWave?.("neutro");
      if (window.StreamPixCallAI.brandTitleEl) {
        window.StreamPixCallAI.brandTitleEl.textContent = "J.A.R.V.I.S. · Automações";
      }
    }
    renderModeHud();
    window.dispatchEvent(new CustomEvent("streampix:ai-jarvis-mode", { detail: { active: true } }));
    return true;
  }

  function deactivateJarvis() {
    try { localStorage.removeItem(ACTIVE_CHAR_KEY); } catch {}
    if (window.StreamPixCallAI) {
      window.StreamPixCallAI.activeCharacter = null;
      if (window.StreamPixCallAI.brandTitleEl) {
        window.StreamPixCallAI.brandTitleEl.textContent = "StreamPix Call AI";
      }
    }
    renderModeHud();
    window.dispatchEvent(new CustomEvent("streampix:ai-jarvis-mode", { detail: { active: false } }));
    return false;
  }

  function detectAutoModes(text = "") {
    const s = String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const changed = { gamingActivated: false, gamingDeactivated: false, jarvisActivated: false, jarvisDeactivated: false };

    if (/\b(desativar|sair do|desligar)\s+(o\s+)?(modo\s+gamer|gaming\s+mode)\b/.test(s)) {
      if (gamingMode) { setGamingMode(false); changed.gamingDeactivated = true; }
    } else if (/\b(gaming\s+mode|modo\s+gamer|vou\s+jogar|to\s+jogando|estou\s+jogando|abrir\s+live\s+jogando|valorant|cs2|csgo|fortnite|warzone|minecraft|league\s+of\s+legends|lolzinho|gta\s+rp|free\s+fire|apex\s+legends|overwatch|rankeada)\b/.test(s)) {
      if (!gamingMode) { setGamingMode(true); changed.gamingActivated = true; }
    }

    if (/\b(desativar|sair do|desligar)\s+(o\s+)?(modo\s+)?j\.?a\.?r\.?v\.?i\.?s\.?\b/.test(s)) {
      if (isJarvisActive()) { deactivateJarvis(); changed.jarvisDeactivated = true; }
    } else if (/\b(j\.?a\.?r\.?v\.?i\.?s\.?|modo\s+jarvis|ativa(?:r)?\s+(?:o\s+)?jarvis|fala\s+igual\s+(?:o\s+)?jarvis)\b/.test(s)) {
      if (!isJarvisActive()) { activateJarvis(); changed.jarvisActivated = true; }
    }

    return changed;
  }

  function getPromptDirectives() {
    const parts = [
      "AUTOMAÇÕES E PROATIVIDADE: você está sempre pronta para automações (navegar no painel, configurar perfil/tela de doações, testar alertas, abrir monitor de live e buscar insights objetivos)."
    ];
    if (isJarvisActive()) {
      parts.unshift(
        "PERSONA J.A.R.V.I.S. ATIVA: assuma integralmente a postura de J.A.R.V.I.S. — seja séria, calma, formal, analítica e pouco emotiva. Evite gírias, emojis excessivos ou exclamações dramáticas. Trate o usuário com respeito técnico (ex.: 'Senhor' ou pelo nome), forneça diagnósticos precisos e execute ou proponha automações de forma direta."
      );
    }
    if (gamingMode) {
      parts.unshift(
        "GAMING MODE ATIVO: o usuário está jogando ou em transmissão gamer. Seja ultra-concisa, tática, sem distrações, priorize respostas curtas em voz/texto e automações rápidas em 1 passo."
      );
    }
    return parts.join(" ");
  }

  const INSIGHTS_DISMISSED_KEY = "streampix-ai-insights-dismissed-v1";

  function offerInsightForSection() {
    // Removido: popup automático de insights desativado para manter a interface limpa.
    const existing = document.getElementById("sp-ai-insight-pill");
    if (existing) existing.remove();
    return;
  }

  function _legacyOfferInsightDisabled(sectionLabel = "") {
    if (
      document.documentElement.classList.contains("sp-gate-locked") ||
      document.documentElement.classList.contains("sp-landing-active") ||
      document.body.classList.contains("sp-landing-active")
    ) return;
    try {
      if (localStorage.getItem(INSIGHTS_DISMISSED_KEY) === "1") return;
    } catch {}
    const key = String(sectionLabel || "").trim().toLowerCase();
    const cfg = SECTION_INSIGHTS[key];
    if (!cfg || key === lastInsightSection) return;
    lastInsightSection = key;

    injectStyles();
    let pill = document.getElementById("sp-ai-insight-pill");
    if (!pill) {
      pill = document.createElement("aside");
      pill.id = "sp-ai-insight-pill";
      pill.className = "sp-ai-insight-pill";
      pill.setAttribute("role", "status");
      document.body.appendChild(pill);
    }

    const personaName = isJarvisActive() ? "J.A.R.V.I.S." : "StreamPix IA";
    pill.innerHTML = `
      <div class="sp-ai-insight-head">
        <span class="sp-ai-insight-kicker"><i class="fa-solid fa-sparkles fa-wand-magic-sparkles" aria-hidden="true"></i> ${personaName} · ${cfg.title}</span>
        <button type="button" class="sp-ai-insight-close" id="sp-ai-insight-close" aria-label="Fechar sugestão"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <p class="sp-ai-insight-text">${cfg.offer}</p>
      <div class="sp-ai-insight-actions">
        <button type="button" class="sp-ai-insight-close" id="sp-ai-insight-mute" style="width:auto;padding:0 10px;border-radius:8px;font-size:11px;" title="Não mostrar sugestões automáticas">Não mostrar</button>
        <button type="button" class="sp-ai-insight-btn" id="sp-ai-insight-run"><i class="fa-solid fa-chart-line"></i> Buscar insights</button>
      </div>
    `;
    pill.hidden = false;

    clearTimeout(insightHideTimer);
    insightHideTimer = setTimeout(() => { if (pill) pill.hidden = true; }, 9000);

    pill.querySelector("#sp-ai-insight-close")?.addEventListener("click", (e) => {
      e.stopPropagation();
      clearTimeout(insightHideTimer);
      pill.hidden = true;
    });

    pill.querySelector("#sp-ai-insight-mute")?.addEventListener("click", (e) => {
      e.stopPropagation();
      clearTimeout(insightHideTimer);
      try { localStorage.setItem(INSIGHTS_DISMISSED_KEY, "1"); } catch {}
      pill.hidden = true;
    });

    pill.querySelector("#sp-ai-insight-run")?.addEventListener("click", (e) => {
      e.stopPropagation();
      clearTimeout(insightHideTimer);
      pill.hidden = true;
      const input = document.querySelector("#mobile-chat-input");
      const openBtn = document.querySelector("#nav-ai-assistant");
      if (!document.body.classList.contains("mobile-chat-open")) openBtn?.click();
      setTimeout(() => {
        if (input) {
          input.value = cfg.prompt;
          input.dispatchEvent(new Event("input", { bubbles: true }));
          document.querySelector("#mobile-chat-send")?.click();
        }
      }, 180);
    });
  }

  window.StreamPixAiModes = {
    isGamingMode: () => gamingMode,
    setGamingMode,
    isJarvisActive,
    activateJarvis,
    deactivateJarvis,
    detectAutoModes,
    getPromptDirectives,
    offerInsightForSection
  };

  function boot() {
    document.body.classList.toggle("sp-gaming-mode-active", gamingMode);
    renderModeHud();
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", boot);
  } else {
    boot();
  }
})();
