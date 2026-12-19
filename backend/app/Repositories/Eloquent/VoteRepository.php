<?php

namespace App\Repositories\Eloquent;

use App\Domain\Enums\StatementStatus;
use App\Models\Room;
use App\Models\Statement;
use App\Models\Vote;
use App\Repositories\Contracts\VoteRepositoryInterface;
use Illuminate\Support\Collection;

class VoteRepository implements VoteRepositoryInterface
{
    public function upsert(Room $room, Statement $statement, string $voterHash, int $value): Vote
    {
        return Vote::query()->updateOrCreate(
            [
                'statement_id' => $statement->id,
                'voter_token' => $voterHash,
            ],
            [
                'room_id' => $room->id,
                'value' => $value,
            ],
        );
    }

    public function forVoter(Room $room, string $voterHash): Collection
    {
        return $room->votes()->where('voter_token', $voterHash)->get();
    }

    public function matrixData(Room $room): array
    {
        $statements = $room->statements()
            ->where('status', StatementStatus::Approved->value)
            ->orderBy('id')
            ->get(['id', 'text', 'lang']);

        $statementIds = $statements->pluck('id')->all();
        if ($statementIds === []) {
            return ['statements' => [], 'voters' => [], 'voterHashes' => [], 'votes' => []];
        }

        $statementIndex = [];
        foreach ($statements as $index => $statement) {
            $statementIndex[$statement->id] = $index;
        }

        $voterHashes = $room->votes()
            ->whereIn('statement_id', $statementIds)
            ->select('voter_token')
            ->selectRaw('MIN(id) as first_vote')
            ->groupBy('voter_token')
            ->orderBy('first_vote')
            ->pluck('voter_token')
            ->all();

        $voterIndex = [];
        $voters = [];
        foreach ($voterHashes as $index => $hash) {
            $voterIndex[$hash] = $index;
            $voters[] = 'v'.($index + 1);
        }

        $votes = $room->votes()
            ->whereIn('statement_id', $statementIds)
            ->orderBy('id')
            ->get(['statement_id', 'voter_token', 'value'])
            ->map(fn (Vote $vote): array => [
                'v' => $voterIndex[$vote->voter_token],
                's' => $statementIndex[$vote->statement_id],
                'value' => (int) $vote->value,
            ])
            ->values()
            ->all();

        return [
            'statements' => $statements->map(fn (Statement $statement): array => [
                'id' => $statement->id,
                'text' => $statement->text,
                'lang' => $statement->lang,
            ])->values()->all(),
            'voters' => $voters,
            'voterHashes' => $voterHashes,
            'votes' => $votes,
        ];
    }

    public function stats(Room $room): array
    {
        return [
            'participants' => (int) $room->votes()->distinct()->count('voter_token'),
            'votesCast' => (int) $room->votes()->count(),
        ];
    }

    public function countsByStatement(Room $room): array
    {
        $counts = [];
        $rows = $room->votes()
            ->selectRaw('statement_id, value, COUNT(*) as total')
            ->groupBy('statement_id', 'value')
            ->get();

        foreach ($rows as $row) {
            $statementId = (int) $row->statement_id;
            $counts[$statementId] ??= ['agree' => 0, 'disagree' => 0, 'skip' => 0];
            $value = (int) $row->value;
            if ($value === 1) {
                $counts[$statementId]['agree'] = (int) $row->total;
            } elseif ($value === -1) {
                $counts[$statementId]['disagree'] = (int) $row->total;
            } else {
                $counts[$statementId]['skip'] = (int) $row->total;
            }
        }

        return $counts;
    }
}
