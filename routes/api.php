<?php

use App\Modules\Admin\Controllers\AdminDashboardController;
use App\Modules\Content\Controllers\BlogController;
use App\Modules\Core\Auth\Controllers\AuthController;
use App\Modules\Core\Auth\Controllers\MfaController;
use App\Modules\Core\Controllers\MapboxController;
use App\Modules\Core\Controllers\PlatformSettingController;
use App\Modules\Core\Controllers\ProfileController;
use App\Modules\Core\Dashboard\Controllers\EmployerDashboardController;
use App\Modules\Core\Dashboard\Controllers\WorkerDashboardController;
use App\Modules\Messaging\Controllers\MessageController;
use App\Modules\Messaging\Controllers\NotificationController;
use App\Modules\Payments\Controllers\DisputeController;
use App\Modules\Payments\Controllers\PaymentController;
use App\Modules\Payments\Controllers\StripeWebhookController;
use App\Modules\Referrals\Controllers\ReferralController;
use App\Modules\Shifts\Controllers\AttendanceController;
use App\Modules\Shifts\Controllers\BroadcastController;
use App\Modules\Shifts\Controllers\RatingController;
use App\Modules\Shifts\Controllers\ShiftApplicationController;
use App\Modules\Shifts\Controllers\ShiftController;
use App\Modules\Shifts\Controllers\ShiftTemplateController;
use App\Modules\Workers\Controllers\VerificationController;
use App\Modules\Workers\Controllers\WorkerController;
use Illuminate\Support\Facades\Route;

Route::prefix('auth')->group(function () {
    Route::post('register', [AuthController::class, 'register'])->middleware(['throttle:10,1']);
    Route::post('login', [AuthController::class, 'login'])->middleware(['throttle:20,1']);
    Route::post('forgot-password', [AuthController::class, 'forgotPassword'])->middleware(['throttle:5,1']);
    Route::post('reset-password', [AuthController::class, 'resetPassword'])->middleware(['throttle:5,1']);
    Route::post('mfa/challenge', [MfaController::class, 'challenge'])->middleware(['throttle:20,1']);
    Route::post('mfa/reset-request', [MfaController::class, 'requestReset'])->middleware(['throttle:5,1']);
    Route::post('mfa/reset', [MfaController::class, 'reset'])->middleware(['throttle:5,1']);

    Route::middleware('auth:sanctum')->group(function () {
        Route::post('logout', [AuthController::class, 'logout'])->middleware(['throttle:60,1']);
        Route::post('change-password', [AuthController::class, 'changePassword'])->middleware(['throttle:10,1']);
        Route::get('me', [AuthController::class, 'me']);
        Route::get('mfa', [MfaController::class, 'status']);
        Route::post('mfa/enroll', [MfaController::class, 'enroll'])->middleware(['throttle:10,1']);
        Route::post('mfa/confirm', [MfaController::class, 'confirm'])->middleware(['throttle:10,1']);
        Route::post('mfa/disable', [MfaController::class, 'disable'])->middleware(['throttle:10,1']);
        Route::post('mfa/backup-codes', [MfaController::class, 'rotateBackupCodes'])->middleware(['throttle:10,1']);
    });
});

Route::get('blog', [BlogController::class, 'index']);
Route::get('blog/{slug}', [BlogController::class, 'show']);
Route::get('platform-settings', [PlatformSettingController::class, 'index']);
Route::put('platform-settings', [PlatformSettingController::class, 'update'])->middleware(['auth:sanctum', 'role:admin,super_admin']);
Route::get('mapbox-token', [MapboxController::class, 'token']);
Route::post('stripe/webhook', [StripeWebhookController::class, 'handle'])->middleware('throttle:120,1');

