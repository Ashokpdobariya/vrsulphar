<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GrindingBatch extends Model
{
    protected $fillable = [
        'batch_no', 'batch_date', 'grade', 'product_type','machine_no', 'operator', 'packing_type','started_at', 'ended_at',
        'raw_material_kg', 'heat_temp', 'moisture_percent', 'suspension_unit',
        'bags_filled', 'bag_weight_kg', 'output_kg',
        'lab_sulphur_percent', 'qc_status', 'fineness_value', 'fineness_unit', 'suspensibility_percent',
        'wettability_sec', 'wet_sieve_residue_percent', 'ph', 'bulk_density', 'appearance',
        'sulphur_kg', 'bentonite_kg', 'wetting_agent_kg', 'dispersing_agent_kg', 'supplier', 'raw_lot_no',
        'mfg_date', 'expiry_date', 'retention_sample', 'report_file', 'notes', 'created_by',
    ];
    protected $casts = [
        'batch_date' => 'date:Y-m-d',
        'mfg_date' => 'date:Y-m-d',
        'expiry_date' => 'date:Y-m-d',
        'retention_sample' => 'boolean',
    ];
    protected $appends = ['yield_percent', 'packed_kg', 'below_grade', 'report_url'];

    public function getYieldPercentAttribute(): ?float
    {
        if ($this->output_kg === null || (float) $this->raw_material_kg <= 0) return null;
        return round($this->output_kg / $this->raw_material_kg * 100, 1);
    }

    public function getPackedKgAttribute(): ?float
    {
        return $this->bag_weight_kg === null ? null : round($this->bags_filled * $this->bag_weight_kg, 2);
    }

    // lab ma sulphur % grade karta ochho aavyo?
    public function getBelowGradeAttribute(): bool
    {
        return $this->grade !== null && $this->lab_sulphur_percent !== null
            && (float) $this->lab_sulphur_percent < (float) $this->grade;
    }

    public function getReportUrlAttribute(): ?string
    {
        return $this->report_file ? url('uploads/grinding/' . $this->report_file) : null;
    }
}
