<?php

namespace Database\Seeders;

use App\Models\User;
use App\Modules\Core\Models\PlatformSetting;
use App\Modules\Core\Models\Profile;
use App\Modules\Core\Models\UserRole;
use App\Modules\Referrals\Models\Referral;
use App\Modules\Shifts\Models\Shift;
use App\Modules\Shifts\Models\ShiftApplication;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $defaults = [
            'platform_fee_percent' => 10,
            'referral_commission_percent' => 50,
            'min_hourly_rate' => 15,
            'max_hourly_rate' => 100,
            'auto_approve_workers' => false,
            'auto_approve_employers' => false,
            'maintenance_mode' => false,
            'support_email' => 'support@shiftbridge.com',
        ];

        foreach ($defaults as $key => $value) {
            PlatformSetting::query()->firstOrCreate(
                ['key' => $key],
                ['value' => $value],
            );
        }

        $worker = $this->ensureUser(
            email: 'worker@shiftbridge.test',
            firstName: 'Alex',
            lastName: 'Walker',
            role: 'worker',
        );

        $employer = $this->ensureUser(
            email: 'employer@shiftbridge.test',
            firstName: 'Jordan',
            lastName: 'Reed',
            role: 'employer',
            companyName: 'Harbor Logistics',
        );

        $this->ensureUser(
            email: 'admin@shiftbridge.test',
            firstName: 'Morgan',
            lastName: 'Admin',
            role: 'super_admin',
        );

        if (! Shift::query()->where('employer_id', $employer->id)->exists()) {
            $shifts = [
            [
                'title' => 'Warehouse Picker — Evening',
                'description' => 'Pick and pack orders for next-day delivery. Comfortable with lifting 50+ lbs.',
                'location_address' => '120 Harbor Ave, Portland, OR',
                'location_lat' => 45.5152,
                'location_lng' => -122.6784,
                'shift_date' => now()->addDay()->toDateString(),
                'start_time' => '16:00:00',
                'end_time' => '22:00:00',
                'hourly_rate' => 22.50,
                'required_skills' => ['Lifting (50+ lbs)', 'Customer Service'],
                'is_urgent' => true,
                'spots_available' => 3,
            ],
            [
                'title' => 'Event Setup Crew',
                'description' => 'Help set up tables, signage, and AV for a weekend conference.',
                'location_address' => '88 Convention Way, Portland, OR',
                'location_lat' => 45.5289,
                'location_lng' => -122.6810,
                'shift_date' => now()->addDays(3)->toDateString(),
                'start_time' => '07:00:00',
                'end_time' => '15:00:00',
                'hourly_rate' => 20.00,
                'required_skills' => ['Customer Service'],
                'is_urgent' => false,
                'spots_available' => 4,
            ],
            [
                'title' => 'Retail Floor Support',
                'description' => 'Restock shelves and assist customers during a weekend sale.',
                'location_address' => '410 Market St, Portland, OR',
                'location_lat' => 45.5207,
                'location_lng' => -122.6773,
                'shift_date' => now()->addDays(5)->toDateString(),
                'start_time' => '10:00:00',
                'end_time' => '18:00:00',
                'hourly_rate' => 18.75,
                'required_skills' => ['Customer Service', 'Cash Handling'],
                'is_urgent' => false,
                'spots_available' => 2,
            ],
        ];

        foreach ($shifts as $shift) {
            Shift::query()->create([
                ...$shift,
                'employer_id' => $employer->id,
                'status' => 'open',
                'spots_filled' => 0,
                'payment_status' => 'unpaid',
            ]);
            }
        }

        $openShift = Shift::query()->where('employer_id', $employer->id)->orderBy('shift_date')->first();
        if ($openShift) {
            ShiftApplication::query()->firstOrCreate(
                [
                    'shift_id' => $openShift->id,
                    'worker_id' => $worker->id,
                ],
                [
                    'status' => 'pending',
                    'message' => 'I am available for this evening warehouse shift.',
                ],
            );
        }
    }

    private function ensureUser(
        string $email,
        string $firstName,
        string $lastName,
        string $role,
        ?string $companyName = null,
    ): User {
        $user = User::query()->where('email', $email)->first();

        if (! $user) {
            $user = User::query()->create([
                'email' => $email,
                'password' => Hash::make('password'),
                'email_verified_at' => now(),
            ]);
        }

        Profile::query()->firstOrCreate(
            ['user_id' => $user->id],
            [
                'email' => $email,
                'first_name' => $firstName,
                'last_name' => $lastName,
                'company_name' => $companyName,
                'skills' => $role === 'worker' ? ['Lifting (50+ lbs)', 'Customer Service'] : null,
                'phone' => $role === 'worker' ? '+15555550100' : null,
            ],
        );

        UserRole::query()->firstOrCreate(
            ['user_id' => $user->id, 'role' => $role],
        );

        if ($role === 'worker') {
            Referral::query()->firstOrCreate(
                ['referrer_id' => $user->id],
                [
                    'referral_code' => strtoupper(Str::random(8)),
                    'status' => 'active',
                    'expires_at' => now()->addYear(),
                    'created_at' => now(),
                ],
            );
        }

        return $user;
    }
}
