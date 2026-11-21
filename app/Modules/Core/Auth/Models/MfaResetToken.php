<?php

declare(strict_types=1);

namespace App\Modules\Core\Auth\Models;

use App\Modules\Core\Models\BaseModel;

final class MfaResetToken extends BaseModel
{
    public $timestamps = false;

    protected $table = 'mfa_reset_tokens';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'expires_at' => 'datetime',
            'used_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }
}
