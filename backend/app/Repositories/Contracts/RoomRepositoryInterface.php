<?php

namespace App\Repositories\Contracts;

use App\Models\Room;
use Illuminate\Support\Collection;

interface RoomRepositoryInterface
{
    public function findByCode(string $code): ?Room;

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Room;

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Room $room, array $data): Room;

    public function codeExists(string $code): bool;

    /**
     * @return Collection<int, Room>
     */
    public function closedRooms(): Collection;
}
