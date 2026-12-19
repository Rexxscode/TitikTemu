<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Services\ArchiveService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ArchiveController extends Controller
{
    public function __construct(private readonly ArchiveService $archives) {}

    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'q' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', 'string', 'max:80'],
            'year' => ['nullable', 'string', 'max:16'],
        ]);

        $filters = array_filter(
            $validated,
            fn ($value): bool => $value !== null && $value !== '',
        );

        return response()->json($this->archives->search($filters));
    }

    public function show(string $code): JsonResponse
    {
        return response()->json($this->archives->detail($code));
    }
}
