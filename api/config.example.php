<?php
/**
 * StreamPix — Template Seguro de Configuração PHP/MySQL (Hostinger)
 * Copie este arquivo para `api/config.php` no servidor e preencha suas credenciais reais.
 * `api/config.php` está bloqueado no .gitignore e no .htaccess.
 */
return [
    'db_host'          => getenv('DB_HOST') ?: '127.0.0.1',
    'db_port'          => (int) (getenv('DB_PORT') ?: 3306),
    'db_name'          => getenv('DB_NAME') ?: 'YOUR_MYSQL_DATABASE_NAME',
    'db_user'          => getenv('DB_USER') ?: 'YOUR_MYSQL_USER',
    'db_pass'          => getenv('DB_PASS') ?: 'CHANGE_ME_MYSQL_PASSWORD',

    'ceo_email'        => getenv('CEO_EMAIL') ?: 'admin@example.com',
    'auth_secret'      => getenv('AUTH_SECRET') ?: 'CHANGE_ME_AUTH_SESSION_SECRET',
    'captcha_secret'   => getenv('CAPTCHA_SECRET') ?: 'CHANGE_ME_CAPTCHA_HMAC_SECRET',

    'mp_public_key'    => getenv('MP_PUBLIC_KEY') ?: '',
    'mp_access_token'  => getenv('MP_ACCESS_TOKEN') ?: '',

    'google_ai_key'    => getenv('GEMINI_API_KEY') ?: '',
    'youtube_api_key'  => getenv('YOUTUBE_API_KEY') ?: '',
    'elevenlabs_key'   => getenv('ELEVENLABS_API_KEY') ?: '',
];
