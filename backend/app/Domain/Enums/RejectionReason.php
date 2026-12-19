<?php

namespace App\Domain\Enums;

enum RejectionReason: string
{
    case Duplicate = 'duplicate';
    case Rude = 'rude';
    case OffTopic = 'off_topic';
    case Other = 'other';
}
