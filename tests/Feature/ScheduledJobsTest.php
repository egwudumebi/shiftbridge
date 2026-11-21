<?php

declare(strict_types=1);

namespace Tests\Feature;

use App\Modules\Messaging\Models\Notification;
use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Models\ShiftApplication;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\Support\CreatesUsers;
use Tests\TestCase;

final class ScheduledJobsTest extends TestCase
{
    use RefreshDatabase;
    use CreatesUsers;

    public function test_detect_no_shows_marks_missed_check_ins(): void
    {
        $employer = $this->makeUser('employer');
        $worker = $this->makeUser('worker');

        $shift = Shift::query()->create([
            'employer_id' => $employer->id,
            'title' => 'Morning Unload',
            'location_address' => '9 Dock Rd',
            'shift_date' => now()->toDateString(),
            'start_time' => now()->subHours(2)->format('H:i:s'),
            'end_time' => now()->addHours(4)->format('H:i:s'),
            'hourly_rate' => 19,
            'status' => 'filled',
            'spots_available' => 1,
            'spots_filled' => 1,
            'payment_status' => 'unpaid',
        ]);

        $application = ShiftApplication::query()->create([
            'shift_id' => $shift->id,
            'worker_id' => $worker->id,
            'status' => 'approved',
        ]);

        $this->artisan('shiftbridge:detect-no-shows')->assertSuccessful();

        $this->assertDatabaseHas('shift_applications', [
            'id' => $application->id,
            'status' => 'no_show',
        ]);
        $this->assertDatabaseHas('attendance', [
            'worker_id' => $worker->id,
            'shift_id' => $shift->id,
            'status' => 'no_show',
        ]);
    }

    public function test_send_reminders_notifies_before_check_in(): void
    {
        $employer = $this->makeUser('employer');
        $worker = $this->makeUser('worker');

        $shift = Shift::query()->create([
            'employer_id' => $employer->id,
            'title' => 'Soon Shift',
            'location_address' => '1 Main St',
            'shift_date' => now()->toDateString(),
            'start_time' => now()->addMinutes(10)->format('H:i:s'),
            'end_time' => now()->addHours(6)->format('H:i:s'),
            'hourly_rate' => 18,
            'status' => 'filled',
            'spots_available' => 1,
            'spots_filled' => 1,
            'payment_status' => 'unpaid',
        ]);

        ShiftApplication::query()->create([
            'shift_id' => $shift->id,
            'worker_id' => $worker->id,
            'status' => 'approved',
        ]);

        $this->artisan('shiftbridge:send-reminders')->assertSuccessful();

        $this->assertTrue(
            Notification::query()
                ->where('user_id', $worker->id)
                ->where('type', 'check_in_reminder')
                ->exists()
        );
    }
}
