// StreamPix Studio UX (Beta Conectada ao Servidor — QR Clássico Estilo LivePix, Microcomercial Broadcast, Estúdio de Vozes IA & Overlays OBS)
import { generateQrSvg } from "./assets/qrcode-gen.js?v=20261218w2";
import { StreamPixPromoBumper } from "./assets/promo-bumper.js?v=20261217w2";

const SESSION_KEY = "streampix-auth-session-v1";
const TOKEN_KEY = "streampix-auth-token-v1";
const LEDGER_KEY = "streampix-wallet-ledger";
const CEO_EMAIL = "admin@example.com";

function readSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || "null");
  } catch {
    return null;
  }
}

function getAuthToken() {
  try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
}

function getCreatorHandle(user = readSession()) {
  const raw = String(user?.handle || user?.username || "").trim().replace(/^@/, "");
  if (raw && raw.toLowerCase() !== "anonymous") return raw;
  return "seucanal";
}

function isCeo(user = readSession()) {
  if (!user) return false;
  const email = String(user.email || "").trim().toLowerCase();
  const role = String(user.role || "").trim().toLowerCase();
  return email === CEO_EMAIL || role === "ceo" || role === "admin" || user.isCeo === true || user.isAdmin === true;
}

function formatBRL(cents) {
  return (Number(cents || 0) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function buildDonateUrl(handle = getCreatorHandle()) {
  return `${location.origin}/@${encodeURIComponent(handle)}`;
}

function buildObsQrUrl(handle = getCreatorHandle()) {
  return `${location.origin}/overlay/qr/${encodeURIComponent(handle)}`;
}

function buildObsAlertsUrl(handle = getCreatorHandle()) {
  return `${location.origin}/overlay/alerts/${encodeURIComponent(handle)}`;
}

function buildObsAdUrl(handle = getCreatorHandle()) {
  return `${location.origin}/overlay/ad/${encodeURIComponent(handle)}`;
}

function buildObsPromoUrl(handle = getCreatorHandle(), preview = false) {
  return `${location.origin}/overlay/promo/${encodeURIComponent(handle)}${preview ? "?preview=1" : ""}`;
}

function openSpConfirmModal({
  title = "Confirmar ação",
  desc = "Deseja continuar?",
  warning = "",
  confirmText = "Confirmar",
  cancelText = "Cancelar"
} = {}) {
  const modal = document.querySelector("#sp-confirm-modal");
  if (!modal) return Promise.resolve(window.confirm(`${title}\n\n${desc}`));
  const titleEl = modal.querySelector("#sp-confirm-title");
  const descEl = modal.querySelector("#sp-confirm-desc");
  const warnBox = modal.querySelector("#sp-confirm-warning-box");
  const warnText = modal.querySelector("#sp-confirm-warning-text");
  const okBtn = modal.querySelector("#sp-confirm-ok");
  const cancelBtn = modal.querySelector("#sp-confirm-cancel");

  if (titleEl) titleEl.textContent = title;
  if (descEl) descEl.textContent = desc;
  if (warnBox && warnText) {
    warnBox.hidden = !warning;
    warnText.textContent = warning || "";
  }
  if (okBtn) okBtn.innerHTML = `<i class="fa-solid fa-rotate-left" aria-hidden="true"></i> ${confirmText}`;
  if (cancelBtn) cancelBtn.textContent = cancelText;

  return new Promise((resolve) => {
    const cleanup = (result) => {
      modal.classList.remove("is-open");
      modal.hidden = true;
      document.removeEventListener("keydown", onKey);
      modal.removeEventListener("click", onClick);
      okBtn?.removeEventListener("click", onOk);
      resolve(result);
    };
    const onKey = (ev) => {
      if (ev.key === "Escape") { ev.preventDefault(); cleanup(false); }
    };
    const onClick = (ev) => {
      if (ev.target.closest("[data-confirm-close]")) cleanup(false);
    };
    const onOk = () => cleanup(true);

    modal.hidden = false;
    requestAnimationFrame(() => modal.classList.add("is-open"));
    document.addEventListener("keydown", onKey);
    modal.addEventListener("click", onClick);
    okBtn?.addEventListener("click", onOk);
    setTimeout(() => cancelBtn?.focus(), 20);
  });
}
window.StreamPixConfirm = openSpConfirmModal;

function showQuickToast(msg) {
  let toast = document.querySelector("#sp-auth-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "sp-auth-toast";
    toast.className = "sp-toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>${msg}</span>`;
  toast.classList.add("is-visible");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("is-visible"), 3200);
}

function openWithdrawDirect() {
  const btn = document.querySelector("#nav-withdraw") || [...document.querySelectorAll("#submenu-wallet .nav-subitem")].find((el) =>
    el.textContent.trim().toLowerCase().includes("sacar")
  );
  btn?.click();
  autoSelectPixWithdraw();
}

function autoSelectPixWithdraw() {
  setTimeout(() => {
    const withdrawSection = document.querySelector(".withdraw-content");
    if (!withdrawSection || withdrawSection.hidden) return;
    const pixMethodBtn = withdrawSection.querySelector('.withdraw-method[data-withdraw-method="pix"]');
    if (pixMethodBtn && pixMethodBtn.getAttribute("aria-pressed") !== "true") {
      pixMethodBtn.click();
    }
  }, 30);
}

function openQrCodeWidgetDirect() {
  if (typeof window.StreamPixOpenWidgetEditor === "function") {
    window.StreamPixOpenWidgetEditor("qrcode");
    setTimeout(renderLiveQrPreviewSvg, 30);
    return;
  }
  document.querySelector("#nav-widgets")?.click();
}

function openDynamicAdWidgetDirect() {
  if (typeof window.StreamPixOpenWidgetEditor === "function") {
    window.StreamPixOpenWidgetEditor("dynamic_ad");
    return;
  }
  document.querySelector("#nav-widgets")?.click();
}

const QR_PREFS_STORAGE_KEY = "streampix-qr-studio-prefs-v2";
const VOICE_PREFS_STORAGE_KEY = "streampix-voice-studio-prefs-v1";

const DEFAULT_QR_STATE = {
  cardTheme: "livepix",
  moduleStyle: "fluid",
  corners: "sharp",
  motion: "static",
  showUrl: true,
  centerIcon: true,
  promoBumperEnabled: false,
  promoIntervalSec: 300,
  promoDurationSec: 10
};

let qrStudioState = (() => {
  try {
    return { ...DEFAULT_QR_STATE, ...JSON.parse(localStorage.getItem(QR_PREFS_STORAGE_KEY) || "{}") };
  } catch {
    return { ...DEFAULT_QR_STATE };
  }
})();

function formatDisplayHost(handle = getCreatorHandle()) {
  const host = ["localhost", "127.0.0.1"].includes(location.hostname) ? "streampix.investechsoftwares.com" : location.host;
  return `${host}/@${handle}`;
}

function syncQrStudioVisuals() {
  const wrap = document.querySelector("#qrcode-live-svg");
  const previewCard = document.querySelector("#qrcode-preview-card");
  const urlEl = document.querySelector("#qrcode-preview-url");
  const titleEl = document.querySelector("#qrcode-preview-title");
  const descEl = document.querySelector("#qrcode-preview-description");
  const obsUrlDisplay = document.querySelector("#obs-qr-url-display");

  const handle = getCreatorHandle();
  const donateUrl = buildDonateUrl(handle);
  if (obsUrlDisplay) obsUrlDisplay.textContent = buildObsQrUrl(handle);

  if (wrap) {
    wrap.innerHTML = generateQrSvg(donateUrl, {
      fg: "#000000",
      bg: "#ffffff",
      quietZone: 3,
      centerIcon: qrStudioState.centerIcon !== false,
      iconHref: "streampix-mark.png",
      moduleStyle: qrStudioState.moduleStyle || "fluid"
    });
  }

  const displayHost = formatDisplayHost(handle);
  document.querySelectorAll(".qrcode-preview-url").forEach((el) => {
    el.textContent = displayHost;
  });

  if (previewCard) {
    const theme = qrStudioState.cardTheme || "livepix";
    const corners = qrStudioState.corners || "sharp";
    previewCard.classList.toggle("is-theme-dark", theme === "dark");
    previewCard.classList.toggle("is-theme-minimal", theme === "minimal");
    previewCard.classList.toggle("is-corners-soft", corners === "soft");
    previewCard.classList.toggle("is-corners-rounded", corners === "rounded");
    previewCard.classList.toggle("is-floating", qrStudioState.motion === "float");

    const showUrl = qrStudioState.showUrl !== false && theme !== "minimal";
    if (urlEl) urlEl.hidden = !showUrl;
    if (theme === "minimal") {
      if (titleEl) titleEl.hidden = true;
      if (descEl) descEl.hidden = true;
    } else {
      const tVal = (document.querySelector("#qrcode-display-title")?.value || "").trim();
      const dVal = (document.querySelector("#qrcode-description")?.value || "").trim();
      if (titleEl) titleEl.hidden = !tVal;
      if (descEl) descEl.hidden = !dVal;
    }
  }
}

function renderLiveQrPreviewSvg() {
  syncQrStudioVisuals();
}

function applyQrStateToControls() {
  const syncSeg = (selector, attr, val) => {
    document.querySelectorAll(selector).forEach((btn) => {
      const active = btn.dataset[attr] === val;
      btn.classList.toggle("is-active", active);
      btn.setAttribute("aria-pressed", String(active));
    });
  };
  syncSeg("#qr-theme-group .qr-seg-btn", "qrTheme", qrStudioState.cardTheme);
  syncSeg("#qr-module-group .qr-seg-btn", "qrModule", qrStudioState.moduleStyle);
  syncSeg("#qr-corners-group .qr-seg-btn", "qrCorners", qrStudioState.corners);
  const motionSelect = document.querySelector("#qrcode-motion-select");
  if (motionSelect) motionSelect.value = qrStudioState.motion === "float" ? "float" : "static";
  const showUrlCb = document.querySelector("#qrcode-show-url");
  if (showUrlCb) showUrlCb.checked = qrStudioState.showUrl !== false;
  const centerIconCb = document.querySelector("#qrcode-center-icon");
  if (centerIconCb) centerIconCb.checked = qrStudioState.centerIcon !== false;
  const promoEnabledCb = document.querySelector("#qrcode-promo-enabled");
  if (promoEnabledCb) promoEnabledCb.checked = qrStudioState.promoBumperEnabled === true;
  const promoIntSel = document.querySelector("#qrcode-promo-interval");
  if (promoIntSel) promoIntSel.value = String(qrStudioState.promoIntervalSec || 300);
  syncQrStudioVisuals();
}

async function hydrateWidgetsFromServer() {
  const tok = getAuthToken();
  if (!tok) return;
  try {
    const res = await fetch("/api/widgets", { headers: { authorization: `Bearer ${tok}` } });
    if (!res.ok) return;
    const data = await res.json().catch(() => null);
    if (!data?.ok || !Array.isArray(data.widgets)) return;

    const latestQr = data.widgets.find((w) => w.type === "qrcode");
    if (latestQr?.config) {
      const c = latestQr.config;
      qrStudioState = {
        cardTheme: ["livepix", "dark", "minimal"].includes(c.cardTheme) ? c.cardTheme : "livepix",
        moduleStyle: ["fluid", "dots", "sharp"].includes(c.moduleStyle) ? c.moduleStyle : "fluid",
        corners: ["sharp", "soft", "rounded"].includes(c.corners) ? c.corners : "sharp",
        motion: c.motion === "float" ? "float" : "static",
        showUrl: c.showUrl !== false,
        centerIcon: c.centerIcon !== false,
        promoBumperEnabled: c.promoBumperEnabled === true,
        promoIntervalSec: Number(c.promoIntervalSec) || 300,
        promoDurationSec: Number(c.promoDurationSec) || 10
      };
      try { localStorage.setItem(QR_PREFS_STORAGE_KEY, JSON.stringify(qrStudioState)); } catch {}
      const nameIn = document.querySelector("#qrcode-widget-name");
      const titleIn = document.querySelector("#qrcode-display-title");
      const descIn = document.querySelector("#qrcode-description");
      if (nameIn && latestQr.name) nameIn.value = latestQr.name;
      if (titleIn && typeof c.displayTitle === "string") titleIn.value = c.displayTitle;
      if (descIn && typeof c.description === "string") descIn.value = c.description;
      if (Array.isArray(c.classicOrder) && c.classicOrder.length === 4) {
        window.StreamPixSetQrOrder?.(c.classicOrder);
      }
      applyQrStateToControls();
    }

    const latestVoice = data.widgets.find((w) => w.type === "alert" || w.type === "alerts_voice");
    if (latestVoice?.config) {
      window.StreamPixHydrateVoicePrefs?.(latestVoice.config);
    }

    const latestAd = data.widgets.find((w) => w.type === "dynamic_ad" || w.config?.widgetSubtype === "dynamic_ad");
    if (latestAd?.config) {
      window.StreamPixHydrateDynamicAd?.(latestAd);
    }
  } catch {}
}

function initObsRealtimeWidgets() {
  const motionSelect = document.querySelector("#qrcode-motion-select");
  const showUrlCb = document.querySelector("#qrcode-show-url");
  const centerIconCb = document.querySelector("#qrcode-center-icon");
  const promoEnabledCb = document.querySelector("#qrcode-promo-enabled");
  const promoIntSel = document.querySelector("#qrcode-promo-interval");
  const qrForm = document.querySelector("#qrcode-settings-form");
  const stage = document.querySelector("#qrcode-preview-stage");
  const previewCard = document.querySelector("#qrcode-preview-card");

  const previewPromoBumper = stage && previewCard
    ? new StreamPixPromoBumper({
        stageEl: stage,
        qrCardEl: previewCard,
        iconSrc: "streampix-mark.png",
        compact: true,
        intervalSec: 300,
        durationSec: 10,
        enabled: false
      })
    : null;

  const persistLocalQr = () => {
    try { localStorage.setItem(QR_PREFS_STORAGE_KEY, JSON.stringify(qrStudioState)); } catch {}
  };

  document.querySelectorAll("#qr-theme-group .qr-seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      qrStudioState.cardTheme = btn.dataset.qrTheme || "livepix";
      persistLocalQr();
      applyQrStateToControls();
    });
  });

  document.querySelectorAll("#qr-module-group .qr-seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      qrStudioState.moduleStyle = btn.dataset.qrModule || "fluid";
      persistLocalQr();
      applyQrStateToControls();
    });
  });

  document.querySelectorAll("#qr-corners-group .qr-seg-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      qrStudioState.corners = btn.dataset.qrCorners || "sharp";
      persistLocalQr();
      applyQrStateToControls();
    });
  });

  motionSelect?.addEventListener("change", () => {
    qrStudioState.motion = motionSelect.value === "float" ? "float" : "static";
    persistLocalQr();
    syncQrStudioVisuals();
  });

  showUrlCb?.addEventListener("change", () => {
    qrStudioState.showUrl = showUrlCb.checked;
    persistLocalQr();
    syncQrStudioVisuals();
  });

  centerIconCb?.addEventListener("change", () => {
    qrStudioState.centerIcon = centerIconCb.checked;
    persistLocalQr();
    syncQrStudioVisuals();
  });

  promoEnabledCb?.addEventListener("change", () => {
    qrStudioState.promoBumperEnabled = promoEnabledCb.checked;
    persistLocalQr();
  });

  promoIntSel?.addEventListener("change", () => {
    qrStudioState.promoIntervalSec = Number(promoIntSel.value) || 300;
    persistLocalQr();
  });

  document.querySelector("#qr-test-promo-btn")?.addEventListener("click", () => {
    previewPromoBumper?.triggerNow({ reschedule: false });
    try {
      const bc = new BroadcastChannel("streampix-widget-sync");
      bc.postMessage({ type: "trigger-promo-now", handle: getCreatorHandle() });
      bc.close();
    } catch {}
    showQuickToast("Microcomercial StreamPix disparado na prévia (10s)!");
  });

  document.querySelectorAll(".qr-bg-btn[data-stage-bg]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.stageBg;
      document.querySelectorAll(".qr-bg-btn[data-stage-bg]").forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      stage?.classList.toggle("is-stream-bg", mode === "stream");
    });
  });

  window.addEventListener("streampix:qr-preview-sync", syncQrStudioVisuals);
  applyQrStateToControls();

  // Ao salvar/aplicar no app StreamPix, persiste no servidor e atualiza o OBS em tempo real
  qrForm?.addEventListener("submit", async () => {
    const tok = getAuthToken();
    const orderItems = [...document.querySelectorAll("#qrcode-order-list [data-order-key]")].map((el) => el.dataset.orderKey);
    const body = {
      widgetType: "qrcode",
      name: document.querySelector("#qrcode-widget-name")?.value.trim() || "qrcode-live",
      config: {
        cardStyle: "classic",
        cardTheme: qrStudioState.cardTheme || "livepix",
        moduleStyle: qrStudioState.moduleStyle || "fluid",
        corners: qrStudioState.corners || "sharp",
        showUrl: qrStudioState.showUrl !== false,
        centerIcon: qrStudioState.centerIcon !== false,
        displayTitle: document.querySelector("#qrcode-display-title")?.value.trim() || "",
        description: document.querySelector("#qrcode-description")?.value.trim() || "",
        motion: motionSelect?.value === "float" ? "float" : "static",
        titleSize: Number(document.querySelector("#qrcode-title-size")?.value || 13),
        titleFont: document.querySelector("#qrcode-title-font")?.value || "Inter, 'Helvetica Neue', Arial, sans-serif",
        descriptionSize: Number(document.querySelector("#qrcode-description-size")?.value || 11),
        descriptionFont: document.querySelector("#qrcode-description-font")?.value || "Inter, 'Helvetica Neue', Arial, sans-serif",
        classicOrder: orderItems.length === 4 ? orderItems : ["url", "qrcode", "title", "description"],
        promoBumperEnabled: promoEnabledCb ? promoEnabledCb.checked : Boolean(qrStudioState.promoBumperEnabled),
        promoIntervalSec: Number(promoIntSel?.value || qrStudioState.promoIntervalSec || 300),
        promoDurationSec: 10
      }
    };

    if (tok) {
      try {
        const res = await fetch("/api/widgets", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${tok}`
          },
          body: JSON.stringify(body)
        });
        if (res.ok) {
          showQuickToast("QR Code aplicado! A tela do OBS foi atualizada em tempo real.");
        }
      } catch {}
    }

    try {
      const bc = new BroadcastChannel("streampix-widget-sync");
      bc.postMessage({ type: "widget-updated", handle: getCreatorHandle() });
      bc.close();
    } catch {}
  });

  // Botão Voltar ao padrão no QR Code (com confirmação centralizada avisando exclusão do padrão atual)
  document.querySelector("#qrcode-reset-default-btn")?.addEventListener("click", async () => {
    const confirmed = await openSpConfirmModal({
      title: "Voltar ao padrão do QR Code?",
      desc: "Ao voltar ao padrão, o padrão atual configurado por você será excluído permanentemente e substituído pela aparência original do StreamPix.",
      warning: "Serão restaurados: tema Branco clássico, módulos fluidos, cantos retos, animação estática, link no topo, ícone centralizado e textos opcionais limpos.",
      confirmText: "Excluir atual e voltar ao padrão",
      cancelText: "Manter atual"
    });
    if (!confirmed) return;

    qrStudioState = { ...DEFAULT_QR_STATE };
    persistLocalQr();
    window.StreamPixResetQrLocalForm?.();
    applyQrStateToControls();

    const tok = getAuthToken();
    if (tok) {
      try {
        await fetch("/api/widgets", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${tok}`
          },
          body: JSON.stringify({
            widgetType: "qrcode",
            name: "qrcode-live",
            config: {
              cardStyle: "classic",
              cardTheme: "livepix",
              moduleStyle: "fluid",
              corners: "sharp",
              showUrl: true,
              centerIcon: true,
              displayTitle: "",
              description: "",
              motion: "static",
              titleSize: 13,
              titleFont: "Inter, 'Helvetica Neue', Arial, sans-serif",
              descriptionSize: 11,
              descriptionFont: "Inter, 'Helvetica Neue', Arial, sans-serif",
              classicOrder: ["url", "qrcode", "title", "description"]
            }
          })
        });
      } catch {}
    }

    try {
      const bc = new BroadcastChannel("streampix-widget-sync");
      bc.postMessage({ type: "widget-updated", handle: getCreatorHandle() });
      bc.close();
    } catch {}
    showQuickToast("Padrão atual excluído! QR Code restaurado ao padrão original.");
  });

  // Botões do Hub OBS e Dock de prévia
  document.querySelector("#hub-open-qr-editor")?.addEventListener("click", openQrCodeWidgetDirect);
  document.querySelector("#hub-open-dynamic-ad")?.addEventListener("click", openDynamicAdWidgetDirect);
  document.querySelector("#hub-open-voices-studio")?.addEventListener("click", () => {
    document.querySelector("#nav-alerts")?.click();
    setTimeout(() => {
      document.querySelector("#voice-studio-panel")?.scrollIntoView({ behavior: "smooth", block: "start" });
    }, 60);
  });

  document.addEventListener("click", async (event) => {
    const openBtn = event.target.closest("[data-obs-open]");
    if (openBtn) {
      const kind = openBtn.dataset.obsOpen;
      const handle = getCreatorHandle();
      const targetUrl = kind === "alerts"
        ? buildObsAlertsUrl(handle)
        : kind === "ad"
          ? buildObsAdUrl(handle)
          : kind === "promo"
            ? buildObsPromoUrl(handle, true)
            : buildObsQrUrl(handle);
      window.open(targetUrl, "_blank", "noopener,noreferrer");
      return;
    }

    const copyBtn = event.target.closest("[data-obs-copy]");
    if (copyBtn) {
      const kind = copyBtn.dataset.obsCopy;
      const handle = getCreatorHandle();
      const targetUrl = kind === "alerts"
        ? buildObsAlertsUrl(handle)
        : kind === "ad"
          ? buildObsAdUrl(handle)
          : kind === "promo"
            ? buildObsPromoUrl(handle, false)
            : buildObsQrUrl(handle);
      try { await navigator.clipboard.writeText(targetUrl); } catch {}
      showQuickToast(
        kind === "alerts"
          ? "Link OBS do Notificador de Alertas copiado!"
          : kind === "ad"
            ? "Link OBS do Anúncio Dinâmico (Beta) copiado!"
            : kind === "promo"
              ? "Link OBS do QR Code + Microcomercial (5 em 5 min) copiado!"
              : "Link OBS do QR Code sem fundo copiado!"
      );
      return;
    }

    const testBtn = event.target.closest("[data-obs-test]");
    if (testBtn) {
      const tok = getAuthToken();
      if (!tok) {
        window.StreamPixAuth?.open("login");
        return;
      }
      const orig = testBtn.innerHTML;
      testBtn.disabled = true;
      testBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Enviando...</span>`;
      try {
        const activeVoice = window.StreamPixGetVoicePrefs?.()?.defaultVoice || "alex";
        const res = await fetch("/api/alerts/test", {
          method: "POST",
          headers: {
            "content-type": "application/json",
            authorization: `Bearer ${tok}`
          },
          body: JSON.stringify({
            senderName: "Apoiador",
            value: 10,
            messageText: "Salve na live! Alerta com leitura por voz ativo.",
            voiceId: activeVoice
          })
        });
        if (res.ok) {
          try {
            const bc = new BroadcastChannel("streampix-alerts-sync");
            bc.postMessage({ type: "new-alert", handle: getCreatorHandle() });
            bc.close();
          } catch {}
          showQuickToast("Alerta de teste enviado para o notificador OBS!");
          syncAlertsFromServer();
        }
      } catch {}
      testBtn.disabled = false;
      testBtn.innerHTML = orig;
    }
  });
}

// ============================================================================
// ESTÚDIO DE VOZES IA (CATÁLOGO 8 VOZES PT-BR, PRÉVIA AO VIVO & CONFIG CRIADOR)
// ============================================================================
const FALLBACK_VOICES = [
  { id: "alex",     label: "Alex",            desc: "Masculina · Natural e clara",       category: "classic",    categoryLabel: "Clássica",   sample: "Salve na live! Valeu demais pelo apoio!" },
  { id: "clara",    label: "Clara",           desc: "Feminina · Expressiva e leve",      category: "classic",    categoryLabel: "Clássica",   sample: "Obrigada pelo carinho! Tamo junto na live!" },
  { id: "lucas",    label: "Lucas",           desc: "Masculina · Grave e firme",         category: "classic",    categoryLabel: "Clássica",   sample: "Jogada absurda! Manda um salve pro chat!" },
  { id: "sofia",    label: "Sofia",           desc: "Feminina · Suave e calma",          category: "classic",    categoryLabel: "Clássica",   sample: "Apoiando o canal via StreamPix com taxa zero." },
  { id: "marina",   label: "Marina",          desc: "Feminina · Carismática de estúdio", category: "expressive", categoryLabel: "Expressiva", sample: "Que live incrível! Bora bater a meta de hoje!" },
  { id: "bruno",    label: "Bruno",           desc: "Masculina · Jovem e animada",       category: "expressive", categoryLabel: "Expressiva", sample: "Cheguei na live! Solta o som e manda um salve!" },
  { id: "narrador", label: "Narrador Épico",  desc: "Grave dramático estilo cinema",     category: "character",  categoryLabel: "Personagem", sample: "Em uma live lendária, um novo apoiador acaba de entrar para a história!" },
  { id: "locutor",  label: "Locutor de Live", desc: "Empolgado estilo arena e rádio",    category: "character",  categoryLabel: "Personagem", sample: "Atenção chat! Acabou de pintar apoio ao vivo na tela!" }
];

function initVoiceStudio() {
  const grid = document.querySelector("#voice-studio-grid");
  if (!grid) return;

  const filterWrap = document.querySelector("#voice-filter-pills");
  const counterEl = document.querySelector("#voice-enabled-counter");
  const testTextInput = document.querySelector("#voice-test-text");
  const speedRange = document.querySelector("#voice-speed-range");
  const speedOutput = document.querySelector("#voice-speed-output");
  const minAmountSelect = document.querySelector("#voice-min-amount");
  const saveStatus = document.querySelector("#voice-save-status");
  const saveBtn = document.querySelector("#voice-save-prefs-btn");
  const testObsBtn = document.querySelector("#voice-test-obs-btn");

  let catalog = [...FALLBACK_VOICES];
  let activeFilter = "all";
  let currentAudio = null;
  let playingVoiceId = null;

  const defaultPrefs = {
    defaultVoice: "alex",
    enabledVoices: FALLBACK_VOICES.map((v) => v.id),
    speed: 1.0,
    minVoiceCents: 100,
    testText: testTextInput?.value || "",
    alertStyle: "leaf",
    alertSound: "default_new",
    alertSoundVolume: 0.9,
    customAlertSoundName: ""
  };

  const CUSTOM_ALERT_SOUND_KEY = "streampix-custom-alert-sound-v1";
  const getCustomAlertAudio = () => {
    try { return JSON.parse(localStorage.getItem(CUSTOM_ALERT_SOUND_KEY) || "null"); } catch { return null; }
  };
  const setCustomAlertAudio = (obj) => {
    try {
      if (!obj) localStorage.removeItem(CUSTOM_ALERT_SOUND_KEY);
      else localStorage.setItem(CUSTOM_ALERT_SOUND_KEY, JSON.stringify(obj));
    } catch {}
  };

  let prefs = (() => {
    try {
      const saved = JSON.parse(localStorage.getItem(VOICE_PREFS_STORAGE_KEY) || "{}");
      const merged = { ...defaultPrefs, ...saved };
      if (["streampix", "coin", "broadcast"].includes(merged.alertSound)) {
        merged.alertSound = "default_new";
      }
      return merged;
    } catch {
      return { ...defaultPrefs };
    }
  })();

  const OWNED_ALERT_SOUNDS_KEY = "streampix-owned-alert-sounds-v1";
  const getLimitedDeadlineMs = () => {
    const y = new Date().getFullYear();
    return new Date(y, 11, 26, 0, 1, 0, 0).getTime(); // 26 de dezembro às 00:01 horário local
  };
  const isLimitedOfferExpired = () => Date.now() >= getLimitedDeadlineMs();

  const getOwnedLimitedSounds = () => {
    try {
      const arr = JSON.parse(localStorage.getItem(OWNED_ALERT_SOUNDS_KEY) || "[]");
      return Array.isArray(arr) ? arr : [];
    } catch { return []; }
  };
  const saveOwnedLimitedSounds = (list) => {
    try { localStorage.setItem(OWNED_ALERT_SOUNDS_KEY, JSON.stringify([...new Set(list)])); } catch {}
  };

  const ALERT_SOUND_CATALOG = [
    // POR TEMPO LIMITADO — Especial de Natal (válido até 26/12 00:01 local)
    { id: "xmas_santa_hohoho", name: "Ho Ho Ho Clássico", desc: "Risada curta e direta do Papai Noel para alertas rápidos.", duration: "1,5s", src: "assets/sfx/xmas-santa-hohoho.mp3", category: "limited", icon: "fa-solid fa-sleigh" },
    { id: "xmas_santa_merry", name: "Papai Noel — Feliz Natal", desc: "Ho Ho Ho, Merry Christmas com voz calorosa de Natal.", duration: "3,9s", src: "assets/sfx/xmas-santa-merry.mp3", category: "limited", icon: "fa-solid fa-gifts" },
    { id: "xmas_santa_vintage_1", name: "Papai Noel Vintage #1", desc: "Corte retrô #1 — Ho Ho Ho, Merry Christmas estilo clássico.", duration: "3,2s", src: "assets/sfx/xmas-santa-vintage-1.mp3", category: "limited", icon: "fa-solid fa-snowflake" },
    { id: "xmas_santa_vintage_2", name: "Papai Noel Vintage #2", desc: "Corte retrô #2 — entonação grave e festiva.", duration: "3,4s", src: "assets/sfx/xmas-santa-vintage-2.mp3", category: "limited", icon: "fa-solid fa-snowflake" },
    { id: "xmas_santa_vintage_3", name: "Papai Noel Vintage #3", desc: "Corte retrô #3 — ritmo animado de estúdio.", duration: "3,1s", src: "assets/sfx/xmas-santa-vintage-3.mp3", category: "limited", icon: "fa-solid fa-snowflake" },
    { id: "xmas_santa_vintage_4", name: "Papai Noel Vintage #4", desc: "Corte retrô #4 — encerramento marcante de Natal.", duration: "3,2s", src: "assets/sfx/xmas-santa-vintage-4.mp3", category: "limited", icon: "fa-solid fa-snowflake" },
    { id: "xmas_sleigh_bells", name: "Sinos de Trenó (Jingle Bells)", desc: "Ritmo brilhante de sinos natalinos com fade suave.", duration: "3,2s", src: "assets/sfx/xmas-sleigh-bells.mp3", category: "limited", icon: "fa-solid fa-bell" },

    // BIBLIOTECA PADRÃO
    { id: "default_new", name: "StreamPix Oficial (Padrão)", desc: "Efeito cristalino oficial de notificação do StreamPix.", duration: "1,8s", src: "assets/sounds/donate-default.mp3", category: "standard", icon: "fa-solid fa-bolt" },
    { id: "cinematic_bass", name: "Cinematic Bass Pulse", desc: "Pulso grave cinematográfico minimalista em 90 BPM.", duration: "3,2s", src: "assets/sfx/cinematic-bass-pulse.mp3", category: "standard", icon: "fa-solid fa-wave-square" },
    { id: "twitch_bits", name: "Twitch Bits Clássico", desc: "Som clássico estilo bits para lives gamers.", duration: "1,4s", src: "assets/media/alert-chime-twitch-bits.mp3", category: "standard", icon: "fa-solid fa-gem" },
    { id: "live_pop", name: "Live Pop", desc: "Toque curto e limpo para alertas discretos.", duration: "1,0s", src: "assets/media/alert-chime-live-pop.wav", category: "standard", icon: "fa-solid fa-sparkles" },
    { id: "none", name: "Sem efeito sonoro", desc: "Toca apenas a voz de IA ou animação silenciosa.", duration: "0s", src: "", category: "standard", icon: "fa-solid fa-volume-xmark" }
  ];

  const ALERT_SOUND_FILES = ALERT_SOUND_CATALOG.reduce((acc, item) => {
    if (item.src) acc[item.id] = item.src;
    return acc;
  }, {});

  const canUseSoundId = (id) => {
    const item = ALERT_SOUND_CATALOG.find((x) => x.id === id);
    if (!item || item.category !== "limited") return true;
    const owned = getOwnedLimitedSounds();
    if (owned.includes(id)) return true;
    return !isLimitedOfferExpired();
  };

  let activePreviewAudio = null;
  const playAlertChimePreview = (kind = prefs.alertSound || "default_new", vol = prefs.alertSoundVolume ?? 0.9) => {
    if (!kind || kind === "none") return;
    if (activePreviewAudio) {
      try { activePreviewAudio.pause(); activePreviewAudio.currentTime = 0; } catch {}
    }
    let src = ALERT_SOUND_FILES[kind] || ALERT_SOUND_FILES.default_new;
    if (kind === "custom") {
      const custom = getCustomAlertAudio();
      src = custom?.dataUrl || ALERT_SOUND_FILES.default_new;
    }
    const a = new Audio(src);
    activePreviewAudio = a;
    a.volume = Math.max(0.05, Math.min(1, Number(vol) || 0.9));
    a.play().catch(() => {});
  };

  const alertStyleBtns = [...document.querySelectorAll("#alert-style-grid .alert-style-option")];
  const alertSoundSelect = document.querySelector("#alert-sound-select");
  const alertSoundCustomOpt = document.querySelector("#alert-sound-custom-opt");
  const alertSoundUploadBtn = document.querySelector("#alert-sound-upload-btn");
  const alertSoundUploadInput = document.querySelector("#alert-sound-upload-input");
  const alertSoundCustomStatus = document.querySelector("#alert-sound-custom-status");
  const alertSoundEquippedName = document.querySelector("#alert-sound-equipped-name");
  const alertSoundEquippedMeta = document.querySelector("#alert-sound-equipped-meta");
  const alertSoundOpenLibraryBtn = document.querySelector("#alert-sound-open-library-btn");
  const alertSoundVol = document.querySelector("#alert-sound-volume");
  const alertSoundVolOut = document.querySelector("#alert-sound-volume-output");
  const prevLeafEl = document.querySelector("#sp-prev-leaf");
  const prevFloatEl = document.querySelector("#sp-prev-floating");
  const prevLeafMsg = document.querySelector("#sp-prev-leaf-msg");
  const prevFloatMsg = document.querySelector("#sp-prev-float-msg");
  const stageStyleBadge = document.querySelector("#alert-stage-style-badge");

  const getSoundDisplayInfo = (id) => {
    if (id === "custom") {
      const custom = getCustomAlertAudio();
      return {
        name: custom?.name ? `Personalizado: ${custom.name}` : "Áudio personalizado",
        meta: "Meus áudios e alertas"
      };
    }
    const found = ALERT_SOUND_CATALOG.find((x) => x.id === id) || ALERT_SOUND_CATALOG.find((x) => x.id === "default_new");
    return {
      name: found.name,
      meta: found.category === "limited" ? "Especial de Natal · Adquirido" : "Biblioteca Padrão"
    };
  };

  const enforceLimitedExpiration = (notifyIfReset = false) => {
    const expired = isLimitedOfferExpired();
    const cur = prefs.alertSound || "default_new";
    const item = ALERT_SOUND_CATALOG.find((x) => x.id === cur);
    if (expired && item?.category === "limited" && !getOwnedLimitedSounds().includes(cur)) {
      prefs.alertSound = "default_new";
      saveLocalPrefs();
      syncAlertDesignUI();
      if (notifyIfReset) {
        showQuickToast("O período dos áudios limitados encerrou (26/12 00:01). Voltamos para o som padrão.");
      }
    }
  };

  let sfxModalEl = null;
  let sfxActiveTab = "limited";

  const formatLimitedCountdown = () => {
    const diff = getLimitedDeadlineMs() - Date.now();
    if (diff <= 0) return "EXPIRADO";
    const totalSec = Math.floor(diff / 1000);
    const d = Math.floor(totalSec / 86400);
    const h = Math.floor((totalSec % 86400) / 3600);
    const m = Math.floor((totalSec % 3600) / 60);
    const s = totalSec % 60;
    const pad = (n) => String(n).padStart(2, "0");
    return `${d}d ${pad(h)}h ${pad(m)}m ${pad(s)}s`;
  };

  const renderSfxLibraryModal = () => {
    if (!sfxModalEl) return;
    const expired = isLimitedOfferExpired();
    const owned = getOwnedLimitedSounds();
    const custom = getCustomAlertAudio();
    const equippedId = prefs.alertSound || "default_new";
    const esc = (v) => String(v ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

    const limitedItems = ALERT_SOUND_CATALOG.filter((x) => x.category === "limited");
    const standardItems = ALERT_SOUND_CATALOG.filter((x) => x.category === "standard");
    const myItems = [
      ...limitedItems.filter((x) => owned.includes(x.id)),
      ...(custom?.dataUrl ? [{ id: "custom", name: custom.name || "Áudio personalizado", desc: "Seu arquivo de áudio anexado.", duration: "Custom", category: "custom", icon: "fa-solid fa-file-audio" }] : []),
      ...standardItems.filter((x) => x.id === "default_new")
    ];

    const renderCard = (item) => {
      const isLimited = item.category === "limited";
      const isOwned = !isLimited || owned.includes(item.id);
      const isEquipped = equippedId === item.id;
      const isBlocked = isLimited && expired && !isOwned;

      let pillHtml = "";
      if (isLimited) {
        if (isOwned) pillHtml = `<span class="sp-sfx-pill is-owned"><i class="fa-solid fa-check"></i> Adquirido</span>`;
        else if (isBlocked) pillHtml = `<span class="sp-sfx-pill is-expired"><i class="fa-solid fa-lock"></i> Expirado</span>`;
        else pillHtml = `<span class="sp-sfx-pill is-limited"><i class="fa-solid fa-clock"></i> Limitado</span>`;
      } else if (item.category === "custom") {
        pillHtml = `<span class="sp-sfx-pill is-owned">Meu arquivo</span>`;
      }

      let actionBtn = "";
      if (isEquipped) {
        actionBtn = `<button type="button" class="sp-sfx-btn is-equipped-btn" disabled><i class="fa-solid fa-circle-check"></i> Equipado</button>`;
      } else if (isBlocked) {
        actionBtn = `<button type="button" class="sp-sfx-btn" style="flex:1;" disabled><i class="fa-solid fa-lock"></i> Indisponível</button>`;
      } else if (isLimited && !isOwned) {
        actionBtn = `<button type="button" class="sp-sfx-btn is-claim" data-sfx-claim="${esc(item.id)}"><i class="fa-solid fa-gift"></i> Adquirir grátis</button>`;
      } else {
        actionBtn = `<button type="button" class="sp-sfx-btn is-primary" data-sfx-equip="${esc(item.id)}"><i class="fa-solid fa-check"></i> Equipar</button>`;
      }

      return `
        <article class="sp-sfx-card${isEquipped ? " is-equipped" : ""}${isBlocked ? " is-expired" : ""}">
          <div class="sp-sfx-card-top">
            <div style="display:flex;align-items:center;gap:9px;min-width:0;">
              <span class="sp-sfx-equipped-icon" style="width:32px;height:32px;font-size:13px;"><i class="${item.icon}"></i></span>
              <div style="min-width:0;">
                <div class="sp-sfx-card-title">${esc(item.name)}</div>
                <small style="font-size:11px;color:#94a3b8;">${esc(item.duration || "")}</small>
              </div>
            </div>
            ${pillHtml}
          </div>
          <div class="sp-sfx-card-desc">${esc(item.desc)}</div>
          <div class="sp-sfx-card-actions">
            ${item.id !== "none" ? `<button type="button" class="sp-sfx-btn" data-sfx-play="${esc(item.id)}" ${isBlocked ? "disabled" : ""} title="Ouvir prévia"><i class="fa-solid fa-play"></i> Ouvir</button>` : ""}
            ${actionBtn}
          </div>
        </article>
      `;
    };

    let tabBody = "";
    if (sfxActiveTab === "limited") {
      tabBody = `
        <div class="sp-sfx-limited-banner${expired ? " is-expired" : ""}">
          <div>
            <strong style="display:block;font-size:14px;">${expired ? "Evento de Natal encerrado" : "🎄 POR TEMPO LIMITADO — Coleção Especial de Natal"}</strong>
            <small style="color:#cbd5e1;font-size:12px;">${expired
              ? "O prazo terminou em 26/12 às 00:01 (horário local). Quem adquiriu antes mantém os áudios em Meus áudios e alertas."
              : "Adquira grátis até 26/12 às 00:01 (horário local). Após adquirir, o áudio fica salvo para sempre em Meus áudios e alertas."}</small>
          </div>
          <span class="sp-sfx-countdown" id="sp-sfx-countdown-live"><i class="fa-regular fa-clock"></i> ${formatLimitedCountdown()}</span>
        </div>
        <div class="sp-sfx-grid">${limitedItems.map(renderCard).join("")}</div>
      `;
    } else if (sfxActiveTab === "mine") {
      tabBody = `
        <div style="display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;margin-bottom:14px;">
          <p style="margin:0;font-size:12.5px;color:#94a3b8;">Aqui ficam os áudios limitados que você adquiriu, o áudio padrão e seus arquivos anexados.</p>
          <button type="button" class="sp-sfx-btn" id="sp-sfx-modal-upload-btn"><i class="fa-solid fa-upload"></i> Anexar novo áudio</button>
        </div>
        <div class="sp-sfx-grid">${myItems.map(renderCard).join("")}</div>
      `;
    } else {
      tabBody = `<div class="sp-sfx-grid">${standardItems.map(renderCard).join("")}</div>`;
    }

    sfxModalEl.innerHTML = `
      <div class="sp-sfx-modal" role="dialog" aria-modal="true" aria-label="Biblioteca de Áudios e Alertas">
        <div class="sp-sfx-modal-head">
          <div>
            <h3><i class="fa-solid fa-music" style="color:#14d3e0;margin-right:8px;"></i>Biblioteca de Áudios e Alertas</h3>
            <p>Escolha, teste e equipe o efeito sonoro que toca ao chegar uma doação na sua live.</p>
          </div>
          <button type="button" class="sp-auth-close" id="sp-sfx-modal-close" style="position:static;" aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
        </div>
        <div class="sp-sfx-tabs" role="tablist">
          <button type="button" class="sp-sfx-tab is-limited${sfxActiveTab === "limited" ? " is-active" : ""}" data-sfx-tab="limited">
            <i class="fa-solid fa-fire"></i> Por Tempo Limitado (${limitedItems.length})
          </button>
          <button type="button" class="sp-sfx-tab${sfxActiveTab === "mine" ? " is-active" : ""}" data-sfx-tab="mine">
            <i class="fa-solid fa-folder-open"></i> Meus áudios e alertas (${myItems.length})
          </button>
          <button type="button" class="sp-sfx-tab${sfxActiveTab === "standard" ? " is-active" : ""}" data-sfx-tab="standard">
            <i class="fa-solid fa-sliders"></i> Biblioteca Padrão (${standardItems.length})
          </button>
        </div>
        <div class="sp-sfx-modal-body">${tabBody}</div>
      </div>
    `;

    sfxModalEl.querySelector("#sp-sfx-modal-close")?.addEventListener("click", closeSfxLibraryModal);
    sfxModalEl.querySelector("#sp-sfx-modal-upload-btn")?.addEventListener("click", () => alertSoundUploadInput?.click());
    sfxModalEl.querySelectorAll("[data-sfx-tab]").forEach((btn) => {
      btn.addEventListener("click", () => {
        sfxActiveTab = btn.dataset.sfxTab || "limited";
        renderSfxLibraryModal();
      });
    });
    sfxModalEl.querySelectorAll("[data-sfx-play]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.sfxPlay;
        if (!canUseSoundId(id)) {
          showQuickToast("Este áudio limitado expirou em 26/12 às 00:01.");
          renderSfxLibraryModal();
          return;
        }
        playAlertChimePreview(id, prefs.alertSoundVolume ?? 0.9);
      });
    });
    sfxModalEl.querySelectorAll("[data-sfx-claim]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.sfxClaim;
        if (isLimitedOfferExpired()) {
          showQuickToast("Prazo encerrado (26/12 às 00:01). Não é mais possível adquirir este áudio.");
          renderSfxLibraryModal();
          return;
        }
        const nextOwned = [...getOwnedLimitedSounds(), id];
        saveOwnedLimitedSounds(nextOwned);
        prefs.alertSound = id;
        saveLocalPrefs();
        syncAlertDesignUI();
        playAlertChimePreview(id, prefs.alertSoundVolume ?? 0.9);
        const info = getSoundDisplayInfo(id);
        showQuickToast(`"${info.name}" adquirido, salvo em Meus áudios e alertas e equipado!`);
        renderSfxLibraryModal();
      });
    });
    sfxModalEl.querySelectorAll("[data-sfx-equip]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const id = btn.dataset.sfxEquip;
        if (!canUseSoundId(id)) {
          showQuickToast("Áudio bloqueado — o período limitado encerrou.");
          renderSfxLibraryModal();
          return;
        }
        prefs.alertSound = id;
        saveLocalPrefs();
        syncAlertDesignUI();
        playAlertChimePreview(id, prefs.alertSoundVolume ?? 0.9);
        if (saveStatus) saveStatus.textContent = "Alterações prontas para salvar.";
        renderSfxLibraryModal();
      });
    });
  };

  const closeSfxLibraryModal = () => {
    if (!sfxModalEl) return;
    sfxModalEl.classList.remove("is-open");
    if (activePreviewAudio) { try { activePreviewAudio.pause(); } catch {} }
  };

  const openSfxLibraryModal = () => {
    enforceLimitedExpiration(true);
    if (!sfxModalEl) {
      sfxModalEl = document.createElement("div");
      sfxModalEl.className = "sp-sfx-backdrop";
      sfxModalEl.id = "sp-sfx-library-backdrop";
      sfxModalEl.addEventListener("click", (e) => { if (e.target === sfxModalEl) closeSfxLibraryModal(); });
      document.body.appendChild(sfxModalEl);
    }
    renderSfxLibraryModal();
    requestAnimationFrame(() => sfxModalEl.classList.add("is-open"));
  };

  alertSoundOpenLibraryBtn?.addEventListener("click", openSfxLibraryModal);

  // Monitoramento em tempo real da expiração (26/12 00:01 horário local) mesmo sem recarregar o app
  let lastExpiredState = isLimitedOfferExpired();
  setInterval(() => {
    const nowExpired = isLimitedOfferExpired();
    const cdEl = sfxModalEl?.querySelector("#sp-sfx-countdown-live");
    if (cdEl) cdEl.innerHTML = `<i class="fa-regular fa-clock"></i> ${formatLimitedCountdown()}`;
    if (nowExpired && !lastExpiredState) {
      lastExpiredState = true;
      enforceLimitedExpiration(true);
      if (sfxModalEl?.classList.contains("is-open")) renderSfxLibraryModal();
    }
  }, 1000);

  const syncAlertDesignUI = () => {
    const st = prefs.alertStyle === "floating" ? "floating" : "leaf";
    const custom = getCustomAlertAudio();
    if (alertSoundCustomOpt) {
      alertSoundCustomOpt.hidden = !custom?.dataUrl;
      alertSoundCustomOpt.textContent = custom?.name ? `Personalizado: ${custom.name}` : "Áudio personalizado";
    }
    const eqInfo = getSoundDisplayInfo(prefs.alertSound || "default_new");
    if (alertSoundEquippedName) alertSoundEquippedName.textContent = eqInfo.name;
    if (alertSoundEquippedMeta) alertSoundEquippedMeta.textContent = eqInfo.meta;
    if (alertSoundCustomStatus) {
      if (custom?.dataUrl) {
        alertSoundCustomStatus.hidden = false;
        alertSoundCustomStatus.innerHTML = `<i class="fa-solid fa-music" style="color:#14d3e0;"></i> Áudio salvo: <strong>${String(custom.name || "Personalizado").replace(/</g, "&lt;")}</strong> <button type="button" id="alert-sound-remove-custom" style="margin-left:8px;background:none;border:none;color:#f87171;cursor:pointer;font-size:11.5px;text-decoration:underline;">Remover</button>`;
        alertSoundCustomStatus.querySelector("#alert-sound-remove-custom")?.addEventListener("click", () => {
          setCustomAlertAudio(null);
          prefs.customAlertSoundName = "";
          if (prefs.alertSound === "custom") prefs.alertSound = "default_new";
          saveLocalPrefs();
          syncAlertDesignUI();
          if (sfxModalEl?.classList.contains("is-open")) renderSfxLibraryModal();
          showQuickToast("Áudio personalizado removido. Voltamos para o som padrão.");
        });
      } else {
        alertSoundCustomStatus.hidden = true;
        alertSoundCustomStatus.textContent = "";
      }
    }
    alertStyleBtns.forEach((b) => {
      const act = b.dataset.alertStyle === st;
      b.classList.toggle("is-active", act);
      b.setAttribute("aria-pressed", String(act));
    });
    if (alertSoundSelect) {
      const targetVal = prefs.alertSound || "default_new";
      alertSoundSelect.value = [...alertSoundSelect.options].some((o) => o.value === targetVal && !o.hidden) ? targetVal : "default_new";
    }
    const volPct = Math.round(Math.max(0.1, Math.min(1, Number(prefs.alertSoundVolume ?? 0.9))) * 100);
    if (alertSoundVol) alertSoundVol.value = String(volPct);
    if (alertSoundVolOut) alertSoundVolOut.textContent = `${volPct}%`;
    if (prevLeafEl) prevLeafEl.hidden = st === "floating";
    if (prevFloatEl) prevFloatEl.hidden = st !== "floating";
    if (stageStyleBadge) stageStyleBadge.textContent = st === "floating" ? "Clássico Flutuante" : "Card Leaf";
    const rawMsg = (testTextInput?.value || "").trim().replace(/^[^.]+\.\s*/, "");
    const cleanMsg = rawMsg.replace(/\[[^\]]{1,24}\]/g, "").replace(/\s+/g, " ").trim();
    const sampleMsg = cleanMsg || "Salve na live! Esse novo alerta ficou absurdo!";
    if (prevLeafMsg) prevLeafMsg.textContent = sampleMsg;
    if (prevFloatMsg) prevFloatMsg.textContent = sampleMsg;
  };
  enforceLimitedExpiration(false);

  alertSoundUploadBtn?.addEventListener("click", () => alertSoundUploadInput?.click());
  alertSoundUploadInput?.addEventListener("change", () => {
    const file = alertSoundUploadInput.files?.[0];
    alertSoundUploadInput.value = "";
    if (!file) return;
    if (!file.type.startsWith("audio/") && !/\.(mp3|wav|ogg|m4a)$/i.test(file.name)) {
      showQuickToast("Selecione um arquivo de áudio válido (.mp3, .wav, .ogg ou .m4a).");
      return;
    }
    if (file.size > 1.8 * 1024 * 1024) {
      showQuickToast("O áudio personalizado deve ter no máximo 1,8 MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = String(reader.result || "");
      if (!dataUrl.startsWith("data:")) return;
      setCustomAlertAudio({ name: file.name, type: file.type || "audio/mpeg", dataUrl });
      prefs.alertSound = "custom";
      prefs.customAlertSoundName = file.name;
      saveLocalPrefs();
      syncAlertDesignUI();
      if (sfxModalEl?.classList.contains("is-open")) renderSfxLibraryModal();
      playAlertChimePreview("custom", prefs.alertSoundVolume ?? 0.9);
      showQuickToast(`Áudio "${file.name}" anexado e salvo em Meus áudios e alertas!`);
    };
    reader.readAsDataURL(file);
  });

  let simTimers = [];
  const runAlertSimulation = () => {
    simTimers.forEach(clearTimeout);
    simTimers = [];
    syncAlertDesignUI();
    const st = prefs.alertStyle === "floating" ? "floating" : "leaf";
    const el = st === "floating" ? prevFloatEl : prevLeafEl;
    if (!el) return;
    el.classList.remove("stage-icon", "stage-open");
    void el.offsetWidth;
    playAlertChimePreview(prefs.alertSound || "default_new", prefs.alertSoundVolume ?? 0.9);
    simTimers.push(setTimeout(() => el.classList.add("stage-icon"), 40));
    simTimers.push(setTimeout(() => el.classList.add("stage-open"), 380));
  };

  alertStyleBtns.forEach((btn) => {
    btn.addEventListener("click", () => {
      prefs.alertStyle = btn.dataset.alertStyle === "floating" ? "floating" : "leaf";
      saveLocalPrefs();
      runAlertSimulation();
      if (saveStatus) saveStatus.textContent = "Alterações prontas para salvar.";
    });
  });

  alertSoundSelect?.addEventListener("change", () => {
    prefs.alertSound = alertSoundSelect.value || "streampix";
    saveLocalPrefs();
    playAlertChimePreview(prefs.alertSound, prefs.alertSoundVolume ?? 0.9);
    if (saveStatus) saveStatus.textContent = "Alterações prontas para salvar.";
  });

  alertSoundVol?.addEventListener("input", () => {
    const pct = Number(alertSoundVol.value || 90);
    prefs.alertSoundVolume = Math.round(pct) / 100;
    if (alertSoundVolOut) alertSoundVolOut.textContent = `${pct}%`;
    saveLocalPrefs();
  });

  document.querySelector("#alert-sound-preview-btn")?.addEventListener("click", () => {
    if (prefs.alertSound === "none") {
      showQuickToast("Efeito sonoro está desativado. Escolha um som para ouvir.");
      return;
    }
    playAlertChimePreview(prefs.alertSound || "default_new", prefs.alertSoundVolume ?? 0.9);
  });

  document.querySelector("#alert-simulate-btn")?.addEventListener("click", runAlertSimulation);

  document.querySelector("#alert-open-preview-obs")?.addEventListener("click", () => {
    const h = getCreatorHandle();
    const st = prefs.alertStyle === "floating" ? "floating" : "leaf";
    const snd = prefs.alertSound || "streampix";
    window.open(`${location.origin}/overlay/alerts/${encodeURIComponent(h)}?preview=1&style=${encodeURIComponent(st)}&sound=${encodeURIComponent(snd)}`, "_blank", "noopener,noreferrer");
  });

  const saveLocalPrefs = () => {
    try { localStorage.setItem(VOICE_PREFS_STORAGE_KEY, JSON.stringify(prefs)); } catch {}
  };

  const VOICE_DEFAULT_MODELS = {
    alex: { sample: "Salve na live! Aqui é o Alex, sua voz clássica e natural no StreamPix.", pitch: 0.96, rate: 1.0 },
    clara: { sample: "Oi pessoal! Eu sou a Clara, trazendo alertas leves e expressivos pra sua live!", pitch: 1.15, rate: 1.02 },
    lucas: { sample: "E aí galera! Lucas na área, pronto pra mandar aquele salve animado no PIX!", pitch: 1.06, rate: 1.08 },
    sofia: { sample: "Olá! Sou a Sofia, agradecendo cada apoio com carinho aqui no StreamPix.", pitch: 1.12, rate: 0.96 },
    marina: { sample: "Chegou apoio novo! Aqui é a Marina, voz carismática de estúdio na sua transmissão!", pitch: 1.08, rate: 1.03 },
    bruno: { sample: "Atenção na live! Bruno falando, voz grave e envolvente celebrando sua doação.", pitch: 0.82, rate: 0.95 },
    narrador: { sample: "Em um momento épico da transmissão, um apoiador lendário acaba de enviar um PIX!", pitch: 0.72, rate: 0.90 },
    locutor: { sample: "Atenção galera da live! Acabou de pintar aquele apoio pesado no StreamPix!", pitch: 1.0, rate: 1.14 }
  };
  const voicePreviewBlobCache = new Map();

  const stopAudio = () => {
    try { window.speechSynthesis?.cancel(); } catch {}
    if (currentAudio) {
      try { currentAudio.pause(); } catch {}
      currentAudio = null;
    }
    playingVoiceId = null;
    grid.querySelectorAll(".voice-mini-btn[data-preview-voice]").forEach((b) => {
      b.classList.remove("is-playing");
      b.innerHTML = `<i class="fa-solid fa-play" aria-hidden="true"></i><span>Ouvir</span>`;
    });
  };

  const renderGrid = () => {
    const enabledSet = new Set(prefs.enabledVoices || []);
    if (counterEl) {
      const cnt = enabledSet.size;
      counterEl.textContent = `${cnt} ${cnt === 1 ? "voz ativa" : "vozes ativas"} para doadores`;
    }
    const visible = activeFilter === "all" ? catalog : catalog.filter((v) => v.category === activeFilter);
    grid.innerHTML = visible.map((v) => {
      const isEnabled = enabledSet.has(v.id);
      const isDef = prefs.defaultVoice === v.id;
      const isPlaying = playingVoiceId === v.id;
      const catCls = v.category === "expressive" ? " is-expressive" : v.category === "character" ? " is-character" : "";
      const iconCls = v.category === "character" ? "fa-masks-theater" : v.category === "expressive" ? "fa-sparkles fa-wand-magic-sparkles" : "fa-microphone-lines";
      return `
        <article class="voice-item-card${isDef ? " is-default" : ""}${!isEnabled ? " is-disabled" : ""}" role="listitem" data-voice-card="${v.id}">
          <div class="voice-item-top">
            <span class="voice-item-avatar${catCls}" aria-hidden="true"><i class="fa-solid ${iconCls}"></i></span>
            <div class="voice-item-meta">
              <strong>${v.label}</strong>
              <small>${v.desc}</small>
            </div>
          </div>
          <span class="voice-item-tag${catCls}">${v.categoryLabel || "Clássica"}</span>
          <div class="voice-item-actions">
            <button type="button" class="voice-mini-btn${isPlaying ? " is-playing" : ""}" data-preview-voice="${v.id}">
              <i class="fa-solid ${isPlaying ? "fa-stop" : "fa-play"}" aria-hidden="true"></i>
              <span>${isPlaying ? "Parar" : "Ouvir"}</span>
            </button>
            <button type="button" class="voice-mini-btn${isDef ? " is-default-active" : ""}" data-default-voice="${v.id}" title="Definir ${v.label} como voz padrão">
              <i class="fa-solid fa-star" aria-hidden="true"></i>
              <span>${isDef ? "Padrão" : "Usar"}</span>
            </button>
            <input type="checkbox" class="voice-toggle-check" data-toggle-voice="${v.id}" ${isEnabled ? "checked" : ""} aria-label="Liberar voz ${v.label} para doadores" title="Liberar para doadores">
          </div>
        </article>
      `;
    }).join("");
  };

  grid.addEventListener("click", async (e) => {
    const previewBtn = e.target.closest("[data-preview-voice]");
    if (previewBtn) {
      const vid = previewBtn.dataset.previewVoice;
      if (playingVoiceId === vid) {
        stopAudio();
        return;
      }
      stopAudio();
      playingVoiceId = vid;
      previewBtn.classList.add("is-playing");
      previewBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin" aria-hidden="true"></i><span>Gerando...</span>`;
      const voiceObj = catalog.find((v) => v.id === vid);
      const modelCfg = VOICE_DEFAULT_MODELS[vid] || VOICE_DEFAULT_MODELS.alex;
      const customText = (testTextInput?.value || "").trim();
      const textToSpeak = customText || voiceObj?.sample || modelCfg.sample;
      const cacheKey = `${vid}|${Number(prefs.speed || 1.0)}|${textToSpeak}`;

      const playBlobUrl = async (url) => {
        const audio = new Audio(url);
        currentAudio = audio;
        previewBtn.innerHTML = `<i class="fa-solid fa-stop" aria-hidden="true"></i><span>Parar</span>`;
        audio.addEventListener("ended", stopAudio, { once: true });
        audio.addEventListener("error", stopAudio, { once: true });
        await audio.play();
      };

      const playBrowserFallback = () => {
        if (typeof window.speechSynthesis === "undefined") return false;
        try {
          window.speechSynthesis.cancel();
          const u = new SpeechSynthesisUtterance(textToSpeak);
          u.lang = "pt-BR";
          u.pitch = modelCfg.pitch;
          u.rate = Math.max(0.75, Math.min(1.4, modelCfg.rate * Number(prefs.speed || 1.0)));
          const ptVoices = window.speechSynthesis.getVoices().filter((v) => /^pt/i.test(v.lang));
          if (ptVoices.length) u.voice = ptVoices[0];
          previewBtn.innerHTML = `<i class="fa-solid fa-stop" aria-hidden="true"></i><span>Parar</span>`;
          u.onend = () => { if (playingVoiceId === vid) stopAudio(); };
          u.onerror = () => { if (playingVoiceId === vid) stopAudio(); };
          window.speechSynthesis.speak(u);
          return true;
        } catch {
          return false;
        }
      };

      if (voicePreviewBlobCache.has(cacheKey)) {
        try {
          await playBlobUrl(voicePreviewBlobCache.get(cacheKey));
          return;
        } catch {}
      }

      try {
        const res = await fetch("/api/tts", {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ text: textToSpeak, voice: vid, speed: Number(prefs.speed || 1.0) })
        });
        if (playingVoiceId !== vid) return;
        if (res.ok && (res.headers.get("content-type") || "").includes("audio")) {
          const blob = await res.blob();
          const url = URL.createObjectURL(blob);
          voicePreviewBlobCache.set(cacheKey, url);
          await playBlobUrl(url);
          return;
        }
      } catch {}

      if (playingVoiceId === vid && playBrowserFallback()) {
        return;
      }
      showQuickToast("Não foi possível reproduzir o modelo de voz agora.");
      stopAudio();
      return;
    }

    const defBtn = e.target.closest("[data-default-voice]");
    if (defBtn) {
      const vid = defBtn.dataset.defaultVoice;
      prefs.defaultVoice = vid;
      const set = new Set(prefs.enabledVoices || []);
      set.add(vid);
      prefs.enabledVoices = [...set];
      saveLocalPrefs();
      renderGrid();
      if (saveStatus) saveStatus.textContent = "Alterações prontas para salvar.";
    }
  });

  grid.addEventListener("change", (e) => {
    const toggle = e.target.closest("[data-toggle-voice]");
    if (!toggle) return;
    const vid = toggle.dataset.toggleVoice;
    const set = new Set(prefs.enabledVoices || []);
    if (toggle.checked) {
      set.add(vid);
    } else {
      if (set.size <= 1) {
        toggle.checked = true;
        showQuickToast("Mantenha pelo menos 1 voz ativa para seus apoiadores.");
        return;
      }
      set.delete(vid);
      if (prefs.defaultVoice === vid) prefs.defaultVoice = [...set][0];
    }
    prefs.enabledVoices = [...set];
    saveLocalPrefs();
    renderGrid();
    if (saveStatus) saveStatus.textContent = "Alterações prontas para salvar.";
  });

  filterWrap?.addEventListener("click", (e) => {
    const pill = e.target.closest("[data-voice-filter]");
    if (!pill) return;
    activeFilter = pill.dataset.voiceFilter || "all";
    filterWrap.querySelectorAll(".voice-filter-pill").forEach((p) => {
      const act = p === pill;
      p.classList.toggle("is-active", act);
      p.setAttribute("aria-pressed", String(act));
    });
    renderGrid();
  });

  const syncControlInputs = () => {
    if (speedRange) speedRange.value = String(Number(prefs.speed || 1.0).toFixed(2));
    if (speedOutput) speedOutput.textContent = `${Number(prefs.speed || 1.0).toFixed(2)}x`;
    if (minAmountSelect) minAmountSelect.value = String(prefs.minVoiceCents ?? 100);
    if (testTextInput && prefs.testText) testTextInput.value = prefs.testText;
    syncAlertDesignUI();
  };

  speedRange?.addEventListener("input", () => {
    prefs.speed = Number(speedRange.value || 1.0);
    if (speedOutput) speedOutput.textContent = `${prefs.speed.toFixed(2)}x`;
    saveLocalPrefs();
  });

  minAmountSelect?.addEventListener("change", () => {
    prefs.minVoiceCents = Number(minAmountSelect.value || 100);
    saveLocalPrefs();
  });

  testTextInput?.addEventListener("input", () => {
    prefs.testText = testTextInput.value;
    saveLocalPrefs();
    syncAlertDesignUI();
  });

  saveBtn?.addEventListener("click", async () => {
    const tok = getAuthToken();
    saveLocalPrefs();
    if (!tok) {
      if (saveStatus) saveStatus.textContent = "Salvo localmente. Entre na conta para sincronizar com sua página.";
      showQuickToast("Preferências de voz salvas!");
      return;
    }
    const orig = saveBtn.innerHTML;
    saveBtn.disabled = true;
    saveBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Salvando...</span>`;
    try {
      const res = await fetch("/api/widgets", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
        body: JSON.stringify({
          widgetType: "alert",
          name: "alerts-voice-prefs",
          config: prefs
        })
      });
      if (res.ok) {
        if (saveStatus) saveStatus.textContent = "Visual, som e vozes sincronizados com sua página /@handle e OBS!";
        try {
          const bc = new BroadcastChannel("streampix-alerts-sync");
          bc.postMessage({ type: "alert-style-updated", config: prefs });
          bc.close();
        } catch {}
        showQuickToast("Visual do alerta, som e vozes IA salvos no OBS!");
      }
    } catch {}
    saveBtn.disabled = false;
    saveBtn.innerHTML = orig;
  });

  testObsBtn?.addEventListener("click", async () => {
    const tok = getAuthToken();
    if (!tok) {
      window.StreamPixAuth?.open("login");
      return;
    }
    const orig = testObsBtn.innerHTML;
    testObsBtn.disabled = true;
    testObsBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i><span>Enviando...</span>`;
    try {
      const msg = (testTextInput?.value || "").trim() || "Salve na live! Alerta com voz de IA ativo no StreamPix.";
      const res = await fetch("/api/alerts/test", {
        method: "POST",
        headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
        body: JSON.stringify({
          senderName: "Apoiador",
          value: Math.max(1, Math.round((prefs.minVoiceCents || 1000) / 100)),
          messageText: msg,
          voiceId: prefs.defaultVoice || "alex"
        })
      });
      if (res.ok) {
        try {
          const bc = new BroadcastChannel("streampix-alerts-sync");
          bc.postMessage({ type: "new-alert", handle: getCreatorHandle() });
          bc.close();
        } catch {}
        showQuickToast(`Alerta de teste enviado com a voz ${catalog.find((v) => v.id === prefs.defaultVoice)?.label || "selecionada"}!`);
        syncAlertsFromServer();
      }
    } catch {}
    testObsBtn.disabled = false;
    testObsBtn.innerHTML = orig;
  });

  window.StreamPixGetVoicePrefs = () => ({ ...prefs });
  window.StreamPixHydrateVoicePrefs = (serverCfg) => {
    if (!serverCfg || typeof serverCfg !== "object") return;
    prefs = { ...prefs, ...serverCfg };
    saveLocalPrefs();
    syncControlInputs();
    renderGrid();
  };

  syncControlInputs();
  renderGrid();

  // Carrega catálogo atualizado do servidor
  fetch("/api/voices")
    .then((r) => (r.ok ? r.json() : null))
    .then((d) => {
      if (d?.ok && Array.isArray(d.voices) && d.voices.length) {
        catalog = d.voices;
        renderGrid();
      }
    })
    .catch(() => {});
}

