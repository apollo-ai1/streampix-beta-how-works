// StreamPix Server — Bootstrap Automático do Banco de Dados
// Execução: node servidor/bootstrap.mjs
import { getLocalDatabase, SETUP_SQL_PATH } from "./db-adapter.mjs";
import { getDatabaseHealth } from "./database/queries.js";

async function runBootstrap() {
  console.log("[StreamPix Servidor] Aplicando queries de configuração automática...");
  console.log(`[StreamPix Servidor] Arquivo SQL: ${SETUP_SQL_PATH}`);

  const db = getLocalDatabase();
  const health = await getDatabaseHealth(db);

  console.log(`[StreamPix Servidor] Banco conectado: ${health.driver} (${db.__dbPath})`);
  console.log(`[StreamPix Servidor] Versão do schema: ${health.schemaVersion}`);
  console.log(`[StreamPix Servidor] Tabelas ativas (${health.tables.length}): ${health.tables.join(", ")}`);
  console.log(`[StreamPix Servidor] Configurações públicas aplicadas (${Object.keys(health.config).length}):`);
  for (const [k, v] of Object.entries(health.config)) {
    console.log(`  - ${k} = ${JSON.stringify(v)}`);
  }
  console.log("[StreamPix Servidor] Auto-configuração concluída com sucesso.");
  db.close();
}

runBootstrap().catch((err) => {
  console.error("[StreamPix Servidor] Falha ao aplicar queries do banco:", err);
  process.exit(1);
});
