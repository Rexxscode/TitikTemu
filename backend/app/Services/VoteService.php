<?php

namespace App\Services;

use App\Domain\Enums\StatementStatus;
use App\Exceptions\ApiException;
use App\Models\Room;
use App\Models\Statement;
use App\Repositories\Contracts\StatementRepositoryInterface;
use App\Repositories\Contracts\VoteRepositoryInterface;

class VoteService
{
    public function __construct(
        private readonly VoteRepositoryInterface $votes,
        private readonly StatementRepositoryInterface $statements,
    ) {}

    /**
     * Cast or change one anonymous vote (upsert per statement + voter).
     *
     * @return array{statementId: int, value: int}
     */
    public function cast(Room $room, string $voterHash, int $statementId, int $value): array
    {
        if (! $room->isOpen()) {
            throw new ApiException('ROOM_CLOSED', 'Ruang musyawarah sudah ditutup.', 409);
        }

        $statement = $this->statements->findForRoom($room, $statementId);
        if ($statement === null) {
            throw new ApiException('STATEMENT_NOT_FOUND', 'Pernyataan tidak ditemukan di ruang ini.', 404);
        }
        if ($statement->status !== StatementStatus::Approved) {
            throw new ApiException('STATEMENT_NOT_AVAILABLE', 'Pernyataan belum atau tidak tersedia untuk dinilai.', 422);
        }

        $vote = $this->votes->upsert($room, $statement, $voterHash, $value);

        return [
            'statementId' => $statement->id,
            'value' => (int) $vote->value,
        ];
    }
}
