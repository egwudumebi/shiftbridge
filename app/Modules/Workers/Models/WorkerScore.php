<?php

declare(strict_types=1);

namespace App\Modules\Workers\Models;

use App\Modules\Core\Models\BaseModel;

final class WorkerScore extends BaseModel
{
    protected $table = 'worker_scores';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'avg_rating' => 'float',
            'reliability_score' => 'float',
            'total_earnings' => 'decimal:2',
        ];
    }
}
