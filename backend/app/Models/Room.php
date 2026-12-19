<?php

namespace App\Models;

use App\Domain\Enums\RoomStatus;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Room extends Model
{
    use HasFactory;

    protected $fillable = [
        'code',
        'title',
        'question',
        'description',
        'language',
        'category',
        'academic_year',
        'status',
        'moderation_enabled',
        'moderator_hash',
        'closed_at',
    ];

    protected $hidden = ['moderator_hash'];

    protected function casts(): array
    {
        return [
            'status' => RoomStatus::class,
            'moderation_enabled' => 'boolean',
            'closed_at' => 'datetime',
        ];
    }

    public function statements(): HasMany
    {
        return $this->hasMany(Statement::class);
    }

    public function votes(): HasMany
    {
        return $this->hasMany(Vote::class);
    }

    public function commitments(): HasMany
    {
        return $this->hasMany(Commitment::class);
    }

    public function archiveSnapshot(): HasOne
    {
        return $this->hasOne(ArchiveSnapshot::class);
    }

    public function isOpen(): bool
    {
        return $this->status === RoomStatus::Open;
    }

    public function getRouteKeyName(): string
    {
        return 'code';
    }

    public function resolveRouteBinding($value, $field = null)
    {
        $normalized = strtoupper(preg_replace('/[^A-Za-z0-9]/', '', (string) $value));

        return $this->where($field ?? $this->getRouteKeyName(), $normalized)->first();
    }
}
