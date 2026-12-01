<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('companies', function (Blueprint $t) {
            $t->id();
            $t->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $t->string('company_name');
            $t->string('business_type')->default('Sulphur manufacturing');
            $t->string('main_products')->nullable();
            $t->text('address')->nullable();
            $t->string('city')->nullable();
            $t->string('state')->nullable();
            $t->string('pincode', 10)->nullable();
            $t->string('gst_no', 20)->nullable();
            $t->string('licence_no', 50)->nullable();
            $t->timestamps();
        });
    }

    public function down(): void { Schema::dropIfExists('companies'); }
};
