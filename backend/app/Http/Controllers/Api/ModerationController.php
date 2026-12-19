<?php

namespace App\Http\Controllers\Api;

use App\Exceptions\ApiException;
use App\Http\Controllers\Controller;
use App\Http\Requests\UpdateSettingsRequest;
use App\Http\Requests\UpdateStatementRequest;
use App\Models\Room;
use App\Repositories\Contracts\StatementRepositoryInterface;
use App\Services\ArchiveService;
use App\Services\StatementService;
use Illuminate\Http\JsonResponse;

class ModerationController extends Controller
{
    public function __construct(
        private readonly StatementService $statements,
        private readonly StatementRepositoryInterface $statementRepository,
        private readonly ArchiveService $archives,
    ) {}

    public function index(Room $room): JsonResponse
    {
        return response()->json($this->statements->moderationOverview($room));
    }

    public function updateStatement(UpdateStatementRequest $request, Room $room, int $statement): JsonResponse
    {
        $model = $this->statementRepository->findForRoom($room, $statement);
        if ($model === null) {
            throw new ApiException('STATEMENT_NOT_FOUND', 'Pernyataan tidak ditemukan di ruang ini.', 404);
        }

        $validated = $request->validated();
        $result = $this->statements->moderate(
            $room,
            $model,
            $validated['status'],
            $validated['rejection_reason'] ?? null,
        );

        return response()->json($result);
    }

    public function updateSettings(UpdateSettingsRequest $request, Room $room): JsonResponse
    {
        $validated = $request->validated();

        return response()->json(
            $this->statements->updateSettings($room, (bool) $validated['moderation_enabled']),
        );
    }

    public function close(Room $room): JsonResponse
    {
        return response()->json($this->archives->archiveRoom($room));
    }
}
