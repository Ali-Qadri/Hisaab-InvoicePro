<?php

return [
    // API tokens only (Bearer). No stateful SPA domains are configured for the MVP.
    'stateful' => [],
    'guard' => ['web'],

    // Tokens expire after 7 days by default (minutes). Users sign in again after that.
    'expiration' => (int) env('SANCTUM_EXPIRATION', 60 * 24 * 7),

    'token_prefix' => env('SANCTUM_TOKEN_PREFIX', 'ipk_'),

    'middleware' => [
        'authenticate_session' => Laravel\Sanctum\Http\Middleware\AuthenticateSession::class,
        'encrypt_cookies' => Illuminate\Cookie\Middleware\EncryptCookies::class,
        'validate_csrf_token' => Illuminate\Foundation\Http\Middleware\ValidateCsrfToken::class,
    ],
];
