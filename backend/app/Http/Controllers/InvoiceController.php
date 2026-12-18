<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Customer;
use App\Models\Invoice;
use App\Models\PaymentReceived;
use App\Models\Product;
use App\Models\Tenant;
use App\Services\Fbr\FbrCatalog;
use App\Services\Fbr\FbrService;
use App\Services\InvoiceCalculator;
use App\Services\InvoiceNumberService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Invoice lifecycle: draft → issued → partially_paid → paid, or draft/issued → voided.
 * Drafts are editable and deletable. Issued invoices are immutable; they receive their
 * legal number only when issued.
 */
final class InvoiceController extends Controller
{
    public const PAYMENT_METHODS = ['cash', 'bank_transfer', 'cheque', 'card', 'raast', 'jazzcash', 'easypaisa', 'other'];

    public function __construct(private InvoiceCalculator $calc, private InvoiceNumberService $numbers, private FbrService $fbr)
    {
    }

    private function scoped(Request $request)
    {
        return Invoice::query()->where('tenant_id', $request->attributes->get('tenant_id'));
    }

    public function index(Request $request): JsonResponse
    {
        $q = $this->scoped($request)->with('customer:id,name');

        if ($status = $request->query('status')) {
            if ($status === 'unpaid') {
                $q->whereIn('status', Invoice::OPEN_STATUSES);
            } elseif ($status === 'overdue') {
                $q->whereIn('status', Invoice::OPEN_STATUSES)->whereDate('due_date', '<', Carbon::today());
            } else {
                $q->where('status', $status);
            }
        }
        if ($customer = $request->query('customer_id')) {
            $q->where('customer_id', $customer);
        }
        if ($search = trim((string) $request->query('search', ''))) {
            $q->where(function ($w) use ($search) {
                $w->where('invoice_number', 'like', "%{$search}%")
                    ->orWhereHas('customer', fn ($c) => $c->where('name', 'like', "%{$search}%"));
            });
        }
        $perPage = min(100, max(1, (int) $request->query('per_page', 25)));

        return response()->json($q->orderByDesc('issue_date')->orderByDesc('created_at')->paginate($perPage));
    }

    public function show(Request $request, string $id): JsonResponse
    {
        $invoice = $this->scoped($request)
            ->with(['items', 'customer', 'payments' => fn ($p) => $p->orderBy('payment_date')])
            ->findOrFail($id);

        $tenant = Tenant::findOrFail($invoice->tenant_id);
        $active = $this->fbr->active($tenant);

        return response()->json([...$invoice->toArray(), 'fbr' => [
            'active' => $active,
            'environment' => $tenant->fbr_environment,
            'problems' => $active && $invoice->fbr_status !== 'submitted' && $invoice->status !== 'voided'
                ? $this->fbr->problems($invoice, $tenant) : [],
        ]]);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $this->validated($request);
        $tenant = $request->attributes->get('tenant_id');

        $invoice = DB::transaction(function () use ($data, $tenant, $request) {
            $invoice = Invoice::create([
                'tenant_id' => $tenant,
                'customer_id' => $data['customer_id'],
                'currency' => 'PKR',
                'issue_date' => $data['issue_date'],
                'due_date' => $data['due_date'] ?? null,
                'notes' => $data['notes'] ?? null,
                'status' => 'draft',
                ...$this->calc->totals($data['items']),
            ]);
            $this->writeItems($invoice, $data['items']);
            AuditLog::record($request, 'invoice.created', $invoice);

            return $invoice;
        });

        if ($request->boolean('issue')) {
            $issued = $this->issue($request, $invoice->id);
            if ($issued->status() !== 200) {
                // Keep the saved draft rather than failing the whole request, so retrying does not duplicate it.
                return response()->json([...$invoice->fresh(['items', 'customer'])->toArray(), 'issue_error' => $issued->getData(true)['message'] ?? 'Could not issue.'], 201);
            }

            return $issued;
        }

        return response()->json($invoice->fresh(['items', 'customer']), 201);
    }

