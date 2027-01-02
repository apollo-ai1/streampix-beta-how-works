// ============================================================================
// StreamPix — AI Video Conversational Flow + Biblioteca (Pastas/Chat) + Video Studio
// ============================================================================
(function () {
  "use strict";

  const LIBRARY_KEY = "streampix-ai-library-v1";

  // Catálogo completo (34 modelos Kie.AI com preços exatos)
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
  const autoApprovedChats = new Set();
  const activeDraftByChat = new Map();

  function escapeHtml(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  // ==========================================================================
  // 1. BIBLIOTECA PERSISTENTE (Cada Chat tem sua Pasta)
  // ==========================================================================
  function loadLibrary() {
    try {
      const raw = JSON.parse(localStorage.getItem(LIBRARY_KEY) || "null");
      if (raw && Array.isArray(raw.items)) return raw;
    } catch {}
    return { folders: {}, items: [] };
  }

  function saveLibrary(lib) {
    try {
      localStorage.setItem(LIBRARY_KEY, JSON.stringify(lib));
    } catch {}
  }

  function addLibraryItem({
    id,
    chatId = "geral",
    chatTitle = "Chat Principal",
    type = "video", // video | image
    source = "generated", // generated | uploaded
    title = "Mídia gerada por IA",
    url = "",
    modelName = "",
    prompt = "",
    aspectRatio = "16:9",
    duration = 5,
    studioState = null
  }) {
    if (!url) return null;
    const lib = loadLibrary();
    const fid = String(chatId || "geral");
    if (!lib.folders[fid]) {
      lib.folders[fid] = {
        id: fid,
        title: String(chatTitle || "Chat sem título").slice(0, 48),
        createdAt: new Date().toISOString()
      };
    } else if (chatTitle && chatTitle !== "Chat Principal") {
      lib.folders[fid].title = String(chatTitle).slice(0, 48);
    }

    const itemId = id || `lib_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const existingIdx = lib.items.findIndex((x) => x.id === itemId);
    const entry = {
      id: itemId,
      chatId: fid,
      chatTitle: lib.folders[fid].title,
      type,
      source: source === "uploaded" ? "uploaded" : "generated",
      title: String(title || "Mídia IA").slice(0, 90),
      url,
      modelName,
      prompt,
      aspectRatio,
      duration,
      studioState: studioState || (existingIdx >= 0 ? lib.items[existingIdx].studioState : null),
      updatedAt: new Date().toISOString()
    };

    if (existingIdx >= 0) lib.items[existingIdx] = entry;
    else lib.items.unshift(entry);
    saveLibrary(lib);
    return entry;
  }

  function updateLibraryStudioState(itemId, studioState) {
    const lib = loadLibrary();
    const item = lib.items.find((x) => x.id === itemId);
    if (!item) return null;
    item.studioState = studioState;
    item.updatedAt = new Date().toISOString();
    saveLibrary(lib);
    return item;
  }

  function deleteLibraryItem(itemId) {
    const lib = loadLibrary();
    lib.items = lib.items.filter((x) => x.id !== itemId);
    saveLibrary(lib);
  }

  // UI da Biblioteca (Modal com Pastas por Chat + Separação Gerados vs Upados)
  let libraryOverlay = null;
  let selectedFolderId = "__all__";
  let selectedLibFilter = "all"; // all | generated_videos | uploaded_videos | images

  function inferItemSource(it) {
    if (it.source === "uploaded" || it.source === "generated") return it.source;
    if (/enviado|upado/i.test(String(it.modelName || ""))) return "uploaded";
    return "generated";
  }

  function renderLibCardsGrid(items) {
    return `
      <div class="sp-lib-grid">
        ${items.map((it) => {
          const src = inferItemSource(it);
          const pillCls = it.type === "image" ? "" : (src === "uploaded" ? "is-uploaded" : "is-generated");
          const pillText = it.type === "image" ? "Imagem" : (src === "uploaded" ? "Vídeo Upado" : "Gerado IA");
          return `
            <article class="sp-lib-item">
              <div class="sp-lib-thumb">
                ${it.type === "video"
                  ? `<video src="${escapeHtml(it.url)}" muted playsinline preload="metadata"></video>`
                  : `<img src="${escapeHtml(it.url)}" alt="${escapeHtml(it.title)}" loading="lazy" />`}
                <span class="sp-lib-type-pill ${pillCls}">${pillText}</span>
              </div>
              <div class="sp-lib-item-info">
                <strong>${escapeHtml(it.title)}</strong>
                <small>${escapeHtml(it.modelName || "StreamPix IA")} · ${escapeHtml(it.chatTitle || "Chat")}</small>
                <div class="sp-lib-item-actions">
                  ${it.type === "video" ? `
                    <button type="button" class="sp-vid-btn is-magic" data-open-studio="${escapeHtml(it.id)}">
                      <i class="fa-solid fa-wand-magic-sparkles"></i><span>Studio</span>
                    </button>
                  ` : ""}
                  <a class="sp-vid-btn" href="${escapeHtml(it.url)}" target="_blank" rel="noopener noreferrer" download>
                    <i class="fa-solid fa-download"></i>
                  </a>
                  <button type="button" class="sp-vid-btn is-deny" data-del-lib="${escapeHtml(it.id)}" title="Excluir">
                    <i class="fa-solid fa-trash"></i>
                  </button>
                </div>
              </div>
            </article>
          `;
        }).join("")}
      </div>
    `;
  }

  function openLibraryModal(focusChatId = null) {
    if (!libraryOverlay) {
      libraryOverlay = document.createElement("div");
      libraryOverlay.id = "sp-lib-overlay";
      libraryOverlay.className = "sp-lib-overlay";
      libraryOverlay.setAttribute("role", "dialog");
      libraryOverlay.setAttribute("aria-modal", "true");
      libraryOverlay.setAttribute("aria-label", "Biblioteca StreamPix");
      libraryOverlay.hidden = true;
      document.body.appendChild(libraryOverlay);
      libraryOverlay.addEventListener("click", (ev) => {
        if (ev.target === libraryOverlay) closeLibraryModal();
      });
    }
    if (focusChatId) selectedFolderId = String(focusChatId);
    renderLibraryModal();
    libraryOverlay.hidden = false;
  }

  function closeLibraryModal() {
    if (libraryOverlay) libraryOverlay.hidden = true;
  }

  function renderLibraryModal() {
    if (!libraryOverlay) return;
    const lib = loadLibrary();
    const folderList = Object.values(lib.folders || {});
    const inFolder = selectedFolderId === "__all__"
      ? lib.items
      : lib.items.filter((it) => it.chatId === selectedFolderId);

    const genVideos = inFolder.filter((it) => it.type === "video" && inferItemSource(it) === "generated");
    const upVideos = inFolder.filter((it) => it.type === "video" && inferItemSource(it) === "uploaded");
    const images = inFolder.filter((it) => it.type === "image");

    let bodyHtml = "";
    if (!inFolder.length) {
      bodyHtml = `
        <div class="sp-lib-empty">
          <i class="fa-solid fa-folder-open"></i>
          <strong>Esta pasta ainda está vazia</strong>
          <span>Envie um vídeo no chat ou peça à IA para gerar um vídeo/imagem — tudo fica organizado aqui separando gerados e upados.</span>
        </div>
      `;
    } else if (selectedLibFilter === "generated_videos") {
      bodyHtml = genVideos.length
        ? `<div class="sp-lib-section-block"><div class="sp-lib-section-head"><h4><i class="fa-solid fa-wand-magic-sparkles" style="color:#c4b5fd"></i> Vídeos Gerados por IA</h4><span>${genVideos.length} item(ns)</span></div>${renderLibCardsGrid(genVideos)}</div>`
        : `<div class="sp-lib-empty"><i class="fa-solid fa-clapperboard"></i><strong>Nenhum vídeo gerado por IA nesta pasta</strong></div>`;
    } else if (selectedLibFilter === "uploaded_videos") {
      bodyHtml = upVideos.length
        ? `<div class="sp-lib-section-block"><div class="sp-lib-section-head"><h4><i class="fa-solid fa-cloud-arrow-up" style="color:#6ee7b7"></i> Vídeos Upados (Enviados)</h4><span>${upVideos.length} item(ns)</span></div>${renderLibCardsGrid(upVideos)}</div>`
        : `<div class="sp-lib-empty"><i class="fa-solid fa-cloud-arrow-up"></i><strong>Nenhum vídeo upado nesta pasta</strong></div>`;
    } else if (selectedLibFilter === "images") {
      bodyHtml = images.length
        ? `<div class="sp-lib-section-block"><div class="sp-lib-section-head"><h4><i class="fa-solid fa-image" style="color:#7ef9ff"></i> Imagens</h4><span>${images.length} item(ns)</span></div>${renderLibCardsGrid(images)}</div>`
        : `<div class="sp-lib-empty"><i class="fa-solid fa-image"></i><strong>Nenhuma imagem nesta pasta</strong></div>`;
    } else {
      const sections = [];
      if (genVideos.length) {
        sections.push(`<div class="sp-lib-section-block"><div class="sp-lib-section-head"><h4><i class="fa-solid fa-wand-magic-sparkles" style="color:#c4b5fd"></i> Vídeos Gerados por IA</h4><span>${genVideos.length} vídeo(s)</span></div>${renderLibCardsGrid(genVideos)}</div>`);
      }
      if (upVideos.length) {
        sections.push(`<div class="sp-lib-section-block"><div class="sp-lib-section-head"><h4><i class="fa-solid fa-cloud-arrow-up" style="color:#6ee7b7"></i> Vídeos Upados (Enviados)</h4><span>${upVideos.length} vídeo(s)</span></div>${renderLibCardsGrid(upVideos)}</div>`);
      }
      if (images.length) {
        sections.push(`<div class="sp-lib-section-block"><div class="sp-lib-section-head"><h4><i class="fa-solid fa-image" style="color:#7ef9ff"></i> Imagens</h4><span>${images.length} imagem(ns)</span></div>${renderLibCardsGrid(images)}</div>`);
      }
      bodyHtml = sections.join("");
    }

    libraryOverlay.innerHTML = `
      <div class="sp-lib-modal">
        <header class="sp-lib-header">
          <div class="sp-lib-header-left">
            <span class="sp-vid-icon"><i class="fa-solid fa-photo-film" aria-hidden="true"></i></span>
            <div>
              <h3>Biblioteca</h3>
              <small>Organizada por pasta de cada chat · Separando Vídeos Gerados por IA, Vídeos Upados e Imagens.</small>
            </div>
          </div>
          <button type="button" class="sp-vid-btn" id="sp-lib-close">
            <i class="fa-solid fa-xmark" aria-hidden="true"></i><span>Fechar</span>
          </button>
        </header>

        <div class="sp-lib-body">
          <aside class="sp-lib-folders">
            <span class="sp-lib-folder-label">Pastas dos Chats</span>
            <button type="button" class="sp-lib-folder-btn ${selectedFolderId === "__all__" ? "is-active" : ""}" data-folder="__all__">
              <span class="sp-lib-folder-name"><i class="fa-solid fa-layer-group"></i> Todas as mídias</span>
              <span class="sp-lib-folder-count">${lib.items.length}</span>
            </button>
            ${folderList.map((f) => {
              const count = lib.items.filter((x) => x.chatId === f.id).length;
              return `
                <button type="button" class="sp-lib-folder-btn ${selectedFolderId === f.id ? "is-active" : ""}" data-folder="${escapeHtml(f.id)}">
                  <span class="sp-lib-folder-name"><i class="fa-solid fa-folder"></i> ${escapeHtml(f.title)}</span>
                  <span class="sp-lib-folder-count">${count}</span>
                </button>
              `;
            }).join("")}
          </aside>

          <section class="sp-lib-content">
            <div class="sp-lib-filter-tabs">
              <button type="button" class="sp-lib-filter-tab ${selectedLibFilter === "all" ? "is-active" : ""}" data-lib-filter="all">Tudo <b>${inFolder.length}</b></button>
              <button type="button" class="sp-lib-filter-tab ${selectedLibFilter === "generated_videos" ? "is-active" : ""}" data-lib-filter="generated_videos"><i class="fa-solid fa-wand-magic-sparkles"></i> Vídeos Gerados <b>${genVideos.length}</b></button>
              <button type="button" class="sp-lib-filter-tab ${selectedLibFilter === "uploaded_videos" ? "is-active" : ""}" data-lib-filter="uploaded_videos"><i class="fa-solid fa-cloud-arrow-up"></i> Vídeos Upados <b>${upVideos.length}</b></button>
              <button type="button" class="sp-lib-filter-tab ${selectedLibFilter === "images" ? "is-active" : ""}" data-lib-filter="images"><i class="fa-solid fa-image"></i> Imagens <b>${images.length}</b></button>
            </div>
            ${bodyHtml}
          </section>
        </div>
      </div>
    `;

    libraryOverlay.querySelector("#sp-lib-close")?.addEventListener("click", closeLibraryModal);
    libraryOverlay.querySelectorAll("[data-folder]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedFolderId = btn.dataset.folder || "__all__";
        renderLibraryModal();
      });
    });
    libraryOverlay.querySelectorAll("[data-lib-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        selectedLibFilter = btn.dataset.libFilter || "all";
        renderLibraryModal();
      });
    });
    libraryOverlay.querySelectorAll("[data-open-studio]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const item = loadLibrary().items.find((x) => x.id === btn.dataset.openStudio);
        if (item) {
          closeLibraryModal();
          openVideoStudio(item);
        }
      });
    });
    libraryOverlay.querySelectorAll("[data-del-lib]").forEach((btn) => {
      btn.addEventListener("click", () => {
        deleteLibraryItem(btn.dataset.delLib);
        renderLibraryModal();
      });
    });
  }

  // ==========================================================================
  // 2. MODO STUDIO DE VÍDEO (Cinema Pro + Tabs + Refazer Cena com Área IA + Versões)
  // ==========================================================================
  const STUDIO_FILTERS = [
    { id: "none", label: "Original", css: "none" },
    { id: "cinema", label: "Cinema Pro", css: "contrast(1.14) saturate(1.22) hue-rotate(-6deg)" },
    { id: "aurora", label: "Aurora Neon", css: "contrast(1.16) saturate(1.42) brightness(1.04)" },
    { id: "warm", label: "Golden Hour", css: "sepia(0.24) saturate(1.32) contrast(1.08)" },
    { id: "cyber", label: "Cyberpunk", css: "contrast(1.24) saturate(1.55) hue-rotate(14deg)" },
    { id: "noir", label: "Noir", css: "grayscale(1) contrast(1.35)" }
  ];

  let studioOverlay = null;
  let studioSession = null;

  function describeSpatialRegion(rect) {
    const cx = rect.x + rect.w * 0.5;
    const cy = rect.y + rect.h * 0.5;
    const horizPt = cx < 34 ? "esquerda" : cx > 66 ? "direita" : "centro";
    const vertPt = cy < 34 ? "superior" : cy > 66 ? "inferior" : "central";
    const horizEn = cx < 34 ? "left side" : cx > 66 ? "right side" : "center";
    const vertEn = cy < 34 ? "upper" : cy > 66 ? "lower" : "middle";
    return {
      labelPt: `${vertPt === "central" && horizPt === "centro" ? "Centro" : `${vertPt} ${horizPt}`} · ${Math.round(rect.w)}% × ${Math.round(rect.h)}%`,
      locationEn: `${vertEn} ${horizEn} region of the frame (around x:${Math.round(cx)}%, y:${Math.round(cy)}%, size ${Math.round(rect.w)}%x${Math.round(rect.h)}%)`
    };
  }

  function openVideoStudio(item) {
    if (!item || !item.url) return;
    const saved = item.studioState || {};
    const baseVersions = Array.isArray(saved.versions) && saved.versions.length
      ? saved.versions
      : [{
          id: "v1",
          label: "v1 · Cena Original",
          url: item.url,
          prompt: item.prompt || item.title,
          modelName: item.modelName || "Kie.AI",
          createdAt: item.updatedAt || new Date().toISOString()
        }];

    const defaultModel = VIDEO_MODELS.find((m) => m.name === item.modelName && !m.soon)
      || VIDEO_MODELS.find((m) => m.id === "grok-imagine")
      || VIDEO_MODELS[0];

    studioSession = {
      item,
      activeTab: "area", // area | color | text | trim | versions
      filter: saved.filter || "none",
      brightness: saved.brightness ?? 100,
      contrast: saved.contrast ?? 100,
      speed: saved.speed ?? 1,
      trimStart: saved.trimStart ?? 0,
      trimEnd: saved.trimEnd ?? 100,
      overlayText: saved.overlayText || "",
      versions: baseVersions,
      activeVersionIdx: typeof saved.activeVersionIdx === "number" ? Math.min(saved.activeVersionIdx, baseVersions.length - 1) : baseVersions.length - 1,
      remakeModelId: defaultModel.id,
      selectMode: true,
      pendingRect: null,
      remaking: false,
      remakeStatus: "",
      remakePct: 0,
      duration: item.duration || 6
    };

    if (!studioOverlay) {
      studioOverlay = document.createElement("div");
      studioOverlay.id = "sp-vstudio-overlay";
      studioOverlay.className = "sp-vstudio-overlay";
      studioOverlay.setAttribute("role", "dialog");
      studioOverlay.setAttribute("aria-modal", "true");
      studioOverlay.setAttribute("aria-label", "StreamPix Video Studio");
      document.body.appendChild(studioOverlay);
    }

    studioOverlay.hidden = false;
    renderStudioDom();
  }

  function persistStudioNow() {
    if (!studioSession) return;
    const activeVer = studioSession.versions[studioSession.activeVersionIdx] || studioSession.versions[0];
    const payload = {
      filter: studioSession.filter,
      brightness: studioSession.brightness,
      contrast: studioSession.contrast,
      speed: studioSession.speed,
      trimStart: studioSession.trimStart,
      trimEnd: studioSession.trimEnd,
      overlayText: studioSession.overlayText,
      versions: studioSession.versions,
      activeVersionIdx: studioSession.activeVersionIdx
    };
    const lib = loadLibrary();
    const entry = lib.items.find((x) => x.id === studioSession.item.id);
    if (entry) {
      if (activeVer?.url) entry.url = activeVer.url;
      entry.studioState = payload;
      entry.updatedAt = new Date().toISOString();
      saveLibrary(lib);
    }
    const pill = studioOverlay?.querySelector("#sp-vs-save-pill");
    if (pill) pill.textContent = "Salvo ✓";
  }

  function closeVideoStudio() {
    persistStudioNow();
    const v = studioOverlay?.querySelector("#sp-vs-video");
    try { v?.pause?.(); } catch {}
    if (studioOverlay) studioOverlay.hidden = true;
  }

  function formatSec(s) {
    const n = Math.max(0, Number(s) || 0);
    const mm = String(Math.floor(n / 60)).padStart(2, "0");
    const ss = String(Math.floor(n % 60)).padStart(2, "0");
    const ds = Math.floor((n % 1) * 10);
    return `${mm}:${ss}.${ds}`;
  }

  async function runSceneRemakeWithArea(editInstruction, rect) {
    const s = studioSession;
    if (!s || s.remaking) return;
    const model = VIDEO_MODELS.find((m) => m.id === s.remakeModelId && !m.soon)
      || VIDEO_MODELS.find((m) => m.id === "grok-imagine");
    const activeVer = s.versions[s.activeVersionIdx] || s.versions[0];
    const spatial = describeSpatialRegion(rect);

    // Prompt estruturado para a IA refazer a cena mantendo consistência + mudança na área selecionada
    const remakePrompt =
      `Recreate and continue the exact same scene, characters, lighting, art style and camera aesthetic: "${activeVer.prompt || s.item.title}". ` +
      `Specifically in the ${spatial.locationEn}, seamlessly apply this change: ${editInstruction}. ` +
      `Keep all other areas coherent with natural shadows, reflections and smooth motion.`;

    const cfg = {
      aspectRatio: s.item.aspectRatio || "16:9",
      duration: s.item.duration || 6,
      resolution: "1080p",
      wantMaxRes: true,
      mode: "normal"
    };
    normalizeConfigForModel(cfg, model);

    s.remaking = true;
    s.remakePct = 14;
    s.remakeStatus = `Enviando cena + área (${spatial.labelPt}) para ${model.name}...`;
    renderStudioDom();

    const apiUrl = (p) => (typeof window.streamPixApiUrl === "function" ? window.streamPixApiUrl(p) : p);
    const updateOverlay = (pct, msg) => {
      s.remakePct = pct;
      s.remakeStatus = msg;
      const stEl = studioOverlay?.querySelector("#sp-vs-remake-status");
      const fillEl = studioOverlay?.querySelector("#sp-vs-remake-fill");
      if (stEl) stEl.textContent = msg;
      if (fillEl) fillEl.style.width = `${pct}%`;
    };

    try {
      const res = await fetch(apiUrl("/api/ai/video/create"), {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          modelId: model.id,
          modelName: model.name,
          modelSlugs: model.slugs,
          provider: model.provider,
          prompt: remakePrompt,
          aspectRatio: cfg.aspectRatio,
          duration: cfg.duration,
          resolution: cfg.resolution,
          mode: cfg.mode
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!data?.ok || !data?.taskId) {
        throw new Error(data?.error || `O modelo ${model.name} não aceitou a solicitação.`);
      }

      updateOverlay(30, `Refazendo a cena com ${model.name}...`);
      const provider = data.provider || model.provider;
      for (let attempt = 0; attempt < 48; attempt++) {
        await new Promise((r) => setTimeout(r, 4000));
        const stRes = await fetch(apiUrl(`/api/ai/video/status?taskId=${encodeURIComponent(data.taskId)}&provider=${encodeURIComponent(provider)}`));
        const stData = await stRes.json().catch(() => ({}));
        if (stData?.state === "success" && stData?.videoUrl) {
          const nextNum = s.versions.length + 1;
          const newVer = {
            id: `v${nextNum}`,
            label: `v${nextNum} · ${editInstruction.slice(0, 34)}`,
            url: stData.videoUrl,
            prompt: remakePrompt,
            regionLabel: spatial.labelPt,
            editInstruction,
            modelName: model.name,
            createdAt: new Date().toISOString()
          };
          s.versions.push(newVer);
          s.activeVersionIdx = s.versions.length - 1;
          s.pendingRect = null;
          s.remaking = false;
          // Também salva como entrada na pasta do chat na Biblioteca
          addLibraryItem({
            chatId: s.item.chatId,
            chatTitle: s.item.chatTitle,
            type: "video",
            title: `${s.item.title} (${newVer.label})`,
            url: stData.videoUrl,
            modelName: model.name,
            prompt: remakePrompt,
            aspectRatio: cfg.aspectRatio,
            duration: cfg.duration
          });
          persistStudioNow();
          renderStudioDom();
          return;
        }
        if (stData?.state === "fail") {
          throw new Error(stData?.error || "Falha ao renderizar a nova cena.");
        }
        updateOverlay(Math.min(94, 32 + attempt * 2), `Renderizando nova cena (${model.name})... ${Math.min(94, 32 + attempt * 2)}%`);
      }
      throw new Error("Tempo limite excedido ao aguardar a nova cena.");
    } catch (err) {
      s.remaking = false;
      renderStudioDom();
      alert(`Não foi possível refazer a cena com ${model.name}: ${err?.message || "Erro na API"}. Tente selecionar outro modelo (ex: Grok Imagine ou Kling 2.6) na barra da área.`);
    }
  }

  function renderStudioSidebarTab(s) {
    const remakeModels = VIDEO_MODELS.filter((m) => !m.soon && ["grok-imagine", "google-veo-3-1", "kling-2-6", "wan-2-6", "hailuo-2-3", "pixverse-v6", "kling-3-0"].includes(m.id));
    if (s.activeTab === "area") {
      return `
        <div class="sp-vstudio-section">
          <h5><i class="fa-solid fa-wand-magic-sparkles"></i> Refazer Cena por Área</h5>
          <p>Arraste um retângulo diretamente sobre o vídeo. A IA pausa no frame exato, mapeia a região escolhida e <strong>refaz a cena inteira</strong> aplicando o seu pedido.</p>
          <button type="button" class="sp-vid-btn ${s.selectMode ? "is-magic" : ""}" id="sp-vs-toggle-select">
            <i class="fa-solid fa-crosshairs"></i><span>${s.selectMode ? "Seleção de área ativa" : "Ativar seleção de área"}</span>
          </button>
          <div>
            <label style="display:block;font-size:11px;color:rgba(206,222,248,0.68);margin-bottom:5px;">Modelo IA para refazer cena</label>
            <select class="sp-vstudio-select" id="sp-vs-remake-model">
              ${remakeModels.map((m) => `<option value="${m.id}" ${s.remakeModelId === m.id ? "selected" : ""}>${escapeHtml(m.name)} (${escapeHtml(m.price)})</option>`).join("")}
            </select>
          </div>
        </div>
        <div class="sp-vstudio-section">
          <h5><i class="fa-solid fa-lightbulb"></i> Dicas rápidas</h5>
          <p>• Marque o céu e peça <em>"adicionar aurora boreal roxa e estrelas"</em>.<br>• Marque o chão e peça <em>"colocar poças refletindo neon"</em>.<br>• Marque um objeto para trocar ou adicionar elementos.</p>
        </div>
      `;
    }
    if (s.activeTab === "color") {
      return `
        <div class="sp-vstudio-section">
          <h5><i class="fa-solid fa-palette"></i> Cor & Atmosfera</h5>
          <div class="sp-vstudio-filter-grid">
            ${STUDIO_FILTERS.map((f) => `<button type="button" class="sp-vstudio-chip ${s.filter === f.id ? "is-active" : ""}" data-vs-filter="${f.id}">${f.label}</button>`).join("")}
          </div>
          <div class="sp-vstudio-range-row">
            <span>Brilho <b id="sp-vs-bri-val">${s.brightness}%</b></span>
            <input type="range" id="sp-vs-bri" min="60" max="150" value="${s.brightness}" />
          </div>
          <div class="sp-vstudio-range-row">
            <span>Contraste <b id="sp-vs-con-val">${s.contrast}%</b></span>
            <input type="range" id="sp-vs-con" min="60" max="160" value="${s.contrast}" />
          </div>
        </div>
      `;
    }
    if (s.activeTab === "text") {
      return `
        <div class="sp-vstudio-section">
          <h5><i class="fa-solid fa-font"></i> Texto & Legenda</h5>
          <p>Adicione um título ou legenda estilizada sobre o vídeo em tempo real.</p>
          <input type="text" class="sp-vstudio-input" id="sp-vs-text" placeholder="Digite o texto na tela..." value="${escapeHtml(s.overlayText)}" />
        </div>
      `;
    }
    if (s.activeTab === "trim") {
      return `
        <div class="sp-vstudio-section">
          <h5><i class="fa-solid fa-scissors"></i> Corte & Velocidade</h5>
          <div class="sp-vstudio-range-row">
            <span>Velocidade <b id="sp-vs-spd-val">${s.speed}x</b></span>
            <input type="range" id="sp-vs-spd" min="0.5" max="2" step="0.25" value="${s.speed}" />
          </div>
          <div class="sp-vstudio-range-row">
            <span>Início do corte <b id="sp-vs-in-val">${s.trimStart}%</b></span>
            <input type="range" id="sp-vs-in" min="0" max="85" value="${s.trimStart}" />
          </div>
          <div class="sp-vstudio-range-row">
            <span>Fim do corte <b id="sp-vs-out-val">${s.trimEnd}%</b></span>
            <input type="range" id="sp-vs-out" min="15" max="100" value="${s.trimEnd}" />
          </div>
        </div>
      `;
    }
    return `
      <div class="sp-vstudio-section">
        <h5><i class="fa-solid fa-layer-group"></i> Versões da Cena (${s.versions.length})</h5>
        <p>Alterne entre a cena original e todas as cenas refeitas pela IA.</p>
        <div class="sp-vstudio-layers-list">
          ${s.versions.map((ver, idx) => `
            <button type="button" class="sp-vstudio-version-card ${idx === s.activeVersionIdx ? "is-active" : ""}" data-vs-ver="${idx}">
              <strong>${escapeHtml(ver.label)}</strong>
              <small>${escapeHtml(ver.modelName || "Kie.AI")}${ver.regionLabel ? ` · Área: ${escapeHtml(ver.regionLabel)}` : ""}</small>
            </button>
          `).join("")}
        </div>
      </div>
    `;
  }

  function renderStudioDom() {
    if (!studioOverlay || !studioSession) return;
    const s = studioSession;
    const activeVer = s.versions[s.activeVersionIdx] || s.versions[0];
    const fObj = STUDIO_FILTERS.find((f) => f.id === s.filter) || STUDIO_FILTERS[0];
    const computedFilter = `${fObj.css === "none" ? "" : fObj.css} brightness(${s.brightness}%) contrast(${s.contrast}%)`.trim();
    const spatialLabel = s.pendingRect ? describeSpatialRegion(s.pendingRect).labelPt : "";

    studioOverlay.innerHTML = `
      <header class="sp-vstudio-topbar">
        <div class="sp-vstudio-brand">
          <span class="sp-vstudio-brand-orb"><i class="fa-solid fa-wand-magic-sparkles"></i></span>
          <div class="sp-vstudio-title-block">
            <strong title="${escapeHtml(s.item.title)}">${escapeHtml(s.item.title)}</strong>
            <span class="sp-vstudio-ver-pill">${escapeHtml(activeVer.id.toUpperCase())}</span>
            <span class="sp-vstudio-save-pill" id="sp-vs-save-pill">Auto-save</span>
          </div>
        </div>
        <div class="sp-vstudio-top-actions">
          ${s.versions.length > 1 ? `
            <button type="button" class="sp-vid-btn" id="sp-vs-toggle-ab" title="Comparar com cena original">
              <i class="fa-solid fa-code-compare"></i><span>${s.activeVersionIdx === 0 ? "Ver Cena Refeita" : "Ver Original"}</span>
            </button>
          ` : ""}
          <button type="button" class="sp-vid-btn" id="sp-vs-open-lib">
            <i class="fa-solid fa-folder-open"></i><span>Biblioteca</span>
          </button>
          <a class="sp-vid-btn is-magic" href="${escapeHtml(activeVer.url)}" target="_blank" rel="noopener noreferrer" download>
            <i class="fa-solid fa-download"></i><span>Exportar</span>
          </a>
          <button type="button" class="sp-vid-btn is-deny" id="sp-vs-close">
            <i class="fa-solid fa-xmark"></i><span>Fechar Studio</span>
          </button>
        </div>
      </header>

      <div class="sp-vstudio-main">
        <aside class="sp-vstudio-sidebar">
          <nav class="sp-vstudio-tabs" aria-label="Ferramentas do Studio">
            <button type="button" class="sp-vstudio-tab ${s.activeTab === "area" ? "is-active" : ""}" data-vs-tab="area"><i class="fa-solid fa-object-group"></i><span>IA Área</span></button>
            <button type="button" class="sp-vstudio-tab ${s.activeTab === "color" ? "is-active" : ""}" data-vs-tab="color"><i class="fa-solid fa-palette"></i><span>Cor</span></button>
            <button type="button" class="sp-vstudio-tab ${s.activeTab === "text" ? "is-active" : ""}" data-vs-tab="text"><i class="fa-solid fa-font"></i><span>Texto</span></button>
            <button type="button" class="sp-vstudio-tab ${s.activeTab === "trim" ? "is-active" : ""}" data-vs-tab="trim"><i class="fa-solid fa-scissors"></i><span>Corte</span></button>
            <button type="button" class="sp-vstudio-tab ${s.activeTab === "versions" ? "is-active" : ""}" data-vs-tab="versions"><i class="fa-solid fa-layer-group"></i><span>Versões</span></button>
          </nav>
          <div class="sp-vstudio-tab-body">
            ${renderStudioSidebarTab(s)}
          </div>
        </aside>

        <section class="sp-vstudio-workspace">
          <div class="sp-vstudio-preview-area">
            <div class="sp-vstudio-viewport-meta">
              <span>${escapeHtml(s.item.aspectRatio || "16:9")}</span>
              <span>·</span>
              <span>${escapeHtml(activeVer.modelName || "Kie.AI")}</span>
              <span>·</span>
              <span>${s.selectMode ? "Modo Seleção de Área IA" : "Modo Visualização"}</span>
            </div>
            <div class="sp-vstudio-stage" id="sp-vs-stage">
              <video class="sp-vstudio-video" id="sp-vs-video" src="${escapeHtml(activeVer.url)}" playsinline loop style="filter:${computedFilter}"></video>
              <div class="sp-vstudio-overlay-layer ${s.selectMode && !s.remaking ? "" : "is-disabled"}" id="sp-vs-overlay-layer">
                <div class="sp-vstudio-region-box" id="sp-vs-drag-box" ${s.pendingRect ? `style="left:${s.pendingRect.x}%;top:${s.pendingRect.y}%;width:${s.pendingRect.w}%;height:${s.pendingRect.h}%;"` : "hidden"}>
                  <span class="sp-vstudio-region-tag" id="sp-vs-region-tag">${escapeHtml(spatialLabel)}</span>
                </div>
              </div>
              <div class="sp-vstudio-text-overlay" id="sp-vs-text-preview" ${s.overlayText ? "" : "hidden"}>${escapeHtml(s.overlayText)}</div>

              <div class="sp-vstudio-remake-overlay" id="sp-vs-remake-overlay" ${s.remaking ? "" : "hidden"}>
                <i class="fa-solid fa-wand-magic-sparkles fa-spin" style="font-size:28px;color:#7ef9ff"></i>
                <strong>A IA está refazendo a cena com a área selecionada...</strong>
                <small id="sp-vs-remake-status">${escapeHtml(s.remakeStatus || "Preparando...")}</small>
                <div class="sp-vid-progress-bar" style="width:min(340px,80%)">
                  <div class="sp-vid-progress-fill" id="sp-vs-remake-fill" style="width:${s.remakePct || 15}%"></div>
                </div>
              </div>
            </div>

            <div class="sp-vstudio-area-prompt" id="sp-vs-area-prompt" ${s.pendingRect && !s.remaking ? "" : "hidden"}>
              <div class="sp-vstudio-area-prompt-head">
                <span><i class="fa-solid fa-sparkles"></i> Área marcada: <b id="sp-vs-prompt-region-lbl">${escapeHtml(spatialLabel)}</b></span>
                <span>A IA vai refazer a cena preservando o restante</span>
              </div>
              <div class="sp-vstudio-area-prompt-row">
                <input type="text" class="sp-vstudio-input" id="sp-vs-area-input" placeholder="Ex: adicionar um dragão voando no céu, colocar brilho neon azul..." />
                <button type="button" class="sp-vid-btn is-magic" id="sp-vs-area-apply">
                  <i class="fa-solid fa-wand-magic-sparkles"></i><span>Refazer cena</span>
                </button>
                <button type="button" class="sp-vid-btn" id="sp-vs-area-cancel">Limpar</button>
              </div>
            </div>
          </div>

          <footer class="sp-vstudio-timeline">
            <div class="sp-vstudio-tl-controls">
              <div class="sp-vstudio-tl-left">
                <button type="button" class="sp-vid-btn is-yes" id="sp-vs-play">
                  <i class="fa-solid fa-play"></i><span>Reproduzir</span>
                </button>
                <button type="button" class="sp-vid-btn" id="sp-vs-restart" title="Voltar ao início">
                  <i class="fa-solid fa-backward-step"></i>
                </button>
                <span class="sp-vstudio-timecode" id="sp-vs-timecode">00:00.0 / ${formatSec(s.duration)}</span>
              </div>
              <small style="color:rgba(206,222,248,0.62);font-size:11px;">Arraste sobre o vídeo para selecionar uma área · Salvo automaticamente</small>
            </div>

            <div class="sp-vstudio-ruler">
              <span>0.0s</span>
              <span>${(s.duration * 0.25).toFixed(1)}s</span>
              <span>${(s.duration * 0.5).toFixed(1)}s</span>
              <span>${(s.duration * 0.75).toFixed(1)}s</span>
              <span>${s.duration.toFixed(1)}s</span>
            </div>

            <div class="sp-vstudio-tracks" id="sp-vs-tracks">
              <div class="sp-vstudio-track-row">
                <span class="sp-vstudio-track-tag">V1</span>
                <div class="sp-vstudio-clip-bar" id="sp-vs-clip-bar" style="left:calc(54px + ${s.trimStart * 0.92}%);width:calc(${Math.max(5, s.trimEnd - s.trimStart) * 0.92}%);">
                  <i class="fa-solid fa-film" style="margin-right:6px"></i> ${escapeHtml(activeVer.label)}
                </div>
              </div>
              <div class="sp-vstudio-track-row">
                <span class="sp-vstudio-track-tag" style="color:#f472b6">IA</span>
                ${s.versions.length > 1
                  ? s.versions.slice(1).map((v, i) => `<div class="sp-vstudio-ai-bar" style="left:calc(54px + ${Math.min(68, i * 22)}%);width:24%;">✨ ${escapeHtml(v.label)}</div>`).join("")
                  : `<span>Selecione uma área no vídeo acima para gerar nova cena IA</span>`}
              </div>
              <div class="sp-vstudio-playhead" id="sp-vs-playhead" style="left:0%"></div>
            </div>
          </footer>
        </section>
      </div>
    `;

    wireStudioEvents();
  }

  function wireStudioEvents() {
    const s = studioSession;
    const video = studioOverlay.querySelector("#sp-vs-video");
    const playBtn = studioOverlay.querySelector("#sp-vs-play");
    const timecode = studioOverlay.querySelector("#sp-vs-timecode");
    const playhead = studioOverlay.querySelector("#sp-vs-playhead");
    const tracks = studioOverlay.querySelector("#sp-vs-tracks");
    const layer = studioOverlay.querySelector("#sp-vs-overlay-layer");
    const dragBox = studioOverlay.querySelector("#sp-vs-drag-box");
    const regionTag = studioOverlay.querySelector("#sp-vs-region-tag");
    const areaPromptBox = studioOverlay.querySelector("#sp-vs-area-prompt");
    const areaInput = studioOverlay.querySelector("#sp-vs-area-input");
    const promptRegionLbl = studioOverlay.querySelector("#sp-vs-prompt-region-lbl");

    if (video) {
      video.playbackRate = s.speed;
      video.addEventListener("loadedmetadata", () => {
        if (video.duration && isFinite(video.duration)) s.duration = video.duration;
        if (timecode) timecode.textContent = `${formatSec(video.currentTime)} / ${formatSec(s.duration)}`;
      });
      video.addEventListener("timeupdate", () => {
        const dur = Math.max(0.1, s.duration || video.duration || 6);
        const startSec = (s.trimStart / 100) * dur;
        const endSec = (s.trimEnd / 100) * dur;
        if (video.currentTime < startSec) video.currentTime = startSec;
        if (video.currentTime > endSec) video.currentTime = startSec;
        const pct = Math.min(100, Math.max(0, (video.currentTime / dur) * 100));
        if (playhead) playhead.style.left = `${pct}%`;
        if (timecode) timecode.textContent = `${formatSec(video.currentTime)} / ${formatSec(dur)}`;
      });
    }

    studioOverlay.querySelector("#sp-vs-close")?.addEventListener("click", closeVideoStudio);
    studioOverlay.querySelector("#sp-vs-open-lib")?.addEventListener("click", () => {
      closeVideoStudio();
      openLibraryModal(s.item.chatId);
    });
    studioOverlay.querySelector("#sp-vs-toggle-ab")?.addEventListener("click", () => {
      s.activeVersionIdx = s.activeVersionIdx === 0 ? s.versions.length - 1 : 0;
      persistStudioNow();
      renderStudioDom();
    });

    studioOverlay.querySelectorAll("[data-vs-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        s.activeTab = btn.dataset.vsTab || "area";
        renderStudioDom();
      });
    });

    studioOverlay.querySelectorAll("[data-vs-ver]").forEach((btn) => {
      btn.addEventListener("click", () => {
        s.activeVersionIdx = Number(btn.dataset.vsVer) || 0;
        persistStudioNow();
        renderStudioDom();
      });
    });

    studioOverlay.querySelector("#sp-vs-remake-model")?.addEventListener("change", (ev) => {
      s.remakeModelId = ev.target.value || "grok-imagine";
    });

    playBtn?.addEventListener("click", () => {
      if (!video) return;
      if (video.paused) {
        video.play().catch(() => {});
        playBtn.innerHTML = `<i class="fa-solid fa-pause"></i><span>Pausar</span>`;
      } else {
        video.pause();
        playBtn.innerHTML = `<i class="fa-solid fa-play"></i><span>Reproduzir</span>`;
      }
    });

    studioOverlay.querySelector("#sp-vs-restart")?.addEventListener("click", () => {
      if (video) video.currentTime = (s.trimStart / 100) * (s.duration || 6);
    });

    tracks?.addEventListener("click", (ev) => {
      if (!video) return;
      const rect = tracks.getBoundingClientRect();
      const pct = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
      const dur = Math.max(0.1, s.duration || video.duration || 6);
      video.currentTime = pct * dur;
    });

    const applyVisuals = () => {
      const fObj = STUDIO_FILTERS.find((f) => f.id === s.filter) || STUDIO_FILTERS[0];
      const css = `${fObj.css === "none" ? "" : fObj.css} brightness(${s.brightness}%) contrast(${s.contrast}%)`.trim();
      if (video) video.style.filter = css;
      persistStudioNow();
    };

    studioOverlay.querySelectorAll("[data-vs-filter]").forEach((btn) => {
      btn.addEventListener("click", () => {
        s.filter = btn.dataset.vsFilter || "none";
        studioOverlay.querySelectorAll("[data-vs-filter]").forEach((b) => b.classList.toggle("is-active", b === btn));
        applyVisuals();
      });
    });

    studioOverlay.querySelector("#sp-vs-bri")?.addEventListener("input", (ev) => {
      s.brightness = Number(ev.target.value) || 100;
      const el = studioOverlay.querySelector("#sp-vs-bri-val");
      if (el) el.textContent = `${s.brightness}%`;
      applyVisuals();
    });
    studioOverlay.querySelector("#sp-vs-con")?.addEventListener("input", (ev) => {
      s.contrast = Number(ev.target.value) || 100;
      const el = studioOverlay.querySelector("#sp-vs-con-val");
      if (el) el.textContent = `${s.contrast}%`;
      applyVisuals();
    });
    studioOverlay.querySelector("#sp-vs-spd")?.addEventListener("input", (ev) => {
      s.speed = Number(ev.target.value) || 1;
      if (video) video.playbackRate = s.speed;
      const el = studioOverlay.querySelector("#sp-vs-spd-val");
      if (el) el.textContent = `${s.speed}x`;
      persistStudioNow();
    });
    studioOverlay.querySelector("#sp-vs-in")?.addEventListener("input", (ev) => {
      s.trimStart = Math.min(s.trimEnd - 10, Number(ev.target.value) || 0);
      const el = studioOverlay.querySelector("#sp-vs-in-val");
      if (el) el.textContent = `${s.trimStart}%`;
      const bar = studioOverlay.querySelector("#sp-vs-clip-bar");
      if (bar) { bar.style.left = `${s.trimStart}%`; bar.style.width = `${Math.max(5, s.trimEnd - s.trimStart)}%`; }
      persistStudioNow();
    });
    studioOverlay.querySelector("#sp-vs-out")?.addEventListener("input", (ev) => {
      s.trimEnd = Math.max(s.trimStart + 10, Number(ev.target.value) || 100);
      const el = studioOverlay.querySelector("#sp-vs-out-val");
      if (el) el.textContent = `${s.trimEnd}%`;
      const bar = studioOverlay.querySelector("#sp-vs-clip-bar");
      if (bar) { bar.style.left = `${s.trimStart}%`; bar.style.width = `${Math.max(5, s.trimEnd - s.trimStart)}%`; }
      persistStudioNow();
    });
    studioOverlay.querySelector("#sp-vs-text")?.addEventListener("input", (ev) => {
      s.overlayText = ev.target.value || "";
      const preview = studioOverlay.querySelector("#sp-vs-text-preview");
      if (preview) {
        preview.textContent = s.overlayText;
        preview.hidden = !s.overlayText.trim();
      }
      persistStudioNow();
    });

    studioOverlay.querySelector("#sp-vs-toggle-select")?.addEventListener("click", () => {
      s.selectMode = !s.selectMode;
      renderStudioDom();
    });

    // Arrastar para selecionar área com spotlight e pausa automática no frame
    let dragging = false;
    let startX = 0;
    let startY = 0;
    layer?.addEventListener("pointerdown", (ev) => {
      if (!s.selectMode || s.remaking) return;
      try { video?.pause?.(); } catch {}
      if (playBtn) playBtn.innerHTML = `<i class="fa-solid fa-play"></i><span>Reproduzir</span>`;
      const rect = layer.getBoundingClientRect();
      dragging = true;
      startX = ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100;
      startY = ((ev.clientY - rect.top) / Math.max(1, rect.height)) * 100;
      s.pendingRect = { x: startX, y: startY, w: 0, h: 0 };
      if (dragBox) {
        dragBox.hidden = false;
        dragBox.style.left = `${startX}%`;
        dragBox.style.top = `${startY}%`;
        dragBox.style.width = "0%";
        dragBox.style.height = "0%";
      }
    });

    layer?.addEventListener("pointermove", (ev) => {
      if (!dragging || !dragBox) return;
      const rect = layer.getBoundingClientRect();
      const curX = Math.max(0, Math.min(100, ((ev.clientX - rect.left) / Math.max(1, rect.width)) * 100));
      const curY = Math.max(0, Math.min(100, ((ev.clientY - rect.top) / Math.max(1, rect.height)) * 100));
      const x = Math.min(startX, curX);
      const y = Math.min(startY, curY);
      const w = Math.abs(curX - startX);
      const h = Math.abs(curY - startY);
      s.pendingRect = { x, y, w, h };
      dragBox.style.left = `${x}%`;
      dragBox.style.top = `${y}%`;
      dragBox.style.width = `${w}%`;
      dragBox.style.height = `${h}%`;
      const lbl = describeSpatialRegion(s.pendingRect).labelPt;
      if (regionTag) regionTag.textContent = lbl;
      if (promptRegionLbl) promptRegionLbl.textContent = lbl;
    });

    const finishDrag = () => {
      if (!dragging) return;
      dragging = false;
      if (s.pendingRect && s.pendingRect.w > 4 && s.pendingRect.h > 4) {
        if (areaPromptBox) areaPromptBox.hidden = false;
        areaInput?.focus();
      } else {
        s.pendingRect = null;
        if (dragBox) dragBox.hidden = true;
      }
    };
    window.addEventListener("pointerup", finishDrag);

    studioOverlay.querySelector("#sp-vs-area-cancel")?.addEventListener("click", () => {
      s.pendingRect = null;
      if (dragBox) dragBox.hidden = true;
      if (areaPromptBox) areaPromptBox.hidden = true;
    });

    const applyAreaAi = () => {
      const txt = String(areaInput?.value || "").trim();
      if (!txt || !s.pendingRect) return;
      void runSceneRemakeWithArea(txt, s.pendingRect);
    };
    studioOverlay.querySelector("#sp-vs-area-apply")?.addEventListener("click", applyAreaAi);
    areaInput?.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") { ev.preventDefault(); applyAreaAi(); }
    });
  }

  // ==========================================================================
  // 3. FLUXO 100% CONVERSACIONAL DE VÍDEO NO CHAT (IA conhece cada modelo + sem spam)
  // ==========================================================================
  function normalizeConfigForModel(state, model) {
    if (!model) return;
    const id = String(model.id || "").toLowerCase();
    const wantMax = Boolean(state.wantMaxRes) || /1080|4k|pro/i.test(String(state.resolution || ""));

    if (id.includes("grok-imagine")) {
      state.duration = state.duration >= 10 ? 10 : 6;
      state.resolution = wantMax ? "1080p" : "720p";
      state.mode = "normal";
    } else if (id.includes("veo")) {
      state.duration = 8;
      state.aspectRatio = state.aspectRatio === "9:16" ? "9:16" : "16:9";
      state.resolution = wantMax ? "1080p" : "720p";
      state.mode = "fast";
    } else if (id.includes("kling")) {
      state.duration = state.duration >= 10 ? 10 : 5;
      state.mode = wantMax ? "pro" : "std";
      state.resolution = wantMax ? "1080p" : "720p";
    } else if (id.includes("hailuo") || id.includes("minimax")) {
      state.duration = state.duration >= 10 ? 10 : 6;
      state.resolution = wantMax ? "1080P" : "768P";
      state.mode = "standard";
    } else if (id.includes("pixverse")) {
      state.duration = state.duration >= 8 ? 8 : 5;
      state.resolution = wantMax ? "1080p" : "720p";
      state.mode = "standard";
    } else if (id.includes("wan")) {
      state.duration = state.duration >= 10 ? 10 : 5;
      state.resolution = wantMax ? "1080p" : "720p";
      state.mode = "standard";
    } else {
      state.duration = state.duration >= 10 ? 10 : 5;
      state.resolution = wantMax ? "1080p" : "720p";
      state.mode = "standard";
    }
  }

  function cleanMetaPhrases(text) {
    return String(text || "")
      .replace(/\b(?:vamos\s+criar|quero\s+criar|quero\s+gerar|pode\s+gerar|por\s+favor)\s+(?:um|uma|[1-4])?\s*(?:v[ií]deos?|clipe|cena)?\b[.,!?]*/gi, "")
      .replace(/^(?:gera|gere|gerar|cria|crie|criar|faz|fa[çc]a|fazer)\s+(?:pra\s+mim\s+)?(?:um|uma|[1-4])?\s*(?:v[ií]deos?|clipe|cena)\s*(?:de|sobre|mostrando|com)?\s*/i, "")
      .replace(/,?\s*\b(?:deixa|coloca|bota|em|na)?\s*(?:com\s+o\s+|na\s+)?(?:m[áa]ximo\s+de\s+resolu[çc][ãa]o(?:\s+poss[íi]vel)?|resolu[çc][ãa]o\s+m[áa]xima|melhor\s+qualidade(?:\s+poss[íi]vel)?|1080p|4k|full\s*hd)\b[.,!?]*/gi, "")
      .replace(/\s{2,}/g, " ")
      .replace(/^[,.\s-]+|[,.\s-]+$/g, "")
      .trim();
  }

  function craftOptimizedPrompt(rawIdea, { aspectRatio, duration, resolution }) {
    const clean = cleanMetaPhrases(rawIdea);
    if (!clean) {
      return "Aguardando você descrever a cena do vídeo no chat para eu montar o prompt ideal.";
    }
    const lower = clean.toLowerCase();
    const orientation =
      aspectRatio === "9:16"
        ? "vertical 9:16 framing"
        : aspectRatio === "1:1"
          ? "balanced 1:1 framing"
          : "widescreen 16:9 framing";

    // Respeita o estilo artístico real pedido pelo usuário (nunca mistura photorealistic com pixel art!)
    let style = "cinematic lighting, smooth camera movement, rich colors, sharp details";
    if (/pixel\s*art|8-?bit|16-?bit|32-?bit|retro\s*game/i.test(lower)) {
      style = "crisp detailed pixel art animation, handcrafted sprite aesthetic, vibrant retro color palette, smooth fluid pixel motion, sharp pixel edges";
    } else if (/anime|mang[áa]|ghibli/i.test(lower)) {
      style = "high-budget anime animation style, expressive lighting, fluid sakuga motion, vibrant cel-shaded colors";
    } else if (/cartoon|desenho|2d/i.test(lower)) {
      style = "stylized 2D animation, clean linework, expressive motion, vivid colors";
    } else if (/3d|pixar|blender|unreal|cgi/i.test(lower)) {
      style = "high-end 3D CGI animation, volumetric lighting, global illumination, smooth camera tracking";
    } else if (/cyberpunk|neon|futurist/i.test(lower)) {
      style = "cyberpunk neon atmosphere, wet reflective streets, volumetric glow, smooth cinematic tracking shot";
    }

    const resTag = /1080|4k/i.test(String(resolution || "")) ? "maximum crispness and high detail" : "clean HD detail";
    return `${clean}. ${orientation}, ${duration}s fluid sequence, ${style}, ${resTag}.`;
  }

  function detectVideoIntent(text) {
    const raw = String(text || "").trim();
    if (!raw) return null;
    const t = raw.toLowerCase();
    if (/youtube\.com|youtu\.be|baixar\s+v[ií]deo|download\s+de\s+v[ií]deo/i.test(t)) return null;

    const wantsVideo =
      /\b(gera|gere|gerar|cria|crie|criar|faz|fa[çc]a|fazer|produz|produza|renderiza|renderizar)\b[\s\S]{0,40}\b(v[ií]deo|v[ií]deos|clipe|anima[çc][ãa]o|shorts|reels|cena)\b/i.test(t) ||
      /\b(v[ií]deo|v[ií]deos)\b[\s\S]{0,30}\b(com\s+ia|por\s+ia|usando\s+(?:kling|veo|wan|pixverse|hailuo|grok|magi|ltx|muse|gemini|happy))/i.test(t);

    if (!wantsVideo) return null;

    let count = 1;
    const countMatch = t.match(/\b([1-4])\s*(?:v[ií]deos?|varia[çc][õo]es|op[çc][õo]es|vers[õo]es)\b/i);
    if (countMatch) count = Math.max(1, Math.min(4, Number(countMatch[1]) || 1));

    let duration = 5;
    const durMatch = t.match(/\b(3|4|5|6|8|10)\s*(?:s|seg|segundos?)\b/i);
    if (durMatch) duration = Number(durMatch[1]) || 5;

    let aspectRatio = "16:9";
    if (/\b(9:16|vertical|shorts|reels|tiktok|em\s*p[ée])\b/i.test(t)) aspectRatio = "9:16";
    else if (/\b(1:1|quadrado)\b/i.test(t)) aspectRatio = "1:1";

    const wantMaxRes = /\b(1080p|full\s*hd|4k|alta\s*qualidade|m[áa]ximo\s+de\s+resolu[çc][ãa]o|resolu[çc][ãa]o\s+m[áa]xima|melhor\s+qualidade)\b/i.test(t);
    const resolution = wantMaxRes ? "1080p" : "720p";

    let matchedModel = null;
    for (const m of VIDEO_MODELS) {
      if (t.includes(m.name.toLowerCase())) {
        matchedModel = m;
        break;
      }
    }

    const rawIdea = cleanMetaPhrases(raw);

    return {
      rawIdea,
      prompt: craftOptimizedPrompt(rawIdea, { aspectRatio, duration, resolution }),
      count,
      duration,
      aspectRatio,
      resolution,
      wantMaxRes,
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
    const chatId = String(options.chatId || "geral");
    const chatTitle = String(options.chatTitle || "Chat de Vídeo IA");
    const callbacks = {
      onAssistantMessage: typeof options.onAssistantMessage === "function" ? options.onAssistantMessage : () => {},
      onScrollBottom: typeof options.onScrollBottom === "function" ? options.onScrollBottom : () => {}
    };

    // Remove molde anterior neste mesmo chat para nunca fazer spam!
    const prevDraft = activeDraftByChat.get(chatId);
    if (prevDraft?.cardEl && prevDraft.cardEl.parentNode) {
      prevDraft.cardEl.remove();
    }

    const state = {
      chatId,
      chatTitle,
      selectedModel: options.matchedModel && !options.matchedModel.soon ? options.matchedModel : null,
      rawIdea: options.rawIdea || "",
      prompt: options.prompt || "",
      count: options.count || 1,
      duration: options.duration || 5,
      aspectRatio: options.aspectRatio || "16:9",
      resolution: options.resolution || "720p",
      wantMaxRes: Boolean(options.wantMaxRes),
      mode: options.mode || "standard",
      imageUrl: options.imageUrl || "",
      category: "Todos",
      search: "",
      pickerExpanded: !(options.matchedModel && !options.matchedModel.soon),
      status: options.matchedModel && !options.matchedModel.soon ? "awaiting_auth" : "choosing",
      jobs: [],
      lastSavedLibraryItem: null
    };
    if (state.selectedModel) {
      normalizeConfigForModel(state, state.selectedModel);
      state.prompt = craftOptimizedPrompt(state.rawIdea, state);
    }

    const card = document.createElement("div");
    card.className = "sp-vid-card";
    container.appendChild(card);

    function render() {
      const filteredModels = VIDEO_MODELS.filter((m) => {
        if (state.category !== "Todos" && m.category !== state.category) return false;
        if (state.search && !m.name.toLowerCase().includes(state.search.toLowerCase())) return false;
        return true;
      });

      const modelLabel = state.selectedModel ? state.selectedModel.name : "Selecione o modelo acima";
      const showAuth = Boolean(state.selectedModel) && state.status !== "running" && state.status !== "done";

      card.innerHTML = `
        <div class="sp-vid-head">
          <div class="sp-vid-title-wrap">
            <span class="sp-vid-icon"><i class="fa-solid fa-clapperboard" aria-hidden="true"></i></span>
            <div>
              <h4>Molde IA · Geração de Vídeo</h4>
              <small>${state.selectedModel ? `Modelo escolhido: ${escapeHtml(state.selectedModel.name)} (${escapeHtml(state.selectedModel.price)})` : "Escolha o modelo abaixo — a IA configura todos os parâmetros e o prompt por você"}</small>
            </div>
          </div>
          <span class="sp-vid-badge">${VIDEO_MODELS.length} modelos · Kie.AI</span>
        </div>

        ${state.selectedModel && !state.pickerExpanded ? `
          <div class="sp-vid-selected-bar">
            <div>
              <strong>${escapeHtml(state.selectedModel.name)}</strong>
              <small>${escapeHtml(state.selectedModel.price)}</small>
            </div>
            <button type="button" class="sp-vid-btn" id="sp-vid-change-model" style="height:28px;font-size:11px;padding:0 10px;">
              <i class="fa-solid fa-sliders"></i><span>Trocar modelo</span>
            </button>
          </div>
        ` : `
          <div class="sp-vid-filter-bar">
            <input type="text" class="sp-vid-search" id="sp-vid-search" placeholder="Filtrar modelo (Kling, Veo 3.1, Wan, Grok, PixVerse, Hailuo...)" value="${escapeHtml(state.search)}" />
            <div class="sp-vid-cats">
              ${CATEGORIES.map((c) => `<button type="button" class="sp-vid-cat-btn ${state.category === c ? "is-active" : ""}" data-cat="${escapeHtml(c)}">${escapeHtml(c)}</button>`).join("")}
            </div>
          </div>

          <div class="sp-vid-models-grid">
            ${filteredModels.map((m) => {
              const selected = state.selectedModel?.id === m.id;
              return `
                <button type="button" class="sp-vid-model-item ${selected ? "is-selected" : ""} ${m.soon ? "is-soon" : ""}" data-model-id="${escapeHtml(m.id)}" ${m.soon ? "disabled" : ""}>
                  <div class="sp-vid-model-top">
                    <span class="sp-vid-model-name">${escapeHtml(m.name)}</span>
                    ${m.recommended ? `<span class="sp-vid-model-rec">Sugerido</span>` : ""}
                  </div>
                  <span class="sp-vid-model-price">${escapeHtml(m.price)}</span>
                </button>
              `;
            }).join("")}
          </div>
        `}

        <div class="sp-vid-ai-plan">
          <div class="sp-vid-ai-plan-head">
            <span><i class="fa-solid fa-wand-magic-sparkles"></i> Configuração automática pela IA</span>
            <span>Ajuste conversando no chat</span>
          </div>
          <div class="sp-vid-ai-pills">
            <span class="sp-vid-ai-pill">${state.count} ${state.count === 1 ? "vídeo" : "vídeos"}</span>
            <span class="sp-vid-ai-pill">${escapeHtml(state.aspectRatio)}</span>
            <span class="sp-vid-ai-pill">${state.duration}s</span>
            <span class="sp-vid-ai-pill">${escapeHtml(state.resolution)}</span>
          </div>
          <div class="sp-vid-ai-prompt-box">
            <small>Prompt otimizado gerado pela IA para o modelo</small>
            ${escapeHtml(state.prompt)}
          </div>
        </div>

        ${showAuth ? `
          <div class="sp-vid-auth-card">
            <div class="sp-vid-auth-text">
              <strong>O modelo pode gerar "${state.count}" ${state.count === 1 ? "vídeo" : "vídeos"} usando "${escapeHtml(modelLabel)}" para você?</strong>
              <small>${escapeHtml(state.aspectRatio)} · ${state.duration}s · ${escapeHtml(state.resolution)} · ${escapeHtml(state.selectedModel.price)}</small>
            </div>
            <div class="sp-vid-auth-actions">
              <button type="button" class="sp-vid-btn is-yes" id="sp-vid-auth-yes">
                <i class="fa-solid fa-check"></i><span>Sim</span>
              </button>
              <button type="button" class="sp-vid-btn is-always" id="sp-vid-auth-always">
                <i class="fa-solid fa-check-double"></i><span>Sim e não perguntar neste chat novamente</span>
              </button>
              <button type="button" class="sp-vid-btn is-deny" id="sp-vid-auth-deny">
                <i class="fa-solid fa-xmark"></i><span>Recusar</span>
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
      card.querySelector("#sp-vid-search")?.addEventListener("input", (ev) => {
        state.search = ev.target.value || "";
        const pos = ev.target.selectionStart || state.search.length;
        render();
        const nextSearch = card.querySelector("#sp-vid-search");
        if (nextSearch) { nextSearch.focus(); nextSearch.setSelectionRange(pos, pos); }
      });

      card.querySelectorAll(".sp-vid-cat-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          state.category = btn.dataset.cat || "Todos";
          render();
        });
      });

      card.querySelector("#sp-vid-change-model")?.addEventListener("click", () => {
        state.pickerExpanded = true;
        render();
      });

      card.querySelectorAll(".sp-vid-model-item").forEach((btn) => {
        btn.addEventListener("click", () => {
          const found = VIDEO_MODELS.find((m) => m.id === btn.dataset.modelId);
          if (!found || found.soon) return;
          state.selectedModel = found;
          state.pickerExpanded = false;
          normalizeConfigForModel(state, found);
          state.prompt = craftOptimizedPrompt(state.rawIdea, state);
          state.status = "awaiting_auth";
          render();
          if (autoApprovedChats.has(state.chatId) && state.rawIdea) {
            void startGeneration();
          }
        });
      });

      card.querySelector("#sp-vid-auth-yes")?.addEventListener("click", () => void startGeneration());
      card.querySelector("#sp-vid-auth-always")?.addEventListener("click", () => {
        autoApprovedChats.add(state.chatId);
        void startGeneration();
      });
      card.querySelector("#sp-vid-auth-deny")?.addEventListener("click", () => {
        state.status = "denied";
        const chosen = state.selectedModel?.name || "o modelo selecionado";
        render();
        callbacks.onAssistantMessage(
          `Entendido, geração com **${chosen}** recusada! 👍\n\nPode me contar o motivo da recusa? Se quiser, eu troco o modelo, mudo o estilo do prompt, ajusto para vertical/horizontal ou altero a duração — é só me falar aqui no chat.`
        );
      });
    }

    function renderJobs() {
      const list = card.querySelector("#sp-vid-jobs-list");
      if (!list) return;
      if (!state.jobs.length) { list.innerHTML = ""; return; }

      list.innerHTML = state.jobs.map((job, idx) => {
        if (job.state === "success" && job.videoUrl) {
          return `
            <div class="sp-vid-job-item">
              <div class="sp-vid-job-top">
                <span><i class="fa-solid fa-circle-check" style="color:#34d399"></i> Vídeo #${idx + 1} · ${escapeHtml(job.modelName)} · Salvo na Biblioteca</span>
                <div class="sp-vid-job-actions">
                  <button type="button" class="sp-vid-btn is-magic" data-open-studio-job="${idx}">
                    <i class="fa-solid fa-wand-magic-sparkles"></i><span>Abrir no Studio</span>
                  </button>
                  <a class="sp-vid-btn" href="${escapeHtml(job.videoUrl)}" target="_blank" rel="noopener noreferrer" download>
                    <i class="fa-solid fa-download"></i><span>Baixar</span>
                  </a>
                </div>
              </div>
              <video class="sp-vid-player" src="${escapeHtml(job.videoUrl)}" controls playsinline preload="metadata"></video>
            </div>
          `;
        }
        if (job.state === "fail") {
          const alts = getSuggestedFallbacks(job.modelId, 4);
          return `
            <div class="sp-vid-error-box">
              <div><strong><i class="fa-solid fa-triangle-exclamation"></i> Falha no Vídeo #${idx + 1} (${escapeHtml(job.modelName)}):</strong> ${escapeHtml(job.error || "Erro na API.")}</div>
              <div>Sugestões da IA para tentar agora:</div>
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

      list.querySelectorAll("[data-open-studio-job]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const j = state.jobs[Number(btn.dataset.openStudioJob)];
          if (j?.libraryItem) openVideoStudio(j.libraryItem);
        });
      });

      list.querySelectorAll(".sp-vid-fallback-chip").forEach((btn) => {
        btn.addEventListener("click", () => {
          const alt = VIDEO_MODELS.find((m) => m.id === btn.dataset.fallbackId);
          if (!alt) return;
          state.selectedModel = alt;
          normalizeConfigForModel(state, alt);
          state.prompt = craftOptimizedPrompt(state.rawIdea, state);
          state.status = "awaiting_auth";
          state.jobs = [];
          render();
          if (autoApprovedChats.has(state.chatId) && state.rawIdea) void startGeneration();
        });
      });
    }

    async function startGeneration() {
      const model = state.selectedModel;
      if (!model || model.soon) return;
      if (!state.rawIdea) {
        callbacks.onAssistantMessage("Me conte aqui no chat o que você quer que aconteça no vídeo antes de eu gerar!");
        return;
      }
      normalizeConfigForModel(state, model);
      state.prompt = craftOptimizedPrompt(state.rawIdea, state);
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
        libraryItem: null,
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
                prompt: state.prompt,
                aspectRatio: state.aspectRatio,
                duration: state.duration,
                resolution: state.resolution,
                mode: state.mode,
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
                job.libraryItem = addLibraryItem({
                  chatId: state.chatId,
                  chatTitle: state.chatTitle,
                  type: "video",
                  title: state.rawIdea.slice(0, 64) || `Vídeo ${model.name}`,
                  url: job.videoUrl,
                  modelName: model.name,
                  prompt: state.prompt,
                  aspectRatio: state.aspectRatio,
                  duration: state.duration
                });
                state.lastSavedLibraryItem = job.libraryItem;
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
            job.error = "Tempo limite excedido ao aguardar o vídeo.";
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
          `⚠️ O modelo **${model.name}** retornou um erro (\`${firstError}\`).\n\nRecomendo tentar com ${alts} — você pode clicar direto nas sugestões do card acima!`
        );
      } else {
        callbacks.onAssistantMessage(
          `✨ Vídeo pronto e salvo automaticamente na pasta **${state.chatTitle}** da sua **Biblioteca**! Você pode clicar em **Abrir no Studio** ou me pedir *"abre no studio"* para editar e selecionar áreas com IA.`
        );
      }
      callbacks.onScrollBottom();
    }

    const controller = {
      state,
      cardEl: card,
      moveToContainer(newHolder) {
        if (!newHolder) return;
        if (card.parentNode) card.parentNode.removeChild(card);
        newHolder.appendChild(card);
        render();
      },
      applyFollowup(text, newHolder = null) {
        const t = String(text || "").toLowerCase();
        // Pedido para abrir o Studio direto pelo chat
        if (/\b(abre|abra|abrir|editar|edita|entrar)\b[\s\S]{0,25}\b(studio|est[úu]dio)\b/i.test(t)) {
          const item = state.lastSavedLibraryItem || loadLibrary().items.find((x) => x.chatId === state.chatId && x.type === "video") || loadLibrary().items.find((x) => x.type === "video");
          if (item) {
            openVideoStudio(item);
            return { message: `Abri o **Modo Studio** com o vídeo **${item.title}**! Você pode selecionar qualquer área na preview para pedir adições à IA e tudo será salvo automaticamente ao fechar.`, moved: false };
          }
        }

        let changed = [];
        for (const m of VIDEO_MODELS) {
          if (!m.soon && t.includes(m.name.toLowerCase())) {
            state.selectedModel = m;
            changed.push(`modelo **${m.name}**`);
            break;
          }
        }
        const countM = t.match(/\b([1-4])\s*(?:v[ií]deos?|varia[çc][õo]es)\b/i);
        if (countM) { state.count = Number(countM[1]); changed.push(`**${state.count} vídeo(s)**`); }
        const durM = t.match(/\b(5|6|8|10)\s*(?:s|seg|segundos?)\b/i);
        if (durM) { state.duration = Number(durM[1]); changed.push(`duração **${state.duration}s**`); }
        if (/\b(9:16|vertical|shorts|reels)\b/i.test(t)) { state.aspectRatio = "9:16"; changed.push("proporção **9:16**"); }
        else if (/\b(16:9|horizontal|youtube)\b/i.test(t)) { state.aspectRatio = "16:9"; changed.push("proporção **16:9**"); }
        else if (/\b(1:1|quadrado)\b/i.test(t)) { state.aspectRatio = "1:1"; changed.push("proporção **1:1**"); }
        if (/\b(1080p|full\s*hd|4k|m[áa]ximo\s+de\s+resolu[çc][ãa]o|resolu[çc][ãa]o\s+m[áa]xima|melhor\s+qualidade)\b/i.test(t)) {
          state.wantMaxRes = true;
          state.resolution = "1080p";
          changed.push("resolução máxima (**1080p / Pro**)");
        }

        const cleanedIdea = cleanMetaPhrases(text);
        if (cleanedIdea && cleanedIdea.length > 4 && !/\b(oi|ol[áa]|obrigado)\b/i.test(t)) {
          state.rawIdea = state.rawIdea && !/\b(cria|gera|faz)\s+(?:um\s+)?v[ií]deo/i.test(t)
            ? `${state.rawIdea}. ${cleanedIdea}`.slice(0, 420)
            : cleanedIdea;
          changed.push("cena e prompt otimizados");
        }
        if (!changed.length) return null;

        if (state.selectedModel) normalizeConfigForModel(state, state.selectedModel);
        state.prompt = craftOptimizedPrompt(state.rawIdea, state);
        state.status = state.selectedModel ? "awaiting_auth" : "choosing";
        state.jobs = [];
        if (newHolder) controller.moveToContainer(newHolder);
        else render();

        return {
          message: `Atualizei o molde de vídeo (${changed.join(", ")}) já ajustado para a API do modelo${state.selectedModel ? ` **${state.selectedModel.name}**` : ""}. Confira abaixo:`,
          moved: true
        };
      }
    };

    activeDraftByChat.set(chatId, controller);
    render();
    return controller;
  }

  // ==========================================================================
  // 4. VISÃO DE VÍDEO ENVIADO + CORTE AUTOMÁTICO DE SILÊNCIOS (JUMP-CUT IA)
  // ==========================================================================
  const activeUploadedVideoByChat = new Map();

  function extractVideoKeyframes(videoUrl) {
    return new Promise((resolve) => {
      const v = document.createElement("video");
      v.muted = true;
      v.playsInline = true;
      v.preload = "auto";
      v.src = videoUrl;

      const finish = (meta) => {
        try { v.removeAttribute("src"); v.load(); } catch {}
        resolve(meta);
      };

      const timeout = setTimeout(() => finish({ duration: 0, width: 1280, height: 720, aspectRatio: "16:9", frames: [] }), 9000);

      v.addEventListener("loadedmetadata", async () => {
        const duration = isFinite(v.duration) && v.duration > 0 ? v.duration : 0;
        const width = v.videoWidth || 1280;
        const height = v.videoHeight || 720;
        const ratio = width / Math.max(1, height);
        const aspectRatio = ratio < 0.8 ? "9:16" : ratio > 1.25 ? "16:9" : "1:1";

        const canvas = document.createElement("canvas");
        const cw = 320;
        const ch = Math.max(120, Math.round((cw / Math.max(1, width)) * height));
        canvas.width = cw;
        canvas.height = ch;
        const ctx = canvas.getContext("2d");

        const stamps = duration > 0.8
          ? [0.15, duration * 0.2, duration * 0.4, duration * 0.6, duration * 0.8, Math.max(0.2, duration - 0.2)]
          : [0.05];
        const frames = [];

        for (const ts of stamps) {
          try {
            const clampedTs = Math.min(Math.max(0, ts), Math.max(0, duration - 0.05));
            await new Promise((res) => {
              const onSeek = () => { v.removeEventListener("seeked", onSeek); res(); };
              v.addEventListener("seeked", onSeek, { once: true });
              v.currentTime = clampedTs;
              setTimeout(res, 900);
            });
            ctx.drawImage(v, 0, 0, cw, ch);
            frames.push({ time: Number(clampedTs.toFixed(2)), dataUrl: canvas.toDataURL("image/jpeg", 0.72) });
          } catch {}
        }

        clearTimeout(timeout);
        finish({ duration, width, height, aspectRatio, frames });
      }, { once: true });

      v.addEventListener("error", () => {
        clearTimeout(timeout);
        finish({ duration: 0, width: 1280, height: 720, aspectRatio: "16:9", frames: [] });
      }, { once: true });
    });
  }

  async function detectSpeechSegmentsFromFile(file, fallbackDuration = 0) {
    try {
      const AudioCtx = window.AudioContext || window.webkitAudioContext;
      if (!AudioCtx || !file) return null;
      const arrayBuf = await file.arrayBuffer();
      const ctx = new AudioCtx();
      const audioBuf = await ctx.decodeAudioData(arrayBuf.slice(0));
      const ch = audioBuf.getChannelData(0);
      const sr = audioBuf.sampleRate;
      const duration = audioBuf.duration || fallbackDuration;
      try { await ctx.close(); } catch {}

      const winSec = 0.08; // janela de 80ms
      const winSamples = Math.max(1, Math.floor(sr * winSec));
      const energies = [];
      let maxRms = 0;

      for (let i = 0; i < ch.length; i += winSamples) {
        let sum = 0;
        const end = Math.min(ch.length, i + winSamples);
        for (let j = i; j < end; j++) sum += ch[j] * ch[j];
        const rms = Math.sqrt(sum / Math.max(1, end - i));
        energies.push(rms);
        if (rms > maxRms) maxRms = rms;
      }

      if (maxRms < 0.004) {
        return { segments: [{ start: 0, end: duration }], removedSeconds: 0, silencesCount: 0, duration };
      }

      // Limiar adaptativo suave (8.5% do pico ou 0.015)
      const threshold = Math.max(0.014, maxRms * 0.085);
      const minSilenceWins = Math.ceil(0.45 / winSec);
      const padSec = 0.12;

      const rawSpans = [];
      let inSpeech = false;
      let startWin = 0;
      let silentStreak = 0;

      for (let i = 0; i < energies.length; i++) {
        if (energies[i] >= threshold) {
          if (!inSpeech) {
            inSpeech = true;
            startWin = i;
          }
          silentStreak = 0;
        } else if (inSpeech) {
          silentStreak++;
          if (silentStreak >= minSilenceWins) {
            const endWin = i - silentStreak + 1;
            rawSpans.push({
              start: Math.max(0, startWin * winSec - padSec),
              end: Math.min(duration, endWin * winSec + padSec)
            });
            inSpeech = false;
            silentStreak = 0;
          }
        }
      }
      if (inSpeech) {
        rawSpans.push({
          start: Math.max(0, startWin * winSec - padSec),
          end: duration
        });
      }

      // Mescla segmentos muito próximos (< 0.2s)
      const merged = [];
      for (const sp of rawSpans) {
        if (sp.end - sp.start < 0.18) continue;
        const prev = merged[merged.length - 1];
        if (prev && sp.start - prev.end < 0.22) {
          prev.end = Math.max(prev.end, sp.end);
        } else {
          merged.push({ ...sp });
        }
      }

      if (!merged.length) {
        return { segments: [{ start: 0, end: duration }], removedSeconds: 0, silencesCount: 0, duration };
      }

      const keptTotal = merged.reduce((acc, s) => acc + (s.end - s.start), 0);
      const removedSeconds = Math.max(0, duration - keptTotal);
      const silencesCount = Math.max(0, merged.length - 1 + (merged[0].start > 0.35 ? 1 : 0) + (duration - merged[merged.length - 1].end > 0.35 ? 1 : 0));

      return { segments: merged, removedSeconds, silencesCount, duration };
    } catch {
      return null;
    }
  }

  async function renderEditedVideoBlob(videoUrl, { segments, filterCss = "none", speed = 1, overlayText = "", chromaKey = false, onProgress = () => {} }) {
    return new Promise((resolve, reject) => {
      const v = document.createElement("video");
      v.src = videoUrl;
      v.playsInline = true;
      v.crossOrigin = "anonymous";
      v.playbackRate = speed;

      v.addEventListener("loadedmetadata", async () => {
        const w = Math.min(1280, v.videoWidth || 1280);
        const h = Math.min(720, Math.round((w / Math.max(1, v.videoWidth || 1280)) * (v.videoHeight || 720)));
        const canvas = document.createElement("canvas");
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext("2d");

        const stream = canvas.captureStream(30);
        try {
          const AudioCtx = window.AudioContext || window.webkitAudioContext;
          const actx = new AudioCtx();
          const src = actx.createMediaElementSource(v);
          const dest = actx.createMediaStreamDestination();
          src.connect(dest);
          dest.stream.getAudioTracks().forEach((tr) => stream.addTrack(tr));
        } catch {}

        const chunks = [];
        const mime = MediaRecorder.isTypeSupported("video/webm;codecs=vp9,opus")
          ? "video/webm;codecs=vp9,opus"
          : "video/webm";
        const rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 2_800_000 });
        rec.ondataavailable = (ev) => { if (ev.data?.size) chunks.push(ev.data); };
        rec.onstop = () => {
          const blob = new Blob(chunks, { type: "video/webm" });
          resolve(URL.createObjectURL(blob));
        };

        const activeSegs = Array.isArray(segments) && segments.length ? segments : [{ start: 0, end: v.duration || 5 }];
        const totalOut = activeSegs.reduce((a, s) => a + (s.end - s.start), 0) || 1;
        let doneSoFar = 0;

        rec.start(120);

        for (let i = 0; i < activeSegs.length; i++) {
          const seg = activeSegs[i];
          v.currentTime = seg.start;
          await new Promise((r) => v.addEventListener("seeked", r, { once: true }));
          await v.play().catch(() => {});

          await new Promise((resSeg) => {
            const draw = () => {
              if (v.paused || v.ended || v.currentTime >= seg.end) {
                v.pause();
                doneSoFar += (seg.end - seg.start);
                onProgress(Math.min(98, Math.round((doneSoFar / totalOut) * 100)));
                resSeg();
                return;
              }
              ctx.save();
              ctx.filter = filterCss && filterCss !== "none" ? filterCss : "none";
              ctx.drawImage(v, 0, 0, w, h);
              ctx.restore();
              if (chromaKey) {
                try {
                  const imgData = ctx.getImageData(0, 0, w, h);
                  const d = imgData.data;
                  for (let p = 0; p < d.length; p += 4) {
                    const r = d[p], g = d[p + 1], b = d[p + 2];
                    if (g > 110 && g > r * 1.32 && g > b * 1.32) {
                      d[p] = 8; d[p + 1] = 12; d[p + 2] = 22;
                    }
                  }
                  ctx.putImageData(imgData, 0, 0);
                } catch {}
              }
              if (overlayText) {
                ctx.save();
                ctx.font = `800 ${Math.max(20, Math.round(h * 0.045))}px Inter, sans-serif`;
                ctx.textAlign = "center";
                ctx.fillStyle = "rgba(0,0,0,0.55)";
                const tw = ctx.measureText(overlayText).width + 32;
                ctx.fillRect((w - tw) / 2, h * 0.82 - 28, tw, 42);
                ctx.fillStyle = "#ffffff";
                ctx.fillText(overlayText, w / 2, h * 0.82);
                ctx.restore();
              }
              const curProg = doneSoFar + Math.max(0, v.currentTime - seg.start);
              onProgress(Math.min(98, Math.round((curProg / totalOut) * 100)));
              requestAnimationFrame(draw);
            };
            requestAnimationFrame(draw);
          });
        }

        rec.stop();
        onProgress(100);
      }, { once: true });

      v.addEventListener("error", () => reject(new Error("Não foi possível carregar o vídeo para renderização.")), { once: true });
    });
  }

  async function mountUploadedVideoCard(container, options = {}) {
    const chatId = String(options.chatId || "geral");
    const chatTitle = String(options.chatTitle || "Edição de Vídeo IA");
    const file = options.file || null;
    const url = options.url || (file ? URL.createObjectURL(file) : "");
    const name = String(options.name || file?.name || "video.mp4");
    const userText = String(options.userText || "");
    const onScrollBottom = typeof options.onScrollBottom === "function" ? options.onScrollBottom : () => {};

    const prev = activeUploadedVideoByChat.get(chatId);
    if (prev?.cardEl && prev.cardEl.parentNode) prev.cardEl.remove();

    const card = document.createElement("div");
    card.className = "sp-vid-card";
    card.innerHTML = `
      <div class="sp-vid-head">
        <div class="sp-vid-title-wrap">
          <span class="sp-vid-icon"><i class="fa-solid fa-eye"></i></span>
          <div>
            <h4>Analisando vídeo: ${escapeHtml(name)}</h4>
            <small>Extraindo frames-chave e detectando momentos sem fala...</small>
          </div>
        </div>
        <span class="sp-vid-badge"><i class="fa-solid fa-spinner fa-spin"></i> Analisando</span>
      </div>
    `;
    container.appendChild(card);
    onScrollBottom();

    const [meta, speech] = await Promise.all([
      extractVideoKeyframes(url),
      detectSpeechSegmentsFromFile(file, 0)
    ]);

    const duration = speech?.duration || meta.duration || 5;
    const wantsSilenceCut = /\b(sil[êe]nci|sem\s+fala|pausa|jump[\s-]*cut)\b/i.test(userText);
    const wantsCinema = /\b(cinema|cinematogr[áa]fico)\b/i.test(userText);
    const speedMatch = userText.match(/\b(0\.5|0\.75|1\.25|1\.5|2)\s*x\b/i);

    const state = {
      chatId,
      chatTitle,
      name,
      url,
      file,
      duration,
      width: meta.width,
      height: meta.height,
      aspectRatio: meta.aspectRatio,
      frames: meta.frames || [],
      speechSegments: speech?.segments || [{ start: 0, end: duration }],
      customKeepRanges: null,
      removedSeconds: speech?.removedSeconds || 0,
      silencesCount: speech?.silencesCount || 0,
      cutSilences: wantsSilenceCut,
      filter: wantsCinema ? "cinema" : "none",
      brightness: 100,
      contrast: 100,
      chromaKey: /\b(fundo\s+verde|chroma\s*key)\b/i.test(userText),
      speed: speedMatch ? Number(speedMatch[1]) : 1,
      overlayText: "",
      aiSummary: "",
      aiReplyText: "",
      aiAnalyzing: false,
      rendering: false,
      renderPct: 0,
      renderedUrl: "",
      libraryItem: addLibraryItem({
        chatId,
        chatTitle,
        type: "video",
        source: "uploaded",
        title: name,
        url,
        modelName: "Vídeo Upado",
        prompt: `Vídeo enviado (${meta.width}x${meta.height}, ${duration.toFixed(1)}s)`,
        aspectRatio: meta.aspectRatio,
        duration
      })
    };

    function getActiveSegments() {
      if (Array.isArray(state.customKeepRanges) && state.customKeepRanges.length) {
        return state.customKeepRanges;
      }
      if (state.cutSilences && state.speechSegments.length) {
        return state.speechSegments;
      }
      return [{ start: 0, end: state.duration }];
    }

    async function askAiToWatchAndEdit(requestText, aiMode = "edit") {
      const apiUrl = (p) => (typeof window.streamPixApiUrl === "function" ? window.streamPixApiUrl(p) : p);
      state.aiAnalyzing = true;
      render();
      try {
        const res = await fetch(apiUrl("/api/ai/video/understand"), {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            mode: aiMode,
            userRequest: requestText || "Assista este vídeo, dê apontamentos e sua opinião, e pergunte o que eu gostaria de fazer.",
            duration: state.duration,
            width: state.width,
            height: state.height,
            silencesCount: state.silencesCount,
            removedSeconds: state.removedSeconds,
            frames: state.frames,
            currentState: {
              cutSilences: state.cutSilences,
              filter: state.filter,
              speed: state.speed,
              overlayText: state.overlayText,
              chromaKey: state.chromaKey
            }
          })
        });
        const data = await res.json().catch(() => ({}));
        if (data?.ok) {
          if (data.sceneSummary) state.aiSummary = data.sceneSummary;
          if (data.reply) state.aiReplyText = data.reply;
          const ed = data.edits || {};
          if (typeof ed.cutSilences === "boolean") {
            state.cutSilences = ed.cutSilences;
            state.renderedUrl = "";
          }
          if (Array.isArray(ed.keepRanges) && ed.keepRanges.length) {
            const validRanges = ed.keepRanges
              .map((r) => ({
                start: Math.max(0, Math.min(state.duration, Number(r.start) || 0)),
                end: Math.max(0, Math.min(state.duration, Number(r.end) || state.duration)),
                label: String(r.label || "Trecho IA")
              }))
              .filter((r) => r.end - r.start >= 0.2);
            if (validRanges.length) {
              state.customKeepRanges = validRanges;
              state.renderedUrl = "";
            }
          }
          if (ed.filter && STUDIO_FILTERS.some((f) => f.id === ed.filter)) state.filter = ed.filter;
          if (typeof ed.speed === "number" && ed.speed >= 0.5 && ed.speed <= 2) state.speed = ed.speed;
          if (typeof ed.overlayText === "string") state.overlayText = ed.overlayText;
          if (typeof ed.brightness === "number") state.brightness = Math.max(60, Math.min(150, ed.brightness));
          if (typeof ed.contrast === "number") state.contrast = Math.max(60, Math.min(160, ed.contrast));
          if (typeof ed.chromaKey === "boolean") {
            state.chromaKey = ed.chromaKey;
            state.renderedUrl = "";
          }
          state.aiAnalyzing = false;
          render();
          return data.reply || null;
        }
      } catch {}
      state.aiAnalyzing = false;
      render();
      return null;
    }

    function render() {
      const fObj = STUDIO_FILTERS.find((f) => f.id === state.filter) || STUDIO_FILTERS[0];
      const filterCss = `${fObj.css === "none" ? "" : fObj.css} brightness(${state.brightness}%) contrast(${state.contrast}%)`.trim();
      const activeSegs = getActiveSegments();
      const finalDur = activeSegs.reduce((acc, sg) => acc + (sg.end - sg.start), 0);
      const hasCustomCuts = Array.isArray(state.customKeepRanges) && state.customKeepRanges.length > 0;

      card.innerHTML = `
        <div class="sp-vid-head">
          <div class="sp-vid-title-wrap">
            <span class="sp-vid-icon"><i class="fa-solid fa-eye"></i></span>
            <div>
              <h4>${escapeHtml(state.name)}</h4>
              <small>${state.width}×${state.height} (${state.aspectRatio}) · ${state.duration.toFixed(1)}s · ${state.silencesCount} silêncio(s) (-${state.removedSeconds.toFixed(1)}s)</small>
            </div>
          </div>
          <span class="sp-vid-badge">${state.aiAnalyzing ? `<i class="fa-solid fa-spinner fa-spin"></i> IA assistindo...` : hasCustomCuts ? `Corte IA (${finalDur.toFixed(1)}s)` : state.cutSilences ? `Jump-Cut (${finalDur.toFixed(1)}s)` : "IA Assistiu ✓"}</span>
        </div>

        ${state.frames.length ? `
          <div class="sp-vid-frames-strip" style="grid-template-columns:repeat(${Math.min(6, state.frames.length)},minmax(0,1fr))" title="Frames assistidos pela StreamPix IA">
            ${state.frames.map((fr, i) => `<img src="${fr.dataUrl || fr}" alt="Frame ${i + 1}" />`).join("")}
          </div>
        ` : ""}

        ${state.aiSummary ? `
          <div class="sp-vid-ai-prompt-box">
            <small><i class="fa-solid fa-sparkles"></i> O que a StreamPix IA assistiu no vídeo</small>
            ${escapeHtml(state.aiSummary)}
          </div>
        ` : ""}

        <div class="sp-vid-ai-plan">
          <div class="sp-vid-ai-plan-head">
            <span><i class="fa-solid fa-waveform-lines"></i> ${hasCustomCuts ? "Trechos selecionados pela IA" : "Mapa de Fala vs Silêncios"}</span>
            <span>Duração final: ${finalDur.toFixed(1)}s</span>
          </div>
          <div class="sp-vid-silence-map" title="Azul: trechos mantidos · Vermelho: partes cortadas">
            ${activeSegs.map((seg) => {
              const left = (seg.start / Math.max(0.1, state.duration)) * 100;
              const width = Math.max(1.5, ((seg.end - seg.start) / Math.max(0.1, state.duration)) * 100);
              return `<span class="sp-vid-speech-seg" style="left:${left}%;width:${width}%"></span>`;
            }).join("")}
          </div>
          <div class="sp-vid-ai-pills">
            <span class="sp-vid-ai-pill">Silêncios: ${state.cutSilences ? "Cortados" : "Original"}</span>
            ${hasCustomCuts ? `<span class="sp-vid-ai-pill">Cortes IA: ${state.customKeepRanges.length} trecho(s)</span>` : ""}
            <span class="sp-vid-ai-pill">Filtro: ${escapeHtml(fObj.label)}</span>
            <span class="sp-vid-ai-pill">Velocidade: ${state.speed}x</span>
            ${state.chromaKey ? `<span class="sp-vid-ai-pill">Chroma Key Verde ✓</span>` : ""}
            ${state.overlayText ? `<span class="sp-vid-ai-pill">Texto: "${escapeHtml(state.overlayText)}"</span>` : ""}
          </div>
        </div>

        <video class="sp-vid-player" id="sp-up-vid-player" src="${escapeHtml(state.renderedUrl || state.url)}" controls playsinline style="filter:${filterCss}"></video>

        ${state.rendering ? `
          <div class="sp-vid-job-item">
            <div class="sp-vid-job-top">
              <span><i class="fa-solid fa-spinner fa-spin" style="color:#7ef9ff"></i> Renderizando vídeo cortado...</span>
              <span id="sp-up-render-pct">${state.renderPct}%</span>
            </div>
            <div class="sp-vid-progress-bar">
              <div class="sp-vid-progress-fill" id="sp-up-render-fill" style="width:${state.renderPct}%"></div>
            </div>
          </div>
        ` : ""}

        <div class="sp-vid-quick-edits">
          <button type="button" class="sp-vid-btn ${state.cutSilences ? "is-yes" : ""}" id="sp-up-toggle-silence">
            <i class="fa-solid fa-scissors"></i><span>${state.cutSilences ? "Silêncios cortados ✓" : "Cortar momentos sem fala"}</span>
          </button>
          <button type="button" class="sp-vid-btn is-magic" id="sp-up-render-btn" ${state.rendering ? "disabled" : ""}>
            <i class="fa-solid fa-film"></i><span>${state.renderedUrl ? "Renderizar novamente" : "Exportar vídeo cortado"}</span>
          </button>
          <button type="button" class="sp-vid-btn" id="sp-up-open-studio">
            <i class="fa-solid fa-wand-magic-sparkles"></i><span>Abrir no Studio</span>
          </button>
          ${state.renderedUrl ? `
            <a class="sp-vid-btn is-always" href="${escapeHtml(state.renderedUrl)}" download="streampix-editado-${escapeHtml(state.name.replace(/\.[^.]+$/, ""))}.webm">
              <i class="fa-solid fa-download"></i><span>Baixar (.webm)</span>
            </a>
          ` : ""}
        </div>
      `;

      const player = card.querySelector("#sp-up-vid-player");
      if (player) {
        player.playbackRate = state.speed;
        if (!state.renderedUrl) {
          player.addEventListener("timeupdate", () => {
            const segs = getActiveSegments();
            if (!segs.length || (segs.length === 1 && segs[0].start <= 0.05 && segs[0].end >= state.duration - 0.05)) return;
            const t = player.currentTime;
            const cur = segs.find((s) => t >= s.start - 0.05 && t <= s.end + 0.02);
            if (!cur) {
              const next = segs.find((s) => s.start > t);
              if (next) player.currentTime = next.start;
              else if (t > segs[segs.length - 1].end) player.pause();
            }
          });
        }
      }

      card.querySelector("#sp-up-toggle-silence")?.addEventListener("click", () => {
        state.cutSilences = !state.cutSilences;
        state.renderedUrl = "";
        render();
      });

      card.querySelector("#sp-up-open-studio")?.addEventListener("click", () => {
        if (state.libraryItem) openVideoStudio(state.libraryItem);
      });

      card.querySelector("#sp-up-render-btn")?.addEventListener("click", async () => {
        if (state.rendering) return;
        state.rendering = true;
        state.renderPct = 5;
        render();
        try {
          const outUrl = await renderEditedVideoBlob(state.url, {
            segments: getActiveSegments(),
            filterCss: `${(STUDIO_FILTERS.find((f) => f.id === state.filter) || STUDIO_FILTERS[0]).css} brightness(${state.brightness}%) contrast(${state.contrast}%)`.trim(),
            speed: state.speed,
            overlayText: state.overlayText,
            chromaKey: state.chromaKey,
            onProgress: (p) => {
              state.renderPct = p;
              const pe = card.querySelector("#sp-up-render-pct");
              const pf = card.querySelector("#sp-up-render-fill");
              if (pe) pe.textContent = `${p}%`;
              if (pf) pf.style.width = `${p}%`;
            }
          });
          state.renderedUrl = outUrl;
          state.libraryItem = addLibraryItem({
            chatId: state.chatId,
            chatTitle: state.chatTitle,
            type: "video",
            title: `${state.name} (Editado IA)`,
            url: outUrl,
            modelName: "StreamPix Edição IA",
            prompt: `Silêncios cortados (-${state.removedSeconds.toFixed(1)}s) · ${state.speed}x`,
            aspectRatio: state.aspectRatio,
            duration: finalDur
          });
        } catch (err) {
          alert(err?.message || "Erro ao renderizar vídeo editado.");
        } finally {
          state.rendering = false;
          render();
        }
      });

      onScrollBottom();
    }

    const ctrl = {
      state,
      cardEl: card,
      moveToContainer(newHolder) {
        if (!newHolder) return;
        if (card.parentNode) card.parentNode.removeChild(card);
        newHolder.appendChild(card);
        render();
      },
      async applyChatEditAsync(text, newHolder) {
        if (newHolder) ctrl.moveToContainer(newHolder);
        const aiReply = await askAiToWatchAndEdit(text);
        if (aiReply) {
          return { message: aiReply, moved: true };
        }
        return { message: "Atualizei o editor do seu vídeo com base no seu pedido. Você pode dar play abaixo ou clicar em **Exportar vídeo cortado**!", moved: true };
      }
    };

    activeUploadedVideoByChat.set(chatId, ctrl);
    render();
    // Determina se o usuário já pediu uma edição explícita ou só mandou o vídeo para a IA assistir e opinar
    const explicitEditOnUpload = /\b(corta|cortar|recorta|tira|remove|acelera|filtro|cinema|cyberpunk|noir|aurora|legenda|texto|chroma|fundo\s+verde|1\.25x|1\.5x|2x)\b/i.test(userText);
    const initialMode = explicitEditOnUpload ? "edit" : "review";
    void askAiToWatchAndEdit(
      explicitEditOnUpload ? userText : "Assista este vídeo, comente o que aparece, dê seus apontamentos e opinião, e me pergunte o que eu gostaria de fazer com ele.",
      initialMode
    ).then((reply) => {
      if (reply && typeof options.onAssistantMessage === "function") {
        options.onAssistantMessage(reply);
      }
    });
    return ctrl;
  }

  function handleFollowupInChat(chatId, text) {
    const t = String(text || "").toLowerCase();
    if (/\b(abre|abra|abrir|ver|mostrar)\b[\s\S]{0,20}\b(biblioteca)\b/i.test(t)) {
      openLibraryModal(chatId);
      return { message: "Abri sua **Biblioteca** com todas as pastas organizadas por chat!", attachCard: null };
    }
    if (/\b(abre|abra|abrir|editar|edita|entrar)\b[\s\S]{0,25}\b(studio|est[úu]dio)\b/i.test(t)) {
      const item = loadLibrary().items.find((x) => x.chatId === String(chatId) && x.type === "video") || loadLibrary().items.find((x) => x.type === "video");
      if (item) {
        openVideoStudio(item);
        return { message: `Abri o **Modo Studio** com o vídeo **${item.title}**!`, attachCard: null };
      }
    }

    // Edição multimodal conversacional no vídeo enviado pelo usuário (IA assiste os frames e edita especificamente o pedido!)
    const upCtrl = activeUploadedVideoByChat.get(String(chatId || "geral"));
    if (upCtrl && !detectVideoIntent(text) && /\b(v[ií]deo|cena|trecho|segundo|sil[êe]nci|sem\s+fala|pausa|corta|recorta|tira|remove|velocidade|1\.25x|1\.5x|2x|filtro|cinema|cyberpunk|noir|aurora|texto|legenda|fundo\s+verde|chroma|assiste|v[êe]|mostra|acontece|parte)\b/i.test(t)) {
      return { runAsync: (holder) => upCtrl.applyChatEditAsync(text, holder) };
    }

    const draft = activeDraftByChat.get(String(chatId || "geral"));
    if (!draft || draft.state.status === "running") return null;
    const isAdjusting =
      draft.state.status === "denied" ||
      !draft.state.rawIdea ||
      detectVideoIntent(text) ||
      /\b(muda|mudar|troca|trocar|altera|alterar|usa|usar|coloca|colocar|quero\s+com|prefiro|deixa|mais\s+curto|mais\s+longo|vertical|horizontal|resolu[çc][ãa]o|pixel|anime|estilo)\b/i.test(t) ||
      VIDEO_MODELS.some((m) => t.includes(m.name.toLowerCase()));
    if (!isAdjusting) return null;

    return {
      run: (holder) => draft.applyFollowup(text, holder)
    };
  }

  window.StreamPixLibrary = {
    open: openLibraryModal,
    close: closeLibraryModal,
    addItem: addLibraryItem,
    getAll: loadLibrary
  };

  window.StreamPixVideoStudio = {
    open: openVideoStudio,
    close: closeVideoStudio
  };

  window.StreamPixAiVideo = {
    models: VIDEO_MODELS,
    detectIntent: detectVideoIntent,
    mountCard: mountVideoStudioCard,
    mountUploadedVideo: mountUploadedVideoCard,
    handleFollowup: handleFollowupInChat
  };
})();
