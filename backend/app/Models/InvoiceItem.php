<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

final class InvoiceItem extends Model
{
    use HasUuids;

    protected $fillable = [
        'product_id', 'description', 'quantity', 'unit_price', 'tax_rate',
        'line_subtotal', 'tax_amount', 'line_total', 'hs_code', 'uom', 'fbr_sale_type',
    ];

    protected $casts = [
        'quantity' => 'decimal:4',
        'unit_price' => 'decimal:4',
        'tax_rate' => 'decimal:4',
        'line_subtotal' => 'decimal:2',
        'tax_amount' => 'decimal:2',
        'line_total' => 'decimal:2',
    ];
}
