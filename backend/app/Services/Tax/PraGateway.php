<?php
namespace App\Services\Tax;

use RuntimeException;

final class PraGateway implements TaxAuthorityGateway
{
    public function authorityCode(): string { return 'PRA'; }

    public function readiness(): array
    {
        return [
            'authority' => 'PRA',
            'mode' => 'disabled',
            'ready' => false,
            'reason' => 'Integration is intentionally disabled until Punjab Revenue Authority technical specification, sandbox access and taxpayer credentials are verified.',
        ];
    }

    public function validate(array $payload, string $tenantId): array
    {
        throw new RuntimeException('PRA integration is not configured. No submission was attempted.');
    }

    public function submit(array $payload, string $tenantId, string $idempotencyKey): array
    {
        throw new RuntimeException('PRA live transmission is disabled pending official onboarding and authorization.');
    }
}
