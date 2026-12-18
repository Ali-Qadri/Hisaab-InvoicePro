<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\User;
use App\Services\SecurityAlerts;
use App\Services\TwoFactorLogin;
use App\Support\DeviceName;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Validation\ValidationException;
use Throwable;

/** Two-factor sign-in: turning it on and off, and the code step of signing in. */
final class TwoFactorController extends Controller
{
    public function __construct(private readonly TwoFactorLogin $twoFactor)
    {
    }

    /** Turn two-factor sign-in on or off. Needs the current password either way. */
    public function update(Request $request): JsonResponse
    {
        $request->validate(['enabled' => ['required', 'boolean'], 'password' => ['required', 'string']]);
        /** @var User $user */
        $user = $request->user();

        if (! Hash::check($request->input('password'), $user->password)) {
            throw ValidationException::withMessages(['password' => ['Your password is incorrect.']]);
        }
        $enable = $request->boolean('enabled');
        if ($enable && ! $user->email_verified_at) {
            throw ValidationException::withMessages(['enabled' => ['Verify your email address first, so sign-in codes reach you.']]);
        }

        $user->two_factor_enabled = $enable;
        $user->save();
        AuditLog::create(['tenant_id' => $user->tenant_id, 'user_id' => $user->id, 'event' => $enable ? 'account.two_factor_enabled' : 'account.two_factor_disabled', 'ip_address' => $request->ip()]);
        app(SecurityAlerts::class)->send($user, $enable ? SecurityAlerts::TWO_FACTOR_ON : SecurityAlerts::TWO_FACTOR_OFF, $request);

        return response()->json([
            'message' => $enable ? 'Two-factor sign-in is on. Next time you sign in, we’ll email you a code.' : 'Two-factor sign-in is off.',
            'two_factor_enabled' => $enable,
        ]);
    }

    /** Second step of signing in: the challenge from /login plus the emailed code give a session token. */
    public function verify(Request $request): JsonResponse
    {
        $request->merge(['code' => preg_replace('/\D/', '', (string) $request->input('code'))]);
        $request->validate(['challenge' => ['required', 'string'], 'code' => ['required', 'digits:6']], ['code.required' => 'Enter the 6-digit code from the email.', 'code.digits' => 'The code has 6 digits.']);

        $user = $this->twoFactor->finish($request->input('challenge'), $request->input('code'));
        if ($user->tenant && $user->tenant->status === 'suspended') {
            throw ValidationException::withMessages(['code' => ['This business workspace is suspended. Please contact support.']]);
        }
        AuditLog::create(['tenant_id' => $user->tenant_id, 'user_id' => $user->id, 'event' => 'account.login_two_factor', 'ip_address' => $request->ip()]);

        return response()->json(['token' => $user->createToken(DeviceName::from($request->userAgent()))->plainTextToken, 'user' => AuthController::payloadFor($user)]);
    }

    public function resend(Request $request): JsonResponse
    {
        $request->validate(['challenge' => ['required', 'string']]);
        try {
            $wait = $this->twoFactor->resend($request->input('challenge'));
        } catch (ValidationException $e) {
            throw $e;
        } catch (Throwable $e) {
            report($e);

            return response()->json(['message' => 'We couldn’t send the email just now. Please try again in a few minutes.'], 503);
        }
        if ($wait) {
            return response()->json(['message' => "Please wait {$wait} seconds before asking for another code.", 'retry_after' => $wait], 429);
        }

        return response()->json(['message' => 'We sent a new code.', 'retry_after' => 60]);
    }
}
