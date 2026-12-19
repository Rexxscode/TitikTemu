<?php

namespace App\Providers;

use App\Domain\Consensus\ConsensusEngine;
use App\Repositories\Contracts\ArchiveRepositoryInterface;
use App\Repositories\Contracts\CommitmentRepositoryInterface;
use App\Repositories\Contracts\RoomRepositoryInterface;
use App\Repositories\Contracts\StatementRepositoryInterface;
use App\Repositories\Contracts\VoteRepositoryInterface;
use App\Repositories\Eloquent\ArchiveRepository;
use App\Repositories\Eloquent\CommitmentRepository;
use App\Repositories\Eloquent\RoomRepository;
use App\Repositories\Eloquent\StatementRepository;
use App\Repositories\Eloquent\VoteRepository;
use Illuminate\Support\ServiceProvider;

class AppServiceProvider extends ServiceProvider
{
    /**
     * Register any application services.
     */
    public function register(): void
    {
        $this->app->bind(RoomRepositoryInterface::class, RoomRepository::class);
        $this->app->bind(StatementRepositoryInterface::class, StatementRepository::class);
        $this->app->bind(VoteRepositoryInterface::class, VoteRepository::class);
        $this->app->bind(CommitmentRepositoryInterface::class, CommitmentRepository::class);
        $this->app->bind(ArchiveRepositoryInterface::class, ArchiveRepository::class);
        $this->app->singleton(ConsensusEngine::class);
    }

    /**
     * Bootstrap any application services.
     */
    public function boot(): void
    {
        //
    }
}
