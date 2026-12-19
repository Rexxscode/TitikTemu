<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('archive_snapshots', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->unique()->constrained()->cascadeOnDelete();
            $table->unsignedInteger('participant_count')->default(0);
            $table->json('clusters_json')->nullable();
            $table->json('bridge_ids')->nullable();
            $table->json('divisive_ids')->nullable();
            $table->longText('snapshot_json')->nullable();
            $table->timestamp('archived_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('archive_snapshots');
    }
};
