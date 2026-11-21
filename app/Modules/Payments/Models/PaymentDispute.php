<?php

declare(strict_types=1);

namespace App\Modules\Payments\Models;

use App\Modules\Core\Models\BaseModel;

final class PaymentDispute extends BaseModel
{
    protected $table = 'payment_disputes';

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'evidence_urls' => 'array',
            'resolved_at' => 'datetime',
            'escalated_at' => 'datetime',
            'sla_deadline' => 'datetime',
        ];
    }

    public function payment()
    {
        return $this->belongsTo(Payment::class, 'payment_id', 'id');
    }
}
