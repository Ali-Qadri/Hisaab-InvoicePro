<?php

namespace App\Services;

use App\Models\User;

/** Verifies a user's email address with an emailed 6-digit code. */
final class EmailVerification
{
    public const RESEND_SECONDS = OneTimeCodes::RESEND_SECONDS;

    public function __construct(private readonly OneTimeCodes $codes)
    {
    }

    public function cooldown(User $user): int
    {
        return $this->codes->cooldown($user, OneTimeCodes::VERIFY_EMAIL);
    }

    public function send(User $user): void
    {
        $this->codes->send($user, OneTimeCodes::VERIFY_EMAIL);
    }

    /** Marks the email verified if the code is right; otherwise throws a validation error on `code`. */
    public function verify(User $user, string $code): void
    {
        $this->codes->check($user, OneTimeCodes::VERIFY_EMAIL, $code);
        $user->forceFill(['email_verified_at' => now()])->save();
    }
}