Route::middleware('auth:sanctum')->group(function () {
    Route::get('profile', [ProfileController::class, 'show']);
    Route::put('profile', [ProfileController::class, 'update']);

    Route::get('worker/dashboard', [WorkerDashboardController::class, 'show'])->middleware('role:worker,admin,super_admin');
    Route::get('employer/dashboard', [EmployerDashboardController::class, 'show'])->middleware('role:employer,admin,super_admin');
    Route::get('employer/workers', [WorkerController::class, 'directory'])->middleware('role:employer,admin,super_admin');
    Route::post('employer/workers/recalculate', [WorkerController::class, 'recalculate'])->middleware('role:employer,admin,super_admin');
    Route::get('employer/payments-board', [PaymentController::class, 'employerBoard'])->middleware('role:employer,admin,super_admin');
    Route::get('workers/{worker}', [WorkerController::class, 'show']);

    Route::get('notifications', [NotificationController::class, 'index']);
    Route::post('notifications/{notification}/read', [NotificationController::class, 'markRead']);
    Route::post('notifications/read-all', [NotificationController::class, 'markAllRead']);

    Route::get('messages/unread-count', [MessageController::class, 'unreadCount']);
    Route::get('conversations', [MessageController::class, 'conversations']);
    Route::post('conversations', [MessageController::class, 'storeConversation'])->middleware('throttle:30,1');
    Route::get('conversations/{conversation}/messages', [MessageController::class, 'messages']);
    Route::post('conversations/{conversation}/messages', [MessageController::class, 'send'])->middleware('throttle:60,1');

    Route::get('shifts', [ShiftController::class, 'index']);
    Route::post('shifts', [ShiftController::class, 'store'])->middleware(['role:employer,admin,super_admin', 'throttle:30,1']);
    Route::get('shifts/{shift}', [ShiftController::class, 'show']);
    Route::put('shifts/{shift}', [ShiftController::class, 'update'])->middleware('role:employer,admin,super_admin');
    Route::delete('shifts/{shift}', [ShiftController::class, 'destroy'])->middleware('role:employer,admin,super_admin');
    Route::post('shifts/{shift}/complete', [ShiftController::class, 'complete'])->middleware('role:employer,admin,super_admin');
    Route::get('broadcasts', [BroadcastController::class, 'summary'])->middleware('role:employer,admin,super_admin');
    Route::get('shifts/{shift}/broadcast', [BroadcastController::class, 'show'])->middleware('role:employer,admin,super_admin');
    Route::post('shifts/{shift}/broadcast', [BroadcastController::class, 'start'])->middleware('role:employer,admin,super_admin');
    Route::post('shifts/{shift}/broadcast/cancel', [BroadcastController::class, 'cancel'])->middleware('role:employer,admin,super_admin');
    Route::put('shifts/{shift}/broadcast', [BroadcastController::class, 'settings'])->middleware('role:employer,admin,super_admin');
    Route::get('shifts/{shift}/broadcast/analytics', [BroadcastController::class, 'analytics'])->middleware('role:employer,admin,super_admin');

    Route::get('shift-applications', [ShiftApplicationController::class, 'index']);
    Route::post('shift-applications', [ShiftApplicationController::class, 'store'])->middleware(['role:worker', 'throttle:30,1']);
    Route::post('shift-applications/{shiftApplication}/status', [ShiftApplicationController::class, 'updateStatus']);

    Route::get('attendance', [AttendanceController::class, 'index']);
    Route::post('attendance/check-in', [AttendanceController::class, 'checkIn'])->middleware(['role:worker', 'throttle:20,1']);
    Route::post('attendance/check-out', [AttendanceController::class, 'checkOut'])->middleware(['role:worker', 'throttle:20,1']);

    Route::get('ratings', [RatingController::class, 'index']);
    Route::post('ratings', [RatingController::class, 'store'])->middleware('role:employer,admin,super_admin');

    Route::get('payments', [PaymentController::class, 'index']);
    Route::post('payments/escrow', [PaymentController::class, 'collectEscrow'])->middleware(['role:employer,admin,super_admin', 'throttle:payments']);
    Route::post('payments/pay-shift', [PaymentController::class, 'payShift'])->middleware(['role:employer,admin,super_admin', 'throttle:payments']);
    Route::post('payments/confirm-checkout', [PaymentController::class, 'confirmCheckout'])->middleware(['role:employer,admin,super_admin', 'throttle:payments']);
    Route::post('payments/{payment}/release', [PaymentController::class, 'release'])->middleware('throttle:payments');
    Route::post('shift-templates', [ShiftTemplateController::class, 'generate'])->middleware(['role:employer,admin,super_admin', 'throttle:20,1']);
    Route::get('stripe/connect', [PaymentController::class, 'connectStatus']);
    Route::post('stripe/connect', [PaymentController::class, 'connectOnboard'])->middleware('throttle:10,1');

    Route::get('disputes', [DisputeController::class, 'index']);
    Route::post('disputes', [DisputeController::class, 'store'])->middleware('throttle:20,1');
    Route::post('disputes/evidence', [DisputeController::class, 'uploadEvidence'])->middleware('throttle:uploads');
    Route::put('disputes/{dispute}', [DisputeController::class, 'update'])->middleware('role:admin,super_admin');

    Route::get('referrals', [ReferralController::class, 'index']);
    Route::post('referrals/generate', [ReferralController::class, 'generate']);

    Route::get('verification', [VerificationController::class, 'show']);
    Route::put('verification', [VerificationController::class, 'upsert']);
    Route::post('verification/upload', [VerificationController::class, 'upload'])->middleware('throttle:uploads');

    Route::middleware('role:admin,super_admin')->prefix('admin')->group(function () {
        Route::get('dashboard', [AdminDashboardController::class, 'show']);
        Route::get('users', [AdminDashboardController::class, 'users']);
        Route::post('users/role', [AdminDashboardController::class, 'setRole']);
        Route::post('users/admin', [AdminDashboardController::class, 'createAdmin']);
        Route::get('alerts', [AdminDashboardController::class, 'alerts']);
        Route::post('alerts/{alert}/read', [AdminDashboardController::class, 'markAlertRead']);
        Route::get('locations', [AdminDashboardController::class, 'locations']);
        Route::get('blog', [BlogController::class, 'adminIndex']);
        Route::post('blog', [BlogController::class, 'store']);
        Route::put('blog/{blogPost}', [BlogController::class, 'update']);
        Route::delete('blog/{blogPost}', [BlogController::class, 'destroy']);
        Route::get('verifications', [VerificationController::class, 'adminIndex']);
        Route::put('verifications/{verification}', [VerificationController::class, 'adminUpdate']);
        Route::get('referrals', [ReferralController::class, 'adminIndex']);
        Route::post('workers/recalculate', [WorkerController::class, 'recalculate']);
    });
});
