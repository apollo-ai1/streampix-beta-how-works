# 04 — Roadmap Futuro do StreamPix

Planejamento transparente do que entra no lançamento oficial (**25/12/2026**) e das fases planejadas pós-lançamento.

---

## Fase Atual — Pré-Lançamento (Até 25/12/2026)

### Lote 0 — Bloqueadores de Lançamento ✅ Concluído
- [x] Fonte única de verdade (`product-truth.js`) com flags e `TODO_DONO` ocultos.
- [x] Landing pública para visitantes deslogados com tabela de taxas transparente (exemplos R$ 50 e R$ 100).
- [x] Remoção de intro obrigatória, datas legadas (`14/12`) e avisos `"STREAMPIX EM BREVE!"`.
- [x] Páginas reais `/termos`, `/privacidade` (LGPD) e `/ajuda` com suporte oficial no Discord unificado.
- [x] HTTP 404 real para canais inexistentes (`/@handle`) sem formulário de doação.
- [x] Bloqueio de edição/salvamento na Tela de Doações em caso de erro ao carregar.

### Lote 1 — Fluxos Funcionais & Segurança de Sessão (Próximo)
- [ ] Onboarding guiado pós-cadastro (escolher `@` → recebimento AutoTransfer/saldo → OBS → teste → compartilhar).
- [ ] Eliminação de telas em branco ao fechar modais/overlays e botões sem feedback.
- [ ] AI Action com estado isolado por conta, modo assistido padrão, kill-switch e limites de segurança.
- [ ] Chat da IA alimentado 100% por `product-truth.js` + dispensa persistente do pop-up de Insight.
- [ ] Doação com teto configurável (`R$ 10.000,00`) e confirmação acima de `R$ 500,00`; revisão do modo Texto+Áudio e aviso *"você está vendo como dono"* sem pré-preencher dados pessoais.
- [ ] Remoção do diálogo de autenticação do DOM após login e padronização do banner de cookies LGPD não bloqueante.

### Lote 2 — Polimento Mobile (360px), Tema Claro, Rotas e SEO
- [ ] Contraste WCAG AA no tema claro e zero sobreposição em telas `360px`.
- [ ] Navegação única consistente entre desktop e mobile com rotas reais por seção.
- [ ] Copy PT-BR padronizada (*doações*, *Entrar*, `R$ 0,00`) e remoção de recursos fora do escopo financeiro de lançamento.
- [ ] Auditoria de Web Vitals e acessibilidade (`inert`, alvos ≥ 44px, foco visível).

---

## Pós-Lançamento — Visão 2027 (Não prometido no lançamento)

- **Rendimento de Saldo (CDI):** ativação condicionada à validação jurídica/regulatória e integração formal com as regras do Mercado Pago (`CDI_YIELD_ENABLED = false` até aprovação).
- **Planos de Assinatura (Pro / Advanced):** modelo de monetização futura por assinatura mantendo doações com taxas competitivas.
- **StreamPix Gaming (Previsão: meados de 2027):** aplicativo desktop dedicado para conectar alertas e ações autônomas diretamente a jogos (ex.: Minecraft e integrações em tempo real).
- **Segurança Avançada & API para Criadores:** autenticação em dois fatores (2FA), webhooks customizados assinados e SDK para overlays da comunidade.
