<?php

namespace App\Services;

use App\Models\User;
use Illuminate\Contracts\Encryption\DecryptException;
use Illuminate\Support\Facades\Crypt;
use Illuminate\Validation\ValidationException;

/**
 * The second step of signing in for users with two-factor sign-in on. After the password is
 * checked, the client gets a short-lived encrypted "challenge" naming the user, and an emailed
 * code. Both are needed to get a session token. No server-side state beyond the code itself.
 */
final class TwoFactorLogin
{
    public function __construct(private readonly OneTimeCodes $codes)
    {
    }

    /** Emails a sign-in code (unless one went out in the last minute) and returns the challenge. */
    public function start(User $user): string
    {
        if ($this->codes->cooldown($user, OneTimeCodes::LOGIN) === 0) {
            $this->codes->send($user, OneTimeCodes::LOGIN);
        }

        return $this->challengeFor($user);
    }

    /** Resends the code for a challenge. Returns seconds to wait (0 if sent). */
    public function resend(string $challenge): int
    {
        $user = $this->userFor($challenge);
        if ($wait = $this->codes->cooldown($user, OneTimeCodes::LOGIN)) {
            return $wait;
        }
        $this->codes->send($user, OneTimeCodes::LOGIN);

        return 0;
    }

    /** Checks the code and returns the user it signs in. */
    public function finish(string $challenge, string $code): User
    {
        $user = $this->userFor($challenge);
        $this->codes->check($user, OneTimeCodes::LOGIN, $code);

        return $user;
    }

    public function userFor(string $challenge): User
    {
        try {
            $data = json_decode(Crypt::decryptString($challenge), true, 4, JSON_THROW_ON_ERROR);
        } catch (DecryptException|\JsonException) {
            $data = null;
        }
        $user = is_array($data) && ($data['exp'] ?? 0) > now()->timestamp ? User::with('tenant')->find($data['uid'] ?? null) : null;
        if (! $user || ! $user->is_active || ! $user->two_factor_enabled) {
            throw ValidationException::withMessages(['code' => ['This sign-in has expired. Enter your email and password again.']]);
        }

        return $user;
    }

    private function challengeFor(User $user): string
    {
        return Crypt::encryptString(json_encode(['uid' => $user->id, 'exp' => now()->addMinutes(OneTimeCodes::MINUTES)->timestamp]));
    }

    /** a***@gmail.com, so the screen can say where the code went without revealing the address. */
    public static function maskEmail(string $email): string
    {
        [$local, $domain] = array_pad(explode('@', $email, 2), 2, '');

        return mb_substr($local, 0, 1).str_repeat('•', max(2, min(6, mb_strlen($local) - 1))).'@'.$domain;
    }
}
