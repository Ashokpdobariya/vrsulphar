<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('orders', function (Blueprint $t) {
            $t->foreignId('product_id')->nullable()->constrained()->nullOnDelete();
            $t->decimal('rate', 10, 2)->nullable();
            $t->decimal('gst_percent', 5, 2)->default(0);
            $t->boolean('stock_deducted')->default(false);
            $t->string('invoice_no')->nullable()->unique();
            $t->date('invoice_date')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('orders', fn (Blueprint $t) => $t->dropColumn(['rate', 'gst_percent', 'stock_deducted', 'invoice_no', 'invoice_date']));
    }
};
