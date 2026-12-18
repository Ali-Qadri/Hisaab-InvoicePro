<?php

namespace App\Services\Fbr;

use App\Models\AuditLog;
use App\Models\Invoice;
use App\Models\Tenant;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

/**
 * Reports issued invoices to FBR in real time and keeps a record of every attempt.
 */
final class FbrService
{
    public const SUBMITTABLE = ['issued', 'partially_paid', 'paid'];

    public function __construct(private FbrInvoicePayload $payloads)
    {
    }

    /** True when the business has switched FBR on and saved a token. */
    public function active(Tenant $tenant): bool
    {
        return config('fbr.enabled') && $tenant->fbr_environment !== 'off' && filled($tenant->fbr_token);
    }

    public function gateway(Tenant $tenant): FbrGateway
    {
        // Tests and local demos can bind their own gateway.
        if (app()->bound(FbrGateway::class)) {
            return app(FbrGateway::class);
        }

        return new PralDigitalInvoicingGateway((string) $tenant->fbr_token, $tenant->fbr_environment);
    }

    /** Problems to fix before FBR will accept the invoice (checked locally, no network call). */
    public function problems(Invoice $invoice, Tenant $tenant): array
    {
        $invoice->loadMissing(['items', 'customer']);

        return $this->payloads->problems($invoice, $tenant);
    }

    public function validate(Invoice $invoice, Tenant $tenant): FbrResult
    {
        if ($problems = $this->problems($invoice, $tenant)) {
            return $this->localProblems($problems);
        }
        $payload = $this->payloads->build($invoice, $tenant, $tenant->fbr_environment);

        return $this->gateway($tenant)->validate($payload);
    }

    /** Sends the invoice to FBR once. Returns the result; the invoice row is updated in place. */
    public function submit(Invoice $invoice, Tenant $tenant, Request $request): FbrResult
    {
        if (! in_array($invoice->status, self::SUBMITTABLE, true)) {
            return FbrResult::error('Only issued invoices can be sent to FBR.');
        }
        if ($problems = $this->problems($invoice, $tenant)) {
            return $this->localProblems($problems);
        }

        // Claim the invoice so two clicks (or two tabs) cannot report it twice.
        $claimed = Invoice::whereKey($invoice->id)
            ->whereIn('fbr_status', ['not_submitted', 'rejected', 'failed'])
            ->update(['fbr_status' => 'submitting']);
        if (! $claimed) {
            $invoice->refresh();

            return $invoice->fbr_status === 'submitted'
                ? new FbrResult('valid', $invoice->fbr_invoice_number, [], null, null)
                : FbrResult::error('This invoice is already being sent to FBR. Refresh in a moment.');
        }

        $environment = $tenant->fbr_environment;
        $payload = $this->payloads->build($invoice, $tenant, $environment);
        $key = $invoice->id.':'.Str::uuid();

        try {
            $result = $this->gateway($tenant)->submit($payload);
        } catch (\Throwable $e) {
            report($e);
            $result = FbrResult::error('Unexpected error while sending to FBR.');
        }

        DB::transaction(function () use ($invoice, $tenant, $environment, $payload, $key, $result, $request) {
            DB::table('fbr_submissions')->insert([
                'id' => (string) Str::uuid(),
                'tenant_id' => $tenant->id,
                'invoice_id' => $invoice->id,
                'provider' => 'pral-'.$environment,
                'status' => $result->outcome,
                'idempotency_key' => $key,
                'request_payload' => json_encode($payload),
                'response_payload' => $result->raw ? json_encode($result->raw) : null,
                'provider_reference' => $result->fbrInvoiceNumber,
                'error_message' => $result->ok() ? null : collect($result->errors)->pluck('message')->implode(' | '),
                'created_at' => now(),
                'updated_at' => now(),
            ]);

            // Write straight to the row: the in-memory model never saw the "submitting" claim.
            Invoice::whereKey($invoice->id)->update($result->ok() ? [
                'fbr_status' => 'submitted',
                'fbr_invoice_number' => $result->fbrInvoiceNumber,
                'fbr_environment' => $environment,
                'fbr_submitted_at' => now(),
            ] : [
                'fbr_status' => $result->outcome === 'invalid' ? 'rejected' : 'failed',
            ]);
            $invoice->refresh();

            AuditLog::record($request, $result->ok() ? 'invoice.fbr_submitted' : 'invoice.fbr_failed', $invoice, [
                'environment' => $environment,
                'fbr_invoice_number' => $result->fbrInvoiceNumber,
                'errors' => $result->ok() ? null : $result->errors,
            ]);
        });

        return $result;
    }

    private function localProblems(array $problems): FbrResult
    {
        return new FbrResult('invalid', null, array_map(fn ($m) => ['item' => null, 'code' => 'local', 'message' => $m], $problems), null, null);
    }
}
