<?php

namespace App\Http\Controllers;

use App\Models\AuditLog;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

final class BusinessController extends Controller
{
    public function show(Request $request): JsonResponse
    {
        return response()->json(Tenant::findOrFail($request->attributes->get('tenant_id')));
    }

    public function update(Request $request): JsonResponse
    {
        abort_unless($request->user()->role === 'business_admin', 403, 'Only the business administrator can edit the business profile.');
        $data = $request->validate([
            'legal_name' => ['required', 'string', 'max:190'],
            'display_name' => ['nullable', 'string', 'max:190'],
            'ntn' => ['nullable', 'string', 'regex:/^(\d{7}-?\d|\d{5}-?\d{7}-?\d)$/'],
            'strn' => ['nullable', 'string', 'regex:/^(\d[\s-]?){13}$/'],
            'email' => ['nullable', 'email', 'max:190'],
            'phone' => ['nullable', 'string', 'max:20', 'regex:/^\+?[0-9\s\-]{7,20}$/'],
            'province' => ['nullable', 'in:'.implode(',', AuthController::PROVINCES)],
            'city' => ['nullable', 'string', 'max:100'],
            'address' => ['nullable', 'string', 'max:500'],
            'website' => ['nullable', 'url', 'max:190'],
        ], [
            'ntn.regex' => 'NTN should be 7 digits plus a check digit (e.g. 1234567-8), or a 13-digit CNIC.',
            'strn.regex' => 'STRN should be 13 digits.',
        ]);
        $tenant = Tenant::findOrFail($request->attributes->get('tenant_id'));
        $tenant->update($data);
        AuditLog::record($request, 'business.updated', $tenant);

        return response()->json($tenant->fresh());
    }
}
