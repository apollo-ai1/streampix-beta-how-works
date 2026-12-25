// StreamPix Studio — Anúncio Dinâmico (Beta)
// Editor visual completo de Sidebar (Esquerda/Direita) e/ou Footer com fundo de imagem/GIF,
// camadas arrastáveis e redimensionáveis de Texto, Imagem/GIF e QR Code StreamPix ao vivo.
import { generateQrSvg } from "./assets/qrcode-gen.js?v=20261201s18";
import {
  resolveDynamicAdText,
  isVideoSrc,
  mountPixelArtBackground,
  mountChromaKeyVideo
} from "./assets/ad-fx-engine.js?v=20261225w1";

const STORAGE_KEY = "streampix-dynamic-ad-v1";
const SESSION_KEY = "streampix-auth-session-v1";
const TOKEN_KEY = "streampix-auth-token-v1";
const SYNC_CHANNEL = "streampix-ad-sync";

function uid(prefix = "el") {
  return `${prefix}_${Math.random().toString(36).slice(2, 9)}`;
}

function clamp(v, min, max) {
  const n = Number(v);
  if (!Number.isFinite(n)) return min;
  return Math.max(min, Math.min(max, n));
}

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

function getToken() {
  try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
}

function getCreatorHandle() {
  const user = readSession();
  const raw = String(user?.handle || user?.username || "").trim().replace(/^@/, "");
  return raw && raw.toLowerCase() !== "anonymous" ? raw : "seucanal";
}

function formatDisplayHost(handle = getCreatorHandle()) {
  const host = ["localhost", "127.0.0.1"].includes(location.hostname) ? "streampix.investechsoftwares.com" : location.host;
  return `${host}/@${handle}`;
}

function buildDonateUrl(handle = getCreatorHandle()) {
  return `${location.origin}/@${encodeURIComponent(handle)}`;
}

function buildObsAdUrl(handle = getCreatorHandle()) {
  return `${location.origin}/overlay/ad/${encodeURIComponent(handle)}`;
}

function escapeHtml(str) {
  return String(str ?? "")
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;");
}

function showToast(msg) {
  let toast = document.querySelector("#sp-auth-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "sp-auth-toast";
    toast.className = "sp-toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>${escapeHtml(msg)}</span>`;
  toast.classList.add("is-visible");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

// ============================================================================
// CONFIGURAÇÃO PADRÃO & PRESETS DO ANÚNCIO DINÂMICO
// ============================================================================
export function createDefaultDynamicAdConfig() {
  return {
    widgetSubtype: "dynamic_ad",
    adMode: "lbar", // "lbar" (Sidebar + Header/Footer com Pixel-Art) | "chromakey" (Vídeo comercial sem fundo)
    name: "streampix-promo-25-off",
    stageBg: "checker",
    sidebar: {
      enabled: true,
      side: "right", // "left" | "right"
      widthPct: 21,
      bgColor: "#091026",
      bgColor2: "#1e1042",
      useGradient: true,
      opacity: 96,
      borderColor: "#14d3e0",
      borderWidth: 2,
      bgImage: "",
      bgImageMeta: "",
      bgFit: "cover",
      bgPosX: 50,
      bgPosY: 50,
      bgScrimColor: "#050914",
      bgScrimOpacity: 25,
      bgPixelArt: false,
      bgPixelSize: 48
    },
    footer: {
      enabled: true,
      position: "bottom", // "bottom" (Footer) | "top" (Header)
      heightPct: 16,
      spanMode: "beside-sidebar", // "beside-sidebar" | "full"
      bgColor: "#0b1437",
      bgColor2: "#2e1065",
      useGradient: true,
      opacity: 96,
      borderColor: "#14d3e0",
      borderWidth: 2,
      bgImage: "",
      bgImageMeta: "",
      bgFit: "cover",
      bgPosX: 50,
      bgPosY: 50,
      bgScrimColor: "#050914",
      bgScrimOpacity: 25,
      bgPixelArt: false,
      bgPixelSize: 48
    },
    chroma: {
      videoSrc: "",
      videoMeta: "",
      nativeAlpha: false,
      keyColor: "#00ff00",
      tolerance: 38,
      smoothness: 14,
      despill: 45,
      x: 26,
      y: 74,
      w: 48,
      h: 48,
      fit: "contain",
      anim: "slide-up", // "none" | "slide-up" | "slide-left" | "slide-right" | "pop-in" | "float" | "pulse" | "swing"
      animDuration: 0.75,
      loop: true,
      muted: true
    },
    elements: [
      {
        id: "el_badge_top",
        type: "text",
        zone: "sidebar",
        visible: true,
        x: 50,
        y: 12,
        w: 88,
        h: 10,
        rotation: 0,
        opacity: 100,
        zIndex: 10,
        text: "STREAMPIX PAY",
        fontSize: 1.5,
        fontWeight: 900,
        fontFamily: "Inter, 'Helvetica Neue', Arial, sans-serif",
        align: "center",
        color: "#04131c",
        bgEnabled: true,
        bgColor: "#14d3e0",
        bgOpacity: 100,
        radius: 99,
        shadow: false,
        anim: "pulse"
      },
      {
        id: "el_qr_main",
        type: "qrcode",
        zone: "sidebar",
        visible: true,
        x: 50,
        y: 50,
        w: 82,
        h: 46,
        rotation: 0,
        opacity: 100,
        zIndex: 12,
        qrSource: "streampix",
        customUrl: "",
        cardTheme: "livepix",
        moduleStyle: "fluid",
        centerIcon: true,
        showUrl: true,
        caption: "25% DE VOLTA"
      },
      {
        id: "el_side_sub",
        type: "text",
        zone: "sidebar",
        visible: true,
        x: 50,
        y: 86,
        w: 88,
        h: 16,
        rotation: 0,
        opacity: 98,
        zIndex: 11,
        text: "Aponte a câmera e apoie a live com PIX!",
        fontSize: 1.2,
        fontWeight: 700,
        fontFamily: "Inter, 'Helvetica Neue', Arial, sans-serif",
        align: "center",
        color: "#e2e8f0",
        bgEnabled: false,
        bgColor: "#000000",
        bgOpacity: 40,
        radius: 8,
        shadow: true,
        anim: "none"
      },
      {
        id: "el_footer_headline",
        type: "text",
        zone: "footer",
        visible: true,
        x: 50,
        y: 30,
        w: 92,
        h: 36,
        rotation: 0,
        opacity: 100,
        zIndex: 11,
        text: "NA PRIMEIRA DONATE",
        fontSize: 1.95,
        fontWeight: 900,
        fontFamily: "Inter, 'Helvetica Neue', Arial, sans-serif",
        align: "center",
        color: "#67e8f9",
        bgEnabled: false,
        bgColor: "#000000",
        bgOpacity: 35,
        radius: 8,
        shadow: true,
        anim: "glow"
      },
      {
        id: "el_footer_cta",
        type: "text",
        zone: "footer",
        visible: true,
        x: 50,
        y: 70,
        w: 94,
        h: 42,
        rotation: 0,
        opacity: 100,
        zIndex: 10,
        text: "USE O CÓDIGO \"{NOMEDOUSUÁRIOCRIADOR}\" E GANHE 25% DE VOLTA EM STREAMPIX PAY",
        fontSize: 1.4,
        fontWeight: 800,
        fontFamily: "Inter, 'Helvetica Neue', Arial, sans-serif",
        align: "center",
        color: "#ffffff",
        bgEnabled: true,
        bgColor: "#7c3aed",
        bgOpacity: 78,
        radius: 10,
        shadow: true,
        anim: "none"
      }
    ]
  };
}

function mergeConfig(raw) {
  const def = createDefaultDynamicAdConfig();
  if (!raw || typeof raw !== "object") return def;
  return {
    ...def,
    ...raw,
    widgetSubtype: "dynamic_ad",
    adMode: raw.adMode === "chromakey" ? "chromakey" : "lbar",
    name: String(raw.name || def.name).slice(0, 60),
    stageBg: ["white", "checker", "stream"].includes(raw.stageBg) ? raw.stageBg : "checker",
    sidebar: { ...def.sidebar, ...(raw.sidebar || {}) },
    footer: { ...def.footer, ...(raw.footer || {}) },
    chroma: { ...def.chroma, ...(raw.chroma || {}) },
    elements: Array.isArray(raw.elements) ? raw.elements.map((el) => ({ ...el })) : def.elements
  };
}

// ============================================================================
// OTIMIZADOR DE IMAGEM, PRESERVAÇÃO DE GIF ANIMADO & SUPORTE A VÍDEO (.WEBM/.MP4)
// ============================================================================
async function processMediaFile(file, { maxDim = 960, quality = 0.84 } = {}) {
  const origKb = Math.max(1, Math.round(file.size / 1024));
  const isVideo = file.type.startsWith("video/") || /\.(?:webm|mp4|mov|m4v|ogv)$/i.test(file.name);
  const isGif = file.type === "image/gif" || /\.gif$/i.test(file.name);
  const isSvg = file.type === "image/svg+xml" || /\.svg$/i.test(file.name);

  if (isVideo) {
    if (file.size > 12 * 1024 * 1024) {
      throw new Error("Vídeo muito grande (máx. 12 MB para sincronização rápida). Otimize para WebM/MP4 ou use uma URL externa.");
    }
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ""));
      fr.onerror = () => reject(new Error("Falha ao ler vídeo"));
      fr.readAsDataURL(file);
    });
    return {
      dataUrl,
      isVideo: true,
      isGif: false,
      meta: `Vídeo ${file.name.split(".").pop().toUpperCase()} (${origKb} KB)`,
      origKb,
      finalKb: origKb
    };
  }

  if (isGif || isSvg) {
    const dataUrl = await new Promise((resolve, reject) => {
      const fr = new FileReader();
      fr.onload = () => resolve(String(fr.result || ""));
      fr.onerror = () => reject(new Error("Falha ao ler arquivo"));
      fr.readAsDataURL(file);
    });
    return {
      dataUrl,
      isGif,
      meta: isGif
        ? `GIF animado preservado (${origKb} KB)`
        : `SVG vetorial (${origKb} KB)`,
      origKb,
      finalKb: origKb
    };
  }

  // Otimiza PNG/JPG/WebP via Canvas mantendo transparência
  const rawUrl = await new Promise((resolve, reject) => {
    const fr = new FileReader();
    fr.onload = () => resolve(String(fr.result || ""));
    fr.onerror = () => reject(new Error("Falha ao ler imagem"));
    fr.readAsDataURL(file);
  });

  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Imagem inválida"));
    el.src = rawUrl;
  });

  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 1) * ratio));
  const h = Math.max(1, Math.round((img.naturalHeight || 1) * ratio));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  ctx.drawImage(img, 0, 0, w, h);

  let optimized = canvas.toDataURL("image/webp", quality);
  if (!optimized.startsWith("data:image/webp")) {
    optimized = canvas.toDataURL("image/png");
  }
  const finalDataUrl = optimized.length < rawUrl.length ? optimized : rawUrl;
  const finalKb = Math.max(1, Math.round((finalDataUrl.length * 0.75) / 1024));
  const savedPct = origKb > finalKb ? Math.round(((origKb - finalKb) / origKb) * 100) : 0;

  return {
    dataUrl: finalDataUrl,
    isGif: false,
    meta: savedPct > 5
      ? `Otimizado ${w}×${h} · ${origKb} KB → ${finalKb} KB (-${savedPct}%)`
      : `Otimizado ${w}×${h} · ${finalKb} KB`,
    origKb,
    finalKb
  };
}

async function reoptimizeDataUrl(dataUrl, maxDim = 640, quality = 0.78) {
  if (!dataUrl || dataUrl.startsWith("data:image/gif")) {
    return { dataUrl, meta: "GIF animado mantido intacto" };
  }
  const origKb = Math.max(1, Math.round((dataUrl.length * 0.75) / 1024));
  const img = await new Promise((resolve, reject) => {
    const el = new Image();
    el.crossOrigin = "anonymous";
    el.onload = () => resolve(el);
    el.onerror = () => reject(new Error("Não foi possível otimizar esta URL (CORS)."));
    el.src = dataUrl;
  });
  const ratio = Math.min(1, maxDim / Math.max(img.naturalWidth || 1, img.naturalHeight || 1));
  const w = Math.max(1, Math.round((img.naturalWidth || 1) * ratio));
  const h = Math.max(1, Math.round((img.naturalHeight || 1) * ratio));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  canvas.getContext("2d").drawImage(img, 0, 0, w, h);
  let out = canvas.toDataURL("image/webp", quality);
  if (!out.startsWith("data:image/webp")) out = canvas.toDataURL("image/png");
  const finalKb = Math.max(1, Math.round((out.length * 0.75) / 1024));
  return {
    dataUrl: out,
    meta: `Otimizado ${w}×${h} · ${origKb} KB → ${finalKb} KB`
  };
}

// ============================================================================
// CÁLCULO DE GEOMETRIA DAS ZONAS (SIDEBAR ESQ/DIR + FOOTER)
// ============================================================================
function computeZoneRects(cfg) {
  if (cfg.adMode === "chromakey") return { sidebarRect: null, footerRect: null };
  const sideOn = Boolean(cfg.sidebar?.enabled);
  const footOn = Boolean(cfg.footer?.enabled);
  const side = cfg.sidebar?.side === "right" ? "right" : "left";
  const sideW = clamp(cfg.sidebar?.widthPct ?? 21, 12, 42);
  const footH = clamp(cfg.footer?.heightPct ?? 16, 8, 34);
  const footFull = cfg.footer?.spanMode === "full";
  const footPos = cfg.footer?.position === "top" ? "top" : "bottom";

  const sidebarRect = sideOn
    ? {
        top: footOn && footFull && footPos === "top" ? footH : 0,
        height: footOn && footFull ? 100 - footH : 100,
        left: side === "left" ? 0 : 100 - sideW,
        width: sideW,
        side
      }
    : null;

  const footerRect = footOn
    ? {
        position: footPos,
        height: footH,
        left: sideOn && !footFull && side === "left" ? sideW : 0,
        width: sideOn && !footFull ? 100 - sideW : 100
      }
    : null;

  return { sidebarRect, footerRect };
}