function initTopbarSidebarToggle() {
  const topBtn = document.querySelector("#topbar-sidebar-toggle");
  const edgeBtn = document.querySelector("#sidebar-edge-toggle");
  if (!edgeBtn) return;

  const sync = () => {
    const collapsed = document.body.classList.contains("sidebar-collapsed");
    const label = collapsed ? "Expandir barra lateral" : "Recolher barra lateral";
    edgeBtn.setAttribute("aria-expanded", String(!collapsed));
    edgeBtn.setAttribute("aria-label", label);
    edgeBtn.title = label;
    if (topBtn) {
      topBtn.setAttribute("aria-expanded", String(!collapsed));
      topBtn.setAttribute("aria-label", label);
      topBtn.title = label;
    }
  };

  if (topBtn) {
    topBtn.addEventListener("click", () => {
      edgeBtn.click();
      sync();
    });
  }

  const observer = new MutationObserver(sync);
  observer.observe(document.body, { attributes: true, attributeFilter: ["class"] });
  sync();
}

function initSidebarBalanceActions() {
  const depositBtn = document.querySelector("#sidebar-quick-deposit");
  const withdrawBtn = document.querySelector("#sidebar-quick-withdraw");
  depositBtn?.addEventListener("click", () => {
    document.querySelector("#header-pix-deposit")?.click();
  });
  withdrawBtn?.addEventListener("click", openWithdrawDirect);
  document.querySelector("#nav-withdraw")?.addEventListener("click", autoSelectPixWithdraw);

  document.querySelector("#widget-create-button")?.addEventListener("click", () => {
    setTimeout(() => {
      const qrOpt = document.querySelector('.widget-type-option[data-widget-type="qrcode"]');
      const advBtn = document.querySelector("#widget-advance-button");
      if (qrOpt && !qrOpt.closest("[hidden]")) {
        qrOpt.click();
        setTimeout(() => {
          if (advBtn && !advBtn.hidden) advBtn.click();
          setTimeout(renderLiveQrPreviewSvg, 40);
        }, 25);
      }
    }, 25);
  });
}

