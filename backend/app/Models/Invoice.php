<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Concerns\HasUuids;
use Illuminate\Database\Eloquent\Model;

final class Invoice extends Model
{
    use HasUuids;

    public const OPEN_STATUSES = ['issued', 'partially_paid'];
    public const BILLED_STATUSES = ['issued', 'partially_paid', 'paid'];

    protected $fillable = [
        'tenant_id', 'customer_id', 'branch_id', 'invoice_number', 'currency', 'issue_date', 'due_date',
        'status', 'subtotal', 'tax_total', 'grand_total', 'amount_paid', 'notes', 'issued_at',
        'fbr_status', 'fbr_invoice_number', 'fbr_environment', 'fbr_submitted_at',
    ];

    protected $casts = [
        'issue_date' => 'date:Y-m-d',
        'due_date' => 'date:Y-m-d',
        'issued_at' => 'datetime',
        'fbr_submitted_at' => 'datetime',
        'subtotal' => 'decimal:2',
        'tax_total' => 'decimal:2',
        'grand_total' => 'decimal:2',
        'amount_paid' => 'decimal:2',
    ];

    protected $appends = ['balance_due'];

    public function items()
    {
        return $this->hasMany(InvoiceItem::class);
    }

    public function customer()
    {
        return $this->belongsTo(Customer::class);
    }

    public function payments()
    {
        return $this->hasMany(PaymentReceived::class);
    }

    public function getBalanceDueAttribute(): string
    {
        if (in_array($this->status, ['draft', 'voided'], true)) {
            return '0.00';
        }

        return number_format(max(0, (float) $this->grand_total - (float) $this->amount_paid), 2, '.', '');
    }
}
