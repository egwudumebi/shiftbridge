<?php

declare(strict_types=1);

namespace App\Modules\Payments\Models;

use App\Models\User;
use App\Modules\Core\Models\BaseModel;
use App\Modules\Shifts\Models\Shift;

final class Payment extends BaseModel
{
    protected $table = 'payments';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'amount' => 'float',
            'platform_fee' => 'float',
            'worker_payout' => 'float',
            'estimated_hours' => 'float',
            'actual_hours' => 'float',
            'adjustment_amount' => 'float',
            'escrow_amount' => 'float',
            'escrow_held_at' => 'datetime',
            'escrow_released_at' => 'datetime',
            'release_eligible_at' => 'datetime',
            'paid_at' => 'datetime',
            'payout_at' => 'datetime',
            'auto_payout_eligible' => 'boolean',
        ];
    }

    public function shift()
    {
        return $this->belongsTo(Shift::class, 'shift_id', 'id');
    }

    public function employer()
    {
        return $this->belongsTo(User::class, 'employer_id', 'id');
    }

    public function worker()
    {
        return $this->belongsTo(User::class, 'worker_id', 'id');
    }
}
