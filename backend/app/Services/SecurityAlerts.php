<?php

namespace App\Services;

use App\Mail\SecurityAlertMail;
use App\Models\User;
use App\Support\DeviceName;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Mail;
use Throwable;

/** Emails the account owner when a security setting changes. Never blocks the change itself. */
final class SecurityAlerts
{
    public const PASSWORD_CHANGED = 'Your Hisaab password was changed';
    public const PASSWORD_RESET = 'Your Hisaab password was reset';
    public const TWO_FACTOR_ON = 'Two-factor sign-in was turned on for your Hisaab account';
    public const TWO_FACTOR_OFF = 'Two-factor sign-in was turned off for your Hisaab account';

    public function send(User $user, string $what, Request $request): void
    {
        try {
            Mail::to($user->email, $user->name)->send(new SecurityAlertMail(
                $user->name,
                $what,
                now()->timezone('Asia/Karachi')->format('j M Y, g:i a').' (Pakistan time)',
                $request->ip(),
                DeviceName::from($request->userAgent()),
            ));
        } catch (Throwable $e) {
            report($e);
        }
    }
}
