// StreamPix Server — Biblioteca Completa de Queries SQL (Cloudflare D1 & SQLite Local)
// Compatível com Workers Edge (sem dependência de filesystem em runtime).

export const SCHEMA_VERSION = "2026.12.02.1";
export const CEO_EMAIL = "admin@example.com";

export const AUTO_SETUP_STATEMENTS = [
  `CREATE TABLE IF NOT EXISTS schema_migrations (
    version TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS server_config (
    config_key TEXT PRIMARY KEY,
    config_value TEXT NOT NULL,
    value_type TEXT NOT NULL DEFAULT 'string',
    category TEXT NOT NULL DEFAULT 'general',
    description TEXT NOT NULL DEFAULT '',
    is_public INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS users (
    id TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    handle TEXT NOT NULL UNIQUE COLLATE NOCASE,
    email TEXT NOT NULL UNIQUE COLLATE NOCASE,
    password_hash TEXT,
    role TEXT NOT NULL DEFAULT 'creator',
    bio TEXT NOT NULL DEFAULT '',
    avatar_url TEXT,
    main_platform TEXT NOT NULL DEFAULT 'Twitch',
    status TEXT NOT NULL DEFAULT 'active',
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS user_platforms (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    platform_id TEXT NOT NULL,
    name TEXT NOT NULL,
    url TEXT NOT NULL,
    is_public INTEGER NOT NULL DEFAULT 1,
    brand_color TEXT,
    icon_url TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    UNIQUE(user_id, platform_id)
  )`,
  `CREATE TABLE IF NOT EXISTS user_sessions (
    token_hash TEXT PRIMARY KEY,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    user_agent TEXT,
    ip_country TEXT,
    expires_at TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS wallets (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    available_cents INTEGER NOT NULL DEFAULT 0,
    pending_cents INTEGER NOT NULL DEFAULT 0,
    total_received_cents INTEGER NOT NULL DEFAULT 0,
    total_withdrawn_cents INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS pix_transactions (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    creator_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    external_ref TEXT NOT NULL UNIQUE,
    provider TEXT NOT NULL DEFAULT 'pix',
    provider_payment_id TEXT,
    payment_method TEXT NOT NULL DEFAULT 'pix',
    direction TEXT NOT NULL DEFAULT 'deposit',
    status TEXT NOT NULL DEFAULT 'pending',
    gross_cents INTEGER NOT NULL,
    fee_cents INTEGER NOT NULL DEFAULT 0,
    iof_cents INTEGER NOT NULL DEFAULT 0,
    net_cents INTEGER NOT NULL DEFAULT 0,
    credited INTEGER NOT NULL DEFAULT 0,
    payer_name TEXT,
    payer_email TEXT,
    ticket_url TEXT,
    metadata_json TEXT,
    alert_payload_json TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    confirmed_at TEXT,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS withdrawal_limits (
    user_id TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
    daily_cents INTEGER NOT NULL DEFAULT 0,
    weekly_cents INTEGER NOT NULL DEFAULT 0,
    monthly_cents INTEGER NOT NULL DEFAULT 0,
    is_paused INTEGER NOT NULL DEFAULT 0,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS alerts_messages (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    transaction_id TEXT REFERENCES pix_transactions(id) ON DELETE SET NULL,
    direction TEXT NOT NULL DEFAULT 'received',
    sender_name TEXT NOT NULL,
    is_anonymous INTEGER NOT NULL DEFAULT 0,
    message_text TEXT NOT NULL,
    amount_cents INTEGER NOT NULL DEFAULT 0,
    fee_cents INTEGER NOT NULL DEFAULT 0,
    net_cents INTEGER NOT NULL DEFAULT 0,
    payment_method TEXT NOT NULL DEFAULT 'pix',
    voice_id TEXT NOT NULL DEFAULT 'alex',
    voice_recording_data TEXT,
    audio_url TEXT,
    receipt_email TEXT,
    is_spam INTEGER NOT NULL DEFAULT 0,
    playback_status TEXT NOT NULL DEFAULT 'queued',
    played_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS subscriptions (
    id TEXT PRIMARY KEY,
    creator_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    supporter_name TEXT NOT NULL,
    supporter_email TEXT,
    plan_name TEXT NOT NULL,
    amount_cents INTEGER NOT NULL,
    status TEXT NOT NULL DEFAULT 'active',
    renews_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS widgets (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    widget_type TEXT NOT NULL,
    name TEXT NOT NULL,
    config_json TEXT NOT NULL DEFAULT '{}',
    is_active INTEGER NOT NULL DEFAULT 1,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS moderation_flags (
    id TEXT PRIMARY KEY,
    audit_id TEXT,
    account_label TEXT NOT NULL,
    reason TEXT NOT NULL,
    risk_score INTEGER NOT NULL DEFAULT 0,
    status TEXT NOT NULL DEFAULT 'pending',
    ip_country TEXT,
    user_agent TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    resolved_at TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS beta_applications (
    id TEXT PRIMARY KEY,
    user_id TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    status TEXT NOT NULL DEFAULT 'pending',
    primary_platform TEXT NOT NULL DEFAULT 'YouTube',
    channels_count INTEGER NOT NULL DEFAULT 0,
    notes TEXT NOT NULL DEFAULT '',
    applied_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    reviewed_at TEXT,
    reviewed_by TEXT
  )`,
  `CREATE TABLE IF NOT EXISTS user_notifications (
    id TEXT PRIMARY KEY,
    user_id TEXT REFERENCES users(id) ON DELETE CASCADE,
    title TEXT NOT NULL,
    message TEXT NOT NULL,
    level TEXT NOT NULL DEFAULT 'info',
    origin TEXT NOT NULL DEFAULT 'manual',
    sent_by TEXT NOT NULL DEFAULT 'admin@example.com',
    is_read INTEGER NOT NULL DEFAULT 0,
    read_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS user_notification_states (
    notification_id TEXT NOT NULL REFERENCES user_notifications(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    is_read INTEGER NOT NULL DEFAULT 0,
    is_starred INTEGER NOT NULL DEFAULT 0,
    read_at TEXT,
    starred_at TEXT,
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    PRIMARY KEY (notification_id, user_id)
  )`,
  `CREATE TABLE IF NOT EXISTS notification_replies (
    id TEXT PRIMARY KEY,
    notification_id TEXT NOT NULL REFERENCES user_notifications(id) ON DELETE CASCADE,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    author_id TEXT REFERENCES users(id) ON DELETE SET NULL,
    author_role TEXT NOT NULL DEFAULT 'user',
    author_name TEXT NOT NULL,
    message TEXT NOT NULL,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS withdrawals (
    id TEXT PRIMARY KEY,
    external_ref TEXT UNIQUE NOT NULL,
    user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    amount_cents INTEGER NOT NULL,
    pix_type TEXT NOT NULL DEFAULT 'cpf',
    pix_key TEXT NOT NULL,
    status TEXT NOT NULL DEFAULT 'pending',
    receipt_code TEXT,
    admin_note TEXT NOT NULL DEFAULT '',
    reviewed_by TEXT,
    reviewed_at TEXT,
    paid_at TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
    updated_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE TABLE IF NOT EXISTS shield_ml_samples (
    id TEXT PRIMARY KEY,
    audit_id TEXT,
    label TEXT NOT NULL DEFAULT 'human',
    verdict TEXT NOT NULL DEFAULT 'pass',
    mouse_score REAL NOT NULL DEFAULT 0,
    ml_human_prob REAL NOT NULL DEFAULT 0.5,
    features_json TEXT NOT NULL DEFAULT '{}',
    user_agent TEXT,
    ip_country TEXT,
    created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
  )`,
  `CREATE INDEX IF NOT EXISTS idx_pix_tx_provider_id ON pix_transactions(provider_payment_id)`,
  `CREATE INDEX IF NOT EXISTS idx_pix_tx_status ON pix_transactions(status)`,
  `CREATE INDEX IF NOT EXISTS idx_alerts_user_created ON alerts_messages(user_id, is_spam, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_mod_flags_status ON moderation_flags(status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_beta_apps_status ON beta_applications(status, applied_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_user_notifs_target ON user_notifications(user_id, is_read, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_user_notif_states_star ON user_notification_states(user_id, is_starred, updated_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_notif_replies_thread ON notification_replies(notification_id, user_id, created_at ASC)`,
  `CREATE INDEX IF NOT EXISTS idx_withdrawals_user_created ON withdrawals(user_id, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_withdrawals_status_created ON withdrawals(status, created_at DESC)`,
  `CREATE INDEX IF NOT EXISTS idx_shield_ml_label ON shield_ml_samples(label, created_at DESC)`,
  `DROP VIEW IF EXISTS v_platform_overview`,
  `CREATE VIEW v_platform_overview AS
    SELECT
      (SELECT COUNT(*) FROM users WHERE status = 'active') AS active_users,
      (SELECT COALESCE(SUM(available_cents), 0) FROM wallets) AS total_wallet_cents,
      (SELECT COALESCE(SUM(gross_cents), 0) FROM pix_transactions WHERE status = 'approved') AS approved_gross_cents,
      (SELECT COALESCE(SUM(fee_cents + iof_cents), 0) FROM pix_transactions WHERE status = 'approved') AS approved_fees_cents,
      (SELECT COALESCE(SUM(net_cents), 0) FROM pix_transactions WHERE status = 'approved') AS approved_net_cents,
      (SELECT COUNT(*) FROM pix_transactions WHERE status = 'approved') AS approved_tx_count,
      (SELECT COUNT(*) FROM alerts_messages WHERE is_spam = 0) AS total_messages,
      (SELECT COUNT(*) FROM subscriptions WHERE status = 'active') AS active_subscriptions,
      (SELECT COUNT(*) FROM moderation_flags WHERE status = 'pending') AS pending_moderation_flags,
      (SELECT COUNT(*) FROM beta_applications WHERE status = 'pending') AS pending_beta_applications,
      (SELECT COUNT(*) FROM beta_applications WHERE status = 'approved') AS approved_beta_applications`
];

export const DEFAULT_SERVER_CONFIG = [
  ["app.name", "StreamPix", "string", "app", "Nome oficial do aplicativo", 1],
  ["app.version", "3.4.0-beta", "string", "app", "Versão atual da plataforma StreamPix", 1],
  ["app.schema_version", SCHEMA_VERSION, "string", "database", "Versão do schema SQL aplicado automaticamente", 1],
  ["app.maintenance_mode", "false", "boolean", "control", "Ativa aviso de manutenção para usuários comuns", 1],
  ["app.registrations_enabled", "true", "boolean", "control", "Permite novos cadastros e aplicações ao Beta", 1],
  ["auth.ceo_email", CEO_EMAIL, "string", "security", "E-mail proprietário com privilégio CEO / DONO", 0],
  ["launch.gate_enabled", "true", "boolean", "launch", "Exibe tela de contagem regressiva de pré-lançamento ao abrir o app", 1],
  ["launch.release_at", "2026-12-14T21:00:00.000Z", "string", "launch", "Data/hora UTC prevista de lançamento público (calcula EM X DIAS)", 1],
  ["launch.music_enabled", "true", "boolean", "launch", "Ativa trilha de fundo em loop da pasta comingmusics", 1],
  ["payments.provider", "pix_direct", "string", "payments", "Processamento ativo de pagamentos PIX", 1],
  ["payments.pix_enabled", "true", "boolean", "payments", "Habilita pagamentos via PIX", 1],
  ["payments.streampix_pay_enabled", "true", "boolean", "payments", "Habilita envio com Saldo StreamPix (taxa 0%)", 1],
  ["payments.min_deposit_cents", "100", "number", "payments", "Valor mínimo em centavos (R$ 1,00)", 1],
  ["payments.mp_pix_fee_percent", "0.0099", "number", "payments", "Tarifa base de processamento PIX (0,99%)", 1],
  ["payments.platform_fee_low_percent", "0.0020", "number", "payments", "Taxa StreamPix para valores baixos (< R$ 100,00) — 0,20%", 1],
  ["payments.platform_fee_high_percent", "0.0005", "number", "payments", "Taxa StreamPix para valores altos (>= R$ 100,00) — 0,05%", 1],
  ["payments.high_value_threshold_cents", "10000", "number", "payments", "Limiar em centavos para faixa reduzida (R$ 100,00)", 1],
  ["payments.fee_percent", "0.0099", "number", "payments", "Taxa base PIX de compatibilidade (0,99%)", 1],
  ["payments.fee_fixed_cents", "0", "number", "payments", "Taxa fixa PIX em centavos (R$ 0,00)", 1],
  ["payments.iof_percent", "0", "number", "payments", "IOF sobre PIX (0% — isento no Brasil)", 1],
  ["security.antibot_strict", "true", "boolean", "security", "StreamPix Shield fotográfico open-source ativo", 1],
  ["ai.voice_enabled", "true", "boolean", "ai", "Leitura de alertas por voz de IA ativa", 1],
  ["ai.default_voice", "alex", "string", "ai", "Voz padrão de leitura de alertas", 1]
];

function parseConfigValue(raw, type) {
  if (type === "boolean") return raw === "true" || raw === "1";
  if (type === "number") return Number(raw);
  if (type === "json") {
    try { return JSON.parse(raw); } catch { return null; }
  }
  return raw;
}