    public function update(Request $request, string $id): JsonResponse
    {
        $invoice = $this->scoped($request)->findOrFail($id);
        abort_unless($invoice->status === 'draft', 422, 'Only draft invoices can be edited. Issued invoices are final.');
        $data = $this->validated($request);

        DB::transaction(function () use ($invoice, $data, $request) {
            $invoice->update([
                'customer_id' => $data['customer_id'],
                'issue_date' => $data['issue_date'],
                'due_date' => $data['due_date'] ?? null,
                'notes' => $data['notes'] ?? null,
                ...$this->calc->totals($data['items']),
            ]);
            $invoice->items()->delete();
            $this->writeItems($invoice, $data['items']);
            AuditLog::record($request, 'invoice.updated', $invoice);
        });

        return response()->json($invoice->fresh(['items', 'customer']));
    }

    public function destroy(Request $request, string $id): JsonResponse
    {
        $invoice = $this->scoped($request)->findOrFail($id);
        abort_unless($invoice->status === 'draft', 422, 'Only drafts can be deleted. Void an issued invoice instead.');
        AuditLog::record($request, 'invoice.draft_deleted', $invoice);
        $invoice->delete();

        return response()->json(['message' => 'Draft deleted.']);
    }

    public function issue(Request $request, string $id): JsonResponse
    {
        $tenant = Tenant::findOrFail($request->attributes->get('tenant_id'));
        $fbrActive = $this->fbr->active($tenant);

        // With FBR on, fix missing details before the invoice takes its permanent number.
        if ($fbrActive) {
            $draft = $this->scoped($request)->with(['items', 'customer'])->findOrFail($id);
            if ($problems = $this->fbr->problems($draft, $tenant)) {
                return response()->json([
                    'message' => 'Before issuing, fix these so the invoice can be reported to FBR: '.implode(' ', $problems),
                    'fbr_problems' => $problems,
                ], 422);
            }
        }

        $invoice = DB::transaction(function () use ($request, $id) {
            $invoice = $this->scoped($request)->with('items')->lockForUpdate()->findOrFail($id);
            abort_unless($invoice->status === 'draft' && $invoice->items->isNotEmpty(), 422, 'Only draft invoices with at least one line can be issued.');
            $invoice->update([
                'status' => 'issued',
                'issued_at' => now(),
                'invoice_number' => $this->numbers->next($invoice->tenant_id, 'INV', Carbon::parse($invoice->issue_date)),
            ]);
            AuditLog::record($request, 'invoice.issued', $invoice, ['number' => $invoice->invoice_number]);

            return $invoice;
        });

        // FBR expects invoices to be reported in real time, so send it now. A failure does not undo
        // the issue: the invoice shows "not accepted by FBR" and can be sent again.
        $fbr = null;
        if ($fbrActive && $tenant->fbr_auto_submit) {
            $fbr = $this->fbr->submit($invoice->fresh(['items', 'customer']), $tenant, $request)->toArray();
        }

        return response()->json([...$invoice->fresh(['items', 'customer', 'payments'])->toArray(), 'fbr_result' => $fbr]);
    }

    public function void(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:500']]);
        $invoice = $this->scoped($request)->findOrFail($id);
        abort_unless(in_array($invoice->status, ['draft', 'issued'], true), 422, 'Invoices with recorded payments cannot be voided.');
        abort_if($invoice->fbr_status === 'submitted', 422, 'This invoice has been reported to FBR, so it cannot be voided here. Issue a credit note instead.');
        $invoice->update(['status' => 'voided']);
        AuditLog::record($request, 'invoice.voided', $invoice, ['reason' => $data['reason']]);

        return response()->json($invoice->fresh(['items', 'customer', 'payments']));
    }

