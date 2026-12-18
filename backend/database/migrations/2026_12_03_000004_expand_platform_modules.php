<?php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
 public function up(): void {
  Schema::table('tenants', function(Blueprint $t) {
   $t->string('province')->nullable();
   $t->string('business_type')->nullable();
   $t->string('industry')->nullable();
   $t->string('website')->nullable();
   $t->jsonb('settings')->nullable();
   $t->text('address')->nullable();
   $t->string('city')->nullable();
  });
  Schema::create('expenses', function(Blueprint $t) {
   $t->uuid('id')->primary(); $t->uuid('tenant_id')->index(); $t->uuid('branch_id')->nullable()->index();
   $t->string('reference')->nullable(); $t->string('category'); $t->string('vendor')->nullable();
   $t->text('description')->nullable(); $t->decimal('amount',18,2); $t->date('expense_date');
   $t->string('payment_method')->nullable(); $t->timestamps();
   $t->foreign('tenant_id')->references('id')->on('tenants');
  });
  Schema::create('stock_movements', function(Blueprint $t) {
   $t->uuid('id')->primary(); $t->uuid('tenant_id')->index(); $t->uuid('product_id')->index();
   $t->uuid('branch_id')->nullable()->index(); $t->string('movement_type');
   $t->decimal('quantity',18,4); $t->string('reference')->nullable(); $t->timestamp('movement_at');
   $t->timestamps(); $t->foreign('tenant_id')->references('id')->on('tenants');
   $t->foreign('product_id')->references('id')->on('products');
  });
  Schema::create('credit_notes', function(Blueprint $t) {
   $t->uuid('id')->primary(); $t->uuid('tenant_id')->index(); $t->uuid('invoice_id')->index();
   $t->string('note_number'); $t->date('issue_date'); $t->decimal('net_amount',18,2);
   $t->decimal('tax_amount',18,2)->default(0); $t->string('reason'); $t->string('status')->default('draft');
   $t->timestamps(); $t->foreign('tenant_id')->references('id')->on('tenants');
   $t->foreign('invoice_id')->references('id')->on('invoices');
  });
  Schema::create('debit_notes', function(Blueprint $t) {
   $t->uuid('id')->primary(); $t->uuid('tenant_id')->index(); $t->uuid('invoice_id')->index();
   $t->string('note_number'); $t->date('issue_date'); $t->decimal('net_amount',18,2);
   $t->decimal('tax_amount',18,2)->default(0); $t->string('reason'); $t->string('status')->default('draft');
   $t->timestamps(); $t->foreign('tenant_id')->references('id')->on('tenants');
   $t->foreign('invoice_id')->references('id')->on('invoices');
  });
  Schema::create('payments_received', function(Blueprint $t) {
   $t->uuid('id')->primary(); $t->uuid('tenant_id')->index(); $t->uuid('invoice_id')->index();
   $t->string('receipt_number'); $t->date('payment_date'); $t->decimal('amount',18,2);
   $t->string('method'); $t->string('reference')->nullable(); $t->text('notes')->nullable(); $t->uuid('recorded_by')->nullable(); $t->string('status')->default('received');
   $t->timestamps(); $t->foreign('tenant_id')->references('id')->on('tenants');
   $t->foreign('invoice_id')->references('id')->on('invoices');
  });
 }
 public function down(): void {
  foreach(['payments_received','debit_notes','credit_notes','stock_movements','expenses'] as $table) Schema::dropIfExists($table);
  Schema::table('tenants', function(Blueprint $t) { $t->dropColumn(['province','business_type','industry','website','settings','address','city']); });
 }
};
