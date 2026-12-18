<?php

namespace App\Http\Controllers;

use App\Models\Customer;
use App\Models\Invoice;
use App\Models\Product;
use App\Models\Tenant;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;

final class DashboardController extends Controller
{
    public function __invoke(Request $request): JsonResponse
    {
        $tenantId = $request->attributes->get('tenant_id');
        $tenant = Tenant::findOrFail($tenantId);
        $today = Carbon::today();
        $monthStart = $today->copy()->startOfMonth();
        $invoices = fn () => Invoice::query()->where('tenant_id', $tenantId);

        $thisMonth = $invoices()->whereIn('status', Invoice::BILLED_STATUSES)
            ->whereBetween('issue_date', [$monthStart->toDateString(), $today->copy()->endOfMonth()->toDateString()]);
        $open = $invoices()->whereIn('status', Invoice::OPEN_STATUSES);

        // Last 6 months of billed sales, bucketed in PHP so the query works on SQLite and PostgreSQL alike.
        $since = $today->copy()->startOfMonth()->subMonths(5);
        $rows = $invoices()->whereIn('status', Invoice::BILLED_STATUSES)
            ->whereDate('issue_date', '>=', $since->toDateString())
            ->get(['issue_date', 'grand_total']);
        $trend = [];
        for ($m = $since->copy(); $m->lte($monthStart); $m->addMonth()) {
            $trend[$m->format('Y-m')] = ['month' => $m->format('M Y'), 'total' => 0.0];
        }
        foreach ($rows as $row) {
            $key = Carbon::parse($row->issue_date)->format('Y-m');
            if (isset($trend[$key])) {
                $trend[$key]['total'] += (float) $row->grand_total;
            }
        }

        $customerCount = Customer::where('tenant_id', $tenantId)->where('is_active', true)->count();
        $productCount = Product::where('tenant_id', $tenantId)->where('is_active', true)->count();
        $issuedCount = $invoices()->whereNotIn('status', ['draft'])->count();

        return response()->json([
            'kpis' => [
                'sales_this_month' => round((float) (clone $thisMonth)->sum('grand_total'), 2),
                'tax_this_month' => round((float) (clone $thisMonth)->sum('tax_total'), 2),
                'invoices_this_month' => (clone $thisMonth)->count(),
                'outstanding' => round((float) (clone $open)->sum('grand_total') - (float) (clone $open)->sum('amount_paid'), 2),
                'overdue_count' => (clone $open)->whereDate('due_date', '<', $today->toDateString())->count(),
                'draft_count' => $invoices()->where('status', 'draft')->count(),
            ],
            'trend' => array_values(array_map(fn ($t) => ['month' => $t['month'], 'total' => round($t['total'], 2)], $trend)),
            'recent_invoices' => $invoices()->with('customer:id,name')->orderByDesc('created_at')->limit(6)->get(),
            'setup' => [
                'business_profile' => filled($tenant->ntn) && filled($tenant->address),
                'customer' => $customerCount > 0,
                'product' => $productCount > 0,
                'invoice' => $issuedCount > 0,
            ],
            'counts' => ['customers' => $customerCount, 'products' => $productCount],
        ]);
    }
}
