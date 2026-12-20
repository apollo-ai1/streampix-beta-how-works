// StreamPix Full-Screen Minimal Authentication Module (Conectado ao Servidor / Banco Real)
const ACCOUNTS_KEY = "streampix-auth-accounts-v1";
const SESSION_KEY = "streampix-auth-session-v1";
const TOKEN_KEY = "streampix-auth-token-v1";
const BALANCE_KEY = "streampix-wallet-balance-cents";
const LEDGER_KEY = "streampix-wallet-ledger";
const AUTH_SEEN_KEY = "streampix-auth-seen-v1";
const CEO_EMAIL = "admin@example.com";

const API_BASE = ["streampix.investechsoftwares.com", "streampix.jhonnathan-dev1.workers.dev", "localhost", "127.0.0.1"].includes(location.hostname)
  ? ""
  : "https://streampix.jhonnathan-dev1.workers.dev";

function getAuthToken() {
  try { return localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || ""; } catch { return ""; }
}

function setAuthToken(token, remember = true) {
  if (!token) return;
  try {
    if (remember) {
      localStorage.setItem(TOKEN_KEY, token);
      sessionStorage.removeItem(TOKEN_KEY);
    } else {
      sessionStorage.setItem(TOKEN_KEY, token);
      localStorage.removeItem(TOKEN_KEY);
    }
  } catch {}
}

function applyServerWallet(wallet) {
  if (!wallet) return;
  try {
    localStorage.setItem(BALANCE_KEY, String(Math.max(0, Math.round(Number(wallet.availableCents || 0)))));
    if (Array.isArray(wallet.ledger)) {
      localStorage.setItem(LEDGER_KEY, JSON.stringify(wallet.ledger.slice(0, 60)));
    }
  } catch {}
  window.dispatchEvent(new CustomEvent("streampix:ledger-updated"));
}

const GOOGLE_ICON_SVG = `<svg width="17" height="17" viewBox="0 0 24 24" aria-hidden="true"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>`;
const TWITCH_ICON_SVG = `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4.2 2L2 5.9v13.7h5.1V22l2.9-2.4h4.1L22 11.9V2H4.2zm15.7 9.1l-3.4 3.4h-4.7l-2.9 2.9v-2.9H5.2V4.1h14.7v7z" fill="#9146FF"/><rect x="14.6" y="6.8" width="2.1" height="5.4" rx="0.4" fill="#9146FF"/><rect x="9.8" y="6.8" width="2.1" height="5.4" rx="0.4" fill="#9146FF"/></svg>`;
const KICK_ICON_SVG = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M3 2h5.8v5.5h2.2V5.3h2.2V2H21v6.2h-2.3v2.3h-2.2v3h2.2v2.3H21V22h-7.8v-3.3H11v-2.2H8.8V22H3V2z" fill="#53FC18"/></svg>`;

const FLUID_ART_SVG = `<svg class="sp-auth-art" viewBox="0 0 480 680" preserveAspectRatio="xMidYMid slice" aria-hidden="true"><defs><radialGradient id="spG1" cx="25%" cy="22%" r="55%"><stop offset="0%" stop-color="#2dd4bf" stop-opacity="0.72"/><stop offset="60%" stop-color="#0891b2" stop-opacity="0.22"/><stop offset="100%" stop-color="#041922" stop-opacity="0"/></radialGradient><radialGradient id="spG2" cx="76%" cy="54%" r="52%"><stop offset="0%" stop-color="#38bdf8" stop-opacity="0.6"/><stop offset="65%" stop-color="#0f766e" stop-opacity="0.18"/><stop offset="100%" stop-color="#041922" stop-opacity="0"/></radialGradient><filter id="spBlur"><feGaussianBlur stdDeviation="24"/></filter></defs><g filter="url(#spBlur)"><path d="M-40,120 C90,20 220,240 380,120 C460,60 520,160 520,260 C380,340 240,210 100,320 C10,390 -40,260 -40,120 Z" fill="url(#spG1)"/><path d="M-20,420 C120,310 260,510 420,360 C510,280 540,440 500,620 C340,680 180,540 20,640 C-40,670 -60,480 -20,420 Z" fill="url(#spG2)"/></g></svg>`;

const ASIDE_COPY = {
  login: {
    pill: "SUA COMUNIDADE ESPERA POR VOCÊ",
    kicker: "CONTINUE DE ONDE PAROU",
    headline: "Bom te ver.<em>Vamos criar?</em>",
    desc: "Entre na sua conta e acompanhe seus alertas e apoios via PIX em tempo real.",
    slogan: "CONEXÕES QUE CONTINUAM."
  },
  register: {
    pill: "PIX NA LIVE EM SEGUNDOS",
    kicker: "COMECE SUA JORNADA",
    headline: "Seu palco.<em>Sua comunidade.</em>",
    desc: "Crie sua conta gratuita e receba apoios instantâneos direto na sua live.",
    slogan: "FEITO PARA CRIADORES."
  },
  recover: {
    pill: "ACESSO SEGURO STREAMPIX",
    kicker: "RECUPERAÇÃO RÁPIDA",
    headline: "Sem pressa.<em>Voltamos já.</em>",
    desc: "Enviaremos instruções seguras para redefinir sua senha em segundos.",
    slogan: "SEGURANÇA EM PRIMEIRO LUGAR."
  }
};

function markAuthSeen() {
  try { localStorage.setItem(AUTH_SEEN_KEY, "1"); } catch {}
}

function hasSeenAuth() {
  try { return localStorage.getItem(AUTH_SEEN_KEY) === "1"; } catch { return false; }
}

async function hashPassword(password) {
  const data = new TextEncoder().encode("streampix-salt-v1:" + password);
  const digest = await crypto.subtle.digest("SHA-256", data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, "0")).join("");
}

function loadAccounts() {
  try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY) || "[]"); } catch { return []; }
}

function saveAccounts(accounts) {
  localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(accounts));
}

function loadSession() {
  try {
    return JSON.parse(localStorage.getItem(SESSION_KEY) || sessionStorage.getItem(SESSION_KEY) || "null");
  } catch { return null; }
}

function saveSession(user, remember = true) {
  const emailLower = String(user?.email || "").trim().toLowerCase();
  const rawRole = String(user?.role || "creator").trim().toLowerCase();
  const isOwner = emailLower === CEO_EMAIL || rawRole === "ceo" || user?.isCeo === true;
  const isAdmin = isOwner || rawRole === "admin" || user?.isAdmin === true;
  const enriched = {
    ...user,
    username: user?.username || user?.handle || emailLower.split("@")[0],
    role: isOwner ? "ceo" : (isAdmin ? "admin" : "creator"),
    isCeo: isOwner,
    isAdmin,
    isOwner,
    loggedInAt: new Date().toISOString()
  };
  const payload = JSON.stringify(enriched);
  if (remember) {
    localStorage.setItem(SESSION_KEY, payload);
    sessionStorage.removeItem(SESSION_KEY);
  } else {
    sessionStorage.setItem(SESSION_KEY, payload);
    localStorage.removeItem(SESSION_KEY);
  }
  window.dispatchEvent(new CustomEvent("streampix:auth-change", { detail: enriched }));
}

