// ============================================================================
// StreamPix — AI Video Studio no Chat (34 Modelos Kie.AI + Autorização + Fallback)
// ============================================================================
(function () {
  "use strict";

  // Catálogo oficial com todos os 34 modelos e preços exatos
  const VIDEO_MODELS = [
    { id: "kling-4-5-preview", name: "Kling 4.5 Preview", price: "US$ 0,059/s", category: "Kling", provider: "market", slugs: ["kling-4.5/text-to-video", "kling/v4-5-text-to-video", "kling-3.0/video"] },
    { id: "happywan", name: "HappyWan", price: "US$ 0,31 / 1M tokens*", category: "Wan", provider: "market", slugs: ["happywan/text-to-video", "wan/2-6-text-to-video"] },
    { id: "muse-video-2-0", name: "Muse Video 2.0", price: "US$ 0,03/s", category: "Outros", provider: "market", slugs: ["muse/video-2-0", "muse-video/2-0-text-to-video"] },
    { id: "google-veo-3-1", name: "Google Veo 3.1", price: "A partir de US$ 0,025/vídeo", category: "Veo & Gemini", provider: "veo", recommended: true, slugs: ["veo3_fast", "veo3", "google/veo-3.1"] },
    { id: "wan-3-0-video", name: "Wan 3.0 Video", price: "US$ 0,04/s", category: "Wan", provider: "market", slugs: ["wan/3-0-text-to-video", "wan-3.0/video"] },
    { id: "magi-2-5", name: "MAGI-2.5", price: "Em breve", category: "Outros", provider: "market", soon: true, slugs: [] },
    { id: "pixverse-v7", name: "PixVerse V7", price: "US$ 0,036/s", category: "PixVerse", provider: "market", slugs: ["pixverse/v7-text-to-video", "pixverse-v7/text-to-video"] },
    { id: "magi-2", name: "MAGI-2", price: "US$ 0,088/s", category: "Outros", provider: "market", slugs: ["magi/2-text-to-video", "magi-2/text-to-video"] },
    { id: "ltx-2-5", name: "LTX 2.5", price: "US$ 0,054/s", category: "Outros", provider: "market", slugs: ["ltx/2-5-text-to-video", "ltx-2.5/text-to-video"] },
    { id: "gemini-omni-1-2-flash", name: "Gemini Omni 1.2 Flash", price: "US$ 0,02/s", category: "Veo & Gemini", provider: "market", slugs: ["gemini-omni/1-2-flash-video", "google/gemini-omni-1.2-flash"] },
    { id: "kling-4-0-flash", name: "Kling 4.0 Flash", price: "US$ 0,0565/s", category: "Kling", provider: "market", slugs: ["kling-4.0/flash-text-to-video", "kling/v4-0-flash"] },
    { id: "pixverse-v6-max", name: "PixVerse V6 Max", price: "US$ 0,024/s", category: "PixVerse", provider: "market", slugs: ["pixverse/v6-max-text-to-video", "pixverse-v6/max"] },
    { id: "kling-4-0", name: "Kling 4.0", price: "US$ 0,295 / 1M tokens*", category: "Kling", provider: "market", slugs: ["kling-4.0/text-to-video", "kling/v4-0-text-to-video"] },
    { id: "gemini-omni-1-1-flash", name: "Gemini Omni 1.1 Flash", price: "US$ 0,02/s", category: "Veo & Gemini", provider: "market", slugs: ["gemini-omni/1-1-flash-video", "google/gemini-omni-1.1-flash"] },
    { id: "wan-3-0-video-prime", name: "Wan 3.0 Video Prime", price: "US$ 0,0612/s", category: "Wan", provider: "market", slugs: ["wan/3-0-prime-text-to-video", "wan-3.0/prime"] },
    { id: "kling-o3", name: "Kling O3", price: "US$ 0,0755/s", category: "Kling", provider: "market", slugs: ["kling/o3-text-to-video", "kling-o3/video"] },
    { id: "minimax-h3-hailuo-03", name: "MiniMax H3 (Hailuo-03)", price: "A partir de US$ 0,02/imagem", category: "Hailuo", provider: "market", slugs: ["hailuo/03-text-to-video", "minimax/hailuo-03"] },
    { id: "pixverse-v6", name: "PixVerse V6", price: "US$ 0,02/s", category: "PixVerse", provider: "market", slugs: ["pixverse/v6-text-to-video", "pixverse/v5-text-to-video"] },
    { id: "happyhorse-1-1", name: "HappyHorse-1.1", price: "US$ 0,1125/s", category: "Outros", provider: "market", slugs: ["happyhorse/1-1-text-to-video", "happyhorse-1.1/video"] },
    { id: "kling-3-0-turbo", name: "Kling 3.0 Turbo", price: "US$ 0,101/s", category: "Kling", provider: "market", slugs: ["kling/v3-0-turbo-text-to-video", "kling-3.0/turbo"] },
    { id: "gemini-omni", name: "Gemini Omni", price: "US$ 0,045/s", category: "Veo & Gemini", provider: "market", slugs: ["gemini-omni/text-to-video", "google/gemini-omni"] },
    { id: "happyhorse-1-0", name: "HappyHorse-1.0", price: "US$ 0,14/s", category: "Outros", provider: "market", slugs: ["happyhorse/1-0-text-to-video", "happyhorse-1.0/video"] },
    { id: "wan-2-7-video", name: "Wan 2.7 Video", price: "US$ 0,08/s", category: "Wan", provider: "market", slugs: ["wan/2-7-text-to-video", "wan-2.7/video"] },
    { id: "kling-3-0", name: "Kling 3.0", price: "US$ 0,0755/s", category: "Kling", provider: "market", slugs: ["kling-3.0/video", "kling/v3-0-text-to-video"] },
    { id: "wan-2-6", name: "Wan 2.6", price: "US$ 0,35/vídeo", category: "Wan", provider: "market", recommended: true, slugs: ["wan/2-6-text-to-video", "wan/2-2-a14b-text-to-video-turbo"] },
    { id: "kling-2-6", name: "Kling 2.6", price: "US$ 0,315/vídeo", category: "Kling", provider: "market", recommended: true, slugs: ["kling-2.6/text-to-video", "kling/v2-6-text-to-video"] },
    { id: "grok-imagine", name: "Grok Imagine", price: "US$ 0,012/s", category: "Outros", provider: "market", recommended: true, slugs: ["grok-imagine/text-to-video"] },
    { id: "hailuo-2-3", name: "Hailuo 2.3", price: "US$ 0,15/vídeo", category: "Hailuo", provider: "market", recommended: true, slugs: ["hailuo/2-3-image-to-video-standard", "hailuo/02-text-to-video-standard"] },
    { id: "google-veo-3", name: "Google Veo 3", price: "Consultar preço", category: "Veo & Gemini", provider: "veo", slugs: ["veo3", "veo3_fast"] },
    { id: "kling-2-5-turbo", name: "Kling 2.5 Turbo", price: "US$ 0,315/vídeo", category: "Kling", provider: "market", slugs: ["kling/v2-5-turbo-text-to-video-pro", "kling/v2-5-turbo-image-to-video-pro"] },
    { id: "wan-2-5", name: "Wan 2.5", price: "US$ 0,30/vídeo", category: "Wan", provider: "market", slugs: ["wan/2-5-text-to-video", "wan/2-2-a14b-text-to-video-turbo"] },
    { id: "hailuo-02", name: "Hailuo 02", price: "US$ 0,06/vídeo", category: "Hailuo", provider: "market", slugs: ["hailuo/02-text-to-video-standard", "hailuo/02-text-to-video-pro"] },
    { id: "kling-v2-1", name: "Kling V2.1", price: "US$ 0,2525/vídeo", category: "Kling", provider: "market", slugs: ["kling/v2-1-master-text-to-video", "kling/v2-1-pro"] },
    { id: "wan-v2-2-a14b", name: "Wan V2.2 A14B", price: "US$ 0,04/s", category: "Wan", provider: "market", slugs: ["wan/2-2-a14b-text-to-video-turbo", "wan/2-2-a14b-text-to-video"] }
  ];

  const CATEGORIES = ["Todos", "Kling", "Wan", "Veo & Gemini", "PixVerse", "Hailuo", "Outros"];

  // Auto-autorização por chatId ("Sim e não perguntar neste chat novamente")
  const autoApprovedChats = new Set();
  // Último molde ativo por chatId para a IA poder ajustar via conversa ou tratar recusa
  const activeDraftByChat = new Map();

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function detectVideoIntent(text) {
    const raw = String(text || "").trim();
    if (!raw) return null;
    const t = raw.toLowerCase();
    // Evita conflito com downloader de YouTube
    if (/youtube\.com|youtu\.be|baixar\s+v[ií]deo|download\s+de\s+v[ií]deo/i.test(t)) return null;

    const wantsVideo =
      /\b(gera|gere|gerar|cria|crie|criar|faz|fa[çc]a|fazer|produz|produza|renderiza|renderizar)\b[\s\S]{0,40}\b(v[ií]deo|v[ií]deos|clipe|anima[çc][ãa]o|shorts|reels|cena)\b/i.test(t) ||
      /\b(v[ií]deo|v[ií]deos)\b[\s\S]{0,30}\b(com\s+ia|por\s+ia|usando\s+(?:kling|veo|wan|pixverse|hailuo|grok|magi|ltx|muse|gemini|happy))/i.test(t);

    if (!wantsVideo) return null;

    // Extrai configurações inteligentes automaticamente da fala do usuário
    let count = 1;
    const countMatch = t.match(/\b([1-4])\s*(?:v[ií]deos?|varia[çc][õo]es|op[çc][õo]es|vers[õo]es)\b/i);
    if (countMatch) count = Math.max(1, Math.min(4, Number(countMatch[1]) || 1));

    let duration = 5;
    const durMatch = t.match(/\b(3|4|5|6|8|10)\s*(?:s|seg|segundos?)\b/i);
    if (durMatch) duration = Number(durMatch[1]) || 5;

    let aspectRatio = "16:9";
    if (/\b(9:16|vertical|shorts|reels|tiktok|em\s*p[ée])\b/i.test(t)) aspectRatio = "9:16";
    else if (/\b(1:1|quadrado)\b/i.test(t)) aspectRatio = "1:1";

    let resolution = /\b(1080p|full\s*hd|4k|alta\s*qualidade)\b/i.test(t) ? "1080p" : "720p";

    // Detecta se o usuário já mencionou um modelo específico
    let matchedModel = null;
    for (const m of VIDEO_MODELS) {
      const normName = m.name.toLowerCase();
      if (t.includes(normName)) {
        matchedModel = m;
        break;
      }
    }

    // Limpa o prompt mantendo a essência criativa
    const cleanPrompt = raw
      .replace(/^(?:por\s+favor,?\s*)?(?:gera|gere|gerar|cria|crie|criar|faz|fa[çc]a|fazer)\s+(?:pra\s+mim\s+)?(?:um|uma|[1-4])?\s*(?:v[ií]deos?|clipe|cena)\s*(?:de|sobre|mostrando|com)?\s*/i, "")
      .trim() || raw;

    return {
      prompt: cleanPrompt,
      count,
      duration,
      aspectRatio,
      resolution,
      matchedModel
    };
  }

  function getSuggestedFallbacks(failedModelId, limit = 4) {
    const reliableOrder = ["grok-imagine", "google-veo-3-1", "wan-2-6", "kling-2-6", "hailuo-2-3", "pixverse-v6", "wan-v2-2-a14b"];
    const out = [];
    for (const id of reliableOrder) {
      if (id === failedModelId) continue;
      const m = VIDEO_MODELS.find((x) => x.id === id && !x.soon);
      if (m) out.push(m);
      if (out.length >= limit) break;
    }
    return out;
  }

  function mountVideoStudioCard(container, options = {}) {
    const chatId = String(options.chatId || "default");
    const callbacks = {
      onAssistantMessage: typeof options.onAssistantMessage === "function" ? options.onAssistantMessage : () => {},
      onScrollBottom: typeof options.onScrollBottom === "function" ? options.onScrollBottom : () => {}
    };

    const state = {
      chatId,
      selectedModel: options.matchedModel && !options.matchedModel.soon ? options.matchedModel : null,
      prompt: options.prompt || "",
      count: options.count || 1,
      duration: options.duration || 5,
      aspectRatio: options.aspectRatio || "16:9",
      resolution: options.resolution || "720p",
      imageUrl: options.imageUrl || "",
      category: "Todos",
      search: "",
      status: "choosing", // choosing | awaiting_auth | running | done | denied
      deniedCount: 0,
      jobs: []
    };

    const card = document.createElement("div");
    card.className = "sp-vid-card";
    container.appendChild(card);

    function render() {
      const filteredModels = VIDEO_MODELS.filter((m) => {
        if (state.category !== "Todos" && m.category !== state.category) return false;
        if (state.search && !m.name.toLowerCase().includes(state.search.toLowerCase())) return false;
        return true;
      });

      const modelLabel = state.selectedModel ? state.selectedModel.name : "Escolha um modelo acima";
      const canShowAuth = Boolean(state.selectedModel) && state.status !== "running" && state.status !== "done";
      const isAutoApproved = autoApprovedChats.has(state.chatId);

      card.innerHTML = `
        <div class="sp-vid-head">
          <div class="sp-vid-title-wrap">
            <span class="sp-vid-icon"><i class="fa-solid fa-clapperboard" aria-hidden="true"></i></span>
            <div>
              <h4>Molde de Geração de Vídeo IA</h4>
              <small>${state.selectedModel ? `Modelo selecionado: ${escapeHtml(state.selectedModel.name)} (${escapeHtml(state.selectedModel.price)})` : "1º passo: selecione o modelo de vídeo desejado"}</small>
            </div>
          </div>
          <span class="sp-vid-badge">${VIDEO_MODELS.length} modelos · Kie.AI</span>
        </div>

        <div class="sp-vid-filter-bar">
          <input type="text" class="sp-vid-search" id="sp-vid-search" placeholder="Buscar modelo (ex: Kling, Veo 3.1, Wan, Grok, PixVerse, Hailuo...)" value="${escapeHtml(state.search)}" />
          <div class="sp-vid-cats">
            ${CATEGORIES.map((c) => `<button type="button" class="sp-vid-cat-btn ${state.category === c ? "is-active" : ""}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}
          </div>
        </div>

        <div class="sp-vid-models-grid" id="sp-vid-models-grid">
          ${filteredModels.map((m) => {
            const selected = state.selectedModel?.id === m.id;
            return `
              <button type="button" class="sp-vid-model-item ${selected ? "is-selected" : ""} ${m.soon ? "is-soon" : ""}" data-model-id="${escapeHtml(m.id)}" ${m.soon ? "disabled" : ""}>
                <div class="sp-vid-model-top">
                  <span class="sp-vid-model-name">${escapeHtml(m.name)}</span>
                  ${m.recommended ? `<span class="sp-vid-model-rec">Top</span>` : ""}
                </div>
                <span class="sp-vid-model-price">${escapeHtml(m.price)}</span>
              </button>
            `;
          }).join("")}
        </div>

        <div class="sp-vid-config-box">
          <div class="sp-vid-field">
            <label>Descrição / Prompt do vídeo (a IA já otimizou com base na conversa)</label>
            <textarea class="sp-vid-textarea" id="sp-vid-prompt" placeholder="Descreva a cena, movimento de câmera, iluminação e estilo...">${escapeHtml(state.prompt)}</textarea>
          </div>
          <div class="sp-vid-row-grid">
            <div class="sp-vid-field">
              <label>Quantidade</label>
              <select class="sp-vid-select" id="sp-vid-count">
                ${[1, 2, 3, 4].map((n) => `<option value="${n}" ${state.count === n ? "selected" : ""}>${n} ${n === 1 ? "vídeo" : "vídeos"}</option>`).join("")}
              </select>
            </div>
            <div class="sp-vid-field">
              <label>Proporção</label>
              <select class="sp-vid-select" id="sp-vid-aspect">
                <option value="16:9" ${state.aspectRatio === "16:9" ? "selected" : ""}>16:9 (Horizontal)</option>
                <option value="9:16" ${state.aspectRatio === "9:16" ? "selected" : ""}>9:16 (Vertical)</option>
                <option value="1:1" ${state.aspectRatio === "1:1" ? "selected" : ""}>1:1 (Quadrado)</option>
              </select>
            </div>
            <div class="sp-vid-field">
              <label>Duração</label>
              <select class="sp-vid-select" id="sp-vid-duration">
                ${[5, 8, 10].map((d) => `<option value="${d}" ${state.duration === d ? "selected" : ""}>${d} segundos</option>`).join("")}
              </select>
            </div>
            <div class="sp-vid-field">
              <label>Resolução</label>
              <select class="sp-vid-select" id="sp-vid-res">
                <option value="720p" ${state.resolution === "720p" ? "selected" : ""}>720p HD</option>
                <option value="1080p" ${state.resolution === "1080p" ? "selected" : ""}>1080p Full HD</option>
              </select>
            </div>
          </div>
        </div>

        ${canShowAuth ? `
          <div class="sp-vid-auth-card" id="sp-vid-auth-card">
            <div class="sp-vid-auth-text">
              <strong>O modelo pode gerar "${state.count}" ${state.count === 1 ? "vídeo" : "vídeos"} usando "${escapeHtml(modelLabel)}" para você?</strong>
              <small>${escapeHtml(state.aspectRatio)} · ${state.duration}s · ${escapeHtml(state.resolution)} · ${escapeHtml(state.selectedModel.price)}</small>
            </div>
            <div class="sp-vid-auth-actions">
              <button type="button" class="sp-vid-btn is-yes" id="sp-vid-auth-yes">
                <i class="fa-solid fa-check" aria-hidden="true"></i><span>Sim</span>
              </button>
              <button type="button" class="sp-vid-btn is-always" id="sp-vid-auth-always">
                <i class="fa-solid fa-check-double" aria-hidden="true"></i><span>Sim e não perguntar neste chat novamente</span>
              </button>
              <button type="button" class="sp-vid-btn is-deny" id="sp-vid-auth-deny">
                <i class="fa-solid fa-xmark" aria-hidden="true"></i><span>Recusar</span>
              </button>
            </div>
          </div>
        ` : ""}

        ${isAutoApproved && state.selectedModel && state.status === "choosing" ? `
          <div class="sp-vid-auth-card">
            <div class="sp-vid-auth-text">
              <strong>Auto-autorização ativa neste chat</strong>
              <small>Pronto para gerar ${state.count} vídeo(s) com ${escapeHtml(state.selectedModel.name)}.</small>
            </div>
            <div class="sp-vid-auth-actions">
              <button type="button" class="sp-vid-btn is-yes" id="sp-vid-auth-yes">
                <i class="fa-solid fa-play" aria-hidden="true"></i><span>Gerar agora</span>
              </button>
            </div>
          </div>
        ` : ""}

        <div class="sp-vid-jobs-list" id="sp-vid-jobs-list"></div>
      `;

      wireEvents();
      renderJobs();
      callbacks.onScrollBottom();
    }

    function wireEvents() {
      const searchEl = card.querySelector("#sp-vid-search");
      searchEl?.addEventListener("input", (ev) => {
        state.search = ev.target.value || "";
        const pos = ev.target.selectionStart || state.search.length;
        render();
        const nextSearch = card.querySelector("#sp-vid-search");
        if (nextSearch) {
          nextSearch.focus();
          nextSearch.setSelectionRange(pos, pos);
        }
      });

      card.querySelectorAll(".sp-vid-cat-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.category = btn.dataset.cat || "Todos";
          render();
        });
      });

      card.querySelectorAll(".sp-vid-model-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          const id = btn.dataset.modelId;
          const found = VIDEO_MODELS.find((m) => m.id === id);
          if (!found || found.soon) return;
          state.selectedModel = found;
          state.status = "awaiting_auth";
          render();
          if (autoApprovedChats.has(state.chatId)) {
            void startGeneration();
          }
        });
      });

      card.querySelector("#sp-vid-prompt")?.addEventListener("input", (ev) => {
        state.prompt = ev.target.value || "";
      });
      card.querySelector("#sp-vid-count")?.addEventListener("change", (ev) => {
        state.count = Number(ev.target.value) || 1;
        render();
      });
      card.querySelector("#sp-vid-aspect")?.addEventListener("change", (ev) => {
        state.aspectRatio = ev.target.value || "16:9";
        render();
      });
      card.querySelector("#sp-vid-duration")?.addEventListener("change", (ev) => {
        state.duration = Number(ev.target.value) || 5;
        render();
      });
      card.querySelector("#sp-vid-res")?.addEventListener("change", (ev) => {
        state.resolution = ev.target.value || "720p";
        render();
      });

      card.querySelector("#sp-vid-auth-yes")?.addEventListener("click", () => {
        void startGeneration();
      });
      card.querySelector("#sp-vid-auth-always")?.addEventListener("click", () => {
        autoApprovedChats.add(state.chatId);
        void startGeneration();
      });
      card.querySelector("#sp-vid-auth-deny")?.addEventListener("click", () => {
        handleUserDenial();
      });
    }

    function handleUserDenial() {
      state.status = "denied";
      state.deniedCount += 1;
      const chosen = state.selectedModel?.name || "o modelo selecionado";
      render();
      callbacks.onAssistantMessage(
        `Entendido, geração com **${chosen}** cancelada! 👍\n\nQual foi o motivo da recusa? Você gostaria de **trocar o modelo**, **alterar o prompt**, mudar a **duração/proporção** ou reduzir a quantidade de vídeos? Pode me dizer aqui que eu já ajusto o molde automaticamente para você.`
      );
    }

    function renderJobs() {
      const list = card.querySelector("#sp-vid-jobs-list");
      if (!list) return;
      if (!state.jobs.length) {
        list.innerHTML = "";
        return;
      }

      list.innerHTML = state.jobs.map((job, idx) => {
        if (job.state === "success" && job.videoUrl) {
          return `
            <div class="sp-vid-job-item">
              <div class="sp-vid-job-top">
                <span><i class="fa-solid fa-circle-check" style="color:#34d399"></i> Vídeo #${idx + 1} · ${escapeHtml(job.modelName)}</span>
                <a class="sp-vid-btn" href="${escapeHtml(job.videoUrl)}" target="_blank" rel="noopener noreferrer" download>
                  <i class="fa-solid fa-download"></i><span>Baixar</span>
                </a>
              </div>
              <video class="sp-vid-player" src="${escapeHtml(job.videoUrl)}" controls playsinline preload="metadata"></video>
            </div>
          `;
        }
        if (job.state === "fail") {
          const alts = getSuggestedFallbacks(job.modelId, 4);
          return `
            <div class="sp-vid-error-box">
              <div><strong><i class="fa-solid fa-triangle-exclamation"></i> Falha no Vídeo #${idx + 1} (${escapeHtml(job.modelName)}):</strong> ${escapeHtml(job.error || "Erro inesperado na API.")}</div>
              <div>Sugestões da IA para tentar agora com 1 clique:</div>
              <div class="sp-vid-fallback-chips">
                ${alts.map((alt) => `<button type="button" class="sp-vid-fallback-chip" data-fallback-id="${escapeHtml(alt.id)}">${escapeHtml(alt.name)} · ${escapeHtml(alt.price)}</button>`).join("")}
              </div>
            </div>
          `;
        }
        return `
          <div class="sp-vid-job-item">
            <div class="sp-vid-job-top">
              <span><i class="fa-solid fa-spinner fa-spin" style="color:#7ef9ff"></i> Vídeo #${idx + 1} · ${escapeHtml(job.modelName)}</span>
              <span>${escapeHtml(job.label || "Gerando...")} (${job.progress || 15}%)</span>
            </div>
            <div class="sp-vid-progress-bar">
              <div class="sp-vid-progress-fill" style="width:${job.progress || 15}%"></div>
            </div>
          </div>
        `;
      }).join("");

      list.querySelectorAll(".sp-vid-fallback-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          const alt = VIDEO_MODELS.find((m) => m.id === btn.dataset.fallbackId);
          if (!alt) return;
          state.selectedModel = alt;
          state.status = "awaiting_auth";
          state.jobs = [];
          render();
          if (autoApprovedChats.has(state.chatId)) {
            void startGeneration();
          }
        });
      });
    }

    async function startGeneration() {
      const model = state.selectedModel;
      if (!model || model.soon) return;
      const prompt = String(state.prompt || "").trim();
      if (!prompt) {
        callbacks.onAssistantMessage("Escreva uma descrição (prompt) no molde antes de iniciar a geração do vídeo!");
        return;
      }

      state.status = "running";
      state.jobs = Array.from({ length: state.count }, (_, i) => ({
        index: i,
        modelId: model.id,
        modelName: model.name,
        state: "starting",
        label: "Enviando para Kie.AI...",
        progress: 14,
        taskId: "",
        videoUrl: "",
        error: ""
      }));
      render();

      const apiUrl = (p) => (typeof window.streamPixApiUrl === "function" ? window.streamPixApiUrl(p) : p);
      let anyFailed = false;
      let firstError = "";

      await Promise.all(
        state.jobs.map(async (job) => {
          try {
            const res = await fetch(apiUrl("/api/ai/video/create"), {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                modelId: model.id,
                modelName: model.name,
                modelSlugs: model.slugs,
                provider: model.provider,
                prompt,
                aspectRatio: state.aspectRatio,
                duration: state.duration,
                resolution: state.resolution,
                imageUrl: state.imageUrl
              })
            });
            const data = await res.json().catch(() => ({}));
            if (!data?.ok || !data?.taskId) {
              job.state = "fail";
              job.error = data?.error || "O modelo não aceitou a solicitação no momento.";
              anyFailed = true;
              if (!firstError) firstError = job.error;
              renderJobs();
              return;
            }

            job.taskId = data.taskId;
            job.provider = data.provider || model.provider;
            job.state = "generating";
            job.label = "Renderizando vídeo...";
            job.progress = 32;
            renderJobs();

            // Polling até finalizar (máx ~3 minutos)
            for (let attempt = 0; attempt < 45; attempt++) {
              await new Promise((r) => setTimeout(r, 4000));
              const stRes = await fetch(
                apiUrl(`/api/ai/video/status?taskId=${encodeURIComponent(job.taskId)}&provider=${encodeURIComponent(job.provider)}`)
              );
              const stData = await stRes.json().catch(() => ({}));
              if (stData?.state === "success" && stData?.videoUrl) {
                job.state = "success";
                job.videoUrl = stData.videoUrl;
                job.progress = 100;
                renderJobs();
                return;
              }
              if (stData?.state === "fail") {
                job.state = "fail";
                job.error = stData?.error || "Falha durante a renderização.";
                anyFailed = true;
                if (!firstError) firstError = job.error;
                renderJobs();
                return;
              }
              job.progress = Math.min(94, 34 + attempt * 2);
              job.label = stData?.state === "queuing" ? "Na fila do servidor..." : "Renderizando quadros...";
              renderJobs();
            }

            job.state = "fail";
            job.error = "Tempo limite excedido ao aguardar o vídeo. Tente novamente ou escolha um modelo mais rápido.";
            anyFailed = true;
            if (!firstError) firstError = job.error;
            renderJobs();
          } catch (err) {
            job.state = "fail";
            job.error = String(err?.message || "Erro de rede ao comunicar com a API.");
            anyFailed = true;
            if (!firstError) firstError = job.error;
            renderJobs();
          }
        })
      );

      state.status = anyFailed ? "awaiting_auth" : "done";
      if (anyFailed) {
        const alts = getSuggestedFallbacks(model.id, 3).map((m) => `**${m.name}** (${m.price})`).join(", ");
        callbacks.onAssistantMessage(
          `⚠️ O modelo **${model.name}** retornou um erro (\`${firstError}\`).\n\nVocê pode clicar diretamente em uma das sugestões no card acima — recomendo tentar com ${alts}!`
        );
      }
      callbacks.onScrollBottom();
    }

    // Permite que a IA atualize o molde a partir de novas mensagens do usuário no chat
    const controller = {
      state,
      applyFollowup(text) {
        const t = String(text || "").toLowerCase();
        let changed = [];
        for (const m of VIDEO_MODELS) {
          if (!m.soon && t.includes(m.name.toLowerCase())) {
            state.selectedModel = m;
            changed.push(`modelo para **${m.name}**`);
            break;
          }
        }
        const countM = t.match(/\b([1-4])\s*(?:v[ií]deos?|varia[çc][õo]es)\b/i);
        if (countM) {
          state.count = Number(countM[1]);
          changed.push(`quantidade para **${state.count}**`);
        }
        const durM = t.match(/\b(5|8|10)\s*(?:s|seg|segundos?)\b/i);
        if (durM) {
          state.duration = Number(durM[1]);
          changed.push(`duração para **${state.duration}s**`);
        }
        if (/\b(9:16|vertical|shorts|reels)\b/i.test(t)) {
          state.aspectRatio = "9:16";
          changed.push("proporção para **9:16 (Vertical)**");
        } else if (/\b(16:9|horizontal|youtube)\b/i.test(t)) {
          state.aspectRatio = "16:9";
          changed.push("proporção para **16:9 (Horizontal)**");
        } else if (/\b(1:1|quadrado)\b/i.test(t)) {
          state.aspectRatio = "1:1";
          changed.push("proporção para **1:1 (Quadrado)**");
        }
        if (/\b(1080p|full\s*hd)\b/i.test(t)) {
          state.resolution = "1080p";
          changed.push("resolução para **1080p**");
        }
        if (state.status === "denied" && !changed.length && text.trim().length > 6) {
          state.prompt = text.trim();
          changed.push("prompt atualizado");
        }
        if (!changed.length) return null;
        state.status = state.selectedModel ? "awaiting_auth" : "choosing";
        render();
        return `Ajustei automaticamente o seu molde de vídeo (${changed.join(", ")}). Confira a autorização no card acima para iniciar!`;
      }
    };

    activeDraftByChat.set(chatId, controller);
    render();
    return controller;
  }

  function handleFollowupInChat(chatId, text) {
    const draft = activeDraftByChat.get(String(chatId || "default"));
    if (!draft) return null;
    if (draft.state.status === "done" || draft.state.status === "running") return null;
    const t = String(text || "").toLowerCase();
    const isAdjusting =
      draft.state.status === "denied" ||
      /\b(muda|mudar|troca|trocar|altera|alterar|usa|usar|coloca|colocar|quero\s+com|prefiro)\b/i.test(t) ||
      VIDEO_MODELS.some((m) => t.includes(m.name.toLowerCase()));
    if (!isAdjusting) return null;
    return draft.applyFollowup(text);
  }

  window.StreamPixAiVideo = {
    models: VIDEO_MODELS,
    detectIntent: detectVideoIntent,
    mountCard: mountVideoStudioCard,
    handleFollowup: handleFollowupInChat
  };
})();
