<?php

namespace App\Http\Presenters;

use App\Models\Commitment;
use App\Models\CommitmentUpdate;
use Illuminate\Support\Collection;

final class CommitmentPresenter
{
    /**
     * @return array<string, mixed>
     */
    public static function one(Commitment $commitment): array
    {
        return [
            'id' => $commitment->id,
            'statementId' => $commitment->statement_id,
            'title' => $commitment->title,
            'ownerName' => $commitment->owner_name,
            'dueDate' => $commitment->due_date?->format('Y-m-d'),
            'status' => $commitment->status->value,
            'updateNote' => $commitment->update_note,
            'updatedAt' => $commitment->updated_at?->toIso8601String(),
            'updates' => $commitment->updates
                ->map(fn (CommitmentUpdate $update): array => [
                    'id' => $update->id,
                    'status' => $update->status->value,
                    'note' => $update->note,
                    'createdAt' => $update->created_at?->toIso8601String(),
                ])
                ->values()
                ->all(),
        ];
    }

    /**
     * @param  Collection<int, Commitment>  $commitments
     * @return array<int, array<string, mixed>>
     */
    public static function collection(Collection $commitments): array
    {
        return $commitments->map(fn (Commitment $commitment): array => self::one($commitment))->values()->all();
    }
}
