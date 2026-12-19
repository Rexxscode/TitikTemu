<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreVoteRequest;
use App\Models\Room;
use App\Services\VoteService;
use App\Support\VoterToken;
use Illuminate\Http\JsonResponse;

class VoteController extends Controller
{
    public function __construct(private readonly VoteService $votes) {}

    public function store(StoreVoteRequest $request, Room $room): JsonResponse
    {
        $voterHash = VoterToken::hashFromRequest($request);
        $validated = $request->validated();

        $result = $this->votes->cast(
            $room,
            $voterHash,
            (int) $validated['statement_id'],
            (int) $validated['value'],
        );

        return response()->json($result);
    }
}
