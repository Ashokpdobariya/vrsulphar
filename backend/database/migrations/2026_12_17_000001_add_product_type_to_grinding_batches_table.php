<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('grinding_batches', function (Blueprint $t) {
            if (! Schema::hasColumn('grinding_batches', 'product_type')) {
                $t->string('product_type', 30)->nullable();   // WP, WDG, SC, DP ...
            }
        });
    }

    public function down(): void
    {
        Schema::table('grinding_batches', fn (Blueprint $t) => $t->dropColumn('product_type'));
    }
};
