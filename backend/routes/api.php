<?php

use App\Http\Controllers\Api\ArchiveController;
use App\Http\Controllers\Api\CommitmentController;
use App\Http\Controllers\Api\ModerationController;
use App\Http\Controllers\Api\RoomController;
use App\Http\Controllers\Api\StatementController;
use App\Http\Controllers\Api\VoteController;
use App\Http\Middleware\EnsureModerator;
use App\Http\Middleware\EnsureRoomOpen;
use Illuminate\Support\Facades\Route;

Route::get('/health', fn () => response()->json([
    'status' => 'ok',
    'app' => config('app.name'),
    'time' => now()->toIso8601String(),
]));

Route::get('/ping', fn () => response()->json(['message' => 'pong']));

/*
|--------------------------------------------------------------------------
| Public & participant endpoints (anonymous, identified by X-Voter-Token)
|--------------------------------------------------------------------------
*/
Route::post('/rooms', [RoomController::class, 'store']);
Route::get('/rooms/{room}', [RoomController::class, 'show']);
Route::get('/rooms/{room}/matrix', [RoomController::class, 'matrix']);
Route::get('/rooms/{room}/commitments', [CommitmentController::class, 'index']);

Route::middleware(EnsureRoomOpen::class)->group(function (): void {
    Route::post('/rooms/{room}/statements', [StatementController::class, 'store']);
    Route::post('/rooms/{room}/votes', [VoteController::class, 'store']);
});

/*
|--------------------------------------------------------------------------
| Moderator endpoints (X-Moderator-Token, issued once at room creation)
|--------------------------------------------------------------------------
*/
Route::middleware(EnsureModerator::class)->prefix('rooms/{room}')->group(function (): void {
    Route::get('/moderation', [ModerationController::class, 'index']);
    Route::patch('/statements/{statement}', [ModerationController::class, 'updateStatement']);
    Route::patch('/settings', [ModerationController::class, 'updateSettings']);
    Route::post('/close', [ModerationController::class, 'close']);
    Route::post('/commitments', [CommitmentController::class, 'store']);
    Route::patch('/commitments/{commitment}', [CommitmentController::class, 'update']);
});

/*
|--------------------------------------------------------------------------
| Arsip Mufakat (public, read-only snapshots of closed rooms)
|--------------------------------------------------------------------------
*/
Route::get('/archive', [ArchiveController::class, 'index']);
Route::get('/archive/{code}', [ArchiveController::class, 'show']);
