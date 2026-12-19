<?php

namespace App\Support;

use App\Exceptions\ApiException;
use Illuminate\Http\Request;

final class VoterToken
{
    private const PATTERN = '/^[A-Za-z0-9_-]{16,128}$/';

    /**
     * Resolve the hashed anonymous voter identity from the X-Voter-Token header.
     * Raw tokens are never stored; only their SHA-256 hash is persisted.
     */
    public static function hashFromRequest(Request $request, bool $required = true): ?string
    {
        $token = $request->header('X-Voter-Token');

        if (! is_string($token) || $token === '') {
            if ($required) {
                throw new ApiException('VOTER_TOKEN_REQUIRED', 'Token peserta tidak ditemukan.', 400);
            }

            return null;
        }

        if (! preg_match(self::PATTERN, $token)) {
            throw new ApiException('VOTER_TOKEN_INVALID', 'Token peserta tidak valid.', 400);
        }

        return hash('sha256', $token);
    }

    public static function hash(string $token): string
    {
        return hash('sha256', $token);
    }
}
