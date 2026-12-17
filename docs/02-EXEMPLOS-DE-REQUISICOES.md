# 02 — Exemplos de Requisições (API StreamPix)

Coleção sanitizada de requisições reais implementadas e validadas durante o desenvolvimento do **StreamPix**.
Substitua `http://localhost:3000` pela sua URL de produção e `<SEU_TOKEN>` pelo token retornado no login.

---

## 1. Autenticação (`POST /api/auth/login`)

```bash
curl -X POST http://localhost:3000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "email": "criador@example.com",
    "password": "SUA_SENHA_DE_TESTE"
  }'
```

**Resposta esperada (`200 OK`):**
```json
{
  "ok": true,
  "token": "spx_token_assinado_exemplo",
  "user": {
    "id": "usr_exemplo123",
    "name": "Criador Exemplo",
    "handle": "criador",
    "role": "creator"
  }
}
```

---

## 2. Checkout PIX Transparente (`POST /api/payments/mercadopago/pix-checkout`)

```bash
curl -X POST http://localhost:3000/api/payments/mercadopago/pix-checkout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <SEU_TOKEN>" \
  -d '{
    "amount": 50.00,
    "description": "Depósito StreamPix"
  }'
```

**Composição de taxas calculada pelo `fee-engine.js`:**
- Abaixo de R$ 100,00 → `0,99%` Pix + `0,20%` StreamPix = **`1,19%`** (em R$ 50,00 → líquido **R$ 49,40**).
- A partir de R$ 100,00 → `0,99%` Pix + `0,05%` StreamPix = **`1,04%`** (em R$ 100,00 → líquido **R$ 98,96**).

---

## 3. Configurar AutoTransfer (`POST /api/wallet/instant-payout`)

```bash
curl -X POST http://localhost:3000/api/wallet/instant-payout \
  -H "Content-Type: application/json" \
  -H "Authorization: Bearer <SEU_TOKEN>" \
  -d '{
    "enabled": true,
    "pixType": "email",
    "pixKey": "financeiro@example.com"
  }'
```

---

## 4. StreamPix IA — Agente com Tool Calling & Modo Rápido (`POST /api/ai-chat`)

```bash
curl -X POST http://localhost:3000/api/ai-chat \
  -H "Content-Type: application/json" \
  -d '{
    "fastMode": true,
    "messages": [
      { "role": "user", "content": "Qual é a taxa do Pix para R$ 100?" }
    ],
    "tools": [
      {
        "name": "checkLiveStatus",
        "description": "Verifica se o canal está ao vivo",
        "parameters": {
          "type": "object",
          "properties": { "channel": { "type": "string" } }
        }
      }
    ]
  }'
```

---

## 5. Síntese de Voz IA (`POST /api/tts`)

```bash
curl -X POST http://localhost:3000/api/tts \
  -H "Content-Type: application/json" \
  -d '{
    "text": "Valeu pelo apoio na live!",
    "voice": "clara",
    "fastMode": true,
    "speed": 1.06
  }' --output alerta.mp3
```

---

## 6. Busca Aprofundada de Canal YouTube (`POST /api/youtube-metrics`)

```bash
curl -X POST http://localhost:3000/api/youtube-metrics \
  -H "Content-Type: application/json" \
  -d '{
    "channels": ["@canal_exemplo"],
    "deep": true,
    "videoQuery": "minecraft"
  }'
```

---

## 7. Chat Ao Vivo da Live via YouTube Data API v3 (`GET /api/youtube/live-chat`)

```bash
curl "http://localhost:3000/api/youtube/live-chat?channel=@canal_exemplo"
```

**Resposta esperada (`200 OK`):**
```json
{
  "ok": true,
  "isLive": true,
  "videoId": "VIDEO_ID_11C",
  "liveChatId": "Cg0KC...",
  "concurrentViewers": 124,
  "source": "YouTube Data API v3",
  "messages": [
    {
      "id": "msg_1",
      "author": "@espectador",
      "text": "Salve na live!",
      "superChat": null,
      "isModerator": false
    }
  ],
  "nextContinuation": "NEXT_PAGE_TOKEN",
  "pollingIntervalMs": 5000
}
```

---

## 8. Verificador Humano StreamPix Shield (`POST /api/captcha/challenge` & `/verify`)

```bash
# 1. Gerar desafio assinado com HMAC-SHA256
curl -X POST http://localhost:3000/api/captcha/challenge \
  -H "Content-Type: application/json" -d '{}'

# 2. Validar seleção
curl -X POST http://localhost:3000/api/captcha/verify \
  -H "Content-Type: application/json" \
  -d '{
    "challengeToken": "<TOKEN_DO_DESAFIO>",
    "selectedIds": ["tile_abc123", "tile_def456"],
    "noneSelected": false,
    "solveDurationMs": 2400
  }'
```

---

## 9. Reset Financeiro Admin (`POST /api/admin/users/:id/reset-financials`)

```bash
curl -X POST http://localhost:3000/api/admin/users/usr_exemplo123/reset-financials \
  -H "Authorization: Bearer <TOKEN_CEO>"
```

---

## 10. HTTP 404 Real em Canal Inexistente (`GET /@canal-que-nao-existe`)

```bash
curl -i http://localhost:3000/@canal-inexistente-999
# HTTP/1.1 404 Not Found
# X-Robots-Tag: noindex, nofollow
```