export async function sha256Hex(text) {
  const data = new TextEncoder().encode(String(text || ""));
  const hash = await crypto.subtle.digest("SHA-256", data);
  return [...new Uint8Array(hash)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export function normalizeHandle(raw) {
  return String(raw || "")
    .trim()
    .toLowerCase()
    .replace(/^@+/, "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 32);
}

async function ensureColumnsExist(db, tableName, columnDefs) {
  const { results = [] } = await db.prepare(`PRAGMA table_info(${tableName})`).all();
  const existing = new Set(results.map((r) => r.name));
  for (const [colName, colSql] of columnDefs) {
    if (!existing.has(colName)) {
      await db.prepare(`ALTER TABLE ${tableName} ADD COLUMN ${colName} ${colSql}`).run();
    }
  }
}

let initializedOnce = false;

export async function ensureDatabaseReady(db) {
  if (!db) return { connected: false, driver: "none" };
  if (initializedOnce) return { connected: true, driver: db.__driver || "cloudflare-d1", schemaVersion: SCHEMA_VERSION };

  for (const sql of AUTO_SETUP_STATEMENTS) {
    await db.prepare(sql).run();
  }

  // Migração segura de colunas v2026.11.29.3 / v2026.11.29.4 para bancos existentes
  await ensureColumnsExist(db, "users", [
    ["beta_status", "TEXT NOT NULL DEFAULT 'approved'"]
  ]);
  await ensureColumnsExist(db, "pix_transactions", [
    ["creator_id", "TEXT"],
    ["payment_method", "TEXT NOT NULL DEFAULT 'pix'"],
    ["credited", "INTEGER NOT NULL DEFAULT 0"],
    ["alert_payload_json", "TEXT"]
  ]);
  await ensureColumnsExist(db, "alerts_messages", [
    ["fee_cents", "INTEGER NOT NULL DEFAULT 0"],
    ["net_cents", "INTEGER NOT NULL DEFAULT 0"],
    ["payment_method", "TEXT NOT NULL DEFAULT 'pix'"],
    ["voice_id", "TEXT NOT NULL DEFAULT 'alex'"],
    ["voice_recording_data", "TEXT"],
    ["receipt_email", "TEXT"],
    ["played_at", "TEXT"]
  ]);
  await ensureColumnsExist(db, "user_notifications", [
    ["origin", "TEXT NOT NULL DEFAULT 'manual'"]
  ]);

  for (const [key, value, type, category, description, isPublic] of DEFAULT_SERVER_CONFIG) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO server_config (config_key, config_value, value_type, category, description, is_public)
         VALUES (?, ?, ?, ?, ?, ?)`
      )
      .bind(key, String(value), type, category, description, isPublic)
      .run();
  }

  await db.prepare(`INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (?, ?)`).bind("2026.11.29.1", "initial_streampix_server_autoconfig").run();

  const hasV2 = await db.prepare(`SELECT version FROM schema_migrations WHERE version = ?`).bind("2026.11.29.2").first();
  if (!hasV2) {
    const updatesV2 = [
      ["payments.fee_percent", "0.0099", "Taxa base PIX de compatibilidade (0,99%)"],
      ["payments.fee_fixed_cents", "0", "Taxa fixa PIX em centavos (R$ 0,00)"],
      ["payments.iof_percent", "0", "IOF sobre PIX (0% — isento no Brasil)"]
    ];
    for (const [key, value, desc] of updatesV2) {
      await db.prepare(`UPDATE server_config SET config_value = ?, description = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE config_key = ?`).bind(value, desc, key).run();
    }
    await db.prepare(`INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (?, ?)`).bind("2026.11.29.2", "pix_api_tiered_fees").run();
  }

  const hasV3 = await db.prepare(`SELECT version FROM schema_migrations WHERE version = ?`).bind("2026.11.29.3").first();
  if (!hasV3) {
    const updatesV3 = [
      ["app.name", "StreamPix", "Nome oficial do aplicativo"],
      ["app.version", "3.3.0-beta", "Versão atual da plataforma StreamPix"],
      ["app.schema_version", SCHEMA_VERSION, "Versão do schema SQL aplicado automaticamente"],
      ["payments.provider", "pix_direct", "Processamento ativo de pagamentos PIX"]
    ];
    for (const [key, value, desc] of updatesV3) {
      await db.prepare(`UPDATE server_config SET config_value = ?, description = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE config_key = ?`).bind(value, desc, key).run();
    }
    // Remove chaves legadas com nomes de terceiros da exposição pública
    await db.prepare(`DELETE FROM server_config WHERE config_key IN ('ai.kokoro_voice_enabled', 'ai.kokoro_default_voice', 'ai.model_brand')`).run();
    await db.prepare(`INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (?, ?)`).bind("2026.11.29.3", "full_creator_donations_overlays_streampix_pay").run();
  }

  const hasV4 = await db.prepare(`SELECT version FROM schema_migrations WHERE version = ?`).bind("2026.11.29.4").first();
  if (!hasV4) {
    await db
      .prepare(`UPDATE server_config SET config_value = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE config_key = 'app.schema_version'`)
      .bind(SCHEMA_VERSION)
      .run();
    await db
      .prepare(`UPDATE server_config SET config_value = '3.4.0-beta', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE config_key = 'app.version'`)
      .run();
    await db.prepare(`INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (?, ?)`).bind("2026.11.29.4", "beta_launch_gate_and_applications").run();
  }

  // Garante a conta CEO / Administrador padrão (admin@example.com) sempre ativa com role='ceo'
  const existingCeo = await db
    .prepare(`SELECT id, role, beta_status, status FROM users WHERE LOWER(email) = ? LIMIT 1`)
    .bind(CEO_EMAIL)
    .first();
  if (!existingCeo) {
    await db
      .prepare(
        `INSERT OR IGNORE INTO users (id, name, handle, email, password_hash, role, beta_status, bio, main_platform, status)
         VALUES ('usr_ceo_streampix', 'Jhonnathan', 'jhonnathan', ?, NULL, 'ceo', 'approved', '', 'YouTube', 'active')`
      )
      .bind(CEO_EMAIL)
      .run();
    const seededCeo = await db.prepare(`SELECT id FROM users WHERE LOWER(email) = ? LIMIT 1`).bind(CEO_EMAIL).first();
    if (seededCeo?.id) {
      await db
        .prepare(`INSERT OR IGNORE INTO wallets (user_id, available_cents, pending_cents, total_received_cents, total_withdrawn_cents) VALUES (?, 0, 0, 0, 0)`)
        .bind(seededCeo.id)
        .run();
    }
  } else if (existingCeo.role !== "ceo" || existingCeo.beta_status !== "approved" || existingCeo.status !== "active") {
    await db
      .prepare(`UPDATE users SET role = 'ceo', beta_status = 'approved', status = 'active', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`)
      .bind(existingCeo.id)
      .run();
  }

  const hasV5 = await db.prepare(`SELECT version FROM schema_migrations WHERE version = ?`).bind("2026.11.29.5").first();
  if (!hasV5) {
    await db
      .prepare(`UPDATE server_config SET config_value = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE config_key = 'app.schema_version'`)
      .bind(SCHEMA_VERSION)
      .run();
    await db.prepare(`INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (?, ?)`).bind("2026.11.29.5", "default_ceo_admin_and_timer_gate").run();
  }

  const hasV6 = await db.prepare(`SELECT version FROM schema_migrations WHERE version = ?`).bind("2026.11.29.6").first();
  if (!hasV6) {
    await db
      .prepare(`UPDATE server_config SET config_value = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE config_key = 'app.schema_version'`)
      .bind(SCHEMA_VERSION)
      .run();
    await db.prepare(`INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (?, ?)`).bind("2026.11.29.6", "admin_users_balances_and_notifications").run();
  }

  const hasV7 = await db.prepare(`SELECT version FROM schema_migrations WHERE version = ?`).bind("2026.12.02.1").first();
  if (!hasV7) {
    await db
      .prepare(`UPDATE server_config SET config_value = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE config_key = 'app.schema_version'`)
      .bind(SCHEMA_VERSION)
      .run();
    await db.prepare(`INSERT OR IGNORE INTO schema_migrations (version, name) VALUES (?, ?)`).bind("2026.12.02.1", "notifications_favorites_and_moderator_replies").run();
  }

  initializedOnce = true;
  return { connected: true, driver: db.__driver || "cloudflare-d1", schemaVersion: SCHEMA_VERSION };
}

export async function getServerConfigMap(db, { publicOnly = true } = {}) {
  if (!db) return {};
  await ensureDatabaseReady(db);
  const sql = publicOnly
    ? `SELECT config_key, config_value, value_type FROM server_config WHERE is_public = 1 ORDER BY config_key`
    : `SELECT config_key, config_value, value_type, category, description, is_public, updated_at FROM server_config ORDER BY config_key`;
  const { results = [] } = await db.prepare(sql).all();
  const out = {};
  for (const row of results) {
    out[row.config_key] = parseConfigValue(row.config_value, row.value_type);
  }
  return out;
}

export async function updateServerConfig(db, updates = {}, { allowPrivate = false } = {}) {
  if (!db) return { updated: 0 };
  await ensureDatabaseReady(db);
  const allowedKeys = new Set(
    DEFAULT_SERVER_CONFIG.filter((item) => allowPrivate || item[5] === 1).map(([k]) => k)
  );
  let updated = 0;
  for (const [key, val] of Object.entries(updates)) {
    if (!allowedKeys.has(key)) continue;
    const strVal = typeof val === "object" ? JSON.stringify(val) : String(val);
    await db
      .prepare(`UPDATE server_config SET config_value = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE config_key = ?`)
      .bind(strVal, key)
      .run();
    updated++;
  }
  return { updated };
}

// ============================================================================
// CONTAS, AUTENTICAÇÃO & PERFIL PÚBLICO
// ============================================================================
function serializePublicUser(row) {
  if (!row) return null;
  const emailLower = String(row.email || "").toLowerCase();
  const role = emailLower === CEO_EMAIL ? "ceo" : (row.role || "creator");
  const isCeo = role === "ceo";
  const isAdmin = role === "ceo" || role === "admin";
  return {
    id: row.id,
    name: row.name,
    handle: row.handle,
    email: row.email,
    role,
    isCeo,
    isAdmin,
    isOwner: isCeo,
    betaStatus: isAdmin ? "approved" : (row.beta_status || "approved"),
    bio: row.bio || "",
    avatarUrl: row.avatar_url || null,
    mainPlatform: row.main_platform || "Twitch",
    createdAt: row.created_at
  };
}

export async function ensureWalletRow(db, userId) {
  if (!db || !userId) return;
  await db.prepare(`INSERT OR IGNORE INTO wallets (user_id, available_cents, pending_cents, total_received_cents, total_withdrawn_cents) VALUES (?, 0, 0, 0, 0)`).bind(userId).run();
}

export async function registerUser(db, { name, handle, email, password, mainPlatform = "Twitch" }) {
  await ensureDatabaseReady(db);
  const cleanEmail = String(email || "").trim().toLowerCase();
  const cleanName = String(name || "").trim().slice(0, 80);
  let cleanHandle = normalizeHandle(handle || cleanName || cleanEmail.split("@")[0]);
  if (cleanHandle.length < 3) cleanHandle = `criador${crypto.randomUUID().slice(0, 6)}`;

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
    throw new Error("Informe um e-mail válido.");
  }
  if (!cleanName || cleanName.length < 2) {
    throw new Error("Informe seu nome ou nome do canal.");
  }
  if (String(password || "").length < 6) {
    throw new Error("A senha precisa ter pelo menos 6 caracteres.");
  }

  const passwordHash = await sha256Hex(`${cleanEmail}:${password}`);
  const existingEmail = await db.prepare(`SELECT id, handle, password_hash FROM users WHERE LOWER(email) = ?`).bind(cleanEmail).first();
  if (existingEmail) {
    // Permite à conta CEO pré-criada sem senha concluir a definição da senha na primeira ativação
    if (cleanEmail === CEO_EMAIL && !existingEmail.password_hash) {
      const takenByOther = await db
        .prepare(`SELECT id FROM users WHERE LOWER(handle) = ? AND id != ?`)
        .bind(cleanHandle, existingEmail.id)
        .first();
      const finalHandle = takenByOther ? existingEmail.handle : cleanHandle;
      await db
        .prepare(
          `UPDATE users
           SET name = ?, handle = ?, password_hash = ?, role = 'ceo', beta_status = 'approved', main_platform = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ?`
        )
        .bind(cleanName, finalHandle, passwordHash, String(mainPlatform || "YouTube").slice(0, 40), existingEmail.id)
        .run();
      await ensureWalletRow(db, existingEmail.id);
      const updatedCeo = await db.prepare(`SELECT * FROM users WHERE id = ?`).bind(existingEmail.id).first();
      return serializePublicUser(updatedCeo);
    }
    throw new Error("Já existe uma conta cadastrada com este e-mail.");
  }

  const existingHandle = await db.prepare(`SELECT id FROM users WHERE LOWER(handle) = ?`).bind(cleanHandle).first();
  if (existingHandle) throw new Error(`O identificador @${cleanHandle} já está em uso.`);

  const id = `usr_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
  const role = cleanEmail === CEO_EMAIL ? "ceo" : "creator";

  await db
    .prepare(
      `INSERT INTO users (id, name, handle, email, password_hash, role, bio, main_platform)
       VALUES (?, ?, ?, ?, ?, ?, '', ?)`
    )
    .bind(id, cleanName, cleanHandle, cleanEmail, passwordHash, role, String(mainPlatform || "Twitch").slice(0, 40))
    .run();

  await ensureWalletRow(db, id);
  const user = await db.prepare(`SELECT * FROM users WHERE id = ?`).bind(id).first();
  return serializePublicUser(user);
}

export function maskEmail(email) {
  const clean = String(email || "").trim().toLowerCase();
  const at = clean.indexOf("@");
  if (at < 1) return "****@*****";
  const local = clean.slice(0, at);
  const domain = clean.slice(at + 1);
  const visibleLocal = local.length <= 2
    ? local.slice(0, 1)
    : local.slice(0, Math.min(5, Math.max(2, local.length - 4)));
  const visibleDomain = domain.slice(0, Math.min(2, domain.length));
  return `${visibleLocal}****@${visibleDomain}*****`;
}

export async function findUserByIdentifier(db, identifier) {
  await ensureDatabaseReady(db);
  const ident = String(identifier || "").trim().toLowerCase().replace(/^@/, "");
  if (!ident) return null;
  const user = await db
    .prepare(`SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(handle) = ? LIMIT 1`)
    .bind(ident, ident)
    .first();
  if (!user) return null;
  await ensureWalletRow(db, user.id);
  return serializePublicUser(user);
}

export async function getUserById(db, userId) {
  if (!db || !userId) return null;
  await ensureDatabaseReady(db);
  const user = await db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userId).first();
  if (!user) return null;
  await ensureWalletRow(db, user.id);
  return serializePublicUser(user);
}

export async function authenticateUser(db, { identifier, password }) {
  await ensureDatabaseReady(db);
  const ident = String(identifier || "").trim().toLowerCase().replace(/^@/, "");
  if (!ident || !password) throw new Error("Informe e-mail/usuário e senha.");

  const user = await db
    .prepare(`SELECT * FROM users WHERE LOWER(email) = ? OR LOWER(handle) = ? LIMIT 1`)
    .bind(ident, ident)
    .first();

  if (!user) throw new Error("Conta não encontrada. Crie sua conta para começar.");
  if (!user.password_hash) {
    throw new Error("Esta conta ainda não definiu senha. Use 'Usar código' ou cadastre uma senha para acessar.");
  }
  const expectedHash = await sha256Hex(`${String(user.email).toLowerCase()}:${password}`);
  const legacyHash = await sha256Hex(String(password));
  if (user.password_hash !== expectedHash && user.password_hash !== legacyHash) {
    throw new Error("Senha incorreta. Confira seus dados e tente novamente.");
  }
  await ensureWalletRow(db, user.id);
  return serializePublicUser(user);
}

export async function verifyUserPassword(db, userId, password) {
  await ensureDatabaseReady(db);
  if (!userId || !password) throw new Error("Informe sua senha atual.");
  const user = await db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(userId).first();
  if (!user) throw new Error("Conta não encontrada.");
  if (!user.password_hash) {
    throw new Error("Esta conta ainda não possui senha cadastrada.");
  }
  const expectedHash = await sha256Hex(`${String(user.email).toLowerCase()}:${password}`);
  const legacyHash = await sha256Hex(String(password));
  if (user.password_hash !== expectedHash && user.password_hash !== legacyHash) {
    throw new Error("Senha atual incorreta. Verifique e tente novamente.");
  }
  return true;
}

export async function changeUserPassword(db, userId, currentPassword, newPassword) {
  await ensureDatabaseReady(db);
  const cleanNew = String(newPassword || "");
  if (cleanNew.length < 6) {
    throw new Error("A nova senha precisa ter pelo menos 6 caracteres.");
  }
  await verifyUserPassword(db, userId, currentPassword);
  const user = await db.prepare(`SELECT id, email FROM users WHERE id = ? LIMIT 1`).bind(userId).first();
  if (!user) throw new Error("Conta não encontrada.");
  const nextHash = await sha256Hex(`${String(user.email).toLowerCase()}:${cleanNew}`);
  await db
    .prepare(`UPDATE users SET password_hash = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`)
    .bind(nextHash, user.id)
    .run();
  return true;
}

export async function createUserSession(db, userId, { userAgent = "", ipCountry = "BR" } = {}) {
  await ensureDatabaseReady(db);
  const rawToken = `spx_${crypto.randomUUID().replace(/-/g, "")}${crypto.randomUUID().replace(/-/g, "").slice(0, 16)}`;
  const tokenHash = await sha256Hex(rawToken);
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  await db
    .prepare(`INSERT INTO user_sessions (token_hash, user_id, user_agent, ip_country, expires_at) VALUES (?, ?, ?, ?, ?)`)
    .bind(tokenHash, userId, String(userAgent || "").slice(0, 220), String(ipCountry || "BR").slice(0, 12), expiresAt)
    .run();
  return { token: rawToken, expiresAt };
}

export async function getUserBySessionToken(db, rawToken) {
  if (!db || !rawToken) return null;
  await ensureDatabaseReady(db);
  const clean = String(rawToken).replace(/^Bearer\s+/i, "").trim();
  if (!clean) return null;
  const tokenHash = await sha256Hex(clean);
  const row = await db
    .prepare(
      `SELECT u.*, s.expires_at
       FROM user_sessions s
       JOIN users u ON u.id = s.user_id
       WHERE s.token_hash = ? LIMIT 1`
    )
    .bind(tokenHash)
    .first();
  if (!row) return null;
  if (row.expires_at && new Date(row.expires_at).getTime() < Date.now()) {
    await db.prepare(`DELETE FROM user_sessions WHERE token_hash = ?`).bind(tokenHash).run();
    return null;
  }
  await ensureWalletRow(db, row.id);
  return serializePublicUser(row);
}

export async function revokeUserSession(db, rawToken) {
  if (!db || !rawToken) return;
  await ensureDatabaseReady(db);
  const clean = String(rawToken).replace(/^Bearer\s+/i, "").trim();
  if (!clean) return;
  const tokenHash = await sha256Hex(clean);
  await db.prepare(`DELETE FROM user_sessions WHERE token_hash = ?`).bind(tokenHash).run();
}

async function getCreatorPageBgConfig(db, userId) {
  if (!db || !userId) return { pageBgUrl: null, pageBgType: null };
  try {
    const row = await db.prepare(`SELECT value FROM server_config WHERE key = ? LIMIT 1`).bind(`creator.bg.${userId}`).first();
    if (row?.value) {
      const parsed = JSON.parse(row.value);
      return {
        pageBgUrl: parsed?.url ? String(parsed.url) : null,
        pageBgType: parsed?.type ? String(parsed.type) : null
      };
    }
  } catch {}
  return { pageBgUrl: null, pageBgType: null };
}

export async function updateUserProfile(db, userId, { name, handle, bio, avatarUrl, mainPlatform, pageBgUrl, pageBgType } = {}) {
  await ensureDatabaseReady(db);
  const current = await db.prepare(`SELECT * FROM users WHERE id = ?`).bind(userId).first();
  if (!current) throw new Error("Usuário não encontrado.");

  const nextName = name !== undefined ? String(name).trim().slice(0, 80) || current.name : current.name;
  let nextHandle = current.handle;
  if (handle !== undefined && normalizeHandle(handle).length >= 3) {
    const candidate = normalizeHandle(handle);
    if (candidate !== current.handle.toLowerCase()) {
      const taken = await db.prepare(`SELECT id FROM users WHERE LOWER(handle) = ? AND id != ?`).bind(candidate, userId).first();
      if (taken) throw new Error(`O @${candidate} já está sendo usado por outro criador.`);
      nextHandle = candidate;
    }
  }
  const nextBio = bio !== undefined ? String(bio).trim().slice(0, 320) : current.bio;
  const nextAvatar = avatarUrl !== undefined ? (avatarUrl ? String(avatarUrl).slice(0, 750000) : null) : current.avatar_url;
  const nextPlatform = mainPlatform !== undefined ? String(mainPlatform).trim().slice(0, 40) : current.main_platform;

  await db
    .prepare(
      `UPDATE users
       SET name = ?, handle = ?, bio = ?, avatar_url = ?, main_platform = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`
    )
    .bind(nextName, nextHandle, nextBio, nextAvatar, nextPlatform, userId)
    .run();

  if (pageBgUrl !== undefined) {
    const cleanBg = pageBgUrl ? String(pageBgUrl).trim().slice(0, 7000000) : "";
    const cleanType = pageBgType ? String(pageBgType).trim().slice(0, 24) : (cleanBg ? "auto" : "");
    await db
      .prepare(
        `INSERT INTO server_config (key, value, value_type, description, is_public, updated_at)
         VALUES (?, ?, 'json', 'Fundo personalizado da página do criador', 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
         ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at`
      )
      .bind(`creator.bg.${userId}`, JSON.stringify({ url: cleanBg || null, type: cleanType || null }))
      .run();
  }

  const updated = await db.prepare(`SELECT * FROM users WHERE id = ?`).bind(userId).first();
  const bgCfg = await getCreatorPageBgConfig(db, userId);
  return { ...serializePublicUser(updated), ...bgCfg };
}

export async function getPublicCreatorByHandle(db, rawHandle, { includeDonationBackground = false } = {}) {
  if (!db) return null;
  await ensureDatabaseReady(db);
  const clean = normalizeHandle(rawHandle);
  if (!clean) return null;
  const row = await db
    .prepare(`SELECT id, name, handle, bio, avatar_url, main_platform FROM users WHERE LOWER(handle) = ? AND status = 'active' LIMIT 1`)
    .bind(clean)
    .first();
  if (!row) return null;
  const bgCfg = await getCreatorPageBgConfig(db, row.id);
  const donationSettings = await getCreatorDonationScreenSettings(db, row.id, { includeBackground: includeDonationBackground });
  const { results: channels = [] } = await db
    .prepare(`SELECT platform_id, name, url FROM user_platforms WHERE user_id = ? AND is_public = 1 ORDER BY created_at ASC`)
    .bind(row.id)
    .all();
  const primaryChannel = channels.find((channel) => String(channel.name || "").toLowerCase() === String(row.main_platform || "").toLowerCase()) || channels[0] || null;
  return {
    id: row.id,
    name: row.name,
    handle: row.handle,
    bio: row.bio || "",
    avatarUrl: row.avatar_url || null,
    mainPlatform: row.main_platform || "Twitch",
    channelUrl: primaryChannel?.url || null,
    donationSettings,
    ...bgCfg
  };
}

const DEFAULT_DONATION_SCREEN_SETTINGS = Object.freeze({
  enabledModes: ["text", "voice", "both"],
  textLimit: 250,
  voiceLimitSeconds: 45,
  minDonationCents: 100,
  minVoiceDonationCents: 500,
  textMessagePriceCents: 100,
  backgroundMode: "profile-background",
  backgroundUrl: "",
  backgroundType: "",
  showReturnLink: true
});

export async function getCreatorDonationScreenSettings(db, userId, { includeBackground = false } = {}) {
  if (!db || !userId) return { ...DEFAULT_DONATION_SCREEN_SETTINGS };
  await ensureDatabaseReady(db);
  const configColumn = includeBackground ? "config_json" : "json_remove(config_json, '$.backgroundUrl') AS config_json";
  const row = await db.prepare(`SELECT ${configColumn} FROM widgets WHERE user_id = ? AND widget_type = 'donation_screen' AND is_active = 1 ORDER BY updated_at DESC LIMIT 1`).bind(userId).first();
  let parsed = {};
  try { parsed = JSON.parse(row?.config_json || "{}"); } catch {}
  const modes = Array.isArray(parsed.enabledModes)
    ? [...new Set(parsed.enabledModes.filter((mode) => ["text", "voice", "both"].includes(mode)))]
    : DEFAULT_DONATION_SCREEN_SETTINGS.enabledModes;
  return {
    ...DEFAULT_DONATION_SCREEN_SETTINGS,
    ...parsed,
    enabledModes: modes.length ? modes : [...DEFAULT_DONATION_SCREEN_SETTINGS.enabledModes],
    textLimit: Math.max(1, Math.min(420, Math.round(Number(parsed.textLimit) || 250))),
    voiceLimitSeconds: Math.max(1, Math.min(45, Math.round(Number(parsed.voiceLimitSeconds) || 45))),
    minDonationCents: Math.max(100, Math.min(1000000, Math.round(Number(parsed.minDonationCents) || 100))),
    minVoiceDonationCents: Math.max(100, Math.min(1000000, Math.round(Number(parsed.minVoiceDonationCents) || 500))),
    textMessagePriceCents: Math.max(100, Math.min(1000000, Math.round(Number(parsed.textMessagePriceCents) || 100))),
    backgroundMode: ["profile-background", "profile-avatar", "custom"].includes(parsed.backgroundMode) ? parsed.backgroundMode : "profile-background",
    backgroundUrl: String(parsed.backgroundUrl || "").slice(0, 7000000),
    backgroundType: ["image", "video", "youtube", "auto"].includes(parsed.backgroundType) ? parsed.backgroundType : "",
    showReturnLink: parsed.showReturnLink !== false
  };
}

// ============================================================================
// CARTEIRA, DEPÓSITOS PIX, DOAÇÕES PIX & STREAMPIX PAY (TAXA ZERO)
// ============================================================================
export async function getWalletSnapshot(db, userId) {
  await ensureDatabaseReady(db);
  await ensureWalletRow(db, userId);
  const wallet = await db.prepare(`SELECT * FROM wallets WHERE user_id = ?`).bind(userId).first();
  const { results: txRows = [] } = await db
    .prepare(
      `SELECT id, external_ref, direction, payment_method, status, gross_cents, fee_cents, iof_cents, net_cents, payer_name, metadata_json, created_at, confirmed_at, user_id, creator_id
       FROM pix_transactions
       WHERE status = 'approved' AND (user_id = ? OR creator_id = ?)
       ORDER BY COALESCE(confirmed_at, created_at) DESC
       LIMIT 60`
    )
    .bind(userId, userId)
    .all();

  const { results: wdRows = [] } = await db
    .prepare(
      `SELECT id, external_ref, amount_cents, pix_type, pix_key, status, receipt_code, admin_note, reviewed_by, reviewed_at, paid_at, created_at, updated_at
       FROM withdrawals
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 40`
    )
    .bind(userId)
    .all()
    .catch(() => ({ results: [] }));

  const txLedger = txRows.map((row) => {
    let meta = {};
    try { meta = JSON.parse(row.metadata_json || "{}"); } catch {}
    const isOutgoingDonation = row.direction === "donate" && row.user_id === userId && row.creator_id && row.creator_id !== userId;
    return {
      id: row.id,
      ref: row.external_ref,
      direction: isOutgoingDonation ? "donate_sent" : row.direction,
      paymentMethod: row.payment_method || "pix",
      status: row.status || "approved",
      grossCents: Number(row.gross_cents || 0),
      feeCents: Number(row.fee_cents || 0),
      iofCents: Number(row.iof_cents || 0),
      netCents: Number(row.net_cents || 0),
      mpFeeCents: Number(meta.mpFeeCents || 0),
      platformFeeCents: Number(meta.platformFeeCents || 0),
      tier: meta.tier || "low",
      payerName: row.payer_name || null,
      creditedAt: row.confirmed_at || row.created_at
    };
  });

  const wdLedger = wdRows.map((w) => ({
    id: w.id,
    withdrawalId: w.id,
    ref: w.external_ref,
    direction: "withdraw",
    paymentMethod: "pix_withdraw",
    status: w.status || "pending",
    grossCents: Number(w.amount_cents || 0),
    feeCents: 0,
    iofCents: 0,
    netCents: Number(w.amount_cents || 0),
    pixType: w.pix_type || "cpf",
    pixKey: w.pix_key || "",
    receiptCode: w.receipt_code || "",
    adminNote: w.admin_note || "",
    reviewedBy: w.reviewed_by || null,
    paidAt: w.paid_at || null,
    reviewedAt: w.reviewed_at || null,
    creditedAt: w.created_at
  }));

  const ledger = [...wdLedger, ...txLedger]
    .sort((a, b) => new Date(b.creditedAt || 0).getTime() - new Date(a.creditedAt || 0).getTime())
    .slice(0, 60);

  return {
    availableCents: Number(wallet?.available_cents || 0),
    pendingCents: Number(wallet?.pending_cents || 0),
    totalReceivedCents: Number(wallet?.total_received_cents || 0),
    totalWithdrawnCents: Number(wallet?.total_withdrawn_cents || 0),
    withdrawals: wdLedger,
    ledger
  };
}

export async function recordPixCheckout(db, tx) {
  if (!db) return null;
  await ensureDatabaseReady(db);
  const id = tx.id || `tx_${crypto.randomUUID().slice(0, 12)}`;
  const metadataJson = tx.metadata
    ? JSON.stringify(tx.metadata)
    : JSON.stringify({
        mpFeeCents: Number(tx.mpFeeCents || 0),
        platformFeeCents: Number(tx.platformFeeCents || 0),
        tier: tx.tier || "low",
        mpFeePercent: Number(tx.mpFeePercent || 0),
        platformFeePercent: Number(tx.platformFeePercent || 0),
        totalFeePercent: Number(tx.totalFeePercent || 0)
      });
  const alertPayloadJson = tx.alertPayload ? JSON.stringify(tx.alertPayload) : null;

  await db
    .prepare(
      `INSERT OR IGNORE INTO pix_transactions
       (id, user_id, creator_id, external_ref, provider, provider_payment_id, payment_method, direction, status, gross_cents, fee_cents, iof_cents, net_cents, credited, payer_name, payer_email, ticket_url, metadata_json, alert_payload_json)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      tx.userId || null,
      tx.creatorId || tx.userId || null,
      tx.externalRef,
      "pix",
      tx.paymentId ? String(tx.paymentId) : null,
      tx.paymentMethod || "pix",
      tx.direction || "deposit",
      tx.status || "pending",
      Number(tx.grossCents || 0),
      Number(tx.feeCents || 0),
      Number(tx.iofCents || 0),
      Number(tx.netCents || 0),
      tx.payerName || null,
      tx.payerEmail || null,
      tx.ticketUrl || null,
      metadataJson,
      alertPayloadJson
    )
    .run();
  return id;
}

export async function creditApprovedTransactionIdempotent(db, { paymentId, externalRef }) {
  if (!db || (!paymentId && !externalRef)) return { creditedNow: false, tx: null };
  await ensureDatabaseReady(db);

  const tx = paymentId
    ? await db.prepare(`SELECT * FROM pix_transactions WHERE provider_payment_id = ? LIMIT 1`).bind(String(paymentId)).first()
    : await db.prepare(`SELECT * FROM pix_transactions WHERE external_ref = ? LIMIT 1`).bind(String(externalRef)).first();

  if (!tx) return { creditedNow: false, tx: null };
  if (Number(tx.credited) === 1) return { creditedNow: false, tx };

  // Marca como aprovado e creditado atomicamente (condição WHERE credited = 0 impede duplo crédito)
  const claim = await db
    .prepare(
      `UPDATE pix_transactions
       SET status = 'approved',
           credited = 1,
           confirmed_at = COALESCE(confirmed_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ? AND credited = 0`
    )
    .bind(tx.id)
    .run();

  const changes = Number(claim?.meta?.changes ?? claim?.changes ?? 0);
  if (changes === 0) return { creditedNow: false, tx };

  const beneficiaryId = tx.creator_id || tx.user_id;
  const netCents = Math.max(0, Number(tx.net_cents || 0));

  if (beneficiaryId && netCents > 0) {
    await ensureWalletRow(db, beneficiaryId);
    await db
      .prepare(
        `UPDATE wallets
         SET available_cents = available_cents + ?,
             total_received_cents = total_received_cents + ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE user_id = ?`
      )
      .bind(netCents, netCents, beneficiaryId)
      .run();
  }

  // Se for doação para criador, enfileira alerta OBS + voz na hora
  let alertId = null;
  if (tx.direction === "donate" && beneficiaryId) {
    let payload = {};
    try { payload = JSON.parse(tx.alert_payload_json || "{}"); } catch {}
    alertId = `alt_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
    await db
      .prepare(
        `INSERT INTO alerts_messages
         (id, user_id, transaction_id, direction, sender_name, is_anonymous, message_text, amount_cents, fee_cents, net_cents, payment_method, voice_id, voice_recording_data, receipt_email, is_spam, playback_status)
         VALUES (?, ?, ?, 'received', ?, 0, ?, ?, ?, ?, 'pix', ?, ?, ?, 0, 'queued')`
      )
      .bind(
        alertId,
        beneficiaryId,
        tx.id,
        String(payload.senderName || tx.payer_name || "Apoiador").slice(0, 60),
        String(payload.messageText || "").slice(0, 420),
        Number(tx.gross_cents || 0),
        Number(tx.fee_cents || 0),
        netCents,
        String(payload.voiceId || "alex").slice(0, 32),
        payload.voiceRecordingData ? String(payload.voiceRecordingData).slice(0, 900000) : null,
        payload.receiptEmail ? String(payload.receiptEmail).trim().toLowerCase().slice(0, 180) : null
      )
      .run();
  }

  return { creditedNow: true, tx, alertId, beneficiaryId, netCents };
}

export async function syncPixTransactionStatus(db, { paymentId, externalRef, status }) {
  if (!db || (!paymentId && !externalRef)) return null;
  await ensureDatabaseReady(db);
  const cleanStatus = ["pending", "approved", "rejected", "cancelled", "expired", "refunded"].includes(status)
    ? status
    : "pending";

  if (cleanStatus === "approved") {
    const creditRes = await creditApprovedTransactionIdempotent(db, { paymentId, externalRef });
    return { status: "approved", ...creditRes };
  }

  if (paymentId) {
    await db
      .prepare(`UPDATE pix_transactions SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE provider_payment_id = ?`)
      .bind(cleanStatus, String(paymentId))
      .run();
  } else if (externalRef) {
    await db
      .prepare(`UPDATE pix_transactions SET status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE external_ref = ?`)
      .bind(cleanStatus, String(externalRef))
      .run();
  }
  return { status: cleanStatus };
}

export async function executeStreamPixPayDonation(db, {
  donorUserId,
  creatorHandle,
  senderName,
  receiptEmail,
  amountCents,
  messageText = "",
  voiceId = "alex",
  voiceRecordingData = null
}) {
  await ensureDatabaseReady(db);
  const cents = Math.round(Number(amountCents || 0));
  if (!Number.isFinite(cents) || cents < 100) {
    throw new Error("O valor mínimo da doação é R$ 1,00.");
  }

  const creator = await getPublicCreatorByHandle(db, creatorHandle);
  if (!creator) throw new Error("Criador não encontrado.");

  await ensureWalletRow(db, donorUserId);
  await ensureWalletRow(db, creator.id);

  // Debita atomicamente apenas se houver saldo suficiente (evita saldo negativo/corrida)
  const debit = await db
    .prepare(
      `UPDATE wallets
       SET available_cents = available_cents - ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE user_id = ? AND available_cents >= ?`
    )
    .bind(cents, donorUserId, cents)
    .run();

  const debited = Number(debit?.meta?.changes ?? debit?.changes ?? 0);
  if (debited === 0) {
    throw new Error("Saldo insuficiente no StreamPix Pay. Deposite via PIX ou escolha pagar por PIX.");
  }

  // StreamPix Pay = TAXA ZERO! 100% do valor vai líquido para o criador!
  await db
    .prepare(
      `UPDATE wallets
       SET available_cents = available_cents + ?,
           total_received_cents = total_received_cents + ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE user_id = ?`
    )
    .bind(cents, cents, creator.id)
    .run();

  const txId = `tx_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  const externalRef = `SPP-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const cleanSender = String(senderName || "Apoiador").trim().slice(0, 60);
  const cleanMsg = String(messageText || "").trim().slice(0, 420);
  const cleanVoice = String(voiceId || "alex").slice(0, 32);
  const cleanReceipt = receiptEmail ? String(receiptEmail).trim().toLowerCase().slice(0, 180) : null;

  await db
    .prepare(
      `INSERT INTO pix_transactions
       (id, user_id, creator_id, external_ref, provider, payment_method, direction, status, gross_cents, fee_cents, iof_cents, net_cents, credited, payer_name, payer_email, metadata_json, confirmed_at)
       VALUES (?, ?, ?, ?, 'streampix_pay', 'streampix_pay', 'donate', 'approved', ?, 0, 0, ?, 1, ?, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`
    )
    .bind(
      txId,
      donorUserId,
      creator.id,
      externalRef,
      cents,
      cents,
      cleanSender,
      cleanReceipt,
      JSON.stringify({ zeroFee: true, method: "streampix_pay", creatorHandle: creator.handle })
    )
    .run();

  const alertId = `alt_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
  await db
    .prepare(
      `INSERT INTO alerts_messages
       (id, user_id, transaction_id, direction, sender_name, is_anonymous, message_text, amount_cents, fee_cents, net_cents, payment_method, voice_id, voice_recording_data, receipt_email, is_spam, playback_status)
       VALUES (?, ?, ?, 'received', ?, 0, ?, ?, 0, ?, 'streampix_pay', ?, ?, ?, 0, 'queued')`
    )
    .bind(
      alertId,
      creator.id,
      txId,
      cleanSender,
      cleanMsg,
      cents,
      cents,
      cleanVoice,
      voiceRecordingData ? String(voiceRecordingData).slice(0, 900000) : null,
      cleanReceipt
    )
    .run();

  const donorWallet = await db.prepare(`SELECT available_cents FROM wallets WHERE user_id = ?`).bind(donorUserId).first();
  return {
    txId,
    externalRef,
    alertId,
    creatorHandle: creator.handle,
    creatorName: creator.name,
    grossCents: cents,
    feeCents: 0,
    netCents: cents,
    donorRemainingCents: Number(donorWallet?.available_cents || 0)
  };
}

// ============================================================================
// WIDGETS OBS (TEMPO REAL) & FILA DE ALERTAS
// ============================================================================
export async function upsertCreatorWidget(db, userId, { id, widgetType, type, name = "qrcode-01", config = {} }) {
  await ensureDatabaseReady(db);
  const rawType = String(widgetType || type || "qrcode").trim().slice(0, 30);
  const isVoicePrefs = rawType === "alerts_voice" || rawType === "alert";
  const isDynamicAd = rawType === "dynamic_ad" || config?.widgetSubtype === "dynamic_ad";
  const isDonationScreen = rawType === "donation_screen";
  const typeClean = isVoicePrefs
    ? "alert"
    : isDynamicAd
      ? "video"
      : (["qrcode", "goal", "polls", "alert", "video", "music", "donation_screen"].includes(rawType) ? rawType : "qrcode");
  const safeName = String(name || (isVoicePrefs ? "alerts-voice-prefs" : isDynamicAd ? "anuncio-dinamico-01" : "qrcode-live")).trim().slice(0, 80);

  let safeConfigObj;
  if (isVoicePrefs) {
    const enabled = Array.isArray(config.enabledVoices)
      ? [...new Set(config.enabledVoices.map((v) => String(v || "").trim().toLowerCase()).filter(Boolean))].slice(0, 16)
      : ["alex", "clara", "lucas", "sofia", "marina", "bruno", "narrador", "locutor"];
    safeConfigObj = {
      defaultVoice: String(config.defaultVoice || enabled[0] || "alex").trim().toLowerCase().slice(0, 32),
      enabledVoices: enabled.length ? enabled : ["alex"],
      speed: Math.max(0.75, Math.min(1.4, Number(config.speed) || 1.0)),
      minVoiceCents: Math.max(0, Math.min(1000000, Math.round(Number(config.minVoiceCents ?? 100)))),
      testText: String(config.testText || "").slice(0, 240),
      alertStyle: config.alertStyle === "floating" ? "floating" : "leaf",
      alertSound: ["twitch_bits", "live_pop", "streampix", "coin", "broadcast", "none"].includes(config.alertSound) ? config.alertSound : "twitch_bits",
      alertSoundVolume: Math.max(0, Math.min(1, Number(config.alertSoundVolume ?? 0.9)))
    };
  } else if (isDonationScreen) {
    const modes = Array.isArray(config.enabledModes)
      ? [...new Set(config.enabledModes.filter((mode) => ["text", "voice", "both"].includes(mode)))]
      : [...DEFAULT_DONATION_SCREEN_SETTINGS.enabledModes];
    const rawBackground = String(config.backgroundUrl || "").trim();
    const safeBackground = /^(https?:\/\/|\/|data:image\/[a-z0-9.+-]+;base64,|data:video\/[a-z0-9.+-]+;base64,)/i.test(rawBackground)
      ? rawBackground.slice(0, 7000000)
      : "";
    safeConfigObj = {
      enabledModes: modes.length ? modes : [...DEFAULT_DONATION_SCREEN_SETTINGS.enabledModes],
      textLimit: Math.max(1, Math.min(420, Math.round(Number(config.textLimit) || 250))),
      voiceLimitSeconds: Math.max(1, Math.min(45, Math.round(Number(config.voiceLimitSeconds) || 45))),
      minDonationCents: Math.max(100, Math.min(1000000, Math.round(Number(config.minDonationCents) || 100))),
      minVoiceDonationCents: Math.max(100, Math.min(1000000, Math.round(Number(config.minVoiceDonationCents) || 500))),
      textMessagePriceCents: Math.max(100, Math.min(1000000, Math.round(Number(config.textMessagePriceCents) || 100))),
      backgroundMode: ["profile-background", "profile-avatar", "custom"].includes(config.backgroundMode) ? config.backgroundMode : "profile-background",
      backgroundUrl: safeBackground,
      backgroundType: ["image", "video", "youtube", "auto"].includes(config.backgroundType) ? config.backgroundType : "",
      showReturnLink: config.showReturnLink !== false
    };
  } else if (isDynamicAd) {
    const sanitizeZone = (z, defaults) => ({
      enabled: z?.enabled !== false,
      side: z?.side === "right" ? "right" : "left",
      widthPct: Math.max(12, Math.min(42, Number(z?.widthPct ?? defaults.widthPct) || defaults.widthPct)),
      heightPct: Math.max(8, Math.min(34, Number(z?.heightPct ?? defaults.heightPct) || defaults.heightPct)),
      spanMode: z?.spanMode === "full" ? "full" : "beside-sidebar",
      bgColor: String(z?.bgColor || defaults.bgColor).slice(0, 24),
      bgColor2: String(z?.bgColor2 || defaults.bgColor2).slice(0, 24),
      useGradient: z?.useGradient !== false,
      opacity: Math.max(0, Math.min(100, Number(z?.opacity ?? 96))),
      borderColor: String(z?.borderColor || "#14d3e0").slice(0, 24),
      borderWidth: Math.max(0, Math.min(8, Number(z?.borderWidth ?? 2))),
      bgImage: String(z?.bgImage || "").slice(0, 700000),
      bgImageMeta: String(z?.bgImageMeta || "").slice(0, 120),
      bgFit: z?.bgFit === "contain" ? "contain" : "cover",
      bgPosX: Math.max(0, Math.min(100, Number(z?.bgPosX ?? 50))),
      bgPosY: Math.max(0, Math.min(100, Number(z?.bgPosY ?? 50))),
      bgScrimColor: String(z?.bgScrimColor || "#050914").slice(0, 24),
      bgScrimOpacity: Math.max(0, Math.min(90, Number(z?.bgScrimOpacity ?? 35)))
    });
    const rawElements = Array.isArray(config.elements) ? config.elements.slice(0, 24) : [];
    const safeElements = rawElements.map((el) => {
      const base = {
        id: String(el?.id || `el_${Math.random().toString(36).slice(2, 8)}`).slice(0, 40),
        type: ["text", "image", "qrcode"].includes(el?.type) ? el.type : "text",
        zone: el?.zone === "footer" ? "footer" : "sidebar",
        visible: el?.visible !== false,
        x: Math.max(0, Math.min(100, Number(el?.x ?? 50))),
        y: Math.max(0, Math.min(100, Number(el?.y ?? 50))),
        w: Math.max(4, Math.min(100, Number(el?.w ?? 50))),
        h: Math.max(4, Math.min(100, Number(el?.h ?? 20))),
        rotation: Math.max(-45, Math.min(45, Number(el?.rotation ?? 0))),
        opacity: Math.max(5, Math.min(100, Number(el?.opacity ?? 100))),
        zIndex: Math.max(1, Math.min(99, Number(el?.zIndex ?? 10)))
      };
      if (base.type === "text") {
        return {
          ...base,
          text: String(el?.text || "").slice(0, 220),
          fontSize: Math.max(0.7, Math.min(5, Number(el?.fontSize ?? 1.5))),
          fontWeight: Math.max(400, Math.min(900, Number(el?.fontWeight ?? 700))),
          fontFamily: String(el?.fontFamily || "Inter, 'Helvetica Neue', Arial, sans-serif").slice(0, 80),
          align: ["left", "center", "right"].includes(el?.align) ? el.align : "center",
          color: String(el?.color || "#ffffff").slice(0, 24),
          bgEnabled: Boolean(el?.bgEnabled),
          bgColor: String(el?.bgColor || "#14d3e0").slice(0, 24),
          bgOpacity: Math.max(0, Math.min(100, Number(el?.bgOpacity ?? 90))),
          radius: Math.max(0, Math.min(99, Number(el?.radius ?? 10))),
          shadow: Boolean(el?.shadow),
          anim: ["none", "pulse", "glow", "marquee"].includes(el?.anim) ? el.anim : "none"
        };
      }
      if (base.type === "image") {
        return {
          ...base,
          src: String(el?.src || "").slice(0, 700000),
          mediaMeta: String(el?.mediaMeta || "").slice(0, 120),
          isGif: Boolean(el?.isGif),
          fit: el?.fit === "cover" ? "cover" : "contain",
          radius: Math.max(0, Math.min(50, Number(el?.radius ?? 8))),
          shadow: Boolean(el?.shadow),
          anim: el?.anim === "pulse" ? "pulse" : "none"
        };
      }
      return {
        ...base,
        qrSource: el?.qrSource === "custom" ? "custom" : "streampix",
        customUrl: String(el?.customUrl || "").slice(0, 320),
        cardTheme: ["livepix", "dark", "minimal"].includes(el?.cardTheme) ? el.cardTheme : "livepix",
        moduleStyle: ["fluid", "dots", "sharp"].includes(el?.moduleStyle) ? el.moduleStyle : "fluid",
        centerIcon: el?.centerIcon !== false,
        showUrl: el?.showUrl !== false,
        caption: String(el?.caption || "").slice(0, 40)
      };
    });
    safeConfigObj = {
      widgetSubtype: "dynamic_ad",
      name: safeName,
      stageBg: ["white", "checker", "stream"].includes(config.stageBg) ? config.stageBg : "white",
      sidebar: sanitizeZone(config.sidebar, { widthPct: 22, heightPct: 100, bgColor: "#0b1220", bgColor2: "#16213e" }),
      footer: sanitizeZone(config.footer, { widthPct: 100, heightPct: 16, bgColor: "#0f172a", bgColor2: "#1e1b4b" }),
      elements: safeElements
    };
  } else {
    const cardTheme = ["livepix", "dark", "minimal"].includes(config.cardTheme) ? config.cardTheme : "livepix";
    const corners = ["sharp", "soft", "rounded"].includes(config.corners) ? config.corners : "sharp";
    const moduleStyle = ["fluid", "dots", "sharp"].includes(config.moduleStyle) ? config.moduleStyle : "fluid";
    const rawOrder = Array.isArray(config.classicOrder) && config.classicOrder.length === 4
      ? config.classicOrder.map((k) => (k === "qr" ? "qrcode" : String(k)))
      : ["url", "qrcode", "title", "description"];
    safeConfigObj = {
      cardStyle: "classic",
      cardTheme,
      corners,
      moduleStyle,
      showUrl: config.showUrl !== false,
      centerIcon: config.centerIcon !== false,
      displayTitle: String(config.displayTitle ?? "").slice(0, 60),
      description: String(config.description ?? "").slice(0, 160),
      motion: config.motion === "float" ? "float" : "static",
      titleSize: Math.max(10, Math.min(28, Number(config.titleSize) || 13)),
      titleFont: String(config.titleFont || "Inter, 'Helvetica Neue', Arial, sans-serif").slice(0, 80),
      descriptionSize: Math.max(8, Math.min(22, Number(config.descriptionSize) || 11)),
      descriptionFont: String(config.descriptionFont || "Inter, 'Helvetica Neue', Arial, sans-serif").slice(0, 80),
      classicOrder: rawOrder,
      promoBumperEnabled: config.promoBumperEnabled === true,
      promoIntervalSec: Math.max(15, Math.min(3600, Math.round(Number(config.promoIntervalSec) || 300))),
      promoDurationSec: Math.max(6, Math.min(20, Math.round(Number(config.promoDurationSec) || 10)))
    };
  }
  if (typeClean === "goal") {
    const validSkins = ["default", "fire", "winter", "water", "nature", "air", "volcano", "universe"];
    const validStyles = ["neon", "glass", "pill", "classic"];
    safeConfigObj = {
      name: safeName,
      title: String(config.title || "Meta da Live").slice(0, 90),
      subtitle: String(config.subtitle || "").slice(0, 140),
      targetCents: Math.max(100, Math.min(100000000, Math.round(Number(config.targetCents) || 50000))),
      initialCents: Math.max(0, Math.min(100000000, Math.round(Number(config.initialCents) || 0))),
      autoSyncDonations: config.autoSyncDonations !== false,
      allowOverflow: config.allowOverflow !== false,
      showPercentage: config.showPercentage !== false,
      showAmounts: config.showAmounts !== false,
      showLastDonor: config.showLastDonor !== false,
      shimmer: config.shimmer !== false,
      celebrateOnComplete: config.celebrateOnComplete !== false,
      skin: validSkins.includes(config.skin) ? config.skin : "default",
      style: validStyles.includes(config.style) ? config.style : "neon",
      primaryColor: /^#[0-9a-f]{3,8}$/i.test(String(config.primaryColor || "")) ? String(config.primaryColor) : "#a855f7",
      secondaryColor: /^#[0-9a-f]{3,8}$/i.test(String(config.secondaryColor || "")) ? String(config.secondaryColor) : "#14d3e0",
      bgColor: /^#[0-9a-f]{3,8}$/i.test(String(config.bgColor || "")) ? String(config.bgColor) : "#0b1322",
      textColor: /^#[0-9a-f]{3,8}$/i.test(String(config.textColor || "")) ? String(config.textColor) : "#f8fafc",
      startedAt: typeof config.startedAt === "string" && config.startedAt ? config.startedAt.slice(0, 40) : new Date().toISOString()
    };
  }
  const safeConfig = JSON.stringify(safeConfigObj);
  if (safeConfig.length > (isDonationScreen ? 7500000 : 1900000)) {
    throw new Error("Payload do widget excede o limite de 1,8 MB. Otimize suas imagens ou use URL externa.");
  }

  let targetId = id || null;
  if (!targetId && (isVoicePrefs || isDynamicAd || isDonationScreen || typeClean === "qrcode" || typeClean === "goal")) {
    const existingSingle = await db
      .prepare(`SELECT id FROM widgets WHERE user_id = ? AND widget_type = ? ORDER BY updated_at DESC LIMIT 1`)
      .bind(userId, typeClean)
      .first();
    if (existingSingle?.id) targetId = existingSingle.id;
  }
  const widgetId = targetId || `wdg_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;

  const existing = await db.prepare(`SELECT id FROM widgets WHERE id = ? AND user_id = ?`).bind(widgetId, userId).first();
  if (existing) {
    await db
      .prepare(`UPDATE widgets SET name = ?, config_json = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ? AND user_id = ?`)
      .bind(safeName, safeConfig, widgetId, userId)
      .run();
  } else {
    await db
      .prepare(`INSERT INTO widgets (id, user_id, widget_type, name, config_json, is_active) VALUES (?, ?, ?, ?, ?, 1)`)
      .bind(widgetId, userId, typeClean, safeName, safeConfig)
      .run();
  }

  const row = await db.prepare(`SELECT * FROM widgets WHERE id = ?`).bind(widgetId).first();
  const parsedOut = (() => { try { return JSON.parse(row.config_json || "{}"); } catch { return {}; } })();
  return {
    id: row.id,
    type: parsedOut?.widgetSubtype === "dynamic_ad" ? "dynamic_ad" : row.widget_type,
    name: row.name,
    config: parsedOut,
    updatedAt: row.updated_at
  };
}

export async function getCreatorVoiceSettings(db, userId) {
  const defaults = {
    defaultVoice: "alex",
    enabledVoices: ["alex", "clara", "lucas", "sofia", "marina", "bruno", "narrador", "locutor"],
    speed: 1.0,
    minVoiceCents: 100,
    alertStyle: "leaf",
    alertSound: "streampix",
    alertSoundVolume: 0.9
  };
  if (!db || !userId) return defaults;
  await ensureDatabaseReady(db);
  const row = await db
    .prepare(`SELECT config_json FROM widgets WHERE user_id = ? AND widget_type = 'alert' AND is_active = 1 ORDER BY updated_at DESC LIMIT 1`)
    .bind(userId)
    .first();
  if (!row?.config_json) return defaults;
  try {
    const parsed = JSON.parse(row.config_json);
    return {
      defaultVoice: parsed.defaultVoice || defaults.defaultVoice,
      enabledVoices: Array.isArray(parsed.enabledVoices) && parsed.enabledVoices.length ? parsed.enabledVoices : defaults.enabledVoices,
      speed: Number(parsed.speed) || 1.0,
      minVoiceCents: Number.isFinite(Number(parsed.minVoiceCents)) ? Number(parsed.minVoiceCents) : 100,
      testText: parsed.testText || "",
      alertStyle: parsed.alertStyle === "floating" ? "floating" : "leaf",
      alertSound: ["streampix", "coin", "broadcast", "none"].includes(parsed.alertSound) ? parsed.alertSound : "streampix",
      alertSoundVolume: Number.isFinite(Number(parsed.alertSoundVolume)) ? Math.max(0, Math.min(1, Number(parsed.alertSoundVolume))) : 0.9
    };
  } catch {
    return defaults;
  }
}

export async function listUserWidgets(db, userId) {
  await ensureDatabaseReady(db);
  const { results = [] } = await db
    .prepare(`SELECT id, widget_type, name, updated_at, CASE WHEN widget_type = 'donation_screen' THEN json_remove(config_json, '$.backgroundUrl') ELSE config_json END AS config_json FROM widgets WHERE user_id = ? AND is_active = 1 ORDER BY updated_at DESC`)
    .bind(userId)
    .all();
  return results.map((row) => {
    const parsed = (() => { try { return JSON.parse(row.config_json || "{}"); } catch { return {}; } })();
    if (row.widget_type === "donation_screen") delete parsed.backgroundUrl;
    return {
      id: row.id,
      type: parsed?.widgetSubtype === "dynamic_ad" ? "dynamic_ad" : row.widget_type,
      name: row.name,
      config: parsed,
      updatedAt: row.updated_at
    };
  });
}

export async function getPublicDynamicAdWidget(db, ref) {
  if (!db || !ref) return null;
  await ensureDatabaseReady(db);
  const raw = String(ref).trim();

  let row = await db
    .prepare(
      `SELECT w.*, u.handle, u.name AS creator_name, u.avatar_url
       FROM widgets w
       JOIN users u ON u.id = w.user_id
       WHERE w.id = ? AND w.widget_type = 'video' AND w.is_active = 1 LIMIT 1`
    )
    .bind(raw)
    .first();

  if (row) {
    return {
      widgetId: row.id,
      handle: row.handle,
      creatorName: row.creator_name,
      avatarUrl: row.avatar_url || null,
      config: (() => { try { return JSON.parse(row.config_json || "{}"); } catch { return null; } })(),
      updatedAt: row.updated_at
    };
  }

  const cleanHandle = normalizeHandle(raw);
  const creator = await getPublicCreatorByHandle(db, cleanHandle);
  if (!creator) return null;
  const latest = await db
    .prepare(`SELECT * FROM widgets WHERE user_id = ? AND widget_type = 'video' AND is_active = 1 ORDER BY updated_at DESC LIMIT 1`)
    .bind(creator.id)
    .first();
  if (!latest) return null;
  return {
    widgetId: latest.id,
    handle: creator.handle,
    creatorName: creator.name,
    avatarUrl: creator.avatarUrl,
    config: (() => { try { return JSON.parse(latest.config_json || "{}"); } catch { return null; } })(),
    updatedAt: latest.updated_at
  };
}

export async function deleteUserWidget(db, userId, widgetId) {
  await ensureDatabaseReady(db);
  await db.prepare(`DELETE FROM widgets WHERE id = ? AND user_id = ?`).bind(widgetId, userId).run();
}

export async function getPublicQrWidget(db, ref) {
  if (!db || !ref) return null;
  await ensureDatabaseReady(db);
  const raw = String(ref).trim();

  // 1. Tenta por ID do widget
  let row = await db
    .prepare(
      `SELECT w.*, u.handle, u.name AS creator_name, u.avatar_url
       FROM widgets w
       JOIN users u ON u.id = w.user_id
       WHERE w.id = ? AND w.is_active = 1 LIMIT 1`
    )
    .bind(raw)
    .first();

  // 2. Se não achar por ID, tenta pelo @handle do criador (retorna widget mais recente ou config padrão)
  if (!row) {
    const cleanHandle = normalizeHandle(raw);
    const creator = await getPublicCreatorByHandle(db, cleanHandle);
    if (!creator) return null;
    const latest = await db
      .prepare(`SELECT * FROM widgets WHERE user_id = ? AND widget_type = 'qrcode' AND is_active = 1 ORDER BY updated_at DESC LIMIT 1`)
      .bind(creator.id)
      .first();
    return {
      widgetId: latest?.id || null,
      handle: creator.handle,
      creatorName: creator.name,
      avatarUrl: creator.avatarUrl,
      config: latest
        ? (() => { try { return JSON.parse(latest.config_json || "{}"); } catch { return {}; } })()
        : { cardStyle: "classic", cardTheme: "livepix", corners: "sharp", moduleStyle: "fluid", showUrl: true, centerIcon: true, displayTitle: "", description: "", motion: "static", titleSize: 13, descriptionSize: 11, classicOrder: ["url", "qrcode", "title", "description"] },
      updatedAt: latest?.updated_at || new Date().toISOString()
    };
  }

  return {
    widgetId: row.id,
    handle: row.handle,
    creatorName: row.creator_name,
    avatarUrl: row.avatar_url || null,
    config: (() => { try { return JSON.parse(row.config_json || "{}"); } catch { return {}; } })(),
    updatedAt: row.updated_at
  };
}

export async function getPublicGoalWidget(db, ref) {
  if (!db || !ref) return null;
  await ensureDatabaseReady(db);
  const raw = String(ref).trim();
  const cleanHandle = normalizeHandle(raw);
  const creator = await getPublicCreatorByHandle(db, cleanHandle);
  if (!creator) return null;

  const latest = await db
    .prepare(`SELECT * FROM widgets WHERE user_id = ? AND widget_type = 'goal' AND is_active = 1 ORDER BY updated_at DESC LIMIT 1`)
    .bind(creator.id)
    .first();

  const config = latest
    ? (() => { try { return JSON.parse(latest.config_json || "{}"); } catch { return {}; } })()
    : {
      title: `Meta de ${creator.name}`,
      subtitle: "Apoie a live via PIX!",
      targetCents: 50000,
      initialCents: 0,
      autoSyncDonations: true,
      allowOverflow: true,
      showPercentage: true,
      showAmounts: true,
      showLastDonor: true,
      shimmer: true,
      style: "neon",
      primaryColor: "#a855f7",
      secondaryColor: "#14d3e0",
      bgColor: "#0b1322",
      textColor: "#f8fafc"
    };

  let raisedCents = 0;
  let lastDonor = null;
  try {
    const startedAt = typeof config.startedAt === "string" && config.startedAt ? config.startedAt : "1970-01-01T00:00:00.000Z";
    const sumRow = await db
      .prepare(
        `SELECT COALESCE(SUM(amount_cents), 0) AS total_cents
         FROM alerts_messages
         WHERE user_id = ? AND is_spam = 0 AND direction = 'received' AND created_at >= ?`
      )
      .bind(creator.id, startedAt)
      .first();
    raisedCents = Number(sumRow?.total_cents || 0);

    const lastRow = await db
      .prepare(
        `SELECT sender_name, amount_cents, created_at
         FROM alerts_messages
         WHERE user_id = ? AND is_spam = 0 AND direction = 'received' AND created_at >= ?
         ORDER BY created_at DESC LIMIT 1`
      )
      .bind(creator.id, startedAt)
      .first();
    if (lastRow) {
      lastDonor = {
        senderName: lastRow.sender_name || "Apoiador",
        amountCents: Number(lastRow.amount_cents || 0),
        createdAt: lastRow.created_at
      };
    }
  } catch {}

  return {
    widgetId: latest?.id || null,
    handle: creator.handle,
    creatorName: creator.name,
    avatarUrl: creator.avatarUrl,
    config,
    raisedCents,
    lastDonor,
    updatedAt: latest?.updated_at || new Date().toISOString()
  };
}

export async function getPendingOverlayAlerts(db, rawHandle) {
  if (!db) return [];
  await ensureDatabaseReady(db);
  const creator = await getPublicCreatorByHandle(db, rawHandle);
  if (!creator) return [];
  // Nota de privacidade: NUNCA selecionamos receipt_email para o criador nem para o OBS!
  const { results = [] } = await db
    .prepare(
      `SELECT id, sender_name, message_text, amount_cents, net_cents, payment_method, voice_id, voice_recording_data, created_at
       FROM alerts_messages
       WHERE user_id = ? AND is_spam = 0 AND playback_status = 'queued'
       ORDER BY created_at ASC
       LIMIT 10`
    )
    .bind(creator.id)
    .all();

  return results.map((r) => ({
    id: r.id,
    senderName: r.sender_name,
    messageText: r.message_text || "",
    amountCents: Number(r.amount_cents || 0),
    netCents: Number(r.net_cents || 0),
    paymentMethod: r.payment_method || "pix",
    voiceId: r.voice_id || "alex",
    voiceRecordingData: r.voice_recording_data || null,
    createdAt: r.created_at
  }));
}

export async function markOverlayAlertPlayed(db, alertId) {
  if (!db || !alertId) return;
  await ensureDatabaseReady(db);
  await db
    .prepare(`UPDATE alerts_messages SET playback_status = 'played', played_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`)
    .bind(String(alertId))
    .run();
}

export async function createTestAlert(db, userId, { senderName = "Apoiador Teste", amountCents = 1000, messageText = "Salve na live! Testando o notificador com voz do StreamPix.", voiceId = "alex" } = {}) {
  await ensureDatabaseReady(db);
  const id = `alt_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
  await db
    .prepare(
      `INSERT INTO alerts_messages
       (id, user_id, direction, sender_name, is_anonymous, message_text, amount_cents, fee_cents, net_cents, payment_method, voice_id, is_spam, playback_status)
       VALUES (?, ?, 'received', ?, 0, ?, ?, 0, ?, 'test', ?, 0, 'queued')`
    )
    .bind(id, userId, String(senderName).slice(0, 60), String(messageText).slice(0, 320), Number(amountCents || 1000), Number(amountCents || 1000), String(voiceId || "alex").slice(0, 32))
    .run();
  return id;
}

export async function listCreatorAlertsAndMessages(db, userId) {
  await ensureDatabaseReady(db);
  // Nota de privacidade: receipt_email omitido explicitamente — apenas o sistema usa para recibo.
  const { results = [] } = await db
    .prepare(
      `SELECT id, direction, sender_name, message_text, amount_cents, fee_cents, net_cents, payment_method, voice_id, is_spam, playback_status, created_at
       FROM alerts_messages
       WHERE user_id = ?
       ORDER BY created_at DESC
       LIMIT 60`
    )
    .bind(userId)
    .all();

  return results.map((r) => ({
    id: r.id,
    direction: r.direction,
    senderName: r.sender_name,
    messageText: r.message_text || "",
    amountCents: Number(r.amount_cents || 0),
    feeCents: Number(r.fee_cents || 0),
    netCents: Number(r.net_cents || 0),
    paymentMethod: r.payment_method || "pix",
    voiceId: r.voice_id || "alex",
    isSpam: Number(r.is_spam) === 1,
    playbackStatus: r.playback_status || "queued",
    createdAt: r.created_at
  }));
}

// ============================================================================
// APLICAÇÃO AO BETA & CANAIS CONECTADOS (user_platforms + beta_applications)
// ============================================================================
const PLATFORM_PRESETS = {
  youtube: { name: "YouTube", brandColor: "#ef4444", iconUrl: "uploads/youtube-logo.png", baseUrl: "https://youtube.com/@" },
  twitch: { name: "Twitch", brandColor: "#9146ff", iconUrl: "uploads/twitch-logo.avif", baseUrl: "https://twitch.tv/" },
  kick: { name: "Kick", brandColor: "#53fc18", iconUrl: "uploads/kick-icon.jpg", baseUrl: "https://kick.com/" },
  tiktok: { name: "TikTok", brandColor: "#fe2c55", iconUrl: "uploads/tiktok-logo.png", baseUrl: "https://tiktok.com/@" },
  kwai: { name: "Kwai", brandColor: "#ff7300", iconUrl: "uploads/kwai-icon.webp", baseUrl: "https://kwai.com/@" },
  instagram: { name: "Instagram", brandColor: "#e1306c", iconUrl: null, baseUrl: "https://instagram.com/" },
  outro: { name: "Canal", brandColor: "#14d3e0", iconUrl: null, baseUrl: "https://" }
};

function normalizeChannelUrl(platformId, rawUrl) {
  const val = String(rawUrl || "").trim();
  if (!val) return "";
  if (/^https?:\/\//i.test(val)) return val.slice(0, 320);
  const preset = PLATFORM_PRESETS[platformId] || PLATFORM_PRESETS.outro;
  const cleanHandle = val.replace(/^@+/, "").replace(/^\/+/, "");
  return `${preset.baseUrl}${cleanHandle}`.slice(0, 320);
}

export async function saveUserChannels(db, userId, channels = []) {
  await ensureDatabaseReady(db);
  if (!Array.isArray(channels)) return [];

  const sanitized = [];
  const seenKeys = new Set();
  for (let i = 0; i < channels.length && sanitized.length < 10; i++) {
    const ch = channels[i] || {};
    const rawPlat = String(ch.platform || ch.platformId || "youtube").trim().toLowerCase();
    const basePlat = PLATFORM_PRESETS[rawPlat] ? rawPlat : "outro";
    const preset = PLATFORM_PRESETS[basePlat];
    const url = normalizeChannelUrl(basePlat, ch.url || ch.link || ch.handle);
    if (!url) continue;
    const key = seenKeys.has(basePlat) ? `${basePlat}_${i + 1}` : basePlat;
    seenKeys.add(key);
    sanitized.push({
      id: `plt_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`,
      platformId: key,
      name: String(ch.name || preset.name).trim().slice(0, 60) || preset.name,
      url,
      brandColor: preset.brandColor,
      iconUrl: preset.iconUrl
    });
  }

  if (sanitized.length > 0) {
    await db.prepare(`DELETE FROM user_platforms WHERE user_id = ?`).bind(userId).run();
    for (const item of sanitized) {
      await db
        .prepare(
          `INSERT INTO user_platforms (id, user_id, platform_id, name, url, is_public, brand_color, icon_url)
           VALUES (?, ?, ?, ?, ?, 1, ?, ?)`
        )
        .bind(item.id, userId, item.platformId, item.name, item.url, item.brandColor, item.iconUrl)
        .run();
    }
    await db
      .prepare(`UPDATE users SET main_platform = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`)
      .bind(sanitized[0].name, userId)
      .run();
    await db
      .prepare(`UPDATE beta_applications SET primary_platform = ?, channels_count = ? WHERE user_id = ?`)
      .bind(sanitized[0].name, sanitized.length, userId)
      .run();
  }

  return listUserChannels(db, userId);
}

export async function listUserChannels(db, userId) {
  if (!db || !userId) return [];
  await ensureDatabaseReady(db);
  const { results = [] } = await db
    .prepare(`SELECT id, platform_id, name, url, is_public, brand_color, icon_url, created_at FROM user_platforms WHERE user_id = ? ORDER BY created_at ASC`)
    .bind(userId)
    .all();
  return results.map((r) => ({
    id: r.id,
    platformId: r.platform_id,
    name: r.name,
    url: r.url,
    isPublic: Number(r.is_public) === 1,
    brandColor: r.brand_color || "#14d3e0",
    iconUrl: r.icon_url || null,
    createdAt: r.created_at
  }));
}

export async function applyForBeta(db, { name, handle, email, password, channels = [], notes = "", bio = "", avatarUrl = null }) {
  await ensureDatabaseReady(db);
  const validChannels = (Array.isArray(channels) ? channels : []).filter((c) => String(c?.url || c?.link || c?.handle || "").trim().length > 0);
  if (!validChannels.length) {
    throw new Error("Cadastre pelo menos 1 canal (YouTube, Twitch, Kick, TikTok ou Kwai) para se aplicar ao Beta.");
  }

  const firstPlatformName = PLATFORM_PRESETS[String(validChannels[0]?.platform || "youtube").toLowerCase()]?.name || "YouTube";
  const user = await registerUser(db, {
    name,
    handle,
    email,
    password,
    mainPlatform: firstPlatformName
  });

  const betaStatus = user.isCeo ? "approved" : "pending";
  const cleanBio = String(bio || "").trim().slice(0, 320);
  const cleanAvatar = avatarUrl == null || avatarUrl === "" ? null : String(avatarUrl);
  if (cleanAvatar && (cleanAvatar.length > 750000 || !/^data:image\/(jpeg|png|webp);base64,/i.test(cleanAvatar))) {
    throw new Error("A foto precisa ser JPG, PNG ou WebP e ter até 750 KB.");
  }
  await db.prepare(`UPDATE users SET beta_status = ?, bio = ?, avatar_url = ? WHERE id = ?`).bind(betaStatus, cleanBio, cleanAvatar, user.id).run();

  const savedChannels = await saveUserChannels(db, user.id, validChannels);
  const appId = `beta_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
  await db
    .prepare(
      `INSERT OR REPLACE INTO beta_applications (id, user_id, status, primary_platform, channels_count, notes)
       VALUES (?, ?, ?, ?, ?, ?)`
    )
    .bind(appId, user.id, betaStatus, savedChannels[0]?.name || firstPlatformName, savedChannels.length, String(notes || "").trim().slice(0, 400))
    .run();

  const refreshedUser = await getUserById(db, user.id);
  const application = await getBetaApplicationStatus(db, user.id);
  return { user: refreshedUser, channels: savedChannels, application };
}

export async function getBetaApplicationStatus(db, userId) {
  if (!db || !userId) return null;
  await ensureDatabaseReady(db);
  const app = await db.prepare(`SELECT * FROM beta_applications WHERE user_id = ? LIMIT 1`).bind(userId).first();
  if (!app) return null;
  const posRow = await db
    .prepare(`SELECT COUNT(*) AS pos FROM beta_applications WHERE applied_at <= ?`)
    .bind(app.applied_at)
    .first();
  return {
    id: app.id,
    status: app.status,
    primaryPlatform: app.primary_platform,
    channelsCount: Number(app.channels_count || 0),
    notes: app.notes || "",
    appliedAt: app.applied_at,
    reviewedAt: app.reviewed_at || null,
    queuePosition: Number(posRow?.pos || 1)
  };
}

export async function listBetaApplications(db) {
  if (!db) return [];
  await ensureDatabaseReady(db);
  const { results = [] } = await db
    .prepare(
      `SELECT b.*, u.name, u.handle, u.email, u.beta_status
       FROM beta_applications b
       JOIN users u ON u.id = b.user_id
       ORDER BY b.applied_at DESC
       LIMIT 100`
    )
    .all();

  const out = [];
  for (const row of results) {
    const channels = await listUserChannels(db, row.user_id);
    out.push({
      id: row.id,
      userId: row.user_id,
      name: row.name,
      handle: row.handle,
      email: row.email,
      status: row.status,
      primaryPlatform: row.primary_platform,
      channelsCount: channels.length,
      channels,
      notes: row.notes || "",
      appliedAt: row.applied_at,
      reviewedAt: row.reviewed_at || null
    });
  }
  return out;
}

export async function reviewBetaApplication(db, applicationId, { status = "approved", reviewedBy = CEO_EMAIL } = {}) {
  await ensureDatabaseReady(db);
  const cleanStatus = ["approved", "rejected", "pending"].includes(status) ? status : "approved";
  const app = await db.prepare(`SELECT * FROM beta_applications WHERE id = ? LIMIT 1`).bind(applicationId).first();
  if (!app) throw new Error("Aplicação Beta não encontrada.");
  await db
    .prepare(
      `UPDATE beta_applications
       SET status = ?, reviewed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), reviewed_by = ?
       WHERE id = ?`
    )
    .bind(cleanStatus, String(reviewedBy || CEO_EMAIL), applicationId)
    .run();
  await db
    .prepare(`UPDATE users SET beta_status = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`)
    .bind(cleanStatus, app.user_id)
    .run();
  return { id: applicationId, userId: app.user_id, status: cleanStatus };
}

// ============================================================================
// GESTÃO ADMIN/CEO DE USUÁRIOS, SALDOS & NOTIFICAÇÕES
// ============================================================================
export async function listAllUsersAdmin(db, { search = "" } = {}) {
  if (!db) return { users: [], summary: { totalUsers: 0, activeUsers: 0, totalBalanceCents: 0, totalReceivedCents: 0, totalAdmins: 0 } };
  await ensureDatabaseReady(db);
  const q = String(search || "").trim().toLowerCase();
  const { results = [] } = await db
    .prepare(
      `SELECT u.*,
              COALESCE(w.available_cents, 0) AS available_cents,
              COALESCE(w.pending_cents, 0) AS pending_cents,
              COALESCE(w.total_received_cents, 0) AS total_received_cents,
              COALESCE(w.total_withdrawn_cents, 0) AS total_withdrawn_cents,
              (SELECT COUNT(*) FROM pix_transactions pt WHERE (pt.user_id = u.id OR pt.creator_id = u.id) AND pt.status = 'approved') AS tx_count,
              (SELECT COUNT(*) FROM alerts_messages am WHERE am.user_id = u.id AND am.is_spam = 0) AS alerts_count
       FROM users u
       LEFT JOIN wallets w ON w.user_id = u.id
       ORDER BY CASE WHEN LOWER(u.email) = ? THEN 0 WHEN u.role = 'admin' THEN 1 ELSE 2 END, u.created_at DESC
       LIMIT 300`
    )
    .bind(CEO_EMAIL)
    .all();

  const users = [];
  let totalBalanceCents = 0;
  let totalReceivedCents = 0;
  let activeUsers = 0;
  let totalAdmins = 0;

  for (const row of results) {
    const pub = serializePublicUser(row);
    const channels = await listUserChannels(db, row.id);
    const item = {
      ...pub,
      status: row.status || "active",
      wallet: {
        availableCents: Number(row.available_cents || 0),
        pendingCents: Number(row.pending_cents || 0),
        totalReceivedCents: Number(row.total_received_cents || 0),
        totalWithdrawnCents: Number(row.total_withdrawn_cents || 0)
      },
      channels,
      txCount: Number(row.tx_count || 0),
      alertsCount: Number(row.alerts_count || 0),
      updatedAt: row.updated_at || row.created_at
    };

    totalBalanceCents += item.wallet.availableCents;
    totalReceivedCents += item.wallet.totalReceivedCents;
    if (item.status === "active") activeUsers++;
    if (item.isAdmin || item.isCeo) totalAdmins++;

    if (!q || [item.name, item.handle, item.email, item.role, item.status, item.mainPlatform].some((v) => String(v || "").toLowerCase().includes(q))) {
      users.push(item);
    }
  }

  return {
    users,
    summary: {
      totalUsers: results.length,
      activeUsers,
      totalBalanceCents,
      totalReceivedCents,
      totalAdmins
    }
  };
}

export async function adminUpdateUser(db, targetUserId, payload = {}, { actorEmail = CEO_EMAIL } = {}) {
  await ensureDatabaseReady(db);
  const existing = await db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(targetUserId).first();
  if (!existing) throw new Error("Usuário não encontrado.");

  const isPrimaryCeo = String(existing.email || "").toLowerCase() === CEO_EMAIL;
  const nextName = payload.name !== undefined ? String(payload.name || "").trim().slice(0, 80) : existing.name;
  if (!nextName || nextName.length < 2) throw new Error("Nome inválido (mínimo 2 caracteres).");

  let nextHandle = existing.handle;
  if (payload.handle !== undefined) {
    const clean = normalizeHandle(payload.handle);
    if (clean.length < 3) throw new Error("O @handle precisa ter pelo menos 3 caracteres.");
    if (clean.toLowerCase() !== String(existing.handle || "").toLowerCase()) {
      const taken = await db.prepare(`SELECT id FROM users WHERE LOWER(handle) = ? AND id != ?`).bind(clean, targetUserId).first();
      if (taken) throw new Error(`O identificador @${clean} já está em uso.`);
      nextHandle = clean;
    }
  }

  let nextEmail = existing.email;
  if (payload.email !== undefined && !isPrimaryCeo) {
    const cleanEmail = String(payload.email || "").trim().toLowerCase();
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) throw new Error("Informe um e-mail válido.");
    if (cleanEmail !== String(existing.email || "").toLowerCase()) {
      const taken = await db.prepare(`SELECT id FROM users WHERE LOWER(email) = ? AND id != ?`).bind(cleanEmail, targetUserId).first();
      if (taken) throw new Error("Este e-mail já está em uso por outra conta.");
      nextEmail = cleanEmail;
    }
  }

  const allowedRoles = ["creator", "admin", "ceo"];
  const nextRole = isPrimaryCeo
    ? "ceo"
    : (payload.role !== undefined && allowedRoles.includes(String(payload.role).toLowerCase()) ? String(payload.role).toLowerCase() : existing.role);

  const allowedStatus = ["active", "suspended", "banned"];
  const nextStatus = isPrimaryCeo
    ? "active"
    : (payload.status !== undefined && allowedStatus.includes(String(payload.status).toLowerCase()) ? String(payload.status).toLowerCase() : existing.status);

  const allowedBeta = ["pending", "approved", "rejected"];
  const nextBeta = isPrimaryCeo
    ? "approved"
    : (payload.betaStatus !== undefined && allowedBeta.includes(String(payload.betaStatus).toLowerCase()) ? String(payload.betaStatus).toLowerCase() : existing.beta_status);

  const nextBio = payload.bio !== undefined ? String(payload.bio || "").trim().slice(0, 300) : existing.bio;
  const nextPlatform = payload.mainPlatform !== undefined ? String(payload.mainPlatform || "Twitch").trim().slice(0, 40) : existing.main_platform;

  await db
    .prepare(
      `UPDATE users
       SET name = ?, handle = ?, email = ?, role = ?, status = ?, beta_status = ?, bio = ?, main_platform = ?, updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE id = ?`
    )
    .bind(nextName, nextHandle, nextEmail, nextRole, nextStatus, nextBeta, nextBio, nextPlatform, targetUserId)
    .run();

  // Atualiza status na beta_applications se existir
  if (payload.betaStatus !== undefined) {
    await db
      .prepare(`UPDATE beta_applications SET status = ?, reviewed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), reviewed_by = ? WHERE user_id = ?`)
      .bind(nextBeta, String(actorEmail || CEO_EMAIL), targetUserId)
      .run();
  }

  // Ajuste de saldo (valor exato em availableCents ou variação relativa em deltaCents)
  await ensureWalletRow(db, targetUserId);
  const walletBefore = await db.prepare(`SELECT * FROM wallets WHERE user_id = ?`).bind(targetUserId).first();
  const prevAvailable = Number(walletBefore?.available_cents || 0);
  let nextAvailable = prevAvailable;
  let balanceChanged = false;

  if (payload.availableCents !== undefined && payload.availableCents !== null && payload.availableCents !== "") {
    const parsed = Math.max(0, Math.round(Number(payload.availableCents)));
    if (!Number.isFinite(parsed)) throw new Error("Saldo informado é inválido.");
    nextAvailable = parsed;
    balanceChanged = nextAvailable !== prevAvailable;
  } else if (payload.deltaCents !== undefined && payload.deltaCents !== null && Number(payload.deltaCents) !== 0) {
    const delta = Math.round(Number(payload.deltaCents));
    if (!Number.isFinite(delta)) throw new Error("Variação de saldo inválida.");
    nextAvailable = Math.max(0, prevAvailable + delta);
    balanceChanged = nextAvailable !== prevAvailable;
  }

  if (balanceChanged) {
    const diff = nextAvailable - prevAvailable;
    const totalReceivedInc = diff > 0 ? diff : 0;
    await db
      .prepare(
        `UPDATE wallets
         SET available_cents = ?,
             total_received_cents = total_received_cents + ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE user_id = ?`
      )
      .bind(nextAvailable, totalReceivedInc, targetUserId)
      .run();

    // Registro auditável no livro-razão financeiro
    const txId = `tx_adm_${crypto.randomUUID().replace(/-/g, "").slice(0, 12)}`;
    const extRef = `ADM-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
    const absDiff = Math.abs(diff);
    const reason = String(payload.balanceNote || (diff > 0 ? "Crédito administrativo" : "Ajuste administrativo")).trim().slice(0, 180);
    await db
      .prepare(
        `INSERT INTO pix_transactions
         (id, user_id, creator_id, external_ref, provider, payment_method, direction, status, gross_cents, fee_cents, iof_cents, net_cents, credited, payer_name, metadata_json, confirmed_at)
         VALUES (?, ?, ?, ?, 'admin_adjust', 'streampix_pay', ?, 'approved', ?, 0, 0, ?, 1, ?, ?, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))`
      )
      .bind(
        txId,
        targetUserId,
        targetUserId,
        extRef,
        diff >= 0 ? "deposit" : "withdraw",
        absDiff,
        absDiff,
        "Administração StreamPix",
        JSON.stringify({ actorEmail, reason, previousCents: prevAvailable, nextCents: nextAvailable, deltaCents: diff })
      )
      .run();
  }

  const updatedRow = await db.prepare(`SELECT * FROM users WHERE id = ?`).bind(targetUserId).first();
  const wallet = await getWalletSnapshot(db, targetUserId);
  const channels = await listUserChannels(db, targetUserId);
  return {
    user: { ...serializePublicUser(updatedRow), status: updatedRow.status || "active" },
    wallet,
    channels,
    balanceChanged
  };
}

export async function adminResetUserFinancials(db, targetUserId, { actorEmail = CEO_EMAIL } = {}) {
  if (!db) throw new Error("Banco de dados indisponível.");
  const target = await db.prepare(`SELECT * FROM users WHERE id = ? LIMIT 1`).bind(targetUserId).first();
  if (!target) throw new Error("Usuário não encontrado.");
  await ensureWalletRow(db, targetUserId);

  await db
    .prepare(
      `UPDATE wallets
       SET available_cents = 0,
           pending_cents = 0,
           total_received_cents = 0,
           total_withdrawn_cents = 0,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE user_id = ?`
    )
    .bind(targetUserId)
    .run();

  const cleanupQueries = [
    [`DELETE FROM pix_transactions WHERE user_id = ? OR creator_id = ?`, [targetUserId, targetUserId]],
    [`DELETE FROM withdrawals WHERE user_id = ?`, [targetUserId]],
    [`DELETE FROM donations WHERE creator_id = ? OR donor_user_id = ?`, [targetUserId, targetUserId]],
    [`DELETE FROM alerts WHERE user_id = ?`, [targetUserId]]
  ];
  for (const [sql, params] of cleanupQueries) {
    try {
      await db.prepare(sql).bind(...params).run();
    } catch {}
  }

  const wallet = await getWalletSnapshot(db, targetUserId);
  return {
    user: { ...serializePublicUser(target), status: target.status || "active" },
    wallet,
    resetBy: actorEmail,
    resetAt: new Date().toISOString()
  };
}

const SYSTEM_NOTIFICATION_TITLE_RE = /^(Saque PIX (solicitado|pago|reprovado)|Status do saque voltou|Saque voltou para Pendente|Bem-vindo ao StreamPix|Atualização automática)/i;

export function classifyNotificationOrigin(row) {
  const rawOrigin = String(row?.origin || "").trim().toLowerCase();
  if (rawOrigin === "system") return "system";
  const sentBy = String(row?.sent_by || row?.sentBy || "").trim().toLowerCase();
  if (!sentBy || sentBy === "sistema@streampix" || sentBy === "system" || sentBy.startsWith("sistema@") || sentBy.startsWith("system@")) {
    return "system";
  }
  const title = String(row?.title || "").trim();
  if (SYSTEM_NOTIFICATION_TITLE_RE.test(title)) {
    return "system";
  }
  return "manual";
}

function resolveNotificationSenderMeta(row, origin) {
  if (origin === "system") {
    return { senderName: "Sistema StreamPix", senderRoleLabel: "Automático" };
  }
  const role = String(row?.sender_role || "").toLowerCase();
  const displayName = String(row?.sender_name || "").trim();
  if (displayName) {
    const roleLabel = role === "ceo" ? "CEO · Moderação" : role === "admin" ? "Moderador" : "Equipe StreamPix";
    return { senderName: displayName, senderRoleLabel: roleLabel };
  }
  return { senderName: "Moderação StreamPix", senderRoleLabel: "Moderador" };
}

export async function sendAdminNotification(db, { userId = null, title, message, level = "info", sentBy = CEO_EMAIL, origin = "manual" } = {}) {
  await ensureDatabaseReady(db);
  const cleanTitle = String(title || "").trim().slice(0, 140);
  const cleanMsg = String(message || "").trim().slice(0, 800);
  if (cleanTitle.length < 2) throw new Error("Informe um título para a notificação.");
  if (cleanMsg.length < 2) throw new Error("Informe a mensagem da notificação.");

  const allowedLevels = ["info", "success", "warning", "alert"];
  const cleanLevel = allowedLevels.includes(String(level || "").toLowerCase()) ? String(level).toLowerCase() : "info";
  const cleanOrigin = String(origin || "").toLowerCase() === "system" ? "system" : "manual";
  const targetId = userId && String(userId).trim() && String(userId).trim().toLowerCase() !== "all"
    ? String(userId).trim()
    : null;

  let targetUser = null;
  if (targetId) {
    targetUser = await db.prepare(`SELECT id, name, handle, email FROM users WHERE id = ? LIMIT 1`).bind(targetId).first();
    if (!targetUser) throw new Error("Usuário destinatário não encontrado.");
  }

  const id = `ntf_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
  await db
    .prepare(
      `INSERT INTO user_notifications (id, user_id, title, message, level, origin, sent_by, is_read)
       VALUES (?, ?, ?, ?, ?, ?, ?, 0)`
    )
    .bind(id, targetId, cleanTitle, cleanMsg, cleanLevel, cleanOrigin, String(sentBy || CEO_EMAIL))
    .run();

  const row = await db.prepare(`SELECT * FROM user_notifications WHERE id = ?`).bind(id).first();
  const resolvedOrigin = classifyNotificationOrigin(row);
  return {
    id: row.id,
    userId: row.user_id || null,
    targetLabel: targetUser ? `${targetUser.name} (@${targetUser.handle})` : "Todos os usuários",
    title: row.title,
    message: row.message,
    level: row.level,
    origin: resolvedOrigin,
    isManualModerator: resolvedOrigin === "manual",
    canReply: resolvedOrigin === "manual",
    sentBy: row.sent_by,
    isRead: Boolean(row.is_read),
    createdAt: row.created_at
  };
}

export async function listAdminNotifications(db, { limit = 50 } = {}) {
  if (!db) return [];
  await ensureDatabaseReady(db);
  const { results = [] } = await db
    .prepare(
      `SELECT n.*, u.name AS target_name, u.handle AS target_handle,
              (SELECT COUNT(*) FROM user_notification_states s WHERE s.notification_id = n.id AND s.is_starred = 1) AS starred_count,
              (SELECT COUNT(*) FROM notification_replies r WHERE r.notification_id = n.id) AS reply_count
       FROM user_notifications n
       LEFT JOIN users u ON u.id = n.user_id
       ORDER BY n.created_at DESC
       LIMIT ?`
    )
    .bind(Math.max(1, Math.min(200, Number(limit) || 50)))
    .all();

  const notifIds = results.map((r) => r.id).filter(Boolean);
  const repliesByNotif = new Map();
  if (notifIds.length) {
    const placeholders = notifIds.map(() => "?").join(", ");
    const { results: replyRows = [] } = await db
      .prepare(
        `SELECT r.*, tu.name AS thread_user_name, tu.handle AS thread_user_handle
         FROM notification_replies r
         LEFT JOIN users tu ON tu.id = r.user_id
         WHERE r.notification_id IN (${placeholders})
         ORDER BY r.created_at ASC`
      )
      .bind(...notifIds)
      .all()
      .catch(() => ({ results: [] }));
    for (const rr of replyRows) {
      if (!repliesByNotif.has(rr.notification_id)) repliesByNotif.set(rr.notification_id, []);
      repliesByNotif.get(rr.notification_id).push({
        id: rr.id,
        notificationId: rr.notification_id,
        userId: rr.user_id,
        userName: rr.thread_user_name || rr.author_name || "Criador",
        userHandle: rr.thread_user_handle || "",
        authorRole: rr.author_role || "user",
        authorName: rr.author_name || "Usuário",
        message: rr.message,
        createdAt: rr.created_at
      });
    }
  }

  return results.map((r) => {
    const resolvedOrigin = classifyNotificationOrigin(r);
    const replies = repliesByNotif.get(r.id) || [];
    return {
      id: r.id,
      userId: r.user_id || null,
      targetLabel: r.user_id ? `${r.target_name || "Usuário"} (@${r.target_handle || "—"})` : "Todos os usuários",
      title: r.title,
      message: r.message,
      level: r.level || "info",
      origin: resolvedOrigin,
      isManualModerator: resolvedOrigin === "manual",
      canReply: resolvedOrigin === "manual",
      sentBy: r.sent_by || CEO_EMAIL,
      isRead: Boolean(r.is_read),
      starredCount: Number(r.starred_count || 0),
      replyCount: replies.length || Number(r.reply_count || 0),
      replies,
      createdAt: r.created_at
    };
  });
}

export async function listUserNotifications(db, userId, { limit = 40 } = {}) {
  if (!db || !userId) return { notifications: [], unreadCount: 0, starredCount: 0 };
  await ensureDatabaseReady(db);
  const { results = [] } = await db
    .prepare(
      `SELECT n.*,
              s.is_read AS state_read,
              s.is_starred AS state_starred,
              s.starred_at AS state_starred_at,
              su.name AS sender_name,
              su.role AS sender_role
       FROM user_notifications n
       LEFT JOIN user_notification_states s ON s.notification_id = n.id AND s.user_id = ?
       LEFT JOIN users su ON LOWER(su.email) = LOWER(n.sent_by)
       WHERE n.user_id = ? OR n.user_id IS NULL
       ORDER BY n.created_at DESC
       LIMIT ?`
    )
    .bind(userId, userId, Math.max(1, Math.min(100, Number(limit) || 40)))
    .all();

  const notifIds = results.map((r) => r.id).filter(Boolean);
  const repliesByNotif = new Map();
  if (notifIds.length) {
    const placeholders = notifIds.map(() => "?").join(", ");
    const { results: replyRows = [] } = await db
      .prepare(
        `SELECT id, notification_id, author_role, author_name, message, created_at
         FROM notification_replies
         WHERE user_id = ? AND notification_id IN (${placeholders})
         ORDER BY created_at ASC`
      )
      .bind(userId, ...notifIds)
      .all()
      .catch(() => ({ results: [] }));
    for (const rr of replyRows) {
      if (!repliesByNotif.has(rr.notification_id)) repliesByNotif.set(rr.notification_id, []);
      repliesByNotif.get(rr.notification_id).push({
        id: rr.id,
        authorRole: rr.author_role || "user",
        authorName: rr.author_name || (rr.author_role === "moderator" ? "Moderação StreamPix" : "Você"),
        message: rr.message,
        createdAt: rr.created_at
      });
    }
  }

  const notifications = results.map((r) => {
    const origin = classifyNotificationOrigin(r);
    const isManualModerator = origin === "manual";
    const { senderName, senderRoleLabel } = resolveNotificationSenderMeta(r, origin);
    const isBroadcast = !r.user_id;
    const isRead = r.state_read !== null && r.state_read !== undefined
      ? Boolean(Number(r.state_read))
      : Boolean(Number(r.is_read));
    const isStarred = Boolean(Number(r.state_starred || 0));
    const replies = repliesByNotif.get(r.id) || [];
    return {
      id: r.id,
      isBroadcast,
      title: r.title,
      message: r.message,
      level: r.level || "info",
      origin,
      isManualModerator,
      canReply: isManualModerator,
      senderName,
      senderRoleLabel,
      isRead,
      isStarred,
      starredAt: r.state_starred_at || null,
      replyCount: replies.length,
      replies,
      createdAt: r.created_at
    };
  });
  const unreadCount = notifications.filter((n) => !n.isRead).length;
  const starredCount = notifications.filter((n) => n.isStarred).length;
  return { notifications, unreadCount, starredCount };
}

export async function markUserNotificationsRead(db, userId, notificationId = null) {
  if (!db || !userId) return { ok: false };
  await ensureDatabaseReady(db);
  if (notificationId) {
    const nid = String(notificationId);
    const exists = await db
      .prepare(`SELECT id, user_id FROM user_notifications WHERE id = ? AND (user_id = ? OR user_id IS NULL) LIMIT 1`)
      .bind(nid, userId)
      .first();
    if (!exists) return { ok: false };
    await db
      .prepare(
        `INSERT INTO user_notification_states (notification_id, user_id, is_read, read_at, updated_at)
         VALUES (?, ?, 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
         ON CONFLICT(notification_id, user_id) DO UPDATE SET
           is_read = 1,
           read_at = COALESCE(user_notification_states.read_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
      )
      .bind(nid, userId)
      .run();
    if (exists.user_id) {
      await db
        .prepare(
          `UPDATE user_notifications
           SET is_read = 1, read_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE id = ? AND user_id = ?`
        )
        .bind(nid, userId)
        .run();
    }
  } else {
    const { results = [] } = await db
      .prepare(`SELECT id, user_id FROM user_notifications WHERE user_id = ? OR user_id IS NULL ORDER BY created_at DESC LIMIT 80`)
      .bind(userId)
      .all();
    for (const r of results) {
      await db
        .prepare(
          `INSERT INTO user_notification_states (notification_id, user_id, is_read, read_at, updated_at)
           VALUES (?, ?, 1, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'), strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
           ON CONFLICT(notification_id, user_id) DO UPDATE SET
             is_read = 1,
             read_at = COALESCE(user_notification_states.read_at, strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
        )
        .bind(r.id, userId)
        .run();
    }
    await db
      .prepare(
        `UPDATE user_notifications
         SET is_read = 1, read_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE user_id = ? AND is_read = 0`
      )
      .bind(userId)
      .run();
  }
  return { ok: true };
}

export async function toggleUserNotificationStar(db, userId, notificationId, starred = null) {
  if (!db || !userId) throw new Error("Não autenticado.");
  await ensureDatabaseReady(db);
  const nid = String(notificationId || "").trim();
  if (!nid) throw new Error("Notificação inválida.");
  const notif = await db
    .prepare(`SELECT id, is_read FROM user_notifications WHERE id = ? AND (user_id = ? OR user_id IS NULL) LIMIT 1`)
    .bind(nid, userId)
    .first();
  if (!notif) throw new Error("Notificação não encontrada.");

  const cur = await db
    .prepare(`SELECT is_starred, is_read FROM user_notification_states WHERE notification_id = ? AND user_id = ? LIMIT 1`)
    .bind(nid, userId)
    .first();
  const nextStar = typeof starred === "boolean" ? (starred ? 1 : 0) : (cur?.is_starred ? 0 : 1);
  const keepRead = cur ? Number(cur.is_read || 0) : Number(notif.is_read || 0);
  await db
    .prepare(
      `INSERT INTO user_notification_states (notification_id, user_id, is_read, is_starred, starred_at, updated_at)
       VALUES (?, ?, ?, ?, CASE WHEN ? = 1 THEN strftime('%Y-%m-%dT%H:%M:%fZ', 'now') ELSE NULL END, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
       ON CONFLICT(notification_id, user_id) DO UPDATE SET
         is_starred = excluded.is_starred,
         starred_at = CASE WHEN excluded.is_starred = 1 THEN strftime('%Y-%m-%dT%H:%M:%fZ', 'now') ELSE NULL END,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
    )
    .bind(nid, userId, keepRead, nextStar, nextStar)
    .run();

  return { ok: true, notificationId: nid, isStarred: Boolean(nextStar) };
}

export async function replyToUserNotification(db, userId, notificationId, message) {
  if (!db || !userId) throw new Error("Não autenticado.");
  await ensureDatabaseReady(db);
  const nid = String(notificationId || "").trim();
  const cleanMsg = String(message || "").trim().slice(0, 800);
  if (!nid) throw new Error("Notificação inválida.");
  if (cleanMsg.length < 1) throw new Error("Escreva uma resposta antes de enviar.");

  const notif = await db
    .prepare(`SELECT * FROM user_notifications WHERE id = ? AND (user_id = ? OR user_id IS NULL) LIMIT 1`)
    .bind(nid, userId)
    .first();
  if (!notif) throw new Error("Notificação não encontrada.");

  const origin = classifyNotificationOrigin(notif);
  if (origin !== "manual") {
    const err = new Error("Apenas notificações enviadas manualmente por um moderador podem ser respondidas.");
    err.statusCode = 403;
    throw err;
  }

  const user = await db.prepare(`SELECT id, name, handle FROM users WHERE id = ? LIMIT 1`).bind(userId).first();
  const authorName = user?.name || (user?.handle ? `@${user.handle}` : "Criador");
  const replyId = `nrep_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;

  await db
    .prepare(
      `INSERT INTO notification_replies (id, notification_id, user_id, author_id, author_role, author_name, message)
       VALUES (?, ?, ?, ?, 'user', ?, ?)`
    )
    .bind(replyId, nid, userId, userId, authorName, cleanMsg)
    .run();

  const row = await db.prepare(`SELECT * FROM notification_replies WHERE id = ?`).bind(replyId).first();
  return {
    ok: true,
    reply: {
      id: row.id,
      notificationId: row.notification_id,
      authorRole: row.author_role,
      authorName: row.author_name,
      message: row.message,
      createdAt: row.created_at
    }
  };
}

export async function replyAsModeratorToNotification(db, actor, { notificationId, targetUserId, message } = {}) {
  if (!db || !actor) throw new Error("Sessão administrativa necessária.");
  await ensureDatabaseReady(db);
  const nid = String(notificationId || "").trim();
  const cleanMsg = String(message || "").trim().slice(0, 800);
  if (!nid) throw new Error("Notificação inválida.");
  if (cleanMsg.length < 1) throw new Error("Escreva a resposta da moderação.");

  const notif = await db.prepare(`SELECT * FROM user_notifications WHERE id = ? LIMIT 1`).bind(nid).first();
  if (!notif) throw new Error("Notificação não encontrada.");
  if (classifyNotificationOrigin(notif) !== "manual") {
    throw new Error("Apenas notificações manuais da moderação aceitam respostas.");
  }
  const threadUserId = String(targetUserId || notif.user_id || "").trim();
  if (!threadUserId) throw new Error("Informe o usuário destinatário desta conversa.");

  const replyId = `nrep_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
  const authorName = actor.name || "Moderação StreamPix";
  await db
    .prepare(
      `INSERT INTO notification_replies (id, notification_id, user_id, author_id, author_role, author_name, message)
       VALUES (?, ?, ?, ?, 'moderator', ?, ?)`
    )
    .bind(replyId, nid, threadUserId, actor.id || null, authorName, cleanMsg)
    .run();

  // Marca como não lida novamente para o criador ver a resposta da moderação no sino
  await db
    .prepare(
      `INSERT INTO user_notification_states (notification_id, user_id, is_read, updated_at)
       VALUES (?, ?, 0, strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
       ON CONFLICT(notification_id, user_id) DO UPDATE SET
         is_read = 0,
         updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')`
    )
    .bind(nid, threadUserId)
    .run();
  if (notif.user_id) {
    await db.prepare(`UPDATE user_notifications SET is_read = 0 WHERE id = ? AND user_id = ?`).bind(nid, threadUserId).run();
  }

  const row = await db.prepare(`SELECT * FROM notification_replies WHERE id = ?`).bind(replyId).first();
  return {
    ok: true,
    reply: {
      id: row.id,
      notificationId: row.notification_id,
      userId: row.user_id,
      authorRole: row.author_role,
      authorName: row.author_name,
      message: row.message,
      createdAt: row.created_at
    }
  };
}

export async function getDatabaseHealth(db) {
  if (!db) {
    return { connected: false, driver: "none", schemaVersion: SCHEMA_VERSION, tables: [], overview: null };
  }
  await ensureDatabaseReady(db);
  const { results: tableRows = [] } = await db
    .prepare(`SELECT name FROM sqlite_master WHERE type = 'table' AND name NOT LIKE 'sqlite_%' ORDER BY name`)
    .all();
  const overview = await db.prepare(`SELECT * FROM v_platform_overview`).first();
  const config = await getServerConfigMap(db, { publicOnly: true });
  return {
    connected: true,
    driver: db.__driver || "cloudflare-d1",
    schemaVersion: SCHEMA_VERSION,
    tables: tableRows.map((r) => r.name),
    overview: overview || {},
    config
  };
}

// ============================================================================
// SAQUES PIX (PENDENTE -> PAGO / CANCELAR P/ PENDENTE / REPROVAR + ESTORNO)
// ============================================================================
function fmtBrlServer(cents) {
  return (Math.max(0, Number(cents || 0)) / 100).toLocaleString("pt-BR", { style: "currency", currency: "BRL" });
}

export async function requestUserWithdrawal(db, userId, { amountCents, pixType = "cpf", pixKey = "" } = {}) {
  await ensureDatabaseReady(db);
  await ensureWalletRow(db, userId);

  const safeCents = Math.round(Number(amountCents || 0));
  if (!Number.isFinite(safeCents) || safeCents < 100) {
    throw new Error("O valor mínimo para saque é R$ 1,00.");
  }

  const allowedTypes = ["cpf", "phone", "email", "random"];
  const cleanType = allowedTypes.includes(String(pixType || "").toLowerCase()) ? String(pixType).toLowerCase() : "cpf";
  const cleanKey = String(pixKey || "").trim().slice(0, 180);
  if (cleanKey.length < 4) {
    throw new Error("Informe uma chave PIX válida para receber o saque.");
  }

  const wallet = await db.prepare(`SELECT available_cents FROM wallets WHERE user_id = ?`).bind(userId).first();
  const available = Number(wallet?.available_cents || 0);
  if (available < safeCents) {
    throw new Error(`Saldo disponível insuficiente (${fmtBrlServer(available)}).`);
  }

  // Reserva atômica: evita saque duplicado simultâneo (race condition)
  const debitRes = await db
    .prepare(
      `UPDATE wallets
       SET available_cents = available_cents - ?,
           pending_cents = pending_cents + ?,
           updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
       WHERE user_id = ? AND available_cents >= ?`
    )
    .bind(safeCents, safeCents, userId, safeCents)
    .run();
  const changed = Number(debitRes?.meta?.changes ?? debitRes?.changes ?? 0);
  if (!changed) {
    throw new Error("Não foi possível reservar o saldo. Atualize a página e tente novamente.");
  }

  const id = `wd_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
  const externalRef = `SAQ-${crypto.randomUUID().slice(0, 8).toUpperCase()}`;
  const receiptCode = `SPX-COMP-${crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;

  await db
    .prepare(
      `INSERT INTO withdrawals (id, external_ref, user_id, amount_cents, pix_type, pix_key, status, receipt_code)
       VALUES (?, ?, ?, ?, ?, ?, 'pending', ?)`
    )
    .bind(id, externalRef, userId, safeCents, cleanType, cleanKey, receiptCode)
    .run();

  try {
    await sendAdminNotification(db, {
      userId,
      title: "Saque PIX solicitado (Pendente)",
      message: `Recebemos seu pedido de saque de ${fmtBrlServer(safeCents)} (${externalRef}) para a chave PIX ${cleanKey}. Pode levar até 1 dia útil para o PIX cair na sua conta. Consulte nossos Termos de Uso ou abra um ticket no Discord: https://discord.gg/NVTPPpkeCD`,
      level: "warning",
      sentBy: "sistema@streampix",
      origin: "system"
    });
  } catch {}

  const row = await db.prepare(`SELECT * FROM withdrawals WHERE id = ?`).bind(id).first();
  const updatedWallet = await getWalletSnapshot(db, userId);
  return {
    withdrawal: {
      id: row.id,
      ref: row.external_ref,
      amountCents: Number(row.amount_cents || 0),
      pixType: row.pix_type,
      pixKey: row.pix_key,
      status: row.status,
      receiptCode: row.receipt_code,
      adminNote: row.admin_note || "",
      createdAt: row.created_at
    },
    wallet: updatedWallet
  };
}

export async function listAdminWithdrawals(db, { status = "all", limit = 120 } = {}) {
  if (!db) return { withdrawals: [], summary: { pendingCount: 0, pendingTotalCents: 0, paidCount: 0, paidTotalCents: 0, rejectedCount: 0 } };
  await ensureDatabaseReady(db);
  const cleanStatus = ["pending", "paid", "rejected"].includes(String(status || "").toLowerCase()) ? String(status).toLowerCase() : "all";
  const maxRows = Math.max(1, Math.min(300, Number(limit) || 120));

  const sql = cleanStatus === "all"
    ? `SELECT w.*, u.name AS user_name, u.handle AS user_handle, u.email AS user_email, COALESCE(wl.available_cents, 0) AS user_available_cents
       FROM withdrawals w
       LEFT JOIN users u ON u.id = w.user_id
       LEFT JOIN wallets wl ON wl.user_id = w.user_id
       ORDER BY CASE w.status WHEN 'pending' THEN 0 WHEN 'paid' THEN 1 ELSE 2 END, w.created_at DESC
       LIMIT ?`
    : `SELECT w.*, u.name AS user_name, u.handle AS user_handle, u.email AS user_email, COALESCE(wl.available_cents, 0) AS user_available_cents
       FROM withdrawals w
       LEFT JOIN users u ON u.id = w.user_id
       LEFT JOIN wallets wl ON wl.user_id = w.user_id
       WHERE w.status = ?
       ORDER BY w.created_at DESC
       LIMIT ?`;

  const stmt = cleanStatus === "all" ? db.prepare(sql).bind(maxRows) : db.prepare(sql).bind(cleanStatus, maxRows);
  const { results = [] } = await stmt.all();

  const summaryRows = await db
    .prepare(`SELECT status, COUNT(*) AS cnt, COALESCE(SUM(amount_cents), 0) AS total FROM withdrawals GROUP BY status`)
    .all()
    .catch(() => ({ results: [] }));

  const summary = { pendingCount: 0, pendingTotalCents: 0, paidCount: 0, paidTotalCents: 0, rejectedCount: 0 };
  for (const s of summaryRows.results || []) {
    if (s.status === "pending") { summary.pendingCount = Number(s.cnt || 0); summary.pendingTotalCents = Number(s.total || 0); }
    else if (s.status === "paid") { summary.paidCount = Number(s.cnt || 0); summary.paidTotalCents = Number(s.total || 0); }
    else if (s.status === "rejected") { summary.rejectedCount = Number(s.cnt || 0); }
  }

  return {
    withdrawals: results.map((r) => ({
      id: r.id,
      ref: r.external_ref,
      userId: r.user_id,
      userName: r.user_name || "Criador",
      userHandle: r.user_handle || "criador",
      userEmail: r.user_email || "",
      userAvailableCents: Number(r.user_available_cents || 0),
      amountCents: Number(r.amount_cents || 0),
      pixType: r.pix_type || "cpf",
      pixKey: r.pix_key || "",
      status: r.status || "pending",
      receiptCode: r.receipt_code || "",
      adminNote: r.admin_note || "",
      reviewedBy: r.reviewed_by || null,
      reviewedAt: r.reviewed_at || null,
      paidAt: r.paid_at || null,
      createdAt: r.created_at,
      updatedAt: r.updated_at
    })),
    summary
  };
}

export async function updateAdminWithdrawalStatus(db, withdrawalId, { action, note = "", actorEmail = CEO_EMAIL } = {}) {
  await ensureDatabaseReady(db);
  const existing = await db
    .prepare(
      `SELECT w.*, u.name AS user_name, u.handle AS user_handle, u.email AS user_email
       FROM withdrawals w
       LEFT JOIN users u ON u.id = w.user_id
       WHERE w.id = ? LIMIT 1`
    )
    .bind(String(withdrawalId))
    .first();
  if (!existing) throw new Error("Solicitação de saque não encontrada.");

  const act = String(action || "").toLowerCase();
  const prevStatus = String(existing.status || "pending");
  const amount = Number(existing.amount_cents || 0);
  const cleanNote = String(note || "").trim().slice(0, 260);
  await ensureWalletRow(db, existing.user_id);

  if (act === "pay") {
    if (prevStatus === "paid") throw new Error("Este saque já está marcado como pago.");
    if (prevStatus === "rejected") throw new Error("Um saque reprovado não pode ser pago diretamente.");
    const receiptCode = existing.receipt_code || `SPX-COMP-${crypto.randomUUID().replace(/-/g, "").slice(0, 10).toUpperCase()}`;
    await db
      .prepare(
        `UPDATE withdrawals
         SET status = 'paid', receipt_code = ?, admin_note = ?, reviewed_by = ?,
             reviewed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
             paid_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .bind(receiptCode, cleanNote || "PIX transferido e confirmado pela administração", String(actorEmail), existing.id)
      .run();
    await db
      .prepare(
        `UPDATE wallets
         SET pending_cents = CASE WHEN pending_cents >= ? THEN pending_cents - ? ELSE 0 END,
             total_withdrawn_cents = total_withdrawn_cents + ?,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE user_id = ?`
      )
      .bind(amount, amount, amount, existing.user_id)
      .run();
    try {
      await sendAdminNotification(db, {
        userId: existing.user_id,
        title: "Saque PIX pago! ✅",
        message: `Seu saque de ${fmtBrlServer(amount)} (${existing.external_ref}) foi pago na chave PIX ${existing.pix_key}. Comprovante: ${receiptCode}.`,
        level: "success",
        sentBy: String(actorEmail),
        origin: "system"
      });
    } catch {}
  } else if (act === "revert_pending") {
    if (prevStatus !== "paid") throw new Error("Apenas saques marcados como pagos podem ser cancelados de volta para pendente.");
    await db
      .prepare(
        `UPDATE withdrawals
         SET status = 'pending', paid_at = NULL, admin_note = ?, reviewed_by = ?,
             reviewed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .bind(cleanNote || "Marcação de pago cancelada; saque voltou para pendente", String(actorEmail), existing.id)
      .run();
    await db
      .prepare(
        `UPDATE wallets
         SET pending_cents = pending_cents + ?,
             total_withdrawn_cents = CASE WHEN total_withdrawn_cents >= ? THEN total_withdrawn_cents - ? ELSE 0 END,
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE user_id = ?`
      )
      .bind(amount, amount, amount, existing.user_id)
      .run();
    try {
      await sendAdminNotification(db, {
        userId: existing.user_id,
        title: "Status do saque voltou para Pendente",
        message: `O saque ${existing.external_ref} (${fmtBrlServer(amount)}) voltou para o status Pendente para conferência administrativa. Dúvidas? Abra um ticket no Discord: https://discord.gg/NVTPPpkeCD`,
        level: "warning",
        sentBy: String(actorEmail),
        origin: "system"
      });
    } catch {}
  } else if (act === "reject") {
    if (prevStatus === "rejected") throw new Error("Este saque já foi reprovado.");
    await db
      .prepare(
        `UPDATE withdrawals
         SET status = 'rejected', paid_at = NULL, admin_note = ?, reviewed_by = ?,
             reviewed_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now'),
             updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
         WHERE id = ?`
      )
      .bind(cleanNote || "Solicitação reprovada pela administração", String(actorEmail), existing.id)
      .run();
    if (prevStatus === "pending") {
      await db
        .prepare(
          `UPDATE wallets
           SET available_cents = available_cents + ?,
               pending_cents = CASE WHEN pending_cents >= ? THEN pending_cents - ? ELSE 0 END,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE user_id = ?`
        )
        .bind(amount, amount, amount, existing.user_id)
        .run();
    } else if (prevStatus === "paid") {
      await db
        .prepare(
          `UPDATE wallets
           SET available_cents = available_cents + ?,
               total_withdrawn_cents = CASE WHEN total_withdrawn_cents >= ? THEN total_withdrawn_cents - ? ELSE 0 END,
               updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
           WHERE user_id = ?`
        )
        .bind(amount, amount, amount, existing.user_id)
        .run();
    }
    try {
      await sendAdminNotification(db, {
        userId: existing.user_id,
        title: "Saque PIX reprovado (saldo estornado)",
        message: `Seu saque de ${fmtBrlServer(amount)} (${existing.external_ref}) foi reprovado${cleanNote ? `: ${cleanNote}` : ""}. O valor integral foi devolvido ao seu saldo disponível. Dúvidas? Abra um ticket no Discord: https://discord.gg/NVTPPpkeCD`,
        level: "alert",
        sentBy: String(actorEmail),
        origin: "system"
      });
    } catch {}
  } else {
    throw new Error("Ação inválida. Use pay, revert_pending ou reject.");
  }

  const updated = await db
    .prepare(
      `SELECT w.*, u.name AS user_name, u.handle AS user_handle, u.email AS user_email
       FROM withdrawals w
       LEFT JOIN users u ON u.id = w.user_id
       WHERE w.id = ? LIMIT 1`
    )
    .bind(existing.id)
    .first();
  return {
    id: updated.id,
    ref: updated.external_ref,
    userId: updated.user_id,
    userName: updated.user_name || "Criador",
    userHandle: updated.user_handle || "criador",
    userEmail: updated.user_email || "",
    amountCents: Number(updated.amount_cents || 0),
    pixType: updated.pix_type || "cpf",
    pixKey: updated.pix_key || "",
    status: updated.status,
    receiptCode: updated.receipt_code || "",
    adminNote: updated.admin_note || "",
    reviewedBy: updated.reviewed_by || null,
    reviewedAt: updated.reviewed_at || null,
    paidAt: updated.paid_at || null,
    createdAt: updated.created_at
  };
}

// ============================================================================
// GUARDA DE ÁUDIO TTS EM DONATES PAGAS (CANCELA/ESTORNA OU REENFILEIRA)
// ============================================================================
export async function cancelFailedAudioDonation(db, alertId, { reason = "Áudio TTS falhou ou ficou curto após múltiplas regenerações." } = {}) {
  if (!db || !alertId) return { ok: false };
  await ensureDatabaseReady(db);
  const alert = await db.prepare(`SELECT * FROM alerts_messages WHERE id = ? LIMIT 1`).bind(String(alertId)).first();
  if (!alert) return { ok: false, error: "Alerta não encontrado." };

  // Marca alerta como cancelado (played_at preenchido + is_spam=1 para não tocar quebrado)
  await db
    .prepare(`UPDATE alerts_messages SET is_spam = 1, played_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now') WHERE id = ?`)
    .bind(alert.id)
    .run();

  let refunded = false;
  if (alert.tx_id && alert.payment_method === "streampix_pay") {
    const tx = await db.prepare(`SELECT * FROM pix_transactions WHERE id = ? AND status = 'approved' LIMIT 1`).bind(alert.tx_id).first();
    if (tx && tx.user_id && tx.creator_id && tx.user_id !== tx.creator_id) {
      const amt = Number(tx.net_cents || tx.gross_cents || 0);
      if (amt > 0) {
        await db.prepare(`UPDATE pix_transactions SET status = 'cancelled' WHERE id = ?`).bind(tx.id).run();
        await db.prepare(`UPDATE wallets SET available_cents = CASE WHEN available_cents >= ? THEN available_cents - ? ELSE 0 END WHERE user_id = ?`).bind(amt, amt, tx.creator_id).run();
        await db.prepare(`UPDATE wallets SET available_cents = available_cents + ? WHERE user_id = ?`).bind(amt, tx.user_id).run();
        refunded = true;
        try {
          await sendAdminNotification(db, {
            userId: tx.user_id,
            title: "Donate cancelada por falha no áudio IA (estornada)",
            message: `Sua donate de ${fmtBrlServer(amt)} foi cancelada automaticamente porque o áudio transcrito ficou curto/corrompido mesmo após regeneração. O valor foi devolvido ao seu saldo.`,
            level: "warning",
            sentBy: "sistema@streampix"
          });
        } catch {}
      }
    }
  }
  return { ok: true, alertId: alert.id, cancelled: true, refunded, reason };
}

// ============================================================================
// MEMÓRIA ML COMPORTAMENTAL DO STREAMPIX SHIELD (BIOMETRIA DE MOUSE)
// ============================================================================
export async function recordShieldMlSample(db, sample = {}) {
  if (!db) return null;
  await ensureDatabaseReady(db);
  const id = `sml_${crypto.randomUUID().replace(/-/g, "").slice(0, 14)}`;
  const label = sample.label === "bot" ? "bot" : "human";
  const verdict = String(sample.verdict || "pass").slice(0, 24);
  const mouseScore = Number(sample.mouseScore || 0);
  const mlHumanProb = Number(sample.mlHumanProb ?? 0.5);
  const featuresJson = JSON.stringify(sample.features || {}).slice(0, 2000);

  await db
    .prepare(
      `INSERT INTO shield_ml_samples (id, audit_id, label, verdict, mouse_score, ml_human_prob, features_json, user_agent, ip_country)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?)`
    )
    .bind(
      id,
      String(sample.auditId || "").slice(0, 40),
      label,
      verdict,
      Number.isFinite(mouseScore) ? mouseScore : 0,
      Number.isFinite(mlHumanProb) ? mlHumanProb : 0.5,
      featuresJson,
      String(sample.userAgent || "").slice(0, 220),
      String(sample.ipCountry || "BR").slice(0, 8)
    )
    .run();
  return id;
}

export async function getShieldMlModelStats(db) {
  const baseline = {
    totalSamples: 0,
    humanSamples: 0,
    botSamples: 0,
    humanCentroid: { curvature: 1.24, speedCv: 0.62, jitter: 0.28, clickCv: 0.34, dwellMs: 420 },
    botCentroid: { curvature: 1.01, speedCv: 0.08, jitter: 0.02, clickCv: 0.04, dwellMs: 45 }
  };
  if (!db) return baseline;
  try {
    await ensureDatabaseReady(db);
    const { results = [] } = await db
      .prepare(`SELECT label, features_json FROM shield_ml_samples ORDER BY created_at DESC LIMIT 250`)
      .all();
    if (!results.length) return baseline;

    const acc = {
      human: { n: 0, curvature: 0, speedCv: 0, jitter: 0, clickCv: 0, dwellMs: 0 },
      bot: { n: 0, curvature: 0, speedCv: 0, jitter: 0, clickCv: 0, dwellMs: 0 }
    };
    for (const r of results) {
      const bucket = r.label === "bot" ? acc.bot : acc.human;
      let f = {};
      try { f = JSON.parse(r.features_json || "{}"); } catch {}
      if (!f || typeof f !== "object") continue;
      bucket.n++;
      bucket.curvature += Number(f.curvature || 1.05);
      bucket.speedCv += Number(f.speedCv || 0.2);
      bucket.jitter += Number(f.jitter || 0.08);
      bucket.clickCv += Number(f.clickCv || 0.12);
      bucket.dwellMs += Number(f.dwellMs || 180);
    }

    const blend = (prior, sum, n, priorWeight = 6) =>
      Number((((prior * priorWeight) + sum) / (priorWeight + n)).toFixed(4));

    return {
      totalSamples: results.length,
      humanSamples: acc.human.n,
      botSamples: acc.bot.n,
      humanCentroid: {
        curvature: blend(baseline.humanCentroid.curvature, acc.human.curvature, acc.human.n),
        speedCv: blend(baseline.humanCentroid.speedCv, acc.human.speedCv, acc.human.n),
        jitter: blend(baseline.humanCentroid.jitter, acc.human.jitter, acc.human.n),
        clickCv: blend(baseline.humanCentroid.clickCv, acc.human.clickCv, acc.human.n),
        dwellMs: blend(baseline.humanCentroid.dwellMs, acc.human.dwellMs, acc.human.n)
      },
      botCentroid: {
        curvature: blend(baseline.botCentroid.curvature, acc.bot.curvature, acc.bot.n),
        speedCv: blend(baseline.botCentroid.speedCv, acc.bot.speedCv, acc.bot.n),
        jitter: blend(baseline.botCentroid.jitter, acc.bot.jitter, acc.bot.n),
        clickCv: blend(baseline.botCentroid.clickCv, acc.bot.clickCv, acc.bot.n),
        dwellMs: blend(baseline.botCentroid.dwellMs, acc.bot.dwellMs, acc.bot.n)
      }
    };
  } catch {
    return baseline;
  }
}
