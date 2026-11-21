<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Models\ShiftApplication;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Support\CreatesUsers;
use Tests\TestCase;

final class PaymentEscrowTest extends TestCase
{
    use RefreshDatabase;
    use CreatesUsers;

    public function test_escrow_without_stripe_holds_and_approves_the_worker(): void
    {
        $employer = $this->makeUser('employer');
        $worker = $this->makeUser('worker');

        $shift = Shift::query()->create([
            'employer_id' => $employer->id,
            'title' => 'Dock Loader',
            'location_address' => '12 Pier St',
            'shift_date' => now()->addDay()->toDateString(),
            'start_time' => '08:00:00',
            'end_time' => '16:00:00',
            'hourly_rate' => 20,
            'status' => 'open',
            'spots_available' => 1,
            'spots_filled' => 0,
            'payment_status' => 'unpaid',
        ]);

        $application = ShiftApplication::query()->create([
            'shift_id' => $shift->id,
            'worker_id' => $worker->id,
            'status' => 'pending',
        ]);

        Sanctum::actingAs($employer);
        $response = $this->postJson('/api/payments/escrow', [
            'shift_id' => $shift->id,
            'worker_id' => $worker->id,
            'application_id' => $application->id,
        ]);

        $response->assertOk()
            ->assertJsonPath('data.held', true)
            ->assertJsonPath('data.url', null);

        $this->assertDatabaseHas('payments', [
            'shift_id' => $shift->id,
            'worker_id' => $worker->id,
            'status' => 'paid',
            'escrow_status' => 'held',
        ]);
        $this->assertDatabaseHas('shift_applications', [
            'id' => $application->id,
            'status' => 'approved',
        ]);
    }
}
