<?php

declare(strict_types=1);

namespace App\Modules\Referrals\Models;

use App\Models\User;
use App\Modules\Core\Models\BaseModel;

final class Referral extends BaseModel
{
    protected $table = 'referrals';

    public $timestamps = false;

    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'used_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function referrer()
    {
        return $this->belongsTo(User::class, 'referrer_id', 'id');
    }
}
