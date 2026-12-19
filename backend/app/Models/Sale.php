<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Sale extends Model
{
    protected $fillable = [
        'sale_no', 'sale_date', 'company_name', 'owner_name', 'mobile', 'gst_no', 'batch_no', 'grade',
        'bags', 'total_kg', 'vehicle_no', 'driver_name', 'driver_mobile', 'transporter_name',
        'transporter_mobile', 'challan_file', 'notes', 'created_by',
    ];
    protected $casts = ['sale_date' => 'date:Y-m-d'];
    protected $appends = ['total_ton', 'challan_url'];

    public function getTotalTonAttribute(): float
    {
        return round((float) $this->total_kg / 1000, 3);
    }

    public function getChallanUrlAttribute(): ?string
    {
        return $this->challan_file ? url('uploads/challan/' . $this->challan_file) : null;
    }
}
