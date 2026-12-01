<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('users', function (Blueprint $t) {
            $t->string('mobile', 15)->nullable();
            $t->string('company_name')->nullable();
            $t->text('address')->nullable();
            $t->string('role')->default('user'); // admin | subadmin | user
            $t->string('two_factor_code')->nullable();
            $t->timestamp('two_factor_expires_at')->nullable();
        });
    }

    public function down(): void
    {
        Schema::table('users', fn (Blueprint $t) => $t->dropColumn(['mobile', 'company_name', 'address', 'role', 'two_factor_code', 'two_factor_expires_at']));
    }
};
