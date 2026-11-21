<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Modules\Shifts\Services\ShiftOpsService;
use Illuminate\Console\Command;

final class DetectNoShows extends Command
{
    protected $signature = 'shiftbridge:detect-no-shows';

    protected $description = 'Mark approved workers as no-shows if they missed check-in';

    public function handle(ShiftOpsService $ops): int
    {
        $result = $ops->detectNoShows();
        $this->info('No-shows detected: '.$result['detected']);

        return self::SUCCESS;
    }
}
