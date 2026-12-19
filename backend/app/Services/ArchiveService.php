<?php

namespace App\Services;

use App\Domain\Consensus\ConsensusEngine;
use App\Domain\Enums\RoomStatus;
use App\Exceptions\ApiException;
use App\Http\Presenters\CommitmentPresenter;
use App\Http\Presenters\RoomPresenter;
use App\Models\ArchiveSnapshot;
use App\Models\Room;
use App\Repositories\Contracts\ArchiveRepositoryInterface;
use App\Repositories\Contracts\CommitmentRepositoryInterface;
use App\Repositories\Contracts\RoomRepositoryInterface;
use App\Repositories\Contracts\VoteRepositoryInterface;
use Illuminate\Support\Facades\DB;

class ArchiveService
{
    public function __construct(
        private readonly ArchiveRepositoryInterface $archives,
        private readonly VoteRepositoryInterface $votes,
        private readonly CommitmentRepositoryInterface $commitments,
        private readonly RoomRepositoryInterface $rooms,
        private readonly ConsensusEngine $engine,
    ) {}

    /**
     * Close an open room and freeze its consensus result as an Arsip Mufakat.
     *
     * @return array<string, mixed>
     */
    public function archiveRoom(Room $room): array
    {
        if ($room->status === RoomStatus::Closed) {
            throw new ApiException('ROOM_ALREADY_CLOSED', 'Ruang musyawarah sudah ditutup sebelumnya.', 409);
        }

        $snapshot = DB::transaction(function () use ($room): ArchiveSnapshot {
            $matrix = $this->votes->matrixData($room);
            $statements = $matrix['statements'];
            $voters = $matrix['voters'];

            $engineVotes = array_map(fn (array $vote): array => [
                'voterId' => $voters[$vote['v']],
                'statementId' => (string) $statements[$vote['s']]['id'],
                'value' => $vote['value'],
            ], $matrix['votes']);

            $result = $this->engine->analyze($statements, $voters, $engineVotes);

            $snapshot = $this->archives->createSnapshot($room, [
                'participant_count' => $result['participantCount'],
                'clusters_json' => $result['clusters'],
                'bridge_ids' => array_map(fn (array $item): string => $item['statementId'], $result['bridges']),
                'divisive_ids' => array_map(fn (array $item): string => $item['statementId'], $result['divisive']),
                'snapshot_json' => [
                    'result' => $result,
                    'statements' => $statements,
                ],
                'archived_at' => now(),
            ]);

            $this->rooms->update($room, [
                'status' => RoomStatus::Closed,
                'closed_at' => now(),
            ]);

            return $snapshot;
        });

        return $this->present($snapshot->fresh('room'));
    }

    /**
     * @param  array{q?: string|null, category?: string|null, year?: string|null}  $filters
     * @return array<string, mixed>
     */
    public function search(array $filters): array
    {
        return $this->archives->search($filters);
    }

    /**
     * @return array<string, mixed>
     */
    public function detail(string $code): array
    {
        $snapshot = $this->archives->findByRoomCode($code);
        if ($snapshot === null) {
            throw new ApiException('ARCHIVE_NOT_FOUND', 'Arsip mufakat tidak ditemukan.', 404);
        }

        return $this->present($snapshot);
    }

    /**
     * @return array<string, mixed>
     */
    private function present(ArchiveSnapshot $snapshot): array
    {
        $room = $snapshot->room;
        $snapshotJson = $snapshot->snapshot_json ?? [];

        return [
            'code' => $room->code,
            'archivedAt' => $snapshot->archived_at?->toIso8601String(),
            'participantCount' => $snapshot->participant_count,
            'room' => RoomPresenter::one($room),
            'statements' => $snapshotJson['statements'] ?? [],
            'result' => $snapshotJson['result'] ?? [],
            'commitments' => CommitmentPresenter::collection($this->commitments->forRoom($room)),
        ];
    }
}
