<?php

namespace App\Domain\Enums;

enum RoomStatus: string
{
    case Open = 'open';
    case Closed = 'closed';
}
