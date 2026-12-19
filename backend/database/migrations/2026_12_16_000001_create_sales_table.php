<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('sales', function (Blueprint $t) {
            $t->id();
            $t->string('sale_no')->unique();
            $t->date('sale_date');
            // section 1: kone vechyo
            $t->string('company_name');
            $t->string('owner_name')->nullable();
            $t->string('mobile', 15)->nullable();
            $t->string('gst_no', 20)->nullable();
            $t->string('batch_no', 60)->nullable();
            $t->string('grade', 10)->nullable();
            $t->unsignedInteger('bags')->default(0);
            $t->decimal('total_kg', 12, 2);
            // section 2: vehicle / transport
            $t->string('vehicle_no', 20)->nullable();
            $t->string('driver_name', 100)->nullable();
            $t->string('driver_mobile', 15)->nullable();
            $t->string('transporter_name', 150)->nullable();
            $t->string('transporter_mobile', 15)->nullable();
            $t->string('challan_file')->nullable();
            $t->text('notes')->nullable();
            $t->foreignId('created_by')->nullable()->constrained('users')->nullOnDelete();
            $t->timestamps();
        });
    }

    public function down(): void { Schema::dropIfExists('sales'); }
};
