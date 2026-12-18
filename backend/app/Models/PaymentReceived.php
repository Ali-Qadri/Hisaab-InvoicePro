<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

final class PaymentReceived extends Model
{
    use HasUuids;

    protected $table = 'payments_received';

    protected $fillable = [
        'tenant_id', 'invoice_id', 'receipt_number', 'payment_date', 'amount',
        'method', 'reference', 'notes', 'recorded_by', 'status',
    ];

    protected $casts = [
        'payment_date' => 'date:Y-m-d',
        'amount' => 'decimal:2',
    ];

    public function invoice()
    {
        return $this->belongsTo(Invoice::class);
    }
}
