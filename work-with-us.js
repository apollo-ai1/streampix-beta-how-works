// StreamPix / Investech — DevTools Easter Egg ("WORK WITH US") & Recruitment Portal
(function () {
  if (typeof window === "undefined" || window.__STREAMPIX_WWU_INIT__) return;
  window.__STREAMPIX_WWU_INIT__ = true;

  const DISCORD_URL = (window.STREAMPIX_TRUTH && window.STREAMPIX_TRUTH.support && window.STREAMPIX_TRUTH.support.discordUrl)
    || "https://discord.gg/NVTPPpkeCD";

  const AREA_SECTIONS = [
    {
      title: "Produto, Design & Crescimento",
      icon: "fa-solid fa-wand-magic-sparkles",
      items: [
        { id: "Marketing", icon: "fa-solid fa-bullhorn", desc: "Aquisição, campanhas, branding e posicionamento com criadores." },
        { id: "Interface", icon: "fa-solid fa-palette", desc: "UI/UX, design system, micro-interações e experiência mobile/desktop." },
        { id: "SEO e Otimização de Buscas", icon: "fa-solid fa-magnifying-glass-chart", desc: "Indexação, performance web, conteúdo orgânico e crescimento em buscas." }
      ]
    },
    {
      title: "Engenharia, Dados & Segurança",
      icon: "fa-solid fa-microchip",
      items: [
        { id: "Cibersegurança", icon: "fa-solid fa-shield-halved", desc: "AppSec, antifraude, proteção de APIs, auditoria e defesa ativa." },
        { id: "Arquitetura e Engenharia dos Dados", icon: "fa-solid fa-database", desc: "Infraestrutura escalável, pipelines, banco de dados e telemetria." },
        { id: "Algoritmo", icon: "fa-solid fa-brain", desc: "IA autônoma, biometria anti-bot, automação e sistemas inteligentes." }
      ]
    },
    {
      title: "Comunidade, Parcerias & Capital",
      icon: "fa-solid fa-people-group",
      items: [
        { id: "Parcerias & Marcas", icon: "fa-solid fa-handshake", desc: "Marcas, patrocínios, agências, co-marketing e integrações comerciais." },
        { id: "Moderação", icon: "fa-solid fa-gavel", desc: "Segurança da comunidade, suporte aos criadores e qualidade no Discord." },
        { id: "Criador de Conteúdo Proprietário", icon: "fa-solid fa-video", desc: "Lives, vídeos, demonstrações oficiais e rosto do StreamPix." },
        { id: "Investidor", icon: "fa-solid fa-chart-line", desc: "Parcerias estratégicas, capital e expansão da Investech." }
      ]
    }
  ];

  const COUNTRY_CODES = [
    { code: "+55", label: "🇧🇷 +55" },
    { code: "+1", label: "🇺🇸 +1" },
    { code: "+351", label: "🇵🇹 +351" },
    { code: "+44", label: "🇬🇧 +44" },
    { code: "+34", label: "🇪🇸 +34" },
    { code: "+54", label: "🇦🇷 +54" },
    { code: "+52", label: "🇲🇽 +52" },
    { code: "+49", label: "🇩🇪 +49" },
    { code: "+33", label: "🇫🇷 +33" },
    { code: "+81", label: "🇯🇵 +81" }
  ];

  const EXPERIENCE_OPTIONS = [
    "Menos de 1 ano",
    "1 ano ou mais",
    "2 anos",
    "3 anos",
    "4 anos",
    "5 anos",
    "6 anos",
    "7 anos",
    "8 anos",
    "9 anos",
    "10 anos ou mais"
  ];

  const AVAILABILITY_OPTIONS = [
    { value: "Mais de dia", icon: "fa-solid fa-sun" },
    { value: "De noite", icon: "fa-solid fa-moon" },
    { value: "De madrugada", icon: "fa-solid fa-star" }
  ];

  const ASCII_BANNER = [
    " __        _____  ____  _  __   __        _____ _____ _   _   _   _ ____  ",
    " \\ \\      / / _ \\|  _ \\| |/ /   \\ \\      / /_ _|_   _| | | | | | | / ___| ",
    "  \\ \\ /\\ / / | | | |_) | ' /     \\ \\ /\\ / / | |  | | | |_| | | | | \\___ \\ ",
    "   \\ V  V /| |_| |  _ <| . \\      \\ V  V /  | |  | | |  _  | | |_| |___) |",
    "    \\_/\\_/  \\___/|_| \\_\\_|\\_\\      \\_/\\_/  |___| |_| |_| |_|  \\___/|____/ "
  ].join("\n");

  let lastBannerAt = 0;
  function printWorkWithUsBanner(force = false) {
    const now = Date.now();
    if (!force && now - lastBannerAt < 3000) return;
    lastBannerAt = now;
    try {
      console.log(
        "%c" + ASCII_BANNER,
        "color:#14d3e0;font-weight:900;font-family:monospace;font-size:11px;line-height:1.15;text-shadow:0 0 12px rgba(20,211,224,0.45);"
      );
      console.log(
        "%c⚡ STREAMPIX · INVESTECH SOFTWARES",
        "color:#10b981;font-weight:800;font-size:14px;padding:4px 0;"
      );
      console.log(
        "%cCurioso o suficiente para abrir o console? Junte-se a nós para construir o StreamPix e o futuro da IA autônoma!",
        "color:#e2e8f0;font-size:12.5px;line-height:1.5;"
      );
      console.log(
        "%crun the code %cjoinStreamPix()%c here to join us.",
        "color:#94a3b8;font-size:12.5px;font-family:monospace;",
        "color:#04101c;background:#14d3e0;font-weight:800;font-size:12.5px;padding:2px 8px;border-radius:6px;font-family:monospace;",
        "color:#94a3b8;font-size:12.5px;font-family:monospace;"
      );
    } catch {}
  }

  // Trigger on load + DevTools shortcuts (Ctrl+Shift+C, Ctrl+Shift+I, Ctrl+Shift+J, F12) + DevTools resize heuristic
  printWorkWithUsBanner(true);

  window.addEventListener("keydown", (ev) => {
    const k = String(ev.key || "").toLowerCase();
    const isInspectShortcut =
      (ev.ctrlKey && ev.shiftKey && (k === "c" || k === "i" || k === "j")) ||
      (ev.metaKey && ev.altKey && (k === "c" || k === "i" || k === "j")) ||
      ev.key === "F12";
    if (isInspectShortcut) {
      setTimeout(() => printWorkWithUsBanner(true), 120);
    }
  }, true);

  let devtoolsOpenState = false;
  setInterval(() => {
    try {
      const wDiff = Math.abs((window.outerWidth || 0) - (window.innerWidth || 0));
      const hDiff = Math.abs((window.outerHeight || 0) - (window.innerHeight || 0));
      const isOpen = wDiff > 170 || hDiff > 170;
      if (isOpen && !devtoolsOpenState) {
        devtoolsOpenState = true;
        printWorkWithUsBanner(true);
      } else if (!isOpen) {
        devtoolsOpenState = false;
      }
    } catch {}
  }, 1500);

  // State for Modal
  const state = {
    open: false,
    step: 1, // 1 = areas, 2 = form, 3 = success
    selectedAreas: [],
    availability: [],
    links: [],
    attachments: [],
    submitting: false,
    error: "",
    result: null,
    form: {
      firstName: "",
      lastName: "",
      phoneCountryCode: "+55",
      phoneAreaCode: "",
      phoneNumber: "",
      email: "",
      experience: "",
      discordUsername: "",
      birthDate: "",
      companyName: "",
      partnershipType: "",
      about: ""
    }
  };

  let backdropEl = null;

  function esc(str) {
    return String(str || "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function formatSize(bytes) {
    const n = Number(bytes || 0);
    if (n < 1024) return `${n} B`;
    if (n < 1024 * 1024) return `${(n / 1024).toFixed(1)} KB`;
    return `${(n / (1024 * 1024)).toFixed(2)} MB`;
  }

  function iconForMime(type, name) {
    const t = String(type || "").toLowerCase();
    const n = String(name || "").toLowerCase();
    if (t.startsWith("image/")) return "fa-solid fa-image";
    if (t.startsWith("video/")) return "fa-solid fa-film";
    if (t.startsWith("audio/")) return "fa-solid fa-headphones";
    if (n.endsWith(".pdf")) return "fa-solid fa-file-pdf";
    if (/\.(zip|rar|7z|tar|gz)$/.test(n)) return "fa-solid fa-file-zipper";
    if (/\.(js|ts|py|php|html|css|json|md)$/.test(n)) return "fa-solid fa-file-code";
    return "fa-solid fa-file";
  }

  function ensureBackdrop() {
    if (backdropEl) return backdropEl;
    backdropEl = document.createElement("div");
    backdropEl.className = "wwu-backdrop";
    backdropEl.id = "streampix-wwu-backdrop";
    backdropEl.setAttribute("role", "dialog");
    backdropEl.setAttribute("aria-modal", "true");
    backdropEl.setAttribute("aria-label", "Trabalhe Conosco — StreamPix / Investech");
    backdropEl.addEventListener("click", (e) => {
      if (e.target === backdropEl) closeModal();
    });
    document.body.appendChild(backdropEl);
    window.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && state.open) closeModal();
    });
    return backdropEl;
  }

  function openAiInterview() {
    closeModal();
    // Try opening the StreamPix AI chat drawer/panel
    const chatTriggers = [
      document.querySelector("#mobile-chat-fab"),
      document.querySelector("[data-open-ai-chat]"),
      document.querySelector("#nav-ai-chat"),
      document.querySelector(".ai-fab"),
      document.querySelector("#open-mobile-chat")
    ].filter(Boolean);
    if (chatTriggers[0]) {
      try { chatTriggers[0].click(); } catch {}
    }
    setTimeout(() => {
      const input = document.querySelector("#mobile-chat-input");
      const form = document.querySelector("#mobile-chat-form");
      if (input) {
        const areasTxt = state.selectedAreas.length
          ? ` nas áreas de ${state.selectedAreas.join(", ")}`
          : "";
        input.value = `Quero colaborar e trabalhar com vocês no StreamPix${areasTxt}! Pode me fazer as perguntas da candidatura?`;
        input.dispatchEvent(new Event("input", { bubbles: true }));
        input.focus();
        if (form) {
          form.dispatchEvent(new Event("submit", { bubbles: true, cancelable: true }));
        }
      }
    }, 260);
  }

  async function handleFilesAdded(fileList) {
    const files = Array.from(fileList || []);
    if (!files.length) return;
    state.error = "";
    const remaining = Math.max(0, 8 - state.attachments.length);
    const slice = files.slice(0, remaining);

    for (const file of slice) {
      let dataUrl = "";
      if (file.type && file.type.startsWith("image/") && file.size <= 260 * 1024) {
        dataUrl = await new Promise((resolve) => {
          const reader = new FileReader();
          reader.onload = () => resolve(String(reader.result || ""));
          reader.onerror = () => resolve("");
          reader.readAsDataURL(file);
        });
      }
      state.attachments.push({
        name: file.name,
        type: file.type || "application/octet-stream",
        size: file.size || 0,
        dataUrl
      });
    }
    if (files.length > remaining) {
      state.error = "Limite máximo de 8 arquivos atingido. Os excedentes foram ignorados.";
    }
    render();
  }

  function captureFormInputs() {
    if (!backdropEl || state.step !== 2) return;
    const getVal = (id) => {
      const el = backdropEl.querySelector(`#${id}`);
      return el ? el.value : "";
    };
    state.form.firstName = getVal("wwu-first-name");
    state.form.lastName = getVal("wwu-last-name");
    state.form.phoneCountryCode = getVal("wwu-phone-ddi") || "+55";
    state.form.phoneAreaCode = getVal("wwu-phone-ddd");
    state.form.phoneNumber = getVal("wwu-phone-number");
    state.form.email = getVal("wwu-email");
    state.form.experience = getVal("wwu-experience");
    state.form.discordUsername = getVal("wwu-discord");
    state.form.birthDate = getVal("wwu-birthdate");
    state.form.companyName = getVal("wwu-company-name");
    state.form.partnershipType = getVal("wwu-partnership-type");
    state.form.about = getVal("wwu-about");
  }

  async function submitForm() {
    captureFormInputs();
    state.error = "";
    const f = state.form;
    if (!state.selectedAreas.length) {
      state.error = "Selecione pelo menos uma área de interesse.";
      render(); return;
    }
    if (!f.firstName.trim() || !f.lastName.trim()) {
      state.error = "Preencha seu Nome e Sobrenome.";
      render(); return;
    }
    if (!f.phoneNumber.trim() || f.phoneNumber.replace(/\D/g, "").length < 6) {
      state.error = "Informe um telefone válido com código do país e código de área.";
      render(); return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(f.email.trim())) {
      state.error = "Informe um e-mail para contato válido.";
      render(); return;
    }
    if (!state.availability.length) {
      state.error = "Selecione pelo menos um turno em Disponibilidade.";
      render(); return;
    }
    if (!f.experience) {
      state.error = "Selecione sua experiência na área.";
      render(); return;
    }
    if (!f.birthDate) {
      state.error = "Informe sua data de nascimento.";
      render(); return;
    }
    if (f.about.trim().length < 10) {
      state.error = "Conte um pouco sobre você e o que já fez (mínimo 10 caracteres).";
      render(); return;
    }

    state.submitting = true;
    render();
    try {
      const apiUrl = typeof window.spxApiUrl === "function" ? window.spxApiUrl("/api/work-with-us") : "/api/work-with-us";
      const token = (() => {
        try { return localStorage.getItem("streampix_session_token") || ""; } catch { return ""; }
      })();
      const headers = { "Content-Type": "application/json" };
      if (token) headers["Authorization"] = `Bearer ${token}`;

      const res = await fetch(apiUrl, {
        method: "POST",
        headers,
        body: JSON.stringify({
          areas: state.selectedAreas,
          firstName: f.firstName.trim(),
          lastName: f.lastName.trim(),
          phoneCountryCode: f.phoneCountryCode,
          phoneAreaCode: f.phoneAreaCode.trim(),
          phoneNumber: f.phoneNumber.trim(),
          email: f.email.trim(),
          availability: state.availability,
          experience: f.experience,
          discordUsername: f.discordUsername.trim(),
          birthDate: f.birthDate,
          companyName: (f.companyName || "").trim(),
          partnershipType: (f.partnershipType || "").trim(),
          about: [
            f.companyName ? `[Marca/Empresa: ${f.companyName.trim()}${f.partnershipType ? ` · ${f.partnershipType.trim()}` : ""}]` : "",
            f.about.trim()
          ].filter(Boolean).join("\n\n").slice(0, 3000),
          links: state.links,
          attachments: state.attachments,
          source: "modal"
        })
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok || !data.ok) {
        throw new Error(data.error || "Não foi possível enviar sua candidatura agora.");
      }
      state.result = {
        id: data.id || "WWU-OK",
        email: f.email.trim(),
        discordUrl: data.discordUrl || DISCORD_URL
      };
      state.step = 3;
    } catch (err) {
      state.error = err && err.message ? err.message : "Erro ao enviar candidatura. Tente novamente.";
    } finally {
      state.submitting = false;
      render();
    }
  }

  function renderStep1() {
    const sectionsHtml = AREA_SECTIONS.map((sec) => `
      <div class="wwu-section">
        <h4 class="wwu-section-title"><i class="${sec.icon}"></i> ${esc(sec.title)}</h4>
        <div class="wwu-area-grid">
          ${sec.items.map((item) => {
            const active = state.selectedAreas.includes(item.id);
            return `
              <button type="button" class="wwu-area-card${active ? " is-selected" : ""}" data-area="${esc(item.id)}">
                <div class="wwu-area-top">
                  <span class="wwu-area-icon"><i class="${item.icon}"></i></span>
                  <span class="wwu-area-check"><i class="fa-solid fa-check"></i></span>
                </div>
                <div class="wwu-area-name">${esc(item.id)}</div>
                <div class="wwu-area-desc">${esc(item.desc)}</div>
              </button>
            `;
          }).join("")}
        </div>
      </div>
    `).join("");

    return `
      <div class="wwu-header">
        <div>
          <span class="wwu-badge"><i class="fa-solid fa-terminal"></i> Investech · Work With Us</span>
          <h2 class="wwu-title">Você encontrou a porta secreta. Quer construir o StreamPix com a gente?</h2>
          <p class="wwu-subtitle">Selecione uma ou mais áreas abaixo em que você gostaria de atuar junto ao time da Investech. Se preferir, a própria StreamPix IA pode te entrevistar pelo chat!</p>
        </div>
        <button type="button" class="wwu-close" data-wwu-close aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="wwu-body">
        <div class="wwu-ai-banner">
          <div class="wwu-ai-banner-text">
            <span class="wwu-ai-banner-icon"><i class="fa-solid fa-sparkles"></i></span>
            <div>
              <strong>Prefere conversar com a IA?</strong><br>
              Avise a <strong>StreamPix IA</strong> que você quer colaborar — ela faz as perguntas no chat e envia sua candidatura automaticamente.
            </div>
          </div>
          <button type="button" class="wwu-ai-btn" data-wwu-ai><i class="fa-solid fa-comments"></i> Falar com a StreamPix IA</button>
        </div>
        ${sectionsHtml}
      </div>
      <div class="wwu-footer">
        <div class="wwu-footer-info">
          ${state.selectedAreas.length
            ? `<strong>${state.selectedAreas.length}</strong> ${state.selectedAreas.length === 1 ? "área selecionada" : "áreas selecionadas"}`
            : "Selecione 1 ou mais áreas para avançar"}
        </div>
        <div class="wwu-footer-actions">
          <button type="button" class="wwu-btn-secondary" data-wwu-close>Agora não</button>
          <button type="button" class="wwu-btn-primary" data-wwu-next ${state.selectedAreas.length ? "" : "disabled"}>
            Continuar <i class="fa-solid fa-arrow-right"></i>
          </button>
        </div>
      </div>
    `;
  }

  function renderStep2() {
    const f = state.form;
    const aboutLen = (f.about || "").length;
    return `
      <div class="wwu-header">
        <div>
          <span class="wwu-badge"><i class="fa-solid fa-id-card"></i> Etapa 2 de 2 · Sua candidatura</span>
          <h2 class="wwu-title">Conte quem você é e o que você já construiu</h2>
          <p class="wwu-subtitle">Preencha seus dados de contato, experiência, links e arquivos de portfólio. Retornamos em até 48 horas no seu e-mail.</p>
        </div>
        <button type="button" class="wwu-close" data-wwu-close aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="wwu-body">
        <div class="wwu-selected-bar">
          <span style="font-size:12px;color:#94a3b8;font-weight:600;">Áreas:</span>
          ${state.selectedAreas.map((a) => `<span class="wwu-selected-chip">${esc(a)}</span>`).join("")}
        </div>

        ${state.selectedAreas.some((a) => a === "Parcerias & Marcas" || a === "Investidor") ? `
          <div class="wwu-brand-box" style="margin-bottom:14px;">
            <div class="wwu-field">
              <label class="wwu-label" for="wwu-company-name"><span>Marca / Empresa / Agência</span><span class="wwu-opt">Opcional</span></label>
              <input class="wwu-input" id="wwu-company-name" type="text" placeholder="Ex.: Nome da sua marca ou empresa" value="${esc(f.companyName || "")}">
            </div>
            <div class="wwu-field">
              <label class="wwu-label" for="wwu-partnership-type"><span>Tipo de parceria</span><span class="wwu-opt">Opcional</span></label>
              <select class="wwu-select" id="wwu-partnership-type">
                <option value="">Selecione...</option>
                ${["Patrocínio / Campanha", "Agência de Criadores", "Integração Tecnológica / B2B", "Co-marketing / Evento", "Investimento / Venture"].map((opt) => `<option value="${esc(opt)}" ${f.partnershipType === opt ? "selected" : ""}>${esc(opt)}</option>`).join("")}
              </select>
            </div>
          </div>
        ` : ""}

        <div class="wwu-form-grid">
          <div class="wwu-field">
            <label class="wwu-label" for="wwu-first-name"><span>Nome <span class="wwu-req">*</span></span></label>
            <input class="wwu-input" id="wwu-first-name" type="text" placeholder="Seu nome" value="${esc(f.firstName)}" autocomplete="given-name">
          </div>
          <div class="wwu-field">
            <label class="wwu-label" for="wwu-last-name"><span>Sobrenome <span class="wwu-req">*</span></span></label>
            <input class="wwu-input" id="wwu-last-name" type="text" placeholder="Seu sobrenome" value="${esc(f.lastName)}" autocomplete="family-name">
          </div>

          <div class="wwu-field is-full">
            <label class="wwu-label" for="wwu-phone-number"><span>Telefone (Código do país + DDD + Número) <span class="wwu-req">*</span></span></label>
            <div class="wwu-phone-row">
              <select class="wwu-select" id="wwu-phone-ddi" aria-label="Código do país">
                ${COUNTRY_CODES.map((c) => `<option value="${c.code}" ${f.phoneCountryCode === c.code ? "selected" : ""}>${c.label}</option>`).join("")}
              </select>
              <input class="wwu-input" id="wwu-phone-ddd" type="text" inputmode="numeric" maxlength="4" placeholder="DDD" value="${esc(f.phoneAreaCode)}" aria-label="Código de área">
              <input class="wwu-input" id="wwu-phone-number" type="tel" placeholder="99999-9999" value="${esc(f.phoneNumber)}" autocomplete="tel-local">
            </div>
          </div>

          <div class="wwu-field">
            <label class="wwu-label" for="wwu-email"><span>E-mail para contato <span class="wwu-req">*</span></span></label>
            <input class="wwu-input" id="wwu-email" type="email" placeholder="voce@exemplo.com" value="${esc(f.email)}" autocomplete="email">
          </div>
          <div class="wwu-field">
            <label class="wwu-label" for="wwu-discord"><span>Usuário do Discord</span><span class="wwu-opt">Opcional</span></label>
            <input class="wwu-input" id="wwu-discord" type="text" placeholder="ex.: seuusuario" value="${esc(f.discordUsername)}">
          </div>

          <div class="wwu-field">
            <label class="wwu-label" for="wwu-experience"><span>Experiência na área <span class="wwu-req">*</span></span></label>
            <select class="wwu-select" id="wwu-experience">
              <option value="">Selecione...</option>
              ${EXPERIENCE_OPTIONS.map((opt) => `<option value="${esc(opt)}" ${f.experience === opt ? "selected" : ""}>${esc(opt)}</option>`).join("")}
            </select>
          </div>
          <div class="wwu-field">
            <label class="wwu-label" for="wwu-birthdate"><span>Data de nascimento <span class="wwu-req">*</span></span></label>
            <input class="wwu-input" id="wwu-birthdate" type="date" value="${esc(f.birthDate)}">
          </div>

          <div class="wwu-field is-full">
            <span class="wwu-label"><span>Disponibilidade <span class="wwu-req">*</span></span><span class="wwu-opt">Pode marcar mais de um</span></span>
            <div class="wwu-avail-row">
              ${AVAILABILITY_OPTIONS.map((a) => `
                <button type="button" class="wwu-avail-btn${state.availability.includes(a.value) ? " is-selected" : ""}" data-avail="${esc(a.value)}">
                  <i class="${a.icon}"></i> ${esc(a.value)}
                </button>
              `).join("")}
            </div>
          </div>

          <div class="wwu-field is-full">
            <label class="wwu-label" for="wwu-about">
              <span>Conte sobre você e o que você já fez <span class="wwu-req">*</span></span>
              <span class="wwu-opt" id="wwu-about-count">${aboutLen} / 3.000</span>
            </label>
            <textarea class="wwu-textarea" id="wwu-about" maxlength="3000" placeholder="Conte sua trajetória, projetos criados, conquistas, tecnologias, ideias para o StreamPix...">${esc(f.about)}</textarea>
          </div>

          <div class="wwu-field is-full">
            <label class="wwu-label" for="wwu-link-input"><span>Links (GitHub, Portfólio, LinkedIn, YouTube, etc.)</span><span class="wwu-opt">Opcional</span></label>
            <div class="wwu-links-add">
              <input class="wwu-input" id="wwu-link-input" type="url" placeholder="https://github.com/seu-usuario">
              <button type="button" class="wwu-btn-mini" data-wwu-add-link><i class="fa-solid fa-plus"></i> Adicionar</button>
            </div>
            ${state.links.length ? `
              <div class="wwu-chip-list">
                ${state.links.map((l, idx) => `
                  <span class="wwu-link-chip">
                    <i class="fa-solid fa-link" style="color:#14d3e0;"></i>
                    <span title="${esc(l)}">${esc(l)}</span>
                    <button type="button" data-wwu-rm-link="${idx}" aria-label="Remover link"><i class="fa-solid fa-xmark"></i></button>
                  </span>
                `).join("")}
              </div>
            ` : ""}
          </div>

          <div class="wwu-field is-full">
            <span class="wwu-label"><span>Anexar arquivos (Imagem, Vídeo, Áudio ou Personalizados)</span><span class="wwu-opt">${state.attachments.length} / 8 arquivos</span></span>
            <div class="wwu-dropzone" id="wwu-dropzone">
              <div class="wwu-dropzone-title"><i class="fa-solid fa-cloud-arrow-up" style="color:#14d3e0;"></i> Clique ou arraste seus arquivos aqui</div>
              <div class="wwu-dropzone-hint">Aceita imagens, vídeos, áudios, PDFs, ZIP, código e arquivos personalizados</div>
              <input type="file" id="wwu-file-input" multiple accept="image/*,video/*,audio/*,.pdf,.zip,.rar,.doc,.docx,.txt,.md,.fig,.psd,*/*" hidden>
            </div>
            ${state.attachments.length ? `
              <div class="wwu-file-list">
                ${state.attachments.map((att, idx) => `
                  <div class="wwu-file-item">
                    ${att.dataUrl
                      ? `<img class="wwu-file-thumb" src="${att.dataUrl}" alt="">`
                      : `<span class="wwu-file-thumb"><i class="${iconForMime(att.type, att.name)}"></i></span>`}
                    <div class="wwu-file-meta">
                      <div class="wwu-file-name" title="${esc(att.name)}">${esc(att.name)}</div>
                      <div class="wwu-file-size">${formatSize(att.size)}</div>
                    </div>
                    <button type="button" class="wwu-file-rm" data-wwu-rm-file="${idx}" aria-label="Remover arquivo"><i class="fa-solid fa-trash"></i></button>
                  </div>
                `).join("")}
              </div>
            ` : ""}
          </div>
        </div>

        ${state.error ? `<div class="wwu-error"><i class="fa-solid fa-circle-exclamation"></i> ${esc(state.error)}</div>` : ""}
      </div>
      <div class="wwu-footer">
        <button type="button" class="wwu-btn-secondary" data-wwu-back><i class="fa-solid fa-arrow-left"></i> Voltar</button>
        <div class="wwu-footer-actions">
          <button type="button" class="wwu-btn-secondary" data-wwu-ai><i class="fa-solid fa-sparkles"></i> Enviar via IA</button>
          <button type="button" class="wwu-btn-primary" data-wwu-submit ${state.submitting ? "disabled" : ""}>
            ${state.submitting ? '<i class="fa-solid fa-spinner fa-spin"></i> Enviando...' : '<i class="fa-solid fa-paper-plane"></i> Enviar candidatura'}
          </button>
        </div>
      </div>
    `;
  }

  function renderStep3() {
    const r = state.result || { id: "WWU-OK", email: state.form.email, discordUrl: DISCORD_URL };
    return `
      <div class="wwu-header">
        <div>
          <span class="wwu-badge"><i class="fa-solid fa-circle-check"></i> Candidatura enviada</span>
          <h2 class="wwu-title">Recebemos sua mensagem!</h2>
        </div>
        <button type="button" class="wwu-close" data-wwu-close aria-label="Fechar"><i class="fa-solid fa-xmark"></i></button>
      </div>
      <div class="wwu-body">
        <div class="wwu-success">
          <div class="wwu-success-icon"><i class="fa-solid fa-rocket"></i></div>
          <div class="wwu-protocol">Protocolo: ${esc(r.id)}</div>
          <h3>Muito obrigado pelo interesse em construir o StreamPix!</h3>
          <p>
            Em até <strong>48 horas</strong> você receberá uma resposta no e-mail informado
            (<strong>${esc(r.email)}</strong>). Nossa equipe da Investech analisa cada candidatura com atenção.
          </p>
          <div class="wwu-discord-card">
            <div style="font-size:13.5px;line-height:1.5;">
              <strong>Entre no nosso servidor oficial do Discord!</strong><br>
              É por lá que manteremos contato direto, avisos e próximos passos com você.
            </div>
            <a class="wwu-discord-btn" href="${esc(r.discordUrl)}" target="_blank" rel="noopener noreferrer">
              <i class="fa-brands fa-discord"></i> Entrar no Discord da Investech / StreamPix
            </a>
          </div>
        </div>
      </div>
      <div class="wwu-footer">
        <div class="wwu-footer-info">Investech Softwares · StreamPix</div>
        <div class="wwu-footer-actions">
          <button type="button" class="wwu-btn-primary" data-wwu-close>Concluir</button>
        </div>
      </div>
    `;
  }

  function bindEvents() {
    if (!backdropEl) return;
    backdropEl.querySelectorAll("[data-wwu-close]").forEach((btn) => {
      btn.addEventListener("click", closeModal);
    });
    backdropEl.querySelectorAll("[data-wwu-ai]").forEach((btn) => {
      btn.addEventListener("click", openAiInterview);
    });
    backdropEl.querySelectorAll("[data-area]").forEach((btn) => {
      btn.addEventListener("click", () => {
        const area = btn.getAttribute("data-area");
        if (!area) return;
        const idx = state.selectedAreas.indexOf(area);
        if (idx >= 0) state.selectedAreas.splice(idx, 1);
        else state.selectedAreas.push(area);
        render();
      });
    });

    const nextBtn = backdropEl.querySelector("[data-wwu-next]");
    if (nextBtn) {
      nextBtn.addEventListener("click", () => {
        if (!state.selectedAreas.length) return;
        state.step = 2;
        state.error = "";
        render();
      });
    }

    const backBtn = backdropEl.querySelector("[data-wwu-back]");
    if (backBtn) {
      backBtn.addEventListener("click", () => {
        captureFormInputs();
        state.step = 1;
        state.error = "";
        render();
      });
    }

    backdropEl.querySelectorAll("[data-avail]").forEach((btn) => {
      btn.addEventListener("click", () => {
        captureFormInputs();
        const val = btn.getAttribute("data-avail");
        const idx = state.availability.indexOf(val);
        if (idx >= 0) state.availability.splice(idx, 1);
        else state.availability.push(val);
        render();
      });
    });

    const aboutEl = backdropEl.querySelector("#wwu-about");
    const countEl = backdropEl.querySelector("#wwu-about-count");
    if (aboutEl && countEl) {
      aboutEl.addEventListener("input", () => {
        state.form.about = aboutEl.value;
        countEl.textContent = `${aboutEl.value.length} / 3.000`;
      });
    }

    const addLinkBtn = backdropEl.querySelector("[data-wwu-add-link]");
    const linkInput = backdropEl.querySelector("#wwu-link-input");
    const addLink = () => {
      captureFormInputs();
      if (!linkInput) return;
      let val = linkInput.value.trim();
      if (!val) return;
      if (!/^https?:\/\//i.test(val)) val = `https://${val}`;
      if (!state.links.includes(val) && state.links.length < 12) {
        state.links.push(val);
      }
      render();
    };
    if (addLinkBtn) addLinkBtn.addEventListener("click", addLink);
    if (linkInput) {
      linkInput.addEventListener("keydown", (e) => {
        if (e.key === "Enter") { e.preventDefault(); addLink(); }
      });
    }

    backdropEl.querySelectorAll("[data-wwu-rm-link]").forEach((btn) => {
      btn.addEventListener("click", () => {
        captureFormInputs();
        const idx = Number(btn.getAttribute("data-wwu-rm-link"));
        if (!Number.isNaN(idx)) state.links.splice(idx, 1);
        render();
      });
    });

    const dropzone = backdropEl.querySelector("#wwu-dropzone");
    const fileInput = backdropEl.querySelector("#wwu-file-input");
    if (dropzone && fileInput) {
      dropzone.addEventListener("click", () => fileInput.click());
      fileInput.addEventListener("change", () => {
        captureFormInputs();
        handleFilesAdded(fileInput.files);
      });
      dropzone.addEventListener("dragover", (e) => {
        e.preventDefault();
        dropzone.classList.add("is-dragover");
      });
      dropzone.addEventListener("dragleave", () => dropzone.classList.remove("is-dragover"));
      dropzone.addEventListener("drop", (e) => {
        e.preventDefault();
        dropzone.classList.remove("is-dragover");
        captureFormInputs();
        handleFilesAdded(e.dataTransfer && e.dataTransfer.files);
      });
    }

    backdropEl.querySelectorAll("[data-wwu-rm-file]").forEach((btn) => {
      btn.addEventListener("click", () => {
        captureFormInputs();
        const idx = Number(btn.getAttribute("data-wwu-rm-file"));
        if (!Number.isNaN(idx)) state.attachments.splice(idx, 1);
        render();
      });
    });

    const submitBtn = backdropEl.querySelector("[data-wwu-submit]");
    if (submitBtn) submitBtn.addEventListener("click", submitForm);
  }

  function render() {
    const el = ensureBackdrop();
    const inner = state.step === 1 ? renderStep1() : (state.step === 2 ? renderStep2() : renderStep3());
    el.innerHTML = `<div class="wwu-modal">${inner}</div>`;
    bindEvents();
  }

  function openModal(preselectedAreas) {
    if (Array.isArray(preselectedAreas) && preselectedAreas.length) {
      state.selectedAreas = [...new Set(preselectedAreas.map((a) => String(a || "").trim()).filter(Boolean))];
    }
    if (state.step === 3) {
      state.step = 1;
      state.result = null;
    }
    state.error = "";
    state.open = true;
    document.body.classList.add("wwu-app-shift");
    setTimeout(() => document.body.classList.remove("wwu-app-shift"), 600);
    render();
    requestAnimationFrame(() => {
      if (backdropEl) backdropEl.classList.add("is-open");
    });
    return "🚀 Portal Work With Us aberto! Selecione sua(s) área(s) para continuar.";
  }

  function closeModal() {
    state.open = false;
    if (backdropEl) backdropEl.classList.remove("is-open");
  }

  // Expose console & global API
  window.joinStreamPix = openModal;
  window.workWithUs = openModal;
  window.StreamPixWorkWithUs = {
    open: openModal,
    close: closeModal,
    openAiInterview,
    printBanner: () => printWorkWithUsBanner(true)
  };
})();
