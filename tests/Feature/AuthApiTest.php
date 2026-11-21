<?php

declare(strict_types=1);

namespace Tests\Feature;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Support\CreatesUsers;
use Tests\TestCase;

final class AuthApiTest extends TestCase
{
    use RefreshDatabase;
    use CreatesUsers;

    public function test_register_and_login_return_a_token(): void
    {
        $register = $this->postJson('/api/auth/register', [
            'email' => 'new.worker@example.com',
            'password' => 'password',
            'first_name' => 'Sam',
            'last_name' => 'Worker',
            'role' => 'worker',
        ]);

        $register->assertCreated()
            ->assertJsonPath('data.user.email', 'new.worker@example.com')
            ->assertJsonStructure(['data' => ['token', 'user']]);

        $login = $this->postJson('/api/auth/login', [
            'email' => 'new.worker@example.com',
            'password' => 'password',
        ]);

        $login->assertOk()->assertJsonStructure(['data' => ['token', 'user']]);
    }

    public function test_me_requires_authentication(): void
    {
        $this->getJson('/api/auth/me')->assertUnauthorized();
    }

    public function test_authenticated_user_can_fetch_me(): void
    {
        $user = $this->makeUser('worker');
        Sanctum::actingAs($user);

        $this->getJson('/api/auth/me')
            ->assertOk()
            ->assertJsonPath('data.email', $user->email);
    }

    public function test_invalid_login_is_rejected(): void
    {
        $this->makeUser('employer', ['email' => 'boss@example.com']);

        $this->postJson('/api/auth/login', [
            'email' => 'boss@example.com',
            'password' => 'wrong-password',
        ])->assertUnauthorized();
    }
}
