-- ============================================================================
-- StreamPix Server — Auto-Configuração & Schema Completo (MySQL 8 / MariaDB)
-- Compatível com Hostinger (Base: YOUR_MYSQL_DATABASE_NAME)
-- Idempotente: pode ser importado várias vezes no phpMyAdmin ou CLI MySQL.
-- ============================================================================

SET NAMES utf8mb4;
SET time_zone = '+00:00';

-- 1. Controle de Migrações
CREATE TABLE IF NOT EXISTS schema_migrations (
  version     VARCHAR(32) PRIMARY KEY,
  name        VARCHAR(160) NOT NULL,
  applied_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. Configurações Globais do Servidor
CREATE TABLE IF NOT EXISTS server_config (
  config_key    VARCHAR(100) PRIMARY KEY,
  config_value  TEXT NOT NULL,
  value_type    VARCHAR(20) NOT NULL DEFAULT 'string',
  category      VARCHAR(40) NOT NULL DEFAULT 'general',
  description   VARCHAR(255) NOT NULL DEFAULT '',
  is_public     TINYINT(1) NOT NULL DEFAULT 0,
  updated_at    TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. Contas de Criadores & Usuários
CREATE TABLE IF NOT EXISTS users (
  id             VARCHAR(64) PRIMARY KEY,
  name           VARCHAR(120) NOT NULL,
  handle         VARCHAR(64) NOT NULL UNIQUE,
  email          VARCHAR(190) NOT NULL UNIQUE,
  password_hash  VARCHAR(255),
  role           VARCHAR(20) NOT NULL DEFAULT 'creator',
  beta_status    VARCHAR(20) NOT NULL DEFAULT 'approved',
  bio            TEXT,
  avatar_url     LONGTEXT,
  main_platform  VARCHAR(40) NOT NULL DEFAULT 'Twitch',
  status         VARCHAR(20) NOT NULL DEFAULT 'active',
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. Plataformas Conectadas ao Perfil
CREATE TABLE IF NOT EXISTS user_platforms (
  id           VARCHAR(64) PRIMARY KEY,
  user_id      VARCHAR(64) NOT NULL,
  platform_id  VARCHAR(64) NOT NULL,
  name         VARCHAR(100) NOT NULL,
  url          VARCHAR(512) NOT NULL,
  is_public    TINYINT(1) NOT NULL DEFAULT 1,
  brand_color  VARCHAR(32),
  icon_url     VARCHAR(512),
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  UNIQUE KEY uq_user_platform (user_id, platform_id),
  CONSTRAINT fk_up_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. Sessões Autenticadas
CREATE TABLE IF NOT EXISTS user_sessions (
  token_hash   VARCHAR(128) PRIMARY KEY,
  user_id      VARCHAR(64) NOT NULL,
  user_agent   VARCHAR(255),
  ip_country   VARCHAR(16),
  expires_at   DATETIME NOT NULL,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_sessions_user (user_id),
  CONSTRAINT fk_sess_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. Carteira de Saldo (Valores em centavos inteiros)
CREATE TABLE IF NOT EXISTS wallets (
  user_id                VARCHAR(64) PRIMARY KEY,
  available_cents        BIGINT NOT NULL DEFAULT 0,
  pending_cents          BIGINT NOT NULL DEFAULT 0,
  total_received_cents   BIGINT NOT NULL DEFAULT 0,
  total_withdrawn_cents  BIGINT NOT NULL DEFAULT 0,
  updated_at             TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_wallet_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. Livro-Razão Financeiro (Depósitos PIX, Doações PIX e StreamPix Pay)
CREATE TABLE IF NOT EXISTS pix_transactions (
  id                   VARCHAR(64) PRIMARY KEY,
  user_id              VARCHAR(64),
  creator_id           VARCHAR(64),
  external_ref         VARCHAR(80) NOT NULL UNIQUE,
  provider             VARCHAR(40) NOT NULL DEFAULT 'pix',
  provider_payment_id  VARCHAR(120),
  payment_method       VARCHAR(30) NOT NULL DEFAULT 'pix',
  direction            VARCHAR(20) NOT NULL DEFAULT 'deposit',
  status               VARCHAR(20) NOT NULL DEFAULT 'pending',
  gross_cents          BIGINT NOT NULL DEFAULT 0,
  fee_cents            BIGINT NOT NULL DEFAULT 0,
  iof_cents            BIGINT NOT NULL DEFAULT 0,
  net_cents            BIGINT NOT NULL DEFAULT 0,
  credited             TINYINT(1) NOT NULL DEFAULT 0,
  payer_name           VARCHAR(120),
  payer_email          VARCHAR(190),
  ticket_url           TEXT,
  metadata_json        LONGTEXT,
  alert_payload_json   LONGTEXT,
  created_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  confirmed_at         DATETIME NULL,
  updated_at           TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_pix_user (user_id, created_at),
  KEY idx_pix_creator (creator_id, created_at),
  KEY idx_pix_provider_id (provider_payment_id),
  KEY idx_pix_status (status)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. Limites de Saque
CREATE TABLE IF NOT EXISTS withdrawal_limits (
  user_id        VARCHAR(64) PRIMARY KEY,
  daily_cents    BIGINT NOT NULL DEFAULT 0,
  weekly_cents   BIGINT NOT NULL DEFAULT 0,
  monthly_cents  BIGINT NOT NULL DEFAULT 0,
  is_paused      TINYINT(1) NOT NULL DEFAULT 0,
  updated_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_wl_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. Alertas OBS & Mensagens de Apoio (receipt_email é estritamente privado — nunca exposto ao criador)
CREATE TABLE IF NOT EXISTS alerts_messages (
  id                    VARCHAR(64) PRIMARY KEY,
  user_id               VARCHAR(64) NOT NULL,
  transaction_id        VARCHAR(64),
  direction             VARCHAR(20) NOT NULL DEFAULT 'received',
  sender_name           VARCHAR(100) NOT NULL,
  is_anonymous          TINYINT(1) NOT NULL DEFAULT 0,
  message_text          TEXT NOT NULL,
  amount_cents          BIGINT NOT NULL DEFAULT 0,
  fee_cents             BIGINT NOT NULL DEFAULT 0,
  net_cents             BIGINT NOT NULL DEFAULT 0,
  payment_method        VARCHAR(30) NOT NULL DEFAULT 'pix',
  voice_id              VARCHAR(40) NOT NULL DEFAULT 'alex',
  voice_recording_data  LONGTEXT,
  audio_url             TEXT,
  receipt_email         VARCHAR(190),
  is_spam               TINYINT(1) NOT NULL DEFAULT 0,
  playback_status       VARCHAR(20) NOT NULL DEFAULT 'queued',
  played_at             DATETIME NULL,
  created_at            TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_alerts_queue (user_id, playback_status, created_at),
  CONSTRAINT fk_alerts_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. Assinaturas (Reservado para próximas fases)
CREATE TABLE IF NOT EXISTS subscriptions (
  id               VARCHAR(64) PRIMARY KEY,
  creator_id       VARCHAR(64) NOT NULL,
  supporter_name   VARCHAR(120) NOT NULL,
  supporter_email  VARCHAR(190),
  plan_name        VARCHAR(120) NOT NULL,
  amount_cents     BIGINT NOT NULL DEFAULT 0,
  status           VARCHAR(20) NOT NULL DEFAULT 'active',
  renews_at        DATETIME NULL,
  created_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at       TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  CONSTRAINT fk_sub_creator FOREIGN KEY (creator_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. Widgets OBS (QR Code Clássico em tempo real + Notificador de Alertas)
CREATE TABLE IF NOT EXISTS widgets (
  id           VARCHAR(64) PRIMARY KEY,
  user_id      VARCHAR(64) NOT NULL,
  widget_type  VARCHAR(30) NOT NULL DEFAULT 'qrcode',
  name         VARCHAR(120) NOT NULL,
  config_json  LONGTEXT NOT NULL,
  is_active    TINYINT(1) NOT NULL DEFAULT 1,
  created_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  updated_at   TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  KEY idx_widgets_user (user_id, widget_type),
  CONSTRAINT fk_widgets_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. Moderação & Anti-Bot
CREATE TABLE IF NOT EXISTS moderation_flags (
  id             VARCHAR(64) PRIMARY KEY,
  audit_id       VARCHAR(64),
  account_label  VARCHAR(120) NOT NULL,
  reason         VARCHAR(255) NOT NULL,
  risk_score     INT NOT NULL DEFAULT 0,
  status         VARCHAR(20) NOT NULL DEFAULT 'pending',
  ip_country     VARCHAR(16),
  user_agent     VARCHAR(255),
  created_at     TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  resolved_at    DATETIME NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. Aplicações ao Programa Beta (Conta + Canais Cadastrados)
CREATE TABLE IF NOT EXISTS beta_applications (
  id                VARCHAR(64) PRIMARY KEY,
  user_id           VARCHAR(64) NOT NULL UNIQUE,
  status            VARCHAR(20) NOT NULL DEFAULT 'pending',
  primary_platform  VARCHAR(40) NOT NULL DEFAULT 'YouTube',
  channels_count    INT NOT NULL DEFAULT 0,
  notes             TEXT,
  applied_at        TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  reviewed_at       DATETIME NULL,
  reviewed_by       VARCHAR(190),
  KEY idx_beta_status (status, applied_at),
  CONSTRAINT fk_beta_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. Notificações do Sistema & Mensagens Administrativas
CREATE TABLE IF NOT EXISTS user_notifications (
  id          VARCHAR(64) PRIMARY KEY,
  user_id     VARCHAR(64) NULL,
  title       VARCHAR(160) NOT NULL,
  message     TEXT NOT NULL,
  level       VARCHAR(20) NOT NULL DEFAULT 'info',
  origin      VARCHAR(20) NOT NULL DEFAULT 'manual',
  sent_by     VARCHAR(190) NOT NULL DEFAULT 'admin@example.com',
  is_read     TINYINT(1) NOT NULL DEFAULT 0,
  read_at     DATETIME NULL,
  created_at  TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_user_notifs_target (user_id, is_read, created_at),
  CONSTRAINT fk_user_notifs_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. Estado por Usuário das Notificações (Leitura & Favoritos)
CREATE TABLE IF NOT EXISTS user_notification_states (
  notification_id VARCHAR(64) NOT NULL,
  user_id         VARCHAR(64) NOT NULL,
  is_read         TINYINT(1) NOT NULL DEFAULT 0,
  is_starred      TINYINT(1) NOT NULL DEFAULT 0,
  read_at         DATETIME NULL,
  starred_at      DATETIME NULL,
  updated_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (notification_id, user_id),
  KEY idx_user_notif_states_star (user_id, is_starred, updated_at),
  CONSTRAINT fk_notif_state_notif FOREIGN KEY (notification_id) REFERENCES user_notifications(id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_state_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. Respostas a Notificações Manuais de Moderadores
CREATE TABLE IF NOT EXISTS notification_replies (
  id              VARCHAR(64) PRIMARY KEY,
  notification_id VARCHAR(64) NOT NULL,
  user_id         VARCHAR(64) NOT NULL,
  author_id       VARCHAR(64) NULL,
  author_role     VARCHAR(20) NOT NULL DEFAULT 'user',
  author_name     VARCHAR(120) NOT NULL,
  message         TEXT NOT NULL,
  created_at      TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
  KEY idx_notif_replies_thread (notification_id, user_id, created_at),
  CONSTRAINT fk_notif_reply_notif FOREIGN KEY (notification_id) REFERENCES user_notifications(id) ON DELETE CASCADE,
  CONSTRAINT fk_notif_reply_user FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- View Analítica do Dashboard & Painel CEO
CREATE OR REPLACE VIEW v_platform_overview AS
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

-- Auto-Configuração Padrão (Zero dados fictícios)
INSERT IGNORE INTO server_config (config_key, config_value, value_type, category, description, is_public) VALUES
  ('app.name',                            'StreamPix',                    'string',  'app',       'Nome oficial do aplicativo', 1),
  ('app.version',                         '3.4.0-beta',                   'string',  'app',       'Versão atual da plataforma StreamPix', 1),
  ('app.schema_version',                  '2026.11.29.6',                 'string',  'database',  'Versão do schema SQL aplicado automaticamente', 1),
  ('app.maintenance_mode',                'false',                        'boolean', 'control',   'Ativa aviso de manutenção para usuários comuns', 1),
  ('app.registrations_enabled',           'true',                         'boolean', 'control',   'Permite novos cadastros e aplicações ao Beta', 1),
  ('auth.ceo_email',                      'admin@example.com',    'string',  'security',  'E-mail proprietário com privilégio CEO / DONO', 0),
  ('launch.gate_enabled',                 'true',                         'boolean', 'launch',    'Exibe tela de contagem regressiva de pré-lançamento ao abrir o app', 1),
  ('launch.release_at',                   '2026-12-14T21:00:00.000Z',     'string',  'launch',    'Data/hora UTC prevista de lançamento público', 1),
  ('launch.music_enabled',                'true',                         'boolean', 'launch',    'Ativa trilha de fundo em loop da pasta comingmusics', 1),
  ('payments.provider',                   'pix_direct',                   'string',  'payments',  'Processamento ativo de pagamentos PIX', 1),
  ('payments.pix_enabled',                'true',                         'boolean', 'payments',  'Habilita pagamentos via PIX', 1),
  ('payments.streampix_pay_enabled',      'true',                         'boolean', 'payments',  'Habilita doação com saldo StreamPix (taxa zero)', 1),
  ('payments.min_deposit_cents',          '100',                          'number',  'payments',  'Valor mínimo em centavos (R$ 1,00)', 1),
  ('payments.mp_pix_fee_percent',         '0.0099',                       'number',  'payments',  'Tarifa base de processamento PIX (0,99%)', 1),
  ('payments.platform_fee_low_percent',   '0.0020',                       'number',  'payments',  'Taxa StreamPix para valores baixos (< R$ 100,00)', 1),
  ('payments.platform_fee_high_percent',  '0.0005',                       'number',  'payments',  'Taxa StreamPix para valores altos (>= R$ 100,00)', 1),
  ('payments.high_value_threshold_cents', '10000',                        'number',  'payments',  'Limiar em centavos para faixa reduzida (R$ 100,00)', 1),
  ('payments.fee_percent',                '0.0099',                       'number',  'payments',  'Taxa base PIX de compatibilidade (0,99%)', 1),
  ('payments.fee_fixed_cents',            '0',                            'number',  'payments',  'Taxa fixa PIX (R$ 0,00)', 1),
  ('payments.iof_percent',                '0',                            'number',  'payments',  'IOF sobre PIX (0%)', 1),
  ('security.antibot_strict',             'true',                         'boolean', 'security',  'StreamPix Shield fotográfico open-source ativo', 1),
  ('ai.voice_enabled',                    'true',                         'boolean', 'ai',        'Leitura de alertas por voz de IA habilitada', 1),
  ('ai.default_voice',                    'alex',                         'string',  'ai',        'Voz padrão para leitura de alertas', 1);

-- Conta CEO / Administrador padrão (Apollo / @apolloovr / admin@example.com)
INSERT IGNORE INTO users (id, name, handle, email, password_hash, role, beta_status, bio, main_platform, status)
VALUES ('usr_c3e7bd65963943', 'Apollo', 'apolloovr', 'admin@example.com', '6fc6c42806d616331aff8574cea21f11fdebf1121c239cd15364771add54d495', 'ceo', 'approved', '', 'Twitch', 'active');

UPDATE users
SET role = 'ceo', beta_status = 'approved', status = 'active'
WHERE LOWER(email) = 'admin@example.com';

INSERT IGNORE INTO wallets (user_id, available_cents, pending_cents, total_received_cents, total_withdrawn_cents)
SELECT id, 0, 0, 0, 0 FROM users WHERE LOWER(email) = 'admin@example.com';

UPDATE server_config
SET config_value = '2026.11.29.6'
WHERE config_key = 'app.schema_version';

INSERT IGNORE INTO schema_migrations (version, name) VALUES
  ('2026.11.29.1', 'initial_streampix_server_autoconfig'),
  ('2026.11.29.2', 'pix_api_tiered_fees'),
  ('2026.11.29.3', 'full_creator_donations_overlays_streampix_pay'),
  ('2026.11.29.4', 'beta_launch_gate_and_applications'),
  ('2026.11.29.5', 'default_ceo_admin_and_timer_gate'),
  ('2026.11.29.6', 'admin_users_balances_and_notifications');
