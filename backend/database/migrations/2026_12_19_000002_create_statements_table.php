<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('statements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained()->cascadeOnDelete();
            $table->string('text', 200);
            $table->string('lang', 2)->default('id');
            $table->string('status', 16)->default('pending');
            $table->boolean('is_seed')->default(false);
            $table->string('rejection_reason', 40)->nullable();
            $table->string('voter_token', 64)->nullable()->index();
            $table->timestamps();

            $table->index(['room_id', 'status']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('statements');
    }
};
