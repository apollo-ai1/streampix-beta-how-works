// StreamPix AI Controlled Visual Canvas Preview (Foto de Perfil & Fundo da Tela de Doações)
(function () {
  function getAuthToken() {
    try { return localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1") || ""; } catch { return ""; }
  }

  function injectStyles() {
    if (document.getElementById("sp-ai-canvas-style")) return;
    const style = document.createElement("style");
    style.id = "sp-ai-canvas-style";
    style.textContent = `
      .sp-ai-cv-card {
        margin-top: 10px;
        border-radius: 16px;
        border: 1px solid rgba(56, 189, 248, 0.3);
        background: linear-gradient(180deg, rgba(10, 18, 32, 0.96), rgba(6, 11, 20, 0.98));
        padding: 13px;
        display: grid;
        gap: 10px;
        color: #f1f5f9;
      }
      .sp-ai-cv-top {
        display: flex; align-items: center; justify-content: space-between; gap: 8px; flex-wrap: wrap;
      }
      .sp-ai-cv-badge {
        font-size: 11px; font-weight: 750; padding: 3px 9px; border-radius: 999px;
        background: rgba(20, 211, 224, 0.16); border: 1px solid rgba(34, 211, 238, 0.34); color: #67e8f9;
      }
      .sp-ai-cv-toggle-btn {
        height: 30px; padding: 0 11px; border-radius: 9px;
        border: 1px solid rgba(168, 85, 247, 0.42); background: rgba(168, 85, 247, 0.16);
        color: #e9d5ff; font-size: 11.5px; font-weight: 700; cursor: pointer;
        display: inline-flex; align-items: center; gap: 6px;
      }
      .sp-ai-cv-toggle-btn:hover { background: rgba(168, 85, 247, 0.28); }
      .sp-ai-cv-input-row {
        display: flex; gap: 7px; flex-wrap: wrap; align-items: center;
      }
      .sp-ai-cv-url {
        flex: 1; min-width: 170px; height: 34px; padding: 0 10px;
        border-radius: 9px; border: 1px solid rgba(255, 255, 255, 0.14);
        background: rgba(255, 255, 255, 0.05); color: #f8fafc; font-size: 12px;
      }
      .sp-ai-cv-file-btn {
        height: 34px; padding: 0 11px; border-radius: 9px;
        border: 1px solid rgba(56, 189, 248, 0.36); background: rgba(56, 189, 248, 0.12);
        color: #bae6fd; font-size: 11.5px; font-weight: 700; cursor: pointer;
        display: inline-flex; align-items: center; gap: 6px;
      }
      .sp-ai-cv-stage {
        position: relative; width: 100%; border-radius: 12px; overflow: hidden;
        border: 1px solid rgba(255, 255, 255, 0.1); background: #030812;
      }
      .sp-ai-cv-stage canvas {
        display: block; width: 100%; height: auto;
      }
      .sp-ai-cv-version-pill {
        position: absolute; left: 10px; top: 10px;
        padding: 3px 9px; border-radius: 999px;
        background: rgba(3, 8, 18, 0.8); border: 1px solid rgba(255, 255, 255, 0.16);
        font-size: 10.5px; font-weight: 750; color: #e2e8f0;
      }
      .sp-ai-cv-actions {
        display: grid; grid-template-columns: 1fr 1fr; gap: 9px;
      }
      .sp-ai-cv-cancel, .sp-ai-cv-apply {
        height: 38px; border-radius: 10px; font: 750 12.5px/1 Inter, sans-serif; cursor: pointer;
        display: inline-flex; align-items: center; justify-content: center; gap: 6px;
      }
      .sp-ai-cv-cancel {
        border: 1px solid rgba(248, 113, 113, 0.35); background: rgba(239, 68, 68, 0.12); color: #fecaca;
      }
      .sp-ai-cv-apply {
        border: 0; background: linear-gradient(135deg, #14d3e0, #10b981); color: #031518;
      }
      .sp-ai-cv-apply:disabled { opacity: 0.45; cursor: not-allowed; }
      .sp-ai-cv-status { font-size: 11.5px; color: #94a3b8; }
    `;
    document.head.appendChild(style);
  }

  function detectIntent(text = "") {
    const s = String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const wantsAction = /\b(alterar|mudar|trocar|configurar|colocar|definir|atualizar|editar|personalizar)\b/.test(s);
    if (!wantsAction) return null;
    if (/\b(foto de perfil|avatar|imagem de perfil|minha foto)\b/.test(s)) return "avatar";
    if (/\b(fundo da tela de donat|fundo da tela de doac|imagem de fundo.*donat|imagem de fundo.*doac|tela de donates|tela de doacoes)\b/.test(s)) return "donation_bg";
    return null;
  }

  function drawCanvasPreview(canvas, mode, srcUrl, labelText) {
    const ctx = canvas.getContext("2d");
    const W = canvas.width;
    const H = canvas.height;
    ctx.clearRect(0, 0, W, H);

    const grad = ctx.createLinearGradient(0, 0, W, H);
    grad.addColorStop(0, "#071324");
    grad.addColorStop(1, "#030712");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, W, H);

    const drawFallbackText = (msg) => {
      ctx.fillStyle = "rgba(148, 163, 184, 0.85)";
      ctx.font = "600 13px Inter, sans-serif";
      ctx.textAlign = "center";
      ctx.fillText(msg, W / 2, H / 2);
    };

    const drawOverlayMock = () => {
      if (mode === "donation_bg") {
        // Miniature donation card preview over background
        ctx.fillStyle = "rgba(5, 11, 22, 0.56)";
        ctx.fillRect(0, 0, W, H);
        const cw = 210, ch = 176;
        const cx = (W - cw) / 2, cy = (H - ch) / 2;
        ctx.fillStyle = "rgba(11, 18, 32, 0.9)";
        ctx.strokeStyle = "rgba(34, 211, 238, 0.35)";
        ctx.lineWidth = 1.5;
        ctx.beginPath();
        ctx.roundRect(cx, cy, cw, ch, 14);
        ctx.fill();
        ctx.stroke();
        ctx.fillStyle = "#f8fafc";
        ctx.font = "700 12px Inter, sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("StreamPix · Tela de Doações", W / 2, cy + 34);
        ctx.fillStyle = "rgba(20, 211, 224, 0.2)";
        ctx.beginPath();
        ctx.roundRect(cx + 22, cy + 54, cw - 44, 34, 8);
        ctx.fill();
        ctx.fillStyle = "#67e8f9";
        ctx.font = "800 13px Inter, sans-serif";
        ctx.fillText("R$ 10,00", W / 2, cy + 76);
        ctx.fillStyle = "#10b981";
        ctx.beginPath();
        ctx.roundRect(cx + 22, cy + 124, cw - 44, 30, 8);
        ctx.fill();
        ctx.fillStyle = "#031518";
        ctx.font = "800 11px Inter, sans-serif";
        ctx.fillText("Enviar apoio", W / 2, cy + 143);
      }
    };

    if (!srcUrl) {
      drawOverlayMock();
      drawFallbackText(labelText || "Envie um arquivo ou cole um link para visualizar");
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.onload = () => {
      ctx.clearRect(0, 0, W, H);
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, W, H);

      if (mode === "avatar") {
        // Soft studio glow behind circular avatar
        const glow = ctx.createRadialGradient(W / 2, H / 2, 20, W / 2, H / 2, 130);
        glow.addColorStop(0, "rgba(20, 211, 224, 0.32)");
        glow.addColorStop(1, "rgba(20, 211, 224, 0)");
        ctx.fillStyle = glow;
        ctx.fillRect(0, 0, W, H);

        const r = 92;
        ctx.save();
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, r, 0, Math.PI * 2);
        ctx.closePath();
        ctx.clip();
        const scale = Math.max((r * 2) / img.width, (r * 2) / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, W / 2 - dw / 2, H / 2 - dh / 2, dw, dh);
        ctx.restore();

        ctx.strokeStyle = "#22d3ee";
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(W / 2, H / 2, r + 2, 0, Math.PI * 2);
        ctx.stroke();
      } else {
        const scale = Math.max(W / img.width, H / img.height);
        const dw = img.width * scale;
        const dh = img.height * scale;
        ctx.drawImage(img, (W - dw) / 2, (H - dh) / 2, dw, dh);
        drawOverlayMock();
      }
    };
    img.onerror = () => {
      drawOverlayMock();
      drawFallbackText("Prévia pronta (link externo ou vídeo)");
    };
    img.src = srcUrl;
  }

  function mountVisualCanvasCard(targetContainer, { mode = "avatar", initialNewUrl = "" } = {}) {
    injectStyles();
    const user = window.StreamPixAuth?.getUser?.() || {};
    const prevUrl = mode === "avatar"
      ? (user.avatarUrl || document.querySelector("#settings-profile-avatar")?.src || "")
      : (user.pageBgUrl || "");

    let newUrl = String(initialNewUrl || "").trim();
    let showingVersion = newUrl ? "new" : "prev";

    const card = document.createElement("div");
    card.className = "sp-ai-cv-card";
    card.innerHTML = `
      <div class="sp-ai-cv-top">
        <span class="sp-ai-cv-badge"><i class="fa-solid fa-wand-magic-sparkles" aria-hidden="true"></i> Canvas Controlado · ${mode === "avatar" ? "Foto de Perfil" : "Fundo da Tela de Doações"}</span>
        <button type="button" class="sp-ai-cv-toggle-btn" data-cv-toggle>
          <i class="fa-solid fa-arrows-left-right" aria-hidden="true"></i>
          <span>${showingVersion === "new" ? "Ver Versão Anterior" : "Ver Nova Versão"}</span>
        </button>
      </div>
      <div class="sp-ai-cv-input-row">
        <input type="url" class="sp-ai-cv-url" data-cv-url placeholder="Cole o link da imagem, GIF ou YouTube..." value="${newUrl.startsWith("data:") ? "" : newUrl.replace(/"/g, "&quot;")}">
        <button type="button" class="sp-ai-cv-file-btn" data-cv-pick><i class="fa-solid fa-upload" aria-hidden="true"></i> Arquivo</button>
        <input type="file" accept="image/*,video/mp4,video/webm" hidden data-cv-file>
      </div>
      <div class="sp-ai-cv-stage">
        <span class="sp-ai-cv-version-pill" data-cv-pill>${showingVersion === "new" ? "Nova versão" : "Versão anterior"}</span>
        <canvas width="520" height="292" data-cv-canvas></canvas>
      </div>
      <div class="sp-ai-cv-actions">
        <button type="button" class="sp-ai-cv-cancel" data-cv-cancel><i class="fa-solid fa-xmark" aria-hidden="true"></i> Cancelar</button>
        <button type="button" class="sp-ai-cv-apply" data-cv-apply ${newUrl ? "" : "disabled"}><i class="fa-solid fa-check" aria-hidden="true"></i> Aplicar</button>
      </div>
      <div class="sp-ai-cv-status" data-cv-status>${newUrl ? "Prévia pronta! Alterne entre versão anterior e nova ou clique em Aplicar." : "Envie um arquivo ou cole um link acima para carregar a prévia no canvas."}</div>
    `;
    targetContainer.appendChild(card);

    const canvas = card.querySelector("[data-cv-canvas]");
    const toggleBtn = card.querySelector("[data-cv-toggle]");
    const pill = card.querySelector("[data-cv-pill]");
    const urlInput = card.querySelector("[data-cv-url]");
    const pickBtn = card.querySelector("[data-cv-pick]");
    const fileInput = card.querySelector("[data-cv-file]");
    const cancelBtn = card.querySelector("[data-cv-cancel]");
    const applyBtn = card.querySelector("[data-cv-apply]");
    const statusEl = card.querySelector("[data-cv-status]");

    const redraw = () => {
      const src = showingVersion === "new" ? newUrl : prevUrl;
      pill.textContent = showingVersion === "new" ? "Nova versão" : "Versão anterior";
      toggleBtn.querySelector("span").textContent = showingVersion === "new" ? "Ver Versão Anterior" : "Ver Nova Versão";
      applyBtn.disabled = !newUrl;
      drawCanvasPreview(canvas, mode, src, showingVersion === "new" ? "Envie um arquivo ou cole o link acima" : "Sem mídia anterior configurada");
    };

    redraw();

    toggleBtn.addEventListener("click", () => {
      showingVersion = showingVersion === "new" ? "prev" : "new";
      redraw();
    });

    urlInput.addEventListener("input", () => {
      const v = urlInput.value.trim();
      if (/^(https?:\/\/|\/|data:)/i.test(v)) {
        newUrl = v;
        showingVersion = "new";
        statusEl.textContent = "Nova prévia carregada no canvas!";
        redraw();
      }
    });

    pickBtn.addEventListener("click", () => fileInput.click());
    fileInput.addEventListener("change", () => {
      const f = fileInput.files?.[0];
      if (!f) return;
      if (f.size > 5 * 1024 * 1024) {
        statusEl.textContent = "Arquivo acima de 5 MB — use um arquivo menor ou link direto.";
        return;
      }
      const reader = new FileReader();
      reader.onload = () => {
        newUrl = String(reader.result || "");
        urlInput.value = "";
        showingVersion = "new";
        statusEl.textContent = `Arquivo "${f.name}" carregado! Compare e clique em Aplicar.`;
        redraw();
      };
      reader.readAsDataURL(f);
    });

    cancelBtn.addEventListener("click", () => {
      showingVersion = "prev";
      newUrl = "";
      redraw();
      statusEl.textContent = "Alteração cancelada. Sua versão anterior foi mantida.";
      applyBtn.disabled = true;
    });

    applyBtn.addEventListener("click", async () => {
      if (!newUrl) return;
      const tok = getAuthToken();
      if (!tok) {
        statusEl.textContent = "Faça login na sua conta para salvar a alteração.";
        return;
      }
      applyBtn.disabled = true;
      statusEl.textContent = "Aplicando alteração na sua conta...";
      try {
        if (mode === "avatar") {
          const res = await fetch("/api/profile/me", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
            body: JSON.stringify({ avatarUrl: newUrl })
          });
          const data = await res.json().catch(() => ({}));
          if (!res.ok || !data?.ok) throw new Error(data?.error || "Erro ao salvar foto de perfil.");
          document.querySelectorAll("#settings-profile-avatar, #profile-avatar").forEach((img) => {
            if (img && img.tagName === "IMG") img.src = newUrl;
          });
          statusEl.textContent = "Foto de perfil aplicada e salva com sucesso!";
        } else {
          const res1 = await fetch("/api/donation-screen/me", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
            body: JSON.stringify({ config: { backgroundMode: "custom", backgroundUrl: newUrl, backgroundType: "auto" } })
          });
          await fetch("/api/profile/me", {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
            body: JSON.stringify({ pageBgUrl: newUrl, pageBgType: "auto" })
          }).catch(() => {});
          if (!res1.ok) throw new Error("Erro ao salvar fundo da tela de doações.");
          const h = String(user?.handle || "").toLowerCase();
          if (h) { try { sessionStorage.removeItem(`streampix-creator-cache-v1:${h}`); } catch {} }
          statusEl.textContent = "Fundo da tela de doações aplicado e salvo com sucesso!";
        }
      } catch (err) {
        statusEl.textContent = err?.message || "Não foi possível aplicar agora.";
        applyBtn.disabled = false;
      }
    });

    return card;
  }

  window.StreamPixAiVisualCanvas = {
    detectIntent,
    mountVisualCanvasCard
  };
})();
