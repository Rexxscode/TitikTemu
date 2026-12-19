<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreCommitmentRequest;
use App\Http\Requests\UpdateCommitmentRequest;
use App\Models\Room;
use App\Services\CommitmentService;
use Illuminate\Http\JsonResponse;

class CommitmentController extends Controller
{
    public function __construct(private readonly CommitmentService $commitments) {}

    public function index(Room $room): JsonResponse
    {
        return response()->json(['commitments' => $this->commitments->list($room)]);
    }

    public function store(StoreCommitmentRequest $request, Room $room): JsonResponse
    {
        $commitment = $this->commitments->create($room, $request->validated());

        return response()->json(['commitment' => $commitment], 201);
    }

    public function update(UpdateCommitmentRequest $request, Room $room, int $commitment): JsonResponse
    {
        $updated = $this->commitments->updateForRoom($room, $commitment, $request->validated());

        return response()->json(['commitment' => $updated]);
    }
}
