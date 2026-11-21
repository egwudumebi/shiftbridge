<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Models;

use App\Models\User;
use App\Modules\Core\Models\BaseModel;

final class Shift extends BaseModel
{
    protected $table = 'shifts';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'shift_date' => 'date:Y-m-d',
            'hourly_rate' => 'float',
            'required_skills' => 'array',
            'required_certifications' => 'array',
            'is_urgent' => 'boolean',
            'location_lat' => 'float',
            'location_lng' => 'float',
        ];
    }

    public function employer()
    {
        return $this->belongsTo(User::class, 'employer_id', 'id');
    }

    public function applications()
    {
        return $this->hasMany(ShiftApplication::class, 'shift_id', 'id');
    }

    public function attendance()
    {
        return $this->hasMany(Attendance::class, 'shift_id', 'id');
    }
}
