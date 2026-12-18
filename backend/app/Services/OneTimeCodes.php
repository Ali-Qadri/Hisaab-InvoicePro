<?php

namespace App\Services;

use App\Mail\VerificationCodeMail;
use App\Models\User;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Mail;
use Illuminate\Validation\ValidationException;

/**
 * Emailed 6-digit codes. Each user has at most one live code per purpose; only a keyed
 * hash is stored, codes expire, and a code is spent after use or after too many wrong guesses.
 */
final class OneTimeCodes
{
    public const VERIFY_EMAIL = 'verify_email';
    public const RESET_PASSWORD = 'reset_password';
    public const LOGIN = 'login';

    public const MINUTES = 15;          // how long a code stays valid
    public const RESEND_SECONDS = 60;   // wait between sends
    public const MAX_ATTEMPTS = 5;      // wrong guesses before a new code is needed

    /** Seconds until another code for this purpose may be sent; 0 when one can go now. */
    public function cooldown(User $user, string $purpose): int
    {
        $sent = DB::table('one_time_codes')->where('user_id', $user->id)->where('purpose', $purpose)->value('created_at');
        if (! $sent) {
            return 0;
        }

        return max(0, self::RESEND_SECONDS - (int) Carbon::parse($sent)->diffInSeconds(now(), true));
    }

    /** Creates a new code for this purpose, replacing any earlier one, and emails it. Throws if the mail server refuses it. */
    public function send(User $user, string $purpose): void
    {
        $code = str_pad((string) random_int(0, 999999), 6, '0', STR_PAD_LEFT);

        DB::table('one_time_codes')->updateOrInsert(
            ['user_id' => $user->id, 'purpose' => $purpose],
            ['code_hash' => $this->hash($code), 'expires_at' => now()->addMinutes(self::MINUTES), 'attempts' => 0, 'created_at' => now(), 'updated_at' => now()],
        );

        Mail::to($user->email, $user->name)->send(new VerificationCodeMail($user->name, $code, self::MINUTES, $purpose));
    }

    /** Spends the code if it is right; otherwise throws a validation error on `$field`. */
    public function check(User $user, string $purpose, string $code, string $field = 'code'): void
    {
        $fail = fn (string $msg) => throw ValidationException::withMessages([$field => [$msg]]);
        $query = fn () => DB::table('one_time_codes')->where('user_id', $user->id)->where('purpose', $purpose);
        $row = $query()->first();

        if (! $row) {
            $fail('Request a new code, then enter it here.');
        }
        if (Carbon::parse($row->expires_at)->isPast()) {
            $fail('This code has expired. Request a new one.');
        }
        if ($row->attempts >= self::MAX_ATTEMPTS) {
            $fail('Too many wrong codes. Request a new one.');
        }
        if (! hash_equals($row->code_hash, $this->hash($code))) {
            $query()->increment('attempts');
            $left = self::MAX_ATTEMPTS - $row->attempts - 1;
            $fail($left > 0 ? "That code isn’t right. {$left} ".($left === 1 ? 'try' : 'tries').' left.' : 'Too many wrong codes. Request a new one.');
        }

        $query()->delete();
    }

    private function hash(string $code): string
    {
        return hash_hmac('sha256', $code, (string) config('app.key'));
    }
}
