<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\User;
use App\Services\OneTimeCodes;
use App\Services\SecurityAlerts;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;
use App\Support\PasswordRules;
use Illuminate\Validation\ValidationException;
use Throwable;

/** "Forgot password": an emailed code lets the owner of the address choose a new password. */
final class PasswordResetController extends Controller
{
    public function __construct(private readonly OneTimeCodes $codes)
    {
    }

    /**
     * Sends a reset code. The answer is the same whether or not the address has an account,
     * so this can't be used to find out who uses Hisaab.
     */
    public function forgot(Request $request): JsonResponse
    {
        $request->merge(['email' => Str::lower(trim((string) $request->input('email')))]);
        $request->validate(['email' => ['required', 'email']]);

        $user = User::where('email', $request->input('email'))->first();
        if ($user && $user->is_active && $this->codes->cooldown($user, OneTimeCodes::RESET_PASSWORD) === 0) {
            try {
                $this->codes->send($user, OneTimeCodes::RESET_PASSWORD);
                AuditLog::create(['tenant_id' => $user->tenant_id, 'user_id' => $user->id, 'event' => 'account.password_reset_requested', 'ip_address' => $request->ip()]);
            } catch (Throwable $e) {
                report($e);

                return response()->json(['message' => 'We couldn’t send the email just now. Please try again in a few minutes.'], 503);
            }
        }

        return response()->json([
            'message' => 'If an account uses this email, we’ve sent it a 6-digit code. It expires in '.OneTimeCodes::MINUTES.' minutes.',
            'retry_after' => OneTimeCodes::RESEND_SECONDS,
        ]);
    }

    /** Sets a new password with the emailed code, and signs the account out everywhere. */
    public function reset(Request $request): JsonResponse
    {
        $request->merge([
            'email' => Str::lower(trim((string) $request->input('email'))),
            'code' => preg_replace('/\D/', '', (string) $request->input('code')),
        ]);
        $request->validate([
            'email' => ['required', 'email'],
            'code' => ['required', 'digits:6'],
            'password' => ['required', 'string', 'confirmed', PasswordRules::rule()],
        ], ['code.required' => 'Enter the 6-digit code from the email.', 'code.digits' => 'The code has 6 digits.', ...PasswordRules::messages()]);

        $user = User::where('email', $request->input('email'))->first();
        if (! $user || ! $user->is_active) {
            throw ValidationException::withMessages(['code' => ['That code isn’t right. Check the email address and code.']]);
        }
        $this->codes->check($user, OneTimeCodes::RESET_PASSWORD, $request->input('code'));

        $user->password = $request->input('password'); // hashed by the model cast
        // The code proves they control the inbox, so the address is verified too.
        $user->email_verified_at ??= now();
        $user->save();
        $user->tokens()->delete();
        AuditLog::create(['tenant_id' => $user->tenant_id, 'user_id' => $user->id, 'event' => 'account.password_reset', 'ip_address' => $request->ip()]);
        app(SecurityAlerts::class)->send($user, SecurityAlerts::PASSWORD_RESET, $request);

        return response()->json(['message' => 'Password changed. Log in with your new password. Any other devices have been signed out.']);
    }

    /** Signed in but forgot the current password: email a code to the account's own address. */
    public function sendOwnCode(Request $request): JsonResponse
    {
        /** @var User $user */
        $user = $request->user();
        if ($wait = $this->codes->cooldown($user, OneTimeCodes::RESET_PASSWORD)) {
            return response()->json(['message' => "Please wait {$wait} seconds before asking for another code.", 'retry_after' => $wait], 429);
        }
        try {
            $this->codes->send($user, OneTimeCodes::RESET_PASSWORD);
        } catch (Throwable $e) {
            report($e);

            return response()->json(['message' => 'We couldn’t send the email just now. Please try again in a few minutes.'], 503);
        }

        return response()->json(['message' => "We sent a 6-digit code to {$user->email}.", 'retry_after' => OneTimeCodes::RESEND_SECONDS]);
    }
}
