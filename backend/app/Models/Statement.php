<?php

namespace App\Models;

use App\Domain\Enums\RejectionReason;
use App\Domain\Enums\StatementStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Statement extends Model
{
    use HasFactory;

    protected $fillable = [
        'room_id',
        'text',
        'lang',
        'status',
        'is_seed',
        'rejection_reason',
        'voter_token',
    ];

    protected $hidden = ['voter_token'];

    protected function casts(): array
    {
        return [
            'status' => StatementStatus::class,
            'rejection_reason' => RejectionReason::class,
            'is_seed' => 'boolean',
        ];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function votes(): HasMany
    {
        return $this->hasMany(Vote::class);
    }

    public function commitments(): HasMany
    {
        return $this->hasMany(Commitment::class);
    }
}
