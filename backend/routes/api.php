<?php

use App\Http\Controllers\AuthController;
use App\Http\Controllers\BranchController;
use App\Http\Controllers\BusinessController;
use App\Http\Controllers\CustomerController;
use App\Http\Controllers\DashboardController;
use App\Http\Controllers\FbrSettingsController;
use App\Http\Controllers\FbrStatusController;
use App\Http\Controllers\FbrSubmissionController;
use App\Http\Controllers\HealthController;
use App\Http\Controllers\InvoiceController;
use App\Http\Controllers\PasswordResetController;
use App\Http\Controllers\SessionsController;
use App\Http\Controllers\TwoFactorController;
use App\Http\Controllers\ProductController;
use App\Http\Controllers\ReportController;
use App\Http\Controllers\SuperAdminController;
use App\Http\Controllers\SupplierController;
use Illuminate\Support\Facades\Route;

Route::get('/health', HealthController::class);

// Brute-force protection: 20 attempts per minute per IP.
Route::middleware('throttle:20,1')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
});
// Codes are also limited per code (5 wrong guesses), so these limits only slow down floods.
Route::middleware('throttle:10,1')->group(function () {
    Route::post('/login/two-factor', [TwoFactorController::class, 'verify']);
    Route::post('/login/two-factor/resend', [TwoFactorController::class, 'resend']);
    Route::post('/password/forgot', [PasswordResetController::class, 'forgot']);
    Route::post('/password/reset', [PasswordResetController::class, 'reset']);
});

Route::middleware('auth:sanctum')->group(function () {
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/me', [AuthController::class, 'me']);
    Route::put('/password', [AuthController::class, 'changePassword'])->middleware('throttle:10,1');
    Route::post('/password/code', [PasswordResetController::class, 'sendOwnCode'])->middleware('throttle:6,1');
    Route::put('/two-factor', [TwoFactorController::class, 'update'])->middleware('throttle:10,1');
    Route::get('/sessions', [SessionsController::class, 'index']);
    Route::delete('/sessions/others', [SessionsController::class, 'destroyOthers']);
    Route::delete('/sessions/{id}', [SessionsController::class, 'destroy']);
    Route::put('/me', [AuthController::class, 'updateProfile'])->middleware('throttle:20,1');
    Route::put('/me/photo', [AuthController::class, 'updatePhoto'])->middleware('throttle:20,1');
    Route::delete('/me/photo', [AuthController::class, 'deletePhoto']);
    Route::post('/email/verification-code', [AuthController::class, 'sendVerificationCode'])->middleware('throttle:6,1');
    Route::post('/email/verify', [AuthController::class, 'verifyEmail'])->middleware('throttle:10,1');

    Route::middleware('super_admin')->prefix('super-admin')->group(function () {
        Route::get('/overview', [SuperAdminController::class, 'overview']);
        Route::get('/tenants', [SuperAdminController::class, 'tenants']);
        Route::get('/tenants/{id}', [SuperAdminController::class, 'show']);
        Route::post('/tenants/{id}/approve', [SuperAdminController::class, 'approve']);
        Route::post('/tenants/{id}/suspend', [SuperAdminController::class, 'suspend']);
        Route::post('/tenants/{id}/reactivate', [SuperAdminController::class, 'reactivate']);
        Route::post('/tenants/{id}/email', [SuperAdminController::class, 'email'])->middleware('throttle:20,1');
        Route::delete('/tenants/{id}', [SuperAdminController::class, 'destroy']);
    });
});

Route::middleware(['auth:sanctum', 'tenant'])->group(function () {
    Route::get('/dashboard', DashboardController::class);

    Route::get('/business', [BusinessController::class, 'show']);
    Route::put('/business', [BusinessController::class, 'update']);

    Route::apiResource('customers', CustomerController::class)->parameters(['customers' => 'id']);
    Route::apiResource('suppliers', SupplierController::class)->parameters(['suppliers' => 'id']);
    Route::apiResource('products', ProductController::class)->parameters(['products' => 'id']);
    Route::apiResource('branches', BranchController::class)->parameters(['branches' => 'id']);

    Route::apiResource('invoices', InvoiceController::class)->parameters(['invoices' => 'id']);
    Route::post('/invoices/{id}/issue', [InvoiceController::class, 'issue'])->middleware('verified_email');
    Route::post('/invoices/{id}/void', [InvoiceController::class, 'void']);
    Route::post('/invoices/{id}/payments', [InvoiceController::class, 'recordPayment']);
    Route::post('/invoices/{id}/fbr-validate', [FbrSubmissionController::class, 'validateInvoice'])->middleware('throttle:30,1');
    Route::post('/invoices/{id}/fbr-submit', [FbrSubmissionController::class, 'submit'])->middleware(['throttle:30,1', 'verified_email']);
    Route::get('/invoices/{id}/fbr-history', [FbrSubmissionController::class, 'history']);
    Route::get('/integrations/fbr/status', FbrStatusController::class);
    Route::put('/integrations/fbr', [FbrSettingsController::class, 'update']);
    Route::get('/integrations/fbr/reference/{list}', [FbrSettingsController::class, 'reference']);

    Route::get('/reports/overview', [ReportController::class, 'overview']);
    Route::get('/reports/sales', [ReportController::class, 'sales']);
    Route::get('/reports/tax', [ReportController::class, 'tax']);
    Route::get('/reports/receivables', [ReportController::class, 'receivables']);
});
