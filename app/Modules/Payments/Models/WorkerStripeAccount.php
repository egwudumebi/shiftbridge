<?php

declare(strict_types=1);

namespace App\Modules\Payments\Models;

use App\Models\User;
use App\Modules\Core\Models\BaseModel;

final class WorkerStripeAccount extends BaseModel
{
    protected $table = 'worker_stripe_accounts';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'details_submitted' => 'boolean',
            'onboarding_complete' => 'boolean',
            'payouts_enabled' => 'boolean',
        ];
    }

    public function user()
    {
        return $this->belongsTo(User::class, 'user_id', 'id');
    }
}
