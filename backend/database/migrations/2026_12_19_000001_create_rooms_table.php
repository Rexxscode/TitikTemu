<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('rooms', function (Blueprint $table) {
            $table->id();
            $table->string('code', 16)->unique();
            $table->string('title', 160);
            $table->text('question');
            $table->text('description')->nullable();
            $table->string('language', 2)->default('id');
            $table->string('category', 80)->nullable();
            $table->string('academic_year', 16)->nullable();
            $table->string('status', 16)->default('open')->index();
            $table->boolean('moderation_enabled')->default(true);
            $table->string('moderator_hash', 255);
            $table->timestamp('closed_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('rooms');
    }
};