function initCreatorLinkBar() {
  const handleEl = document.querySelector("#studio-creator-handle");
  const urlWrap = document.querySelector("#studio-creator-url-text");
  const copyBtn = document.querySelector("#studio-copy-link");
  const openPageBtn = document.querySelector("#studio-open-donate-page");
  const qrBtn = document.querySelector("#studio-open-qr-widget");
  const testPixBtn = document.querySelector("#studio-test-pix");
  if (!handleEl) return;

  const syncHandle = (user = readSession()) => {
    const handle = getCreatorHandle(user);
    if (urlWrap) {
      urlWrap.innerHTML = `${location.host}/<span id="studio-creator-handle">@${handle}</span>`;
    } else {
      handleEl.textContent = `@${handle}`;
    }
    renderLiveQrPreviewSvg();
  };

  syncHandle();
  window.addEventListener("streampix:auth-change", (e) => {
    syncHandle(e.detail || null);
    syncAlertsFromServer();
    hydrateWidgetsFromServer();
  });

  copyBtn?.addEventListener("click", async () => {
    const url = buildDonateUrl();
    try { await navigator.clipboard.writeText(url); } catch {}
    const orig = copyBtn.innerHTML;
    copyBtn.classList.add("is-copied");
    copyBtn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i><span>Link copiado!</span>';
    clearTimeout(copyBtn._timer);
    copyBtn._timer = setTimeout(() => {
      copyBtn.classList.remove("is-copied");
      copyBtn.innerHTML = orig;
    }, 2000);
  });

  openPageBtn?.addEventListener("click", () => {
    window.open(buildDonateUrl(), "_blank", "noopener,noreferrer");
  });

  qrBtn?.addEventListener("click", openQrCodeWidgetDirect);
  testPixBtn?.addEventListener("click", () => {
    document.querySelector("#header-pix-deposit")?.click();
  });
}

