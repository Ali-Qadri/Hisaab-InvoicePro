<?php
namespace App\Services\Reporting;

use Carbon\Carbon;
use Illuminate\Validation\ValidationException;

final class ReportPeriod
{
    public function resolve(string $period, ?string $from, ?string $to): array
    {
        $today = Carbon::today();
        return match ($period) {
            'daily' => [$today->copy()->startOfDay(), $today->copy()->endOfDay(), 'day'],
            'weekly' => [$today->copy()->startOfWeek(), $today->copy()->endOfWeek(), 'week'],
            'monthly' => [$today->copy()->startOfMonth(), $today->copy()->endOfMonth(), 'month'],
            'quarterly' => [$today->copy()->startOfQuarter(), $today->copy()->endOfQuarter(), 'quarter'],
            'yearly' => [$today->copy()->startOfYear(), $today->copy()->endOfYear(), 'year'],
            'custom' => $this->custom($from, $to),
            default => throw ValidationException::withMessages(['period' => 'Unsupported report period.']),
        };
    }

    private function custom(?string $from, ?string $to): array
    {
        if (!$from || !$to) {
            throw ValidationException::withMessages(['from' => 'Custom reports require both from and to dates.']);
        }
        $start = Carbon::parse($from)->startOfDay();
        $end = Carbon::parse($to)->endOfDay();
        if ($end->lt($start)) {
            throw ValidationException::withMessages(['to' => 'The end date must be on or after the start date.']);
        }
        return [$start, $end, 'day'];
    }
}