    public function recordPayment(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'amount' => ['required', 'numeric', 'gt:0'],
            'payment_date' => ['required', 'date', 'before_or_equal:today'],
            'method' => ['required', 'in:'.implode(',', self::PAYMENT_METHODS)],
            'reference' => ['nullable', 'string', 'max:120'],
            'notes' => ['nullable', 'string', 'max:500'],
        ]);

        $invoice = DB::transaction(function () use ($request, $id, $data) {
            $invoice = $this->scoped($request)->lockForUpdate()->findOrFail($id);
            abort_unless(in_array($invoice->status, Invoice::OPEN_STATUSES, true), 422, 'Payments can only be recorded against issued, unpaid invoices.');

            $amount = (int) round((float) $data['amount'] * 100);
            $balance = (int) round(((float) $invoice->grand_total - (float) $invoice->amount_paid) * 100);
            abort_if($amount > $balance, 422, 'The payment is more than the balance due (PKR '.number_format($balance / 100, 2).').');

            $payment = PaymentReceived::create([
                'tenant_id' => $invoice->tenant_id,
                'invoice_id' => $invoice->id,
                'receipt_number' => $this->numbers->next($invoice->tenant_id, 'RCPT', Carbon::parse($data['payment_date'])),
                'payment_date' => $data['payment_date'],
                'amount' => number_format($amount / 100, 2, '.', ''),
                'method' => $data['method'],
                'reference' => $data['reference'] ?? null,
                'notes' => $data['notes'] ?? null,
                'recorded_by' => $request->user()->id,
            ]);
            $paid = (int) round((float) $invoice->amount_paid * 100) + $amount;
            $invoice->update([
                'amount_paid' => number_format($paid / 100, 2, '.', ''),
                'status' => $paid >= (int) round((float) $invoice->grand_total * 100) ? 'paid' : 'partially_paid',
            ]);
            AuditLog::record($request, 'invoice.payment_recorded', $invoice, ['receipt' => $payment->receipt_number, 'amount' => $payment->amount]);

            return $invoice;
        });

        return response()->json($invoice->fresh(['items', 'customer', 'payments']), 201);
    }

    private function validated(Request $request): array
    {
        $data = $request->validate([
            'customer_id' => ['required', 'uuid'],
            'issue_date' => ['required', 'date'],
            'due_date' => ['nullable', 'date', 'after_or_equal:issue_date'],
            'notes' => ['nullable', 'string', 'max:2000'],
            'items' => ['required', 'array', 'min:1', 'max:200'],
            'items.*.product_id' => ['nullable', 'uuid'],
            'items.*.description' => ['required', 'string', 'max:500'],
            'items.*.quantity' => ['required', 'numeric', 'gt:0', 'max:99999999'],
            'items.*.unit_price' => ['required', 'numeric', 'gte:0', 'max:999999999'],
            'items.*.tax_rate' => ['required', 'numeric', 'gte:0', 'lte:100'],
            'items.*.hs_code' => ['nullable', 'string', 'max:30'],
            'items.*.uom' => ['nullable', 'string', 'max:30'],
        ], [
            'items.required' => 'Add at least one line item.',
            'items.*.description.required' => 'Each line needs a description.',
            'items.*.quantity.gt' => 'Quantity must be more than zero.',
        ]);

        $tenant = $request->attributes->get('tenant_id');
        abort_unless(
            Customer::where('tenant_id', $tenant)->where('id', $data['customer_id'])->where('is_active', true)->exists(),
            422,
            'Choose an active customer from your business.'
        );
        $productIds = collect($data['items'])->pluck('product_id')->filter()->unique();
        if ($productIds->isNotEmpty()) {
            abort_unless(
                Product::where('tenant_id', $tenant)->whereIn('id', $productIds)->count() === $productIds->count(),
                422,
                'One or more products do not belong to this business.'
            );
        }

        return $data;
    }

    private function writeItems(Invoice $invoice, array $items): void
    {
        $products = Product::where('tenant_id', $invoice->tenant_id)
            ->whereIn('id', collect($items)->pluck('product_id')->filter())->get()->keyBy('id');
        foreach ($items as $line) {
            $product = $products->get($line['product_id'] ?? '');
            $invoice->items()->create([
                'product_id' => $line['product_id'] ?? null,
                'description' => $line['description'],
                'quantity' => $line['quantity'],
                'unit_price' => $line['unit_price'],
                'tax_rate' => $line['tax_rate'],
                'hs_code' => $line['hs_code'] ?? null,
                'uom' => $line['uom'] ?? null,
                'fbr_sale_type' => $product?->fbr_sale_type
                    ?: ($product?->sale_type === 'services' ? FbrCatalog::DEFAULT_SERVICES : FbrCatalog::DEFAULT_GOODS),
                ...$this->calc->line($line),
            ]);
        }
    }
}
