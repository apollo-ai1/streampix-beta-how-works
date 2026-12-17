-- ============================================================================
-- StreamPix Server — Auto-Configuração & Schema Oficial (PostgreSQL / Supabase / Neon)
-- Versão do Schema: 2026.11.29.6 (Gestão Admin de Usuários, Saldos, Notificações & QR ECC-H)
-- Idempotente: seguro para executar repetidamente no boot ou deploy CI/CD.
-- ============================================================================

-- 1. Controle de Migrações
CREATE TABLE IF NOT EXISTS schema_migrations (
  version     TEXT PRIMARY KEY,
  name        TEXT NOT NULL,
  applied_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 2. Configurações Globais do Servidor
CREATE TABLE IF NOT EXISTS server_config (
  config_key    TEXT PRIMARY KEY,
  config_value  TEXT NOT NULL,
  value_type    TEXT NOT NULL DEFAULT 'string' CHECK (value_type IN ('string', 'number', 'boolean', 'json')),
  category      TEXT NOT NULL DEFAULT 'general',
  description   TEXT NOT NULL DEFAULT '',
  is_public     BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 3. Contas de Criadores & Usuários
CREATE TABLE IF NOT EXISTS users (
  id             TEXT PRIMARY KEY,
  name           TEXT NOT NULL,
  handle         TEXT NOT NULL UNIQUE,
  email          TEXT NOT NULL UNIQUE,
  password_hash  TEXT,
  role           TEXT NOT NULL DEFAULT 'creator' CHECK (role IN ('creator', 'admin', 'ceo')),
  beta_status    TEXT NOT NULL DEFAULT 'approved' CHECK (beta_status IN ('pending', 'approved', 'rejected')),
  bio            TEXT NOT NULL DEFAULT '',
  avatar_url     TEXT,
  main_platform  TEXT NOT NULL DEFAULT 'Twitch',
  status         TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'suspended', 'banned')),
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE users ADD COLUMN IF NOT EXISTS beta_status TEXT NOT NULL DEFAULT 'approved';

-- 4. Canais & Plataformas Conectadas
CREATE TABLE IF NOT EXISTS user_platforms (
  id           TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  platform_id  TEXT NOT NULL,
  name         TEXT NOT NULL,
  url          TEXT NOT NULL,
  is_public    BOOLEAN NOT NULL DEFAULT TRUE,
  brand_color  TEXT,
  icon_url     TEXT,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE(user_id, platform_id)
);

-- 5. Sessões Autenticadas
CREATE TABLE IF NOT EXISTS user_sessions (
  token_hash   TEXT PRIMARY KEY,
  user_id      TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  user_agent   TEXT,
  ip_country   TEXT,
  expires_at   TIMESTAMPTZ NOT NULL,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 6. Carteira de Saldo
CREATE TABLE IF NOT EXISTS wallets (
  user_id                TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  available_cents        BIGINT NOT NULL DEFAULT 0 CHECK (available_cents >= 0),
  pending_cents          BIGINT NOT NULL DEFAULT 0 CHECK (pending_cents >= 0),
  total_received_cents   BIGINT NOT NULL DEFAULT 0 CHECK (total_received_cents >= 0),
  total_withdrawn_cents  BIGINT NOT NULL DEFAULT 0 CHECK (total_withdrawn_cents >= 0),
  updated_at             TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 7. Livro-Razão Financeiro (Depósitos PIX, Doações PIX & StreamPix Pay)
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
  gross_cents          BIGINT NOT NULL CHECK (gross_cents >= 0),
  fee_cents            BIGINT NOT NULL DEFAULT 0 CHECK (fee_cents >= 0),
  iof_cents            BIGINT NOT NULL DEFAULT 0 CHECK (iof_cents >= 0),
  net_cents            BIGINT NOT NULL DEFAULT 0 CHECK (net_cents >= 0),
  credited             BOOLEAN NOT NULL DEFAULT FALSE,
  payer_name           TEXT,
  payer_email          TEXT,
  ticket_url           TEXT,
  metadata_json        JSONB,
  alert_payload_json   JSONB,
  created_at           TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  confirmed_at         TIMESTAMPTZ,
  updated_at           TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE pix_transactions ADD COLUMN IF NOT EXISTS creator_id TEXT;
ALTER TABLE pix_transactions ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'pix';
ALTER TABLE pix_transactions ADD COLUMN IF NOT EXISTS credited BOOLEAN NOT NULL DEFAULT FALSE;
ALTER TABLE pix_transactions ADD COLUMN IF NOT EXISTS alert_payload_json JSONB;

-- 8. Limites de Saque
CREATE TABLE IF NOT EXISTS withdrawal_limits (
  user_id        TEXT PRIMARY KEY REFERENCES users(id) ON DELETE CASCADE,
  daily_cents    BIGINT NOT NULL DEFAULT 0 CHECK (daily_cents >= 0),
  weekly_cents   BIGINT NOT NULL DEFAULT 0 CHECK (weekly_cents >= 0),
  monthly_cents  BIGINT NOT NULL DEFAULT 0 CHECK (monthly_cents >= 0),
  is_paused      BOOLEAN NOT NULL DEFAULT FALSE,
  updated_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 9. Mensagens & Alertas OBS (receipt_email é privado do sistema)
CREATE TABLE IF NOT EXISTS alerts_messages (
  id                    TEXT PRIMARY KEY,
  user_id               TEXT REFERENCES users(id) ON DELETE CASCADE,
  transaction_id        TEXT REFERENCES pix_transactions(id) ON DELETE SET NULL,
  direction             TEXT NOT NULL DEFAULT 'received' CHECK (direction IN ('received', 'sent')),
  sender_name           TEXT NOT NULL,
  is_anonymous          BOOLEAN NOT NULL DEFAULT FALSE,
  message_text          TEXT NOT NULL,
  amount_cents          BIGINT NOT NULL DEFAULT 0 CHECK (amount_cents >= 0),
  fee_cents             BIGINT NOT NULL DEFAULT 0 CHECK (fee_cents >= 0),
  net_cents             BIGINT NOT NULL DEFAULT 0 CHECK (net_cents >= 0),
  payment_method        TEXT NOT NULL DEFAULT 'pix',
  voice_id              TEXT NOT NULL DEFAULT 'alex',
  voice_recording_data  TEXT,
  audio_url             TEXT,
  receipt_email         TEXT,
  is_spam               BOOLEAN NOT NULL DEFAULT FALSE,
  playback_status       TEXT NOT NULL DEFAULT 'queued' CHECK (playback_status IN ('queued', 'played', 'skipped')),
  played_at             TIMESTAMPTZ,
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE alerts_messages ADD COLUMN IF NOT EXISTS fee_cents BIGINT NOT NULL DEFAULT 0;
ALTER TABLE alerts_messages ADD COLUMN IF NOT EXISTS net_cents BIGINT NOT NULL DEFAULT 0;
ALTER TABLE alerts_messages ADD COLUMN IF NOT EXISTS payment_method TEXT NOT NULL DEFAULT 'pix';
ALTER TABLE alerts_messages ADD COLUMN IF NOT EXISTS voice_id TEXT NOT NULL DEFAULT 'alex';
ALTER TABLE alerts_messages ADD COLUMN IF NOT EXISTS voice_recording_data TEXT;
ALTER TABLE alerts_messages ADD COLUMN IF NOT EXISTS receipt_email TEXT;
ALTER TABLE alerts_messages ADD COLUMN IF NOT EXISTS played_at TIMESTAMPTZ;

-- 10. Assinaturas Recorrentes
CREATE TABLE IF NOT EXISTS subscriptions (
  id               TEXT PRIMARY KEY,
  creator_id       TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  supporter_name   TEXT NOT NULL,
  supporter_email  TEXT,
  plan_name        TEXT NOT NULL,
  amount_cents     BIGINT NOT NULL CHECK (amount_cents >= 0),
  status           TEXT NOT NULL DEFAULT 'active' CHECK (status IN ('active', 'paused', 'cancelled')),
  renews_at        TIMESTAMPTZ,
  created_at       TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at       TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 11. Widgets OBS (QR Code Clássico em tempo real)
CREATE TABLE IF NOT EXISTS widgets (
  id           TEXT PRIMARY KEY,
  user_id      TEXT REFERENCES users(id) ON DELETE CASCADE,
  widget_type  TEXT NOT NULL,
  name         TEXT NOT NULL,
  config_json  JSONB NOT NULL DEFAULT '{}'::jsonb,
  is_active    BOOLEAN NOT NULL DEFAULT TRUE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 12. Moderação & StreamPix Shield
CREATE TABLE IF NOT EXISTS moderation_flags (
  id             TEXT PRIMARY KEY,
  audit_id       TEXT,
  account_label  TEXT NOT NULL,
  reason         TEXT NOT NULL,
  risk_score     INT NOT NULL DEFAULT 0 CHECK (risk_score BETWEEN 0 AND 100),
  status         TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'blocked')),
  ip_country     TEXT,
  user_agent     TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  resolved_at    TIMESTAMPTZ
);

-- 13. Aplicações ao Programa Beta
CREATE TABLE IF NOT EXISTS beta_applications (
  id                TEXT PRIMARY KEY,
  user_id           TEXT NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
  status            TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'approved', 'rejected')),
  primary_platform  TEXT NOT NULL DEFAULT 'YouTube',
  channels_count    INT NOT NULL DEFAULT 0 CHECK (channels_count >= 0),
  notes             TEXT NOT NULL DEFAULT '',
  applied_at        TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  reviewed_at       TIMESTAMPTZ,
  reviewed_by       TEXT
);

-- 14. Notificações do Sistema & Mensagens Administrativas
CREATE TABLE IF NOT EXISTS user_notifications (
  id          TEXT PRIMARY KEY,
  user_id     TEXT REFERENCES users(id) ON DELETE CASCADE,
  title       TEXT NOT NULL,
  message     TEXT NOT NULL,
  level       TEXT NOT NULL DEFAULT 'info' CHECK (level IN ('info', 'success', 'warning', 'alert')),
  origin      TEXT NOT NULL DEFAULT 'manual' CHECK (origin IN ('manual', 'system')),
  sent_by     TEXT NOT NULL DEFAULT 'admin@example.com',
  is_read     BOOLEAN NOT NULL DEFAULT FALSE,
  read_at     TIMESTAMPTZ,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- 15. Estado por Usuário das Notificações (Leitura & Favoritos)
CREATE TABLE IF NOT EXISTS user_notification_states (
  notification_id TEXT NOT NULL REFERENCES user_notifications(id) ON DELETE CASCADE,
  user_id         TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  is_read         BOOLEAN NOT NULL DEFAULT FALSE,
  is_starred      BOOLEAN NOT NULL DEFAULT FALSE,
  read_at         TIMESTAMPTZ,
  starred_at      TIMESTAMPTZ,
  updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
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
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Índices
CREATE INDEX IF NOT EXISTS idx_users_handle_lower ON users (LOWER(handle));
CREATE INDEX IF NOT EXISTS idx_users_email_lower ON users (LOWER(email));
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

-- View Analítica
CREATE OR REPLACE VIEW v_platform_overview AS
SELECT
  (SELECT COUNT(*) FROM users WHERE status = 'active') AS active_users,
  (SELECT COALESCE(SUM(available_cents), 0) FROM wallets) AS total_wallet_cents,
  (SELECT COALESCE(SUM(gross_cents), 0) FROM pix_transactions WHERE status = 'approved') AS approved_gross_cents,
  (SELECT COALESCE(SUM(fee_cents + iof_cents), 0) FROM pix_transactions WHERE status = 'approved') AS approved_fees_cents,
  (SELECT COALESCE(SUM(net_cents), 0) FROM pix_transactions WHERE status = 'approved') AS approved_net_cents,
  (SELECT COUNT(*) FROM pix_transactions WHERE status = 'approved') AS approved_tx_count,
  (SELECT COUNT(*) FROM alerts_messages WHERE is_spam = FALSE) AS total_messages,
  (SELECT COUNT(*) FROM subscriptions WHERE status = 'active') AS active_subscriptions,
  (SELECT COUNT(*) FROM moderation_flags WHERE status = 'pending') AS pending_moderation_flags,
  (SELECT COUNT(*) FROM beta_applications WHERE status = 'pending') AS pending_beta_applications,
  (SELECT COUNT(*) FROM beta_applications WHERE status = 'approved') AS approved_beta_applications;

-- Auto-Configuração do Servidor (Idempotente)
INSERT INTO server_config (config_key, config_value, value_type, category, description, is_public) VALUES
  ('app.name',                            'StreamPix',                    'string',  'app',       'Nome oficial do aplicativo', TRUE),
  ('app.version',                         '3.4.0-beta',                   'string',  'app',       'Versão atual da plataforma StreamPix', TRUE),
  ('app.schema_version',                  '2026.11.29.6',                 'string',  'database',  'Versão do schema SQL aplicado automaticamente', TRUE),
  ('app.maintenance_mode',                'false',                        'boolean', 'control',   'Ativa aviso de manutenção para usuários comuns', TRUE),
  ('app.registrations_enabled',           'true',                         'boolean', 'control',   'Permite novos cadastros e aplicações ao Beta', TRUE),
  ('auth.ceo_email',                      'admin@example.com',    'string',  'security',  'E-mail proprietário com privilégio CEO / DONO', FALSE),
  ('launch.gate_enabled',                 'true',                         'boolean', 'launch',    'Exibe tela de contagem regressiva de pré-lançamento ao abrir o app', TRUE),
  ('launch.release_at',                   '2026-12-14T21:00:00.000Z',     'string',  'launch',    'Data/hora UTC prevista de lançamento público', TRUE),
  ('launch.music_enabled',                'true',                         'boolean', 'launch',    'Ativa trilha de fundo em loop da pasta comingmusics', TRUE),
  ('payments.provider',                   'pix_direct',                   'string',  'payments',  'Processamento ativo de pagamentos PIX', TRUE),
  ('payments.pix_enabled',                'true',                         'boolean', 'payments',  'Habilita pagamentos via PIX', TRUE),
  ('payments.streampix_pay_enabled',      'true',                         'boolean', 'payments',  'Habilita envio com saldo StreamPix (taxa zero)', TRUE),
  ('payments.min_deposit_cents',          '100',                          'number',  'payments',  'Valor mínimo em centavos (R$ 1,00)', TRUE),
  ('payments.mp_pix_fee_percent',         '0.0099',                       'number',  'payments',  'Tarifa base de processamento PIX (0,99%)', TRUE),
  ('payments.platform_fee_low_percent',   '0.0020',                       'number',  'payments',  'Taxa StreamPix para valores baixos (< R$ 100,00)', TRUE),
  ('payments.platform_fee_high_percent',  '0.0005',                       'number',  'payments',  'Taxa StreamPix para valores altos (>= R$ 100,00)', TRUE),
  ('payments.high_value_threshold_cents', '10000',                        'number',  'payments',  'Limiar em centavos para faixa reduzida (R$ 100,00)', TRUE),
  ('payments.fee_percent',                '0.0099',                       'number',  'payments',  'Taxa base PIX de compatibilidade (0,99%)', TRUE),
  ('payments.fee_fixed_cents',            '0',                            'number',  'payments',  'Taxa fixa PIX em centavos (R$ 0,00)', TRUE),
  ('payments.iof_percent',                '0',                            'number',  'payments',  'IOF sobre PIX (0% — isento no Brasil)', TRUE),
  ('security.antibot_strict',             'true',                         'boolean', 'security',  'StreamPix Shield fotográfico open-source ativo', TRUE),
  ('ai.voice_enabled',                    'true',                         'boolean', 'ai',        'Leitura de alertas por voz de IA habilitada', TRUE),
  ('ai.default_voice',                    'alex',                         'string',  'ai',        'Voz padrão de leitura de alertas', TRUE)
ON CONFLICT (config_key) DO NOTHING;

-- Conta CEO / Administrador padrão (admin@example.com)
INSERT INTO users (id, name, handle, email, password_hash, role, beta_status, bio, main_platform, status)
VALUES ('usr_ceo_streampix', 'Jhonnathan', 'jhonnathan', 'admin@example.com', NULL, 'ceo', 'approved', '', 'YouTube', 'active')
ON CONFLICT (email) DO NOTHING;

UPDATE users
SET role = 'ceo', beta_status = 'approved', status = 'active', updated_at = NOW()
WHERE LOWER(email) = 'admin@example.com'
  AND (role <> 'ceo' OR beta_status <> 'approved' OR status <> 'active');

INSERT INTO wallets (user_id, available_cents, pending_cents, total_received_cents, total_withdrawn_cents)
SELECT id, 0, 0, 0, 0 FROM users WHERE LOWER(email) = 'admin@example.com'
ON CONFLICT (user_id) DO NOTHING;

UPDATE server_config
SET config_value = '2026.11.29.6', updated_at = NOW()
WHERE config_key = 'app.schema_version'
  AND NOT EXISTS (SELECT 1 FROM schema_migrations WHERE version = '2026.11.29.6');

UPDATE server_config
SET config_value = '3.4.0-beta', updated_at = NOW()
WHERE config_key = 'app.version'
  AND NOT EXISTS (SELECT 1 FROM schema_migrations WHERE version = '2026.11.29.4');

DELETE FROM server_config
WHERE config_key IN ('ai.kokoro_voice_enabled', 'ai.kokoro_default_voice', 'ai.model_brand');

INSERT INTO schema_migrations (version, name) VALUES
  ('2026.11.29.1', 'initial_streampix_server_autoconfig'),
  ('2026.11.29.2', 'pix_api_tiered_fees'),
  ('2026.11.29.3', 'full_creator_donations_overlays_streampix_pay'),
  ('2026.11.29.4', 'beta_launch_gate_and_applications'),
  ('2026.11.29.5', 'default_ceo_admin_and_timer_gate'),
  ('2026.11.29.6', 'admin_users_balances_and_notifications')
ON CONFLICT (version) DO NOTHING;
