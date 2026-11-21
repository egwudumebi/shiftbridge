<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Models;

use App\Models\User;
use App\Modules\Core\Models\BaseModel;

final class ShiftApplication extends BaseModel
{
    protected $table = 'shift_applications';

    const CREATED_AT = 'applied_at';
    const UPDATED_AT = 'updated_at';

    protected $guarded = ['id'];

    public function shift()
    {
        return $this->belongsTo(Shift::class, 'shift_id', 'id');
    }

    public function worker()
    {
        return $this->belongsTo(User::class, 'worker_id', 'id');
    }

    public function attendance()
    {
        return $this->hasOne(Attendance::class, 'shift_application_id', 'id');
    }
}
