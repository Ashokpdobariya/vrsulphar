<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('grinding_batches', function (Blueprint $t) {
            $t->dateTime('started_at')->nullable();
            $t->dateTime('ended_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('grinding_batches', fn (Blueprint $t) => $t->dropColumn(['started_at', 'ended_at']));
    }
};