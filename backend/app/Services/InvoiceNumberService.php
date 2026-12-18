<?php

namespace App\Services;

use Carbon\CarbonInterface;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Gap-free, per-tenant document numbering by Pakistan fiscal year (1 July – 30 June).
 * Must be called inside the same DB transaction that persists the numbered document.
 */
final class InvoiceNumberService
{
    public function fiscalYearLabel(CarbonInterface $date): string
    {
        $start = $date->month >= 7 ? $date->year : $date->year - 1;

        return $start.'-'.substr((string) ($start + 1), -2); // e.g. 2026-27
    }

    public function next(string $tenantId, string $prefix = 'INV', ?CarbonInterface $date = null): string
    {
        $date ??= Carbon::now();
        $series = $prefix.'-'.$this->fiscalYearLabel($date);

        return DB::transaction(function () use ($tenantId, $series) {
            // Create the counter row if it doesn't exist yet (safe under concurrency), then lock it.
            DB::table('tenant_sequences')->insertOrIgnore([
                'tenant_id' => $tenantId, 'series' => $series, 'last_number' => 0,
            ]);
            $row = DB::table('tenant_sequences')
                ->where('tenant_id', $tenantId)->where('series', $series)
                ->lockForUpdate()->first();
            $n = (int) $row->last_number + 1;
            DB::table('tenant_sequences')
                ->where('tenant_id', $tenantId)->where('series', $series)
                ->update(['last_number' => $n]);

            return $series.'-'.str_pad((string) $n, 5, '0', STR_PAD_LEFT);
        });
    }
}
