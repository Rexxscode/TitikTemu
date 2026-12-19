<?php

namespace App\Http\Middleware;

use App\Exceptions\ApiException;
use App\Models\Room;
use Closure;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Symfony\Component\HttpFoundation\Response;

class EnsureModerator
{
    public function handle(Request $request, Closure $next): Response
    {
        $room = $request->route('room');
        if (! $room instanceof Room) {
            throw new ApiException('ROOM_NOT_FOUND', 'Ruang musyawarah tidak ditemukan.', 404);
        }

        $token = $request->header('X-Moderator-Token');
        if (! is_string($token) || $token === '' || ! Hash::check($token, $room->moderator_hash)) {
            throw new ApiException('MODERATOR_UNAUTHORIZED', 'Token moderator tidak valid untuk ruang ini.', 403);
        }

        return $next($request);
    }
}
