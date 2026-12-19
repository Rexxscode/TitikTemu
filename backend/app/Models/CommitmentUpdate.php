<?php

namespace App\Models;

use App\Domain\Enums\CommitmentStatus;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class CommitmentUpdate extends Model
{
    protected $fillable = [
        'commitment_id',
        'status',
        'note',
    ];

    protected function casts(): array
    {
        return [
            'status' => CommitmentStatus::class,
        ];
    }

    public function commitment(): BelongsTo
    {
        return $this->belongsTo(Commitment::class);
    }
}