function initContextualChips() {
  const bar = document.querySelector("#studio-chips-bar");
  const prevBtn = document.querySelector("#studio-chips-prev");
  const nextBtn = document.querySelector("#studio-chips-next");
  const moreBtn = document.querySelector("#studio-chips-more-btn");
  const moreMenu = document.querySelector("#studio-chips-more-menu");
  if (!bar) return;

  const chips = [
    { id: "overview", label: "Visão Geral", icon: "fa-house", action: () => document.querySelector("#nav-home")?.click() },
    { id: "deposit", label: "Depositar PIX", icon: "fa-bolt", action: () => document.querySelector("#header-pix-deposit")?.click() },
    { id: "alerts", label: "Alertas", icon: "fa-bell", action: () => document.querySelector("#nav-alerts")?.click() },
    { id: "widgets", label: "Widgets OBS", icon: "fa-qrcode", action: () => document.querySelector("#nav-widgets")?.click() },
    { id: "statement", label: "Extrato", icon: "fa-receipt", action: () => document.querySelector("#nav-statement")?.click() },
    { id: "withdraw", label: "Sacar PIX", icon: "fa-money-bill-transfer", action: openWithdrawDirect },
    { id: "messages", label: "Mensagens", icon: "fa-comment-dots", action: () => document.querySelector("#nav-incentive-messages")?.click() },
    { id: "profile", label: "Meu Perfil", icon: "fa-circle-user", action: () => document.querySelector("#nav-profile-settings")?.click() },
    { id: "ad", label: "Anúncio Dinâmico", icon: "fa-clapperboard", action: openDynamicAdWidgetDirect },
    { id: "ai", label: "StreamPix IA", icon: "fa-wand-magic-sparkles", action: () => document.querySelector("#nav-ai-assistant")?.click() }
  ];

  let activeId = "overview";
  let page = 0;

  const getPageSize = () => (window.innerWidth <= 1040 ? 4 : 5);
  const getTotalPages = () => Math.max(1, Math.ceil(chips.length / getPageSize()));

  const closeMoreMenu = () => {
    if (!moreMenu || !moreBtn) return;
    moreMenu.hidden = true;
    moreBtn.setAttribute("aria-expanded", "false");
  };

  const renderMoreMenu = () => {
    if (!moreMenu) return;
    moreMenu.innerHTML = "";
    const header = document.createElement("div");
    header.className = "sp-dropdown-heading";
    header.textContent = "Todas as opções";
    moreMenu.appendChild(header);

    chips.forEach((chip) => {
      const item = document.createElement("button");
      item.type = "button";
      item.className = `sp-dropdown-item${chip.id === activeId ? " is-active" : ""}`;
      item.setAttribute("role", "menuitem");
      item.innerHTML = `<i class="fa-solid ${chip.icon}" aria-hidden="true"></i><span>${chip.label}</span>`;
      item.addEventListener("click", () => {
        closeMoreMenu();
        chip.action();
      });
      moreMenu.appendChild(item);
    });

    const divider = document.createElement("div");
    divider.className = "sp-dropdown-divider";
    moreMenu.appendChild(divider);

    const openPageItem = document.createElement("button");
    openPageItem.type = "button";
    openPageItem.className = "sp-dropdown-item";
    openPageItem.setAttribute("role", "menuitem");
    openPageItem.innerHTML = '<i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i><span>Abrir página /@canal</span>';
    openPageItem.addEventListener("click", () => {
      closeMoreMenu();
      window.open(buildDonateUrl(), "_blank", "noopener,noreferrer");
    });
    moreMenu.appendChild(openPageItem);
  };

  const renderPage = () => {
    const pageSize = getPageSize();
    const totalPages = getTotalPages();
    if (page >= totalPages) page = totalPages - 1;
    if (page < 0) page = 0;
    const start = page * pageSize;
    const visibleChips = chips.slice(start, start + pageSize);

    bar.replaceChildren(...visibleChips.map((chip) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `studio-chip${chip.id === activeId ? " is-active" : ""}`;
      btn.dataset.studioChip = chip.id;
      btn.innerHTML = `<i class="fa-solid ${chip.icon}" aria-hidden="true"></i><span>${chip.label}</span>`;
      btn.addEventListener("click", chip.action);
      return btn;
    }));

    if (prevBtn) {
      prevBtn.hidden = page === 0;
      prevBtn.disabled = page === 0;
    }
    if (nextBtn) {
      const hasNext = page < totalPages - 1;
      nextBtn.hidden = !hasNext;
      nextBtn.disabled = !hasNext;
      nextBtn.setAttribute("title", hasNext ? `Ver mais opções (${chips.length - (start + visibleChips.length)})` : "Fim das opções");
    }
    renderMoreMenu();
  };

  prevBtn?.addEventListener("click", () => {
    if (page > 0) {
      page -= 1;
      renderPage();
    }
  });

  nextBtn?.addEventListener("click", () => {
    const totalPages = getTotalPages();
    page = page < totalPages - 1 ? page + 1 : 0;
    renderPage();
  });

  moreBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!moreMenu) return;
    const willOpen = moreMenu.hidden;
    document.querySelectorAll(".sp-dropdown-menu:not([hidden])").forEach((m) => {
      m.hidden = true;
      const b = document.querySelector(`[aria-controls="${m.id}"]`);
      b?.setAttribute("aria-expanded", "false");
    });
    moreMenu.hidden = !willOpen;
    moreBtn.setAttribute("aria-expanded", String(willOpen));
  });

  const syncActiveChip = () => {
    const title = (document.querySelector("#section-title")?.textContent || "").trim().toLowerCase();
    const map = [
      ["visão geral", "overview"],
      ["alertas", "alerts"],
      ["mensagens", "messages"],
      ["sacar", "withdraw"],
      ["extrato", "statement"],
      ["anúncio dinâmico", "ad"],
      ["widget", "widgets"],
      ["qr code", "widgets"],
      ["perfil", "profile"]
    ];
    activeId = map.find(([key]) => title.includes(key))?.[1] || "";
    const activeIdx = chips.findIndex((c) => c.id === activeId);
    if (activeIdx >= 0) {
      const targetPage = Math.floor(activeIdx / getPageSize());
      if (targetPage !== page) page = targetPage;
    }
    renderPage();
  };

  window.addEventListener("resize", renderPage);
  const titleNode = document.querySelector("#section-title");
  if (titleNode) {
    new MutationObserver(syncActiveChip).observe(titleNode, { childList: true, characterData: true, subtree: true });
  }
  syncActiveChip();
}

