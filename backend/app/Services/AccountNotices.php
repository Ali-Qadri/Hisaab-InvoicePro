<?php

namespace App\Services;

use App\Mail\AccountNoticeMail;
use App\Models\Tenant;
use App\Models\User;
use Closure;
use Illuminate\Support\Facades\Mail;
use Throwable;

/** Emails everyone in a business workspace about an admin action, without letting a mail failure undo the action. */
final class AccountNotices
{
    /**
     * @param  Closure(User): AccountNoticeMail  $make  Builds the email for one recipient.
     * @return array{sent:int, failed:int}
     */
    public function toTenant(Tenant $tenant, Closure $make, ?iterable $users = null): array
    {
        $sent = 0;
        $failed = 0;
        foreach ($users ?? $tenant->users()->get() as $user) {
            try {
                Mail::to($user->email, $user->name)->send($make($user));
                $sent++;
            } catch (Throwable $e) {
                report($e);
                $failed++;
            }
        }

        return ['sent' => $sent, 'failed' => $failed];
    }

    /** Tells every platform admin that a new business signed up and is waiting for approval. */
    public function newSignupToAdmins(Tenant $tenant, User $owner): void
    {
        $url = rtrim((string) config('app.admin_url'), '/').'/super-admin/accounts/view/?id='.$tenant->id;
        foreach (User::where('role', 'super_admin')->where('is_active', true)->get() as $admin) {
            try {
                Mail::to($admin->email, $admin->name)->send(AccountNoticeMail::newSignup(
                    $admin->name, $tenant->legal_name, $owner->name, $owner->email, $tenant->phone, $tenant->province, $url,
                ));
            } catch (Throwable $e) {
                report($e);
            }
        }
    }
}
