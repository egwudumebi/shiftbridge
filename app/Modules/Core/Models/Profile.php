<?php

declare(strict_types=1);

namespace App\Modules\Core\Models;

use App\Models\User;

final class Profile extends BaseModel
{
    protected $table = 'profiles';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'skills' => 'array',
            'certifications' => 'array',
            'availability' => 'array',
            'is_verified' => 'boolean',
            'hourly_rate_min' => 'decimal:2',
            'hourly_rate_max' => 'decimal:2',
            'location_lat' => 'float',
            'location_lng' => 'float',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'id');
    }
}
