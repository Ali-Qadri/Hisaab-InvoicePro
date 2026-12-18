<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

/**
 * Browser security headers for every API response. The API only returns JSON, so the
 * policy can forbid everything a page could do: no scripts, no framing, no referrer.
 */
final class SecurityHeaders
{
    public function handle(Request $request, Closure $next): Response
    {
        $response = $next($request);
        $h = $response->headers;

        $h->set('X-Content-Type-Options', 'nosniff');
        $h->set('X-Frame-Options', 'DENY');
        $h->set('Referrer-Policy', 'no-referrer');
        $h->set('Content-Security-Policy', "default-src 'none'; frame-ancestors 'none'");
        $h->set('Permissions-Policy', 'camera=(), microphone=(), geolocation=()');
        // Responses carry personal and business data: never store them in shared caches.
        if (! $h->has('Cache-Control') || str_contains((string) $h->get('Cache-Control'), 'no-cache')) {
            $h->set('Cache-Control', 'no-store, private');
        }
        if ($request->isSecure()) {
            $h->set('Strict-Transport-Security', 'max-age=31536000');
        }

        return $response;
    }
}
