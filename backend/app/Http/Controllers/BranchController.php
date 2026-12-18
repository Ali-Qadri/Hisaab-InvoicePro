<?php

namespace App\Http\Controllers;

use App\Models\Branch;

final class BranchController extends TenantCrudController
{
    protected function model(): string
    {
        return Branch::class;
    }

    protected function searchable(): array
    {
        return ['name', 'branch_code', 'city'];
    }

    protected function rules(bool $creating): array
    {
        return [
            'name' => [$creating ? 'required' : 'sometimes', 'string', 'max:190'],
            'branch_code' => ['nullable', 'string', 'max:40'],
            'address' => ['nullable', 'string', 'max:500'],
            'city' => ['nullable', 'string', 'max:100'],
            'phone' => $this->phoneRule(),
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
