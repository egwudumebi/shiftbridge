<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Models;

use App\Models\User;
use App\Modules\Core\Models\BaseModel;

final class BroadcastNotification extends BaseModel
{
    public $timestamps = false;

    protected $table = 'broadcast_notifications';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'worker_score' => 'float',
            'notified_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function broadcast()
    {
        return $this->belongsTo(ShiftBroadcast::class, 'broadcast_id', 'id');
    }

    public function worker()
    {
        return $this->belongsTo(User::class, 'worker_id', 'id');
    }
}
