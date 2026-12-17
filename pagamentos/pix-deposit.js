// Checkout PIX Interno StreamPix (Whitelabel — conectado ao banco do servidor, exige conta logada)
import {
  DEFAULT_PIX_FEE_POLICY,
  resolveFeePolicy,
  calculatePixBreakdown,
  formatPercentBR
} from "./fee-engine.js?v=20261129s7";

const BALANCE_KEY = "streampix-wallet-balance-cents";
const LEDGER_KEY = "streampix-wallet-ledger";
const SESSION_KEY = "streampix-auth-session-v1";
const TOKEN_KEY = "streampix-auth-token-v1";

const API_BASE = ["streampix.investechsoftwares.com", "streampix.jhonnathan-dev1.workers.dev", "localhost", "127.0.0.1"].includes(location.hostname)
  ? ""
  : "https://streampix.jhonnathan-dev1.workers.dev";

let activeFeePolicy = { ...DEFAULT_PIX_FEE_POLICY };

function getAuthToken() {
  try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
}

async function syncServerFeePolicy() {
  try {
    const res = await fetch(`${API_BASE}/api/payments/pix-fees`);
    if (!res.ok) return activeFeePolicy;
    const data = await res.json().catch(() => null);
    if (data?.policy) {
      activeFeePolicy = resolveFeePolicy(data.policy);
    }
  } catch {}
  return activeFeePolicy;
}

async function syncWalletFromServer() {
  const tok = getAuthToken();
  if (!tok) {
    renderBalanceEverywhere(0);
    renderStatementLedger();
    return null;
  }
  try {
    const res = await fetch(`${API_BASE}/api/wallet/me`, {
      headers: { authorization: `Bearer ${tok}` }
    });
    if (!res.ok) return null;
    const data = await res.json().catch(() => null);
    if (data?.ok) {
      setStoredBalanceCents(Number(data.availableCents || 0));
      try {
        localStorage.setItem(LEDGER_KEY, JSON.stringify((data.ledger || []).slice(0, 60)));
      } catch {}
      renderStatementLedger();
      window.dispatchEvent(new CustomEvent("streampix:ledger-updated"));
      return data;
    }
  } catch {}
  return null;
}

