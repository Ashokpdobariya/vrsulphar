<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('grinding_batches', function (Blueprint $t) {
            if (! Schema::hasColumn('grinding_batches', 'suspension_qty')) {
                $t->decimal('suspension_qty', 12, 2)->nullable();
            }
            if (! Schema::hasColumn('grinding_batches', 'suspension_unit')) {
                $t->string('suspension_unit', 10)->default('kg');
            }
        });
    }

    public function down(): void {}
};