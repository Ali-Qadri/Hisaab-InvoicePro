<?php

namespace App\Http\Controllers;

use App\Mail\AccountNoticeMail;
use App\Models\AuditLog;
use App\Models\Tenant;
use App\Models\User;
use App\Services\AccountNotices;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;
use Illuminate\Validation\ValidationException;

/** The platform admin panel (admin.example.com): metrics, account review, and messages to account owners. */
final class SuperAdminController extends Controller
{
    public function __construct(private readonly AccountNotices $notices)
    {
    }

    public function overview(): JsonResponse
    {
        $byStatus = DB::table('tenants')->select('status', DB::raw('count(*) as c'))->groupBy('status')->pluck('c', 'status');
        $issued = DB::table('invoices')->whereNotIn('status', ['draft', 'voided']);
        $monthStart = Carbon::now()->startOfMonth();

        // Signups per day for the last 30 days, oldest first, including days with none.
        $since = Carbon::today()->subDays(29);
        $perDay = DB::table('tenants')->where('created_at', '>=', $since)->pluck('created_at')
            ->countBy(fn ($at) => Carbon::parse($at)->toDateString());
        $signups = [];
        for ($d = $since->copy(); $d->lte(Carbon::today()); $d->addDay()) {
            $signups[] = ['date' => $d->toDateString(), 'count' => (int) ($perDay[$d->toDateString()] ?? 0)];
        }

        return response()->json([
            'accounts' => [
                'total' => (int) $byStatus->sum(),
                'pending' => (int) ($byStatus['pending'] ?? 0),
                'active' => (int) ($byStatus['active'] ?? 0),
                'suspended' => (int) ($byStatus['suspended'] ?? 0),
                'new_7_days' => DB::table('tenants')->where('created_at', '>=', Carbon::now()->subDays(7))->count(),
                'new_30_days' => DB::table('tenants')->where('created_at', '>=', Carbon::now()->subDays(30))->count(),
            ],
            'users' => [
                'total' => DB::table('users')->where('role', '!=', 'super_admin')->count(),
                'active_7_days' => DB::table('personal_access_tokens')->where('tokenable_type', User::class)
                    ->where('last_used_at', '>=', Carbon::now()->subDays(7))->distinct()->count('tokenable_id'),
                'unverified' => DB::table('users')->where('role', '!=', 'super_admin')->whereNull('email_verified_at')->count(),
            ],
            'invoices' => [
                'issued' => (clone $issued)->count(),
                'issued_this_month' => (clone $issued)->where('issued_at', '>=', $monthStart)->count(),
                'value_this_month' => round((float) (clone $issued)->where('issued_at', '>=', $monthStart)->sum('grand_total'), 2),
                'fbr_submitted' => DB::table('invoices')->where('fbr_status', 'submitted')->count(),
            ],
            'signups' => $signups,
            'pending' => $this->rows(Tenant::query()->where('status', 'pending')->orderBy('created_at')->limit(10)),
            'activity' => DB::table('audit_logs')->leftJoin('tenants', 'tenants.id', '=', 'audit_logs.tenant_id')
                ->where('audit_logs.event', 'like', 'admin.%')->orWhere('audit_logs.event', 'account.registered')
                ->orderByDesc('audit_logs.created_at')->limit(12)
                ->get(['audit_logs.event', 'audit_logs.created_at', 'audit_logs.metadata', 'tenants.legal_name as business'])
                ->map(fn ($r) => ['event' => $r->event, 'at' => $r->created_at, 'business' => $r->business ?? (json_decode((string) $r->metadata, true)['business'] ?? null)]),
        ]);
    }

