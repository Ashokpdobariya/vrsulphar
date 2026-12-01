<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Company extends Model
{
    protected $fillable = ['user_id', 'company_name', 'business_type', 'main_products', 'address', 'city', 'state', 'pincode', 'gst_no', 'licence_no'];
}
