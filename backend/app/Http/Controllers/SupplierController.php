<?php

namespace App\Http\Controllers;

use App\Models\Supplier;

final class SupplierController extends TenantCrudController
{
    protected function model(): string
    {
        return Supplier::class;
    }

    protected function searchable(): array
    {
        return ['name', 'ntn', 'email', 'phone', 'city'];
    }

    protected function rules(bool $creating): array
    {
        return [
            'name' => [$creating ? 'required' : 'sometimes', 'string', 'max:190'],
            'ntn' => $this->ntnRule(),
            'strn' => $this->strnRule(),
            'email' => ['nullable', 'email', 'max:190'],
            'phone' => $this->phoneRule(),
            'address' => ['nullable', 'string', 'max:500'],
            'city' => ['nullable', 'string', 'max:100'],
            'country' => ['nullable', 'string', 'size:2'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
