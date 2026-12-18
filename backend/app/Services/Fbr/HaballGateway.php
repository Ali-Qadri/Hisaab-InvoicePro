<?php

namespace App\Services\Fbr;

/**
 * Placeholder for Haball, an FBR-licensed integrator. Not wired up: the direct PRAL
 * connection (PralDigitalInvoicingGateway) is used instead. See docs/fbr-digital-invoicing.md.
 */
final class HaballGateway implements FbrGateway
{
    public function validate(array $payload): FbrResult
    {
        return FbrResult::error('Haball integration is not configured.');
    }

    public function submit(array $payload): FbrResult
    {
        return FbrResult::error('Haball integration is not configured.');
    }
}
