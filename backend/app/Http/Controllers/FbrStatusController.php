<?php

namespace App\Http\Controllers;

use App\Models\Tenant;
use App\Services\Fbr\FbrCatalog;
use App\Services\Fbr\FbrService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class FbrStatusController extends Controller
{
    public function __invoke(Request $request, FbrService $fbr): JsonResponse
    {
        $tenant = Tenant::findOrFail($request->attributes->get('tenant_id'));

        return response()->json([
            'provider' => 'FBR Digital Invoicing (PRAL)',
            'server_enabled' => (bool) config('fbr.enabled'),
            'environment' => $tenant->fbr_environment,
            'token_set' => filled($tenant->fbr_token),
            'active' => $fbr->active($tenant),
            'auto_submit' => (bool) $tenant->fbr_auto_submit,
            'business_activity' => $tenant->fbr_business_activity,
            'sector' => $tenant->fbr_sector,
            'options' => [
                'environments' => FbrCatalog::ENVIRONMENTS,
                'sale_types' => array_keys(FbrCatalog::SALE_TYPES),
                'business_activities' => FbrCatalog::BUSINESS_ACTIVITIES,
                'sectors' => FbrCatalog::SECTORS,
            ],
        ]);
    }
}
