<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Models\Tenant;
use App\Services\Fbr\FbrService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

final class FbrSubmissionController extends Controller
{
    public function __construct(private FbrService $fbr)
    {
    }

    private function load(Request $r, string $id): array
    {
        $tenant = Tenant::findOrFail($r->attributes->get('tenant_id'));
        $invoice = Invoice::where('tenant_id', $tenant->id)->with(['items', 'customer'])->findOrFail($id);
        abort_unless($this->fbr->active($tenant), 422, 'FBR Digital Invoicing is not switched on. Set it up in Business profile.');

        return [$invoice, $tenant];
    }

    /** Dry run with FBR's validateinvoicedata: nothing is recorded at FBR. */
    public function validateInvoice(Request $r, string $id): JsonResponse
    {
        [$invoice, $tenant] = $this->load($r, $id);
        abort_if($invoice->status === 'voided', 422, 'Void invoices cannot be sent to FBR.');

        return response()->json($this->fbr->validate($invoice, $tenant)->toArray());
    }

    public function submit(Request $r, string $id): JsonResponse
    {
        [$invoice, $tenant] = $this->load($r, $id);
        $result = $this->fbr->submit($invoice, $tenant, $r);

        return response()->json([
            'result' => $result->toArray(),
            'invoice' => $invoice->fresh(['items', 'customer', 'payments']),
        ], $result->ok() ? 200 : 422);
    }

    public function history(Request $r, string $id): JsonResponse
    {
        $inv = Invoice::where('tenant_id', $r->attributes->get('tenant_id'))->findOrFail($id);

        return response()->json(DB::table('fbr_submissions')
            ->where('tenant_id', $inv->tenant_id)->where('invoice_id', $inv->id)
            ->select('id', 'provider', 'status', 'provider_reference', 'error_message', 'created_at')
            ->orderByDesc('created_at')->get());
    }
}
