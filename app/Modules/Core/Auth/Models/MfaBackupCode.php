<?php

declare(strict_types=1);

namespace App\Modules\Core\Auth\Models;

use App\Modules\Core\Models\BaseModel;

final class MfaBackupCode extends BaseModel
{
    public $timestamps = false;

    protected $table = 'mfa_backup_codes';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'used_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }
}
