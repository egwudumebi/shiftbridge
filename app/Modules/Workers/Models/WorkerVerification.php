<?php

declare(strict_types=1);

namespace App\Modules\Workers\Models;

use App\Models\User;
use App\Modules\Core\Models\BaseModel;

final class WorkerVerification extends BaseModel
{
    protected $table = 'worker_verifications';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'consent_given' => 'boolean',
            'consent_given_at' => 'datetime',
            'id_verified_at' => 'datetime',
            'background_check_completed_at' => 'datetime',
            'verified_at' => 'datetime',
            'expires_at' => 'datetime',
        ];
    }

    public function worker()
    {
        return $this->belongsTo(User::class, 'worker_id', 'id');
    }
}
