<?php

namespace App\Support;

use Illuminate\Validation\Rules\Password;

/** The one definition of a strong enough password, for signup, change and reset. */
final class PasswordRules
{
    public static function rule(): Password
    {
        $rule = Password::min(10)->mixedCase()->numbers()->symbols();

        // Reject passwords seen in known data breaches (Have I Been Pwned). Only the first 5
        // characters of the password's SHA-1 hash leave the server, never the password. If the
        // service can't be reached the check is skipped rather than blocking sign-ups.
        return config('auth.check_breached_passwords', true) ? $rule->uncompromised() : $rule;
    }

    public static function messages(string $field = 'password'): array
    {
        return [
            "{$field}.uncompromised" => 'This password has appeared in a known data leak, so attackers try it first. Choose a different one.',
        ];
    }
}
