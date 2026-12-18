<?php
namespace App\Services\Tax;

use InvalidArgumentException;

final class AuthorityRegistry
{
    public function supported(): array
    {
        return ['FBR', 'SRB', 'PRA', 'KPRA', 'BRA'];
    }

    public function jurisdiction(string $authority): string
    {
        return match (strtoupper($authority)) {
            'FBR' => 'federal',
            'SRB' => 'sindh',
            'PRA' => 'punjab',
            'KPRA' => 'khyber-pakhtunkhwa',
            'BRA' => 'balochistan',
            default => throw new InvalidArgumentException('Unsupported tax authority.'),
        };
    }
}
