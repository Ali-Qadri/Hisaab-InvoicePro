<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

/** Blocks actions with legal or tax effect (issuing invoices, FBR submission) until the user's email is verified. */
final class EnsureEmailVerified
{
    public function handle(Request $request, Closure $next)
    {
        if ($request->user() && ! $request->user()->email_verified_at) {
            return response()->json([
                'message' => 'Verify your email address before issuing invoices or reporting to FBR. Check your inbox for the 6-digit code.',
                'code' => 'email_unverified',
            ], 403);
        }

        return $next($request);
    }
}
