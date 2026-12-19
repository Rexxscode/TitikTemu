<?php

namespace App\Services;

use App\Domain\Enums\CommitmentStatus;
use App\Domain\Enums\StatementStatus;
use App\Exceptions\ApiException;
use App\Http\Presenters\CommitmentPresenter;
use App\Models\Commitment;
use App\Models\Room;
use App\Repositories\Contracts\CommitmentRepositoryInterface;
use App\Repositories\Contracts\StatementRepositoryInterface;
use Illuminate\Support\Facades\DB;

class CommitmentService
{
    public function __construct(
        private readonly CommitmentRepositoryInterface $commitments,
        private readonly StatementRepositoryInterface $statements,
    ) {}

    /**
     * @return array<int, array<string, mixed>>
     */
    public function list(Room $room): array
    {
        return CommitmentPresenter::collection($this->commitments->forRoom($room));
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function create(Room $room, array $data): array
    {
        if (! empty($data['statement_id'])) {
            $statement = $this->statements->findForRoom($room, (int) $data['statement_id']);
            if ($statement === null || $statement->status !== StatementStatus::Approved) {
                throw new ApiException('STATEMENT_NOT_FOUND', 'Pernyataan titik temu tidak ditemukan.', 422);
            }
        }

        $status = isset($data['status'])
            ? CommitmentStatus::from($data['status'])
            : CommitmentStatus::Planned;

        $commitment = DB::transaction(function () use ($room, $data, $status): Commitment {
            $commitment = $this->commitments->create($room, [
                'statement_id' => $data['statement_id'] ?? null,
                'title' => trim($data['title']),
                'owner_name' => trim($data['owner_name']),
                'due_date' => $data['due_date'] ?? null,
                'status' => $status,
                'update_note' => isset($data['update_note']) ? trim($data['update_note']) : null,
            ]);
            $this->commitments->appendUpdate($commitment, $status->value, $commitment->update_note);

            return $commitment;
        });

        return CommitmentPresenter::one($commitment->refresh()->load('updates'));
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function updateForRoom(Room $room, int $commitmentId, array $data): array
    {
        $commitment = $this->commitments->findForRoom($room, $commitmentId);
        if ($commitment === null) {
            throw new ApiException('COMMITMENT_NOT_FOUND', 'Janji tidak ditemukan di ruang ini.', 404);
        }

        return $this->update($room, $commitment, $data);
    }

    /**
     * @param  array<string, mixed>  $data
     * @return array<string, mixed>
     */
    public function update(Room $room, Commitment $commitment, array $data): array
    {
        $newStatus = isset($data['status'])
            ? CommitmentStatus::from($data['status'])
            : $commitment->status;
        $noteProvided = array_key_exists('update_note', $data);
        $newNote = $noteProvided
            ? (($data['update_note'] ?? null) === null ? null : trim((string) $data['update_note']))
            : $commitment->update_note;
        // Entering "deferred" needs a fresh reason, even when an older progress note exists.
        $effectiveDeferralNote = $noteProvided
            ? $newNote
            : ($commitment->status === CommitmentStatus::Deferred ? $commitment->update_note : null);

        if ($newStatus === CommitmentStatus::Deferred && ($effectiveDeferralNote === null || $effectiveDeferralNote === '')) {
            throw new ApiException('DEFERRED_NOTE_REQUIRED', 'Status ditunda wajib menyertakan alasan.', 422);
        }

        $statusChanged = $newStatus !== $commitment->status;
        $noteChanged = $noteProvided && $newNote !== $commitment->update_note;

        if (! $statusChanged && ! $noteChanged) {
            return CommitmentPresenter::one($commitment->load('updates'));
        }

        DB::transaction(function () use ($commitment, $data, $newStatus, $newNote, $noteProvided): void {
            $fields = [
                'status' => $newStatus,
                'update_note' => $newNote,
            ];
            foreach (['title', 'owner_name', 'due_date'] as $optional) {
                if (array_key_exists($optional, $data) && $data[$optional] !== null) {
                    $fields[$optional] = $data[$optional];
                }
            }
            // Only append a timeline entry when the status or note actually changed.
            if ($newStatus !== $commitment->status || $noteProvided) {
                $this->commitments->appendUpdate($commitment, $newStatus->value, $noteProvided ? $newNote : $commitment->update_note);
            }
            $this->commitments->update($commitment, $fields);
        });

        return CommitmentPresenter::one($commitment->refresh()->load('updates'));
    }
}