function buildZoneBgStyle(zoneCfg) {
  const opacity = clamp(zoneCfg.opacity ?? 96, 0, 100) / 100;
  const hexToRgba = (hex, a) => {
    const clean = String(hex || "#0f172a").replace("#", "");
    const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean.padEnd(6, "0");
    const n = parseInt(full.slice(0, 6), 16);
    const r = (n >> 16) & 255;
    const g = (n >> 8) & 255;
    const b = n & 255;
    return `rgba(${r}, ${g}, ${b}, ${a.toFixed(3)})`;
  };
  if (zoneCfg.useGradient) {
    return `linear-gradient(155deg, ${hexToRgba(zoneCfg.bgColor, opacity)} 0%, ${hexToRgba(zoneCfg.bgColor2 || zoneCfg.bgColor, opacity)} 100%)`;
  }
  return hexToRgba(zoneCfg.bgColor, opacity);
}

// ============================================================================
// RENDERIZAÇÃO DE ELEMENTO (USADO NA PREVIEW INTERATIVA)
// ============================================================================
function renderElementInnerHtml(el, handle) {
  if (el.type === "text") {
    const bgAlpha = clamp(el.bgOpacity ?? 85, 0, 100) / 100;
    const bgStyle = el.bgEnabled
      ? `background:${hexAlpha(el.bgColor || "#14d3e0", bgAlpha)};border-radius:${clamp(el.radius ?? 8, 0, 99)}px;padding:0.35em 0.7em;`
      : `background:transparent;padding:0.1em 0.25em;`;
    const shadow = el.shadow ? "text-shadow:0 2px 10px rgba(0,0,0,0.65);" : "";
    const animClass = el.anim === "pulse" ? "dad-anim-pulse" : el.anim === "glow" ? "dad-anim-glow" : "";
    const marqueeClass = el.anim === "marquee" ? "is-marquee" : "";
    const justify = el.align === "left" ? "flex-start" : el.align === "right" ? "flex-end" : "center";
    return `
      <div class="dad-item-text-box ${marqueeClass} ${animClass}"
        style="justify-content:${justify};text-align:${el.align || "center"};font-size:${clamp(el.fontSize || 1.5, 0.7, 5)}cqw;font-weight:${el.fontWeight || 700};font-family:${escapeHtml(el.fontFamily || "Inter, sans-serif")};color:${escapeHtml(el.color || "#ffffff")};${bgStyle}${shadow}">
        <span class="dad-item-text-inner">${escapeHtml(resolveDynamicAdText(el.text || "Seu texto aqui", handle))}</span>
      </div>`;
  }

  if (el.type === "image") {
    if (!el.src) {
      return `<div class="dad-item-media-empty"><i class="fa-regular fa-image"></i><span>Envie imagem ou GIF</span></div>`;
    }
    const radius = clamp(el.radius ?? 8, 0, 50);
    const fit = el.fit === "cover" ? "cover" : "contain";
    const shadow = el.shadow ? "filter:drop-shadow(0 6px 14px rgba(0,0,0,0.45));" : "";
    const animClass = el.anim === "pulse" ? "dad-anim-pulse" : "";
    return `<img class="dad-item-media ${animClass}" src="${escapeHtml(el.src)}" alt="" draggable="false" style="object-fit:${fit};border-radius:${radius}%;${shadow}">`;
  }

  if (el.type === "qrcode") {
    const useCustom = el.qrSource === "custom" && String(el.customUrl || "").trim();
    const targetUrl = useCustom ? String(el.customUrl).trim() : buildDonateUrl(handle);
    const displayUrl = useCustom
      ? targetUrl.replace(/^https?:\/\//i, "").slice(0, 28)
      : formatDisplayHost(handle);
    const svg = generateQrSvg(targetUrl, {
      fg: "#000000",
      bg: "#ffffff",
      quietZone: 1,
      centerIcon: el.centerIcon !== false,
      iconHref: "streampix-mark.png",
      moduleStyle: el.moduleStyle || "fluid"
    });
    const themeClass = el.cardTheme === "dark" ? "is-theme-dark" : el.cardTheme === "minimal" ? "is-theme-minimal" : "";
    const showUrl = el.showUrl !== false && el.cardTheme !== "minimal";
    const caption = String(el.caption || "").trim();
    return `
      <div class="dad-item-qr-card ${themeClass}">
        ${showUrl ? `<div class="dad-item-qr-url">${escapeHtml(displayUrl)}</div>` : ""}
        <div class="dad-item-qr-svg">${svg}</div>
        ${caption && el.cardTheme !== "minimal" ? `<div class="dad-item-qr-caption">${escapeHtml(caption)}</div>` : ""}
      </div>`;
  }

  return "";
}

function hexAlpha(hex, alpha) {
  const clean = String(hex || "#000000").replace("#", "");
  const full = clean.length === 3 ? clean.split("").map((c) => c + c).join("") : clean.padEnd(6, "0");
  const n = parseInt(full.slice(0, 6), 16);
  return `rgba(${(n >> 16) & 255}, ${(n >> 8) & 255}, ${n & 255}, ${clamp(alpha, 0, 1).toFixed(3)})`;
}

// ============================================================================
// STUDIO CONTROLLER
// ============================================================================
function initDynamicAdStudio() {
  const root = document.querySelector("#dynamic-ad-settings");
  if (!root) return;

  let config = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || "null");
      return mergeConfig(saved);
    } catch {
      return createDefaultDynamicAdConfig();
    }
  })();

  let activeTab = "layout"; // "layout" | "elements" | "inspect"
  let activeZone = config.sidebar.enabled ? "sidebar" : "footer";
  let selectedId = config.elements[0]?.id || null;
  let showGuides = true;

  function persistLocalAndBroadcast() {
    try { localStorage.setItem(STORAGE_KEY, JSON.stringify(config)); } catch {}
    try {
      const bc = new BroadcastChannel(SYNC_CHANNEL);
      bc.postMessage({ type: "ad-updated", handle: getCreatorHandle(), config });
      bc.close();
    } catch {}
  }

  async function saveToServer(silent = false) {
    persistLocalAndBroadcast();
    const statusEl = root.querySelector("#dad-save-status");
    const layoutSummary = config.sidebar.enabled && config.footer.enabled
      ? `Sidebar (${config.sidebar.side === "right" ? "direita" : "esquerda"}) + Footer · ${config.elements.length} camadas`
      : config.sidebar.enabled
        ? `Sidebar (${config.sidebar.side === "right" ? "direita" : "esquerda"}) · ${config.elements.length} camadas`
        : config.footer.enabled
          ? `Footer inferior · ${config.elements.length} camadas`
          : "Nenhuma barra ativa";

    window.StreamPixUpsertLocalWidgetCard?.({
      type: "dynamic_ad",
      name: config.name || "anuncio-dinamico-01",
      title: layoutSummary
    });

    const tok = getToken();
    if (!tok) {
      if (statusEl) statusEl.textContent = "Salvo localmente neste navegador (faça login para sincronizar no servidor).";
      if (!silent) showToast("Anúncio Dinâmico salvo localmente!");
      return;
    }

    if (statusEl) statusEl.textContent = "Sincronizando com o servidor e OBS...";
    try {
      const res = await fetch("/api/widgets", {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${tok}`
        },
        body: JSON.stringify({
          widgetType: "dynamic_ad",
          name: config.name || "anuncio-dinamico-01",
          config
        })
      });
      if (res.ok) {
        if (statusEl) statusEl.textContent = "Publicado e sincronizado em tempo real no OBS!";
        if (!silent) showToast("Anúncio Dinâmico aplicado e sincronizado no OBS!");
      } else {
        const err = await res.json().catch(() => null);
        if (statusEl) statusEl.textContent = err?.error || "Salvo localmente (limite de tamanho no servidor).";
        if (!silent) showToast("Salvo localmente! Dica: otimize imagens muito grandes para sincronizar na nuvem.");
      }
    } catch {
      if (statusEl) statusEl.textContent = "Salvo localmente (sem conexão com o servidor).";
    }
  }

  function getSelectedElement() {
    return config.elements.find((e) => e.id === selectedId) || null;
  }

  function ensureActiveZoneValid() {
    if (activeZone === "sidebar" && !config.sidebar.enabled && config.footer.enabled) activeZone = "footer";
    if (activeZone === "footer" && !config.footer.enabled && config.sidebar.enabled) activeZone = "sidebar";
  }

  function applyPreset(preset) {
    if (preset === "both") {
      config.sidebar.enabled = true;
      config.footer.enabled = true;
    } else if (preset === "sidebar") {
      config.sidebar.enabled = true;
      config.footer.enabled = false;
      activeZone = "sidebar";
    } else if (preset === "footer") {
      config.sidebar.enabled = false;
      config.footer.enabled = true;
      activeZone = "footer";
    }
    ensureActiveZoneValid();
    persistLocalAndBroadcast();
    renderAll();
  }

  function addElement(type, extra = {}) {
    ensureActiveZoneValid();
    const zone = config[activeZone]?.enabled ? activeZone : (config.sidebar.enabled ? "sidebar" : "footer");
    if (!config.sidebar.enabled && !config.footer.enabled) {
      config.sidebar.enabled = true;
      activeZone = "sidebar";
    }
    const maxZ = config.elements.reduce((m, e) => Math.max(m, Number(e.zIndex || 10)), 10);
    let item;
    if (type === "text") {
      item = {
        id: uid("txt"),
        type: "text",
        zone,
        visible: true,
        x: 50,
        y: zone === "footer" ? 50 : 28,
        w: zone === "footer" ? 42 : 84,
        h: zone === "footer" ? 56 : 14,
        rotation: 0,
        opacity: 100,
        zIndex: maxZ + 1,
        text: zone === "footer" ? "SEU ANÚNCIO OU CUPOM AQUI" : "NOVO TEXTO",
        fontSize: zone === "footer" ? 1.65 : 1.45,
        fontWeight: 800,
        fontFamily: "Inter, 'Helvetica Neue', Arial, sans-serif",
        align: "center",
        color: "#ffffff",
        bgEnabled: true,
        bgColor: "#0ea5e9",
        bgOpacity: 90,
        radius: 10,
        shadow: true,
        anim: "none",
        ...extra
      };
    } else if (type === "image") {
      item = {
        id: uid("img"),
        type: "image",
        zone,
        visible: true,
        x: 50,
        y: 50,
        w: zone === "footer" ? 18 : 76,
        h: zone === "footer" ? 80 : 28,
        rotation: 0,
        opacity: 100,
        zIndex: maxZ + 1,
        src: "",
        mediaMeta: "",
        isGif: false,
        fit: "contain",
        radius: 8,
        shadow: false,
        anim: "none",
        ...extra
      };
    } else {
      // QR Code do StreamPix
      item = {
        id: uid("qr"),
        type: "qrcode",
        zone,
        visible: true,
        x: zone === "footer" ? 91 : 50,
        y: 50,
        w: zone === "footer" ? 11 : 78,
        h: zone === "footer" ? 86 : 42,
        rotation: 0,
        opacity: 100,
        zIndex: maxZ + 1,
        qrSource: "streampix",
        customUrl: "",
        cardTheme: "livepix",
        moduleStyle: "fluid",
        centerIcon: true,
        showUrl: zone !== "footer",
        caption: zone === "footer" ? "" : "ESCANEIE O PIX",
        ...extra
      };
    }
    config.elements.push(item);
    selectedId = item.id;
    activeTab = "inspect";
    persistLocalAndBroadcast();
    renderAll();
  }

  function autoOptimizeElement(el) {
    if (!el) return;
    if (el.type === "qrcode") {
      el.cardTheme = el.cardTheme === "minimal" ? "livepix" : el.cardTheme;
      el.moduleStyle = "fluid";
      el.centerIcon = true;
      el.opacity = 100;
      el.rotation = 0;
      if (el.zone === "sidebar") {
        el.x = 50;
        el.w = clamp(el.w, 72, 86);
        el.h = clamp(Math.round(el.w * 0.56), 34, 48);
        el.showUrl = true;
      } else {
        el.y = 50;
        el.h = 86;
        el.w = 12;
        el.showUrl = false;
      }
      showToast("QR Code otimizado para escaneamento rápido no OBS!");
    } else if (el.type === "text") {
      el.rotation = 0;
      el.opacity = 100;
      el.shadow = true;
      if (el.zone === "sidebar") {
        el.x = 50;
        el.w = 86;
        el.align = "center";
        el.fontSize = clamp(el.fontSize || 1.4, 1.2, 2.1);
      } else {
        el.y = 50;
        el.h = 62;
        el.fontSize = clamp(el.fontSize || 1.6, 1.35, 2.4);
      }
      showToast("Texto otimizado para contraste e leitura na transmissão!");
    } else if (el.type === "image") {
      el.rotation = 0;
      el.fit = "contain";
      if (el.zone === "sidebar") {
        el.x = 50;
        el.w = clamp(el.w, 60, 86);
      } else {
        el.y = 50;
        el.h = clamp(el.h, 68, 86);
      }
      if (el.src && el.src.startsWith("data:image/") && !el.src.startsWith("data:image/gif")) {
        reoptimizeDataUrl(el.src).then((res) => {
          el.src = res.dataUrl;
          el.mediaMeta = res.meta;
          persistLocalAndBroadcast();
          renderAll();
          showToast(`Mídia otimizada! ${res.meta}`);
        }).catch(() => {});
        return;
      }
      showToast("Posição e proporção da mídia otimizadas!");
    }
    persistLocalAndBroadcast();
    renderAll();
  }

  // ---------- MONTAGEM DA ESTRUTURA BASE ----------
  root.innerHTML = `
    <div class="dad-shell">
      <div class="dad-controls">
        <div class="dad-header-card">
          <div class="dad-header-top">
            <div class="dad-header-title">
              <span class="dad-header-badge-icon"><i class="fa-solid fa-rectangle-ad"></i></span>
              <div>
                <h2>Anúncio Dinâmico <span class="sp-beta-pill">BETA</span></h2>
                <p>Crie sidebar lateral (esq/dir) e/ou footer com fundos, textos, GIFs e QR Code.</p>
              </div>
            </div>
          </div>
          <label class="dad-field">
            <span>Nome do anúncio</span>
            <input type="text" id="dad-widget-name" maxlength="60" placeholder="anuncio-patrocinador-01">
          </label>
          <div class="dad-tabs" role="tablist">
            <button type="button" class="dad-tab-btn is-active" data-dad-tab="layout"><i class="fa-solid fa-table-columns"></i> Layout &amp; Fundo</button>
            <button type="button" class="dad-tab-btn" data-dad-tab="elements"><i class="fa-solid fa-layer-group"></i> Camadas</button>
            <button type="button" class="dad-tab-btn" data-dad-tab="inspect"><i class="fa-solid fa-sliders"></i> Posicionar</button>
          </div>
        </div>

        <div id="dad-tab-layout" class="dad-tab-pane"></div>
        <div id="dad-tab-elements" class="dad-tab-pane" hidden></div>
        <div id="dad-tab-inspect" class="dad-tab-pane" hidden></div>
      </div>

      <aside class="dad-preview-col" aria-label="Preview dinâmica do Anúncio">
        <div class="dad-preview-topbar">
          <span class="qr-preview-badge"><i class="fa-solid fa-circle"></i> Preview dinâmica 16:9</span>
          <div class="dad-preview-tools">
            <div class="qr-stage-bg-switch" role="group" aria-label="Fundo da preview">
              <button type="button" class="qr-bg-btn is-active" data-dad-stage-bg="white" aria-pressed="true">Branco</button>
              <button type="button" class="qr-bg-btn" data-dad-stage-bg="checker" aria-pressed="false">OBS</button>
              <button type="button" class="qr-bg-btn" data-dad-stage-bg="stream" aria-pressed="false">Live</button>
            </div>
            <button type="button" class="dad-btn is-sm" id="dad-toggle-guides" title="Mostrar ou ocultar guias de edição">
              <i class="fa-solid fa-border-all"></i> Guias
            </button>
          </div>
        </div>

        <div class="dad-stage-wrap">
          <div class="dad-stage is-bg-white" id="dad-stage">
            <div class="dad-stage-live-watermark">Área da sua transmissão (16:9)</div>
            <div class="dad-zone" id="dad-zone-sidebar" data-zone="sidebar">
              <div class="dad-zone-bg-slot" id="dad-sidebar-bg-slot"></div>
              <div class="dad-zone-scrim" id="dad-sidebar-scrim"></div>
              <span class="dad-zone-tag" id="dad-sidebar-tag">Sidebar</span>
              <div class="dad-snap-x"></div>
              <div class="dad-snap-y"></div>
              <div class="dad-zone-items" id="dad-sidebar-items"></div>
            </div>
            <div class="dad-zone" id="dad-zone-footer" data-zone="footer">
              <div class="dad-zone-bg-slot" id="dad-footer-bg-slot"></div>
              <div class="dad-zone-scrim" id="dad-footer-scrim"></div>
              <span class="dad-zone-tag" id="dad-footer-tag">Footer</span>
              <div class="dad-snap-x"></div>
              <div class="dad-snap-y"></div>
              <div class="dad-zone-items" id="dad-footer-items"></div>
            </div>
            <div class="dad-zone-chroma" id="dad-zone-chroma" hidden>
              <div class="dad-chroma-media-slot" id="dad-chroma-media-slot"></div>
              <span class="dad-zone-tag">Comercial Sem Fundo</span>
              <span class="dad-resize-handle" data-chroma-resize="se" title="Arraste para redimensionar a área do vídeo"></span>
            </div>
          </div>
          <div class="dad-tip-strip">
            <span><i class="fa-solid fa-hand-pointer"></i> <strong>Arraste</strong> qualquer item na preview para mover · <strong>Canto azul</strong> redimensiona · <strong>Setas</strong> ajustam fino.</span>
            <span id="dad-coords-readout"></span>
          </div>
        </div>

        <div class="dad-save-bar">
          <p class="dad-save-status" id="dad-save-status">Pronto para aplicar no seu OBS em tempo real.</p>
          <div class="dad-save-btns">
            <button type="button" class="qrcode-reset-button" id="dad-reset-btn">
              <i class="fa-solid fa-rotate-left"></i> Voltar ao padrão
            </button>
            <button type="button" class="qrcode-save-button" id="dad-save-btn">
              <i class="fa-solid fa-check"></i> Salvar e atualizar OBS
            </button>
          </div>
        </div>

        <div class="obs-live-dock">
          <div class="obs-live-dock-head">
            <strong><i class="fa-solid fa-tower-broadcast"></i> Fonte Navegador OBS · Anúncio Dinâmico (1920×1080)</strong>
            <small>Adicione como Navegador no OBS (1920×1080, fundo transparente). Atualiza ao vivo.</small>
          </div>
          <div class="obs-url-copy-bar">
            <code id="obs-ad-url-display">streampix.investechsoftwares.com/overlay/ad/@seucanal</code>
            <button type="button" class="studio-btn is-primary" data-obs-copy="ad"><i class="fa-regular fa-copy"></i><span>Copiar</span></button>
          </div>
          <div class="obs-live-dock-btns">
            <button type="button" class="studio-btn" data-obs-open="ad"><i class="fa-solid fa-arrow-up-right-from-square"></i><span>Abrir overlay OBS</span></button>
            <button type="button" class="studio-btn" id="dad-quick-add-qr"><i class="fa-solid fa-qrcode"></i><span>+ Inserir QR StreamPix</span></button>
          </div>
        </div>
      </aside>
    </div>
    <input type="file" id="dad-hidden-file-input" accept="image/png,image/jpeg,image/webp,image/gif,image/svg+xml,video/webm,video/mp4,video/quicktime" hidden>
  `;

  let cleanupSideBg = () => {};
  let cleanupFootBg = () => {};
  let cleanupChromaVid = () => {};
  let lastSideBgKey = "";
  let lastFootBgKey = "";
  let lastChromaKey = "";

  const fileInput = root.querySelector("#dad-hidden-file-input");
  let pendingFileCallback = null;

  fileInput.addEventListener("change", async () => {
    const file = fileInput.files?.[0];
    fileInput.value = "";
    if (!file || !pendingFileCallback) return;
    const cb = pendingFileCallback;
    pendingFileCallback = null;
    try {
      const result = await processMediaFile(file);
      cb(result);
    } catch (e) {
      showToast(e?.message || "Erro ao processar arquivo de mídia.");
    }
  });

  function pickMediaFile(cb) {
    pendingFileCallback = cb;
    fileInput.click();
  }

  // ---------- RENDERIZAÇÃO DAS ABAS DE CONTROLES ----------
  function renderLayoutTab() {
    const pane = root.querySelector("#dad-tab-layout");
    const isChroma = config.adMode === "chromakey";
    const s = config.sidebar;
    const f = config.footer;
    const ck = config.chroma;
    const presetMode = s.enabled && f.enabled ? "both" : s.enabled ? "sidebar" : f.enabled ? "footer" : "";

    if (isChroma) {
      pane.innerHTML = `
        <div class="dad-panel-section">
          <div class="dad-section-head">
            <strong><i class="fa-solid fa-clapperboard"></i> Tipo de Anúncio Dinâmico</strong>
          </div>
          <div class="dad-mode-switch" role="group" aria-label="Modo do Anúncio Dinâmico">
            <button type="button" class="dad-mode-card" data-dad-admode="lbar">
              <i class="fa-solid fa-table-columns"></i>
              <span><strong>Banner L-Bar + Pixel-Art</strong><small>Sidebar, Header/Footer, texto &amp; QR</small></span>
            </button>
            <button type="button" class="dad-mode-card is-active" data-dad-admode="chromakey">
              <i class="fa-solid fa-wand-sparkles"></i>
              <span><strong>Vídeo Chroma Key</strong><small>Comercial sem fundo em área livre</small></span>
            </button>
          </div>
        </div>

        <div class="dad-panel-section">
          <div class="dad-section-head">
            <strong><i class="fa-solid fa-film"></i> Vídeo Comercial (Chroma Key / Sem Fundo)</strong>
          </div>
          <p class="dad-section-sub">Oculta a Sidebar e a Header/Footer e exibe seu comercial animado direto na tela sem fundo.</p>
          <div class="dad-media-actions">
            <button type="button" class="dad-btn is-primary is-sm" id="dad-ck-upload">
              <i class="fa-solid fa-upload"></i> Enviar vídeo (.webm / .mp4)
            </button>
            ${ck.videoSrc ? `<button type="button" class="dad-btn is-danger is-sm" id="dad-ck-clear"><i class="fa-solid fa-trash"></i> Remover</button>` : ""}
          </div>
          <label class="dad-field">
            <span>Ou URL do vídeo (.webm / .mp4)</span>
            <input type="url" id="dad-ck-url" value="${ck.videoSrc && !ck.videoSrc.startsWith("data:") ? escapeHtml(ck.videoSrc) : ""}" placeholder="https://.../comercial.webm">
          </label>
          ${ck.videoMeta ? `<div class="dad-media-meta"><span><i class="fa-solid fa-film"></i> ${escapeHtml(ck.videoMeta)}</span></div>` : ""}

          <label class="dad-switch">
            <span>Vídeo já tem fundo transparente (WebM Alpha)</span>
            <input type="checkbox" id="dad-ck-native-alpha" ${ck.nativeAlpha ? "checked" : ""}>
          </label>

          <div ${ck.nativeAlpha ? "hidden" : ""} style="display:flex;flex-direction:column;gap:10px;">
            <div class="dad-field">
              <span>Cor para remover (Chroma Key) · <em style="opacity:.8;">ou clique no vídeo!</em></span>
              <div class="dad-color-wrap">
                <input type="color" id="dad-ck-color" value="${escapeHtml(ck.keyColor || "#00ff00")}">
                <code id="dad-ck-color-code">${escapeHtml(ck.keyColor || "#00ff00")}</code>
              </div>
              <div class="dad-swatch-row">
                <button type="button" class="dad-swatch" data-ck-swatch="#00ff00" style="background:#00ff00;" title="Verde Chroma"></button>
                <button type="button" class="dad-swatch" data-ck-swatch="#0000ff" style="background:#0000ff;" title="Azul Chroma"></button>
                <button type="button" class="dad-swatch" data-ck-swatch="#000000" style="background:#000000;" title="Preto"></button>
                <button type="button" class="dad-swatch" data-ck-swatch="#ffffff" style="background:#ffffff;" title="Branco"></button>
                <button type="button" class="dad-swatch" data-ck-swatch="#ff00ff" style="background:#ff00ff;" title="Magenta"></button>
              </div>
            </div>
            <div class="dad-row-2">
              <label class="dad-field">
                <span>Tolerância <output id="dad-ck-tol-out">${ck.tolerance ?? 38}</output></span>
                <input type="range" id="dad-ck-tol" min="5" max="95" step="1" value="${ck.tolerance ?? 38}">
              </label>
              <label class="dad-field">
                <span>Suavização borda <output id="dad-ck-smooth-out">${ck.smoothness ?? 14}</output></span>
                <input type="range" id="dad-ck-smooth" min="1" max="50" step="1" value="${ck.smoothness ?? 14}">
              </label>
            </div>
            <label class="dad-field">
              <span>Remoção de brilho residual (Despill) <output id="dad-ck-despill-out">${ck.despill ?? 45}%</output></span>
              <input type="range" id="dad-ck-despill" min="0" max="100" step="5" value="${ck.despill ?? 45}">
            </label>
          </div>
        </div>

        <div class="dad-panel-section">
          <div class="dad-section-head">
            <strong><i class="fa-solid fa-up-down-left-right"></i> Área Personalizada &amp; Animação</strong>
          </div>
          <div class="dad-seg" style="flex-wrap:wrap;">
            <button type="button" class="dad-seg-btn" data-ck-pos="bl">Inf. Esquerdo</button>
            <button type="button" class="dad-seg-btn" data-ck-pos="br">Inf. Direito</button>
            <button type="button" class="dad-seg-btn" data-ck-pos="center">Centro</button>
            <button type="button" class="dad-seg-btn" data-ck-pos="full">Tela Cheia</button>
          </div>
          <div class="dad-row-2">
            <label class="dad-field">
              <span>Posição X <output id="dad-ck-x-out">${Math.round(ck.x ?? 26)}%</output></span>
              <input type="range" id="dad-ck-x" min="5" max="95" step="1" value="${Math.round(ck.x ?? 26)}">
            </label>
            <label class="dad-field">
              <span>Posição Y <output id="dad-ck-y-out">${Math.round(ck.y ?? 74)}%</output></span>
              <input type="range" id="dad-ck-y" min="5" max="95" step="1" value="${Math.round(ck.y ?? 74)}">
            </label>
          </div>
          <div class="dad-row-2">
            <label class="dad-field">
              <span>Largura <output id="dad-ck-w-out">${Math.round(ck.w ?? 48)}%</output></span>
              <input type="range" id="dad-ck-w" min="15" max="100" step="1" value="${Math.round(ck.w ?? 48)}">
            </label>
            <label class="dad-field">
              <span>Altura <output id="dad-ck-h-out">${Math.round(ck.h ?? 48)}%</output></span>
              <input type="range" id="dad-ck-h" min="15" max="100" step="1" value="${Math.round(ck.h ?? 48)}">
            </label>
          </div>
          <div class="dad-row-2">
            <label class="dad-field">
              <span>Animação do comercial</span>
              <select id="dad-ck-anim">
                <option value="none" ${ck.anim === "none" ? "selected" : ""}>Sem animação</option>
                <option value="slide-up" ${ck.anim === "slide-up" ? "selected" : ""}>Entrar subindo</option>
                <option value="slide-left" ${ck.anim === "slide-left" ? "selected" : ""}>Entrar da esquerda</option>
                <option value="slide-right" ${ck.anim === "slide-right" ? "selected" : ""}>Entrar da direita</option>
                <option value="pop-in" ${ck.anim === "pop-in" ? "selected" : ""}>Zoom elástico (Pop)</option>
                <option value="float" ${ck.anim === "float" ? "selected" : ""}>Flutuar contínuo</option>
                <option value="pulse" ${ck.anim === "pulse" ? "selected" : ""}>Pulsar destaque</option>
                <option value="swing" ${ck.anim === "swing" ? "selected" : ""}>Balanço suave</option>
              </select>
            </label>
            <label class="dad-field">
              <span>Duração <output id="dad-ck-dur-out">${Number(ck.animDuration || 0.75).toFixed(2)}s</output></span>
              <input type="range" id="dad-ck-dur" min="0.3" max="4" step="0.05" value="${Number(ck.animDuration || 0.75)}">
            </label>
          </div>
          <div class="dad-media-actions">
            <button type="button" class="dad-btn is-sm" id="dad-ck-replay"><i class="fa-solid fa-play"></i> Testar animação</button>
            <label class="dad-switch" style="flex:1;margin:0;padding:4px 8px;">
              <span>Loop contínuo</span>
              <input type="checkbox" id="dad-ck-loop" ${ck.loop !== false ? "checked" : ""}>
            </label>
          </div>
        </div>
      `;

      pane.querySelectorAll("[data-dad-admode]").forEach((btn) => {
        btn.addEventListener("click", () => {
          config.adMode = btn.dataset.dadAdmode === "chromakey" ? "chromakey" : "lbar";
          persistLocalAndBroadcast();
          renderAll();
        });
      });
      pane.querySelector("#dad-ck-upload")?.addEventListener("click", () => {
        pickMediaFile((res) => {
          config.chroma.videoSrc = res.dataUrl;
          config.chroma.videoMeta = res.meta;
          if (/\.webm$/i.test(res.meta || "")) {
            showToast("Vídeo WebM carregado! Ative 'WebM Alpha' se ele já for transparente ou escolha a cor Chroma Key.");
          } else {
            showToast(`Vídeo carregado! ${res.meta}`);
          }
          persistLocalAndBroadcast();
          renderAll();
        });
      });
      pane.querySelector("#dad-ck-clear")?.addEventListener("click", () => {
        config.chroma.videoSrc = "";
        config.chroma.videoMeta = "";
        persistLocalAndBroadcast();
        renderAll();
      });
      pane.querySelector("#dad-ck-url")?.addEventListener("change", (e) => {
        const val = e.target.value.trim();
        config.chroma.videoSrc = val;
        config.chroma.videoMeta = val ? "Vídeo externo vinculado" : "";
        persistLocalAndBroadcast();
        renderAll();
      });
      pane.querySelector("#dad-ck-native-alpha")?.addEventListener("change", (e) => {
        config.chroma.nativeAlpha = e.target.checked;
        persistLocalAndBroadcast();
        renderAll();
      });
      pane.querySelector("#dad-ck-color")?.addEventListener("input", (e) => {
        config.chroma.keyColor = e.target.value;
        const c = pane.querySelector("#dad-ck-color-code");
        if (c) c.textContent = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelectorAll("[data-ck-swatch]").forEach((btn) => {
        btn.addEventListener("click", () => {
          config.chroma.keyColor = btn.dataset.ckSwatch;
          persistLocalAndBroadcast();
          renderAll();
        });
      });
      const bindCkRange = (id, key, suffix = "") => {
        pane.querySelector(id)?.addEventListener("input", (e) => {
          config.chroma[key] = Number(e.target.value);
          const out = pane.querySelector(`${id}-out`);
          if (out) out.textContent = `${key === "animDuration" ? Number(e.target.value).toFixed(2) : e.target.value}${suffix}`;
          persistLocalAndBroadcast();
          renderStage();
        });
      };
      bindCkRange("#dad-ck-tol", "tolerance", "");
      bindCkRange("#dad-ck-smooth", "smoothness", "");
      bindCkRange("#dad-ck-despill", "despill", "%");
      bindCkRange("#dad-ck-x", "x", "%");
      bindCkRange("#dad-ck-y", "y", "%");
      bindCkRange("#dad-ck-w", "w", "%");
      bindCkRange("#dad-ck-h", "h", "%");
      bindCkRange("#dad-ck-dur", "animDuration", "s");

      pane.querySelectorAll("[data-ck-pos]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const p = btn.dataset.ckPos;
          if (p === "bl") Object.assign(config.chroma, { x: 26, y: 74, w: 48, h: 48 });
          if (p === "br") Object.assign(config.chroma, { x: 74, y: 74, w: 48, h: 48 });
          if (p === "center") Object.assign(config.chroma, { x: 50, y: 50, w: 56, h: 56 });
          if (p === "full") Object.assign(config.chroma, { x: 50, y: 50, w: 100, h: 100 });
          persistLocalAndBroadcast();
          renderAll();
        });
      });
      pane.querySelector("#dad-ck-anim")?.addEventListener("change", (e) => {
        config.chroma.anim = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-ck-loop")?.addEventListener("change", (e) => {
        config.chroma.loop = e.target.checked;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-ck-replay")?.addEventListener("click", () => {
        const box = root.querySelector("#dad-zone-chroma");
        if (!box) return;
        const cls = [...box.classList].filter((c) => c.startsWith("dad-ck-anim-"));
        box.classList.remove(...cls);
        void box.offsetWidth;
        if (config.chroma.anim && config.chroma.anim !== "none") {
          box.classList.add(`dad-ck-anim-${config.chroma.anim}`);
        }
      });
      return;
    }

    pane.innerHTML = `
      <div class="dad-panel-section">
        <div class="dad-section-head">
          <strong><i class="fa-solid fa-clapperboard"></i> Tipo de Anúncio Dinâmico</strong>
        </div>
        <div class="dad-mode-switch" role="group" aria-label="Modo do Anúncio Dinâmico">
          <button type="button" class="dad-mode-card is-active" data-dad-admode="lbar">
            <i class="fa-solid fa-table-columns"></i>
            <span><strong>Banner L-Bar + Pixel-Art</strong><small>Sidebar, Header/Footer, texto &amp; QR</small></span>
          </button>
          <button type="button" class="dad-mode-card" data-dad-admode="chromakey">
            <i class="fa-solid fa-wand-sparkles"></i>
            <span><strong>Vídeo Chroma Key</strong><small>Comercial sem fundo em área livre</small></span>
          </button>
        </div>
        <button type="button" class="dad-btn is-primary is-sm" id="dad-apply-streampix-promo" style="width:100%;justify-content:center;">
          <i class="fa-solid fa-bolt"></i> Aplicar modelo StreamPix (25% de volta na 1ª donate)
        </button>
      </div>

      <div class="dad-panel-section">
        <div class="dad-section-head">
          <strong><i class="fa-solid fa-wand-magic-sparkles"></i> Estrutura do Anúncio</strong>
        </div>
        <p class="dad-section-sub">Use <code>{NOMEDOUSUÁRIOCRIADOR}</code> nos textos para inserir automaticamente seu código de criador.</p>
        <div class="dad-preset-grid">
          <button type="button" class="dad-preset-btn ${presetMode === "both" ? "is-active" : ""}" data-dad-preset="both">
            <span class="dad-preset-mini"><span class="m-side"></span><span class="m-foot"></span></span>
            <span>Sidebar + Barra</span>
          </button>
          <button type="button" class="dad-preset-btn ${presetMode === "sidebar" ? "is-active" : ""}" data-dad-preset="sidebar">
            <span class="dad-preset-mini"><span class="m-side"></span></span>
            <span>Só Sidebar</span>
          </button>
          <button type="button" class="dad-preset-btn ${presetMode === "footer" ? "is-active" : ""}" data-dad-preset="footer">
            <span class="dad-preset-mini"><span class="m-foot"></span></span>
            <span>Só Header/Footer</span>
          </button>
        </div>
      </div>

      <div class="dad-panel-section">
        <div class="dad-section-head">
          <strong><i class="fa-solid fa-table-columns"></i> Sidebar Lateral</strong>
        </div>
        <label class="dad-switch">
          <span>Exibir Sidebar Lateral</span>
          <input type="checkbox" id="dad-side-enabled" ${s.enabled ? "checked" : ""}>
        </label>
        <div ${s.enabled ? "" : "hidden"} style="display:flex;flex-direction:column;gap:10px;">
          <div class="dad-field">
            <span>Lado da Sidebar</span>
            <div class="dad-seg">
              <button type="button" class="dad-seg-btn ${s.side === "left" ? "is-active" : ""}" data-side-pos="left">
                <i class="fa-solid fa-align-left"></i> Esquerda
              </button>
              <button type="button" class="dad-seg-btn ${s.side === "right" ? "is-active" : ""}" data-side-pos="right">
                Direita <i class="fa-solid fa-align-right"></i>
              </button>
            </div>
          </div>
          <div class="dad-row-2">
            <label class="dad-field">
              <span>Largura <output id="dad-side-w-out">${s.widthPct}%</output></span>
              <input type="range" id="dad-side-w" min="14" max="38" step="1" value="${s.widthPct}">
            </label>
            <label class="dad-field">
              <span>Opacidade <output id="dad-side-op-out">${s.opacity}%</output></span>
              <input type="range" id="dad-side-op" min="10" max="100" step="2" value="${s.opacity}">
            </label>
          </div>
          <div class="dad-row-2">
            <div class="dad-field">
              <span>Cor de fundo</span>
              <div class="dad-color-wrap">
                <input type="color" id="dad-side-bg1" value="${escapeHtml(s.bgColor)}">
                <code>${escapeHtml(s.bgColor)}</code>
              </div>
            </div>
            <div class="dad-field">
              <span>Cor gradiente / borda</span>
              <div class="dad-color-wrap">
                <input type="color" id="dad-side-bg2" value="${escapeHtml(s.bgColor2)}">
                <code>${escapeHtml(s.bgColor2)}</code>
              </div>
            </div>
          </div>
          <div class="dad-bg-media-box">
            <div class="dad-section-head">
              <strong><i class="fa-regular fa-image"></i> Fundo Visual (Imagem, GIF ou Vídeo)</strong>
              ${s.bgImage && !isVideoSrc(s.bgImage) ? `<img class="dad-media-thumb" src="${escapeHtml(s.bgImage)}" alt="">` : ""}
            </div>
            <div class="dad-media-actions">
              <button type="button" class="dad-btn is-primary is-sm" id="dad-side-bg-upload">
                <i class="fa-solid fa-upload"></i> Enviar imagem / GIF / vídeo
              </button>
              ${s.bgImage ? `<button type="button" class="dad-btn is-danger is-sm" id="dad-side-bg-clear"><i class="fa-solid fa-trash"></i> Remover</button>` : ""}
            </div>
            <label class="dad-field">
              <span>Ou URL da imagem / GIF / vídeo</span>
              <input type="url" id="dad-side-bg-url" value="${s.bgImage && !s.bgImage.startsWith("data:") ? escapeHtml(s.bgImage) : ""}" placeholder="https://.../fundo.png, .gif ou .webm">
            </label>
            ${s.bgImageMeta ? `<div class="dad-media-meta"><span><i class="fa-solid fa-bolt"></i> ${escapeHtml(s.bgImageMeta)}</span></div>` : ""}
            ${s.bgImage ? `
              <label class="dad-switch">
                <span><i class="fa-solid fa-chess-board" style="color:#14d3e0;margin-right:5px;"></i> Transformar em Pixel-Art</span>
                <input type="checkbox" id="dad-side-pixelart" ${s.bgPixelArt ? "checked" : ""}>
              </label>
              <label class="dad-field" ${s.bgPixelArt ? "" : "hidden"}>
                <span>Quantidade de pixels (Resolução) <output id="dad-side-px-out">${s.bgPixelSize || 48} px</output></span>
                <input type="range" id="dad-side-px" min="16" max="160" step="2" value="${s.bgPixelSize || 48}">
              </label>
              <div class="dad-row-2">
                <label class="dad-field">
                  <span>Ajuste</span>
                  <select id="dad-side-bg-fit">
                    <option value="cover" ${s.bgFit === "cover" ? "selected" : ""}>Preencher (cover)</option>
                    <option value="contain" ${s.bgFit === "contain" ? "selected" : ""}>Conter (contain)</option>
                  </select>
                </label>
                <label class="dad-field">
                  <span>Película contraste <output>${s.bgScrimOpacity}%</output></span>
                  <input type="range" id="dad-side-scrim" min="0" max="85" step="5" value="${s.bgScrimOpacity}">
                </label>
              </div>` : ""}
          </div>
        </div>
      </div>

      <div class="dad-panel-section">
        <div class="dad-section-head">
          <strong><i class="fa-solid fa-window-maximize"></i> Header / Footer (Barra Horizontal)</strong>
        </div>
        <label class="dad-switch">
          <span>Exibir barra horizontal</span>
          <input type="checkbox" id="dad-foot-enabled" ${f.enabled ? "checked" : ""}>
        </label>
        <div ${f.enabled ? "" : "hidden"} style="display:flex;flex-direction:column;gap:10px;">
          <div class="dad-field">
            <span>Posição da barra</span>
            <div class="dad-seg">
              <button type="button" class="dad-seg-btn ${f.position !== "top" ? "is-active" : ""}" data-foot-pos="bottom">Footer (Embaixo)</button>
              <button type="button" class="dad-seg-btn ${f.position === "top" ? "is-active" : ""}" data-foot-pos="top">Header (Topo)</button>
            </div>
          </div>
          ${s.enabled ? `
          <div class="dad-field">
            <span>Encaixe com a Sidebar</span>
            <div class="dad-seg">
              <button type="button" class="dad-seg-btn ${f.spanMode === "beside-sidebar" ? "is-active" : ""}" data-foot-span="beside-sidebar">Ao lado da Sidebar</button>
              <button type="button" class="dad-seg-btn ${f.spanMode === "full" ? "is-active" : ""}" data-foot-span="full">Largura total</button>
            </div>
          </div>` : ""}
          <div class="dad-row-2">
            <label class="dad-field">
              <span>Altura <output id="dad-foot-h-out">${f.heightPct}%</output></span>
              <input type="range" id="dad-foot-h" min="10" max="30" step="1" value="${f.heightPct}">
            </label>
            <label class="dad-field">
              <span>Opacidade <output id="dad-foot-op-out">${f.opacity}%</output></span>
              <input type="range" id="dad-foot-op" min="10" max="100" step="2" value="${f.opacity}">
            </label>
          </div>
          <div class="dad-row-2">
            <div class="dad-field">
              <span>Cor de fundo</span>
              <div class="dad-color-wrap">
                <input type="color" id="dad-foot-bg1" value="${escapeHtml(f.bgColor)}">
                <code>${escapeHtml(f.bgColor)}</code>
              </div>
            </div>
            <div class="dad-field">
              <span>Cor gradiente / borda</span>
              <div class="dad-color-wrap">
                <input type="color" id="dad-foot-bg2" value="${escapeHtml(f.bgColor2)}">
                <code>${escapeHtml(f.bgColor2)}</code>
              </div>
            </div>
          </div>
          <div class="dad-bg-media-box">
            <div class="dad-section-head">
              <strong><i class="fa-regular fa-image"></i> Fundo Visual (Imagem, GIF ou Vídeo)</strong>
              ${f.bgImage && !isVideoSrc(f.bgImage) ? `<img class="dad-media-thumb" src="${escapeHtml(f.bgImage)}" alt="">` : ""}
            </div>
            <div class="dad-media-actions">
              <button type="button" class="dad-btn is-primary is-sm" id="dad-foot-bg-upload">
                <i class="fa-solid fa-upload"></i> Enviar imagem / GIF / vídeo
              </button>
              ${f.bgImage ? `<button type="button" class="dad-btn is-danger is-sm" id="dad-foot-bg-clear"><i class="fa-solid fa-trash"></i> Remover</button>` : ""}
            </div>
            <label class="dad-field">
              <span>Ou URL da imagem / GIF / vídeo</span>
              <input type="url" id="dad-foot-bg-url" value="${f.bgImage && !f.bgImage.startsWith("data:") ? escapeHtml(f.bgImage) : ""}" placeholder="https://.../fundo.png, .gif ou .webm">
            </label>
            ${f.bgImageMeta ? `<div class="dad-media-meta"><span><i class="fa-solid fa-bolt"></i> ${escapeHtml(f.bgImageMeta)}</span></div>` : ""}
            ${f.bgImage ? `
              <label class="dad-switch">
                <span><i class="fa-solid fa-chess-board" style="color:#14d3e0;margin-right:5px;"></i> Transformar em Pixel-Art</span>
                <input type="checkbox" id="dad-foot-pixelart" ${f.bgPixelArt ? "checked" : ""}>
              </label>
              <label class="dad-field" ${f.bgPixelArt ? "" : "hidden"}>
                <span>Quantidade de pixels (Resolução) <output id="dad-foot-px-out">${f.bgPixelSize || 48} px</output></span>
                <input type="range" id="dad-foot-px" min="16" max="160" step="2" value="${f.bgPixelSize || 48}">
              </label>
              <div class="dad-row-2">
                <label class="dad-field">
                  <span>Ajuste</span>
                  <select id="dad-foot-bg-fit">
                    <option value="cover" ${f.bgFit === "cover" ? "selected" : ""}>Preencher (cover)</option>
                    <option value="contain" ${f.bgFit === "contain" ? "selected" : ""}>Conter (contain)</option>
                  </select>
                </label>
                <label class="dad-field">
                  <span>Película contraste <output>${f.bgScrimOpacity}%</output></span>
                  <input type="range" id="dad-foot-scrim" min="0" max="85" step="5" value="${f.bgScrimOpacity}">
                </label>
              </div>` : ""}
          </div>
        </div>
      </div>
    `;

    // Bind modo + preset StreamPix
    pane.querySelectorAll("[data-dad-admode]").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.adMode = btn.dataset.dadAdmode === "chromakey" ? "chromakey" : "lbar";
        persistLocalAndBroadcast();
        renderAll();
      });
    });
    pane.querySelector("#dad-apply-streampix-promo")?.addEventListener("click", () => {
      const fresh = createDefaultDynamicAdConfig();
      fresh.sidebar.bgImage = config.sidebar.bgImage;
      fresh.sidebar.bgImageMeta = config.sidebar.bgImageMeta;
      fresh.sidebar.bgPixelArt = config.sidebar.bgPixelArt;
      fresh.sidebar.bgPixelSize = config.sidebar.bgPixelSize;
      fresh.footer.bgImage = config.footer.bgImage;
      fresh.footer.bgImageMeta = config.footer.bgImageMeta;
      fresh.footer.bgPixelArt = config.footer.bgPixelArt;
      fresh.footer.bgPixelSize = config.footer.bgPixelSize;
      config = fresh;
      selectedId = config.elements[0]?.id || null;
      persistLocalAndBroadcast();
      renderAll();
      showToast("Modelo StreamPix 25% de volta aplicado com seu código de criador!");
    });

    // Bind eventos Layout
    pane.querySelectorAll("[data-dad-preset]").forEach((btn) => {
      btn.addEventListener("click", () => applyPreset(btn.dataset.dadPreset));
    });
    pane.querySelector("#dad-side-enabled")?.addEventListener("change", (e) => {
      config.sidebar.enabled = e.target.checked;
      ensureActiveZoneValid();
      persistLocalAndBroadcast();
      renderAll();
    });
    pane.querySelectorAll("[data-side-pos]").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.sidebar.side = btn.dataset.sidePos === "right" ? "right" : "left";
        persistLocalAndBroadcast();
        renderAll();
      });
    });
    pane.querySelector("#dad-side-w")?.addEventListener("input", (e) => {
      config.sidebar.widthPct = Number(e.target.value);
      const out = pane.querySelector("#dad-side-w-out");
      if (out) out.textContent = `${config.sidebar.widthPct}%`;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-side-op")?.addEventListener("input", (e) => {
      config.sidebar.opacity = Number(e.target.value);
      const out = pane.querySelector("#dad-side-op-out");
      if (out) out.textContent = `${config.sidebar.opacity}%`;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-side-bg1")?.addEventListener("input", (e) => {
      config.sidebar.bgColor = e.target.value;
      e.target.nextElementSibling.textContent = e.target.value;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-side-bg2")?.addEventListener("input", (e) => {
      config.sidebar.bgColor2 = e.target.value;
      e.target.nextElementSibling.textContent = e.target.value;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-side-bg-upload")?.addEventListener("click", () => {
      pickMediaFile((res) => {
        config.sidebar.bgImage = res.dataUrl;
        config.sidebar.bgImageMeta = res.meta;
        persistLocalAndBroadcast();
        renderAll();
        showToast(`Fundo da Sidebar aplicado! ${res.meta}`);
      });
    });
    pane.querySelector("#dad-side-bg-clear")?.addEventListener("click", () => {
      config.sidebar.bgImage = "";
      config.sidebar.bgImageMeta = "";
      persistLocalAndBroadcast();
      renderAll();
    });
    pane.querySelector("#dad-side-bg-url")?.addEventListener("change", (e) => {
      const val = e.target.value.trim();
      config.sidebar.bgImage = val;
      config.sidebar.bgImageMeta = val ? "Mídia externa vinculada" : "";
      persistLocalAndBroadcast();
      renderAll();
    });
    pane.querySelector("#dad-side-pixelart")?.addEventListener("change", (e) => {
      config.sidebar.bgPixelArt = e.target.checked;
      persistLocalAndBroadcast();
      renderAll();
    });
    pane.querySelector("#dad-side-px")?.addEventListener("input", (e) => {
      config.sidebar.bgPixelSize = Number(e.target.value);
      const out = pane.querySelector("#dad-side-px-out");
      if (out) out.textContent = `${config.sidebar.bgPixelSize} px`;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-side-bg-fit")?.addEventListener("change", (e) => {
      config.sidebar.bgFit = e.target.value;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-side-scrim")?.addEventListener("input", (e) => {
      config.sidebar.bgScrimOpacity = Number(e.target.value);
      e.target.previousElementSibling.querySelector("output").textContent = `${config.sidebar.bgScrimOpacity}%`;
      persistLocalAndBroadcast();
      renderStage();
    });

    // Footer / Header events
    pane.querySelector("#dad-foot-enabled")?.addEventListener("change", (e) => {
      config.footer.enabled = e.target.checked;
      ensureActiveZoneValid();
      persistLocalAndBroadcast();
      renderAll();
    });
    pane.querySelectorAll("[data-foot-pos]").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.footer.position = btn.dataset.footPos === "top" ? "top" : "bottom";
        persistLocalAndBroadcast();
        renderAll();
      });
    });
    pane.querySelectorAll("[data-foot-span]").forEach((btn) => {
      btn.addEventListener("click", () => {
        config.footer.spanMode = btn.dataset.footSpan === "full" ? "full" : "beside-sidebar";
        persistLocalAndBroadcast();
        renderAll();
      });
    });
    pane.querySelector("#dad-foot-h")?.addEventListener("input", (e) => {
      config.footer.heightPct = Number(e.target.value);
      const out = pane.querySelector("#dad-foot-h-out");
      if (out) out.textContent = `${config.footer.heightPct}%`;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-foot-op")?.addEventListener("input", (e) => {
      config.footer.opacity = Number(e.target.value);
      const out = pane.querySelector("#dad-foot-op-out");
      if (out) out.textContent = `${config.footer.opacity}%`;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-foot-bg1")?.addEventListener("input", (e) => {
      config.footer.bgColor = e.target.value;
      e.target.nextElementSibling.textContent = e.target.value;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-foot-bg2")?.addEventListener("input", (e) => {
      config.footer.bgColor2 = e.target.value;
      e.target.nextElementSibling.textContent = e.target.value;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-foot-bg-upload")?.addEventListener("click", () => {
      pickMediaFile((res) => {
        config.footer.bgImage = res.dataUrl;
        config.footer.bgImageMeta = res.meta;
        persistLocalAndBroadcast();
        renderAll();
        showToast(`Fundo da barra aplicado! ${res.meta}`);
      });
    });
    pane.querySelector("#dad-foot-bg-clear")?.addEventListener("click", () => {
      config.footer.bgImage = "";
      config.footer.bgImageMeta = "";
      persistLocalAndBroadcast();
      renderAll();
    });
    pane.querySelector("#dad-foot-bg-url")?.addEventListener("change", (e) => {
      const val = e.target.value.trim();
      config.footer.bgImage = val;
      config.footer.bgImageMeta = val ? "Mídia externa vinculada" : "";
      persistLocalAndBroadcast();
      renderAll();
    });
    pane.querySelector("#dad-foot-pixelart")?.addEventListener("change", (e) => {
      config.footer.bgPixelArt = e.target.checked;
      persistLocalAndBroadcast();
      renderAll();
    });
    pane.querySelector("#dad-foot-px")?.addEventListener("input", (e) => {
      config.footer.bgPixelSize = Number(e.target.value);
      const out = pane.querySelector("#dad-foot-px-out");
      if (out) out.textContent = `${config.footer.bgPixelSize} px`;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-foot-bg-fit")?.addEventListener("change", (e) => {
      config.footer.bgFit = e.target.value;
      persistLocalAndBroadcast();
      renderStage();
    });
    pane.querySelector("#dad-foot-scrim")?.addEventListener("input", (e) => {
      config.footer.bgScrimOpacity = Number(e.target.value);
      e.target.previousElementSibling.querySelector("output").textContent = `${config.footer.bgScrimOpacity}%`;
      persistLocalAndBroadcast();
      renderStage();
    });
  }

  function renderElementsTab() {
    const pane = root.querySelector("#dad-tab-elements");
    ensureActiveZoneValid();
    const sorted = [...config.elements].sort((a, b) => Number(b.zIndex || 10) - Number(a.zIndex || 10));

    pane.innerHTML = `
      <div class="dad-panel-section">
        <div class="dad-section-head">
          <strong><i class="fa-solid fa-plus-circle"></i> Adicionar na frente</strong>
        </div>
        <div class="dad-field">
          <span>Destino do novo elemento</span>
          <div class="dad-seg">
            <button type="button" class="dad-seg-btn ${activeZone === "sidebar" ? "is-active" : ""}" data-target-zone="sidebar" ${config.sidebar.enabled ? "" : "disabled"}>
              Header Lateral
            </button>
            <button type="button" class="dad-seg-btn ${activeZone === "footer" ? "is-active" : ""}" data-target-zone="footer" ${config.footer.enabled ? "" : "disabled"}>
              Footer
            </button>
          </div>
        </div>
        <div class="dad-add-grid">
          <button type="button" class="dad-add-btn" data-add-el="text">
            <i class="fa-solid fa-font"></i><span>+ Texto</span>
          </button>
          <button type="button" class="dad-add-btn" data-add-el="image">
            <i class="fa-regular fa-images"></i><span>+ Imagem / GIF</span>
          </button>
          <button type="button" class="dad-add-btn" data-add-el="qrcode">
            <i class="fa-solid fa-qrcode"></i><span>+ QR StreamPix</span>
          </button>
        </div>
      </div>

      <div class="dad-panel-section">
        <div class="dad-section-head">
          <strong><i class="fa-solid fa-layer-group"></i> Camadas (${sorted.length})</strong>
        </div>
        <div class="dad-layers-list">
          ${sorted.length === 0 ? `<div class="dad-empty-inspector">Nenhum elemento adicionado ainda. Use os botões acima para inserir texto, imagem, GIF ou QR Code.</div>` : sorted.map((el) => {
            const icon = el.type === "text" ? "fa-font" : el.type === "qrcode" ? "fa-qrcode" : "fa-image";
            const label = el.type === "text"
              ? (el.text || "Texto vazio")
              : el.type === "qrcode"
                ? (el.qrSource === "custom" ? "QR Personalizado" : "QR Code StreamPix")
                : (el.isGif ? "GIF Animado" : "Imagem / Banner");
            const zoneLabel = el.zone === "footer" ? "Footer" : "Header Lateral";
            return `
              <div class="dad-layer-row ${el.id === selectedId ? "is-selected" : ""}" data-select-layer="${el.id}">
                <span class="dad-layer-icon"><i class="fa-solid ${icon}"></i></span>
                <div class="dad-layer-info">
                  <strong>${escapeHtml(label)} ${el.isGif ? `<span class="dad-badge-gif">GIF</span>` : ""}</strong>
                  <small>${zoneLabel} · X ${Math.round(el.x)}% · Y ${Math.round(el.y)}%</small>
                </div>
                <div class="dad-layer-mini-btns">
                  <button type="button" class="dad-icon-btn" data-layer-vis="${el.id}" title="${el.visible === false ? "Mostrar" : "Ocultar"}">
                    <i class="fa-regular ${el.visible === false ? "fa-eye-slash" : "fa-eye"}"></i>
                  </button>
                  <button type="button" class="dad-icon-btn" data-layer-dup="${el.id}" title="Duplicar">
                    <i class="fa-regular fa-copy"></i>
                  </button>
                  <button type="button" class="dad-icon-btn is-danger" data-layer-del="${el.id}" title="Remover">
                    <i class="fa-solid fa-trash"></i>
                  </button>
                </div>
              </div>`;
          }).join("")}
        </div>
      </div>
    `;

    pane.querySelectorAll("[data-target-zone]").forEach((btn) => {
      btn.addEventListener("click", () => {
        activeZone = btn.dataset.targetZone;
        renderElementsTab();
        renderStage();
      });
    });

    pane.querySelectorAll("[data-add-el]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const t = btn.dataset.addEl;
        if (t === "image") {
          pickMediaFile((res) => {
            addElement("image", {
              src: res.dataUrl,
              mediaMeta: res.meta,
              isGif: res.isGif
            });
            showToast(res.isGif ? "GIF animado adicionado!" : `Imagem adicionada! ${res.meta}`);
          });
        } else {
          addElement(t);
        }
      });
    });

    pane.querySelectorAll("[data-select-layer]").forEach((row) => {
      row.addEventListener("click", (ev) => {
        if (ev.target.closest("button")) return;
        selectedId = row.dataset.selectLayer;
        const found = getSelectedElement();
        if (found) activeZone = found.zone;
        activeTab = "inspect";
        renderAll();
      });
    });

    pane.querySelectorAll("[data-layer-vis]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const el = config.elements.find((x) => x.id === btn.dataset.layerVis);
        if (!el) return;
        el.visible = el.visible === false ? true : false;
        persistLocalAndBroadcast();
        renderAll();
      });
    });

    pane.querySelectorAll("[data-layer-dup]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const el = config.elements.find((x) => x.id === btn.dataset.layerDup);
        if (!el) return;
        const clone = { ...el, id: uid(el.type.slice(0, 3)), x: clamp(el.x + 5, 5, 95), y: clamp(el.y + 5, 5, 95), zIndex: Number(el.zIndex || 10) + 1 };
        config.elements.push(clone);
        selectedId = clone.id;
        persistLocalAndBroadcast();
        renderAll();
      });
    });

    pane.querySelectorAll("[data-layer-del]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.layerDel;
        config.elements = config.elements.filter((x) => x.id !== id);
        if (selectedId === id) selectedId = config.elements[0]?.id || null;
        persistLocalAndBroadcast();
        renderAll();
      });
    });
  }

  function renderInspectTab() {
    const pane = root.querySelector("#dad-tab-inspect");
    const el = getSelectedElement();
    if (!el) {
      pane.innerHTML = `
        <div class="dad-panel-section">
          <div class="dad-empty-inspector">
            <i class="fa-solid fa-arrow-pointer"></i>
            Clique em qualquer texto, imagem, GIF ou QR Code na preview (ou adicione em <strong>Camadas</strong>) para posicionar e otimizar.
          </div>
        </div>`;
      return;
    }

    const typeTitle = el.type === "text" ? "Texto" : el.type === "qrcode" ? "QR Code StreamPix" : (el.isGif ? "GIF Animado" : "Imagem");

    let specificHtml = "";
    if (el.type === "text") {
      specificHtml = `
        <label class="dad-field">
          <span>Texto exibido</span>
          <textarea id="dad-el-text" rows="2" maxlength="180">${escapeHtml(el.text || "")}</textarea>
        </label>
        <div class="dad-row-2">
          <label class="dad-field">
            <span>Tamanho <output id="dad-el-fs-out">${Number(el.fontSize || 1.5).toFixed(2)}</output></span>
            <input type="range" id="dad-el-fs" min="0.8" max="4.2" step="0.05" value="${el.fontSize || 1.5}">
          </label>
          <label class="dad-field">
            <span>Peso</span>
            <select id="dad-el-fw">
              <option value="500" ${Number(el.fontWeight) === 500 ? "selected" : ""}>Médio (500)</option>
              <option value="700" ${Number(el.fontWeight) === 700 ? "selected" : ""}>Negrito (700)</option>
              <option value="800" ${Number(el.fontWeight) === 800 ? "selected" : ""}>Extra (800)</option>
              <option value="900" ${Number(el.fontWeight) === 900 ? "selected" : ""}>Black (900)</option>
            </select>
          </label>
        </div>
        <div class="dad-row-2">
          <label class="dad-field">
            <span>Fonte</span>
            <select id="dad-el-ff">
              <option value="Inter, 'Helvetica Neue', Arial, sans-serif" ${(el.fontFamily || "").includes("Inter") ? "selected" : ""}>Inter (Studio)</option>
              <option value="Impact, 'Arial Black', sans-serif" ${(el.fontFamily || "").includes("Impact") ? "selected" : ""}>Impact / Headline</option>
              <option value="'Trebuchet MS', sans-serif" ${(el.fontFamily || "").includes("Trebuchet") ? "selected" : ""}>Trebuchet MS</option>
              <option value="Georgia, serif" ${(el.fontFamily || "").includes("Georgia") ? "selected" : ""}>Georgia</option>
              <option value="'Courier New', monospace" ${(el.fontFamily || "").includes("Courier") ? "selected" : ""}>Courier Mono</option>
            </select>
          </label>
          <label class="dad-field">
            <span>Animação</span>
            <select id="dad-el-anim">
              <option value="none" ${el.anim === "none" ? "selected" : ""}>Estático</option>
              <option value="pulse" ${el.anim === "pulse" ? "selected" : ""}>Pulso suave</option>
              <option value="glow" ${el.anim === "glow" ? "selected" : ""}>Brilho ciano</option>
              <option value="marquee" ${el.anim === "marquee" ? "selected" : ""}>Letreiro (Marquee)</option>
            </select>
          </label>
        </div>
        <div class="dad-field">
          <span>Alinhamento do texto</span>
          <div class="dad-seg">
            <button type="button" class="dad-seg-btn ${el.align === "left" ? "is-active" : ""}" data-el-align="left"><i class="fa-solid fa-align-left"></i></button>
            <button type="button" class="dad-seg-btn ${el.align === "center" ? "is-active" : ""}" data-el-align="center"><i class="fa-solid fa-align-center"></i></button>
            <button type="button" class="dad-seg-btn ${el.align === "right" ? "is-active" : ""}" data-el-align="right"><i class="fa-solid fa-align-right"></i></button>
          </div>
        </div>
        <div class="dad-row-2">
          <div class="dad-field">
            <span>Cor do texto</span>
            <div class="dad-color-wrap">
              <input type="color" id="dad-el-color" value="${escapeHtml(el.color || "#ffffff")}">
              <code>${escapeHtml(el.color || "#ffffff")}</code>
            </div>
          </div>
          <div class="dad-field">
            <span>Cor do fundo (pill)</span>
            <div class="dad-color-wrap">
              <input type="color" id="dad-el-bgcolor" value="${escapeHtml(el.bgColor || "#14d3e0")}">
              <code>${escapeHtml(el.bgColor || "#14d3e0")}</code>
            </div>
          </div>
        </div>
        <div class="dad-row-2">
          <label class="dad-switch">
            <span>Fundo colorido</span>
            <input type="checkbox" id="dad-el-bgen" ${el.bgEnabled ? "checked" : ""}>
          </label>
          <label class="dad-switch">
            <span>Sombra legível</span>
            <input type="checkbox" id="dad-el-shadow" ${el.shadow ? "checked" : ""}>
          </label>
        </div>
        ${el.bgEnabled ? `
          <div class="dad-row-2">
            <label class="dad-field">
              <span>Opacidade fundo <output>${el.bgOpacity ?? 90}%</output></span>
              <input type="range" id="dad-el-bgop" min="10" max="100" step="5" value="${el.bgOpacity ?? 90}">
            </label>
            <label class="dad-field">
              <span>Arredondamento <output>${el.radius ?? 10}px</output></span>
              <input type="range" id="dad-el-rad" min="0" max="99" step="1" value="${el.radius ?? 10}">
            </label>
          </div>` : ""}
      `;
    } else if (el.type === "image") {
      specificHtml = `
        <div class="dad-bg-media-box">
          <div class="dad-media-actions">
            <button type="button" class="dad-btn is-primary is-sm" id="dad-el-img-upload">
              <i class="fa-solid fa-upload"></i> Trocar imagem / GIF
            </button>
            ${!el.isGif && el.src ? `<button type="button" class="dad-btn is-sm" id="dad-el-img-opt"><i class="fa-solid fa-wand-magic-sparkles"></i> Otimizar peso</button>` : ""}
          </div>
          <label class="dad-field">
            <span>Ou URL externa (PNG, JPG, WebP, GIF)</span>
            <input type="url" id="dad-el-img-url" value="${el.src && !el.src.startsWith("data:") ? escapeHtml(el.src) : ""}" placeholder="https://.../logo.png ou animacao.gif">
          </label>
          ${el.mediaMeta ? `<div class="dad-media-meta"><span><i class="fa-solid fa-bolt"></i> ${escapeHtml(el.mediaMeta)}</span></div>` : ""}
        </div>
        <div class="dad-row-2">
          <label class="dad-field">
            <span>Encaixe</span>
            <select id="dad-el-fit">
              <option value="contain" ${el.fit !== "cover" ? "selected" : ""}>Conter sem cortar</option>
              <option value="cover" ${el.fit === "cover" ? "selected" : ""}>Preencher (cover)</option>
            </select>
          </label>
          <label class="dad-field">
            <span>Arredondamento <output>${el.radius ?? 8}%</output></span>
            <input type="range" id="dad-el-rad" min="0" max="50" step="2" value="${el.radius ?? 8}">
          </label>
        </div>
        <div class="dad-row-2">
          <label class="dad-switch">
            <span>Sombra</span>
            <input type="checkbox" id="dad-el-shadow" ${el.shadow ? "checked" : ""}>
          </label>
          <label class="dad-switch">
            <span>Pulso sutil</span>
            <input type="checkbox" id="dad-el-pulse" ${el.anim === "pulse" ? "checked" : ""}>
          </label>
        </div>
      `;
    } else if (el.type === "qrcode") {
      specificHtml = `
        <div class="dad-field">
          <span>Destino do QR Code</span>
          <div class="dad-seg">
            <button type="button" class="dad-seg-btn ${el.qrSource !== "custom" ? "is-active" : ""}" data-qr-src="streampix">Meu StreamPix</button>
            <button type="button" class="dad-seg-btn ${el.qrSource === "custom" ? "is-active" : ""}" data-qr-src="custom">Link customizado</button>
          </div>
        </div>
        ${el.qrSource === "custom" ? `
          <label class="dad-field">
            <span>URL do patrocinador / destino</span>
            <input type="url" id="dad-qr-custom-url" value="${escapeHtml(el.customUrl || "")}" placeholder="https://loja.com.br/?cupom=LIVE">
          </label>` : ""}
        <div class="dad-row-2">
          <label class="dad-field">
            <span>Estilo do card</span>
            <select id="dad-qr-theme">
              <option value="livepix" ${el.cardTheme === "livepix" ? "selected" : ""}>Branco clássico</option>
              <option value="dark" ${el.cardTheme === "dark" ? "selected" : ""}>Escuro OBS</option>
              <option value="minimal" ${el.cardTheme === "minimal" ? "selected" : ""}>Somente QR</option>
            </select>
          </label>
          <label class="dad-field">
            <span>Módulos</span>
            <select id="dad-qr-mod">
              <option value="fluid" ${el.moduleStyle === "fluid" ? "selected" : ""}>Fluido (LivePix)</option>
              <option value="sharp" ${el.moduleStyle === "sharp" ? "selected" : ""}>Clássico</option>
              <option value="dots" ${el.moduleStyle === "dots" ? "selected" : ""}>Pontos</option>
            </select>
          </label>
        </div>
        <label class="dad-field">
          <span>Legenda abaixo do QR <small>(opcional)</small></span>
          <input type="text" id="dad-qr-caption" maxlength="32" value="${escapeHtml(el.caption || "")}" placeholder="Ex.: PIX NA TELA">
        </label>
        <div class="dad-row-2">
          <label class="dad-switch">
            <span>Ícone StreamPix</span>
            <input type="checkbox" id="dad-qr-icon" ${el.centerIcon !== false ? "checked" : ""}>
          </label>
          <label class="dad-switch">
            <span>Link no topo</span>
            <input type="checkbox" id="dad-qr-url" ${el.showUrl !== false ? "checked" : ""}>
          </label>
        </div>
      `;
    }

    pane.innerHTML = `
      <div class="dad-panel-section">
        <div class="dad-section-head">
          <strong><i class="fa-solid fa-sliders"></i> ${typeTitle}</strong>
          <button type="button" class="dad-btn is-primary is-sm" id="dad-el-optimize">
            <i class="fa-solid fa-wand-magic-sparkles"></i> Otimizar
          </button>
        </div>

        <div class="dad-field">
          <span>Barra onde está posicionado</span>
          <div class="dad-seg">
            <button type="button" class="dad-seg-btn ${el.zone === "sidebar" ? "is-active" : ""}" data-move-zone="sidebar" ${config.sidebar.enabled ? "" : "disabled"}>Header Lateral</button>
            <button type="button" class="dad-seg-btn ${el.zone === "footer" ? "is-active" : ""}" data-move-zone="footer" ${config.footer.enabled ? "" : "disabled"}>Footer</button>
          </div>
        </div>

        <div class="dad-quick-align">
          <button type="button" class="dad-btn is-sm" data-align="cx" title="Centralizar horizontal"><i class="fa-solid fa-arrows-left-right"></i> Centro H</button>
          <button type="button" class="dad-btn is-sm" data-align="cy" title="Centralizar vertical"><i class="fa-solid fa-arrows-up-down"></i> Centro V</button>
          <button type="button" class="dad-btn is-sm" data-align="front" title="Trazer para frente"><i class="fa-solid fa-arrow-up"></i> Frente</button>
          <button type="button" class="dad-btn is-sm" data-align="back" title="Enviar para trás"><i class="fa-solid fa-arrow-down"></i> Trás</button>
          <button type="button" class="dad-btn is-danger is-sm" data-align="delete" title="Excluir camada"><i class="fa-solid fa-trash"></i></button>
        </div>

        <div class="dad-row-2">
          <label class="dad-field">
            <span>Posição X <output id="dad-el-x-out">${Math.round(el.x)}%</output></span>
            <input type="range" id="dad-el-x" min="2" max="98" step="1" value="${Math.round(el.x)}">
          </label>
          <label class="dad-field">
            <span>Posição Y <output id="dad-el-y-out">${Math.round(el.y)}%</output></span>
            <input type="range" id="dad-el-y" min="2" max="98" step="1" value="${Math.round(el.y)}">
          </label>
        </div>
        <div class="dad-row-2">
          <label class="dad-field">
            <span>Largura <output id="dad-el-w-out">${Math.round(el.w)}%</output></span>
            <input type="range" id="dad-el-w" min="6" max="98" step="1" value="${Math.round(el.w)}">
          </label>
          <label class="dad-field">
            <span>Altura <output id="dad-el-h-out">${Math.round(el.h)}%</output></span>
            <input type="range" id="dad-el-h" min="6" max="98" step="1" value="${Math.round(el.h)}">
          </label>
        </div>
        <div class="dad-row-2">
          <label class="dad-field">
            <span>Opacidade <output id="dad-el-op-out">${Math.round(el.opacity ?? 100)}%</output></span>
            <input type="range" id="dad-el-op" min="10" max="100" step="2" value="${Math.round(el.opacity ?? 100)}">
          </label>
          <label class="dad-field">
            <span>Rotação <output id="dad-el-rot-out">${Math.round(el.rotation || 0)}°</output></span>
            <input type="range" id="dad-el-rot" min="-45" max="45" step="1" value="${Math.round(el.rotation || 0)}">
          </label>
        </div>

        ${specificHtml}
      </div>
    `;

    // Bind comuns
    pane.querySelector("#dad-el-optimize")?.addEventListener("click", () => autoOptimizeElement(el));
    pane.querySelectorAll("[data-move-zone]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const nextZone = btn.dataset.moveZone;
        if (el.zone === nextZone) return;
        el.zone = nextZone;
        activeZone = nextZone;
        el.x = 50;
        el.y = 50;
        if (nextZone === "footer") {
          el.w = el.type === "qrcode" ? 12 : el.type === "image" ? 16 : 45;
          el.h = el.type === "qrcode" ? 86 : 64;
        } else {
          el.w = el.type === "qrcode" ? 78 : 84;
          el.h = el.type === "qrcode" ? 42 : 16;
        }
        persistLocalAndBroadcast();
        renderAll();
      });
    });

    pane.querySelectorAll("[data-align]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const a = btn.dataset.align;
        if (a === "cx") el.x = 50;
        if (a === "cy") el.y = 50;
        if (a === "front") el.zIndex = config.elements.reduce((m, x) => Math.max(m, Number(x.zIndex || 10)), 10) + 1;
        if (a === "back") el.zIndex = Math.max(2, config.elements.reduce((m, x) => Math.min(m, Number(x.zIndex || 10)), 10) - 1);
        if (a === "delete") {
          config.elements = config.elements.filter((x) => x.id !== el.id);
          selectedId = config.elements[0]?.id || null;
        }
        persistLocalAndBroadcast();
        renderAll();
      });
    });

    const bindRange = (id, key, suffix) => {
      const inp = pane.querySelector(id);
      if (!inp) return;
      inp.addEventListener("input", () => {
        el[key] = Number(inp.value);
        const out = pane.querySelector(`${id}-out`);
        if (out) out.textContent = `${inp.value}${suffix}`;
        persistLocalAndBroadcast();
        renderStage();
      });
    };
    bindRange("#dad-el-x", "x", "%");
    bindRange("#dad-el-y", "y", "%");
    bindRange("#dad-el-w", "w", "%");
    bindRange("#dad-el-h", "h", "%");
    bindRange("#dad-el-op", "opacity", "%");
    bindRange("#dad-el-rot", "rotation", "°");

    // Bind específicos
    if (el.type === "text") {
      pane.querySelector("#dad-el-text")?.addEventListener("input", (e) => {
        el.text = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-el-fs")?.addEventListener("input", (e) => {
        el.fontSize = Number(e.target.value);
        pane.querySelector("#dad-el-fs-out").textContent = el.fontSize.toFixed(2);
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-el-fw")?.addEventListener("change", (e) => {
        el.fontWeight = Number(e.target.value);
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-el-ff")?.addEventListener("change", (e) => {
        el.fontFamily = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-el-anim")?.addEventListener("change", (e) => {
        el.anim = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelectorAll("[data-el-align]").forEach((btn) => {
        btn.addEventListener("click", () => {
          el.align = btn.dataset.elAlign;
          persistLocalAndBroadcast();
          renderAll();
        });
      });
      pane.querySelector("#dad-el-color")?.addEventListener("input", (e) => {
        el.color = e.target.value;
        e.target.nextElementSibling.textContent = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-el-bgcolor")?.addEventListener("input", (e) => {
        el.bgColor = e.target.value;
        e.target.nextElementSibling.textContent = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-el-bgen")?.addEventListener("change", (e) => {
        el.bgEnabled = e.target.checked;
        persistLocalAndBroadcast();
        renderAll();
      });
      pane.querySelector("#dad-el-shadow")?.addEventListener("change", (e) => {
        el.shadow = e.target.checked;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-el-bgop")?.addEventListener("input", (e) => {
        el.bgOpacity = Number(e.target.value);
        e.target.previousElementSibling.querySelector("output").textContent = `${el.bgOpacity}%`;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-el-rad")?.addEventListener("input", (e) => {
        el.radius = Number(e.target.value);
        e.target.previousElementSibling.querySelector("output").textContent = `${el.radius}px`;
        persistLocalAndBroadcast();
        renderStage();
      });
    } else if (el.type === "image") {
      pane.querySelector("#dad-el-img-upload")?.addEventListener("click", () => {
        pickMediaFile((res) => {
          el.src = res.dataUrl;
          el.mediaMeta = res.meta;
          el.isGif = res.isGif;
          persistLocalAndBroadcast();
          renderAll();
          showToast(res.isGif ? "GIF animado atualizado!" : `Imagem atualizada! ${res.meta}`);
        });
      });
      pane.querySelector("#dad-el-img-opt")?.addEventListener("click", async () => {
        try {
          const res = await reoptimizeDataUrl(el.src);
          el.src = res.dataUrl;
          el.mediaMeta = res.meta;
          persistLocalAndBroadcast();
          renderAll();
          showToast(`Otimização concluída! ${res.meta}`);
        } catch (err) {
          showToast(err?.message || "Não foi possível otimizar esta imagem.");
        }
      });
      pane.querySelector("#dad-el-img-url")?.addEventListener("change", (e) => {
        const val = e.target.value.trim();
        el.src = val;
        el.isGif = /\.gif(\?|$)/i.test(val);
        el.mediaMeta = val ? (el.isGif ? "GIF externo" : "Imagem externa") : "";
        persistLocalAndBroadcast();
        renderAll();
      });
      pane.querySelector("#dad-el-fit")?.addEventListener("change", (e) => {
        el.fit = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-el-rad")?.addEventListener("input", (e) => {
        el.radius = Number(e.target.value);
        e.target.previousElementSibling.querySelector("output").textContent = `${el.radius}%`;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-el-shadow")?.addEventListener("change", (e) => {
        el.shadow = e.target.checked;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-el-pulse")?.addEventListener("change", (e) => {
        el.anim = e.target.checked ? "pulse" : "none";
        persistLocalAndBroadcast();
        renderStage();
      });
    } else if (el.type === "qrcode") {
      pane.querySelectorAll("[data-qr-src]").forEach((btn) => {
        btn.addEventListener("click", () => {
          el.qrSource = btn.dataset.qrSrc === "custom" ? "custom" : "streampix";
          persistLocalAndBroadcast();
          renderAll();
        });
      });
      pane.querySelector("#dad-qr-custom-url")?.addEventListener("input", (e) => {
        el.customUrl = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-qr-theme")?.addEventListener("change", (e) => {
        el.cardTheme = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-qr-mod")?.addEventListener("change", (e) => {
        el.moduleStyle = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-qr-caption")?.addEventListener("input", (e) => {
        el.caption = e.target.value;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-qr-icon")?.addEventListener("change", (e) => {
        el.centerIcon = e.target.checked;
        persistLocalAndBroadcast();
        renderStage();
      });
      pane.querySelector("#dad-qr-url")?.addEventListener("change", (e) => {
        el.showUrl = e.target.checked;
        persistLocalAndBroadcast();
        renderStage();
      });
    }
  }

  // ---------- RENDERIZAÇÃO DA PREVIEW DINÂMICA 16:9 ----------
  function renderStage() {
    const stage = root.querySelector("#dad-stage");
    const sideEl = root.querySelector("#dad-zone-sidebar");
    const footEl = root.querySelector("#dad-zone-footer");
    const chromaEl = root.querySelector("#dad-zone-chroma");
    const handle = getCreatorHandle();

    stage.classList.toggle("is-bg-white", config.stageBg === "white");
    stage.classList.toggle("is-bg-checker", config.stageBg === "checker");
    stage.classList.toggle("is-bg-stream", config.stageBg === "stream");
    stage.classList.toggle("no-guides", !showGuides);

    const isChroma = config.adMode === "chromakey";
    const { sidebarRect, footerRect } = computeZoneRects(config);

    // Modo Comercial Chroma Key: oculta Sidebar e Header/Footer e renderiza o vídeo sem fundo em área personalizada
    if (isChroma && chromaEl) {
      sideEl.hidden = true;
      footEl.hidden = true;
      chromaEl.hidden = false;
      const ck = config.chroma || {};
      chromaEl.style.left = `${clamp(ck.x ?? 26, 5, 95)}%`;
      chromaEl.style.top = `${clamp(ck.y ?? 74, 5, 95)}%`;
      chromaEl.style.width = `${clamp(ck.w ?? 48, 12, 100)}%`;
      chromaEl.style.height = `${clamp(ck.h ?? 48, 12, 100)}%`;
      chromaEl.style.setProperty("--dad-ck-dur", `${Number(ck.animDuration || 0.75)}s`);
      const prevAnimCls = [...chromaEl.classList].filter((c) => c.startsWith("dad-ck-anim-"));
      chromaEl.classList.remove(...prevAnimCls);
      if (ck.anim && ck.anim !== "none") chromaEl.classList.add(`dad-ck-anim-${ck.anim}`);

      const ckKey = JSON.stringify({
        src: ck.videoSrc || "",
        na: Boolean(ck.nativeAlpha),
        c: ck.keyColor || "#00ff00",
        t: ck.tolerance ?? 38,
        s: ck.smoothness ?? 14,
        d: ck.despill ?? 45,
        l: ck.loop !== false,
        f: ck.fit || "contain"
      });
      if (ckKey !== lastChromaKey) {
        lastChromaKey = ckKey;
        cleanupChromaVid();
        const slot = root.querySelector("#dad-chroma-media-slot");
        cleanupChromaVid = mountChromaKeyVideo(slot, ck, {
          mutedOverride: true,
          onSampleColor: (hex) => {
            config.chroma.keyColor = hex;
            persistLocalAndBroadcast();
            renderAll();
            showToast(`Cor Chroma Key capturada: ${hex}`);
          }
        });
      }
      const obsCode = root.querySelector("#obs-ad-url-display");
      if (obsCode) obsCode.textContent = buildObsAdUrl(handle).replace(/^https?:\/\//i, "");
      const readout = root.querySelector("#dad-coords-readout");
      if (readout) {
        readout.textContent = `Área do Comercial: X ${Math.round(ck.x ?? 26)}% · Y ${Math.round(ck.y ?? 74)}% · ${Math.round(ck.w ?? 48)}% × ${Math.round(ck.h ?? 48)}%`;
      }
      return;
    }

    if (chromaEl) {
      chromaEl.hidden = true;
      if (lastChromaKey) {
        cleanupChromaVid();
        cleanupChromaVid = () => {};
        lastChromaKey = "";
      }
    }

    // Sidebar (Esquerda ou Direita)
    if (sidebarRect) {
      sideEl.hidden = false;
      sideEl.classList.toggle("is-active-zone", activeZone === "sidebar");
      sideEl.style.top = `${sidebarRect.top}%`;
      sideEl.style.height = `${sidebarRect.height}%`;
      sideEl.style.left = `${sidebarRect.left}%`;
      sideEl.style.width = `${sidebarRect.width}%`;
      sideEl.style.background = buildZoneBgStyle(config.sidebar);
      sideEl.style.borderLeft = sidebarRect.side === "right" ? `${config.sidebar.borderWidth || 2}px solid ${config.sidebar.borderColor || "#14d3e0"}` : "none";
      sideEl.style.borderRight = sidebarRect.side === "left" ? `${config.sidebar.borderWidth || 2}px solid ${config.sidebar.borderColor || "#14d3e0"}` : "none";

      const tag = root.querySelector("#dad-sidebar-tag");
      if (tag) tag.textContent = `Sidebar · ${sidebarRect.side === "right" ? "Direita" : "Esquerda"}`;

      const scrim = root.querySelector("#dad-sidebar-scrim");
      const sideBgKey = JSON.stringify({
        src: config.sidebar.bgImage || "",
        px: Boolean(config.sidebar.bgPixelArt),
        sz: config.sidebar.bgPixelSize || 48,
        fit: config.sidebar.bgFit || "cover"
      });
      if (sideBgKey !== lastSideBgKey) {
        lastSideBgKey = sideBgKey;
        cleanupSideBg();
        const slot = root.querySelector("#dad-sidebar-bg-slot");
        cleanupSideBg = mountPixelArtBackground(slot, {
          src: config.sidebar.bgImage,
          enabled: Boolean(config.sidebar.bgPixelArt),
          pixelCount: config.sidebar.bgPixelSize || 48,
          fit: config.sidebar.bgFit || "cover"
        });
      }
      scrim.style.background = config.sidebar.bgImage
        ? hexAlpha(config.sidebar.bgScrimColor || "#050914", clamp(config.sidebar.bgScrimOpacity ?? 25, 0, 90) / 100)
        : "transparent";
    } else {
      sideEl.hidden = true;
    }

    // Footer ou Header
    if (footerRect) {
      footEl.hidden = false;
      footEl.classList.toggle("is-active-zone", activeZone === "footer");
      const isTop = footerRect.position === "top";
      footEl.style.top = isTop ? "0" : "auto";
      footEl.style.bottom = isTop ? "auto" : "0";
      footEl.style.height = `${footerRect.height}%`;
      footEl.style.left = `${footerRect.left}%`;
      footEl.style.width = `${footerRect.width}%`;
      footEl.style.background = buildZoneBgStyle(config.footer);
      footEl.style.borderTop = isTop ? "none" : `${config.footer.borderWidth || 2}px solid ${config.footer.borderColor || "#14d3e0"}`;
      footEl.style.borderBottom = isTop ? `${config.footer.borderWidth || 2}px solid ${config.footer.borderColor || "#14d3e0"}` : "none";

      const fTag = root.querySelector("#dad-footer-tag");
      if (fTag) fTag.textContent = isTop ? "Header (Topo)" : "Footer (Rodapé)";

      const scrim = root.querySelector("#dad-footer-scrim");
      const footBgKey = JSON.stringify({
        src: config.footer.bgImage || "",
        px: Boolean(config.footer.bgPixelArt),
        sz: config.footer.bgPixelSize || 48,
        fit: config.footer.bgFit || "cover"
      });
      if (footBgKey !== lastFootBgKey) {
        lastFootBgKey = footBgKey;
        cleanupFootBg();
        const slot = root.querySelector("#dad-footer-bg-slot");
        cleanupFootBg = mountPixelArtBackground(slot, {
          src: config.footer.bgImage,
          enabled: Boolean(config.footer.bgPixelArt),
          pixelCount: config.footer.bgPixelSize || 48,
          fit: config.footer.bgFit || "cover"
        });
      }
      scrim.style.background = config.footer.bgImage
        ? hexAlpha(config.footer.bgScrimColor || "#050914", clamp(config.footer.bgScrimOpacity ?? 25, 0, 90) / 100)
        : "transparent";
    } else {
      footEl.hidden = true;
    }

    // Renderizar elementos por zona
    const sideBox = root.querySelector("#dad-sidebar-items");
    const footBox = root.querySelector("#dad-footer-items");
    sideBox.innerHTML = "";
    footBox.innerHTML = "";

    config.elements.forEach((el) => {
      if (el.visible === false) return;
      const target = el.zone === "footer" ? footBox : sideBox;
      if ((el.zone === "footer" && !footerRect) || (el.zone !== "footer" && !sidebarRect)) return;

      const node = document.createElement("div");
      node.className = `dad-item ${el.id === selectedId ? "is-selected" : ""}`;
      node.dataset.itemId = el.id;
      node.style.left = `${clamp(el.x, 0, 100)}%`;
      node.style.top = `${clamp(el.y, 0, 100)}%`;
      node.style.width = `${clamp(el.w, 4, 100)}%`;
      node.style.height = `${clamp(el.h, 4, 100)}%`;
      node.style.opacity = String(clamp(el.opacity ?? 100, 5, 100) / 100);
      node.style.zIndex = String(Number(el.zIndex || 10));
      node.style.transform = `translate(-50%, -50%) rotate(${Number(el.rotation || 0)}deg)`;
      node.innerHTML = `${renderElementInnerHtml(el, handle)}<span class="dad-resize-handle" data-resize-handle="se" title="Arraste para redimensionar"></span>`;
      target.appendChild(node);
    });

    const obsCode = root.querySelector("#obs-ad-url-display");
    if (obsCode) obsCode.textContent = buildObsAdUrl(handle).replace(/^https?:\/\//i, "");

    const sel = getSelectedElement();
    const readout = root.querySelector("#dad-coords-readout");
    if (readout) {
      readout.textContent = sel
        ? `Selecionado: X ${Math.round(sel.x)}% · Y ${Math.round(sel.y)}% · ${Math.round(sel.w)}% × ${Math.round(sel.h)}%`
        : "";
    }
  }

  function renderAll() {
    const nameInput = root.querySelector("#dad-widget-name");
    if (nameInput && document.activeElement !== nameInput) {
      nameInput.value = config.name || "anuncio-dinamico-01";
    }
    root.querySelectorAll("[data-dad-tab]").forEach((btn) => {
      btn.classList.toggle("is-active", btn.dataset.dadTab === activeTab);
    });
    root.querySelector("#dad-tab-layout").hidden = activeTab !== "layout";
    root.querySelector("#dad-tab-elements").hidden = activeTab !== "elements";
    root.querySelector("#dad-tab-inspect").hidden = activeTab !== "inspect";

    root.querySelectorAll("[data-dad-stage-bg]").forEach((btn) => {
      const active = btn.dataset.dadStageBg === config.stageBg;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });

    renderLayoutTab();
    renderElementsTab();
    renderInspectTab();
    renderStage();
  }

  // ---------- INTERAÇÃO DIRETA (ARRASTAR & REDIMENSIONAR NA PREVIEW) ----------
  const stage = root.querySelector("#dad-stage");
  let dragCtx = null;

  // Arraste e redimensionamento direto da área do Comercial Chroma Key
  const chromaBox = root.querySelector("#dad-zone-chroma");
  let ckDrag = null;
  chromaBox?.addEventListener("pointerdown", (ev) => {
    if (config.adMode !== "chromakey") return;
    // Clique simples no canvas sem arrastar aciona o conta-gotas de cor Chroma Key
    const isResize = Boolean(ev.target.closest("[data-chroma-resize]"));
    const rect = stage.getBoundingClientRect();
    ckDrag = {
      isResize,
      pointerId: ev.pointerId,
      startX: ev.clientX,
      startY: ev.clientY,
      moved: false,
      origX: Number(config.chroma.x ?? 26),
      origY: Number(config.chroma.y ?? 74),
      origW: Number(config.chroma.w ?? 48),
      origH: Number(config.chroma.h ?? 48),
      stageW: Math.max(1, rect.width),
      stageH: Math.max(1, rect.height)
    };
    if (isResize) {
      ev.preventDefault();
      try { chromaBox.setPointerCapture(ev.pointerId); } catch {}
    }
  });
  window.addEventListener("pointermove", (ev) => {
    if (!ckDrag || ev.pointerId !== ckDrag.pointerId) return;
    const dxPct = ((ev.clientX - ckDrag.startX) / ckDrag.stageW) * 100;
    const dyPct = ((ev.clientY - ckDrag.startY) / ckDrag.stageH) * 100;
    if (Math.abs(ev.clientX - ckDrag.startX) > 4 || Math.abs(ev.clientY - ckDrag.startY) > 4) {
      ckDrag.moved = true;
    }
    if (!ckDrag.moved && !ckDrag.isResize) return;
    if (ckDrag.isResize) {
      config.chroma.w = clamp(Math.round(ckDrag.origW + dxPct * 2), 15, 100);
      config.chroma.h = clamp(Math.round(ckDrag.origH + dyPct * 2), 15, 100);
    } else {
      config.chroma.x = clamp(Math.round(ckDrag.origX + dxPct), 5, 95);
      config.chroma.y = clamp(Math.round(ckDrag.origY + dyPct), 5, 95);
    }
    persistLocalAndBroadcast();
    renderStage();
  });
  window.addEventListener("pointerup", (ev) => {
    if (!ckDrag || ev.pointerId !== ckDrag.pointerId) return;
    const wasMoved = ckDrag.moved || ckDrag.isResize;
    ckDrag = null;
    if (wasMoved) renderLayoutTab();
  });

  stage.addEventListener("pointerdown", (ev) => {
    const zoneEl = ev.target.closest(".dad-zone");
    if (zoneEl) activeZone = zoneEl.dataset.zone;

    const itemEl = ev.target.closest(".dad-item");
    if (!itemEl) {
      renderStage();
      return;
    }

    const id = itemEl.dataset.itemId;
    const el = config.elements.find((x) => x.id === id);
    if (!el || !zoneEl) return;

    const changedSelection = selectedId !== id;
    selectedId = id;
    activeZone = el.zone;
    if (changedSelection) {
      activeTab = "inspect";
      renderAll();
    }

    const isResize = Boolean(ev.target.closest("[data-resize-handle]"));
    const zRect = zoneEl.getBoundingClientRect();
    dragCtx = {
      el,
      zoneEl,
      isResize,
      startX: ev.clientX,
      startY: ev.clientY,
      origX: Number(el.x),
      origY: Number(el.y),
      origW: Number(el.w),
      origH: Number(el.h),
      zW: Math.max(1, zRect.width),
      zH: Math.max(1, zRect.height)
    };
    stage.setPointerCapture(ev.pointerId);
    ev.preventDefault();
  });

  stage.addEventListener("pointermove", (ev) => {
    if (!dragCtx) return;
    const { el, zoneEl, isResize, startX, startY, origX, origY, origW, origH, zW, zH } = dragCtx;
    const dxPct = ((ev.clientX - startX) / zW) * 100;
    const dyPct = ((ev.clientY - startY) / zH) * 100;

    const snapX = zoneEl.querySelector(".dad-snap-x");
    const snapY = zoneEl.querySelector(".dad-snap-y");

    if (isResize) {
      el.w = clamp(Math.round((origW + dxPct * 1.6) * 2) / 2, 6, 98);
      el.h = clamp(Math.round((origH + dyPct * 1.6) * 2) / 2, 6, 98);
      snapX?.classList.remove("is-visible");
      snapY?.classList.remove("is-visible");
    } else {
      let nx = clamp(origX + dxPct, 2, 98);
      let ny = clamp(origY + dyPct, 2, 98);
      const snappedX = Math.abs(nx - 50) < 2.4;
      const snappedY = Math.abs(ny - 50) < 2.4;
      if (snappedX) nx = 50;
      if (snappedY) ny = 50;
      el.x = Math.round(nx * 2) / 2;
      el.y = Math.round(ny * 2) / 2;
      snapX?.classList.toggle("is-visible", snappedX);
      snapY?.classList.toggle("is-visible", snappedY);
    }

    // Atualiza o nó direto em 60fps
    const liveNode = zoneEl.querySelector(`.dad-item[data-item-id="${el.id}"]`);
    if (liveNode) {
      liveNode.style.left = `${el.x}%`;
      liveNode.style.top = `${el.y}%`;
      liveNode.style.width = `${el.w}%`;
      liveNode.style.height = `${el.h}%`;
    }
    const readout = root.querySelector("#dad-coords-readout");
    if (readout) {
      readout.textContent = `Selecionado: X ${Math.round(el.x)}% · Y ${Math.round(el.y)}% · ${Math.round(el.w)}% × ${Math.round(el.h)}%`;
    }
  });

  const endDrag = () => {
    if (!dragCtx) return;
    dragCtx.zoneEl.querySelector(".dad-snap-x")?.classList.remove("is-visible");
    dragCtx.zoneEl.querySelector(".dad-snap-y")?.classList.remove("is-visible");
    dragCtx = null;
    persistLocalAndBroadcast();
    renderInspectTab();
    renderElementsTab();
  };
  stage.addEventListener("pointerup", endDrag);
  stage.addEventListener("pointercancel", endDrag);

  stage.addEventListener("dblclick", (ev) => {
    const itemEl = ev.target.closest(".dad-item");
    if (!itemEl) return;
    const el = config.elements.find((x) => x.id === itemEl.dataset.itemId);
    if (el?.type === "text") {
      selectedId = el.id;
      activeTab = "inspect";
      renderAll();
      root.querySelector("#dad-el-text")?.focus();
    }
  });

  // Ajuste fino pelas setas do teclado quando o estúdio estiver aberto
  document.addEventListener("keydown", (ev) => {
    if (root.hidden) return;
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    if (["input", "textarea", "select"].includes(tag)) return;
    const el = getSelectedElement();
    if (!el) return;
    const step = ev.shiftKey ? 0.5 : 1.5;
    if (ev.key === "ArrowLeft") { el.x = clamp(el.x - step, 2, 98); ev.preventDefault(); }
    else if (ev.key === "ArrowRight") { el.x = clamp(el.x + step, 2, 98); ev.preventDefault(); }
    else if (ev.key === "ArrowUp") { el.y = clamp(el.y - step, 2, 98); ev.preventDefault(); }
    else if (ev.key === "ArrowDown") { el.y = clamp(el.y + step, 2, 98); ev.preventDefault(); }
    else if (ev.key === "Delete") {
      config.elements = config.elements.filter((x) => x.id !== el.id);
      selectedId = config.elements[0]?.id || null;
      ev.preventDefault();
    } else {
      return;
    }
    persistLocalAndBroadcast();
    renderAll();
  });

  // ---------- EVENTOS GERAIS DO ESTÚDIO ----------
  root.querySelectorAll("[data-dad-tab]").forEach((btn) => {
    btn.addEventListener("click", () => {
      activeTab = btn.dataset.dadTab;
      renderAll();
    });
  });

  root.querySelector("#dad-widget-name")?.addEventListener("input", (e) => {
    config.name = e.target.value.slice(0, 60);
    persistLocalAndBroadcast();
  });

  root.querySelectorAll("[data-dad-stage-bg]").forEach((btn) => {
    btn.addEventListener("click", () => {
      config.stageBg = btn.dataset.dadStageBg;
      persistLocalAndBroadcast();
      renderAll();
    });
  });

  root.querySelector("#dad-toggle-guides")?.addEventListener("click", () => {
    showGuides = !showGuides;
    renderStage();
  });

  root.querySelector("#dad-quick-add-qr")?.addEventListener("click", () => {
    addElement("qrcode");
    showToast("QR Code do StreamPix inserido na barra ativa!");
  });

  root.querySelector("#dad-save-btn")?.addEventListener("click", () => saveToServer(false));

  root.querySelector("#dad-reset-btn")?.addEventListener("click", async () => {
    const ok = await (window.StreamPixConfirm
      ? window.StreamPixConfirm({
          title: "Voltar ao padrão do Anúncio Dinâmico?",
          desc: "Ao voltar ao padrão, todo o layout atual do Anúncio Dinâmico (sidebar, footer, imagens, textos e QR Code) será excluído e restaurado para o modelo inicial.",
          warning: "O padrão original restaura Sidebar esquerda + Footer com o QR Code StreamPix e limpa imagens de fundo personalizadas.",
          confirmText: "Excluir atual e voltar ao padrão",
          cancelText: "Cancelar"
        })
      : Promise.resolve(window.confirm("Excluir configuração atual e voltar ao padrão?")));
    if (!ok) return;
    config = createDefaultDynamicAdConfig();
    activeZone = "sidebar";
    selectedId = config.elements[0]?.id || null;
    renderAll();
    await saveToServer(true);
    showToast("Anúncio Dinâmico restaurado para o padrão original!");
  });

  window.addEventListener("streampix:open-dynamic-ad", () => {
    renderAll();
  });

  window.addEventListener("streampix:auth-change", () => {
    renderStage();
  });

  window.StreamPixHydrateDynamicAd = (widget) => {
    if (!widget?.config) return;
    config = mergeConfig({ ...widget.config, name: widget.name || widget.config.name });
    selectedId = config.elements[0]?.id || null;
    persistLocalAndBroadcast();
    renderAll();
  };

  renderAll();
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initDynamicAdStudio);
} else {
  initDynamicAdStudio();
}
