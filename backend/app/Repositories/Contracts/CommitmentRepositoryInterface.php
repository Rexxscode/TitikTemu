<?php

namespace App\Repositories\Contracts;

use App\Models\Commitment;
use App\Models\Room;
use Illuminate\Support\Collection;

interface CommitmentRepositoryInterface
{
    /**
     * @return Collection<int, Commitment>
     */
    public function forRoom(Room $room): Collection;

    public function findForRoom(Room $room, int $commitmentId): ?Commitment;

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(Room $room, array $data): Commitment;

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Commitment $commitment, array $data): Commitment;

    public function appendUpdate(Commitment $commitment, string $status, ?string $note): void;
}
