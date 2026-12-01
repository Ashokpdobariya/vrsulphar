<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('orders', function (Blueprint $t) {
            $t->id();
            $t->string('order_no')->unique();
            $t->foreignId('user_id')->constrained()->cascadeOnDelete();
            $t->string('product');
            $t->decimal('quantity', 10, 2);
            $t->string('unit')->default('kg');
            $t->decimal('amount', 12, 2)->nullable();
            $t->string('status')->default('pending'); // pending|confirmed|dispatched|delivered|cancelled
            $t->text('notes')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void { Schema::dropIfExists('orders'); }
};
