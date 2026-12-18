<?php

namespace App\Services\Fbr;

final class FbrResult
{
    /**
     * @param  'valid'|'invalid'|'error'  $outcome  valid: FBR accepted; invalid: FBR rejected the data; error: could not get an answer
     * @param  array<int, array{item: ?string, code: ?string, message: string}>  $errors
     */
    public function __construct(
        public readonly string $outcome,
        public readonly ?string $fbrInvoiceNumber,
        public readonly array $errors,
        public readonly ?array $raw,
        public readonly ?int $httpStatus,
        public readonly ?string $dated = null,
    ) {
    }

    public function ok(): bool
    {
        return $this->outcome === 'valid';
    }

    public static function error(string $message, ?int $httpStatus = null, ?array $raw = null): self
    {
        return new self('error', null, [['item' => null, 'code' => null, 'message' => $message]], $raw, $httpStatus);
    }

    public function toArray(): array
    {
        return [
            'outcome' => $this->outcome,
            'fbr_invoice_number' => $this->fbrInvoiceNumber,
            'dated' => $this->dated,
            'errors' => $this->errors,
        ];
    }
}
