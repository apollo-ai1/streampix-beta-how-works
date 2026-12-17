# Pasta de Servidor & Banco de Dados — StreamPix

Esta pasta concentra todas as **queries SQL de auto-configuração**, adaptadores de banco de dados e scripts de inicialização automática para conectar o aplicativo StreamPix ao servidor (tanto **localmente** quanto em **produção na Cloudflare D1 ou PostgreSQL**).

## Estrutura

- [`database/setup.sql`](./database/setup.sql) — Queries SQL completas (SQLite / Cloudflare D1) idempotentes: cria as 12 tabelas, índices, view analítica `v_platform_overview` e aplica automaticamente os parâmetros técnicos do servidor em `server_config` (com zero dados fictícios).
- [`database/setup.postgres.sql`](./database/setup.postgres.sql) — Versão equivalente para **PostgreSQL / Supabase / Neon / Railway**.
- [`database/queries.js`](./database/queries.js) — Biblioteca de queries preparadas (`ensureDatabaseReady`, `getServerConfigMap`, `updateServerConfig`, `recordPixCheckout`, `syncPixTransactionStatus`, `getDatabaseHealth`) compartilhada pelo Worker (`server.js`) e servidor local.
- [`db-adapter.mjs`](./db-adapter.mjs) — Adaptador SQLite nativo (`node:sqlite`) com interface 100% compatível com Cloudflare D1 (`env.DB`), executando `setup.sql` automaticamente na inicialização.
- [`bootstrap.mjs`](./bootstrap.mjs) — Executável para rodar o setup e inspecionar saúde/tabelas/configurações pelo terminal.

## Como Executar

### 1. Servidor Local (Automático)
O `local-server.mjs` já chama `getLocalDatabase()` na inicialização, cria `servidor/data/streampix.db` e aplica `servidor/database/setup.sql` automaticamente.

Para rodar ou validar manualmente pelo terminal:
```bash
node servidor/bootstrap.mjs
```

### 2. Cloudflare D1 (Produção Edge)
1. Crie o banco D1 na sua conta Cloudflare:
   ```bash
   npx wrangler d1 create streampix-db
   ```
2. Aplique o arquivo de queries automaticamente no banco remoto:
   ```bash
   npx wrangler d1 execute streampix-db --remote --file=servidor/database/setup.sql
   ```
3. Descomente o bloco `d1_databases` em `cloudflare.config.ts` inserindo o `database_id` retornado no passo 1. O `server.js` passará a conectar e auto-validar o schema via `env.DB`.

### 3. PostgreSQL / Supabase / Neon (Opcional)
```bash
psql "$DATABASE_URL" -f servidor/database/setup.postgres.sql
```

## Endpoints de Conexão do Aplicativo

| Método | Rota | Função |
|---|---|---|
| `GET` | `/api/server/status` | Retorna status da conexão com o banco, driver (`local-sqlite` / `cloudflare-d1`), tabelas ativas, métricas agregadas e configurações públicas do servidor. |
| `POST` | `/api/server/setup` | Executa/revalida as queries de auto-configuração do servidor sob demanda (idempotente). |
| `GET` | `/api/server/config` | Lê as configurações técnicas do servidor aplicadas no banco. |
| `POST` | `/api/server/config` | Atualiza chaves válidas de configuração do servidor (ex.: modo manutenção, cadastros, voz Kokoro, anti-bot). |
