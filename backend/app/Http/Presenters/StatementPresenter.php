<?php

namespace App\Http\Presenters;

use App\Models\Statement;

final class StatementPresenter
{
    /**
     * @return array<string, mixed>
     */
    public static function public(Statement $statement): array
    {
        return [
            'id' => $statement->id,
            'text' => $statement->text,
            'lang' => $statement->lang,
            'isSeed' => $statement->is_seed,
            'createdAt' => $statement->created_at?->toIso8601String(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function own(Statement $statement): array
    {
        return [
            'id' => $statement->id,
            'text' => $statement->text,
            'lang' => $statement->lang,
            'status' => $statement->status->value,
            'rejectionReason' => $statement->rejection_reason?->value,
            'createdAt' => $statement->created_at?->toIso8601String(),
        ];
    }

    /**
     * @param  array{agree: int, disagree: int, skip: int}  $counts
     * @return array<string, mixed>
     */
    public static function moderation(Statement $statement, array $counts): array
    {
        return [
            'id' => $statement->id,
            'text' => $statement->text,
            'lang' => $statement->lang,
            'status' => $statement->status->value,
            'isSeed' => $statement->is_seed,
            'rejectionReason' => $statement->rejection_reason?->value,
            'createdAt' => $statement->created_at?->toIso8601String(),
            'counts' => $counts,
        ];
    }
}
