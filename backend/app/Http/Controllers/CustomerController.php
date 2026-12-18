<?php

namespace App\Http\Controllers;

use App\Models\Customer;

final class CustomerController extends TenantCrudController
{
    protected function model(): string
    {
        return Customer::class;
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
            'province' => ['nullable', 'in:'.implode(',', AuthController::PROVINCES)],
            'registration_type' => ['sometimes', 'in:registered,unregistered'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