function initCompactOptionMenus() {
  // 1. Sidebar "Mais opções >" collapsible drawer
  const moreToggle = document.querySelector("#nav-more-toggle");
  const moreDrawer = document.querySelector("#submenu-more");
  const setMoreOpen = (open) => {
    if (!moreToggle || !moreDrawer) return;
    moreToggle.setAttribute("aria-expanded", String(open));
    moreDrawer.classList.toggle("is-open", open);
    moreDrawer.setAttribute("aria-hidden", String(!open));
  };
  moreToggle?.addEventListener("click", () => {
    const expanded = moreToggle.getAttribute("aria-expanded") === "true";
    setMoreOpen(!expanded);
  });
  document.querySelector("#nav-quick-donate-page")?.addEventListener("click", () => {
    window.open(buildDonateUrl(), "_blank", "noopener,noreferrer");
  });
  document.querySelector("#nav-quick-dynamic-ad")?.addEventListener("click", openDynamicAdWidgetDirect);

  // Auto-open "Mais opções" drawer when an item inside becomes active
  const sideNav = document.querySelector("#side-navigation");
  if (sideNav && moreDrawer) {
    new MutationObserver(() => {
      if (moreDrawer.querySelector('[aria-current="page"]')) setMoreOpen(true);
    }).observe(sideNav, { attributes: true, subtree: true, attributeFilter: ["aria-current"] });
  }

  // 2. Creator bar "Mais ações" dropdown
  const creatorMoreBtn = document.querySelector("#studio-creator-more-btn");
  const creatorMoreMenu = document.querySelector("#studio-creator-more-menu");
  const closeAllDropdowns = () => {
    document.querySelectorAll(".sp-dropdown-menu:not([hidden])").forEach((menu) => {
      menu.hidden = true;
      const ctrl = document.querySelector(`[aria-controls="${menu.id}"]`);
      ctrl?.setAttribute("aria-expanded", "false");
    });
  };

  creatorMoreBtn?.addEventListener("click", (e) => {
    e.stopPropagation();
    if (!creatorMoreMenu) return;
    const willOpen = creatorMoreMenu.hidden;
    closeAllDropdowns();
    creatorMoreMenu.hidden = !willOpen;
    creatorMoreBtn.setAttribute("aria-expanded", String(willOpen));
  });

  creatorMoreMenu?.addEventListener("click", (e) => {
    const item = e.target.closest(".sp-dropdown-item");
    if (!item) return;
    closeAllDropdowns();
    if (item.id === "studio-open-alerts-obs") document.querySelector("#nav-alerts")?.click();
    else if (item.id === "studio-open-ad-widget") openDynamicAdWidgetDirect();
    else if (item.id === "studio-quick-withdraw-menu") openWithdrawDirect();
  });

  document.addEventListener("click", (e) => {
    if (!e.target.closest(".sp-dropdown-wrap")) closeAllDropdowns();
  });
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") closeAllDropdowns();
  });
}

