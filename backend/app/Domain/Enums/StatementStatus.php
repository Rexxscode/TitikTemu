<?php

namespace App\Domain\Enums;

enum StatementStatus: string
{
    case Pending = 'pending';
    case Approved = 'approved';
    case Rejected = 'rejected';
}
