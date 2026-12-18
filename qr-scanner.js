// StreamPix Mobile QR Scanner — Botão Flutuante Arrastável + Câmera Fullscreen para Detectar Criadores em Lives
(function () {
  if (typeof window === "undefined" || window.__STREAMPIX_QR_SCANNER__) return;
  window.__STREAMPIX_QR_SCANNER__ = true;

  const POS_KEY = "streampix-qr-fab-pos-v1";
  let stream = null;
  let scanRaf = null;
  let scanTimer = null;
  let facingMode = "environment";
  let torchOn = false;
  let detectedLock = false;
  let jsQrPromise = null;

  function loadJsQrFallback() {
    if (window.jsQR) return Promise.resolve(window.jsQR);
    if (jsQrPromise) return jsQrPromise;
    jsQrPromise = new Promise((resolve) => {
      const s = document.createElement("script");
      s.src = "https://cdn.jsdelivr.net/npm/jsqr@1.4.0/dist/jsQR.min.js";
      s.async = true;
      s.onload = () => resolve(window.jsQR || null);
      s.onerror = () => resolve(null);
      document.head.appendChild(s);
    });
    return jsQrPromise;
  }

  function resolveCreatorDonateUrl(rawValue) {
    const txt = String(rawValue || "").trim();
    if (!txt) return null;

    // Formato direto @handle
    const directHandle = txt.match(/^@([a-zA-Z0-9._-]{2,36})$/);
    if (directHandle) {
      return { handle: directHandle[1], url: `${location.origin}/@${encodeURIComponent(directHandle[1])}` };
    }

    try {
      const u = new URL(txt);
      const path = u.pathname || "";
      const mHandle = path.match(/^\/(?:u\/)?@([a-zA-Z0-9._-]{2,36})\/?$/);
      if (mHandle) {
        return { handle: mHandle[1], url: `${location.origin}/@${encodeURIComponent(mHandle[1])}` };
      }
      const mOverlay = path.match(/^\/overlay\/(?:qr|promo|alerts)\/([a-zA-Z0-9._-]{2,36})\/?$/);
      if (mOverlay) {
        const h = mOverlay[1].replace(/^@/, "");
        return { handle: h, url: `${location.origin}/@${encodeURIComponent(h)}` };
      }
      // Se for qualquer link no domínio oficial StreamPix
      if (/streampix\.investechsoftwares\.com$/i.test(u.hostname) || u.hostname === location.hostname) {
        return { handle: path.replace(/^\/+/, "") || "criador", url: u.href };
      }
    } catch {}
    return null;
  }

  function createFab() {
    if (document.getElementById("sp-qr-camera-fab")) return;
    const fab = document.createElement("button");
    fab.type = "button";
    fab.id = "sp-qr-camera-fab";
    fab.className = "sp-qr-cam-fab";
    fab.setAttribute("aria-label", "Escanear QR Code de live com a câmera");
    fab.title = "Escanear QR Code da live (arraste para mover)";
    fab.innerHTML = `
      <i class="fa-solid fa-camera" aria-hidden="true"></i>
      <span class="sp-qr-cam-fab-badge" aria-hidden="true"><i class="fa-solid fa-qrcode"></i></span>
    `;
    document.body.appendChild(fab);

    // Restaura posição salva dentro da tela
    const clampPos = (x, y) => {
      const w = fab.offsetWidth || 52;
      const h = fab.offsetHeight || 52;
      const maxX = Math.max(8, window.innerWidth - w - 8);
      const maxY = Math.max(8, window.innerHeight - h - 70);
      return {
        x: Math.max(8, Math.min(maxX, x)),
        y: Math.max(60, Math.min(maxY, y))
      };
    };

    try {
      const saved = JSON.parse(localStorage.getItem(POS_KEY) || "null");
      if (saved && Number.isFinite(saved.x) && Number.isFinite(saved.y)) {
        const p = clampPos(saved.x, saved.y);
        fab.style.left = `${p.x}px`;
        fab.style.top = `${p.y}px`;
        fab.style.bottom = "auto";
        fab.style.right = "auto";
      }
    } catch {}

    // Drag & Drop suave (sem disparar click ao arrastar)
    let dragging = false;
    let moved = false;
    let startX = 0, startY = 0;
    let origLeft = 0, origTop = 0;

    fab.addEventListener("pointerdown", (ev) => {
      if (ev.button && ev.button !== 0) return;
      dragging = true;
      moved = false;
      const rect = fab.getBoundingClientRect();
      startX = ev.clientX;
      startY = ev.clientY;
      origLeft = rect.left;
      origTop = rect.top;
      fab.setPointerCapture?.(ev.pointerId);
    });

    fab.addEventListener("pointermove", (ev) => {
      if (!dragging) return;
      const dx = ev.clientX - startX;
      const dy = ev.clientY - startY;
      if (!moved && Math.hypot(dx, dy) > 8) {
        moved = true;
        fab.classList.add("is-dragging");
      }
      if (moved) {
        const p = clampPos(origLeft + dx, origTop + dy);
        fab.style.left = `${p.x}px`;
        fab.style.top = `${p.y}px`;
        fab.style.bottom = "auto";
        fab.style.right = "auto";
      }
    });

    const endDrag = (ev) => {
      if (!dragging) return;
      dragging = false;
      fab.classList.remove("is-dragging");
      fab.releasePointerCapture?.(ev.pointerId);
      if (moved) {
        const rect = fab.getBoundingClientRect();
        try { localStorage.setItem(POS_KEY, JSON.stringify({ x: Math.round(rect.left), y: Math.round(rect.top) })); } catch {}
      } else {
        openScanner();
      }
    };
    fab.addEventListener("pointerup", endDrag);
    fab.addEventListener("pointercancel", endDrag);

    window.addEventListener("resize", () => {
      if (fab.style.top && fab.style.top !== "auto") {
        const rect = fab.getBoundingClientRect();
        const p = clampPos(rect.left, rect.top);
        fab.style.left = `${p.x}px`;
        fab.style.top = `${p.y}px`;
      }
    });
  }

  let overlayEl = null;
  function ensureOverlay() {
    if (overlayEl) return overlayEl;
    overlayEl = document.createElement("section");
    overlayEl.id = "sp-qr-scanner-overlay";
    overlayEl.className = "sp-qr-scanner-overlay";
    overlayEl.setAttribute("role", "dialog");
    overlayEl.setAttribute("aria-modal", "true");
    overlayEl.setAttribute("aria-label", "Leitor de QR Code StreamPix");
    overlayEl.hidden = true;
    overlayEl.innerHTML = `
      <div class="sp-qr-topbar">
        <span class="sp-qr-title-pill"><i class="fa-solid fa-qrcode" style="color:#14d3e0;"></i> Scanner StreamPix</span>
        <div class="sp-qr-top-btns">
          <button type="button" class="sp-qr-icon-btn" id="sp-qr-torch-btn" aria-label="Ligar lanterna" title="Lanterna" hidden>
            <i class="fa-solid fa-bolt"></i>
          </button>
          <button type="button" class="sp-qr-icon-btn" id="sp-qr-flip-btn" aria-label="Trocar câmera" title="Trocar câmera">
            <i class="fa-solid fa-camera-rotate"></i>
          </button>
          <button type="button" class="sp-qr-icon-btn" id="sp-qr-close-btn" aria-label="Fechar câmera" title="Fechar">
            <i class="fa-solid fa-xmark"></i>
          </button>
        </div>
      </div>
      <div class="sp-qr-stage">
        <div class="sp-qr-frame" id="sp-qr-frame">
          <video class="sp-qr-video" id="sp-qr-video" playsinline muted autoplay></video>
          <span class="sp-qr-corner is-tl"></span>
          <span class="sp-qr-corner is-tr"></span>
          <span class="sp-qr-corner is-bl"></span>
          <span class="sp-qr-corner is-br"></span>
          <span class="sp-qr-laser"></span>
        </div>
        <div class="sp-qr-prompt">
          <h3>Aponte para o QR Code na tela da live</h3>
          <p>Enquadre o código no quadrado acima para detectar o criador e abrir a página de doações automaticamente.</p>
        </div>
      </div>
      <div class="sp-qr-status" id="sp-qr-status">Procurando QR Code...</div>
    `;
    document.body.appendChild(overlayEl);

    overlayEl.querySelector("#sp-qr-close-btn")?.addEventListener("click", closeScanner);
    overlayEl.querySelector("#sp-qr-flip-btn")?.addEventListener("click", () => {
      facingMode = facingMode === "environment" ? "user" : "environment";
      startCamera();
    });
    overlayEl.querySelector("#sp-qr-torch-btn")?.addEventListener("click", async () => {
      const track = stream?.getVideoTracks?.()[0];
      if (!track) return;
      try {
        torchOn = !torchOn;
        await track.applyConstraints({ advanced: [{ torch: torchOn }] });
        overlayEl.querySelector("#sp-qr-torch-btn")?.classList.toggle("is-active", torchOn);
      } catch {}
    });
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && overlayEl && !overlayEl.hidden) closeScanner();
    });
    return overlayEl;
  }

  function setStatus(text, kind = "") {
    const el = overlayEl?.querySelector("#sp-qr-status");
    if (!el) return;
    el.textContent = text;
    el.classList.remove("is-success", "is-error");
    if (kind) el.classList.add(kind);
  }

  function stopCamera() {
    if (scanRaf) { cancelAnimationFrame(scanRaf); scanRaf = null; }
    if (scanTimer) { clearTimeout(scanTimer); scanTimer = null; }
    if (stream) {
      stream.getTracks().forEach((t) => { try { t.stop(); } catch {} });
      stream = null;
    }
    torchOn = false;
  }

  function handleQrResult(rawValue) {
    if (detectedLock || !rawValue) return;
    const match = resolveCreatorDonateUrl(rawValue);
    if (!match) {
      setStatus("QR Code não pertence ao StreamPix. Aponte para o código da live.", "is-error");
      return;
    }
    detectedLock = true;
    try { navigator.vibrate?.(45); } catch {}
    overlayEl?.querySelector("#sp-qr-frame")?.classList.add("is-detected");
    setStatus(`Criador @${match.handle} detectado! Abrindo doações...`, "is-success");
    stopCamera();
    setTimeout(() => {
      closeScanner();
      window.location.href = match.url;
    }, 650);
  }

  async function startCamera() {
    stopCamera();
    detectedLock = false;
    overlayEl?.querySelector("#sp-qr-frame")?.classList.remove("is-detected");
    setStatus("Ativando câmera...");

    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setStatus("Câmera indisponível neste navegador (requer HTTPS).", "is-error");
      return;
    }

    try {
      stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: { ideal: facingMode },
          width: { ideal: 1280 },
          height: { ideal: 720 }
        },
        audio: false
      });
    } catch {
      try {
        stream = await navigator.mediaDevices.getUserMedia({ video: true, audio: false });
      } catch {
        setStatus("Permissão de câmera negada. Autorize o acesso nas configurações do navegador.", "is-error");
        return;
      }
    }

    const video = overlayEl.querySelector("#sp-qr-video");
    video.srcObject = stream;
    await video.play().catch(() => {});

    // Verifica suporte a lanterna
    const track = stream.getVideoTracks?.()[0];
    const torchBtn = overlayEl.querySelector("#sp-qr-torch-btn");
    if (torchBtn) {
      const caps = track?.getCapabilities?.();
      torchBtn.hidden = !(caps && caps.torch);
      torchBtn.classList.remove("is-active");
    }

    setStatus("Procurando QR Code na tela da live...");

    // Motor 1: BarcodeDetector nativo (Chrome/Android) | Motor 2: jsQR fallback (iOS/Firefox)
    let detector = null;
    if ("BarcodeDetector" in window) {
      try { detector = new window.BarcodeDetector({ formats: ["qr_code"] }); } catch {}
    }
    const jsQr = detector ? null : await loadJsQrFallback();
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d", { willReadFrequently: true });

    const tick = async () => {
      if (!stream || detectedLock || !overlayEl || overlayEl.hidden) return;
      if (video.readyState >= 2 && video.videoWidth > 0) {
        try {
          if (detector) {
            const codes = await detector.detect(video);
            if (codes && codes.length && codes[0].rawValue) {
              handleQrResult(codes[0].rawValue);
              return;
            }
          } else if (jsQr && ctx) {
            const w = Math.min(640, video.videoWidth);
            const h = Math.round((video.videoHeight / video.videoWidth) * w);
            canvas.width = w;
            canvas.height = h;
            ctx.drawImage(video, 0, 0, w, h);
            const imgData = ctx.getImageData(0, 0, w, h);
            const decoded = jsQr(imgData.data, w, h, { inversionAttempts: "dontInvert" });
            if (decoded && decoded.data) {
              handleQrResult(decoded.data);
              return;
            }
          }
        } catch {}
      }
      scanTimer = setTimeout(() => {
        scanRaf = requestAnimationFrame(tick);
      }, 140);
    };
    scanRaf = requestAnimationFrame(tick);
  }

  function openScanner() {
    ensureOverlay();
    overlayEl.hidden = false;
    document.body.classList.add("sp-qr-scanner-open");
    startCamera();
  }

  function closeScanner() {
    stopCamera();
    if (overlayEl) overlayEl.hidden = true;
    document.body.classList.remove("sp-qr-scanner-open");
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", createFab);
  } else {
    createFab();
  }

  window.StreamPixQrScanner = { open: openScanner, close: closeScanner };
})();
