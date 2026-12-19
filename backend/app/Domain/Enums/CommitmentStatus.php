<?php

namespace App\Domain\Enums;

enum CommitmentStatus: string
{
    case Planned = 'planned';
    case InProgress = 'in_progress';
    case Done = 'done';
    case Deferred = 'deferred';
}
