// StreamPix — Landing Pública para Visitantes Deslogados (Lote 0 · Lançamento 25/12/2026)
// Substitui a antiga intro obrigatória e o painel falso para deslogados.
// Fonte única de verdade: window.STREAMPIX_TRUTH (product-truth.js)
(function () {
  const TRUTH = window.STREAMPIX_TRUTH || {
    brandName: "StreamPix",
    operatorName: "Investech Softwares",
    publicDomain: "streampix.investechsoftwares.com",
    launch: { dateLabel: "25/12/2026", humanLabel: "25 de dezembro de 2026" },
    fees: { pixMpPercent: 0.99, pixPlatformLowPercent: 0.20, pixPlatformHighPercent: 0.05, pixTotalLowPercent: 1.19, pixTotalHighPercent: 1.04, highThresholdBrl: 100, streamPixPayPercent: 0 },
    sla: { withdraw: "até 1 dia útil", autoTransfer: "até 1 dia útil" },
    flags: { CDI_YIELD_ENABLED: false },
    support: { discordUrl: "https://discord.gg/NVTPPpkeCD", email: "" },
    legal: { companyLegalName: "", cnpj: "", address: "", domainRelation: "StreamPix é operado pela Investech Softwares no domínio streampix.investechsoftwares.com." },
    calcPixExample(v) { const pct = v >= 100 ? 1.04 : 1.19; const fee = Math.round(v * pct) / 100; return { grossBrl: v, pct, fee, net: Math.round((v - fee) * 100) / 100 }; }
  };

  let landingEl = null;

  function fmtBRL(n) {
    return "R$ " + Number(n || 0).toLocaleString("pt-BR", { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  }

  function isLoggedIn() {
    try {
      const user = window.StreamPixAuth?.getCurrentUser?.() || window.StreamPixAuth?.getUser?.();
      if (user && (user.id || user.email)) return true;
      const tok = localStorage.getItem("streampix-auth-token-v1") || sessionStorage.getItem("streampix-auth-token-v1");
      const sess = localStorage.getItem("streampix-auth-session-v1") || sessionStorage.getItem("streampix-auth-session-v1");
      return Boolean(tok && sess && sess !== "null");
    } catch {
      return false;
    }
  }

  function openAuth(mode = "register") {
    if (window.StreamPixAuth?.open) {
      window.StreamPixAuth.open(mode);
      return;
    }
    const trigger = document.querySelector("[data-sp-login-trigger], #profile-login-btn");
    if (trigger) trigger.click();
  }

  function buildLandingHtml() {
    const ex50 = TRUTH.calcPixExample(50);
    const ex100 = TRUTH.calcPixExample(100);
    const legalBits = [TRUTH.legal.companyLegalName, TRUTH.legal.cnpj ? `CNPJ: ${TRUTH.legal.cnpj}` : "", TRUTH.legal.address].filter(Boolean);
    const supportEmailHtml = TRUTH.support.email
      ? `<a href="mailto:${TRUTH.support.email}">${TRUTH.support.email}</a>`
      : "";

    return `
      <header class="spl-header">
        <div class="spl-wrap spl-header-inner">
          <a href="/" class="spl-brand" aria-label="StreamPix Início">
            <img src="streampix-mark.png" alt="" width="30" height="30">
            <span>StreamPix</span>
          </a>
          <nav class="spl-nav" aria-label="Navegação principal">
            <a href="#spl-como-funciona">Como funciona</a>
            <a href="#spl-diferenciais">Recursos</a>
            <a href="#spl-taxas">Taxas</a>
            <a href="/ajuda">Suporte</a>
          </nav>
          <div class="spl-header-cta">
            <button type="button" class="spl-btn spl-btn-ghost" data-spl-auth="login">Entrar</button>
            <button type="button" class="spl-btn spl-btn-primary" data-spl-auth="register">Criar minha página grátis</button>
          </div>
        </div>
      </header>

      <main class="spl-main">
        <section class="spl-hero">
          <div class="spl-wrap spl-hero-grid">
            <div class="spl-hero-copy">
              <span class="spl-badge">
                <i class="fa-solid fa-calendar-check" aria-hidden="true"></i>
                Lançamento em ${TRUTH.launch.dateLabel} · Cadastro aberto
              </span>
              <h1>Receba doações via Pix na sua live, com alerta na tela e voz de IA</h1>
              <p class="spl-lead">
                Crie sua página pública em <strong>${TRUTH.publicDomain}/@seucanal</strong>, conecte alertas e QR Code no OBS Studio em minutos e escolha receber na conta ou direto na sua chave Pix via <strong>AutoTransfer</strong> (${TRUTH.sla.autoTransfer}).
              </p>
              <div class="spl-hero-actions">
                <button type="button" class="spl-btn spl-btn-primary spl-btn-lg" data-spl-auth="register">
                  <i class="fa-solid fa-rocket" aria-hidden="true"></i> Criar minha página grátis
                </button>
                <button type="button" class="spl-btn spl-btn-outline spl-btn-lg" data-spl-auth="login">
                  Entrar na minha conta
                </button>
              </div>
              <div class="spl-trust-strip" aria-label="Sinais de confiança">
                <span><i class="fa-solid fa-shield-halved" aria-hidden="true"></i> Pix processado via Mercado Pago</span>
                <span><i class="fa-solid fa-percent" aria-hidden="true"></i> Pix 1,19% (&lt; R$ 100) ou 1,04% (≥ R$ 100)</span>
                <span><i class="fa-solid fa-wallet" aria-hidden="true"></i> Taxa 0% usando saldo StreamPix Pay</span>
              </div>
            </div>

            <div class="spl-hero-card" aria-label="Prévia ilustrativa de alerta na live">
              <div class="spl-demo-tag">Prévia ilustrativa · Alerta OBS</div>
              <div class="spl-demo-alert">
                <div class="spl-demo-icon"><img src="streampix-mark.png" alt=""></div>
                <div class="spl-demo-body">
                  <div class="spl-demo-top">
                    <strong>@apoiador</strong>
                    <span class="spl-demo-val">R$ 50,00</span>
                  </div>
                  <p>“Bora bater a meta de hoje na live! Tamo junto!”</p>
                  <span class="spl-demo-voice"><i class="fa-solid fa-volume-high" aria-hidden="true"></i> Leitura por voz de IA em PT-BR</span>
                </div>
              </div>
              <div class="spl-demo-meta">
                <div><span>Página do criador</span><strong>${TRUTH.publicDomain}/@seucanal</strong></div>
                <div><span>Prazo de repasse</span><strong>${TRUTH.sla.withdraw}</strong></div>
              </div>
            </div>
          </div>
        </section>

        <section class="spl-section" id="spl-como-funciona">
          <div class="spl-wrap">
            <div class="spl-sec-head">
              <span class="spl-kicker">Simples de começar</span>
              <h2>Como funciona em 3 passos</h2>
            </div>
            <div class="spl-steps-grid">
              <article class="spl-card">
                <span class="spl-step-num">1</span>
                <h3>Crie sua conta e escolha seu @</h3>
                <p>Cadastro gratuito já aberto. Personalize sua página pública de doações com foto, bio e valores mínimos.</p>
              </article>
              <article class="spl-card">
                <span class="spl-step-num">2</span>
                <h3>Adicione o link ao OBS Studio</h3>
                <p>Cole a URL transparente de Alertas e QR Code como fonte de navegador no OBS. Tudo atualiza em tempo real.</p>
              </article>
              <article class="spl-card">
                <span class="spl-step-num">3</span>
                <h3>Receba via Pix ou saldo</h3>
                <p>Acompanhe cada apoio na live com voz de IA e receba no saldo ou diretamente na sua chave Pix (${TRUTH.sla.withdraw}).</p>
              </article>
            </div>
          </div>
        </section>

        <section class="spl-section spl-section-alt" id="spl-diferenciais">
          <div class="spl-wrap">
            <div class="spl-sec-head">
              <span class="spl-kicker">Feito para criadores</span>
              <h2>O que o StreamPix entrega no lançamento</h2>
            </div>
            <div class="spl-features-grid">
              <article class="spl-card">
                <i class="fa-solid fa-bell spl-ico" aria-hidden="true"></i>
                <h3>Alertas OBS &amp; Voz de IA</h3>
                <p>Alertas transparentes sem fundo com 8 vozes em português, personalização visual e simulação ao vivo no painel.</p>
              </article>
              <article class="spl-card">
                <i class="fa-solid fa-qrcode spl-ico" aria-hidden="true"></i>
                <h3>Página Pública &amp; QR Code</h3>
                <p>Link único para sua comunidade apoiar por texto, áudio ou ambos, com QR Code pronto para overlay no OBS.</p>
              </article>
              <article class="spl-card">
                <i class="fa-solid fa-bolt spl-ico" aria-hidden="true"></i>
                <h3>Ações Autônomas</h3>
                <p>Configure a StreamPix IA em modo assistido para ajudar na gestão do painel e disparar ações integradas às suas lives.</p>
              </article>
              <article class="spl-card">
                <i class="fa-solid fa-money-bill-transfer spl-ico" aria-hidden="true"></i>
                <h3>AutoTransfer ou Saldo</h3>
                <p>Ative o AutoTransfer para enviar cada doação para sua chave Pix (${TRUTH.sla.autoTransfer}), ou mantenha saldo na conta.</p>
              </article>
            </div>
          </div>
        </section>

        <section class="spl-section" id="spl-taxas">
          <div class="spl-wrap">
            <div class="spl-sec-head">
              <span class="spl-kicker">Transparência total</span>
              <h2>Quanto custa usar o StreamPix</h2>
              <p class="spl-sec-sub">Sem mensalidade e sem letras miúdas. Veja exatamente quanto o criador recebe em cada método.</p>
            </div>

            <div class="spl-fee-cards">
              <article class="spl-card spl-fee-card">
                <div class="spl-fee-head">
                  <h3>Doação via Pix externo</h3>
                  <span class="spl-fee-pill">1,19% ou 1,04%</span>
                </div>
                <p>Processado via Mercado Pago, sem IOF:</p>
                <ul class="spl-list">
                  <li><strong>Abaixo de R$ 100,00:</strong> 1,19% total (0,99% Pix + 0,20% StreamPix)</li>
                  <li><strong>A partir de R$ 100,00:</strong> 1,04% total (0,99% Pix + 0,05% StreamPix)</li>
                </ul>
              </article>

              <article class="spl-card spl-fee-card is-highlight">
                <div class="spl-fee-head">
                  <h3>StreamPix Pay (com saldo na conta)</h3>
                  <span class="spl-fee-pill is-green">0% · Taxa zero</span>
                </div>
                <p>Taxa zero <strong>exclusivamente</strong> quando o apoiador paga utilizando saldo já disponível em sua conta StreamPix.</p>
                <ul class="spl-list">
                  <li><strong>Saque e AutoTransfer:</strong> liquidação em <strong>${TRUTH.sla.withdraw}</strong>.</li>
                  <li>Valor líquido exibido antes da confirmação de toda operação.</li>
                </ul>
              </article>
            </div>

            <div class="spl-table-wrap" role="region" aria-label="Exemplos práticos de taxas">
              <table class="spl-table">
                <thead>
                  <tr>
                    <th>Exemplo de doação</th>
                    <th>Método</th>
                    <th>Taxa aplicada</th>
                    <th>Criador recebe</th>
                  </tr>
                </thead>
                <tbody>
                  <tr>
                    <td><strong>${fmtBRL(ex50.grossBrl)}</strong></td>
                    <td>Pix externo (Mercado Pago)</td>
                    <td>1,19% (${fmtBRL(ex50.fee)})</td>
                    <td><strong class="spl-val-ok">${fmtBRL(ex50.net)}</strong></td>
                  </tr>
                  <tr>
                    <td><strong>${fmtBRL(ex50.grossBrl)}</strong></td>
                    <td>StreamPix Pay (saldo já na conta)</td>
                    <td>0% (R$ 0,00)</td>
                    <td><strong class="spl-val-ok">${fmtBRL(ex50.grossBrl)}</strong></td>
                  </tr>
                  <tr>
                    <td><strong>${fmtBRL(ex100.grossBrl)}</strong></td>
                    <td>Pix externo (Mercado Pago)</td>
                    <td>1,04% (${fmtBRL(ex100.fee)})</td>
                    <td><strong class="spl-val-ok">${fmtBRL(ex100.net)}</strong></td>
                  </tr>
                  <tr>
                    <td><strong>${fmtBRL(ex100.grossBrl)}</strong></td>
                    <td>StreamPix Pay (saldo já na conta)</td>
                    <td>0% (R$ 0,00)</td>
                    <td><strong class="spl-val-ok">${fmtBRL(ex100.grossBrl)}</strong></td>
                  </tr>
                </tbody>
              </table>
            </div>
            <p class="spl-sec-sub" style="margin-top:12px;font-size:12.5px;text-align:center;">
              Arredondamento padrão em centavos por componente (Pix 0,99% + StreamPix 0,20% ou 0,05%), aplicado de forma idêntica na simulação, no checkout e no crédito líquido.
            </p>
          </div>
        </section>

        <section class="spl-section spl-cta-band">
          <div class="spl-wrap spl-cta-inner">
            <div>
              <h2>Pronto para configurar sua página antes de ${TRUTH.launch.dateLabel}?</h2>
              <p>O cadastro pessoal já está aberto. Configure seus alertas e link público em poucos minutos.</p>
            </div>
            <button type="button" class="spl-btn spl-btn-primary spl-btn-lg" data-spl-auth="register">
              Criar minha página grátis
            </button>
          </div>
        </section>
      </main>

      <footer class="spl-footer">
        <div class="spl-wrap spl-footer-grid">
          <div>
            <div class="spl-brand">
              <img src="streampix-mark.png" alt="" width="24" height="24">
              <span>StreamPix</span>
            </div>
            <p class="spl-footer-copy">${TRUTH.legal.domainRelation}</p>
            ${legalBits.length ? `<p class="spl-footer-copy">${legalBits.join(" · ")}</p>` : ""}
          </div>
          <div class="spl-footer-col">
            <strong>Legal</strong>
            <a href="/termos">Termos de Uso</a>
            <a href="/privacidade">Política de Privacidade (LGPD)</a>
          </div>
          <div class="spl-footer-col">
            <strong>Suporte</strong>
            <a href="${TRUTH.support.discordUrl}" target="_blank" rel="noopener noreferrer">Discord Oficial</a>
            <a href="/ajuda">Central de Ajuda &amp; Formulário</a>
            ${supportEmailHtml}
          </div>
        </div>
      </footer>
    `;
  }

  function setAppShellVisibility(showLanding) {
    const appShell = document.querySelector("body > main:not(.spl-main), .app-shell");
    if (appShell) {
      appShell.hidden = showLanding;
      if (showLanding) appShell.setAttribute("inert", "");
      else appShell.removeAttribute("inert");
    }
    document.documentElement.classList.toggle("sp-landing-active", showLanding);
    document.body.classList.toggle("sp-landing-active", showLanding);
    document.documentElement.classList.remove("sp-gate-locked");
    document.body.classList.remove("sp-gate-locked");
  }

  function ensureLanding() {
    if (!landingEl) {
      landingEl = document.createElement("div");
      landingEl.id = "sp-public-landing";
      landingEl.className = "spl-root";
      landingEl.innerHTML = buildLandingHtml();
      document.body.prepend(landingEl);
      landingEl.querySelectorAll("[data-spl-auth]").forEach((btn) => {
        btn.addEventListener("click", () => openAuth(btn.getAttribute("data-spl-auth") || "register"));
      });
    }
    return landingEl;
  }

  function syncLandingState() {
    const logged = isLoggedIn();
    const el = ensureLanding();
    el.hidden = logged;
    setAppShellVisibility(!logged);
  }

  // API compatível com código legado sem jamais bloquear usuário logado com intro/timer
  window.StreamPixComingGate = {
    isLocked: () => !isLoggedIn(),
    showLanding: () => {
      const el = ensureLanding();
      el.hidden = false;
      setAppShellVisibility(true);
    },
    hideLanding: () => {
      if (landingEl) landingEl.hidden = true;
      setAppShellVisibility(false);
    },
    refresh: syncLandingState
  };

  window.addEventListener("streampix:auth-change", () => syncLandingState());

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", syncLandingState);
  } else {
    syncLandingState();
  }
})();
