<?php

declare(strict_types=1);

namespace App\Modules\Core\Models;

final class PlatformSetting extends BaseModel
{
    protected $table = 'platform_settings';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'value' => 'json',
        ];
    }
}