function initDatePresets() {
  const buttons = [...document.querySelectorAll(".date-preset-btn[data-range-days]")];
  if (!buttons.length) return;

  buttons.forEach((btn) => {
    btn.addEventListener("click", () => {
      const days = Number(btn.dataset.rangeDays || 30);
      buttons.forEach((b) => {
        const active = b === btn;
        b.classList.toggle("is-active", active);
        b.setAttribute("aria-pressed", String(active));
      });
      window.StreamPixSetDateRangeDays?.(days);
    });
  });

  document.querySelector("#calendar-days")?.addEventListener("click", () => {
    setTimeout(() => {
      const label = (document.querySelector("#date-range-label")?.textContent || "").trim();
      buttons.forEach((b) => {
        const d = Number(b.dataset.rangeDays);
        const match = label === `Últimos ${d} dias`;
        b.classList.toggle("is-active", match);
        b.setAttribute("aria-pressed", String(match));
      });
    }, 30);
  });
}

function initOmnibox() {
  const input = document.querySelector("#topbar-omnibox-input");
  const results = document.querySelector("#topbar-omnibox-results");
  if (!input || !results) return;

  const getCommands = () => {
    const base = [
      { title: "Depositar via PIX", desc: "Gerar QR Code PIX com crédito líquido na conta", tag: "PIX", icon: "fa-qrcode", keywords: "pix deposito pagar qr code saldo recarga", run: () => document.querySelector("#header-pix-deposit")?.click() },
      { title: "Abrir minha página de apoio", desc: "Ver a tela pública /@handle que seus doadores acessam", tag: "Link", icon: "fa-arrow-up-right-from-square", keywords: "link pagina doar apoio publico criador", run: () => window.open(buildDonateUrl(), "_blank", "noopener,noreferrer") },
      { title: "Abrir QR Code OBS (sem fundo)", desc: "Tela transparente em tempo real para o OBS", tag: "OBS", icon: "fa-qrcode", keywords: "obs overlay qr code transparente flutuando", run: () => window.open(buildObsQrUrl(), "_blank", "noopener,noreferrer") },
      { title: "Abrir Notificador de Alertas OBS", desc: "Tela invisível que exibe e lê apoios com voz", tag: "OBS", icon: "fa-bell", keywords: "obs overlay alertas voz popup notificador", run: () => window.open(buildObsAlertsUrl(), "_blank", "noopener,noreferrer") },
      { title: "Visão Geral", desc: "Resumo de valor recebido, depósitos PIX e gráfico", tag: "Painel", icon: "fa-house", keywords: "home inicio resumo dashboard analytics", run: () => document.querySelector("#nav-home")?.click() },
      { title: "Sacar via PIX", desc: "Transferir saldo disponível para sua chave PIX", tag: "Carteira", icon: "fa-money-bill-transfer", keywords: "saque sacar retirar banco transferencia pix", run: openWithdrawDirect },
      { title: "Extrato financeiro", desc: "Histórico de depósitos e apoios recebidos", tag: "Carteira", icon: "fa-receipt", keywords: "extrato historico transacoes recibo", run: () => document.querySelector("#nav-statement")?.click() },
      { title: "Alertas ao vivo", desc: "Fila de alertas, leitura por voz e filtro de spam", tag: "Live", icon: "fa-bell", keywords: "alertas audio voz tts fila spam obs", run: () => document.querySelector("#nav-alerts")?.click() },
      { title: "Mensagens da comunidade", desc: "Apoios e mensagens enviadas durante a live", tag: "Live", icon: "fa-comment-dots", keywords: "mensagens donates doacoes", run: () => document.querySelector("#nav-incentive-messages")?.click() },
      { title: "Widget QR Code OBS", desc: "Personalizar card clássico e animação para live", tag: "OBS", icon: "fa-sliders", keywords: "widgets overlay obs qr code classico", run: openQrCodeWidgetDirect },
      { title: "Meu Perfil & Redes", desc: "Editar nome, biografia e vincular canais", tag: "Conta", icon: "fa-circle-user", keywords: "perfil bio youtube twitch kick tiktok kwai", run: () => document.querySelector("#nav-profile-settings")?.click() },
      { title: "Abrir StreamPix IA", desc: "Conversar com a assistente inteligente", tag: "IA", icon: "fa-wand-magic-sparkles", keywords: "ia chat assistente ajuda suporte roteiro", run: () => document.querySelector("#desktop-search-open")?.click() },
      { title: "Verificação Anti-Bot (CAPTCHA)", desc: "Testar StreamPix Shield com banco fotográfico open-source", tag: "Shield", icon: "fa-shield-halved", keywords: "captcha shield antibot seguranca imagens verificar", run: () => window.StreamPixBotShield?.openInvestigator({ forceSuspect: true }) },
      { title: "Alternar Tema Claro / Escuro", desc: "Mudar aparência entre Dark e Light", tag: "Visual", icon: "fa-circle-half-stroke", keywords: "tema dark light claro escuro", run: () => document.querySelector("#theme-toggle")?.click() }
    ];
    if (isCeo()) {
      base.unshift({
        title: "Painel Executivo CEO",
        desc: "Controle geral, métricas financeiras, moderação e IA CEO",
        tag: "CEO",
        icon: "fa-crown",
        keywords: "ceo admin dono controle moderacao plugins",
        run: () => window.StreamPixAdmin?.setMode(true)
      });
    }
    return base;
  };

  let highlightedIndex = 0;
  let currentItems = [];

  const askAi = (query) => {
    const deskInput = document.querySelector("#desktop-search-input");
    const deskForm = document.querySelector("#desktop-search");
    if (deskInput && deskForm) {
      deskInput.value = query;
      deskInput.dispatchEvent(new Event("input", { bubbles: true }));
      deskForm.requestSubmit();
    } else {
      document.querySelector("#desktop-search-open")?.click();
    }
  };

  const close = () => {
    results.hidden = true;
    input.setAttribute("aria-expanded", "false");
  };

  const render = () => {
    const q = input.value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
    const cmds = getCommands();
    currentItems = q
      ? cmds.filter((c) => {
          const hay = `${c.title} ${c.desc} ${c.tag} ${c.keywords}`.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");
          return hay.includes(q);
        })
      : cmds.slice(0, 7);

    if (q) {
      currentItems.push({
        title: `Perguntar à StreamPix IA: "${input.value.trim()}"`,
        desc: "Abrir assistente com esta pergunta",
        tag: "IA",
        icon: "fa-wand-magic-sparkles",
        run: () => askAi(input.value.trim())
      });
    }

    highlightedIndex = 0;
    results.replaceChildren(...currentItems.map((item, idx) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = `omnibox-item${idx === 0 ? " is-highlighted" : ""}`;
      btn.innerHTML = `
        <span class="omnibox-item-icon"><i class="fa-solid ${item.icon}" aria-hidden="true"></i></span>
        <span class="omnibox-item-copy"><strong>${item.title}</strong><small>${item.desc}</small></span>
        <span class="omnibox-item-tag">${item.tag}</span>
      `;
      btn.addEventListener("mousedown", (e) => {
        e.preventDefault();
        item.run();
        input.value = "";
        close();
      });
      return btn;
    }));

    results.hidden = false;
    input.setAttribute("aria-expanded", "true");
  };

  const updateHighlight = () => {
    results.querySelectorAll(".omnibox-item").forEach((el, idx) => {
      el.classList.toggle("is-highlighted", idx === highlightedIndex);
    });
  };

  input.addEventListener("focus", render);
  input.addEventListener("input", render);
  input.addEventListener("blur", () => setTimeout(close, 140));
  input.addEventListener("keydown", (e) => {
    if (results.hidden && (e.key === "ArrowDown" || e.key === "Enter")) { render(); return; }
    if (e.key === "ArrowDown") { e.preventDefault(); highlightedIndex = (highlightedIndex + 1) % Math.max(1, currentItems.length); updateHighlight(); }
    else if (e.key === "ArrowUp") { e.preventDefault(); highlightedIndex = (highlightedIndex - 1 + currentItems.length) % Math.max(1, currentItems.length); updateHighlight(); }
    else if (e.key === "Enter") {
      e.preventDefault();
      const chosen = currentItems[highlightedIndex];
      if (chosen) { chosen.run(); input.value = ""; close(); input.blur(); }
    } else if (e.key === "Escape") { close(); input.blur(); }
  });

  document.addEventListener("keydown", (e) => {
    const tag = (document.activeElement?.tagName || "").toLowerCase();
    const typing = tag === "input" || tag === "textarea" || document.activeElement?.isContentEditable;
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
      e.preventDefault();
      input.focus();
      input.select();
    } else if (e.key === "/" && !typing && !document.querySelector("#sp-auth-overlay.is-open")) {
      e.preventDefault();
      input.focus();
    }
  });
}

