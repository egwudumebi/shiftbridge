<?php

declare(strict_types=1);

namespace App\Modules\Referrals\Models;

use App\Models\User;
use App\Modules\Core\Models\BaseModel;
use App\Modules\Shifts\Models\Shift;

final class Commission extends BaseModel
{
    protected $table = 'commissions';

    public $timestamps = false;

    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'shift_earnings' => 'float',
            'commission_rate' => 'float',
            'commission_amount' => 'float',
            'paid_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function referrer()
    {
        return $this->belongsTo(User::class, 'referrer_id', 'id');
    }

    public function referral()
    {
        return $this->belongsTo(Referral::class, 'referral_id', 'id');
    }

    public function shift()
    {
        return $this->belongsTo(Shift::class, 'shift_id', 'id');
    }
}
