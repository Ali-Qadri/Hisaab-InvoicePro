<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;

final class ResolveTenant
{
    public function handle(Request $request, Closure $next)
    {
        $user = $request->user();
        abort_unless($user && $user->tenant_id, 403, 'A business workspace is required for this action.');
        abort_unless($user->is_active, 403, 'Your account has been deactivated.');

        $tenant = $user->tenant;
        if ($tenant && $tenant->status === 'pending') {
            return response()->json(['message' => 'Your account is waiting for approval. We’ll email you as soon as it’s approved.', 'code' => 'pending_approval'], 403);
        }
        abort_if(! $tenant || $tenant->status === 'suspended', 403, 'This business workspace is suspended. Please contact support.');

        $request->attributes->set('tenant_id', $tenant->id);

        return $next($request);
    }
}
