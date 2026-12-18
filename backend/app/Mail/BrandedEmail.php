<?php

namespace App\Mail;

/**
 * The shared Hisaab email frame: navy header with the logo, a white card for the message,
 * and a footer with support contacts. Built from tables and inline styles because email apps
 * (Gmail, Outlook) ignore most CSS.
 */
final class BrandedEmail
{
    // Brand colours from the website (frontend/app/site/tokens.css), as hex for email apps.
    public const NAVY = '#00183c';
    public const GREEN = '#1f6a08';
    public const GREEN_SOFT = '#e9f4e1';
    public const INK = '#1d1614';
    public const MUTED = '#615955';
    private const PAGE = '#eef1f5';
    private const LINE = '#e3e7ed';

    /**
     * @param  string  $preheader  Short preview line shown next to the subject in the inbox (plain text).
     * @param  string  $bodyHtml  The message itself, already escaped.
     */
    public static function wrap(string $preheader, string $bodyHtml): string
    {
        $site = rtrim((string) config('app.frontend_url'), '/');
        $siteLabel = e(preg_replace('#^https?://#', '', $site));
        $logo = e($site.'/brand/email-logo.png');
        $support = e((string) config('app.support_email'));
        $preheader = e($preheader);
        $year = date('Y');
        $navy = self::NAVY;
        $green = self::GREEN;
        $ink = self::INK;
        $muted = self::MUTED;
        $page = self::PAGE;
        $line = self::LINE;
        $siteUrl = e($site);

        return <<<HTML
<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="color-scheme" content="light">
  <meta name="supported-color-schemes" content="light">
  <title>Hisaab</title>
</head>
<body style="margin:0;padding:0;background:{$page};-webkit-text-size-adjust:100%">
  <div style="display:none;max-height:0;overflow:hidden;opacity:0;mso-hide:all">{$preheader}&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;&#8199;&#847;</div>
  <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="background:{$page}">
    <tr><td align="center" style="padding:32px 16px">
      <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width:560px">

        <tr><td style="background:{$navy};border-radius:14px 14px 0 0;padding:26px 32px" align="left">
          <a href="{$siteUrl}" style="text-decoration:none"><img src="{$logo}" width="160" alt="Hisaab" style="display:block;border:0;width:160px;height:auto;color:#ffffff;font:700 22px Arial,Helvetica,sans-serif"></a>
        </td></tr>

        <tr><td style="background:#ffffff;padding:36px 32px 32px;font-family:Arial,Helvetica,sans-serif;color:{$ink};border-left:1px solid {$line};border-right:1px solid {$line}">
          {$bodyHtml}
        </td></tr>

        <tr><td style="background:#ffffff;border:1px solid {$line};border-top:0;border-radius:0 0 14px 14px;padding:0 32px 28px;font-family:Arial,Helvetica,sans-serif">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="border-top:1px solid {$line}">
            <tr><td style="padding-top:20px;font-size:14px;line-height:1.6;color:{$ink}">
              <b>Need help?</b> Write to us at <a href="mailto:{$support}" style="color:{$green};font-weight:700;text-decoration:none">{$support}</a>
              or visit <a href="{$siteUrl}" style="color:{$green};font-weight:700;text-decoration:none">{$siteLabel}</a>.
            </td></tr>
          </table>
        </td></tr>

        <tr><td align="center" style="padding:22px 24px 0;font-family:Arial,Helvetica,sans-serif;font-size:12px;line-height:1.6;color:{$muted}">
          Hisaab Pakistan &middot; Sales tax invoicing and FBR Digital Invoicing<br>
          &copy; {$year} Hisaab Labs. This is an automated message about your account.
        </td></tr>

      </table>
    </td></tr>
  </table>
</body>
</html>
HTML;
    }

    /** The greeting every email opens with. */
    public static function greeting(string $name): string
    {
        $first = e(trim(explode(' ', trim($name))[0] ?? '') ?: 'there');

        return '<p style="margin:0 0 18px;font-size:17px;line-height:1.5;color:'.self::INK.'">Assalam-o-Alaikum '.$first.',</p>';
    }
}
