# Política de Segurança — StreamPix

## Proteção de Credenciais e Segredos
- **Zero segredos versionados:** todas as chaves de API (Mercado Pago, Gemini, YouTube Data API v3, ElevenLabs), segredos HMAC (`AUTH_SECRET`, `CAPTCHA_SECRET`) e credenciais de banco (`api/config.php`, `.env`, `*.db`) são excluídas via `.gitignore` e injetadas exclusivamente por variáveis de ambiente/Secrets.
- **Proteção no servidor HTTP (`.htaccess` e `local-server.mjs`):** bloqueiam acesso HTTP direto a `/servidor/`, `api/config.php`, `.env`, `.sql`, `.db` e `.mjs`.
- **Redação automática na IA:** respostas do endpoint `/api/ai-chat` passam por sanitização que mascara acidentalmente padrões de chaves (`AIza...`, `sk_...`, `APP_USR-...`) e bloqueia tentativas de *prompt injection*.

## Segurança de Aplicação
- **Senhas:** armazenadas com hash criptográfico (SHA-256/WebCrypto) e verificação server-side para ações sensíveis (`/api/auth/verify-password`).
- **StreamPix Shield (Anti-Bot):** desafios fotográficos assinados com HMAC-SHA256 + honeypot + proteção contra automação (`webdriver`).
- **Rotas públicas (`/@handle`):** retornam `HTTP 404` real para canais inexistentes, sem renderizar formulários de pagamento.
- **Execução segura de mídia:** validação estrita de `videoId` e UUID de arquivo em `servidor/yt-video-api.mjs` (sem *shell interpolation* nem *path traversal*).

## Reporte de Vulnerabilidades
Caso encontre qualquer falha de segurança, entre em contato pelo canal oficial no Discord (`https://discord.gg/NVTPPpkeCD`) sem divulgar detalhes exploráveis publicamente antes da correção.
