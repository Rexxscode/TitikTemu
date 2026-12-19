<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreStatementRequest;
use App\Models\Room;
use App\Services\StatementService;
use App\Support\VoterToken;
use Illuminate\Http\JsonResponse;

class StatementController extends Controller
{
    public function __construct(private readonly StatementService $statements) {}

    public function store(StoreStatementRequest $request, Room $room): JsonResponse
    {
        $voterHash = VoterToken::hashFromRequest($request);
        $validated = $request->validated();

        $result = $this->statements->submit(
            $room,
            $voterHash,
            $validated['text'],
            $validated['lang'] ?? null,
        );

        return response()->json($result, 201);
    }
}
