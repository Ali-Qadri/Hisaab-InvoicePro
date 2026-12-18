<?php
namespace App\Services\Tax;

use RuntimeException;

final class BraGateway implements TaxAuthorityGateway
{
    public function authorityCode(): string { return 'BRA'; }

    public function readiness(): array
    {
        return [
            'authority' => 'BRA',
            'mode' => 'disabled',
            'ready' => false,
            'reason' => 'Integration is intentionally disabled until Balochistan Revenue Authority technical specification, sandbox access and taxpayer credentials are verified.',
        ];
    }

    public function validate(array $payload, string $tenantId): array
    {
        throw new RuntimeException('BRA integration is not configured. No submission was attempted.');
    }

    public function submit(array $payload, string $tenantId, string $idempotencyKey): array
    {
        throw new RuntimeException('BRA live transmission is disabled pending official onboarding and authorization.');
    }
}
