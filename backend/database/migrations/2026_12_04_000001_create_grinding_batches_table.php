<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('grinding_batches', function (Blueprint $t) {
            $t->id();
            $t->string('batch_no')->unique();
            $t->date('batch_date');
            $t->decimal('raw_material_kg', 12, 2);
            $t->decimal('heat_temp', 6, 1)->nullable();
            $t->decimal('moisture_percent', 5, 2)->nullable();
            $t->unsignedInteger('bags_filled')->default(0);
            $t->decimal('bag_weight_kg', 8, 2)->nullable();
            $t->decimal('output_kg', 12, 2)->nullable();
            $t->text('notes')->nullable();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });
    }

    public function down(): void { Schema::dropIfExists('grinding_batches'); }
};