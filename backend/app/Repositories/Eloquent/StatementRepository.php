<?php

namespace App\Repositories\Eloquent;

use App\Domain\Enums\StatementStatus;
use App\Models\Room;
use App\Models\Statement;
use App\Repositories\Contracts\StatementRepositoryInterface;
use Carbon\CarbonInterface;
use Illuminate\Support\Collection;

class StatementRepository implements StatementRepositoryInterface
{
    public function approvedForRoom(Room $room): Collection
    {
        return $room->statements()
            ->where('status', StatementStatus::Approved->value)
            ->orderBy('id')
            ->get();
    }

    public function allForRoom(Room $room): Collection
    {
        return $room->statements()->orderBy('id')->get();
    }

    public function pendingForRoom(Room $room): Collection
    {
        return $room->statements()
            ->where('status', StatementStatus::Pending->value)
            ->orderBy('id')
            ->get();
    }

    public function findForRoom(Room $room, int $statementId): ?Statement
    {
        return $room->statements()->whereKey($statementId)->first();
    }

    public function create(array $data): Statement
    {
        return Statement::query()->create($data);
    }

    public function update(Statement $statement, array $data): Statement
    {
        $statement->fill($data);
        $statement->save();

        return $statement->refresh();
    }

    public function countRecentByVoter(Room $room, string $voterHash, CarbonInterface $since): int
    {
        return $room->statements()
            ->where('voter_token', $voterHash)
            ->where('created_at', '>=', $since)
            ->count();
    }

    public function earliestRecentByVoter(Room $room, string $voterHash, CarbonInterface $since): ?Statement
    {
        return $room->statements()
            ->where('voter_token', $voterHash)
            ->where('created_at', '>=', $since)
            ->orderBy('created_at')
            ->first();
    }
}
