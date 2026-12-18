<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Tenant;
use App\Services\Fbr\FbrCatalog;
use App\Services\Fbr\PralDigitalInvoicingGateway;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Cache;

final class FbrSettingsController extends Controller
{
    public const REFERENCE = [
        'provinces' => 'pdi/v1/provinces',
        'doctypes' => 'pdi/v1/doctypecode',
        'hs-codes' => 'pdi/v1/itemdesccode',
        'transaction-types' => 'pdi/v1/transtypecode',
        'uom' => 'pdi/v1/uom',
    ];

    public function update(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'business_admin', 403, 'Only the business administrator can change the FBR connection.');
        $data = $request->validate([
            'environment' => ['required', 'in:'.implode(',', FbrCatalog::ENVIRONMENTS)],
            'token' => ['nullable', 'string', 'min:20', 'max:2000'],
            'clear_token' => ['sometimes', 'boolean'],
            'business_activity' => ['nullable', 'in:'.implode(',', FbrCatalog::BUSINESS_ACTIVITIES)],
            'sector' => ['nullable', 'in:'.implode(',', FbrCatalog::SECTORS)],
            'auto_submit' => ['sometimes', 'boolean'],
        ], ['token.min' => 'That does not look like a PRAL security token. Copy the full token from IRIS.']);

        $tenant = Tenant::findOrFail($request->attributes->get('tenant_id'));
        $changes = [
            'fbr_environment' => $data['environment'],
            'fbr_business_activity' => $data['business_activity'] ?? null,
            'fbr_sector' => $data['sector'] ?? null,
            'fbr_auto_submit' => $data['auto_submit'] ?? $tenant->fbr_auto_submit,
        ];
        if (! empty($data['clear_token'])) {
            $changes['fbr_token'] = null;
        } elseif (! empty($data['token'])) {
            $changes['fbr_token'] = trim(preg_replace('/^Bearer\s+/i', '', $data['token']));
        }
        $tenant->forceFill($changes)->save();

        // Never log the token itself.
        AuditLog::record($request, 'business.fbr_settings_updated', $tenant, [
            'environment' => $tenant->fbr_environment,
            'token_changed' => array_key_exists('fbr_token', $changes),
        ]);

        return app(FbrStatusController::class)($request, app(\App\Services\Fbr\FbrService::class));
    }

    /** FBR reference lists, fetched with the business's own token and cached for 12 hours. */
    public function reference(Request $request, string $list): JsonResponse
    {
        abort_unless(isset(self::REFERENCE[$list]), 404);
        $tenant = Tenant::findOrFail($request->attributes->get('tenant_id'));
        abort_unless(filled($tenant->fbr_token) && $tenant->fbr_environment !== 'off', 422, 'Connect FBR Digital Invoicing first.');

        try {
            $data = Cache::remember("fbr:ref:{$tenant->id}:{$list}", now()->addHours(12), fn () => (new PralDigitalInvoicingGateway($tenant->fbr_token, $tenant->fbr_environment))->reference(self::REFERENCE[$list]));
        } catch (\Throwable $e) {
            abort(502, 'Could not load the list from FBR. Check the token and try again.');
        }

        return response()->json($data);
    }
}
