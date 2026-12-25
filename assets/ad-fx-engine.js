// StreamPix — Motor de Efeitos de Anúncio Dinâmico (Pixel-Art em Tempo Real + Chroma Key de Qualquer Cor + Textos Dinâmicos)
// Compartilhado entre o Estúdio (dynamic-ad.js) e o Overlay OBS ao vivo (overlay-ad.html)

export function resolveDynamicAdText(rawText, handle = "seucanal") {
  const cleanHandle = String(handle || "seucanal").trim().replace(/^@/, "") || "seucanal";
  const upperHandle = cleanHandle.toUpperCase();
  return String(rawText ?? "")
    .replace(/\{NOMEDOUSU[AÁ]RIOCRIADOR\}/gi, upperHandle)
    .replace(/\{CRIADOR\}/gi, upperHandle)
    .replace(/\{HANDLE\}/gi, upperHandle)
    .replace(/\{@HANDLE\}/gi, `@${cleanHandle}`);
}

export function isVideoSrc(src = "") {
  const s = String(src || "").trim();
  return /^data:video\//i.test(s) || /\.(?:webm|mp4|mov|m4v|ogv)(?:\?|#|$)/i.test(s) || /^blob:/i.test(s);
}

export function hexToRgb(hex) {
  const clean = String(hex || "#00ff00").replace("#", "").trim();
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean.padEnd(6, "0");
  const n = parseInt(full.slice(0, 6), 16);
  if (!Number.isFinite(n)) return [0, 255, 0];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}

export function rgbToHex(r, g, b) {
  return "#" + [r, g, b].map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, "0")).join("");
}

function rgbToYCbCr(r, g, b) {
  const y = 0.299 * r + 0.587 * g + 0.114 * b;
  const cb = 128 - 0.168736 * r - 0.331264 * g + 0.5 * b;
  const cr = 128 + 0.5 * r - 0.418688 * g - 0.081312 * b;
  return [y, cb, cr];
}

