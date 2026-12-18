<?php
namespace App\Services\Tax;

use RuntimeException;

final class SrbGateway implements TaxAuthorityGateway
{
    public function authorityCode(): string { return 'SRB'; }

    public function readiness(): array
    {
        return [
            'authority' => 'SRB',
            'mode' => 'disabled',
            'ready' => false,
            'reason' => 'Integration is intentionally disabled until Sindh Revenue Board technical specification, sandbox access and taxpayer credentials are verified.',
        ];
    }

    public function validate(array $payload, string $tenantId): array
    {
        throw new RuntimeException('SRB integration is not configured. No submission was attempted.');
    }

    public function submit(array $payload, string $tenantId, string $idempotencyKey): array
    {
        throw new RuntimeException('SRB live transmission is disabled pending official onboarding and authorization.');
    }
}
