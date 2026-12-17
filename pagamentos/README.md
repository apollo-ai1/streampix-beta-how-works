# Integração de Pagamentos — Mercado Pago (PIX Transparente)

Arquivos isolados na pasta `pagamentos/` para o fluxo financeiro do StreamPix.

## Credenciais Atuais (Prontas para Troca por Produção)
- **Base URL:** `https://api.mercadopago.com`
- **Public Key:** `CHANGE_ME_MERCADOPAGO_TOKEN`
- **Access Token:** configurado em `pagamentos/mercadopago.js` e `server.js` (suporta override automático por Cloudflare Secrets `MERCADOPAGO_ACCESS_TOKEN` e `MERCADOPAGO_PUBLIC_KEY`).

> **Como trocar para produção final:** basta substituir os valores de `INTERNAL_MP_PUBLIC_KEY` / `INTERNAL_MP_ACCESS_TOKEN` em `server.js` (ou definir como secrets na Cloudflare via `wrangler secret put MERCADOPAGO_ACCESS_TOKEN`) e atualizar `pagamentos/mercadopago.js`.

## Endpoints Ativos (`server.js`)
1. **`GET /api/payments/mercadopago/fees[?value=100]`**:
   - Retorna a política ativa de taxas PIX carregada do banco de dados (`server_config`) e prévia opcional de cálculo em centavos via `pagamentos/fee-engine.js`.
2. **`POST /api/payments/mercadopago/pix-checkout`**:
   - Calcula automaticamente em centavos usando a **tarifa oficial Mercado Pago API PIX (0,99%, sem taxa fixa e sem IOF)** + **taxa escalonada StreamPix**:
     - **Valor baixo (`< R$ 100,00`)**: `0,99% Mercado Pago + 0,20% StreamPix` (**1,19% total**).
     - **Valor alto (`≥ R$ 100,00`)**: `0,99% Mercado Pago + 0,05% StreamPix` (**1,04% total**).
   - Chama `POST /v1/payments` com `payment_method_id: "pix"` e `X-Idempotency-Key` único.
   - Evita bloqueio de autopagamento caso o pagador esteja logado com o mesmo e-mail da conta recebedora.
   - Retorna `paymentId`, `encodedImage` (QR Code Base64), `payload` (PIX Copia e Cola), `ticketUrl` e `breakdown` detalhado (`mpFeeCents`, `platformFeeCents`, `tier`, `totalFeePercent`, `netCents`).
3. **`GET /api/payments/mercadopago/pix-status?paymentId=...&ref=...`**:
   - Consulta em tempo real `GET /v1/payments/{id}` (com fallback por `external_reference`).
   - Retorna `paid: true` quando `status === "approved"`, creditando o valor líquido na carteira.
4. **`POST /api/payments/mercadopago/webhook`**:
   - Endpoint preparado para notificações IPN/Webhook do Mercado Pago com revalidação server-side do `paymentId`.
