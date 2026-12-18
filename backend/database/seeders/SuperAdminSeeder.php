<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * Creates (or updates) the platform super admin from SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD.
 * Does nothing if either is empty.
 */
class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        $email = strtolower(trim((string) env('SUPER_ADMIN_EMAIL')));
        $password = (string) env('SUPER_ADMIN_PASSWORD');
        if ($email === '' || $password === '') {
            $this->command?->warn('SUPER_ADMIN_EMAIL / SUPER_ADMIN_PASSWORD not set; skipping super admin.');

            return;
        }
        $admin = User::updateOrCreate(['email' => $email], [
            'name' => env('SUPER_ADMIN_NAME', 'Hisaab Super Admin'),
            'password' => $password, // hashed by the model cast
            'role' => 'super_admin',
            'tenant_id' => null,
            'is_active' => true,
        ]);
        // The platform admin is set up from server config, so their address counts as verified.
        if (! $admin->email_verified_at) {
            $admin->forceFill(['email_verified_at' => now()])->save();
        }
        $this->command?->info("Super admin ready: {$email}");
    }
}