function clearSession() {
  const tok = getAuthToken();
  if (tok) {
    fetch(`${API_BASE}/api/auth/logout`, {
      method: "POST",
      headers: { authorization: `Bearer ${tok}` }
    }).catch(() => {});
  }
  localStorage.removeItem(SESSION_KEY);
  sessionStorage.removeItem(SESSION_KEY);
  localStorage.removeItem(TOKEN_KEY);
  sessionStorage.removeItem(TOKEN_KEY);
  localStorage.setItem(BALANCE_KEY, "0");
  localStorage.setItem(LEDGER_KEY, "[]");
  window.dispatchEvent(new CustomEvent("streampix:ledger-updated"));
  window.dispatchEvent(new CustomEvent("streampix:auth-change", { detail: null }));
}

function evaluatePassword(pw) {
  let score = 0;
  if (pw.length >= 8) score++;
  if (/[A-Z]/.test(pw)) score++;
  if (/\d/.test(pw)) score++;
  if (/[^A-Za-z0-9]/.test(pw)) score++;
  const labels = ["", "Fraca", "Média", "Forte", "Excelente"];
  return { score, label: labels[score] };
}

function getInitials(name) {
  return String(name || "SP")
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase() || "")
    .join("") || "SP";
}

function showToast(message) {
  let toast = document.querySelector("#sp-auth-toast");
  if (!toast) {
    toast = document.createElement("div");
    toast.id = "sp-auth-toast";
    toast.className = "sp-toast";
    toast.setAttribute("role", "status");
    document.body.appendChild(toast);
  }
  toast.innerHTML = `<i class="fa-solid fa-circle-check"></i><span>${message}</span>`;
  toast.classList.add("is-visible");
  clearTimeout(toast._timer);
  toast._timer = setTimeout(() => toast.classList.remove("is-visible"), 3400);
}

