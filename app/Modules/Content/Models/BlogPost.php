<?php

declare(strict_types=1);

namespace App\Modules\Content\Models;

use App\Modules\Core\Models\BaseModel;

final class BlogPost extends BaseModel
{
    protected $table = 'blog_posts';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'published_at' => 'datetime',
            'scheduled_for' => 'datetime',
        ];
    }
}
