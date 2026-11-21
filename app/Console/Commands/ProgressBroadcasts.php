<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Modules\Shifts\Services\ShiftOpsService;
use Illuminate\Console\Command;

final class ProgressBroadcasts extends Command
{
    protected $signature = 'shiftbridge:progress-broadcasts';

    protected $description = 'Advance auto-progress shift broadcasts to the next wave';

    public function handle(ShiftOpsService $ops): int
    {
        $result = $ops->progressBroadcasts();
        $this->info('Broadcasts progressed: '.$result['progressed']);

        return self::SUCCESS;
    }
}
