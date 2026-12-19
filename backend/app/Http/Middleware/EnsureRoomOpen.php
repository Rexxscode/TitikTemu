<?php

namespace App\Http\Middleware;

use App\Exceptions\ApiException;
use App\Models\Room;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureRoomOpen
{
    public function handle(Request $request, Closure $next): Response
    {
        $room = $request->route('room');
        if (! $room instanceof Room) {
            throw new ApiException('ROOM_NOT_FOUND', 'Ruang musyawarah tidak ditemukan.', 404);
        }
        if (! $room->isOpen()) {
            throw new ApiException('ROOM_CLOSED', 'Ruang musyawarah sudah ditutup dan bersifat read-only.', 409);
        }

        return $next($request);
    }
}
