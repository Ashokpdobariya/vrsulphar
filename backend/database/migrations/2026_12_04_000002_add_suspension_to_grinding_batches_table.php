<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('grinding_batches', function (Blueprint $t) {
           
            $t->string('suspension_unit', 10)->default('kg');
        });
    }

    public function down(): void
    {
        Schema::table('grinding_batches', fn (Blueprint $t) => $t->dropColumn(['suspension_unit']));
    }
};