    public function tenants(Request $request): JsonResponse
    {
        $q = Tenant::query()->orderByRaw("case status when 'pending' then 0 else 1 end")->orderByDesc('created_at');
        if (in_array($status = $request->query('status'), ['pending', 'active', 'suspended'], true)) {
            $q->where('status', $status);
        }
        if ($search = trim((string) $request->query('search', ''))) {
            $like = '%'.str_replace(['%', '_'], ['\%', '\_'], $search).'%';
            $q->where(fn ($w) => $w->where('legal_name', 'like', $like)->orWhere('display_name', 'like', $like)
                ->orWhere('email', 'like', $like)->orWhere('ntn', 'like', $like)->orWhere('phone', 'like', $like)
                ->orWhereIn('id', User::where('email', 'like', $like)->orWhere('name', 'like', $like)->select('tenant_id')));
        }
        $page = $q->paginate(25);

        return response()->json([...$page->toArray(), 'data' => $this->rows($page->getCollection())]);
    }

    public function show(string $id): JsonResponse
    {
        $tenant = Tenant::findOrFail($id);
        $users = $tenant->users()->orderBy('created_at')->get();
        $lastSeen = $this->lastSeen($users->pluck('id')->all());
        $issued = DB::table('invoices')->where('tenant_id', $id)->whereNotIn('status', ['draft', 'voided']);

        return response()->json([
            'account' => [
                ...$tenant->only(['id', 'legal_name', 'display_name', 'ntn', 'strn', 'email', 'phone', 'status', 'status_reason', 'status_changed_at',
                    'province', 'city', 'address', 'business_type', 'industry', 'website', 'created_at']),
                'fbr_environment' => $tenant->fbr_environment,
                'fbr_connected' => filled($tenant->getRawOriginal('fbr_token')),
            ],
            'users' => $users->map(fn (User $u) => [
                'id' => $u->id, 'name' => $u->name, 'email' => $u->email, 'phone' => $u->phone, 'city' => $u->city, 'address' => $u->address, 'role' => $u->role, 'avatar' => $u->avatar,
                'email_verified' => $u->email_verified_at !== null, 'two_factor_enabled' => (bool) $u->two_factor_enabled,
                'is_active' => (bool) $u->is_active, 'created_at' => $u->created_at, 'last_active_at' => $lastSeen[$u->id] ?? null,
            ]),
            'stats' => [
                'customers' => DB::table('customers')->where('tenant_id', $id)->count(),
                'products' => DB::table('products')->where('tenant_id', $id)->count(),
                'invoices_issued' => (clone $issued)->count(),
                'invoices_draft' => DB::table('invoices')->where('tenant_id', $id)->where('status', 'draft')->count(),
                'invoiced_total' => round((float) (clone $issued)->sum('grand_total'), 2),
                'last_invoice_at' => (clone $issued)->max('issued_at'),
                'fbr_submitted' => DB::table('invoices')->where('tenant_id', $id)->where('fbr_status', 'submitted')->count(),
            ],
            'activity' => DB::table('audit_logs')->where('tenant_id', $id)->orderByDesc('created_at')->limit(25)
                ->get(['event', 'created_at', 'ip_address', 'metadata'])
                ->map(fn ($r) => ['event' => $r->event, 'at' => $r->created_at, 'ip' => $r->ip_address, 'metadata' => json_decode((string) $r->metadata, true)]),
        ]);
    }

    public function approve(Request $request, string $id): JsonResponse
    {
        $tenant = Tenant::findOrFail($id);
        $this->mustBe($tenant, ['pending'], 'Only accounts waiting for approval can be approved.');
        $this->setStatus($request, $tenant, 'active', null, 'admin.approved');
        $mail = $this->notices->toTenant($tenant, fn (User $u) => AccountNoticeMail::approved($u->name, $tenant->legal_name));

        return $this->done('Account approved.', $tenant, $mail);
    }

    public function suspend(Request $request, string $id): JsonResponse
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:1000']], ['reason.required' => 'Tell the owner why, so they know what to do next.']);
        $tenant = Tenant::findOrFail($id);
        $this->mustBe($tenant, ['pending', 'active'], 'This account is already suspended.');
        $wasPending = $tenant->status === 'pending';
        $this->setStatus($request, $tenant, 'suspended', $data['reason'], $wasPending ? 'admin.declined' : 'admin.suspended');
        // Sign out every user of the workspace.
        DB::table('personal_access_tokens')->where('tokenable_type', User::class)->whereIn('tokenable_id', $tenant->users()->pluck('id'))->delete();
        $mail = $this->notices->toTenant($tenant, fn (User $u) => AccountNoticeMail::suspended($u->name, $tenant->legal_name, $data['reason'], $wasPending));

