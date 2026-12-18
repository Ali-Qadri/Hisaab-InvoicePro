<?php

namespace App\Mail;

use Illuminate\Mail\Mailable;
use Illuminate\Mail\Mailables\Address;
use Illuminate\Mail\Mailables\Content;
use Illuminate\Mail\Mailables\Envelope;

/**
 * Account emails about the workspace itself: signup received, approved, suspended, reactivated,
 * deleted, and free-text messages from the Hisaab team. Use the named constructors.
 */
final class AccountNoticeMail extends Mailable
{
    /**
     * @param  string[]  $paragraphs  Plain text; escaped when rendered.
     * @param  array{0:string,1:string}|null  $button  [label, url]
     * @param  array{0:string,1:string}|null  $note  [label, text] shown in a highlighted box, e.g. the admin's reason.
     */
    private function __construct(
        public readonly string $subjectLine,
        public readonly string $name,
        public readonly string $heading,
        public readonly array $paragraphs,
        public readonly ?array $button = null,
        public readonly ?array $note = null,
        public readonly string $tone = 'neutral', // neutral | good | bad
    ) {
    }

    private static function app(string $path = ''): string
    {
        return rtrim((string) config('app.frontend_url'), '/').$path;
    }

    public static function received(string $name, string $business): self
    {
        return new self(
            'We’ve received your Hisaab signup', $name, 'Thanks for signing up',
            [
                "We’ve received the signup for {$business}. Our team reviews every new business before it can start issuing invoices, to keep Hisaab safe for everyone.",
                'We usually finish within one working day and will email you as soon as your account is approved. Meanwhile, please verify your email address with the code we sent you.',
            ],
        );
    }

    public static function approved(string $name, string $business): self
    {
        return new self(
            'Your Hisaab account is approved', $name, 'Your account is approved',
            [
                "Good news: {$business} is approved and every Hisaab feature is now open to you.",
                'Start by completing your business profile, then add your customers and products and issue your first invoice.',
            ],
            ['Open Hisaab', self::app('/login/')], null, 'good',
        );
    }

    public static function suspended(string $name, string $business, ?string $reason, bool $wasPending): self
    {
        return $wasPending
            ? new self(
                'Your Hisaab signup was not approved', $name, 'Your signup was not approved',
                ["We’ve reviewed the signup for {$business} and can’t approve it at this time.", 'If you think this is a mistake or can share more details about your business, reply to this email and we’ll take another look.'],
                null, $reason ? ['Reason', $reason] : null, 'bad',
            )
            : new self(
                'Your Hisaab account has been suspended', $name, 'Your account has been suspended',
                ["Access to {$business} on Hisaab has been paused. You and your team can’t sign in until it is reactivated. Your data is kept safe in the meantime.", 'If you have questions or want to resolve this, reply to this email.'],
                null, $reason ? ['Reason', $reason] : null, 'bad',
            );
    }

    public static function reactivated(string $name, string $business): self
    {
        return new self(
            'Your Hisaab account is active again', $name, 'Your account is active again',
            ["{$business} has been reactivated. You and your team can sign in and use Hisaab as before."],
            ['Sign in', self::app('/login/')], null, 'good',
        );
    }

    public static function deleted(string $name, string $business, ?string $reason): self
    {
        return new self(
            'Your Hisaab account has been deleted', $name, 'Your account has been deleted',
            ["The Hisaab account for {$business} and all of its data have been permanently deleted. You can no longer sign in with this email.", 'If you didn’t expect this, reply to this email.'],
            null, $reason ? ['Reason', $reason] : null, 'bad',
        );
    }

    public static function message(string $name, string $subject, string $body): self
    {
        $paragraphs = array_values(array_filter(array_map('trim', preg_split('/\R{2,}/', trim($body))), 'strlen'));

        return new self($subject, $name, $subject, $paragraphs);
    }

    /** To platform admins: a new business is waiting for approval. */
    public static function newSignup(string $adminName, string $business, string $owner, string $email, ?string $phone, ?string $province, string $adminUrl): self
    {
        $details = "{$business}\nOwner: {$owner}\nEmail: {$email}".($phone ? "\nPhone: {$phone}" : '').($province ? "\nProvince: {$province}" : '');

        return new self(
            "New signup waiting for approval: {$business}", $adminName, 'A new business is waiting for approval',
            ['Review the details and approve or decline the account in the admin panel.'],
            ['Review signup', $adminUrl], ['Business', $details],
        );
    }

    public function envelope(): Envelope
    {
        return new Envelope(
            subject: $this->subjectLine,
            replyTo: [new Address((string) config('app.support_email'), 'Hisaab Support')],
        );
    }

    public function content(): Content
    {
        $ink = BrandedEmail::INK;
        $muted = BrandedEmail::MUTED;
        $green = BrandedEmail::GREEN;
        [$accent, $noteBg, $noteLine] = match ($this->tone) {
            'good' => [$green, BrandedEmail::GREEN_SOFT, '#cfe5bf'],
            'bad' => ['#b42318', '#fdf0ee', '#f4cfca'],
            default => [BrandedEmail::NAVY, '#f3f6fa', '#e3e7ed'],
        };

        $html = BrandedEmail::greeting($this->name);
        $html .= '<h1 style="margin:0 0 14px;font-size:22px;line-height:1.3;font-weight:700;color:'.$ink.'"><span style="display:inline-block;width:10px;height:10px;border-radius:50%;background:'.$accent.';margin-right:10px;vertical-align:middle"></span>'.e($this->heading).'</h1>';
        foreach ($this->paragraphs as $p) {
            $html .= '<p style="margin:0 0 16px;font-size:15px;line-height:1.65;color:'.$ink.'">'.nl2br(e($p)).'</p>';
        }
        if ($this->note) {
            $html .= '<table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="margin:4px 0 22px"><tr><td style="background:'.$noteBg.';border:1px solid '.$noteLine.';border-radius:12px;padding:16px 18px">'
                .'<div style="font-size:12px;letter-spacing:1.5px;text-transform:uppercase;color:'.$muted.';margin-bottom:6px">'.e($this->note[0]).'</div>'
                .'<div style="font-size:15px;line-height:1.6;color:'.$ink.'">'.nl2br(e($this->note[1])).'</div></td></tr></table>';
        }
        if ($this->button) {
            $html .= '<table role="presentation" cellpadding="0" cellspacing="0" border="0" style="margin:6px 0 4px"><tr><td style="background:'.$green.';border-radius:10px">'
                .'<a href="'.e($this->button[1]).'" style="display:inline-block;padding:13px 24px;font-size:15px;font-weight:700;color:#ffffff;text-decoration:none">'.e($this->button[0]).'</a></td></tr></table>';
        }

        $preheader = $this->paragraphs[0] ?? $this->heading;

        return new Content(htmlString: BrandedEmail::wrap(mb_strimwidth($preheader, 0, 140, '…'), $html));
    }
}
