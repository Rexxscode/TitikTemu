<?php

namespace App\Services;

use App\Domain\Enums\RejectionReason;
use App\Domain\Enums\StatementStatus;
use App\Exceptions\ApiException;
use App\Http\Presenters\CommitmentPresenter;
use App\Http\Presenters\StatementPresenter;
use App\Models\Room;
use App\Models\Statement;
use App\Repositories\Contracts\CommitmentRepositoryInterface;
use App\Repositories\Contracts\StatementRepositoryInterface;
use App\Repositories\Contracts\VoteRepositoryInterface;
use Carbon\CarbonInterface;
use Illuminate\Support\Facades\DB;

class StatementService
{
    public const RATE_LIMIT_MAX = 3;

    public const RATE_LIMIT_WINDOW_MINUTES = 5;

    public function __construct(
        private readonly StatementRepositoryInterface $statements,
        private readonly VoteRepositoryInterface $votes,
        private readonly CommitmentRepositoryInterface $commitments,
    ) {}

    /**
     * Submit a new participant statement (pending until moderated).
     *
     * @return array<string, mixed>
     */
    public function submit(Room $room, string $voterHash, string $text, ?string $lang = null): array
    {
        if (! $room->isOpen()) {
            throw new ApiException('ROOM_CLOSED', 'Ruang musyawarah sudah ditutup.', 409);
        }

        $windowStart = now()->subMinutes(self::RATE_LIMIT_WINDOW_MINUTES);
        $recentCount = $this->statements->countRecentByVoter($room, $voterHash, $windowStart);
        if ($recentCount >= self::RATE_LIMIT_MAX) {
            $earliest = $this->statements->earliestRecentByVoter($room, $voterHash, $windowStart);
            $retryAt = $earliest?->created_at?->copy()->addMinutes(self::RATE_LIMIT_WINDOW_MINUTES);
            $retryAfter = $retryAt !== null ? max(1, (int) now()->diffInSeconds($retryAt, false)) : self::RATE_LIMIT_WINDOW_MINUTES * 60;

            throw new ApiException(
                'RATE_LIMITED',
                'Batas 3 pernyataan per 5 menit tercapai. Coba lagi sebentar lagi.',
                429,
                ['retryAfterSeconds' => $retryAfter],
            );
        }

        $status = $room->moderation_enabled ? StatementStatus::Pending : StatementStatus::Approved;

        $statement = $this->statements->create([
            'room_id' => $room->id,
            'text' => trim($text),
            'lang' => $lang ?? $room->language,
            'status' => $status,
            'is_seed' => false,
            'voter_token' => $voterHash,
        ]);

        return [
            'statement' => StatementPresenter::own($statement),
            'moderationEnabled' => $room->moderation_enabled,
        ];
    }

    /**
     * Approve or reject a statement from the moderation queue.
     *
     * @return array<string, mixed>
     */
    public function moderate(Room $room, Statement $statement, string $status, ?string $reason = null): array
    {
        $newStatus = StatementStatus::from($status);
        if ($newStatus === StatementStatus::Pending) {
            throw new ApiException('INVALID_STATUS', 'Status moderasi tidak valid.', 422);
        }

        if ($newStatus === StatementStatus::Rejected) {
            if ($reason === null || RejectionReason::tryFrom($reason) === null) {
                throw new ApiException('REJECTION_REASON_REQUIRED', 'Alasan penolakan wajib diisi.', 422);
            }
        } else {
            $reason = null;
        }

        $statement = $this->statements->update($statement, [
            'status' => $newStatus,
            'rejection_reason' => $reason,
        ]);

        $counts = $this->votes->countsByStatement($room);

        return StatementPresenter::moderation(
            $statement,
            $counts[$statement->id] ?? ['agree' => 0, 'disagree' => 0, 'skip' => 0],
        );
    }

    /**
     * @return array<string, mixed>
     */
    public function moderationOverview(Room $room): array
    {
        $all = $this->statements->allForRoom($room);
        $counts = $this->votes->countsByStatement($room);
        $stats = $this->votes->stats($room);

        $present = fn (Statement $statement): array => StatementPresenter::moderation(
            $statement,
            $counts[$statement->id] ?? ['agree' => 0, 'disagree' => 0, 'skip' => 0],
        );

        return [
            'room' => [
                'code' => $room->code,
                'title' => $room->title,
                'question' => $room->question,
                'status' => $room->status->value,
                'moderationEnabled' => $room->moderation_enabled,
                'closedAt' => $room->closed_at?->toIso8601String(),
            ],
            'pending' => $all->where('status', StatementStatus::Pending)->map($present)->values()->all(),
            'statements' => $all->map($present)->values()->all(),
            'stats' => [
                'participants' => $stats['participants'],
                'votesCast' => $stats['votesCast'],
                'approvedStatements' => $all->where('status', StatementStatus::Approved)->count(),
                'pendingStatements' => $all->where('status', StatementStatus::Pending)->count(),
                'rejectedStatements' => $all->where('status', StatementStatus::Rejected)->count(),
            ],
            'commitments' => CommitmentPresenter::collection($this->commitments->forRoom($room)),
        ];
    }

    /**
     * Toggle moderation mode. Disabling auto-approves the current queue.
     *
     * @return array<string, mixed>
     */
    public function updateSettings(Room $room, bool $moderationEnabled): array
    {
        DB::transaction(function () use ($room, $moderationEnabled): void {
            $room->moderation_enabled = $moderationEnabled;
            $room->save();

            if (! $moderationEnabled) {
                $room->statements()
                    ->where('status', StatementStatus::Pending->value)
                    ->update(['status' => StatementStatus::Approved->value]);
            }
        });

        return $this->moderationOverview($room->refresh());
    }

    public function recentWindowStart(): CarbonInterface
    {
        return now()->subMinutes(self::RATE_LIMIT_WINDOW_MINUTES);
    }
}
