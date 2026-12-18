<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * New signups now wait for an admin to approve them. Existing workspaces keep their current status;
 * these columns record why and when an admin last changed it.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::table('tenants', function (Blueprint $t) {
            $t->text('status_reason')->nullable();
            $t->timestamp('status_changed_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('tenants', fn (Blueprint $t) => $t->dropColumn(['status_reason', 'status_changed_at']));
    }
};
