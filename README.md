# StreamPix — Plataforma de Doações via Pix, Alertas OBS & Voz de IA

[![Status](https://img.shields.io/badge/lançamento-25%2F12%2F2026-14d3e0)](https://streampix.investechsoftwares.com/)
[![Stack](https://img.shields.io/badge/stack-Vanilla%20JS%20%7C%20Node%20%7C%20Cloudflare%20Workers%20%7C%20PHP%208-10b981)](#arquitetura)
[![Security](https://img.shields.io/badge/secrets-sanitized%20%26%20env--only-22c55e)](./SECURITY.md)

O **StreamPix** é uma plataforma brasileira (Investech Softwares) criada para criadores de conteúdo e streamers receberem **doações via Pix** com **alertas transparentes no OBS Studio**, **leitura por voz de IA em português**, **página pública `/@canal`**, **AutoTransfer** e **agente de IA (StreamPix IA + Call AI + Live Co-Host)**.

> **Versão Sanitizada para GitHub (`githere/`):** todas as chaves de API, tokens, webhooks, bancos de dados locais e credenciais foram removidos e substituídos por variáveis de ambiente (`.env.example` / `api/config.example.php`).

---

## Documentação Completa (Mastigada)

Explore os guias detalhados na pasta [`docs/`](./docs/):

1. [**01 — Arquitetura e Fluxos**](./docs/01-ARQUITETURA-E-FLUXOS.md): mapa completo do projeto, frontend, dual-backend (Node/Worker + PHP), banco de dados e fonte única de verdade (`product-truth.js`).
2. [**02 — Exemplos de Requisições (API)**](./docs/02-EXEMPLOS-DE-REQUISICOES.md): coleção comentada de requisições reais (`cURL` + `JSON`) de Pix, IA, Call AI, Live Chat, Shield e Admin — 100% sanitizadas.
3. [**03 — Lições Aprendidas**](./docs/03-LICOES-APRENDIDAS.md): problemas reais enfrentados durante o desenvolvimento e auditorias, causas raiz e soluções de engenharia aplicadas.
4. [**04 — Roadmap Futuro**](./docs/04-ROADMAP-FUTURO.md): o que entra no lançamento (`25/12/2026`), Lotes 1 e 2 e visão futura (Planos Pro/Advanced, CDI sob validação, StreamPix Gaming 2027).

---

## Principais Funcionalidades

- **Landing Pública & Transparência:** página inicial para visitantes deslogados com tabela clara de taxas (`1,19%` < R$ 100 | `1,04%` ≥ R$ 100 no Pix externo; `0%` com saldo StreamPix Pay), prazos (`até 1 dia útil`), `/termos`, `/privacidade` e `/ajuda`.
- **Página Pública do Criador (`/@handle`):** doação por texto, voz ou ambos, escolha de voz de IA, QR Code Pix e StreamPix Pay — com **HTTP 404 real** para canais inexistentes.
- **Overlays Transparentes OBS:** `overlay-qr.html` (QR Code estilo fluido em tempo real), `overlay-alerts.html` (Card Leaf & Clássico com chime + TTS PT-BR) e `overlay-ad.html` (Anúncio Dinâmico L-Bar).
- **Carteira & AutoTransfer:** depósito Pix transparente (Mercado Pago), extrato, solicitação de saque e repasse automático configurável (`GET/POST /api/wallet/instant-payout`).
- **StreamPix IA & Call AI:** agente autônomo com tool-calling, modo voz (`< 0.5s` de espera + modo rápido `<= 3s` + cancelamento verbal `"Cala boca"` / `"StreamPix, pare"`), busca aprofundada em canais do YouTube e **Live Co-Host** lendo chat ao vivo via YouTube Data API v3.
- **StreamPix Shield:** verificação humana com desafios fotográficos assinados via HMAC-SHA256.

---

## Como Rodar Localmente (Node.js 22+)

1. Copie `.env.example` para `.env` e preencha suas chaves:
   ```bash
   cp .env.example .env
   ```
2. Inicie o servidor local (auto-cria o banco SQLite em `servidor/data/streampix.db` usando `node:sqlite`):
   ```bash
   node local-server.mjs
   ```
3. Acesse `http://localhost:3000`.

### Deploy em Produção
- **Cloudflare Workers + D1:** publique `server.js` configurando os Secrets (`wrangler secret put ...`) listados em `.env.example`.
- **Hostinger PHP 8 + MySQL:** suba os arquivos estáticos + `api/index.php` + `.htaccess`, copie `api/config.example.php` para `api/config.php` e preencha as credenciais do banco.

---

## Estrutura de Pastas

```text
├── index.html               # App Studio + Landing Pública (deslogado)
├── product-truth.js         # Fonte única de verdade (taxas, prazos, data 25/12/2026)
├── donate.html              # Página pública de doação (/@handle)
├── 404-channel.html         # Página HTTP 404 real para canais inexistentes
├── termos.html / privacidade.html / ajuda.html
├── overlay-qr.html / overlay-alerts.html / overlay-ad.html
├── app.js / auth.js / studio-ux.js / coming-gate.js / call-ai.js / bot-shield.js
├── pagamentos/              # fee-engine.js, mercadopago.js, pix-deposit.js
├── server.js                # Backend Cloudflare Worker / Node (API completa)
├── local-server.mjs         # Servidor HTTP local (Node + SQLite)
├── api/                     # Backend espelho PHP 8 + MySQL (config.example.php)
├── servidor/                # Schema SQL (SQLite/D1, MySQL, Postgres), queries e adaptador DB
└── docs/                    # Arquitetura, Requisições, Lições Aprendidas e Roadmap Futuro
```

## Licença & Segurança
Código disponibilizado em modo **Source-Available (All Rights Reserved — Somente Estudo/Showcase)** conforme [LICENSE](./LICENSE). Uso comercial, redistribuição ou clonagem pública são proibidos sem autorização. Leia nossa [Política de Segurança](./SECURITY.md).