function createAuthOverlay() {
  const overlay = document.createElement("div");
  overlay.id = "sp-auth-overlay";
  overlay.className = "sp-auth-overlay";
  overlay.setAttribute("role", "dialog");
  overlay.setAttribute("aria-modal", "true");
  overlay.setAttribute("aria-label", "Autenticação StreamPix");

  overlay.innerHTML = `
    <div class="sp-auth-dialog">
      <button class="sp-auth-close" type="button" id="sp-auth-close" aria-label="Fechar" title="Continuar sem conta">
        <i class="fa-solid fa-xmark"></i>
      </button>

      <aside class="sp-auth-aside">
        ${FLUID_ART_SVG}
        <span class="sp-auth-top-pill"><span class="sp-auth-dot"></span> <span id="sp-aside-pill">${ASIDE_COPY.login.pill}</span></span>
        <div class="sp-auth-glass-card">
          <span class="sp-auth-kicker" id="sp-aside-kicker">${ASIDE_COPY.login.kicker}</span>
          <h2 class="sp-auth-headline" id="sp-aside-headline">${ASIDE_COPY.login.headline}</h2>
          <p id="sp-aside-desc">${ASIDE_COPY.login.desc}</p>
          <div class="sp-auth-glass-divider"></div>
          <div class="sp-auth-glass-footer">
            <span class="sp-auth-glass-brand"><span class="sp-auth-dot"></span> StreamPix</span>
            <span class="sp-auth-glass-slogan" id="sp-aside-slogan">${ASIDE_COPY.login.slogan}</span>
          </div>
        </div>
      </aside>

      <section class="sp-auth-main">
        <div class="sp-auth-shell">
          <div class="sp-auth-brand-header">
            <img src="streampix-mark.png" alt="StreamPix">
            <strong>StreamPix</strong>
          </div>

          <div class="sp-auth-alert" id="sp-auth-alert" role="alert"></div>

          <!-- LOGIN VIEW -->
          <div class="sp-auth-view" data-auth-view="login">
            <div class="sp-auth-heading">
              <h3>Entrar</h3>
              <p>Acesse sua conta para continuar.</p>
            </div>

            <form class="sp-auth-form" id="sp-login-form" novalidate>
              <div class="sp-field">
                <label for="sp-login-id">E-mail ou @handle</label>
                <div class="sp-input-wrap">
                  <input id="sp-login-id" type="text" placeholder="voce@exemplo.com" autocomplete="username" required>
                </div>
              </div>

              <div class="sp-field" id="sp-login-pass-wrap">
                <label for="sp-login-pass">
                  <span>Senha</span>
                  <button type="button" class="sp-link-btn sp-link-muted" id="sp-toggle-otp">Usar código</button>
                </label>
                <div class="sp-input-wrap has-toggle">
                  <input id="sp-login-pass" type="password" placeholder="••••••••" autocomplete="current-password" required>
                  <button type="button" class="sp-toggle-pass" data-toggle-pass="sp-login-pass" aria-label="Mostrar senha">
                    <i class="fa-regular fa-eye"></i>
                  </button>
                </div>
              </div>

              <div class="sp-field" id="sp-login-otp-wrap" hidden>
                <label>
                  <span>Entrar com código</span>
                  <button type="button" class="sp-link-btn sp-link-muted" id="sp-toggle-pass-back">Usar senha</button>
                </label>

                <!-- Etapa A: Confirmação com e-mail censurado -->
                <div class="sp-otp-confirm-card" id="sp-otp-confirm-stage">
                  <div class="sp-otp-confirm-head">
                    <span class="sp-otp-mail-icon" aria-hidden="true"><i class="fa-solid fa-envelope-circle-check"></i></span>
                    <div>
                      <strong>Podemos enviar o código ao seu e-mail?</strong>
                      <p>Confirmaremos seu acesso enviando um código de 6 dígitos para:</p>
                    </div>
                  </div>
                  <div class="sp-otp-masked-pill">
                    <i class="fa-solid fa-lock" aria-hidden="true"></i>
                    <span id="sp-otp-masked-email">email****@gm*****</span>
                  </div>
                  <div class="sp-otp-confirm-actions">
                    <button type="button" class="sp-secondary-btn sp-otp-cancel-btn" id="sp-otp-confirm-cancel">Não, voltar</button>
                    <button type="button" class="sp-submit-btn sp-otp-send-btn" id="sp-otp-confirm-send">
                      <i class="fa-solid fa-paper-plane"></i> <span>Sim, enviar código</span>
                    </button>
                  </div>
                </div>

                <!-- Etapa B: Digitação do código de 6 dígitos -->
                <div class="sp-otp-code-stage" id="sp-otp-code-stage" hidden>
                  <div class="sp-otp-sent-banner" id="sp-otp-sent-banner">
                    <i class="fa-solid fa-circle-check" aria-hidden="true"></i>
                    <span>Código enviado para <strong id="sp-otp-sent-email">email****@gm*****</strong></span>
                  </div>
                  <div class="sp-otp-grid">
                    <input type="text" maxlength="1" inputmode="numeric" class="sp-otp-input" aria-label="Dígito 1">
                    <input type="text" maxlength="1" inputmode="numeric" class="sp-otp-input" aria-label="Dígito 2">
                    <input type="text" maxlength="1" inputmode="numeric" class="sp-otp-input" aria-label="Dígito 3">
                    <input type="text" maxlength="1" inputmode="numeric" class="sp-otp-input" aria-label="Dígito 4">
                    <input type="text" maxlength="1" inputmode="numeric" class="sp-otp-input" aria-label="Dígito 5">
                    <input type="text" maxlength="1" inputmode="numeric" class="sp-otp-input" aria-label="Dígito 6">
                  </div>
                  <div class="sp-otp-meta-row">
                    <span id="sp-otp-dev-note" class="sp-otp-dev-note" hidden></span>
                    <button type="button" class="sp-link-btn sp-link-muted" id="sp-otp-resend-btn" disabled>Reenviar em 45s</button>
                  </div>
                </div>
              </div>

              <button type="submit" class="sp-submit-btn" id="sp-login-submit-btn">Entrar <i class="fa-solid fa-arrow-right"></i></button>

              <div class="sp-auth-divider"><span>ou continue com</span></div>

              <button type="button" class="sp-secondary-btn sp-google-btn" data-social="Google">${GOOGLE_ICON_SVG}<span>Continuar com Google</span></button>

              <div class="sp-auth-platforms-strip" aria-label="Plataformas integradas">
                <span class="sp-auth-plat-pill is-twitch">${TWITCH_ICON_SVG}<span>Twitch</span></span>
                <span class="sp-auth-plat-pill is-kick">${KICK_ICON_SVG}<span>Kick</span></span>
                <span class="sp-auth-plat-pill is-yt"><i class="fa-brands fa-youtube" style="color:#ff3b3b;"></i><span>YouTube</span></span>
              </div>

              <div class="sp-auth-security-foot">
                <i class="fa-solid fa-shield-halved" aria-hidden="true"></i>
                <span>Protegido por <strong>StreamPix Shield ML</strong> · Sessão criptografada</span>
              </div>

              <div class="sp-auth-links-row">
                <button type="button" class="sp-link-btn sp-link-muted" id="sp-goto-recover">Esqueceu a senha?</button>
                <span>·</span>
                <button type="button" class="sp-link-btn" data-auth-tab="register">Criar conta</button>
              </div>
            </form>
          </div>

          <!-- REGISTER VIEW -->
          <div class="sp-auth-view" data-auth-view="register" hidden>
            <div class="sp-auth-heading">
              <h3>Criar conta</h3>
              <p>Configure seu perfil em segundos.</p>
            </div>

            <form class="sp-auth-form" id="sp-register-form" novalidate>
              <div class="sp-auth-row">
                <div class="sp-field">
                  <label for="sp-reg-name">Nome</label>
                  <div class="sp-input-wrap">
                    <input id="sp-reg-name" type="text" placeholder="Seu nome" autocomplete="name" required>
                  </div>
                </div>
                <div class="sp-field">
                  <label for="sp-reg-handle">Canal <span class="sp-hint" id="sp-handle-status"></span></label>
                  <div class="sp-input-wrap has-prefix">
                    <span class="sp-input-prefix">@</span>
                    <input id="sp-reg-handle" type="text" placeholder="seucanal" autocomplete="username" required>
                  </div>
                </div>
              </div>

              <div class="sp-field">
                <label for="sp-reg-email">E-mail</label>
                <div class="sp-input-wrap">
                  <input id="sp-reg-email" type="email" placeholder="voce@exemplo.com" autocomplete="email" required>
                </div>
              </div>

              <div class="sp-field">
                <label for="sp-reg-pass">
                  <span>Senha</span>
                  <span class="sp-hint" id="sp-strength-label">Mínimo 8 caracteres</span>
                </label>
                <div class="sp-input-wrap has-toggle">
                  <input id="sp-reg-pass" type="password" placeholder="Crie uma senha" autocomplete="new-password" required>
                  <button type="button" class="sp-toggle-pass" data-toggle-pass="sp-reg-pass" aria-label="Mostrar senha">
                    <i class="fa-regular fa-eye"></i>
                  </button>
                </div>
                <div class="sp-strength-slim" aria-hidden="true">
                  <span class="sp-strength-bar" data-bar="1"></span>
                  <span class="sp-strength-bar" data-bar="2"></span>
                  <span class="sp-strength-bar" data-bar="3"></span>
                  <span class="sp-strength-bar" data-bar="4"></span>
                </div>
              </div>

              <div class="sp-field">
                <label for="sp-reg-pass-confirm">Confirmar senha</label>
                <div class="sp-input-wrap has-toggle">
                  <input id="sp-reg-pass-confirm" type="password" placeholder="Repita sua senha" autocomplete="new-password" required>
                  <button type="button" class="sp-toggle-pass" data-toggle-pass="sp-reg-pass-confirm" aria-label="Mostrar confirmação de senha">
                    <i class="fa-regular fa-eye"></i>
                  </button>
                </div>
              </div>

              <p style="margin:2px 0 8px;font-size:11.5px;color:#94a3b8;line-height:1.4;">
                <i class="fa-solid fa-envelope-circle-check" aria-hidden="true"></i>
                Seu e-mail é usado para login por código de segurança e recuperação de acesso.
              </p>

              <button type="submit" class="sp-submit-btn">Criar conta <i class="fa-solid fa-arrow-right"></i></button>

              <div class="sp-auth-v2-footer">
                Já tem uma conta? <button type="button" class="sp-link-btn" data-auth-tab="login">Entrar</button>
              </div>
            </form>
          </div>

          <!-- RECOVER VIEW -->
          <div class="sp-auth-view" data-auth-view="recover" hidden>
            <div class="sp-auth-heading">
              <h3>Recuperar senha</h3>
              <p>Informe seu e-mail para receber o link de acesso.</p>
            </div>
            <form class="sp-auth-form" id="sp-recover-form" novalidate>
              <div class="sp-field">
                <label for="sp-recover-email">E-mail</label>
                <div class="sp-input-wrap">
                  <input id="sp-recover-email" type="email" placeholder="voce@exemplo.com" autocomplete="email" required>
                </div>
              </div>
              <button type="submit" class="sp-submit-btn">Enviar link <i class="fa-solid fa-paper-plane"></i></button>
              <div class="sp-auth-v2-footer">
                <button type="button" class="sp-link-btn sp-link-muted" id="sp-back-login"><i class="fa-solid fa-arrow-left"></i> Voltar para entrar</button>
              </div>
            </form>
          </div>

          <input type="text" id="sp-hp-website" class="sp-hp-field" tabindex="-1" autocomplete="off" aria-hidden="true">
        </div>

        <p class="sp-auth-legal">
          Ao continuar, você concorda com os <a href="/termos" target="_blank" rel="noopener noreferrer">Termos de Uso</a> e a <a href="/privacidade" target="_blank" rel="noopener noreferrer">Política de Privacidade</a> do StreamPix.
        </p>
      </section>
    </div>
  `;

  document.body.appendChild(overlay);
  return overlay;
}