function formatBRL(cents) {
  return (cents / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

function calcBreakdown(amountReais) {
  return calculatePixBreakdown(amountReais, activeFeePolicy);
}

function getCurrentPayer() {
  try {
    const user = JSON.parse(localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || "null");
    if (!user) return {};
    return { payerEmail: user.email || "", payerName: user.name || user.handle || "" };
  } catch {
    return {};
  }
}

function getStoredBalanceCents() {
  try { return Math.max(0, Number(localStorage.getItem(BALANCE_KEY) || "0")); } catch { return 0; }
}

function setStoredBalanceCents(cents) {
  const safe = Math.max(0, Math.round(cents));
  try { localStorage.setItem(BALANCE_KEY, String(safe)); } catch {}
  renderBalanceEverywhere(safe);
}

function getLedgerEntries() {
  try {
    const list = JSON.parse(localStorage.getItem(LEDGER_KEY) || "[]");
    return Array.isArray(list) ? list : [];
  } catch {
    return [];
  }
}

function renderStatementLedger() {
  const listEl = document.querySelector(".statement-list");
  const template = document.querySelector("#statement-entry-template");
  const emptyEl = listEl?.querySelector(".statement-empty-state");
  if (!listEl || !template || !emptyEl) return;

  listEl.querySelectorAll(".statement-entry").forEach((el) => el.remove());
  const entries = getLedgerEntries();
  emptyEl.hidden = entries.length > 0;

  entries.forEach((item) => {
    const frag = template.content.cloneNode(true);
    const article = frag.querySelector(".statement-entry");
    const iconEl = frag.querySelector(".statement-entry-icon");
    const amountEl = frag.querySelector("[data-entry-amount]");
    const dateEl = frag.querySelector("[data-entry-date]");
    const isWithdraw = item.direction === "withdraw" || item.paymentMethod === "pix_withdraw";
    const isOut = item.direction === "donate_sent" || isWithdraw;
    const status = String(item.status || "approved").toLowerCase();

    if (article && isWithdraw) {
      article.classList.add("is-withdraw", `is-status-${status}`);
    }

    if (iconEl && isWithdraw) {
      if (status === "pending") {
        iconEl.innerHTML = '<i class="fa-solid fa-clock"></i>';
        iconEl.style.background = "rgba(245, 158, 11, 0.16)";
        iconEl.style.color = "#fbbf24";
      } else if (status === "paid") {
        iconEl.innerHTML = '<i class="fa-solid fa-circle-check"></i>';
        iconEl.style.background = "rgba(16, 185, 129, 0.16)";
        iconEl.style.color = "#34d399";
      } else if (status === "rejected") {
        iconEl.innerHTML = '<i class="fa-solid fa-rotate-left"></i>';
        iconEl.style.background = "rgba(239, 68, 68, 0.16)";
        iconEl.style.color = "#f87171";
      }
    }

    if (amountEl) {
      const prefix = isWithdraw
        ? (status === "rejected" ? "Estornado · " : "- ")
        : (isOut ? "- " : "+ ");
      amountEl.textContent = `${prefix}${formatBRL(item.netCents || item.grossCents || 0)}`;
      if (isWithdraw && status === "pending") amountEl.style.color = "#fbbf24";
      else if (isWithdraw && status === "paid") amountEl.style.color = "#34d399";
      else if (isWithdraw && status === "rejected") amountEl.style.color = "#f87171";
      else if (isOut) amountEl.style.color = "#f87171";
    }

    if (dateEl) {
      const dt = item.creditedAt ? new Date(item.creditedAt) : new Date();
      let label = "";
      if (isWithdraw) {
        const keyHint = item.pixKey ? ` · PIX: ${item.pixKey}` : "";
        if (status === "pending") label = `Saque PIX (Pendente · até 1 dia útil)${keyHint}`;
        else if (status === "paid") label = `Saque PIX Pago${keyHint}`;
        else if (status === "rejected") label = `Saque PIX Reprovado (valor estornado)${item.adminNote ? ` · ${item.adminNote}` : ""}`;
        else label = `Saque PIX${keyHint}`;
      } else {
        label = item.paymentMethod === "streampix_pay"
          ? (isOut ? "Envio StreamPix Pay (Taxa 0%)" : "Apoio StreamPix Pay (Taxa 0%)")
          : (item.direction === "donate" ? "Apoio PIX recebido" : "Depósito PIX");
      }
      dateEl.textContent = `${dt.toLocaleDateString("pt-BR")} · ${dt.toLocaleTimeString("pt-BR", { hour: "2-digit", minute: "2-digit" })} · ${label}`;

      if (article && isWithdraw) {
        const badgeWrap = document.createElement("div");
        badgeWrap.className = "statement-entry-meta-actions";
        const pill = document.createElement("span");
        pill.className = `statement-status-pill is-${status}`;
        pill.textContent = status === "pending" ? "Pendente" : status === "paid" ? "Pago" : "Reprovado";
        badgeWrap.appendChild(pill);

        if (status === "paid" || status === "pending") {
          const receiptBtn = document.createElement("button");
          receiptBtn.type = "button";
          receiptBtn.className = "statement-receipt-btn";
          receiptBtn.innerHTML = `<i class="fa-solid fa-file-invoice-dollar"></i> Comprovante`;
          receiptBtn.addEventListener("click", () => {
            window.StreamPixReceipt?.open({
              ...item,
              amountCents: item.netCents || item.grossCents || 0,
              createdAt: item.creditedAt
            });
          });
          badgeWrap.appendChild(receiptBtn);
        }
        article.appendChild(badgeWrap);
      }
    }
    listEl.insertBefore(frag, emptyEl);
  });
}

function renderBalanceEverywhere(cents = getStoredBalanceCents()) {
  const formatted = formatBRL(cents);
  const compact = formatted.replace(/\s+/g, "");
  const hidden = document.documentElement.classList.contains("values-hidden");
  ["#balance-value", "#mobile-balance-value", "#compact-balance-value"].forEach((sel) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = hidden ? "••••••" : compact;
  });
  ["#withdraw-available-balance", ".withdraw-balance"].forEach((sel) => {
    const el = document.querySelector(sel);
    if (el) el.textContent = compact;
  });
}

function openPixDepositModal() {
  // Exige conta logada para adicionar saldo líquido na conta real do servidor
  if (!getAuthToken()) {
    window.StreamPixAuth?.open("login");
    return;
  }

  let modal = document.querySelector("#sp-pix-deposit-modal");
  if (!modal) {
    modal = document.createElement("div");
    modal.id = "sp-pix-deposit-modal";
    modal.className = "sp-bot-overlay";
    document.body.appendChild(modal);
  }

  let selectedValue = 25;
  let pollTimer = null;
  let countdownTimer = null;

  const stopTimers = () => {
    if (pollTimer) { clearInterval(pollTimer); pollTimer = null; }
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
  };

  const close = () => {
    stopTimers();
    modal.classList.remove("is-open");
    setTimeout(() => { modal.innerHTML = ""; }, 200);
  };

  const onKeyDown = (e) => {
    if (e.key === "Escape" && modal.classList.contains("is-open")) {
      document.removeEventListener("keydown", onKeyDown);
      close();
    }
  };
  document.addEventListener("keydown", onKeyDown);

  modal.innerHTML = `
    <div class="sp-bot-dialog sp-pix-dialog sp-pix-v2 sp-pix-dialog-split" role="dialog" aria-modal="true" aria-label="Depósito via PIX">
      <div class="sp-pix-split-layout">
        <div class="sp-pix-split-main">
          <div class="sp-pix-v2-head">
        <div class="sp-pix-v2-brand">
          <span class="sp-pix-v2-logo"><i class="fa-brands fa-pix"></i></span>
          <div>
            <h4>Depositar via PIX</h4>
            <p><span class="sp-pix-v2-live-dot"></span> StreamPix · Crédito líquido imediato na sua conta</p>
          </div>
        </div>
        <button type="button" class="sp-auth-close" id="sp-pix-close" aria-label="Fechar" style="position:static;">
          <i class="fa-solid fa-xmark"></i>
        </button>
      </div>

      <!-- STEP 1 -->
      <div id="sp-pix-step-amount" class="sp-pix-step">
        <div class="sp-pix-hero-card">
          <div class="sp-pix-hero-top">
            <label for="sp-pix-custom">Valor do depósito</label>
            <span class="sp-pix-min-tag">Mín. R$ 1,00</span>
          </div>
          <div class="sp-pix-hero-input-row">
            <span class="sp-pix-hero-currency" aria-hidden="true">R$</span>
            <input id="sp-pix-custom" class="sp-pix-hero-input" type="number" min="1" step="0.01" value="25.00" inputmode="decimal" placeholder="0,00" autocomplete="off">
          </div>
          <div class="sp-deposit-presets">
            <button type="button" class="sp-deposit-preset" data-val="10">R$ 10</button>
            <button type="button" class="sp-deposit-preset is-selected" data-val="25">R$ 25</button>
            <button type="button" class="sp-deposit-preset" data-val="50">R$ 50</button>
            <button type="button" class="sp-deposit-preset is-high-tier" data-val="100" title="Faixa valor alto: taxa reduzida para 0,05%">R$ 100</button>
            <button type="button" class="sp-deposit-preset is-high-tier" data-val="250" title="Faixa valor alto: taxa reduzida para 0,05%">R$ 250</button>
          </div>
        </div>

        <div class="sp-tier-progress-card" id="sp-tier-progress-card">
          <div class="sp-tier-progress-head">
            <span id="sp-fee-tier-hint">Faltam <strong>R$ 75,00</strong> para reduzir a taxa StreamPix para <strong>0,05%</strong></span>
            <button type="button" class="sp-tier-jump-btn" id="sp-tier-jump-btn">Ir p/ R$ 100</button>
          </div>
          <div class="sp-tier-progress-track" aria-hidden="true">
            <span class="sp-tier-progress-fill" id="sp-tier-progress-fill" style="width:25%;"></span>
          </div>
        </div>

        <div class="sp-fee-box sp-fee-box-v2" id="sp-fee-box">
          <div class="sp-fee-row">
            <span>Valor do depósito</span>
            <strong id="sp-fee-gross">R$ 25,00</strong>
          </div>
          <div class="sp-fee-row is-muted">
            <span id="sp-fee-mp-label">Tarifa de processamento PIX (0,99%)</span>
            <span id="sp-fee-mp">- R$ 0,25</span>
          </div>
          <div class="sp-fee-row is-muted">
            <span>
              <span id="sp-fee-sp-label">Taxa StreamPix (0,20%)</span>
              <span class="sp-fee-tier-pill is-low" id="sp-fee-tier-pill">Valor baixo</span>
            </span>
            <span id="sp-fee-sp">- R$ 0,05</span>
          </div>
          <div class="sp-fee-divider"></div>
          <div class="sp-fee-row is-total">
            <span class="sp-fee-net-copy">
              <strong>Crédito líquido no saldo</strong>
              <small id="sp-fee-total-label">Taxa total 1,19% · sem IOF</small>
            </span>
            <strong class="sp-fee-net-value" id="sp-fee-net">R$ 24,70</strong>
          </div>
        </div>

        <div class="sp-auth-alert" id="sp-pix-alert" role="alert"></div>

        <button type="button" class="sp-submit-btn sp-pix-cta-v2" id="sp-pix-generate">
          <i class="fa-solid fa-qrcode"></i> <span id="sp-pix-cta-text">Gerar QR Code PIX · R$ 25,00</span>
        </button>

        <div class="sp-pix-trust-row">
          <span><i class="fa-solid fa-shield-halved"></i> Ambiente criptografado</span>
          <span><i class="fa-solid fa-bolt"></i> Sem IOF</span>
          <span><i class="fa-solid fa-check-double"></i> Aprovação automática</span>
        </div>
      </div>

      <!-- STEP 2: QR CODE PIX -->
      <div id="sp-pix-step-pay" class="sp-pix-step" hidden>
        <div class="sp-qr-stage sp-qr-stage-v2">
          <div class="sp-qr-frame">
            <img id="sp-pix-qr-img" alt="QR Code PIX">
          </div>
          <div class="sp-qr-meta">
            <span class="sp-qr-pill"><i class="fa-solid fa-clock"></i> Expira em <strong id="sp-pix-timer">30:00</strong></span>
            <strong class="sp-qr-amount" id="sp-pix-pay-gross">R$ 25,00</strong>
            <small class="sp-qr-net-badge" id="sp-pix-pay-net">Líquido no saldo: R$ 24,70 (taxa 1,19%)</small>
            <small id="sp-pix-pay-ref" class="sp-qr-ref-code"></small>
          </div>
        </div>

        <div class="sp-pix-mini-steps" aria-label="Como pagar">
          <span><b>1</b> Abra seu banco</span>
          <span><b>2</b> Escaneie ou cole</span>
          <span><b>3</b> Cai na hora</span>
        </div>

        <div class="sp-field">
          <label for="sp-pix-code">PIX Copia e Cola</label>
          <div class="sp-copy-row">
            <input id="sp-pix-code" type="text" readonly>
            <button type="button" class="sp-copy-btn" id="sp-pix-copy"><i class="fa-regular fa-copy"></i> Copiar</button>
          </div>
        </div>

        <div class="sp-pix-status-bar" id="sp-pix-status-bar">
          <i class="fa-solid fa-spinner fa-spin"></i>
          <span>Aguardando confirmação automática do PIX...</span>
        </div>

        <div class="sp-pix-pay-actions">
          <button type="button" class="sp-secondary-btn" id="sp-pix-back"><i class="fa-solid fa-arrow-left"></i> Alterar valor</button>
          <button type="button" class="sp-submit-btn" id="sp-pix-check-now" style="height:42px;"><i class="fa-solid fa-rotate"></i> Já paguei</button>
        </div>
      </div>
        </div>
        <div class="sp-pix-split-media" aria-hidden="true">
          <img src="assets/pix-glass-hero.webp" alt="" loading="eager">
        </div>
      </div>
    </div>
  `;

  requestAnimationFrame(() => modal.classList.add("is-open"));
  modal.querySelector("#sp-pix-close").addEventListener("click", close);
  modal.addEventListener("click", (e) => { if (e.target === modal) close(); });

  const customInput = modal.querySelector("#sp-pix-custom");
  const presets = modal.querySelectorAll(".sp-deposit-preset");
  const stepAmount = modal.querySelector("#sp-pix-step-amount");
  const stepPay = modal.querySelector("#sp-pix-step-pay");
  const alertEl = modal.querySelector("#sp-pix-alert");
  const jumpBtn = modal.querySelector("#sp-tier-jump-btn");

  const updateBreakdownUI = (val) => {
    const safeVal = Number.isFinite(Number(val)) && Number(val) > 0 ? Number(val) : 0;
    const b = calcBreakdown(safeVal);
    const thresholdCents = b.highValueThresholdCents;
    const thresholdStr = formatBRL(thresholdCents);
    const mpPctStr = formatPercentBR(b.mpFeePercent);
    const spPctStr = formatPercentBR(b.platformFeePercent);
    const totalPctStr = formatPercentBR(b.totalFeePercent);
    const highPctStr = formatPercentBR(activeFeePolicy.platformFeeHighPercent);
    const highTotalPctStr = formatPercentBR(activeFeePolicy.mpPixFeePercent + activeFeePolicy.platformFeeHighPercent);

    modal.querySelector("#sp-fee-gross").textContent = formatBRL(b.grossCents);
    modal.querySelector("#sp-fee-mp-label").textContent = `Tarifa de processamento PIX (${mpPctStr})`;
    modal.querySelector("#sp-fee-mp").textContent = `- ${formatBRL(b.mpFeeCents)}`;
    modal.querySelector("#sp-fee-sp-label").textContent = `Taxa StreamPix (${spPctStr})`;
    modal.querySelector("#sp-fee-sp").textContent = `- ${formatBRL(b.platformFeeCents)}`;
    modal.querySelector("#sp-fee-total-label").textContent = `Taxa total ${totalPctStr} · sem IOF`;
    modal.querySelector("#sp-fee-net").textContent = formatBRL(b.netCents);

    const ctaText = modal.querySelector("#sp-pix-cta-text");
    if (ctaText) {
      ctaText.textContent = b.grossCents >= 100
        ? `Gerar QR Code PIX · ${formatBRL(b.grossCents)}`
        : "Gerar QR Code PIX";
    }

    const pill = modal.querySelector("#sp-fee-tier-pill");
    if (pill) {
      pill.className = `sp-fee-tier-pill ${b.isHighValue ? "is-high" : "is-low"}`;
      pill.textContent = b.isHighValue ? "Valor alto · reduzida" : "Valor baixo";
    }

    const progCard = modal.querySelector("#sp-tier-progress-card");
    const progFill = modal.querySelector("#sp-tier-progress-fill");
    const hint = modal.querySelector("#sp-fee-tier-hint");
    const pctProgress = Math.max(0, Math.min(100, Math.round((b.grossCents / Math.max(1, thresholdCents)) * 100)));
    if (progFill) progFill.style.width = `${pctProgress}%`;
    if (progCard) progCard.classList.toggle("is-high", b.isHighValue);
    if (jumpBtn) {
      jumpBtn.hidden = b.isHighValue;
      jumpBtn.textContent = `Ir p/ ${thresholdStr.replace(",00", "")}`;
    }
    if (hint) {
      const missingCents = Math.max(0, thresholdCents - b.grossCents);
      hint.innerHTML = b.isHighValue
        ? `<i class="fa-solid fa-circle-check"></i> <strong>Faixa reduzida ativa!</strong> Taxa StreamPix em <strong>${spPctStr}</strong> (total <strong>${totalPctStr}</strong>).`
        : `<i class="fa-solid fa-bolt"></i> Faltam <strong>${formatBRL(missingCents)}</strong> para cair para <strong>${highPctStr}</strong> (total ${highTotalPctStr}).`;
    }
  };

  const setAmount = (amount) => {
    selectedValue = Number(amount);
    customInput.value = selectedValue.toFixed(2);
    presets.forEach((b) => b.classList.toggle("is-selected", Number(b.dataset.val) === selectedValue));
    alertEl.className = "sp-auth-alert";
    updateBreakdownUI(selectedValue);
  };

  updateBreakdownUI(selectedValue);
  syncServerFeePolicy().then(() => {
    if (modal.isConnected && modal.classList.contains("is-open")) {
      updateBreakdownUI(Number(customInput.value || selectedValue));
    }
  });

  presets.forEach((btn) => btn.addEventListener("click", () => setAmount(Number(btn.dataset.val))));
  jumpBtn?.addEventListener("click", () => setAmount(activeFeePolicy.highValueThresholdCents / 100));
  customInput.addEventListener("input", () => {
    const val = Number(customInput.value);
    selectedValue = val;
    presets.forEach((b) => b.classList.toggle("is-selected", Number(b.dataset.val) === val));
    alertEl.className = "sp-auth-alert";
    updateBreakdownUI(val);
  });

  let activePaymentId = null;
  let activeRef = null;
  let activeBreakdown = null;

  const onApproved = async (breakdown, walletFromServer) => {
    stopTimers();
    if (walletFromServer) {
      setStoredBalanceCents(Number(walletFromServer.availableCents || 0));
      try { localStorage.setItem(LEDGER_KEY, JSON.stringify((walletFromServer.ledger || []).slice(0, 60))); } catch {}
      renderStatementLedger();
      window.dispatchEvent(new CustomEvent("streampix:ledger-updated"));
    } else {
      await syncWalletFromServer();
    }
    const statusBar = modal.querySelector("#sp-pix-status-bar");
    statusBar.className = "sp-pix-status-bar is-paid";
    statusBar.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>PIX confirmado! <strong>${formatBRL(breakdown.netCents)}</strong> líquidos creditados na sua conta.</span>`;
    setTimeout(close, 2400);
  };

  const checkPaymentStatus = async () => {
    if ((!activePaymentId && !activeRef) || !activeBreakdown) return false;
    try {
      const params = new URLSearchParams();
      if (activePaymentId) params.set("paymentId", activePaymentId);
      if (activeRef) params.set("ref", activeRef);
      const res = await fetch(`${API_BASE}/api/payments/pix-status?${params.toString()}`, {
        headers: { authorization: `Bearer ${getAuthToken()}` }
      });
      const data = await res.json().catch(() => ({}));
      if (data?.paid) {
        await onApproved(activeBreakdown, data.wallet || null);
        return true;
      }
      if (["cancelled", "rejected", "expired"].includes(data?.status)) {
        stopTimers();
        const statusBar = modal.querySelector("#sp-pix-status-bar");
        statusBar.className = "sp-pix-status-bar is-error";
        statusBar.innerHTML = `<i class="fa-solid fa-circle-xmark"></i><span>Este QR Code PIX foi ${data.status === "expired" ? "expirado" : "cancelado"}. Gere um novo código.</span>`;
      }
    } catch {}
    return false;
  };

  const genBtn = modal.querySelector("#sp-pix-generate");
  genBtn.addEventListener("click", async () => {
    const amount = Number(customInput.value || selectedValue);
    if (!Number.isFinite(amount) || amount < 1) {
      alertEl.className = "sp-auth-alert is-visible is-error";
      alertEl.innerHTML = '<i class="fa-solid fa-triangle-exclamation"></i><span>Informe um valor mínimo de R$ 1,00.</span>';
      return;
    }

    const orig = genBtn.innerHTML;
    genBtn.disabled = true;
    genBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Gerando QR Code PIX...';
    alertEl.className = "sp-auth-alert";

    try {
      const payer = getCurrentPayer();
      const res = await fetch(`${API_BASE}/api/payments/pix-checkout`, {
        method: "POST",
        headers: {
          "content-type": "application/json",
          authorization: `Bearer ${getAuthToken()}`
        },
        body: JSON.stringify({ value: amount, ...payer })
      });
      const data = await res.json().catch(() => ({}));
      if (res.status === 401) {
        close();
        window.StreamPixAuth?.open("login");
        return;
      }
      if (!res.ok || !data?.encodedImage || !data?.payload) {
        throw new Error(data?.error || "Não foi possível gerar o QR Code PIX agora.");
      }

      activePaymentId = data.paymentId || null;
      activeRef = data.externalRef;
      activeBreakdown = data.breakdown || calcBreakdown(amount);

      modal.querySelector("#sp-pix-qr-img").src = `data:image/png;base64,${data.encodedImage}`;
      modal.querySelector("#sp-pix-code").value = data.payload;
      modal.querySelector("#sp-pix-pay-gross").textContent = formatBRL(activeBreakdown.grossCents);
      modal.querySelector("#sp-pix-pay-net").textContent = `Líquido no saldo: ${formatBRL(activeBreakdown.netCents)} (taxa ${formatPercentBR(activeBreakdown.totalFeePercent)})`;
      modal.querySelector("#sp-pix-pay-ref").textContent = `Ref: ${activeRef}`;

      const statusBar = modal.querySelector("#sp-pix-status-bar");
      statusBar.className = "sp-pix-status-bar";
      statusBar.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i><span>Aguardando confirmação automática do PIX...</span>';

      stepAmount.hidden = true;
      stepPay.hidden = false;

      let secondsLeft = 30 * 60;
      const timerEl = modal.querySelector("#sp-pix-timer");
      countdownTimer = setInterval(() => {
        secondsLeft = Math.max(0, secondsLeft - 1);
        const m = String(Math.floor(secondsLeft / 60)).padStart(2, "0");
        const s = String(secondsLeft % 60).padStart(2, "0");
        timerEl.textContent = `${m}:${s}`;
        if (secondsLeft === 0) stopTimers();
      }, 1000);

      pollTimer = setInterval(checkPaymentStatus, 4000);
    } catch (err) {
      alertEl.className = "sp-auth-alert is-visible is-error";
      alertEl.innerHTML = `<i class="fa-solid fa-triangle-exclamation"></i><span>${err.message}</span>`;
    } finally {
      genBtn.disabled = false;
      genBtn.innerHTML = orig;
    }
  });

  modal.querySelector("#sp-pix-copy").addEventListener("click", async (e) => {
    const code = modal.querySelector("#sp-pix-code").value;
    try { await navigator.clipboard.writeText(code); } catch {}
    const btn = e.currentTarget;
    btn.classList.add("is-copied");
    btn.innerHTML = '<i class="fa-solid fa-check"></i> Copiado!';
    setTimeout(() => {
      btn.classList.remove("is-copied");
      btn.innerHTML = '<i class="fa-regular fa-copy"></i> Copiar';
    }, 2200);
  });

  modal.querySelector("#sp-pix-back").addEventListener("click", () => {
    stopTimers();
    stepPay.hidden = true;
    stepAmount.hidden = false;
  });

  modal.querySelector("#sp-pix-check-now").addEventListener("click", async (e) => {
    const btn = e.currentTarget;
    const orig = btn.innerHTML;
    btn.disabled = true;
    btn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verificando...';
    const paid = await checkPaymentStatus();
    if (!paid) {
      const statusBar = modal.querySelector("#sp-pix-status-bar");
      if (!statusBar.classList.contains("is-error")) {
        statusBar.innerHTML = '<i class="fa-solid fa-clock"></i><span>Aguardando compensação do PIX. Assim que confirmar, o saldo líquido cai na hora.</span>';
      }
    }
    btn.disabled = false;
    btn.innerHTML = orig;
  });
}

function initPixDepositButtons() {
  renderBalanceEverywhere();
  renderStatementLedger();
  syncWalletFromServer();
  window.addEventListener("streampix:auth-change", () => syncWalletFromServer());
  window.addEventListener("streampix:notifications-refresh", () => syncWalletFromServer());
  window.addEventListener("focus", () => { if (getAuthToken()) syncWalletFromServer(); });
  window.addEventListener("streampix:ledger-updated", () => {
    renderBalanceEverywhere();
    renderStatementLedger();
  });
  document.querySelectorAll("#nav-statement, #nav-withdraw, .withdraw-history").forEach((btn) => {
    btn.addEventListener("click", () => { if (getAuthToken()) syncWalletFromServer(); });
  });
  document.querySelectorAll("#nav-pix-deposit, #header-pix-deposit, #withdraw-pix-deposit").forEach((btn) => {
    btn.addEventListener("click", (e) => {
      e.preventDefault();
      openPixDepositModal();
    });
  });
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initPixDepositButtons);
} else {
  initPixDepositButtons();
}
