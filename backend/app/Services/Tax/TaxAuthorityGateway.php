<?php
namespace App\Services\Tax;

interface TaxAuthorityGateway
{
    public function authorityCode(): string;
    public function readiness(): array;
    public function validate(array $payload, string $tenantId): array;
    public function submit(array $payload, string $tenantId, string $idempotencyKey): array;
}
