<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Models;

use App\Modules\Core\Models\BaseModel;

final class ShiftBroadcast extends BaseModel
{
    protected $table = 'shift_broadcasts';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'auto_progress' => 'boolean',
            'wave1_sent_at' => 'datetime',
            'wave2_sent_at' => 'datetime',
            'wave3_sent_at' => 'datetime',
        ];
    }

    public function shift()
    {
        return $this->belongsTo(Shift::class, 'shift_id', 'id');
    }

    public function notifications()
    {
        return $this->hasMany(BroadcastNotification::class, 'broadcast_id', 'id');
    }
}
