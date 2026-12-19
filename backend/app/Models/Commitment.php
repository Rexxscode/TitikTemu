<?php

namespace App\Models;

use App\Domain\Enums\CommitmentStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Commitment extends Model
{
    use HasFactory;

    protected $fillable = [
        'room_id',
        'statement_id',
        'title',
        'owner_name',
        'due_date',
        'status',
        'update_note',
    ];

    protected function casts(): array
    {
        return [
            'status' => CommitmentStatus::class,
            'due_date' => 'date:Y-m-d',
        ];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }

    public function statement(): BelongsTo
    {
        return $this->belongsTo(Statement::class);
    }

    public function updates(): HasMany
    {
        return $this->hasMany(CommitmentUpdate::class)->orderBy('created_at')->orderBy('id');
    }
}
