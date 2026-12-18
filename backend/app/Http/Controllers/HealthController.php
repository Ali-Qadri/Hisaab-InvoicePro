<?php

namespace App\Http\Controllers;

use Illuminate\Http\JsonResponse;
use Illuminate\Support\Facades\DB;
use Throwable;

final class HealthController extends Controller
{
    public function __invoke(): JsonResponse
    {
        try {
            DB::select('select 1');
            $db = 'ok';
        } catch (Throwable) {
            $db = 'down';
        }

        return response()->json(['service' => 'hisaab-api', 'status' => $db === 'ok' ? 'ok' : 'degraded', 'database' => $db], $db === 'ok' ? 200 : 503);
    }
}
