<?php

namespace App\Http\Controllers;

use App\Models\Invoice;
use App\Services\Reporting\ReportPeriod;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;

/**
 * Reports only count billed invoices (issued, partially paid, paid). Drafts and voided invoices are excluded.
 * All amounts are PKR (the MVP issues PKR invoices only).
 */
final class ReportController extends Controller
{
    private function filters(Request $request, ReportPeriod $period): array
    {
        $d = $request->validate([
            'period' => ['nullable', 'in:daily,weekly,monthly,quarterly,yearly,custom'],
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'customer_id' => ['nullable', 'uuid'],
        ]);
        [$from, $to, $group] = $period->resolve($d['period'] ?? 'monthly', $d['from'] ?? null, $d['to'] ?? null);

        return [$d, $from, $to, $group];
    }

    private function billed(Request $request, $from, $to, array $d)
    {
        $q = Invoice::query()
            ->where('tenant_id', $request->attributes->get('tenant_id'))
            ->whereIn('status', Invoice::BILLED_STATUSES)
            ->whereBetween('issue_date', [$from->toDateString(), $to->toDateString()]);
        if (! empty($d['customer_id'])) {
            $q->where('customer_id', $d['customer_id']);
        }

        return $q;
    }

    public function overview(Request $request, ReportPeriod $period): JsonResponse
    {
        [$d, $from, $to] = $this->filters($request, $period);
        $q = $this->billed($request, $from, $to, $d);

        return response()->json([
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'summary' => [
                'invoice_count' => (clone $q)->count(),
                'net_sales' => round((float) (clone $q)->sum('subtotal'), 2),
                'tax_total' => round((float) (clone $q)->sum('tax_total'), 2),
                'gross_sales' => round((float) (clone $q)->sum('grand_total'), 2),
                'collected' => round((float) (clone $q)->sum('amount_paid'), 2),
            ],
        ]);
    }

    public function sales(Request $request, ReportPeriod $period): JsonResponse
    {
        [$d, $from, $to, $group] = $this->filters($request, $period);
        $rows = $this->billed($request, $from, $to, $d)->get(['issue_date', 'subtotal', 'tax_total', 'grand_total']);
        $buckets = [];
        foreach ($rows as $r) {
            $date = Carbon::parse($r->issue_date);
            $key = match ($group) {
                'week' => $date->copy()->startOfWeek()->toDateString(),
                'month', 'quarter', 'year' => $date->format('Y-m'),
                default => $date->toDateString(),
            };
            $buckets[$key] ??= ['bucket' => $key, 'invoice_count' => 0, 'net_sales' => 0.0, 'tax_total' => 0.0, 'gross_sales' => 0.0];
            $buckets[$key]['invoice_count']++;
            $buckets[$key]['net_sales'] += (float) $r->subtotal;
            $buckets[$key]['tax_total'] += (float) $r->tax_total;
            $buckets[$key]['gross_sales'] += (float) $r->grand_total;
        }
        ksort($buckets);

        return response()->json([
            'period' => $d['period'] ?? 'monthly', 'from' => $from->toDateString(), 'to' => $to->toDateString(),
            'data' => array_values(array_map(fn ($b) => array_merge($b, [
                'net_sales' => round($b['net_sales'], 2), 'tax_total' => round($b['tax_total'], 2), 'gross_sales' => round($b['gross_sales'], 2),
            ]), $buckets)),
        ]);
    }

    /** Sales tax summary by rate (input for the accountant's return). */
    public function tax(Request $request, ReportPeriod $period): JsonResponse
    {
        [$d, $from, $to] = $this->filters($request, $period);
        $ids = $this->billed($request, $from, $to, $d)->pluck('id');
        $rows = DB::table('invoice_items')->whereIn('invoice_id', $ids)
            ->select('tax_rate')
            ->selectRaw('COUNT(*) as line_count, COALESCE(SUM(line_subtotal),0) as taxable_value, COALESCE(SUM(tax_amount),0) as tax_amount')
            ->groupBy('tax_rate')->orderBy('tax_rate')->get()
            ->map(fn ($r) => [
                'tax_rate' => round((float) $r->tax_rate, 2),
                'line_count' => (int) $r->line_count,
                'taxable_value' => round((float) $r->taxable_value, 2),
                'tax_amount' => round((float) $r->tax_amount, 2),
            ]);

        return response()->json(['from' => $from->toDateString(), 'to' => $to->toDateString(), 'data' => $rows]);
    }

    /** Receivables ageing for open invoices, as of today. */
    public function receivables(Request $request): JsonResponse
    {
        $today = Carbon::today();
        $rows = Invoice::query()->where('tenant_id', $request->attributes->get('tenant_id'))
            ->whereIn('status', Invoice::OPEN_STATUSES)->with('customer:id,name')->get();
        $buckets = ['current' => 0.0, '1_30' => 0.0, '31_60' => 0.0, '61_90' => 0.0, '90_plus' => 0.0];
        foreach ($rows as $inv) {
            $due = $inv->due_date ? Carbon::parse($inv->due_date) : Carbon::parse($inv->issue_date);
            $days = $due->lt($today) ? (int) $due->diffInDays($today) : 0;
            $key = match (true) {
                $days === 0 => 'current', $days <= 30 => '1_30', $days <= 60 => '31_60', $days <= 90 => '61_90', default => '90_plus',
            };
            $buckets[$key] += (float) $inv->balance_due;
        }

        return response()->json([
            'as_of' => $today->toDateString(),
            'buckets' => array_map(fn ($v) => round($v, 2), $buckets),
            'total' => round(array_sum($buckets), 2),
        ]);
    }
}
