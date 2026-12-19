<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('votes', function (Blueprint $table) {
            $table->id();
            $table->foreignId('room_id')->constrained()->cascadeOnDelete();
            $table->foreignId('statement_id')->constrained()->cascadeOnDelete();
            $table->string('voter_token', 64);
            $table->tinyInteger('value');
            $table->timestamps();

            $table->unique(['statement_id', 'voter_token']);
            $table->index(['room_id', 'voter_token']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('votes');
    }
};