function initEmptyStateActions() {
  document.addEventListener("click", (event) => {
    const btn = event.target.closest("[data-studio-action]");
    if (!btn) return;
    const action = btn.dataset.studioAction;
    if (action === "copy-link") {
      document.querySelector("#studio-copy-link")?.click();
      const orig = btn.innerHTML;
      btn.classList.add("is-copied");
      btn.innerHTML = '<i class="fa-solid fa-check" aria-hidden="true"></i><span>Link copiado!</span>';
      clearTimeout(btn._copyTimer);
      btn._copyTimer = setTimeout(() => {
        btn.classList.remove("is-copied");
        btn.innerHTML = orig;
      }, 1800);
    } else if (action === "open-pix") {
      document.querySelector("#header-pix-deposit")?.click();
    } else if (action === "open-widgets") {
      openQrCodeWidgetDirect();
    }
  });
}

function initProfileServerSync() {
  document.querySelector("#profile-edit-form")?.addEventListener("submit", async () => {
    const tok = getAuthToken();
    if (!tok) return;
    const name = document.querySelector("#profile-edit-name")?.value.trim();
    const handle = document.querySelector("#profile-edit-handle")?.value.trim();
    try {
      const res = await fetch("/api/profile/me", {
        method: "PUT",
        headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
        body: JSON.stringify({ ...(name ? { name } : {}), ...(handle ? { handle } : {}) })
      });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.user) {
        window.StreamPixAuth?.refreshSession();
      }
    } catch {}
  });
  document.querySelector("#profile-bio-form")?.addEventListener("submit", async () => {
    const tok = getAuthToken();
    if (!tok) return;
    const bio = document.querySelector("#profile-bio-input")?.value.trim();
    try {
      await fetch("/api/profile/me", {
        method: "PUT",
        headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
        body: JSON.stringify({ bio })
      });
    } catch {}
  });
}

