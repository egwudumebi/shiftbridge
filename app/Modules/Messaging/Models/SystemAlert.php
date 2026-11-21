<?php

declare(strict_types=1);

namespace App\Modules\Messaging\Models;

use App\Modules\Core\Models\BaseModel;

final class SystemAlert extends BaseModel
{
    protected $table = 'system_alerts';

    public $timestamps = false;

    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'data' => 'array',
            'is_read' => 'boolean',
            'created_at' => 'datetime',
            'read_at' => 'datetime',
        ];
    }
}
