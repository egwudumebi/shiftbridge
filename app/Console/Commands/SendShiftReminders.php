<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Modules\Shifts\Services\ShiftOpsService;
use Illuminate\Console\Command;

final class SendShiftReminders extends Command
{
    protected $signature = 'shiftbridge:send-reminders';

    protected $description = 'Send check-in and check-out reminders for today\'s shifts';

    public function handle(ShiftOpsService $ops): int
    {
        $result = $ops->sendReminders();
        $this->info('Check-in: '.$result['check_in'].', check-out: '.$result['check_out'].', late: '.$result['late']);

        return self::SUCCESS;
    }
}