async function syncAlertsFromServer() {
  const tok = getAuthToken();
  if (!tok) return;
  try {
    const res = await fetch("/api/alerts/me", { headers: { authorization: `Bearer ${tok}` } });
    if (!res.ok) return;
    const data = await res.json().catch(() => null);
    if (!data?.ok || !Array.isArray(data.items)) return;

    const nonSpam = data.items.filter((i) => !i.isSpam);
    window.__STREAMPIX_ALERTS_CACHE__ = nonSpam;
    const msgCard = document.querySelector('.metric-card[data-metric="messages"] .metric-value');
    if (msgCard) msgCard.textContent = String(nonSpam.length);

    const escHtml = (v) => String(v ?? "").replace(/[&<>"']/g, (m) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[m]));

    const alertsList = document.querySelector("#alerts-main-list");
    if (alertsList && nonSpam.length > 0) {
      alertsList.innerHTML = nonSpam.slice(0, 30).map((item, idx) => {
        const isTest = item.paymentMethod === "test";
        const isSpxPay = item.paymentMethod === "streampix_pay";
        const grossCents = Number(item.amountCents || 0);
        const feeCents = isTest || isSpxPay ? 0 : Math.round(grossCents * (grossCents >= 10000 ? 0.0104 : 0.0119));
        const netCents = Math.max(0, grossCents - feeCents);
        const methodLabel = isSpxPay ? "StreamPix Pay · Taxa 0%" : isTest ? "Teste OBS" : "PIX Mercado Pago";
        const dt = item.createdAt ? new Date(item.createdAt) : null;
        const dateLabel = dt && !Number.isNaN(dt.getTime())
          ? dt.toLocaleString("pt-BR", { day: "2-digit", month: "2-digit", year: "numeric", hour: "2-digit", minute: "2-digit" })
          : "Recente";
        const voiceLabel = item.voiceId ? String(item.voiceId) : "Padrão";
        const refLabel = item.id ? String(item.id).slice(0, 14).toUpperCase() : `ALT-${idx + 1}`;
        return `
          <article class="live-alert-row is-detailed" data-alert-idx="${idx}">
            <div class="live-alert-top">
              <div class="live-alert-ident">
                <strong style="font-size:14.5px;">${escHtml(item.senderName || "Apoiador")}</strong>
                <span class="live-alert-amount">${formatBRL(grossCents)}</span>
                <span class="live-alert-badge">${escHtml(methodLabel)}</span>
              </div>
              ${!isTest ? `<button type="button" class="live-alert-receipt-btn" data-open-alert-receipt="${idx}"><i class="fa-solid fa-file-invoice-dollar"></i> Comprovante</button>` : ""}
            </div>
            ${item.messageText ? `<p class="live-alert-msg-box">${escHtml(item.messageText)}</p>` : ""}
            <div class="live-alert-meta-pills">
              <span><i class="fa-regular fa-clock"></i> ${escHtml(dateLabel)}</span>
              ${!isTest ? `<span><i class="fa-solid fa-wallet" style="color:#34d399;"></i> Líquido: <strong>${formatBRL(netCents)}</strong> (Taxa: ${formatBRL(feeCents)})</span>` : `<span><i class="fa-solid fa-flask"></i> Simulação sem movimentação financeira</span>`}
              <span><i class="fa-solid fa-microphone-lines"></i> Voz: ${escHtml(voiceLabel)}</span>
              <span><i class="fa-solid fa-hashtag"></i> ${escHtml(refLabel)}</span>
            </div>
          </article>
        `;
      }).join("");

      alertsList.querySelectorAll("[data-open-alert-receipt]").forEach((btn) => {
        btn.addEventListener("click", () => {
          const idx = Number(btn.getAttribute("data-open-alert-receipt"));
          const item = nonSpam[idx];
          if (!item || !window.StreamPixReceipt?.open) return;
          const isSpxPay = item.paymentMethod === "streampix_pay";
          const grossCents = Number(item.amountCents || 0);
          const feeCents = isSpxPay ? 0 : Math.round(grossCents * (grossCents >= 10000 ? 0.0104 : 0.0119));
          const netCents = Math.max(0, grossCents - feeCents);
          const curUser = readSession();
          window.StreamPixReceipt.open({
            kind: "donation",
            status: "paid",
            ref: item.id || `DON-${idx + 1}`,
            receiptCode: `SPX-DON-${String(item.id || idx + 1).slice(-6).toUpperCase()}`,
            senderName: item.senderName || "Apoiador",
            userName: curUser?.name || "Criador StreamPix",
            userHandle: getCreatorHandle(curUser),
            paymentMethod: isSpxPay ? "StreamPix Pay (Taxa 0%)" : "PIX (Mercado Pago)",
            grossCents,
            feeCents,
            netCents,
            amountCents: netCents,
            messageText: item.messageText || "",
            createdAt: item.createdAt,
            paidAt: item.createdAt
          });
        });
      });
    }

    // Re-sincroniza os KPIs da Visão Geral incluindo as donates recebidas
    syncOverviewFromLedger();
  } catch {}
}

function syncOverviewFromLedger() {
  let ledger = [];
  try {
    const parsed = JSON.parse(localStorage.getItem(LEDGER_KEY) || "[]");
    if (Array.isArray(parsed)) ledger = parsed;
  } catch {}

  const ledgerReceived = ledger.filter((i) => i && i.direction !== "donate_sent" && i.direction !== "withdraw" && i.paymentMethod !== "pix_withdraw");
  const realAlerts = (Array.isArray(window.__STREAMPIX_ALERTS_CACHE__) ? window.__STREAMPIX_ALERTS_CACHE__ : [])
    .filter((a) => a && !a.isSpam && a.paymentMethod !== "test" && Number(a.amountCents || 0) > 0);

  // Combina ledger + donates reais sem duplicar (se o ledger local estiver vazio, usa os alertas reais do servidor)
  const receivedEntries = ledgerReceived.length > 0
    ? ledgerReceived
    : realAlerts.map((a) => {
        const isSpxPay = a.paymentMethod === "streampix_pay";
        const grossCents = Number(a.amountCents || 0);
        const feeCents = isSpxPay ? 0 : Math.round(grossCents * (grossCents >= 10000 ? 0.0104 : 0.0119));
        return {
          ref: a.senderName || a.id || "Donate StreamPix",
          grossCents,
          feeCents,
          netCents: Math.max(0, grossCents - feeCents),
          creditedAt: a.createdAt || new Date().toISOString(),
          paymentMethod: a.paymentMethod
        };
      });

  const totalNetCents = receivedEntries.reduce((sum, item) => sum + Number(item?.netCents ?? item?.grossCents ?? 0), 0);
  const totalGrossCents = receivedEntries.reduce((sum, item) => sum + Number(item?.grossCents ?? item?.netCents ?? 0), 0);
  const count = receivedEntries.length;
  const avgCents = count > 0 ? Math.round(totalGrossCents / count) : 0;

  // Mapa diário para o gráfico da Visão Geral
  const dailyMap = {};
  receivedEntries.forEach((item) => {
    const dt = item.creditedAt || item.createdAt ? new Date(item.creditedAt || item.createdAt) : new Date();
    if (Number.isNaN(dt.getTime())) return;
    const key = [dt.getFullYear(), String(dt.getMonth() + 1).padStart(2, "0"), String(dt.getDate()).padStart(2, "0")].join("-");
    if (!dailyMap[key]) dailyMap[key] = { receivedCents: 0, deposits: 0, messages: 0 };
    dailyMap[key].receivedCents += Number(item?.netCents ?? item?.grossCents ?? 0);
    dailyMap[key].deposits += 1;
  });
  (Array.isArray(window.__STREAMPIX_ALERTS_CACHE__) ? window.__STREAMPIX_ALERTS_CACHE__ : []).forEach((a) => {
    const dt = a?.createdAt ? new Date(a.createdAt) : new Date();
    if (Number.isNaN(dt.getTime())) return;
    const key = [dt.getFullYear(), String(dt.getMonth() + 1).padStart(2, "0"), String(dt.getDate()).padStart(2, "0")].join("-");
    if (!dailyMap[key]) dailyMap[key] = { receivedCents: 0, deposits: 0, messages: 0 };
    dailyMap[key].messages += 1;
  });
  window.__STREAMPIX_DAILY_METRICS__ = dailyMap;
  window.dispatchEvent(new CustomEvent("streampix:overview-metrics-updated"));

  const receivedCard = document.querySelector('.metric-card[data-metric="received"] .metric-value');
  if (receivedCard) receivedCard.textContent = formatBRL(totalNetCents);

  const countCard = document.querySelector("#kpi-pix-count");
  if (countCard) countCard.textContent = String(count);

  const avgCard = document.querySelector("#kpi-pix-avg");
  if (avgCard) avgCard.textContent = formatBRL(avgCents);

  const recentBox = document.querySelector("#recent-pix-deposits");
  if (recentBox) {
    if (!count) {
      recentBox.innerHTML = `
        <div class="empty-state">
          <span class="empty-icon"><i class="fa-brands fa-pix" aria-hidden="true"></i></span>
          <p>Nenhum depósito PIX confirmado ainda.</p>
          <button class="studio-btn is-primary" type="button" data-studio-action="open-pix" style="margin-top:6px;">
            <i class="fa-brands fa-pix" aria-hidden="true"></i><span>Fazer primeiro depósito</span>
          </button>
        </div>
      `;
    } else {
      recentBox.innerHTML = `<div class="recent-pix-list">${receivedEntries.slice(0, 4).map((item) => {
        const dt = item.creditedAt ? new Date(item.creditedAt) : new Date();
        const dateText = `${dt.toLocaleDateString("pt-BR")} · ${dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })}`;
        return `
          <div class="recent-pix-row">
            <span class="recent-pix-icon"><i class="fa-brands fa-pix" aria-hidden="true"></i></span>
            <div class="recent-pix-info">
              <strong>${item.ref || "PIX StreamPix"}</strong>
              <small>${dateText}</small>
            </div>
            <strong class="recent-pix-amount">+ ${formatBRL(item.netCents || item.grossCents || 0)}</strong>
          </div>
        `;
      }).join("")}</div>`;
    }
  }
}

function initStudioUX() {
  initTopbarSidebarToggle();
  initSidebarBalanceActions();
  initCreatorLinkBar();
  initObsRealtimeWidgets();
  initVoiceStudio();
  initContextualChips();
  initCompactOptionMenus();
  initDatePresets();
  initOmnibox();
  initEmptyStateActions();
  initProfileServerSync();
  syncOverviewFromLedger();
  syncAlertsFromServer();
  hydrateWidgetsFromServer();
  window.addEventListener("streampix:ledger-updated", () => {
    syncOverviewFromLedger();
    syncAlertsFromServer();
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initStudioUX);
} else {
  initStudioUX();
}
