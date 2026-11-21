<?php

declare(strict_types=1);

namespace App\Console\Commands;

use App\Modules\Workers\Services\WorkerScoreService;
use Illuminate\Console\Command;

final class RecalculateWorkerScores extends Command
{
    protected $signature = 'shiftbridge:recalculate-scores';

    protected $description = 'Recalculate reliability scores for all workers';

    public function handle(WorkerScoreService $scores): int
    {
        $updated = $scores->recalculateAll();
        $this->info('Recalculated scores for '.$updated.' worker(s).');

        return self::SUCCESS;
    }
}
