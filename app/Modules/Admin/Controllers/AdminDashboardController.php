<?php

declare(strict_types=1);

namespace App\Modules\Admin\Controllers;

use App\Models\User;
use App\Modules\Content\Models\BlogPost;
use App\Modules\Core\Http\Responses\ApiResponse;
use App\Modules\Core\Models\Profile;
use App\Modules\Core\Models\UserRole;
use App\Modules\Messaging\Models\SystemAlert;
use App\Modules\Payments\Models\Payment;
use App\Modules\Referrals\Models\Commission;
use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Models\ShiftApplication;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

final class AdminDashboardController
{
    public function show(): JsonResponse
    {
        $totalWorkers = UserRole::query()->where('role', 'worker')->count();
        $totalEmployers = UserRole::query()->where('role', 'employer')->count();
        $activeShifts = Shift::query()->whereIn('status', ['open', 'filled', 'in_progress'])->count();
        $completedShifts = Shift::query()->where('status', 'completed')->count();
        $totalRevenue = (float) Payment::query()->whereIn('status', ['paid', 'transferred'])->sum('platform_fee');
        $referralPayouts = (float) Commission::query()->sum('commission_amount');
        $pendingPayments = Payment::query()->where('status', 'pending')->count();

        $alerts = SystemAlert::query()->orderByDesc('created_at')->limit(10)->get();
        $recentApps = ShiftApplication::query()->with(['shift', 'worker.profile'])->orderByDesc('applied_at')->limit(5)->get();
        $recentPayments = Payment::query()->with('shift')->orderByDesc('created_at')->limit(5)->get();

        $activity = [];
        foreach ($alerts as $alert) {
            $activity[] = [
                'id' => (string) $alert->id,
                'type' => 'alert',
                'message' => $alert->title.': '.$alert->message,
                'time' => $alert->created_at?->toIso8601String(),
                'severity' => $alert->severity,
            ];
        }
        foreach ($recentApps as $app) {
            $name = trim(($app->worker?->profile?->first_name ?? '').' '.($app->worker?->profile?->last_name ?? ''));
            $activity[] = [
                'id' => (string) $app->id,
                'type' => 'application',
                'message' => ($name ?: 'A worker').' applied for '.($app->shift?->title ?? 'a shift'),
                'time' => $app->applied_at?->toIso8601String(),
            ];
        }
        foreach ($recentPayments as $payment) {
            $activity[] = [
                'id' => (string) $payment->id,
                'type' => 'payment',
                'message' => 'Payment $'.number_format((float) $payment->amount, 2).' for '.($payment->shift?->title ?? 'a shift'),
                'time' => $payment->created_at?->toIso8601String(),
            ];
        }

        usort($activity, fn ($a, $b) => strcmp((string) ($b['time'] ?? ''), (string) ($a['time'] ?? '')));

        return ApiResponse::success([
            'stats' => [
                'totalUsers' => $totalWorkers + $totalEmployers,
                'totalWorkers' => $totalWorkers,
                'totalEmployers' => $totalEmployers,
                'activeShifts' => $activeShifts,
                'completedShifts' => $completedShifts,
                'totalRevenue' => $totalRevenue,
                'referralPayouts' => $referralPayouts,
                'pendingPayments' => $pendingPayments,
            ],
            'pending_actions' => [
                'pendingApplications' => ShiftApplication::query()->where('status', 'pending')->count(),
                'pendingPayments' => $pendingPayments,
                'unverifiedWorkers' => Profile::query()->where('is_verified', false)->count(),
                'openShifts' => Shift::query()->where('status', 'open')->count(),
            ],
            'recent_activity' => array_slice($activity, 0, 15),
            'alerts' => $alerts,
        ]);
    }

    public function users(Request $request): JsonResponse
    {
        $profiles = Profile::query()->orderByDesc('created_at')->limit(200)->get();
        $roles = UserRole::query()->get()->groupBy('user_id');

        $users = $profiles->map(function (Profile $profile) use ($roles) {
            $userRoles = $roles->get($profile->user_id)?->pluck('role')->values()->all() ?? [];

            return [
                ...$profile->toArray(),
                'roles' => $userRoles,
                'role' => $userRoles[0] ?? null,
            ];
        });

        return ApiResponse::success($users);
    }

    public function setRole(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'user_id' => ['required', 'uuid', 'exists:users,id'],
            'role' => ['required', 'in:worker,employer,admin,super_admin'],
            'action' => ['required', 'in:add,remove'],
        ]);

        if ($validated['action'] === 'add') {
            UserRole::query()->firstOrCreate([
                'user_id' => $validated['user_id'],
                'role' => $validated['role'],
            ]);
        } else {
            UserRole::query()
                ->where('user_id', $validated['user_id'])
                ->where('role', $validated['role'])
                ->delete();
        }

        return ApiResponse::success(['ok' => true]);
    }

    public function alerts(Request $request): JsonResponse
    {
        $query = SystemAlert::query()->orderByDesc('created_at');
        if ($request->boolean('unread')) {
            $query->where('is_read', false);
        }

        return ApiResponse::success($query->limit(100)->get());
    }

    public function markAlertRead(Request $request, SystemAlert $alert): JsonResponse
    {
        $alert->is_read = true;
        $alert->read_at = now();
        $alert->read_by = $request->user()->id;
        $alert->save();

        return ApiResponse::success($alert);
    }

    public function locations(): JsonResponse
    {
        $shifts = Shift::query()
            ->whereNotNull('location_lat')
            ->whereNotNull('location_lng')
            ->orderByDesc('shift_date')
            ->limit(200)
            ->get(['id', 'title', 'location_address', 'location_lat', 'location_lng', 'status', 'shift_date']);

        return ApiResponse::success($shifts);
    }

    public function createAdmin(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'email' => ['required', 'email'],
            'password' => ['required', 'string', 'min:6'],
            'first_name' => ['required', 'string'],
            'last_name' => ['required', 'string'],
        ]);

        if (User::query()->where('email', $validated['email'])->exists()) {
            return ApiResponse::error('ALREADY_EXISTS', 'User already exists.', 422);
        }

        $user = User::query()->create([
            'email' => $validated['email'],
            'password' => $validated['password'],
            'email_verified_at' => now(),
        ]);

        Profile::query()->create([
            'user_id' => $user->id,
            'email' => $validated['email'],
            'first_name' => $validated['first_name'],
            'last_name' => $validated['last_name'],
        ]);

        UserRole::query()->create([
            'user_id' => $user->id,
            'role' => 'admin',
        ]);

        return ApiResponse::success($user->load('profile'), status: 201);
    }
}
