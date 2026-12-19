<?php

use App\Http\Controllers\Api\{AdminController, AuthController, CompanyController, EnquiryController, GrindingBatchController,InvoiceController, OrderController, ProductController,SaleController,AnalysisController};
use App\Http\Middleware\RoleMiddleware as Role;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;


// ---- Public ----
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login'])->middleware('throttle:10,1');
Route::post('/2fa/verify', [AuthController::class, 'verifyTwoFactor'])->middleware('throttle:10,1');
Route::post('/email/resend', [AuthController::class, 'resendVerification'])->middleware('throttle:3,1');

// Public website
Route::get('/public/products', [ProductController::class, 'publicList']);
Route::post('/enquiries', [EnquiryController::class, 'store'])->middleware('throttle:5,1');

// Link inside the verification email (signed URL)
Route::get('/email/verify/{id}/{hash}', function (Request $r, $id, $hash) {
    $user = User::findOrFail($id);
    abort_unless(hash_equals(sha1($user->getEmailForVerification()), $hash), 403);
    if (! $user->hasVerifiedEmail()) $user->markEmailAsVerified();
    return redirect(config('company.frontend_url') . '/login?verified=1');
})->middleware('signed')->name('verification.verify');

// ---- Any logged-in user ----
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::get('/company', [CompanyController::class, 'show']);
    Route::put('/company', [CompanyController::class, 'save']);
    Route::get('/orders', [OrderController::class, 'index']);   // staff: all, user: own
    Route::post('/orders', [OrderController::class, 'store']);
    Route::get('/orders/{order}/invoice', [InvoiceController::class, 'download']);
    Route::get('/products', [ProductController::class, 'index']);
    

    // ---- Admin + Subadmin ----
    Route::middleware(Role::class . ':admin,subadmin')->group(function () {
        Route::get('/admin/stats', [AdminController::class, 'stats']);
        Route::get('/admin/users', [AdminController::class, 'users']);
        Route::patch('/orders/{order}', [OrderController::class, 'update']);
        Route::post('/products', [ProductController::class, 'store']);
        Route::get('/enquiries', [EnquiryController::class, 'index']);
        Route::patch('/enquiries/{enquiry}', [EnquiryController::class, 'update']);
        Route::put('/products/{product}', [ProductController::class, 'update']);
        Route::post('/products/{product}/stock', [ProductController::class, 'stock']);
        Route::get('/products/{product}/movements', [ProductController::class, 'movements']);
        Route::get('/grinding', [GrindingBatchController::class, 'index']);
        Route::post('/grinding', [GrindingBatchController::class, 'store']);
        Route::put('/grinding/{batch}', [GrindingBatchController::class, 'update']);
        Route::get('/sales', [SaleController::class, 'index']);
        Route::post('/sales', [SaleController::class, 'store']);
        Route::put('/sales/{sale}', [SaleController::class, 'update']);
        Route::get('/sales/batch-options', [SaleController::class, 'batchOptions']);
        Route::get('/sales/customers', [SaleController::class, 'customers']);
        Route::get('/sales/{sale}/pdf', [SaleController::class, 'pdf']);
                Route::get('/analysis/failed-batches', [AnalysisController::class, 'failed']);
        Route::get('/analysis/batches/{batch}', [AnalysisController::class, 'show']);
    });

    // ---- Admin only: create / edit / delete users and subadmins ----
    Route::middleware(Role::class . ':admin')->group(function () {
        Route::post('/admin/users', [AdminController::class, 'store']);
        Route::put('/admin/users/{user}', [AdminController::class, 'update']);
        Route::delete('/admin/users/{user}', [AdminController::class, 'destroy']);
        Route::delete('/products/{product}', [ProductController::class, 'destroy']);
        Route::delete('/grinding/{batch}', [GrindingBatchController::class, 'destroy']);
        Route::delete('/sales/{sale}', [SaleController::class, 'destroy']);
    });
    

});
