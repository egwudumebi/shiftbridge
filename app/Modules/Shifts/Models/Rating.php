<?php

declare(strict_types=1);

namespace App\Modules\Shifts\Models;

use App\Models\User;
use App\Modules\Core\Models\BaseModel;
use App\Modules\Shifts\Models\Shift;

final class Rating extends BaseModel
{
    protected $table = 'ratings';

    public $timestamps = false;

    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'rating' => 'integer',
            'created_at' => 'datetime',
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

    public function employer()
    {
        return $this->belongsTo(User::class, 'employer_id', 'id');
    }
}
