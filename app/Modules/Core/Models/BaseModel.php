<?php

namespace App\Modules\Core\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Support\Str;

abstract class BaseModel extends Model
{
    use HasFactory;

    public $incrementing = false;

    protected $keyType = 'string';

    protected static function booted(): void
    {
        static::creating(function (Model $model) {
            $keyName = $model->getKeyName();

            if (! $model->getAttribute($keyName)) {
                $model->setAttribute($keyName, (string) Str::uuid());
            }
        });
    }
}
