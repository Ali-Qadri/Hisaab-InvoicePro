<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Emailed 6-digit codes for every purpose (verify email, reset password, two-factor sign-in),
 * one live code per user and purpose. Replaces the single-purpose columns on `users`.
 * Also adds the opt-in two-factor sign-in switch.
 */
return new class extends Migration {
    public function up(): void
    {
        Schema::create('one_time_codes', function (Blueprint $t) {
            $t->id();
            $t->uuid('user_id');
            $t->string('purpose', 32);
            $t->string('code_hash', 64);
            // dateTime, not timestamp: on MariaDB the first NOT NULL timestamp column silently gets
            // ON UPDATE CURRENT_TIMESTAMP, so counting a wrong guess would reset the expiry to "now".
            $t->dateTime('expires_at');
            $t->unsignedSmallInteger('attempts')->default(0);
            $t->timestamps(); // created_at = when this code was sent
            $t->unique(['user_id', 'purpose']);
            $t->foreign('user_id')->references('id')->on('users')->cascadeOnDelete();
        });

        Schema::table('users', function (Blueprint $t) {
            $t->dropColumn(['email_verification_code', 'email_verification_expires_at', 'email_verification_sent_at', 'email_verification_attempts']);
            $t->boolean('two_factor_enabled')->default(false);
        });
    }

    public function down(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->dropColumn('two_factor_enabled');
            $t->string('email_verification_code', 64)->nullable();
            $t->timestamp('email_verification_expires_at')->nullable();
            $t->timestamp('email_verification_sent_at')->nullable();
            $t->unsignedSmallInteger('email_verification_attempts')->default(0);
        });
        Schema::dropIfExists('one_time_codes');
    }
};
