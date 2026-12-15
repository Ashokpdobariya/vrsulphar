<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::table('grinding_batches', function (Blueprint $t) {
            // batch
            $t->string('grade', 10)->nullable();                         // 80 / 90 / 95
            $t->string('machine_no', 50)->nullable();
            $t->string('operator', 100)->nullable();
            $t->string('packing_type', 60)->nullable();
            // quality check
            $t->decimal('lab_sulphur_percent', 5, 2)->nullable();
            $t->string('qc_status', 10)->default('hold');                // pass | hold | fail
            $t->decimal('fineness_value', 8, 2)->nullable();
            $t->string('fineness_unit', 10)->default('micron');          // micron | mesh
            $t->decimal('suspensibility_percent', 5, 2)->nullable();
            $t->decimal('wettability_sec', 8, 2)->nullable();
            $t->decimal('wet_sieve_residue_percent', 5, 2)->nullable();
            $t->decimal('ph', 4, 2)->nullable();
            $t->decimal('bulk_density', 8, 3)->nullable();
            $t->string('appearance')->nullable();
            // formulation
            $t->decimal('sulphur_kg', 12, 2)->nullable();
            $t->decimal('bentonite_kg', 12, 2)->nullable();
            $t->decimal('wetting_agent_kg', 12, 2)->nullable();
            $t->decimal('dispersing_agent_kg', 12, 2)->nullable();
            $t->string('supplier')->nullable();
            $t->string('raw_lot_no', 60)->nullable();
            // compliance
            $t->date('mfg_date')->nullable();
            $t->date('expiry_date')->nullable();
            $t->boolean('retention_sample')->default(false);
            $t->string('report_file')->nullable();                       // lab report (PDF / photo)
        });
    }

    public function down(): void
    {
        Schema::table('grinding_batches', fn (Blueprint $t) => $t->dropColumn([
            'grade', 'machine_no', 'operator', 'packing_type', 'lab_sulphur_percent', 'qc_status', 'fineness_value', 'fineness_unit',
            'suspensibility_percent', 'wettability_sec', 'wet_sieve_residue_percent', 'ph', 'bulk_density', 'appearance',
            'sulphur_kg', 'bentonite_kg', 'wetting_agent_kg', 'dispersing_agent_kg', 'supplier', 'raw_lot_no',
            'mfg_date', 'expiry_date', 'retention_sample', 'report_file',
        ]));
    }
};
