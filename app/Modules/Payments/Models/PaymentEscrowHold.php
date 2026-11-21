<?php

declare(strict_types=1);

namespace App\Modules\Payments\Models;

use App\Modules\Core\Models\BaseModel;

final class PaymentEscrowHold extends BaseModel
{
    public $timestamps = false;

    protected $table = 'payment_escrow_holds';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'metadata' => 'array',
            'held_at' => 'datetime',
            'release_eligible_at' => 'datetime',
            'released_at' => 'datetime',
            'refunded_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function payment()
    {
        return $this->belongsTo(Payment::class, 'payment_id', 'id');
    }
}
