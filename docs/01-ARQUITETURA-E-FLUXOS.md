# 01 — Arquitetura e Fluxos do StreamPix (Mastigado)

Este documento explica como todas as camadas do **StreamPix** se conectam, do navegador do visitante até o banco de dados e os overlays no OBS Studio.

---

## 1. Visão Geral em Camadas

```text
[ Navegador / OBS Studio ]
   ├── Landing Pública (deslogado) -> coming-gate.js + product-truth.js
   ├── Painel Studio (logado)      -> index.html + app.js + studio-ux.js + auth.js
   ├── Página do Criador (/@canal) -> donate.html (ou 404-channel.html com HTTP 404)
   ├── Overlays OBS (transparentes)-> overlay-qr.html / overlay-alerts.html / overlay-ad.html
   └── Call AI & Live Co-Host      -> call-ai.js (Orbe 2D + VAD + Live Chat)
              │
              ▼  HTTP/JSON (mesma origem com failover automático via api-runtime.js)
[ Camada Dual-Backend ]
   ├── Desenvolvimento Local -> local-server.mjs (Node HTTP + node:sqlite)
   ├── Edge / Serverless     -> server.js (Cloudflare Workers + D1)
   └── Hospedagem Tradicional-> api/index.php (PHP 8 + PDO MySQL + .htaccess)
              │
              ▼
[ Integrações Externas ]
   ├── Mercado Pago PIX API v1 (checkout transparente + webhook)
   ├── Google Gemini / Gemma (corrida paralela em ondas para /api/ai-chat e /api/ai-transcribe)
   ├── ElevenLabs + Gemini Live Audio (TTS PT-BR expressivo e ultra-rápido)
   └── YouTube Data API v3 (busca aprofundada de canais, status de live e chat ao vivo)
```

---

## 2. Fonte Única de Verdade (`product-truth.js`)

Para evitar contradições entre Landing, Painel, Página de Doação, Termos e IA, centralizamos as regras de negócio no arquivo `product-truth.js`:

- **Lançamento oficial:** `25/12/2026` (com cadastro pessoal aberto).
- **Domínio oficial:** `streampix.investechsoftwares.com`.
- **Taxas oficiais (espelhadas em `pagamentos/fee-engine.js`, `server.js` e `api/index.php`):**
  - Pix externo `< R$ 100,00`: **1,19%** (`0,99%` Pix + `0,20%` StreamPix), sem IOF.
  - Pix externo `≥ R$ 100,00`: **1,04%** (`0,99%` Pix + `0,05%` StreamPix), sem IOF.
  - StreamPix Pay (saldo já dentro da conta): **0% (taxa zero)**.
- **SLA único:** Saque manual e AutoTransfer em **até 1 dia útil**.
- **Feature Flags:** `CDI_YIELD_ENABLED = false`, `PAID_PLANS_ENABLED = false`, `GAMING_APP_ENABLED = false`.
- **Campos `TODO_DONO`:** CNPJ, razão social, endereço, e-mail de suporte e mínimos de saque ficam vazios no código e ocultos da UI até o proprietário preencher.

---

## 3. Principais Fluxos

### A. Visitante Deslogado vs Criador Logado
1. Deslogado em `/` → vê a **Landing Pública** (`#sp-public-landing`), com `.app-shell` oculto e `inert`.
2. Acessa `/@canal-inexistente` → servidor consulta `users` por `handle` e devolve **HTTP 404 real** (`404-channel.html`), sem formulário de doação.
3. Acessa `/@canal-valido` → servidor devolve **HTTP 200** (`donate.html`), carregando avatar, bio, valores mínimos e meios de pagamento.
4. Logado → a Landing oculta automaticamente e libera o **StreamPix Studio** completo.

### B. Fluxo de Doação Pix → Alerta no OBS
1. Apoiador escolhe valor, nome, modo (Texto / Áudio / Ambos) e voz de IA em `/@handle`.
2. Backend cria cobrança Pix via Mercado Pago (`POST /api/payments/mercadopago/pix-checkout`) com `X-Idempotency-Key`.
3. Após confirmação (polling ou webhook), credita o saldo líquido na tabela `wallets`, registra em `pix_transactions` e grava o alerta.
4. O `overlay-alerts.html` no OBS recebe o evento, toca o chime configurado e reproduz a mensagem via `/api/tts`.

### C. Call AI & Live Co-Host
1. Orbe 2D reativo em 60fps com VAD dinâmico (`< 0.5s` de espera) e modo **Rápido (`<= 3s`)** usando `eleven_flash_v2_5` + modelos Flash-Lite.
2. Comando verbal de silêncio imediato (`"Cala boca"` / `"StreamPix, pare"`) corta o áudio sem gerar resposta.
3. **Live Co-Host:** monitora `/api/youtube/live-status` e lê `/api/youtube/live-chat` via **YouTube Data API v3** (`activeLiveChatId` + `liveChat/messages`), permitindo à IA interagir com o chat ao vivo nas pausas respeitando 100% o barge-in do criador.
