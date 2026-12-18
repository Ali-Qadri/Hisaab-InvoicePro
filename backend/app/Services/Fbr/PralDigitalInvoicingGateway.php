<?php

namespace App\Services\Fbr;

use Illuminate\Http\Client\ConnectionException;
use Illuminate\Support\Facades\Http;

/**
 * Direct connection to FBR's Digital Invoicing API on PRAL's gateway (spec v1.12).
 * Auth: "Authorization: Bearer <security token>"; PRAL issues the token per seller NTN (valid 5 years).
 * Sandbox uses the same paths with an "_sb" suffix.
 */
final class PralDigitalInvoicingGateway implements FbrGateway
{
    public function __construct(private string $token, private string $environment)
    {
    }

    public function validate(array $payload): FbrResult
    {
        return $this->send('validateinvoicedata', $payload, requireNumber: false);
    }

    public function submit(array $payload): FbrResult
    {
        return $this->send('postinvoicedata', $payload, requireNumber: true);
    }

    /** Reference lists (spec section 5), e.g. "pdi/v1/provinces", "pdi/v1/uom". */
    public function reference(string $path, array $query = []): array
    {
        $res = $this->client()->get(rtrim(config('fbr.base_url'), '/').'/'.$path, $query);
        $res->throw();

        return (array) $res->json();
    }

    private function send(string $method, array $payload, bool $requireNumber): FbrResult
    {
        $url = rtrim(config('fbr.base_url'), '/').'/di_data/v1/di/'.$method.($this->environment === 'sandbox' ? '_sb' : '');

        try {
            $res = $this->client()->post($url, $payload);
        } catch (ConnectionException $e) {
            return FbrResult::error('Could not reach FBR. Check the internet connection and try again.');
        }

        $body = $res->json();
        if ($res->status() === 401) {
            return FbrResult::error('FBR rejected the security token (401). Check the token in Business profile → FBR Digital Invoicing.', 401, is_array($body) ? $body : null);
        }
        if (! $res->successful() || ! is_array($body)) {
            return FbrResult::error('FBR returned an error (HTTP '.$res->status().'). Try again later; if it continues, contact PRAL support.', $res->status(), is_array($body) ? $body : null);
        }

        return $this->interpret($body, $res->status(), $requireNumber);
    }

    /**
     * A response can say statusCode "00" at header level while an item is "01" (spec 4.1.5),
     * so the invoice is only valid when the header and every item are "00".
     */
    public function interpret(array $body, int $httpStatus, bool $requireNumber): FbrResult
    {
        $vr = $body['validationResponse'] ?? [];
        $errors = [];

        if (($vr['statusCode'] ?? null) !== '00') {
            $errors[] = ['item' => null, 'code' => $vr['errorCode'] ?? null, 'message' => $vr['error'] ?: 'FBR marked the invoice invalid.'];
        }
        foreach ((array) ($vr['invoiceStatuses'] ?? []) as $st) {
            if (($st['statusCode'] ?? '00') !== '00') {
                $errors[] = ['item' => isset($st['itemSNo']) ? (string) $st['itemSNo'] : null, 'code' => $st['errorCode'] ?? null, 'message' => $st['error'] ?: 'Invalid line.'];
            }
        }

        $number = $body['invoiceNumber'] ?? null;
        if (! $errors && $requireNumber && ! $number) {
            $errors[] = ['item' => null, 'code' => null, 'message' => 'FBR did not return an invoice number.'];
        }

        return new FbrResult($errors ? 'invalid' : 'valid', $errors ? null : $number, $errors, $body, $httpStatus, $body['dated'] ?? null);
    }

    private function client()
    {
        return Http::withToken($this->token)->acceptJson()->asJson()->timeout(config('fbr.timeout'));
    }
}
