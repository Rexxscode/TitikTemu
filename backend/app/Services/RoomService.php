<?php

namespace App\Services;

use App\Domain\Enums\RoomStatus;
use App\Domain\Enums\StatementStatus;
use App\Exceptions\ApiException;
use App\Http\Presenters\CommitmentPresenter;
use App\Http\Presenters\RoomPresenter;
use App\Http\Presenters\StatementPresenter;
use App\Models\Room;
use App\Models\Statement;
use App\Models\Vote;
use App\Repositories\Contracts\CommitmentRepositoryInterface;
use App\Repositories\Contracts\RoomRepositoryInterface;
use App\Repositories\Contracts\StatementRepositoryInterface;
use App\Repositories\Contracts\VoteRepositoryInterface;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class RoomService
{
    private const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

    private const CODE_LENGTH = 6;

    public function __construct(
        private readonly RoomRepositoryInterface $rooms,
        private readonly StatementRepositoryInterface $statements,
        private readonly VoteRepositoryInterface $votes,
        private readonly CommitmentRepositoryInterface $commitments,
    ) {}

    /**
     * @param  array<string, mixed>  $data
     * @return array{room: array<string, mixed>, moderatorToken: string}
     */
    public function create(array $data): array
    {
        $moderatorToken = bin2hex(random_bytes(24));
        $code = $this->generateCode();

        return DB::transaction(function () use ($data, $code, $moderatorToken): array {
            $room = $this->rooms->create([
                'code' => $code,
                'title' => trim($data['title']),
                'question' => trim($data['question']),
                'description' => isset($data['description']) ? trim($data['description']) : null,
                'language' => $data['language'] ?? 'id',
                'category' => $data['category'] ?? null,
                'academic_year' => $data['academic_year'] ?? null,
                'status' => RoomStatus::Open,
                'moderation_enabled' => (bool) ($data['moderation_enabled'] ?? true),
                'moderator_hash' => Hash::make($moderatorToken),
            ]);

            foreach ($data['seeds'] as $seed) {
                $this->statements->create([
                    'room_id' => $room->id,
                    'text' => trim($seed),
                    'lang' => $room->language,
                    'status' => StatementStatus::Approved,
                    'is_seed' => true,
                ]);
            }

            return [
                'room' => RoomPresenter::one($room->refresh()),
                'moderatorToken' => $moderatorToken,
            ];
        });
    }

    /**
     * @return array<string, mixed>
     */
    public function publicState(Room $room, ?string $voterHash): array
    {
        $approved = $this->statements->approvedForRoom($room);
        $stats = $this->votes->stats($room);

        $myVotes = [];
        $myStatements = [];
        if ($voterHash !== null) {
            /** @var Vote $vote */
            foreach ($this->votes->forVoter($room, $voterHash) as $vote) {
                $myVotes[(string) $vote->statement_id] = (int) $vote->value;
            }
            $myStatements = $room->statements()
                ->where('voter_token', $voterHash)
                ->orderBy('id')
                ->get()
                ->map(fn (Statement $statement): array => StatementPresenter::own($statement))
                ->values()
                ->all();
        }

        return [
            'room' => RoomPresenter::one($room),
            'statements' => $approved->map(fn (Statement $statement): array => StatementPresenter::public($statement))->values()->all(),
            'myVotes' => (object) $myVotes,
            'myStatements' => $myStatements,
            'commitments' => CommitmentPresenter::collection($this->commitments->forRoom($room)),
            'stats' => [
                'participants' => $stats['participants'],
                'votesCast' => $stats['votesCast'],
                'approvedStatements' => $approved->count(),
            ],
        ];
    }

    /**
     * Anonymised voting matrix for client-side consensus computation.
     *
     * @return array<string, mixed>
     */
    public function matrix(Room $room, ?string $voterHash): array
    {
        $data = $this->votes->matrixData($room);

        $viewerId = null;
        if ($voterHash !== null) {
            $index = array_search($voterHash, $data['voterHashes'], true);
            if ($index !== false) {
                $viewerId = 'v'.($index + 1);
            }
        }

        return [
            'room' => [
                'code' => $room->code,
                'status' => $room->status->value,
            ],
            'statements' => $data['statements'],
            'voters' => $data['voters'],
            'votes' => $data['votes'],
            'viewerId' => $viewerId,
        ];
    }

    private function generateCode(): string
    {
        $max = strlen(self::CODE_ALPHABET) - 1;

        for ($attempt = 0; $attempt < 20; $attempt++) {
            $code = '';
            for ($i = 0; $i < self::CODE_LENGTH; $i++) {
                $code .= self::CODE_ALPHABET[random_int(0, $max)];
            }
            if (! $this->rooms->codeExists($code)) {
                return $code;
            }
        }

        throw new ApiException('CODE_GENERATION_FAILED', 'Gagal membuat kode ruang, silakan coba lagi.', 500);
    }
}
