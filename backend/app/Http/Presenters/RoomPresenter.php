<?php

namespace App\Http\Presenters;

use App\Models\Room;

final class RoomPresenter
{
    /**
     * @return array<string, mixed>
     */
    public static function one(Room $room): array
    {
        return [
            'code' => $room->code,
            'title' => $room->title,
            'question' => $room->question,
            'description' => $room->description,
            'language' => $room->language,
            'category' => $room->category,
            'academicYear' => $room->academic_year,
            'status' => $room->status->value,
            'moderationEnabled' => $room->moderation_enabled,
            'createdAt' => $room->created_at?->toIso8601String(),
            'closedAt' => $room->closed_at?->toIso8601String(),
        ];
    }
}
