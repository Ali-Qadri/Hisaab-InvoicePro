<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** The devices signed in to your account, and signing them out. */
final class SessionsController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $current = $user->currentAccessToken()?->id;
        $expiry = (int) config('sanctum.expiration');

        $sessions = $user->tokens()
            ->when($expiry > 0, fn ($q) => $q->where('created_at', '>', now()->subMinutes($expiry)))
            ->orderByDesc('last_used_at')->orderByDesc('created_at')
            ->get(['id', 'name', 'created_at', 'last_used_at'])
            ->map(fn ($t) => [
                'id' => $t->id,
                // Tokens made before devices were named are called "web".
                'device' => $t->name === 'web' ? 'Earlier sign-in' : $t->name,
                'signed_in_at' => $t->created_at?->toIso8601String(),
                'last_active_at' => ($t->last_used_at ?? $t->created_at)?->toIso8601String(),
                'current' => $t->id === $current,
            ])
            ->sortByDesc('current')->values();

        return response()->json(['data' => $sessions]);
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        abort_if((string) $user->currentAccessToken()?->id === $id, 422, 'To sign out this device, use Sign out.');
        $deleted = $user->tokens()->whereKey($id)->delete();
        abort_unless($deleted, 404, 'That device is already signed out.');
        AuditLog::create(['tenant_id' => $user->tenant_id, 'user_id' => $user->id, 'event' => 'account.session_revoked', 'ip_address' => $request->ip()]);

        return response()->json(['message' => 'Device signed out.']);
    }

    public function destroyOthers(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        $current = $user->currentAccessToken()?->id;
        $count = $user->tokens()->when($current, fn ($q) => $q->whereKeyNot($current))->delete();
        AuditLog::create(['tenant_id' => $user->tenant_id, 'user_id' => $user->id, 'event' => 'account.sessions_revoked', 'metadata' => ['count' => $count], 'ip_address' => $request->ip()]);

        return response()->json(['message' => $count ? "Signed out {$count} other ".($count === 1 ? 'device' : 'devices').'.' : 'No other devices were signed in.']);
    }
}
