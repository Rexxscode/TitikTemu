<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\StoreRoomRequest;
use App\Models\Room;
use App\Services\RoomService;
use App\Support\VoterToken;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class RoomController extends Controller
{
    public function __construct(private readonly RoomService $rooms) {}

    public function store(StoreRoomRequest $request): JsonResponse
    {
        return response()->json($this->rooms->create($request->validated()), 201);
    }

    public function show(Request $request, Room $room): JsonResponse
    {
        $voterHash = VoterToken::hashFromRequest($request, false);

        return response()->json($this->rooms->publicState($room, $voterHash));
    }

    public function matrix(Request $request, Room $room): JsonResponse
    {
        $voterHash = VoterToken::hashFromRequest($request, false);

        return response()->json($this->rooms->matrix($room, $voterHash));
    }
}
