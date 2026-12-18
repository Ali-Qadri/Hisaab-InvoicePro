<?php

namespace App\Http\Controllers;

use App\Models\Product;

final class ProductController extends TenantCrudController
{
    protected function model(): string
    {
        return Product::class;
    }

    protected function searchable(): array
    {
        return ['name', 'sku', 'hs_code'];
    }

    protected function rules(bool $creating): array
    {
        $req = $creating ? 'required' : 'sometimes';

        return [
            'name' => [$req, 'string', 'max:190'],
            'sku' => ['nullable', 'string', 'max:80'],
            'hs_code' => ['nullable', 'string', 'max:30'],
            'uom' => [$req, 'string', 'max:30'],
            'sale_type' => ['nullable', 'in:goods,services'],
            'fbr_sale_type' => ['nullable', 'in:'.implode(',', array_keys(\App\Services\Fbr\FbrCatalog::SALE_TYPES))],
            'description' => ['nullable', 'string', 'max:1000'],
            'unit_price' => [$req, 'numeric', 'gte:0', 'max:999999999'],
            'tax_rate' => [$req, 'numeric', 'gte:0', 'lte:100'],
            'is_active' => ['sometimes', 'boolean'],
        ];
    }
}
