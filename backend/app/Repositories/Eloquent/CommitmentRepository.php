<?php

namespace App\Repositories\Eloquent;

use App\Models\Commitment;
use App\Models\Room;
use App\Repositories\Contracts\CommitmentRepositoryInterface;
use Illuminate\Support\Collection;

class CommitmentRepository implements CommitmentRepositoryInterface
{
    public function forRoom(Room $room): Collection
    {
        return $room->commitments()->with('updates')->orderBy('id')->get();
    }

    public function findForRoom(Room $room, int $commitmentId): ?Commitment
    {
        return $room->commitments()->with('updates')->whereKey($commitmentId)->first();
    }

    public function create(Room $room, array $data): Commitment
    {
        return $room->commitments()->create($data)->load('updates');
    }

    public function update(Commitment $commitment, array $data): Commitment
    {
        $commitment->fill($data);
        $commitment->save();

        return $commitment->refresh()->load('updates');
    }

    public function appendUpdate(Commitment $commitment, string $status, ?string $note): void
    {
        $commitment->updates()->create([
            'status' => $status,
            'note' => $note,
        ]);
    }
}
