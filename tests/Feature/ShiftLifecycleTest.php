<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Shifts\Models\Shift;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\Support\CreatesUsers;
use Tests\TestCase;

final class ShiftLifecycleTest extends TestCase
{
    use RefreshDatabase;
    use CreatesUsers;

    public function test_employer_can_post_a_shift_and_worker_can_apply(): void
    {
        $employer = $this->makeUser('employer');
        $worker = $this->makeUser('worker');

        Sanctum::actingAs($employer);
        $created = $this->postJson('/api/shifts', [
            'title' => 'Night Packer',
            'description' => 'Pack outbound orders.',
            'location_address' => '100 Test Ave',
            'shift_date' => now()->addDay()->toDateString(),
            'start_time' => '18:00:00',
            'end_time' => '23:00:00',
            'hourly_rate' => 21.5,
            'required_skills' => ['Customer Service'],
            'spots_available' => 2,
        ]);

        $created->assertCreated();
        $shiftId = $created->json('data.id');
        $this->assertNotEmpty($shiftId);
        $this->assertDatabaseHas('shifts', ['id' => $shiftId, 'title' => 'Night Packer']);

        Sanctum::actingAs($worker);
        $this->postJson('/api/shift-applications', [
            'shift_id' => $shiftId,
            'message' => 'I can work this shift.',
        ])->assertCreated();

        $this->assertDatabaseHas('shift_applications', [
            'shift_id' => $shiftId,
            'worker_id' => $worker->id,
            'status' => 'pending',
        ]);
    }

    public function test_worker_cannot_post_a_shift(): void
    {
        Sanctum::actingAs($this->makeUser('worker'));

        $this->postJson('/api/shifts', [
            'title' => 'Should Fail',
            'location_address' => '100 Test Ave',
            'shift_date' => now()->addDay()->toDateString(),
            'start_time' => '09:00:00',
            'end_time' => '17:00:00',
            'hourly_rate' => 18,
        ])->assertForbidden();

        $this->assertSame(0, Shift::query()->count());
    }
}
