<?php

namespace App\Repositories\Contracts;

use App\Models\Room;
use App\Models\Statement;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

interface StatementRepositoryInterface
{
    /**
     * @return Collection<int, Statement>
     */
    public function approvedForRoom(Room $room): Collection;

    /**
     * @return Collection<int, Statement>
     */
    public function allForRoom(Room $room): Collection;

    /**
     * @return Collection<int, Statement>
     */
    public function pendingForRoom(Room $room): Collection;

    public function findForRoom(Room $room, int $statementId): ?Statement;

    /**
     * @param  array<string, mixed>  $data
     */
    public function create(array $data): Statement;

    /**
     * @param  array<string, mixed>  $data
     */
    public function update(Statement $statement, array $data): Statement;

    public function countRecentByVoter(Room $room, string $voterHash, CarbonInterface $since): int;

    public function earliestRecentByVoter(Room $room, string $voterHash, CarbonInterface $since): ?Statement;
}
