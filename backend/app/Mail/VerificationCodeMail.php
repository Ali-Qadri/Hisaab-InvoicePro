<?php

namespace App\Mail;

use App\Services\OneTimeCodes;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;
use Illuminate\Mail\Mailable;

/** The email that carries a 6-digit code: to verify an address, reset a password or finish signing in. */
final class VerificationCodeMail extends Mailable
{
    private const COPY = [
        // [subject words, heading, intro, what to do if it wasn't you]
        OneTimeCodes::VERIFY_EMAIL => ['verification code', 'Verify your email address', 'Enter this code in Hisaab to confirm this is your email address.', 'If you didn’t create an Hisaab account, you can ignore this email.'],
        OneTimeCodes::RESET_PASSWORD => ['password reset code', 'Reset your password', 'Enter this code in Hisaab to choose a new password.', 'If you didn’t ask to reset your password, ignore this email. Your password stays the same.'],
        OneTimeCodes::LOGIN => ['sign-in code', 'Finish signing in', 'Enter this code in Hisaab to finish signing in to your account.', 'If you didn’t just try to sign in, someone may know your password. Change it now in Account & password.'],
    ];

    public function __construct(
        public readonly string $name,
        public readonly string $code,
        public readonly int $minutes,
        public readonly string $purpose = OneTimeCodes::VERIFY_EMAIL,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: "{$this->code} is your Hisaab {$this->copy()[0]}",
            replyTo: [new Address((string) config('app.support_email'), 'Hisaab Support')],
        );
    }

    public function content(): Content
    {
        [, $heading, $intro, $notYou] = $this->copy();
        $green = BrandedEmail::GREEN;
        $soft = BrandedEmail::GREEN_SOFT;
        $ink = BrandedEmail::INK;
        $muted = BrandedEmail::MUTED;
        $heading = e($heading);
        $intro = e($intro);
        $notYou = e($notYou);
        $code = e($this->code);
        $minutes = $this->minutes;

        $body = BrandedEmail::greeting($this->name).<<<HTML
<h1 style="margin:0 0 10px;font-size:22px;line-height:1.3;font-weight:700;color:{$ink}">{$heading}</h1>
<p style="margin:0 0 24px;font-size:15px;line-height:1.6;color:{$ink}">{$intro}</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px">
  <tr><td align="center" style="background:{$soft};border:1px solid #cfe5bf;border-radius:12px;padding:22px 12px">
    <div style="font-size:12px;letter-spacing:2px;text-transform:uppercase;color:{$muted};margin-bottom:8px">Your code</div>
    <div style="font-family:'Courier New',Courier,monospace;font-size:38px;line-height:1.1;font-weight:700;letter-spacing:10px;color:{$green};padding-left:10px">{$code}</div>
    <div style="font-size:13px;color:{$muted};margin-top:10px">Expires in {$minutes} minutes</div>
  </td></tr>
</table>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 8px">
  <tr><td style="border-left:3px solid {$green};padding:4px 0 4px 14px;font-size:13px;line-height:1.6;color:{$muted}">
    <b style="color:{$ink}">Keep this code private.</b> Hisaab staff will never ask you for it.<br>{$notYou}
  </td></tr>
</table>
HTML;

        return new Content(htmlString: BrandedEmail::wrap("Your code is {$this->code}. It expires in {$minutes} minutes.", $body));
    }

    private function copy(): array
    {
        return self::COPY[$this->purpose] ?? self::COPY[OneTimeCodes::VERIFY_EMAIL];
    }
}
