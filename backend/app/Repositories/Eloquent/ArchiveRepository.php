<?php

namespace App\Repositories\Eloquent;

use App\Domain\Enums\RoomStatus;
use App\Models\ArchiveSnapshot;
use App\Models\Room;
use App\Repositories\Contracts\ArchiveRepositoryInterface;

class ArchiveRepository implements ArchiveRepositoryInterface
{
    public function createSnapshot(Room $room, array $data): ArchiveSnapshot
    {
        return $room->archiveSnapshot()->updateOrCreate([], $data);
    }

    public function findByRoomCode(string $code): ?ArchiveSnapshot
    {
        return ArchiveSnapshot::query()
            ->whereHas('room', fn ($query) => $query->where('code', strtoupper($code)))
            ->with('room')
            ->first();
    }

    public function search(array $filters): array
    {
        $closedRooms = Room::query()
            ->where('status', RoomStatus::Closed->value)
            ->with('archiveSnapshot')
            ->withCount('commitments');

        if (! empty($filters['q'])) {
            $keyword = '%'.str_replace(['%', '_'], ['\\%', '\\_'], $filters['q']).'%';
            $closedRooms->where(function ($query) use ($keyword): void {
                $query->where('title', 'like', $keyword)
                    ->orWhere('question', 'like', $keyword)
                    ->orWhere('description', 'like', $keyword);
            });
        }
        if (! empty($filters['category'])) {
            $closedRooms->where('category', $filters['category']);
        }
        if (! empty($filters['year'])) {
            $closedRooms->where('academic_year', $filters['year']);
        }

        $rooms = $closedRooms->orderByDesc('closed_at')->get();

        $optionsSource = Room::query()->where('status', RoomStatus::Closed->value);
        $categories = (clone $optionsSource)->whereNotNull('category')->distinct()->orderBy('category')->pluck('category')->values()->all();
        $years = (clone $optionsSource)->whereNotNull('academic_year')->distinct()->orderByDesc('academic_year')->pluck('academic_year')->values()->all();

        $items = $rooms->map(function (Room $room): array {
            $snapshot = $room->archiveSnapshot;
            $result = $snapshot?->snapshot_json['result'] ?? [];

            return [
                'code' => $room->code,
                'title' => $room->title,
                'question' => $room->question,
                'category' => $room->category,
                'academicYear' => $room->academic_year,
                'language' => $room->language,
                'closedAt' => $room->closed_at?->toIso8601String(),
                'participantCount' => $snapshot?->participant_count ?? 0,
                'status' => $result['status'] ?? 'INSUFFICIENT_DATA',
                'clusterCount' => $result['k'] ?? 0,
                'bridgeCount' => count($result['bridges'] ?? []),
                'divisiveCount' => count($result['divisive'] ?? []),
                'commitmentsCount' => $room->commitments_count,
                'doneCommitmentsCount' => $room->commitments()->where('status', 'done')->count(),
            ];
        })->values()->all();

        return [
            'items' => $items,
            'filters' => [
                'categories' => $categories,
                'years' => $years,
            ],
        ];
    }
}
