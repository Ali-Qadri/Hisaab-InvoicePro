<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('invoices', function (Blueprint $t) {
            $t->uuid('branch_id')->nullable()->index();
        });
        Schema::create('invoice_tax_lines', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('tenant_id')->index();
            $t->uuid('invoice_id')->index();
            $t->uuid('branch_id')->nullable()->index();
            $t->string('authority', 10); // FBR, SRB, PRA, KPRA or BRA
            $t->string('tax_type', 50);
            $t->date('tax_date')->index();
            $t->decimal('taxable_value',18,2)->default(0);
            $t->decimal('tax_rate',8,4)->default(0);
            $t->decimal('tax_amount',18,2)->default(0);
            $t->string('scenario_code')->nullable();
            $t->timestamps();
            $t->foreign('tenant_id')->references('id')->on('tenants');
            $t->foreign('invoice_id')->references('id')->on('invoices');
        });
        Schema::create('authority_submissions', function (Blueprint $t) {
            $t->uuid('id')->primary();
            $t->uuid('tenant_id')->index();
            $t->uuid('invoice_id')->index();
            $t->string('authority',10); // FBR, SRB, PRA, KPRA or BRA
            $t->string('provider')->nullable();
            $t->string('status',30)->default('queued');
            $t->string('idempotency_key')->unique();
            $t->string('authority_reference')->nullable();
            $t->jsonb('request_payload')->nullable();
            $t->jsonb('response_payload')->nullable();
            $t->text('error_message')->nullable();
            $t->timestamp('submitted_at')->nullable()->index();
            $t->timestamps();
            $t->foreign('tenant_id')->references('id')->on('tenants');
            $t->foreign('invoice_id')->references('id')->on('invoices');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('authority_submissions');
        Schema::dropIfExists('invoice_tax_lines');
        Schema::table('invoices', function (Blueprint $t) { $t->dropColumn('branch_id'); });
    }
};