// ============================================================================
// MOTOR PIXEL-ART EM TEMPO REAL (IMAGEM, GIF OU VÍDEO -> CANVAS PIXELADO)
// ============================================================================
export function mountPixelArtBackground(containerEl, opts = {}) {
  if (!containerEl) return () => {};
  const { src = "", pixelCount = 48, fit = "cover", enabled = false } = opts;
  containerEl.innerHTML = "";
  if (!src) return () => {};

  const isVid = isVideoSrc(src);

  // Sem pixel-art: renderização nativa de imagem/GIF ou vídeo
  if (!enabled) {
    if (isVid) {
      const v = document.createElement("video");
      v.className = "ad-zone-bg-img dad-zone-bg-img";
      v.src = src;
      v.autoplay = true;
      v.loop = true;
      v.muted = true;
      v.playsInline = true;
      v.crossOrigin = "anonymous";
      v.style.objectFit = fit;
      containerEl.appendChild(v);
      v.play().catch(() => {});
      return () => { try { v.pause(); v.removeAttribute("src"); v.load(); } catch {} };
    }
    const img = document.createElement("img");
    img.className = "ad-zone-bg-img dad-zone-bg-img";
    img.src = src;
    img.alt = "";
    img.style.objectFit = fit;
    containerEl.appendChild(img);
    return () => {};
  }

  // Com Pixel-Art: renderiza via canvas com resolução controlada (16..160 px) e imageSmoothingEnabled = false
  const canvas = document.createElement("canvas");
  canvas.className = "ad-zone-bg-img dad-zone-bg-img";
  canvas.style.imageRendering = "pixelated";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  containerEl.appendChild(canvas);

  const ctx = canvas.getContext("2d", { willReadFrequently: false });
  const off = document.createElement("canvas");
  const offCtx = off.getContext("2d", { willReadFrequently: false });
  let alive = true;
  let rafId = 0;
  let lastDraw = 0;

  const drawFrame = (mediaEl, mediaW, mediaH) => {
    if (!alive || !mediaW || !mediaH) return;
    const rect = containerEl.getBoundingClientRect();
    const viewW = Math.max(80, Math.round(rect.width || 320));
    const viewH = Math.max(60, Math.round(rect.height || 180));
    if (canvas.width !== viewW || canvas.height !== viewH) {
      canvas.width = viewW;
      canvas.height = viewH;
    }

    const px = Math.max(12, Math.min(180, Number(pixelCount) || 48));
    const aspect = viewW / viewH;
    const lowW = aspect >= 1 ? px : Math.max(12, Math.round(px * aspect));
    const lowH = aspect >= 1 ? Math.max(12, Math.round(px / aspect)) : px;

    if (off.width !== lowW || off.height !== lowH) {
      off.width = lowW;
      off.height = lowH;
    }

    offCtx.imageSmoothingEnabled = false;
    offCtx.clearRect(0, 0, lowW, lowH);

    // Cover / Contain projection no offscreen pixelado
    const scale = fit === "contain"
      ? Math.min(lowW / mediaW, lowH / mediaH)
      : Math.max(lowW / mediaW, lowH / mediaH);
    const dw = mediaW * scale;
    const dh = mediaH * scale;
    const dx = (lowW - dw) / 2;
    const dy = (lowH - dh) / 2;
    offCtx.drawImage(mediaEl, dx, dy, dw, dh);

    ctx.imageSmoothingEnabled = false;
    ctx.clearRect(0, 0, viewW, viewH);
    ctx.drawImage(off, 0, 0, lowW, lowH, 0, 0, viewW, viewH);
  };

  if (isVid) {
    const v = document.createElement("video");
    v.src = src;
    v.autoplay = true;
    v.loop = true;
    v.muted = true;
    v.playsInline = true;
    v.crossOrigin = "anonymous";
    const tick = (now) => {
      if (!alive) return;
      if (v.readyState >= 2 && (now - lastDraw) >= 40) {
        lastDraw = now;
        drawFrame(v, v.videoWidth, v.videoHeight);
      }
      rafId = requestAnimationFrame(tick);
    };
    v.play().catch(() => {});
    rafId = requestAnimationFrame(tick);
    return () => {
      alive = false;
      cancelAnimationFrame(rafId);
      try { v.pause(); v.removeAttribute("src"); v.load(); } catch {}
    };
  }

  const img = new Image();
  img.crossOrigin = "anonymous";
  const isGif = /^data:image\/gif/i.test(src) || /\.gif(?:\?|#|$)/i.test(src);
  img.onload = () => {
    if (!alive) return;
    drawFrame(img, img.naturalWidth, img.naturalHeight);
    if (isGif) {
      const tick = (now) => {
        if (!alive) return;
        if ((now - lastDraw) >= 75) {
          lastDraw = now;
          drawFrame(img, img.naturalWidth, img.naturalHeight);
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
    }
  };
  img.src = src;

  return () => {
    alive = false;
    cancelAnimationFrame(rafId);
  };
}

// ============================================================================
// MOTOR CHROMA KEY EM TEMPO REAL (REMOVE QUALQUER COR DE FUNDO EM VÍDEO)
// ============================================================================
export function mountChromaKeyVideo(containerEl, cfg = {}, { onSampleColor = null, mutedOverride = null } = {}) {
  if (!containerEl) return () => {};
  containerEl.innerHTML = "";
  const src = String(cfg.videoSrc || "").trim();
  if (!src) {
    containerEl.innerHTML = `<div class="dad-ck-empty"><i class="fa-solid fa-film"></i><strong>Envie um vídeo comercial (.webm / .mp4)</strong><small>Suporta transparência nativa WebM ou remoção de fundo Chroma Key de qualquer cor.</small></div>`;
    return () => {};
  }

  const video = document.createElement("video");
  video.src = src;
  video.autoplay = true;
  video.loop = cfg.loop !== false;
  video.muted = mutedOverride !== null ? Boolean(mutedOverride) : Boolean(cfg.muted !== false);
  video.playsInline = true;
  video.crossOrigin = "anonymous";

  // Se o vídeo já tiver transparência nativa (WebM VP8/VP9 alpha) e o usuário ativou nativeAlpha
  if (cfg.nativeAlpha) {
    video.className = "dad-ck-media";
    video.style.width = "100%";
    video.style.height = "100%";
    video.style.objectFit = cfg.fit || "contain";
    containerEl.appendChild(video);
    video.play().catch(() => {});
    return () => { try { video.pause(); video.removeAttribute("src"); video.load(); } catch {} };
  }

  const canvas = document.createElement("canvas");
  canvas.className = "dad-ck-media";
  canvas.style.width = "100%";
  canvas.style.height = "100%";
  canvas.style.objectFit = cfg.fit || "contain";
  if (onSampleColor) {
    canvas.style.cursor = "crosshair";
    canvas.title = "Clique em qualquer ponto do vídeo para capturar a cor do fundo (Chroma Key)";
  }
  containerEl.appendChild(canvas);

  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  const rawCanvas = document.createElement("canvas");
  const rawCtx = rawCanvas.getContext("2d", { willReadFrequently: true });

  const [kr, kg, kb] = hexToRgb(cfg.keyColor || "#00ff00");
  const [ky, kcb, kcr] = rgbToYCbCr(kr, kg, kb);
  const tol = Math.max(2, Math.min(100, Number(cfg.tolerance ?? 38))) * 1.45;
  const smooth = Math.max(1, Math.min(60, Number(cfg.smoothness ?? 14))) * 1.35;
  const despill = Math.max(0, Math.min(100, Number(cfg.despill ?? 45))) / 100;
  const isNeutralKey = Math.max(kr, kg, kb) - Math.min(kr, kg, kb) < 22;

  let alive = true;
  let rafId = 0;

  if (onSampleColor) {
    canvas.addEventListener("click", (ev) => {
      if (!rawCanvas.width || !rawCanvas.height) return;
      const rect = canvas.getBoundingClientRect();
      const nx = Math.max(0, Math.min(1, (ev.clientX - rect.left) / Math.max(1, rect.width)));
      const ny = Math.max(0, Math.min(1, (ev.clientY - rect.top) / Math.max(1, rect.height)));
      const px = Math.min(rawCanvas.width - 1, Math.floor(nx * rawCanvas.width));
      const py = Math.min(rawCanvas.height - 1, Math.floor(ny * rawCanvas.height));
      try {
        const d = rawCtx.getImageData(px, py, 1, 1).data;
        onSampleColor(rgbToHex(d[0], d[1], d[2]));
      } catch {}
    });
  }

  const renderFrame = () => {
    if (!alive) return;
    if (video.readyState >= 2 && video.videoWidth > 0 && video.videoHeight > 0) {
      // Limita processamento interno a 640px largura para manter 30–60fps super fluido no OBS e navegador
      const maxW = 640;
      const scale = Math.min(1, maxW / video.videoWidth);
      const w = Math.max(2, Math.round(video.videoWidth * scale));
      const h = Math.max(2, Math.round(video.videoHeight * scale));
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        rawCanvas.width = w;
        rawCanvas.height = h;
      }

      rawCtx.drawImage(video, 0, 0, w, h);
      try {
        const frame = rawCtx.getImageData(0, 0, w, h);
        const data = frame.data;
        const len = data.length;
        for (let i = 0; i < len; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const a = data[i + 3];
          if (a === 0) continue;

          let dist;
          if (isNeutralKey) {
            // Para preto/branco/cinza usa distância RGB completa (inclui luminância)
            const dr = r - kr;
            const dg = g - kg;
            const db = b - kb;
            dist = Math.sqrt(dr * dr + dg * dg + db * db);
          } else {
            // Para cores cromáticas (verde, azul, magenta, roxo, etc.) usa YCbCr ponderado (muito melhor com sombras!)
            const [y, cb, cr] = rgbToYCbCr(r, g, b);
            const dy = (y - ky) * 0.32;
            const dcb = (cb - kcb) * 1.4;
            const dcr = (cr - kcr) * 1.4;
            dist = Math.sqrt(dy * dy + dcb * dcb + dcr * dcr);
          }

          if (dist <= tol) {
            data[i + 3] = 0;
          } else if (dist < tol + smooth) {
            const factor = (dist - tol) / smooth;
            data[i + 3] = Math.round(a * factor);
            if (despill > 0 && !isNeutralKey) {
              // Remove halo da cor-chave nas bordas semitransparentes
              const spill = (1 - factor) * despill;
              const avg = (r + g + b) / 3;
              data[i] = Math.round(r * (1 - spill) + avg * spill);
              data[i + 1] = Math.round(g * (1 - spill) + avg * spill);
              data[i + 2] = Math.round(b * (1 - spill) + avg * spill);
            }
          }
        }
        ctx.putImageData(frame, 0, 0);
      } catch {
        ctx.drawImage(video, 0, 0, w, h);
      }
    }
    rafId = requestAnimationFrame(renderFrame);
  };

  video.play().catch(() => {});
  rafId = requestAnimationFrame(renderFrame);

  return () => {
    alive = false;
    cancelAnimationFrame(rafId);
    try { video.pause(); video.removeAttribute("src"); video.load(); } catch {}
  };
}
