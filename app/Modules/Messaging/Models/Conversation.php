<?php

declare(strict_types=1);

namespace App\Modules\Messaging\Models;

use App\Models\User;
use App\Modules\Core\Models\BaseModel;
use App\Modules\Shifts\Models\Shift;

final class Conversation extends BaseModel
{
    protected $table = 'conversations';

    public $timestamps = false;

    const CREATED_AT = 'created_at';
    const UPDATED_AT = null;

    protected $guarded = ['id'];

    protected function casts(): array
    {
        return [
            'last_message_at' => 'datetime',
            'created_at' => 'datetime',
        ];
    }

    public function shift()
    {
        return $this->belongsTo(Shift::class, 'shift_id', 'id');
    }

    public function participantOne()
    {
        return $this->belongsTo(User::class, 'participant_one', 'id');
    }

    public function participantTwo()
    {
        return $this->belongsTo(User::class, 'participant_two', 'id');
    }

    public function involves(string $userId): bool
    {
        return $this->participant_one === $userId || $this->participant_two === $userId;
    }

    public function otherParticipantId(string $userId): string
    {
        return $this->participant_one === $userId
            ? (string) $this->participant_two
            : (string) $this->participant_one;
    }
}
