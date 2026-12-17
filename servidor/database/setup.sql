-- ============================================================================
-- StreamPix Server — Auto-Configuração & Schema Oficial (SQLite / Cloudflare D1)
-- Versão do Schema: 2026.11.29.6 (Gestão Admin de Usuários, Saldos, Notificações & QR ECC-H)
-- Idempotente: pode ser executado automaticamente no boot do servidor.
-- ============================================================================

PRAGMA foreign_keys = ON;

-- 1. Controle de Migrações Aplicadas
CREATE TABLE IF NOT EXISTS schema_migrations (
  version     TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  applied_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 2. Configurações Globais do Servidor (Auto-conectadas pelo App)
CREATE TABLE IF NOT EXISTS server_config (
  config_key    TEXT PRIMARY KEY,
  config_value  TEXT NOT NULL,
  value_type    TEXT NOT NULL DEFAULT 'string' CHECK (value_type IN ('string', 'number', 'boolean', 'json')),
  category      TEXT NOT NULL DEFAULT 'general',
  description   TEXT NOT NULL DEFAULT '',
  is_public     INTEGER NOT NULL DEFAULT 0 CHECK (is_public IN (0, 1)),
  updated_at    TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 3. Contas de Criadores & Usuários
CREATE TABLE IF NOT EXISTS users (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  handle         TEXT NOT NULL UNIQUE COLLATE NOCASE,
  email          TEXT NOT NULL UNIQUE COLLATE NOCASE,
  password_hash  TEXT,
  role           TEXT NOT NULL DEFAULT 'creator' CHECK (role IN ('creator', 'admin', 'ceo')),
  beta_status    TEXT NOT NULL DEFAULT 'approved' CHECK (beta_status IN ('pending', 'approved', 'rejected')),
  bio            TEXT NOT NULL DEFAULT '',
  avatar_url     TEXT,
  main_platform  TEXT NOT NULL DEFAULT 'Twitch',
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned')),
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 4. Canais & Plataformas Conectadas (YouTube, Twitch, Kick, TikTok, Kwai, etc.)
CREATE TABLE IF NOT EXISTS user_platforms (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform_id  TEXT NOT NULL,
  name         TEXT NOT NULL,
  url          TEXT NOT NULL,
  is_public    INTEGER NOT NULL DEFAULT 1 CHECK (is_public IN (0, 1)),
  brand_color  TEXT,
  icon_url     TEXT,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  UNIQUE(user_id, platform_id)
);

-- 5. Sessões Autenticadas
CREATE TABLE IF NOT EXISTS user_sessions (
  token_hash   TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_agent   TEXT,
  ip_country   TEXT,
  expires_at   TEXT NOT NULL,
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 6. Carteira de Saldo por Criador (valores em centavos inteiros)
CREATE TABLE IF NOT EXISTS wallets (
  user_id                TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  available_cents        INTEGER NOT NULL DEFAULT 0 CHECK (available_cents >= 0),
  pending_cents          INTEGER NOT NULL DEFAULT 0 CHECK (pending_cents >= 0),
  total_received_cents   INTEGER NOT NULL DEFAULT 0 CHECK (total_received_cents >= 0),
  total_withdrawn_cents  INTEGER NOT NULL DEFAULT 0 CHECK (total_withdrawn_cents >= 0),
  updated_at             TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 7. Livro-Razão Financeiro (Depósitos PIX, Doações PIX e StreamPix Pay)
CREATE TABLE IF NOT EXISTS pix_transactions (
  id                   TEXT PRIMARY KEY,
  user_id              TEXT REFERENCES users(id) ON DELETE SET NULL,
  creator_id           TEXT REFERENCES users(id) ON DELETE SET NULL,
  external_ref         TEXT NOT NULL UNIQUE,
  provider             TEXT NOT NULL DEFAULT 'pix',
  provider_payment_id  TEXT,
  payment_method       TEXT NOT NULL DEFAULT 'pix',
  direction            TEXT NOT NULL DEFAULT 'deposit' CHECK (direction IN ('deposit', 'donate', 'withdraw', 'refund')),
  status               TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled', 'expired', 'refunded')),
  gross_cents          INTEGER NOT NULL CHECK (gross_cents >= 0),
  fee_cents            INTEGER NOT NULL DEFAULT 0 CHECK (fee_cents >= 0),
  iof_cents            INTEGER NOT NULL DEFAULT 0 CHECK (iof_cents >= 0),
  net_cents            INTEGER NOT NULL DEFAULT 0 CHECK (net_cents >= 0),
  credited             INTEGER NOT NULL DEFAULT 0 CHECK (credited IN (0, 1)),
  payer_name           TEXT,
  payer_email          TEXT,
  ticket_url           TEXT,
  metadata_json        TEXT,
  alert_payload_json   TEXT,
  created_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  confirmed_at         TEXT,
  updated_at           TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 8. Limites de Saque por Criador
CREATE TABLE IF NOT EXISTS withdrawal_limits (
  user_id        TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  daily_cents    INTEGER NOT NULL DEFAULT 0 CHECK (daily_cents >= 0),
  weekly_cents   INTEGER NOT NULL DEFAULT 0 CHECK (weekly_cents >= 0),
  monthly_cents  INTEGER NOT NULL DEFAULT 0 CHECK (monthly_cents >= 0),
  is_paused      INTEGER NOT NULL DEFAULT 0 CHECK (is_paused IN (0, 1)),
  updated_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 9. Mensagens & Alertas de Live (OBS + Voz IA; receipt_email é privado do sistema)
CREATE TABLE IF NOT EXISTS alerts_messages (
  id                    TEXT PRIMARY KEY,
  user_id               TEXT REFERENCES users(id) ON DELETE CASCADE,
  transaction_id        TEXT REFERENCES pix_transactions(id) ON DELETE SET NULL,
  direction             TEXT NOT NULL DEFAULT 'received' CHECK (direction IN ('received', 'sent')),
  sender_name           TEXT NOT NULL,
  is_anonymous          INTEGER NOT NULL DEFAULT 0 CHECK (is_anonymous IN (0, 1)),
  message_text          TEXT NOT NULL,
  amount_cents          INTEGER NOT NULL DEFAULT 0 CHECK (amount_cents >= 0),
  fee_cents             INTEGER NOT NULL DEFAULT 0 CHECK (fee_cents >= 0),
  net_cents             INTEGER NOT NULL DEFAULT 0 CHECK (net_cents >= 0),
  payment_method        TEXT NOT NULL DEFAULT 'pix',
  voice_id              TEXT NOT NULL DEFAULT 'alex',
  voice_recording_data  TEXT,
  audio_url             TEXT,
  receipt_email         TEXT,
  is_spam               INTEGER NOT NULL DEFAULT 0 CHECK (is_spam IN (0, 1)),
  playback_status       TEXT NOT NULL DEFAULT 'queued' CHECK (playback_status IN ('queued', 'played', 'skipped')),
  played_at             TEXT,
  created_at            TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 10. Assinaturas Recorrentes
CREATE TABLE IF NOT EXISTS subscriptions (
  id               TEXT PRIMARY KEY,
  creator_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  supporter_name   TEXT NOT NULL,
  supporter_email  TEXT,
  plan_name        TEXT NOT NULL,
  amount_cents     INTEGER NOT NULL CHECK (amount_cents >= 0),
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'cancelled')),
  renews_at        TEXT,
  created_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at       TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 11. Widgets OBS (QR Code Clássico em tempo real + Notificador de Alertas)
CREATE TABLE IF NOT EXISTS widgets (
  id           TEXT PRIMARY KEY,
  user_id      TEXT REFERENCES users(id) ON DELETE CASCADE,
  widget_type  TEXT NOT NULL,
  name         TEXT NOT NULL,
  config_json  TEXT NOT NULL DEFAULT '{}',
  is_active    INTEGER NOT NULL DEFAULT 1 CHECK (is_active IN (0, 1)),
  created_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  updated_at   TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 12. Fila de Moderação & StreamPix Shield
CREATE TABLE IF NOT EXISTS moderation_flags (
  id             TEXT PRIMARY KEY,
  audit_id       TEXT,
  account_label  TEXT NOT NULL,
  reason         TEXT NOT NULL,
  risk_score     INTEGER NOT NULL DEFAULT 0 CHECK (risk_score BETWEEN 0 AND 100),
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'blocked')),
  ip_country     TEXT,
  user_agent     TEXT,
  created_at     TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  resolved_at    TEXT
);

-- 13. Aplicações ao Programa Beta (Conta + Canais Cadastrados)
CREATE TABLE IF NOT EXISTS beta_applications (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  status            TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  primary_platform  TEXT NOT NULL DEFAULT 'YouTube',
  channels_count    INTEGER NOT NULL DEFAULT 0 CHECK (channels_count >= 0),
  notes             TEXT NOT NULL DEFAULT '',
  applied_at        TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  reviewed_at       TEXT,
  reviewed_by       TEXT
);

-- 14. Notificações do Sistema & Mensagens Administrativas (Individual ou Broadcast)
CREATE TABLE IF NOT EXISTS user_notifications (
  id          TEXT PRIMARY KEY,
  user_id     TEXT REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  message     TEXT NOT NULL,
  level       TEXT NOT NULL DEFAULT 'info' CHECK (level IN ('info', 'success', 'warning', 'alert')),
  origin      TEXT NOT NULL DEFAULT 'manual' CHECK (origin IN ('manual', 'system')),
  sent_by     TEXT NOT NULL DEFAULT 'admin@example.com',
  is_read     INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
  read_at     TEXT,
  created_at  TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- 15. Estado por Usuário das Notificações (Leitura Individual & Favoritos)
CREATE TABLE IF NOT EXISTS user_notification_states (
  notification_id TEXT NOT NULL REFERENCES user_notifications(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_read         INTEGER NOT NULL DEFAULT 0 CHECK (is_read IN (0, 1)),
  is_starred      INTEGER NOT NULL DEFAULT 0 CHECK (is_starred IN (0, 1)),
  read_at         TEXT,
  starred_at      TEXT,
  updated_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now')),
  PRIMARY KEY (notification_id, user_id)
);

-- 16. Respostas a Notificações Manuais de Moderadores
CREATE TABLE IF NOT EXISTS notification_replies (
  id              TEXT PRIMARY KEY,
  notification_id TEXT NOT NULL REFERENCES user_notifications(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  author_id       TEXT REFERENCES users(id) ON DELETE SET NULL,
  author_role     TEXT NOT NULL DEFAULT 'user' CHECK (author_role IN ('user', 'moderator')),
  author_name     TEXT NOT NULL,
  message         TEXT NOT NULL,
  created_at      TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ', 'now'))
);

-- ============================================================================
-- ÍNDICES DE PERFORMANCE & ESCALABILIDADE
-- ============================================================================
CREATE INDEX IF NOT EXISTS idx_users_handle ON users(handle);
CREATE INDEX IF NOT EXISTS idx_users_email ON users(email);
CREATE INDEX IF NOT EXISTS idx_sessions_user ON user_sessions(user_id);
CREATE INDEX IF NOT EXISTS idx_pix_tx_user_created ON pix_transactions(user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pix_tx_provider_id ON pix_transactions(provider_payment_id);
CREATE INDEX IF NOT EXISTS idx_pix_tx_status ON pix_transactions(status);
CREATE INDEX IF NOT EXISTS idx_alerts_user_created ON alerts_messages(user_id, is_spam, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_subs_creator_status ON subscriptions(creator_id, status);
CREATE INDEX IF NOT EXISTS idx_widgets_user ON widgets(user_id, widget_type);
CREATE INDEX IF NOT EXISTS idx_mod_flags_status ON moderation_flags(status, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_beta_apps_status ON beta_applications(status, applied_at DESC);
CREATE INDEX IF NOT EXISTS idx_user_notifs_target ON user_notifications(user_id, is_read, created_at DESC);

-- ============================================================================
-- VIEW ANALÍTICA DO DASHBOARD & PAINEL CEO
-- ============================================================================
DROP VIEW IF EXISTS v_platform_overview;
CREATE VIEW v_platform_overview AS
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
  (SELECT COUNT(*) FROM beta_applications WHERE status = 'approved') AS approved_beta_applications;

-- ============================================================================
-- AUTO-CONFIGURAÇÃO DO SERVIDOR (Somente parâmetros técnicos — ZERO mocks)
-- ============================================================================
INSERT OR IGNORE INTO server_config (config_key, config_value, value_type, category, description, is_public) VALUES
  ('app.name',                            'StreamPix',                    'string',  'app',       'Nome oficial do aplicativo', 1),
  ('app.version',                         '3.4.0-beta',                   'string',  'app',       'Versão atual da plataforma StreamPix', 1),
  ('app.schema_version',                  '2026.11.29.6',                 'string',  'database',  'Versão do schema SQL aplicado automaticamente', 1),
  ('app.maintenance_mode',                'false',                        'boolean', 'control',   'Ativa aviso de manutenção para usuários comuns', 1),
  ('app.registrations_enabled',           'true',                         'boolean', 'control',   'Permite novos cadastros e aplicações ao Beta', 1),
  ('auth.ceo_email',                      'admin@example.com',    'string',  'security',  'E-mail proprietário com privilégio CEO / DONO', 0),
  ('launch.gate_enabled',                 'true',                         'boolean', 'launch',    'Exibe tela de contagem regressiva de pré-lançamento ao abrir o app', 1),
  ('launch.release_at',                   '2026-12-14T21:00:00.000Z',     'string',  'launch',    'Data/hora UTC prevista de lançamento público (calcula EM X DIAS)', 1),
  ('launch.music_enabled',                'true',                         'boolean', 'launch',    'Ativa trilha de fundo em loop da pasta comingmusics', 1),
  ('payments.provider',                   'pix_direct',                   'string',  'payments',  'Processamento ativo de pagamentos PIX', 1),
  ('payments.pix_enabled',                'true',                         'boolean', 'payments',  'Habilita pagamentos via PIX', 1),
  ('payments.streampix_pay_enabled',      'true',                         'boolean', 'payments',  'Habilita envio com saldo StreamPix (taxa zero)', 1),
  ('payments.min_deposit_cents',          '100',                          'number',  'payments',  'Valor mínimo em centavos (R$ 1,00)', 1),
  ('payments.mp_pix_fee_percent',         '0.0099',                       'number',  'payments',  'Tarifa base de processamento PIX (0,99%)', 1),
  ('payments.platform_fee_low_percent',   '0.0020',                       'number',  'payments',  'Taxa StreamPix para valores baixos (< R$ 100,00)', 1),
  ('payments.platform_fee_high_percent',  '0.0005',                       'number',  'payments',  'Taxa StreamPix para valores altos (>= R$ 100,00)', 1),
  ('payments.high_value_threshold_cents', '10000',                        'number',  'payments',  'Limiar em centavos para faixa reduzida (R$ 100,00)', 1),
  ('payments.fee_percent',                '0.0099',                       'number',  'payments',  'Taxa base PIX de compatibilidade (0,99%)', 1),
  ('payments.fee_fixed_cents',            '0',                            'number',  'payments',  'Taxa fixa PIX em centavos (R$ 0,00)', 1),
  ('payments.iof_percent',                '0',                            'number',  'payments',  'IOF sobre PIX (0% — isento no Brasil)', 1),
  ('security.antibot_strict',             'true',                         'boolean', 'security',  'StreamPix Shield fotográfico open-source ativo', 1),
  ('ai.voice_enabled',                    'true',                         'boolean', 'ai',        'Leitura de alertas por voz de IA habilitada', 1),
  ('ai.default_voice',                    'alex',                         'string',  'ai',        'Voz padrão de leitura de alertas', 1);

-- Conta CEO / Administrador padrão (admin@example.com)
INSERT OR IGNORE INTO users (id, name, handle, email, password_hash, role, beta_status, bio, main_platform, status)
VALUES ('usr_ceo_streampix', 'Jhonnathan', 'jhonnathan', 'admin@example.com', NULL, 'ceo', 'approved', '', 'YouTube', 'active');

UPDATE users
SET role = 'ceo', beta_status = 'approved', status = 'active', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE LOWER(email) = 'admin@example.com'
  AND (role != 'ceo' OR beta_status != 'approved' OR status != 'active');

INSERT OR IGNORE INTO wallets (user_id, available_cents, pending_cents, total_received_cents, total_withdrawn_cents)
SELECT id, 0, 0, 0, 0 FROM users WHERE LOWER(email) = 'admin@example.com';

-- Migração idempotente para bancos já existentes até 2026.11.29.6
UPDATE server_config
SET config_value = '2026.11.29.6', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE config_key = 'app.schema_version'
  AND NOT EXISTS (SELECT 1 FROM schema_migrations WHERE version = '2026.11.29.6');

UPDATE server_config
SET config_value = '3.4.0-beta', updated_at = strftime('%Y-%m-%dT%H:%M:%fZ', 'now')
WHERE config_key = 'app.version'
  AND NOT EXISTS (SELECT 1 FROM schema_migrations WHERE version = '2026.11.29.4');

DELETE FROM server_config
WHERE config_key IN ('ai.kokoro_voice_enabled', 'ai.kokoro_default_voice', 'ai.model_brand');

INSERT OR IGNORE INTO schema_migrations (version, name) VALUES
  ('2026.11.29.1', 'initial_streampix_server_autoconfig'),
  ('2026.11.29.2', 'pix_api_tiered_fees'),
  ('2026.11.29.3', 'full_creator_donations_overlays_streampix_pay'),
  ('2026.11.29.4', 'beta_launch_gate_and_applications'),
  ('2026.11.29.5', 'default_ceo_admin_and_timer_gate'),
  ('2026.11.29.6', 'admin_users_balances_and_notifications');
