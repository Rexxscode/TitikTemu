<?php

namespace App\Repositories\Contracts;

use App\Models\ArchiveSnapshot;
use App\Models\Room;

interface ArchiveRepositoryInterface
{
    /**
     * @param  array<string, mixed>  $data
     */
    public function createSnapshot(Room $room, array $data): ArchiveSnapshot;

    public function findByRoomCode(string $code): ?ArchiveSnapshot;

    /**
     * @param  array{q?: string|null, category?: string|null, year?: string|null}  $filters
     * @return array{items: array<int, array<string, mixed>>, filters: array{categories: array<int, string>, years: array<int, string>}}
     */
    public function search(array $filters): array;
}
