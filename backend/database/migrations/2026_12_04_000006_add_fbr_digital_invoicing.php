<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * FBR Digital Invoicing (PRAL DI API v1.12).
 * Each business connects with its own PRAL security token, issued against its NTN in IRIS.
 */
return new class extends Migration {
    public function up(): void
    {
        Schema::table('tenants', function (Blueprint $t) {
            $t->string('fbr_environment', 12)->default('off'); // off, sandbox, production
            $t->text('fbr_token')->nullable();                 // encrypted at rest (model cast)
            $t->string('fbr_business_activity', 40)->nullable();
            $t->string('fbr_sector', 60)->nullable();
            $t->boolean('fbr_auto_submit')->default(true);
        });
        Schema::table('customers', function (Blueprint $t) {
            $t->string('province')->nullable();
            $t->string('registration_type', 20)->default('unregistered'); // registered, unregistered
        });
        Schema::table('products', function (Blueprint $t) {
            $t->string('fbr_sale_type', 80)->nullable();
        });
        Schema::table('invoice_items', function (Blueprint $t) {
            $t->string('fbr_sale_type', 80)->nullable();
        });
        Schema::table('invoices', function (Blueprint $t) {
            $t->string('fbr_status', 20)->default('not_submitted'); // not_submitted, submitting, submitted, rejected, failed
            $t->string('fbr_invoice_number', 40)->nullable()->index();
            $t->string('fbr_environment', 12)->nullable();
            $t->timestamp('fbr_submitted_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('invoices', fn (Blueprint $t) => $t->dropColumn(['fbr_status', 'fbr_invoice_number', 'fbr_environment', 'fbr_submitted_at']));
        Schema::table('invoice_items', fn (Blueprint $t) => $t->dropColumn('fbr_sale_type'));
        Schema::table('products', fn (Blueprint $t) => $t->dropColumn('fbr_sale_type'));
        Schema::table('customers', fn (Blueprint $t) => $t->dropColumn(['province', 'registration_type']));
        Schema::table('tenants', fn (Blueprint $t) => $t->dropColumn(['fbr_environment', 'fbr_token', 'fbr_business_activity', 'fbr_sector', 'fbr_auto_submit']));
    }
};
