<?php

namespace App\Repositories\Eloquent;

use App\Domain\Enums\RoomStatus;
use App\Models\Room;
use App\Repositories\Contracts\RoomRepositoryInterface;
use Illuminate\Support\Collection;

class RoomRepository implements RoomRepositoryInterface
{
    public function findByCode(string $code): ?Room
    {
        return Room::query()->where('code', strtoupper($code))->first();
    }

    public function create(array $data): Room
    {
        return Room::query()->create($data);
    }

    public function update(Room $room, array $data): Room
    {
        $room->fill($data);
        $room->save();

        return $room->refresh();
    }

    public function codeExists(string $code): bool
    {
        return Room::query()->where('code', $code)->exists();
    }

    public function closedRooms(): Collection
    {
        return Room::query()
            ->where('status', RoomStatus::Closed->value)
            ->orderByDesc('closed_at')
            ->get();
    }
}
