<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ArchiveSnapshot extends Model
{
    public $timestamps = false;

    protected $fillable = [
        'room_id',
        'participant_count',
        'clusters_json',
        'bridge_ids',
        'divisive_ids',
        'snapshot_json',
        'archived_at',
    ];

    protected function casts(): array
    {
        return [
            'participant_count' => 'integer',
            'clusters_json' => 'array',
            'bridge_ids' => 'array',
            'divisive_ids' => 'array',
            'snapshot_json' => 'array',
            'archived_at' => 'datetime',
        ];
    }

    public function room(): BelongsTo
    {
        return $this->belongsTo(Room::class);
    }
}
