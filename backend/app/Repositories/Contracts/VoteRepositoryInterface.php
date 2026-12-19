<?php

namespace App\Repositories\Contracts;

use App\Models\Room;
use App\Models\Statement;
use App\Models\Vote;
use Illuminate\Support\Collection;

interface VoteRepositoryInterface
{
    public function upsert(Room $room, Statement $statement, string $voterHash, int $value): Vote;

    /**
     * @return Collection<int, Vote>
     */
    public function forVoter(Room $room, string $voterHash): Collection;

    /**
     * Anonymised matrix + stats for a room.
     *
     * @return array{
     *     statements: array<int, array{id: int, text: string, lang: string}>,
     *     voters: array<int, string>,
     *     voterHashes: array<int, string>,
     *     votes: array<int, array{v: int, s: int, value: int}>
     * }
     */
    public function matrixData(Room $room): array;

    /**
     * @return array{participants: int, votesCast: int}
     */
    public function stats(Room $room): array;

    /**
     * @return array<int, array{agree: int, disagree: int, skip: int}>
     */
    public function countsByStatement(Room $room): array;
}
