<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('enquiries', function (Blueprint $t) {
            $t->id();
            $t->string('name');
            $t->string('mobile', 15);
            $t->string('email')->nullable();
            $t->string('company_name')->nullable();
            $t->text('message');
            $t->string('status')->default('new'); // new | done
            $t->timestamps();
        });
    }

    public function down(): void { Schema::dropIfExists('enquiries'); }
};
