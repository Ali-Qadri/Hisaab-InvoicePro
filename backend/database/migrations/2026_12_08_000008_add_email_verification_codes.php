<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

/**
 * Email verification by 6-digit code. Only a keyed hash of the current code is stored.
 * Accounts that already exist are marked verified so nobody is locked out by this change.
 */
return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->string('email_verification_code', 64)->nullable();
            $t->timestamp('email_verification_expires_at')->nullable();
            $t->timestamp('email_verification_sent_at')->nullable();
            $t->unsignedSmallInteger('email_verification_attempts')->default(0);
        });

        DB::table('users')->whereNull('email_verified_at')->update(['email_verified_at' => now()]);
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->dropColumn(['email_verification_code', 'email_verification_expires_at', 'email_verification_sent_at', 'email_verification_attempts']);
        });
    }
};
