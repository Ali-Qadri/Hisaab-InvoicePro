<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/** Tells the account owner that a security setting changed, so they notice if it wasn't them. */
final class SecurityAlertMail extends Mailable
{
    public function __construct(
        public readonly string $name,
        public readonly string $what,      // e.g. "Your Hisaab password was changed"
        public readonly string $when,
        public readonly ?string $ip,
        public readonly string $device,
    ) {
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->what,
            replyTo: [new Address((string) config('app.support_email'), 'Hisaab Support')],
        );
    }

    public function content(): Content
    {
        $green = BrandedEmail::GREEN;
        $ink = BrandedEmail::INK;
        $muted = BrandedEmail::MUTED;
        $what = e($this->what);
        $when = e($this->when);
        $ip = e($this->ip ?? 'Unknown');
        $device = e($this->device);
        $url = e(rtrim((string) config('app.frontend_url'), '/').'/forgot-password/');
        $row = fn (string $label, string $value, bool $last = false) => '<tr><td style="padding:10px 14px;font-size:13px;color:'.$muted.';width:110px'.($last ? '' : ';border-bottom:1px solid #e3e7ed').'">'.$label.'</td><td style="padding:10px 14px;font-size:14px;color:'.$ink.';font-weight:700'.($last ? '' : ';border-bottom:1px solid #e3e7ed').'">'.$value.'</td></tr>';
        $details = $row('When', $when).$row('Device', $device).$row('IP address', $ip, true);

        $body = BrandedEmail::greeting($this->name).<<<HTML
<h1 style="margin:0 0 10px;font-size:22px;line-height:1.3;font-weight:700;color:{$ink}">{$what}</h1>
<p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:{$ink}">We’re letting you know about a security change on your Hisaab account.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:0 0 24px;background:#f7f9fb;border:1px solid #e3e7ed;border-radius:12px">
  {$details}
</table>
<p style="margin:0 0 6px;font-size:15px;line-height:1.6;color:{$ink}"><b>Was this you?</b> Then there’s nothing to do.</p>
<p style="margin:0 0 22px;font-size:15px;line-height:1.6;color:{$ink}"><b>Wasn’t you?</b> Reset your password now. That signs out every device. Then turn on two-factor sign-in in Account &amp; password.</p>
<table role="presentation" cellpadding="0" cellspacing="0" border="0">
  <tr><td style="background:{$green};border-radius:10px">
    <a href="{$url}" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none">Reset my password</a>
  </td></tr>
</table>
HTML;

        return new Content(htmlString: BrandedEmail::wrap("{$this->what} on {$this->when}. If this wasn’t you, reset your password.", $body));
    }
}
