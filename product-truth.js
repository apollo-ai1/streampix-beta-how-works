// StreamPix — Fonte Única de Verdade (Lançamento 25/12/2026)
// Qualquer dado real pendente do proprietário fica marcado com TODO_DONO e NUNCA é exibido ao usuário enquanto vazio.
(function (root) {
  const TRUTH = Object.freeze({
    brandName: "StreamPix",
    operatorName: "Investech Softwares",
    publicDomain: "streampix.investechsoftwares.com",
    publicOrigin: "https://streampix.investechsoftwares.com",
    officialUrl: "https://streampix.investechsoftwares.com/",

    // História e liderança oficial da Investech
    company: Object.freeze({
      name: "Investech",
      fullName: "Investech Softwares",
      founder: "Jhonnathan Ikeda",
      ceo: "Jhonnathan Ikeda",
      foundedYear: 2025,
      story: "A Investech é a empresa por trás do StreamPix, fundada e criada em 2025 por Jhonnathan Ikeda, atual CEO da empresa. Antes, era uma pequena equipe de pensadores jovens que buscavam aprender e criar projetos para estudo, e hoje decidiram dar o próximo passo no mundo da tecnologia, da inteligência artificial cada vez mais autônoma e resolvendo um problema comum dos criadores de conteúdo."
    }),

    // Lançamento oficial — única data válida em todo o site, schema e IA
    launch: Object.freeze({
      iso: "2026-12-25T18:00:00-03:00",
      dateLabel: "25/12/2026",
      humanLabel: "25 de dezembro de 2026",
      signupOpen: true
    }),

    // Taxas oficiais (espelhadas em pagamentos/fee-engine.js, server.js e api/index.php — NÃO alterar cálculos sem aprovação)
    fees: Object.freeze({
      pixMpPercent: 0.99,
      pixPlatformLowPercent: 0.20,
      pixPlatformHighPercent: 0.05,
      pixTotalLowPercent: 1.19,   // < R$ 100,00 (0,99% Pix + 0,20% StreamPix)
      pixTotalHighPercent: 1.04,  // >= R$ 100,00 (0,99% Pix + 0,05% StreamPix)
      highThresholdBrl: 100,
      highThresholdCents: 10000,
      streamPixPayPercent: 0,     // Taxa zero exclusivamente pagando com saldo já disponível na conta StreamPix
      iofPercent: 0,
      // TODO_DONO: preencher taxa e mínimo oficiais de saque quando definidos (nunca exibir placeholder ao usuário)
      withdrawFeeLabel: "",       // TODO_DONO
      withdrawMinBrl: null        // TODO_DONO
    }),

    // Prazos únicos (SLA oficial definido pelo dono em 16/12/2026 — trocar aqui altera todo o site)
    sla: Object.freeze({
      withdraw: "até 1 dia útil",
      autoTransfer: "até 1 dia útil"
    }),

    // Limites de doação (aprovados pelo dono em 16/12/2026)
    donationLimits: Object.freeze({
      maxBrl: 10000,
      maxCents: 1000000,
      confirmAboveBrl: 500,
      confirmAboveCents: 50000
    }),

    // Feature flags de lançamento
    flags: Object.freeze({
      CDI_YIELD_ENABLED: false,     // Desligada no lançamento: NÃO prometer rendimento ou 120% CDI
      PAID_PLANS_ENABLED: false,    // Planos Pro/Advanced não existem no lançamento
      GAMING_APP_ENABLED: false     // StreamPix Gaming previsto apenas para 2027 — não prometer
    }),

    // Suporte oficial
    support: Object.freeze({
      discordUrl: "https://discord.gg/NVTPPpkeCD",
      email: "",                    // TODO_DONO: e-mail oficial de suporte (ex.: suporte@investechsoftwares.com)
      hours: ""                     // TODO_DONO: horário de atendimento
    }),

    // Dados institucionais / jurídicos (TODO_DONO — ocultos na UI enquanto vazios)
    legal: Object.freeze({
      legalVersion: "1.0",
      legalUpdatedAt: "16/12/2026",
      companyLegalName: "",         // TODO_DONO: Razão Social completa
      cnpj: "",                     // TODO_DONO: CNPJ (00.000.000/0001-00)
      address: "",                  // TODO_DONO: Endereço comercial completo
      dpoEmail: "",                 // TODO_DONO: E-mail do encarregado de dados (LGPD)
      domainRelation: "O StreamPix é uma plataforma desenvolvida e operada sob o domínio oficial streampix.investechsoftwares.com (Investech Softwares)."
    }),

    // Auxiliar de exemplo transparente (R$ 50 e R$ 100) — mesma regra em centavos do fee-engine.js (half-up por componente)
    roundingRule: "Arredondamento padrão em centavos (half-up por componente: Pix 0,99% + StreamPix 0,20% ou 0,05%). Ex.: R$ 50,00 → taxa R$ 0,60 → líquido R$ 49,40; R$ 100,00 → taxa R$ 1,04 → líquido R$ 98,96.",
    calcPixExample(grossBrl) {
      const grossCents = Math.max(0, Math.round(Number(grossBrl || 0) * 100));
      const isHigh = grossCents >= 10000;
      const pct = isHigh ? 1.04 : 1.19;
      const mpFeeCents = Math.round(grossCents * 0.0099);
      const platformFeeCents = Math.round(grossCents * (isHigh ? 0.0005 : 0.0020));
      const feeCents = mpFeeCents + platformFeeCents;
      const netCents = Math.max(0, grossCents - feeCents);
      return { grossBrl: grossCents / 100, pct, fee: feeCents / 100, net: netCents / 100, feeCents, netCents };
    }
  });

  if (root) root.STREAMPIX_TRUTH = TRUTH;
})(typeof window !== "undefined" ? window : globalThis);