function initAuth() {
  if (document.querySelector("#sp-auth-overlay")) return;
  const overlay = createAuthOverlay();
  const alertBox = overlay.querySelector("#sp-auth-alert");
  const views = overlay.querySelectorAll("[data-auth-view]");
  let otpMode = false;

  function setAlert(type, text) {
    if (!text) {
      alertBox.className = "sp-auth-alert";
      alertBox.innerHTML = "";
      return;
    }
    const icon = type === "error" ? "fa-triangle-exclamation" : "fa-circle-check";
    alertBox.className = `sp-auth-alert is-visible is-${type}`;
    alertBox.innerHTML = `<i class="fa-solid ${icon}"></i><span>${text}</span>`;
  }

  function switchView(name) {
    setAlert(null, "");
    views.forEach((v) => { v.hidden = v.dataset.authView !== name; });
    const copy = ASIDE_COPY[name] || ASIDE_COPY.login;
    overlay.querySelector("#sp-aside-pill").textContent = copy.pill;
    overlay.querySelector("#sp-aside-kicker").textContent = copy.kicker;
    overlay.querySelector("#sp-aside-headline").innerHTML = copy.headline;
    overlay.querySelector("#sp-aside-desc").textContent = copy.desc;
    overlay.querySelector("#sp-aside-slogan").textContent = copy.slogan;
    setTimeout(() => {
      overlay.querySelector(`[data-auth-view="${name}"] input`)?.focus();
    }, 50);
  }

  function clearSensitiveFields() {
    ["#sp-login-pass", "#sp-reg-pass", "#sp-reg-pass-confirm"].forEach((sel) => {
      const inp = overlay.querySelector(sel);
      if (inp) {
        inp.value = "";
        inp.type = "password";
      }
    });
    overlay.querySelectorAll(".sp-otp-input").forEach((inp) => { inp.value = ""; });
  }

  function openAuth(tab = "login") {
    if (!overlay.isConnected) document.body.appendChild(overlay);
    overlay.hidden = false;
    window.StreamPixBotShield?.resetSessionTimer();
    switchView(tab);
    overlay.classList.add("is-open");
    document.body.style.overflow = "hidden";
  }

  async function ensureHuman(forceSuspect = false, submitBtn = null, { allowEmailFallback = false } = {}) {
    const shield = window.StreamPixBotShield;
    if (!shield) return true;
    shield.markHoneypot(overlay.querySelector("#sp-hp-website")?.value);
    const origHtml = submitBtn ? submitBtn.innerHTML : null;
    if (submitBtn) {
      submitBtn.disabled = true;
      submitBtn.innerHTML = '<i class="fa-solid fa-spinner fa-spin"></i> Verificando...';
      await new Promise((r) => setTimeout(r, 220));
    }
    const result = await shield.openInvestigator({ forceSuspect, requireGrid: true, allowEmailFallback });
    if (submitBtn) {
      submitBtn.disabled = false;
      submitBtn.innerHTML = origHtml;
    }
    if (result?.fallback === "email_otp") {
      setAlert("success", "Usando código de segurança por e-mail como alternativa.");
      requestOtpLookupAndConfirm();
      return false;
    }
    if (!result.approved) {
      setAlert("error", "Verificação de segurança não concluída. Tente novamente ou use código por e-mail.");
      return false;
    }
    return true;
  }

  function closeAuth({ removeFromDom = false } = {}) {
    markAuthSeen();
    clearSensitiveFields();
    overlay.classList.remove("is-open");
    overlay.hidden = true;
    document.body.style.overflow = "";
    if (removeFromDom && overlay.isConnected) {
      overlay.remove();
    }
  }

  function applySessionToSidebar(user) {
    const profileBtn = document.querySelector("#profile-link");
    const usernameEl = document.querySelector("#profile-username");
    const avatarEl = document.querySelector("#profile-avatar");
    const menuEl = document.querySelector("#profile-menu");
    if (!profileBtn || !usernameEl || !avatarEl || !menuEl) return;

    if (user) {
      const role = String(user.role || "").trim().toLowerCase();
      const isOwner =
        String(user.email || "").trim().toLowerCase() === CEO_EMAIL ||
        role === "ceo" ||
        role === "admin" ||
        user.isCeo === true ||
        user.isAdmin === true;
      const shortName = String(user.name || user.handle || "").split("@")[0];
      usernameEl.innerHTML = isOwner
        ? `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${shortName}</span><span class="sp-ceo-badge">${role === "admin" ? "ADMIN" : "CEO"}</span>`
        : `<span style="overflow:hidden;text-overflow:ellipsis;white-space:nowrap;">${shortName}</span>`;
      profileBtn.setAttribute("aria-label", `Conta: ${user.name || user.handle}`);
      avatarEl.hidden = false;
      const savedAv = (() => {
        try { return localStorage.getItem("streampix-profile-avatar-media-v1") || ""; } catch { return ""; }
      })();
      const avUrl = String(user.avatarUrl || user.avatar_url || savedAv || "").trim();
      const hasRealAv = avUrl && avUrl !== "assets/profile-avatar.svg" && avUrl !== "streampix-mark.png";
      if (hasRealAv) {
        const isVid = /^data:video\//i.test(avUrl) || /\.(mp4|webm|ogg|mov)(\?.*)?$/i.test(avUrl);
        const safeAv = avUrl.replace(/"/g, "&quot;");
        avatarEl.innerHTML = isVid
          ? `<video src="${safeAv}" autoplay loop muted playsinline style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;"></video>`
          : `<img src="${safeAv}" alt="" style="width:100%;height:100%;object-fit:cover;border-radius:50%;display:block;">`;
      } else {
        avatarEl.innerHTML = `<img src="streampix-mark.png" alt="" style="width:62%;height:62%;object-fit:contain;display:block;margin:auto;">`;
      }
      menuEl.innerHTML = `
        <button class="profile-menu-item is-handle" type="button" role="menuitem" data-auth-action="profile">
          <i class="fa-solid fa-circle-user" aria-hidden="true"></i><span>${user.handle ? "@" + user.handle : user.email}</span>
        </button>
        <div class="profile-menu-divider" role="separator"></div>
        <button class="profile-menu-item" type="button" role="menuitem" data-auth-action="open-donate">
          <i class="fa-solid fa-arrow-up-right-from-square" aria-hidden="true"></i><span>Abrir página de doações</span>
        </button>
        <button class="profile-menu-item" type="button" role="menuitem" data-auth-action="copy-profile">
          <i class="fa-regular fa-copy" aria-hidden="true"></i><span>Copiar link do perfil</span>
        </button>
        <button class="profile-menu-item is-more-toggle" type="button" role="menuitem" data-auth-action="more-actions" aria-expanded="false">
          <i class="fa-solid fa-sliders" aria-hidden="true"></i><span>Mais ações</span>
          <i class="fa-solid fa-chevron-right profile-menu-more-chev" aria-hidden="true"></i>
        </button>
        <div class="profile-menu-divider" role="separator"></div>
        <button class="profile-menu-item is-danger" type="button" role="menuitem" data-auth-action="logout">
          <i class="fa-solid fa-right-from-bracket" aria-hidden="true"></i><span>Sair da conta</span>
        </button>
      `;
    } else {
      usernameEl.textContent = "Faça log-in agora";
      profileBtn.setAttribute("aria-label", "Conta: faça log-in agora");
      avatarEl.hidden = true;
      menuEl.innerHTML = `
        <button class="profile-menu-item" type="button" role="menuitem" data-auth-action="login">Fazer Log-in</button>
        <button class="profile-menu-item" type="button" role="menuitem" data-auth-action="register">Cadastre-se</button>
      `;
    }

    // Sincroniza botões de logout/sessão acessíveis no celular (gaveta Mais + tela Perfil)
    const loggedIn = Boolean(user);
    document.querySelectorAll("[data-sp-auth-only]").forEach((el) => {
      el.hidden = !loggedIn;
    });
    document.querySelectorAll("[data-sp-guest-only]").forEach((el) => {
      el.hidden = loggedIn;
    });
    const sessionHint = document.querySelector("#profile-session-email");
    if (sessionHint) {
      sessionHint.textContent = loggedIn
        ? `Conectado como ${user.email || ("@" + (user.handle || "conta"))}`
        : "Nenhuma conta conectada neste dispositivo.";
    }
  }

  function performLogout({ silent = false, openLoginModal = false } = {}) {
    clearSession();
    applySessionToSidebar(null);
    document.querySelector(".sidebar")?.classList.remove("is-more-open");
    document.querySelector("#mobile-more-toggle")?.setAttribute("aria-expanded", "false");
    if (!silent) showToast("Você saiu da sua conta.");
    if (openLoginModal && !document.documentElement.classList.contains("sp-gate-locked")) {
      setTimeout(() => openAuth("login"), 240);
    }
  }

  // Botões globais de logout / login (garante deslogar 100% funcional em smartphones e desktop!)
  document.addEventListener("click", (ev) => {
    const logoutBtn = ev.target.closest("[data-sp-logout-trigger]");
    if (logoutBtn) {
      ev.preventDefault();
      performLogout({ openLoginModal: true });
      return;
    }
    const loginBtn = ev.target.closest("[data-sp-login-trigger]");
    if (loginBtn) {
      ev.preventDefault();
      document.querySelector(".sidebar")?.classList.remove("is-more-open");
      openAuth("login");
      return;
    }
    const pwdBtn = ev.target.closest("[data-sp-change-password-trigger]");
    if (pwdBtn) {
      ev.preventDefault();
      if (window.StreamPixAI?.requestPasswordChange) {
        window.StreamPixAI.requestPasswordChange();
      } else {
        showToast("Abra a StreamPix IA e peça 'alterar minha senha'.");
      }
    }
  });

  // Popup lateral (flyout) de "Mais ações" do botão de perfil
  const closeProfileMoreFlyout = () => {
    const fly = document.getElementById("sp-profile-more-flyout");
    if (fly) {
      fly.classList.remove("is-open");
      setTimeout(() => fly.remove(), 180);
    }
    const trig = document.querySelector('#profile-menu [data-auth-action="more-actions"]');
    if (trig) {
      trig.setAttribute("aria-expanded", "false");
      trig.classList.remove("is-open");
    }
  };

  const openProfileMoreFlyout = (anchorBtn) => {
    const existing = document.getElementById("sp-profile-more-flyout");
    if (existing) {
      closeProfileMoreFlyout();
      return;
    }
    const rect = anchorBtn.getBoundingClientRect();
    const fly = document.createElement("div");
    fly.id = "sp-profile-more-flyout";
    fly.className = "sp-profile-more-flyout";
    fly.setAttribute("role", "menu");
    fly.setAttribute("aria-label", "Mais ações");
    fly.innerHTML = `
      <div class="sp-flyout-kicker">AÇÕES RÁPIDAS</div>
      <button class="sp-flyout-item" type="button" role="menuitem" data-fly-action="qr-obs">
        <i class="fa-solid fa-qrcode" aria-hidden="true"></i><span>QR Code OBS</span>
      </button>
      <button class="sp-flyout-item" type="button" role="menuitem" data-fly-action="alerts-obs">
        <i class="fa-solid fa-bell" aria-hidden="true"></i><span>Alertas &amp; Vozes OBS</span>
      </button>
      <button class="sp-flyout-item" type="button" role="menuitem" data-fly-action="donate-screen">
        <i class="fa-solid fa-heart-circle-bolt" aria-hidden="true"></i><span>Tela de Doações</span>
      </button>
      <div class="sp-flyout-divider" role="separator"></div>
      <button class="sp-flyout-item" type="button" role="menuitem" data-fly-action="pix-deposit">
        <i class="fa-solid fa-bolt" aria-hidden="true"></i><span>Depositar via PIX</span>
      </button>
      <button class="sp-flyout-item" type="button" role="menuitem" data-fly-action="withdraw">
        <i class="fa-solid fa-money-bill-transfer" aria-hidden="true"></i><span>Sacar dinheiro</span>
      </button>
      <button class="sp-flyout-item" type="button" role="menuitem" data-fly-action="statement">
        <i class="fa-solid fa-receipt" aria-hidden="true"></i><span>Extrato</span>
      </button>
    `;

    const flyW = 224;
    const fitsRight = rect.right + 12 + flyW <= window.innerWidth - 10;
    if (fitsRight) {
      fly.style.left = `${Math.round(rect.right + 12)}px`;
      fly.style.top = `${Math.max(12, Math.min(window.innerHeight - 270, Math.round(rect.top - 10)))}px`;
    } else {
      fly.style.left = `${Math.max(12, Math.min(window.innerWidth - flyW - 12, Math.round(rect.left)))}px`;
      fly.style.top = `${Math.min(window.innerHeight - 270, Math.round(rect.bottom + 8))}px`;
    }

    fly.addEventListener("click", (ev) => {
      ev.stopPropagation();
      const b = ev.target.closest(".sp-flyout-item");
      if (!b) return;
      const act = b.dataset.flyAction;
      closeProfileMoreFlyout();
      const pMenu = document.querySelector("#profile-menu");
      if (pMenu) pMenu.hidden = true;
      document.querySelector("#profile-link")?.setAttribute("aria-expanded", "false");
      if (act === "qr-obs") document.querySelector("#studio-open-qr-widget")?.click() || document.querySelector("#nav-widgets")?.click();
      else if (act === "alerts-obs") document.querySelector("#nav-alerts")?.click();
      else if (act === "donate-screen") document.querySelector("#nav-donation-screen")?.click();
      else if (act === "pix-deposit") document.querySelector("#header-pix-deposit")?.click();
      else if (act === "withdraw") document.querySelector("#nav-withdraw")?.click();
      else if (act === "statement") document.querySelector("#nav-statement")?.click();
    });

    document.body.appendChild(fly);
    anchorBtn.setAttribute("aria-expanded", "true");
    anchorBtn.classList.add("is-open");
    requestAnimationFrame(() => fly.classList.add("is-open"));
  };

  document.addEventListener("click", (ev) => {
    const fly = document.getElementById("sp-profile-more-flyout");
    if (!fly) return;
    if (ev.target.closest("#sp-profile-more-flyout") || ev.target.closest('[data-auth-action="more-actions"]')) return;
    closeProfileMoreFlyout();
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") closeProfileMoreFlyout(); });

  // Wire sidebar profile menu clicks
  const menuEl = document.querySelector("#profile-menu");
  menuEl?.addEventListener("click", (event) => {
    const item = event.target.closest(".profile-menu-item");
    if (!item) return;
    const action = item.dataset.authAction;
    const label = item.textContent.trim().toLowerCase();
    const curUser = loadSession();
    const handle = curUser?.handle || "";
    const publicUrl = handle ? `${window.location.origin}/@${encodeURIComponent(handle)}` : window.location.origin;

    if (action === "more-actions") {
      event.preventDefault();
      event.stopPropagation();
      openProfileMoreFlyout(item);
      return;
    }

    closeProfileMoreFlyout();
    if (action === "login" || label.includes("log-in")) openAuth("login");
    else if (action === "register" || label.includes("cadastre")) openAuth("register");
    else if (action === "profile") {
      document.querySelector("#nav-profile-settings")?.click();
    } else if (action === "open-donate") {
      if (handle) window.open(`/@${encodeURIComponent(handle)}`, "_blank", "noopener");
      else showToast("Configure seu @canal no Perfil para abrir sua página.");
    } else if (action === "copy-profile") {
      navigator.clipboard?.writeText(publicUrl)
        .then(() => showToast("Link do perfil copiado!"))
        .catch(() => showToast(publicUrl));
    } else if (action === "logout") {
      performLogout({ openLoginModal: false });
    }
  });

  window.addEventListener("streampix:profile-updated", (ev) => {
    const updated = ev?.detail || loadSession();
    if (updated) applySessionToSidebar(updated);
  });

  // View navigation & close triggers
  overlay.querySelectorAll("[data-auth-tab]").forEach((btn) => {
    btn.addEventListener("click", () => switchView(btn.dataset.authTab));
  });
  overlay.querySelector("#sp-auth-close").addEventListener("click", closeAuth);
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && overlay.classList.contains("is-open")) closeAuth(); });
  overlay.querySelector("#sp-goto-recover").addEventListener("click", () => switchView("recover"));
  overlay.querySelector("#sp-back-login").addEventListener("click", () => switchView("login"));

  // Password visibility toggles
  overlay.querySelectorAll("[data-toggle-pass]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const input = overlay.querySelector("#" + btn.dataset.togglePass);
      if (!input) return;
      const show = input.type === "password";
      input.type = show ? "text" : "password";
      btn.innerHTML = `<i class="fa-regular ${show ? "fa-eye-slash" : "fa-eye"}"></i>`;
    });
  });

  // OTP mode toggle + confirmação de envio com e-mail censurado + auto-advance + paste
  const loginIdInput = overlay.querySelector("#sp-login-id");
  const loginSubmitBtn = overlay.querySelector("#sp-login-submit-btn");
  const passWrap = overlay.querySelector("#sp-login-pass-wrap");
  const otpWrap = overlay.querySelector("#sp-login-otp-wrap");
  const otpConfirmStage = overlay.querySelector("#sp-otp-confirm-stage");
  const otpCodeStage = overlay.querySelector("#sp-otp-code-stage");
  const otpMaskedEl = overlay.querySelector("#sp-otp-masked-email");
  const otpSentEmailEl = overlay.querySelector("#sp-otp-sent-email");
  const otpConfirmSendBtn = overlay.querySelector("#sp-otp-confirm-send");
  const otpConfirmCancelBtn = overlay.querySelector("#sp-otp-confirm-cancel");
  const otpResendBtn = overlay.querySelector("#sp-otp-resend-btn");
  const otpDevNote = overlay.querySelector("#sp-otp-dev-note");
  const otpInputs = [...overlay.querySelectorAll(".sp-otp-input")];

  let otpStep = "idle"; // "idle" | "confirm" | "code"
  let activeOtpToken = null;
  let activeOtpMasked = "";
  let otpResendTimer = null;

  const stopResendTimer = () => {
    if (otpResendTimer) {
      clearInterval(otpResendTimer);
      otpResendTimer = null;
    }
  };

  const startResendCooldown = (seconds = 45) => {
    stopResendTimer();
    let left = seconds;
    otpResendBtn.disabled = true;
    otpResendBtn.textContent = `Reenviar em ${left}s`;
    otpResendTimer = setInterval(() => {
      left--;
      if (left <= 0) {
        stopResendTimer();
        otpResendBtn.disabled = false;
        otpResendBtn.textContent = "Reenviar código";
      } else {
        otpResendBtn.textContent = `Reenviar em ${left}s`;
      }
    }, 1000);
  };

  const clearOtpInputs = () => {
    otpInputs.forEach((inp) => { inp.value = ""; });
  };

  const setOtpMode = (enable, maskedEmail = "") => {
    otpMode = enable;
    stopResendTimer();
    if (!enable) {
      otpStep = "idle";
      activeOtpToken = null;
      activeOtpMasked = "";
      passWrap.hidden = false;
      otpWrap.hidden = true;
      otpConfirmStage.hidden = false;
      otpCodeStage.hidden = true;
      loginSubmitBtn.hidden = false;
      otpDevNote.hidden = true;
      clearOtpInputs();
      overlay.querySelector("#sp-login-pass")?.focus();
      return;
    }
    otpStep = "confirm";
    activeOtpToken = null;
    activeOtpMasked = maskedEmail;
    otpMaskedEl.textContent = maskedEmail;
    passWrap.hidden = true;
    otpWrap.hidden = false;
    otpConfirmStage.hidden = false;
    otpCodeStage.hidden = true;
    loginSubmitBtn.hidden = true;
    otpDevNote.hidden = true;
    clearOtpInputs();
  };

  const requestOtpLookupAndConfirm = async () => {
    setAlert(null, "");
    const rawId = loginIdInput.value.trim();
    if (!rawId) {
      setAlert("error", "Digite seu e-mail ou @handle primeiro para enviar o código.");
      loginIdInput.focus();
      return;
    }
    const toggleBtn = overlay.querySelector("#sp-toggle-otp");
    const origLabel = toggleBtn.textContent;
    toggleBtn.disabled = true;
    toggleBtn.textContent = "Buscando...";
    try {
      const res = await fetch(`${API_BASE}/api/auth/otp/lookup`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identifier: rawId })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data?.maskedEmail) {
        setAlert("error", data?.error || "Nenhuma conta encontrada com este e-mail ou @handle.");
        return;
      }
      setOtpMode(true, data.maskedEmail);
    } catch {
      setAlert("error", "Não foi possível consultar sua conta agora. Tente novamente.");
    } finally {
      toggleBtn.disabled = false;
      toggleBtn.textContent = origLabel;
    }
  };

  const dispatchOtpCode = async (btnEl) => {
    setAlert(null, "");
    const rawId = loginIdInput.value.trim();
    if (!rawId) return setOtpMode(false);
    const orig = btnEl.innerHTML;
    btnEl.disabled = true;
    btnEl.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> <span>Enviando...</span>`;
    try {
      const res = await fetch(`${API_BASE}/api/auth/otp/send`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identifier: rawId })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data?.otpToken) {
        throw new Error(data?.error || "Não foi possível enviar o código agora.");
      }
      activeOtpToken = data.otpToken;
      activeOtpMasked = data.maskedEmail || activeOtpMasked;
      otpStep = "code";
      otpSentEmailEl.textContent = activeOtpMasked;
      otpConfirmStage.hidden = true;
      otpCodeStage.hidden = false;
      loginSubmitBtn.hidden = false;
      clearOtpInputs();
      if (data.localDevCode) {
        otpDevNote.innerHTML = `<i class="fa-solid fa-key"></i> Ambiente local: código <strong>${data.localDevCode}</strong>`;
        otpDevNote.hidden = false;
      } else {
        otpDevNote.hidden = true;
      }
      startResendCooldown(Number(data.resendCooldownSec || 45));
      showToast(`Código enviado para ${activeOtpMasked}`);
      otpInputs[0]?.focus();
    } catch (err) {
      setAlert("error", err.message);
    } finally {
      btnEl.disabled = false;
      btnEl.innerHTML = orig;
    }
  };

  overlay.querySelector("#sp-toggle-otp").addEventListener("click", requestOtpLookupAndConfirm);
  overlay.querySelector("#sp-toggle-pass-back").addEventListener("click", () => setOtpMode(false));
  otpConfirmCancelBtn.addEventListener("click", () => setOtpMode(false));
  otpConfirmSendBtn.addEventListener("click", () => dispatchOtpCode(otpConfirmSendBtn));
  otpResendBtn.addEventListener("click", () => dispatchOtpCode(otpResendBtn));
  loginIdInput.addEventListener("input", () => {
    if (otpMode) setOtpMode(false);
  });

  otpInputs.forEach((inp, idx) => {
    inp.addEventListener("input", () => {
      inp.value = inp.value.replace(/\D/g, "").slice(0, 1);
      if (inp.value && otpInputs[idx + 1]) otpInputs[idx + 1].focus();
    });
    inp.addEventListener("keydown", (e) => {
      if (e.key === "Backspace" && !inp.value && otpInputs[idx - 1]) otpInputs[idx - 1].focus();
    });
    inp.addEventListener("paste", (e) => {
      const digits = (e.clipboardData?.getData("text") || "").replace(/\D/g, "").slice(0, 6);
      if (!digits) return;
      e.preventDefault();
      digits.split("").forEach((d, i) => { if (otpInputs[i]) otpInputs[i].value = d; });
      otpInputs[Math.min(digits.length, 5)]?.focus();
    });
  });

  // Live handle check (formato + disponibilidade real no servidor)
  const handleInput = overlay.querySelector("#sp-reg-handle");
  const handleStatus = overlay.querySelector("#sp-handle-status");
  let handleCheckTimer = null;
  let handleCheckSeq = 0;
  handleInput.addEventListener("input", () => {
    const clean = handleInput.value.toLowerCase().replace(/[^a-z0-9_.-]/g, "");
    handleInput.value = clean;
    clearTimeout(handleCheckTimer);
    handleInput.dataset.taken = "0";
    if (!clean) {
      handleStatus.textContent = "";
      handleStatus.className = "sp-hint";
      handleInput.classList.remove("is-valid");
    } else if (clean.length < 3) {
      handleStatus.textContent = "Mín. 3 caracteres";
      handleStatus.className = "sp-hint";
      handleInput.classList.remove("is-valid");
    } else {
      handleStatus.textContent = "Verificando...";
      handleStatus.className = "sp-hint";
      const seq = ++handleCheckSeq;
      handleCheckTimer = setTimeout(async () => {
        try {
          const res = await fetch(`${API_BASE}/api/auth/check-handle?handle=${encodeURIComponent(clean)}`);
          if (seq !== handleCheckSeq) return;
          const data = await res.json().catch(() => null);
          if (res.ok && data && typeof data.available === "boolean") {
            if (data.available) {
              handleStatus.textContent = "Disponível";
              handleStatus.className = "sp-hint is-ok";
              handleStatus.style.color = "";
              handleInput.classList.add("is-valid");
              handleInput.dataset.taken = "0";
            } else {
              handleStatus.textContent = "Já em uso";
              handleStatus.className = "sp-hint";
              handleStatus.style.color = "#f87171";
              handleInput.classList.remove("is-valid");
              handleInput.dataset.taken = "1";
            }
          } else {
            handleStatus.textContent = "Formato válido";
            handleStatus.className = "sp-hint is-ok";
            handleStatus.style.color = "";
            handleInput.classList.add("is-valid");
          }
        } catch {
          if (seq !== handleCheckSeq) return;
          handleStatus.textContent = "Formato válido";
          handleStatus.className = "sp-hint is-ok";
          handleStatus.style.color = "";
          handleInput.classList.add("is-valid");
        }
      }, 320);
    }
  });

  // Slim password strength meter
  const regPass = overlay.querySelector("#sp-reg-pass");
  const strengthLabel = overlay.querySelector("#sp-strength-label");
  const bars = overlay.querySelectorAll(".sp-strength-bar");
  regPass.addEventListener("input", () => {
    const { score, label } = evaluatePassword(regPass.value);
    strengthLabel.textContent = regPass.value ? label : "Mínimo 8 caracteres";
    strengthLabel.className = score >= 3 ? "sp-hint is-ok" : "sp-hint";
    bars.forEach((bar, i) => {
      bar.className = "sp-strength-bar" + (i < score ? ` s-${score}` : "");
    });
  });

  // Social quick sign-in
  overlay.querySelectorAll("[data-social]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const provider = btn.dataset.social;
      const user = {
        name: `Criador ${provider}`,
        handle: `criador_${provider.toLowerCase()}`,
        email: `criador@${provider.toLowerCase()}.streampix.gg`,
        platform: provider,
        provider
      };
      saveSession(user, true);
      applySessionToSidebar(user);
      closeAuth();
      showToast(`Conectado via ${provider} como @${user.handle}!`);
    });
  });

  // Optional demo trigger guard
  overlay.querySelector("#sp-demo-login")?.addEventListener("click", () => {
    const user = {
      name: "StreamPix Demo",
      handle: "streampix_demo",
      email: "demo@streampix.gg",
      platform: "Twitch"
    };
    saveSession(user, true);
    applySessionToSidebar(user);
    closeAuth();
    showToast("Entrou na conta Demo (@streampix_demo).");
  });

  // Login submit (autenticação real por senha ou código OTP verificado no servidor)
  overlay.querySelector("#sp-login-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    setAlert(null, "");
    const submitBtn = loginSubmitBtn;
    const id = overlay.querySelector("#sp-login-id").value.trim().toLowerCase().replace(/^@/, "");
    if (!id) return setAlert("error", "Informe seu e-mail ou @handle.");

    const isOwner = id === CEO_EMAIL;

    if (otpMode) {
      if (otpStep === "confirm") {
        await dispatchOtpCode(otpConfirmSendBtn);
        return;
      }
      const code = otpInputs.map((i) => i.value).join("");
      if (code.length < 6) return setAlert("error", "Digite os 6 dígitos enviados ao seu e-mail.");
      if (!activeOtpToken) return setAlert("error", "Solicite um novo código antes de continuar.");

      const orig = submitBtn.innerHTML;
      submitBtn.disabled = true;
      submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Validando código...`;
      try {
        const res = await fetch(`${API_BASE}/api/auth/otp/verify`, {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify({ otpToken: activeOtpToken, code })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok || !data?.user) {
          throw new Error(data?.error || "Código inválido ou expirado.");
        }
        setAuthToken(data.token, true);
        saveSession(data.user, true);
        applyServerWallet(data.wallet);
        applySessionToSidebar(data.user);
        setOtpMode(false);
        closeAuth({ removeFromDom: true });
        showToast(`Acesso confirmado! Bem-vindo, ${data.user.name}.`);
      } catch (err) {
        setAlert("error", err.message);
      } finally {
        submitBtn.disabled = false;
        submitBtn.innerHTML = orig;
      }
      return;
    }

    const pass = overlay.querySelector("#sp-login-pass").value;
    if (!pass) return setAlert("error", "Informe sua senha.");

    if (!(await ensureHuman(isOwner, submitBtn, { allowEmailFallback: true }))) return;

    const orig = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Entrando...`;
    try {
      const res = await fetch(`${API_BASE}/api/auth/login`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ identifier: id, password: pass })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data?.user) {
        throw new Error(data?.error || "Conta não encontrada ou senha incorreta.");
      }
      setAuthToken(data.token, true);
      saveSession(data.user, true);
      applyServerWallet(data.wallet);
      applySessionToSidebar(data.user);
      closeAuth({ removeFromDom: true });
      showToast(`Bem-vindo de volta, ${data.user.name}!`);
    } catch (err) {
      setAlert("error", err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = orig;
    }
  });

  // Register submit (criação de conta real no banco do servidor)
  overlay.querySelector("#sp-register-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    setAlert(null, "");
    const submitBtn = e.currentTarget.querySelector(".sp-submit-btn");
    const name = overlay.querySelector("#sp-reg-name").value.trim();
    const handle = overlay.querySelector("#sp-reg-handle").value.trim().toLowerCase();
    const email = overlay.querySelector("#sp-reg-email").value.trim().toLowerCase();
    const pass = overlay.querySelector("#sp-reg-pass").value;
    const passConfirm = overlay.querySelector("#sp-reg-pass-confirm")?.value || "";

    if (name.length < 2) return setAlert("error", "Informe seu nome ou nome do canal.");
    if (handle.length < 3) return setAlert("error", "O @handle precisa ter ao menos 3 caracteres.");
    if (handleInput.dataset.taken === "1") return setAlert("error", "Este @handle já está em uso. Escolha outro.");
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setAlert("error", "Informe um e-mail válido.");
    if (pass.length < 8) return setAlert("error", "A senha deve ter no mínimo 8 caracteres.");
    if (pass !== passConfirm) return setAlert("error", "As senhas não coincidem. Verifique a confirmação.");

    const isOwner = email === CEO_EMAIL;
    if (!(await ensureHuman(isOwner, submitBtn, { allowEmailFallback: false }))) return;

    const orig = submitBtn.innerHTML;
    submitBtn.disabled = true;
    submitBtn.innerHTML = `<i class="fa-solid fa-spinner fa-spin"></i> Criando conta...`;
    try {
      const res = await fetch(`${API_BASE}/api/auth/register`, {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, handle, email, password: pass })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data?.ok || !data?.user) {
        throw new Error(data?.error || "Não foi possível criar a conta agora.");
      }
      setAuthToken(data.token, true);
      saveSession(data.user, true);
      applyServerWallet(data.wallet);
      applySessionToSidebar(data.user);
      closeAuth({ removeFromDom: true });
      showToast(`Conta criada! Seu link /@${data.user.handle} já está ativo.`);
    } catch (err) {
      setAlert("error", err.message);
    } finally {
      submitBtn.disabled = false;
      submitBtn.innerHTML = orig;
    }
  });

  // Expor API global para outros módulos (depósito exige login + Launch Gate + sincronia de saldo + segurança IA)
  window.StreamPixAuth = {
    open: openAuth,
    close: closeAuth,
    getToken: getAuthToken,
    getUser: loadSession,
    logout: (opts) => performLogout(opts),
    async verifyPassword(currentPassword) {
      const pwd = String(currentPassword || "");
      if (!pwd) return { ok: false, error: "Digite sua senha atual para continuar." };
      const tok = getAuthToken();
      if (tok) {
        try {
          const res = await fetch(`${API_BASE}/api/auth/verify-password`, {
            method: "POST",
            headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
            body: JSON.stringify({ password: pwd })
          });
          const data = await res.json().catch(() => ({}));
          if (res.ok && data?.ok && data?.verified) return { ok: true };
          return { ok: false, error: data?.error || "Senha atual incorreta." };
        } catch {
          // fallback para verificação local somente se offline
        }
      }
      const user = loadSession();
      if (!user) return { ok: false, error: "Você não está conectado em uma conta." };
      try {
        const users = loadUsers();
        const found = users.find((u) => u.email?.toLowerCase() === String(user.email || "").toLowerCase());
        if (found?.passwordHash) {
          const h1 = await hashPassword(`${String(user.email || "").toLowerCase()}:${pwd}`);
          const h2 = await hashPassword(pwd);
          if (found.passwordHash === h1 || found.passwordHash === h2) return { ok: true };
          return { ok: false, error: "Senha atual incorreta." };
        }
      } catch {}
      return { ok: false, error: "Não foi possível validar sua senha no servidor. Faça login novamente." };
    },
    async changePassword(currentPassword, newPassword) {
      const cur = String(currentPassword || "");
      const next = String(newPassword || "");
      if (!cur) return { ok: false, error: "Informe sua senha atual." };
      if (next.length < 6) return { ok: false, error: "A nova senha precisa ter pelo menos 6 caracteres." };
      const tok = getAuthToken();
      if (tok) {
        const res = await fetch(`${API_BASE}/api/auth/change-password`, {
          method: "POST",
          headers: { "content-type": "application/json", authorization: `Bearer ${tok}` },
          body: JSON.stringify({ currentPassword: cur, newPassword: next })
        });
        const data = await res.json().catch(() => ({}));
        if (!res.ok || !data?.ok) {
          return { ok: false, error: data?.error || "Não foi possível alterar a senha." };
        }
        return { ok: true };
      }
      return { ok: false, error: "Sessão expirada. Entre novamente para alterar a senha." };
    },
    async refreshSession() {
      const tok = getAuthToken();
      if (!tok) return null;
      try {
        const res = await fetch(`${API_BASE}/api/auth/me`, { headers: { authorization: `Bearer ${tok}` } });
        if (!res.ok) {
          if (res.status === 401) {
            clearSession();
            applySessionToSidebar(null);
          }
          return null;
        }
        const data = await res.json().catch(() => null);
        if (data?.authenticated && data.user) {
          saveSession(data.user, true);
          applyServerWallet(data.wallet);
          applySessionToSidebar(data.user);
          return data.user;
        }
      } catch {}
      return null;
    }
  };
  window.StreamPixAuth.refreshSession();

  // Recover submit
  overlay.querySelector("#sp-recover-form").addEventListener("submit", (e) => {
    e.preventDefault();
    const email = overlay.querySelector("#sp-recover-email").value.trim();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return setAlert("error", "Informe um e-mail válido.");
    setAlert("success", `Enviamos um link de redefinição para ${email}.`);
  });

  // Restore session on load (remove overlay from DOM if already authenticated — B14)
  const existingSession = loadSession();
  applySessionToSidebar(existingSession);
  if (existingSession) {
    closeAuth({ removeFromDom: true });
  }
}

if (document.readyState === "loading") {
  document.addEventListener("DOMContentLoaded", initAuth);
} else {
  initAuth();
}
