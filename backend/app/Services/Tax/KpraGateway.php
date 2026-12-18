<?php
namespace App\Services\Tax;

use RuntimeException;

final class KpraGateway implements TaxAuthorityGateway
{
    public function authorityCode(): string { return 'KPRA'; }

    public function readiness(): array
    {
        return [
            'authority' => 'KPRA',
            'mode' => 'disabled',
            'ready' => false,
            'reason' => 'Integration is intentionally disabled until Khyber Pakhtunkhwa Revenue Authority technical specification, sandbox access and taxpayer credentials are verified.',
        ];
    }

    public function validate(array $payload, string $tenantId): array
    {
        throw new RuntimeException('KPRA integration is not configured. No submission was attempted.');
    }

    public function submit(array $payload, string $tenantId, string $idempotencyKey): array
    {
        throw new RuntimeException('KPRA live transmission is disabled pending official onboarding and authorization.');
    }
}
