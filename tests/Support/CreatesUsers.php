<?php

declare(strict_types=1);

namespace Tests\Support;

use App\Models\User;
use App\Modules\Core\Models\Profile;
use App\Modules\Core\Models\UserRole;

trait CreatesUsers
{
    protected function makeUser(string $role, array $overrides = []): User
    {
        $email = $overrides['email'] ?? fake()->unique()->safeEmail();

        $user = User::query()->create([
            'email' => $email,
            'password' => $overrides['password'] ?? 'password',
            'email_verified_at' => now(),
        ]);

        Profile::query()->create([
            'user_id' => $user->id,
            'email' => $email,
            'first_name' => $overrides['first_name'] ?? 'Test',
            'last_name' => $overrides['last_name'] ?? ucfirst($role),
            'company_name' => $overrides['company_name'] ?? ($role === 'employer' ? 'Test Co' : null),
            'skills' => $overrides['skills'] ?? ($role === 'worker' ? ['Customer Service'] : null),
            'phone' => $overrides['phone'] ?? null,
        ]);

        UserRole::query()->create([
            'user_id' => $user->id,
            'role' => $role,
        ]);

        return $user->load(['profile', 'userRoles']);
    }
}
