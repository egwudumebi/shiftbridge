<?php

declare(strict_types=1);

namespace App\Modules\Core\Models;

use App\Models\User;

final class UserRole extends BaseModel
{
    protected $table = 'user_roles';

    public $timestamps = false;

    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected $guarded = ['id'];

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'id');
    }
}
