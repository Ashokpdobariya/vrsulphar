<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('products', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('sku')->nullable()->unique();
            $t->string('category')->default('Sulphur'); // Sulphur | Pesticide | Other
            $t->string('hsn_code', 10)->nullable();
            $t->string('unit', 10)->default('kg');
            $t->decimal('price', 10, 2)->default(0);       // per unit, excl. GST
            $t->decimal('gst_percent', 5, 2)->default(18);
            $t->decimal('stock_qty', 12, 2)->default(0);
            $t->decimal('min_stock', 12, 2)->default(0);   // low-stock alert level
            $t->boolean('is_active')->default(true);
            $t->timestamps();
        });

        Schema::create('stock_movements', function (Blueprint $t) {
            $t->id();
            $t->foreignId('product_id')->constrained()->cascadeOnDelete();
            $t->foreignId('user_id')->nullable()->constrained()->nullOnDelete();
            $t->string('type', 5); // in | out
            $t->decimal('quantity', 12, 2);
            $t->string('note')->nullable();
            $t->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('stock_movements');
        Schema::dropIfExists('products');
    }
};
