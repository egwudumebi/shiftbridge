<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Models;

use App\Models\User;
use App\Modules\Core\Models\BaseModel;

final class Attendance extends BaseModel
{
    protected $table = 'attendance';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'check_in_time' => 'datetime',
            'check_out_time' => 'datetime',
            'check_in_location_lat' => 'float',
            'check_in_location_lng' => 'float',
            'check_out_location_lat' => 'float',
            'check_out_location_lng' => 'float',
        ];
    }

    public function shift()
    {
        return $this->belongsTo(Shift::class, 'shift_id', 'id');
    }

    public function worker()
    {
        return $this->belongsTo(User::class, 'worker_id', 'id');
    }
}