        return $this->done($wasPending ? 'Signup declined.' : 'Account suspended.', $tenant, $mail);
    }

    public function reactivate(Request $request, string $id): JsonResponse
    {
        $tenant = Tenant::findOrFail($id);
        $this->mustBe($tenant, ['suspended'], 'Only suspended accounts can be reactivated.');
        $this->setStatus($request, $tenant, 'active', null, 'admin.reactivated');
        $mail = $this->notices->toTenant($tenant, fn (User $u) => AccountNoticeMail::reactivated($u->name, $tenant->legal_name));

        return $this->done('Account reactivated.', $tenant, $mail);
    }

    public function email(Request $request, string $id): JsonResponse
    {
        $data = $request->validate([
            'subject' => ['required', 'string', 'max:150'],
            'message' => ['required', 'string', 'max:5000'],
        ]);
        $tenant = Tenant::findOrFail($id);
        $mail = $this->notices->toTenant($tenant, fn (User $u) => AccountNoticeMail::message($u->name, $data['subject'], $data['message']));
        $this->log($request, $tenant->id, 'admin.emailed', ['subject' => $data['subject']]);

        return $this->done('Email sent.', $tenant, $mail);
    }

    /** Permanently deletes the business, its users and all of its data. The owner is emailed first. */
    public function destroy(Request $request, string $id): JsonResponse
    {
        $tenant = Tenant::findOrFail($id);
        $data = $request->validate([
            'confirm' => ['required', 'string'],
            'reason' => ['nullable', 'string', 'max:1000'],
        ]);
        if (trim($data['confirm']) !== trim($tenant->legal_name)) {
            throw ValidationException::withMessages(['confirm' => ['Type the business name exactly as shown to confirm.']]);
        }

        $users = $tenant->users()->get();
        $mail = $this->notices->toTenant($tenant, fn (User $u) => AccountNoticeMail::deleted($u->name, $tenant->legal_name, $data['reason'] ?? null), $users);

        DB::transaction(function () use ($tenant, $users) {
            $tid = $tenant->id;
            $userIds = $users->pluck('id')->all();
            $invoiceIds = DB::table('invoices')->where('tenant_id', $tid)->pluck('id')->all();
            $subscriptionIds = DB::table('subscriptions')->where('tenant_id', $tid)->pluck('id')->all();

            // Children first, so foreign keys never block the delete.
            $this->purge('invoice_items', 'invoice_id', $invoiceIds);
            $this->purge('payments', 'subscription_id', $subscriptionIds);
            foreach (['fbr_submissions', 'invoice_tax_lines', 'authority_submissions', 'credit_notes', 'debit_notes', 'payments_received',
                'stock_movements', 'invoices', 'expenses', 'subscriptions', 'tenant_sequences', 'customers', 'suppliers', 'products',
                'branches', 'audit_logs'] as $table) {
                $this->purge($table, 'tenant_id', [$tid]);
            }
            $this->purge('one_time_codes', 'user_id', $userIds);
            DB::table('personal_access_tokens')->where('tokenable_type', User::class)->whereIn('tokenable_id', $userIds)->delete();
            DB::table('password_reset_tokens')->whereIn('email', $users->pluck('email'))->delete();
            DB::table('users')->whereIn('id', $userIds)->delete();
            $tenant->delete();
        });

        // Kept without a tenant link, so the deletion itself stays on record.
        $this->log($request, null, 'admin.deleted', [
            'business' => $tenant->legal_name, 'tenant_id' => $tenant->id, 'emails' => $users->pluck('email')->all(), 'reason' => $data['reason'] ?? null,
        ]);

        return response()->json(['message' => 'Account deleted.', 'emails_sent' => $mail['sent'], 'emails_failed' => $mail['failed']]);
    }

    // ---------------------------------------------------------------------------------------------

    private function purge(string $table, string $column, array $ids): void
    {
        if ($ids && Schema::hasTable($table)) {
            foreach (array_chunk($ids, 500) as $chunk) {
                DB::table($table)->whereIn($column, $chunk)->delete();
            }
        }
    }

    private function mustBe(Tenant $tenant, array $allowed, string $message): void
    {
        if (! in_array($tenant->status, $allowed, true)) {
            throw ValidationException::withMessages(['status' => [$message]]);
        }
    }

    private function setStatus(Request $request, Tenant $tenant, string $status, ?string $reason, string $event): void
    {
        $tenant->forceFill(['status' => $status, 'status_reason' => $reason, 'status_changed_at' => now()])->save();
        $this->log($request, $tenant->id, $event, $reason ? ['reason' => $reason] : []);
    }

    private function log(Request $request, ?string $tenantId, string $event, array $metadata = []): void
    {
        AuditLog::create([
            'tenant_id' => $tenantId, 'user_id' => $request->user()->id, 'event' => $event,
            'subject_type' => 'Tenant', 'subject_id' => $metadata['tenant_id'] ?? $tenantId,
            'metadata' => ($metadata + ['by' => $request->user()->email]), 'ip_address' => $request->ip(),
        ]);
    }

    private function done(string $message, Tenant $tenant, array $mail): JsonResponse
    {
        return response()->json([
            'message' => $message,
            'status' => $tenant->fresh()->status,
            'emails_sent' => $mail['sent'],
            'emails_failed' => $mail['failed'],
        ]);
    }

    /** @return array<string, string|null> user id => last time any of their sign-ins was used */
    private function lastSeen(array $userIds): array
    {
        return $userIds ? DB::table('personal_access_tokens')->where('tokenable_type', User::class)->whereIn('tokenable_id', $userIds)
            ->groupBy('tokenable_id')->pluck(DB::raw('max(coalesce(last_used_at, created_at))'), 'tokenable_id')->all() : [];
    }

    /** List rows: the business plus its owner, size and last activity. */
    private function rows($query): array
    {
        $tenants = $query instanceof \Illuminate\Database\Eloquent\Builder ? $query->get() : $query;
        $ids = $tenants->pluck('id')->all();
        if (! $ids) {
            return [];
        }
        $users = User::whereIn('tenant_id', $ids)->orderBy('created_at')->get(['id', 'tenant_id', 'name', 'email', 'role', 'email_verified_at']);
        $lastSeen = $this->lastSeen($users->pluck('id')->all());
        $invoices = DB::table('invoices')->whereIn('tenant_id', $ids)->whereNotIn('status', ['draft', 'voided'])
            ->groupBy('tenant_id')->pluck(DB::raw('count(*)'), 'tenant_id');

        return $tenants->map(function (Tenant $t) use ($users, $lastSeen, $invoices) {
            $mine = $users->where('tenant_id', $t->id);
            $owner = $mine->firstWhere('role', 'business_admin') ?? $mine->first();
            $seen = $mine->map(fn ($u) => $lastSeen[$u->id] ?? null)->filter()->max();

            return [
                'id' => $t->id, 'legal_name' => $t->legal_name, 'display_name' => $t->display_name, 'email' => $t->email,
                'phone' => $t->phone, 'province' => $t->province, 'city' => $t->city, 'ntn' => $t->ntn, 'status' => $t->status,
                'status_reason' => $t->status_reason, 'created_at' => $t->created_at,
                'owner' => $owner ? ['name' => $owner->name, 'email' => $owner->email, 'email_verified' => $owner->email_verified_at !== null] : null,
                'users_count' => $mine->count(), 'invoices_issued' => (int) ($invoices[$t->id] ?? 0), 'last_active_at' => $seen,
            ];
        })->values()->all();
    }
}
