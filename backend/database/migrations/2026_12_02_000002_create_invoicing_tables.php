<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        // One counter per tenant per series (e.g. "INV-2026-27", "RCPT-2026-27").
        Schema::create('tenant_sequences', function (Blueprint $t) {
            $t->uuid('tenant_id');
            $t->string('series', 40);
            $t->unsignedBigInteger('last_number')->default(0);
            $t->primary(['tenant_id', 'series']);
            $t->foreign('tenant_id')->references('id')->on('tenants')->cascadeOnDelete();
        });

        Schema::create('invoices', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('tenant_id')->index();
            $t->uuid('customer_id')->index();
            // Assigned only when the invoice is issued, so drafts never leave gaps in the legal sequence.
            $t->string('invoice_number')->nullable();
            $t->char('currency', 3)->default('PKR');
            $t->date('issue_date');
            $t->date('due_date')->nullable();
            $t->string('status')->default('draft'); // draft, issued, partially_paid, paid, voided
            $t->decimal('subtotal', 18, 2);
            $t->decimal('tax_total', 18, 2);
            $t->decimal('grand_total', 18, 2);
            $t->decimal('amount_paid', 18, 2)->default(0);
            $t->text('notes')->nullable();
            $t->timestamp('issued_at')->nullable();
            $t->timestamps();
            $t->unique(['tenant_id', 'invoice_number']);
            $t->foreign('tenant_id')->references('id')->on('tenants');
            $t->foreign('customer_id')->references('id')->on('customers');
        });

        Schema::create('invoice_items', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('invoice_id')->index();
            $t->uuid('product_id')->nullable()->index();
            $t->string('description', 500);
            $t->decimal('quantity', 18, 4);
            $t->decimal('unit_price', 18, 4);
            $t->decimal('tax_rate', 8, 4);
            $t->decimal('line_subtotal', 18, 2);
            $t->decimal('tax_amount', 18, 2);
            $t->decimal('line_total', 18, 2);
            $t->string('hs_code')->nullable();
            $t->string('uom')->nullable();
            $t->timestamps();
            $t->foreign('invoice_id')->references('id')->on('invoices')->cascadeOnDelete();
        });

        Schema::create('fbr_submissions', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('tenant_id')->index();
            $t->uuid('invoice_id')->index();
            $t->string('provider')->default('haball');
            $t->string('status')->default('queued');
            $t->string('idempotency_key')->unique();
            $t->jsonb('request_payload')->nullable();
            $t->jsonb('response_payload')->nullable();
            $t->string('provider_reference')->nullable();
            $t->text('error_message')->nullable();
            $t->timestamps();
            $t->foreign('tenant_id')->references('id')->on('tenants');
            $t->foreign('invoice_id')->references('id')->on('invoices');
        });

        Schema::create('audit_logs', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('tenant_id')->nullable()->index();
            $t->uuid('user_id')->nullable()->index();
            $t->string('event');
            $t->string('subject_type')->nullable();
            $t->string('subject_id')->nullable();
            $t->jsonb('metadata')->nullable();
            $t->string('ip_address', 45)->nullable();
            $t->timestamps();
            $t->foreign('tenant_id')->references('id')->on('tenants');
        });
    }

    public function down(): void
    {
        foreach (['audit_logs', 'fbr_submissions', 'invoice_items', 'invoices', 'tenant_sequences'] as $table) {
            Schema::dropIfExists($table);
        }
    }
};
