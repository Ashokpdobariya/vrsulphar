<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;

class CompanyController extends Controller
{
    public function show(Request $r) { return $r->user()->company ?? (object) []; }

    public function save(Request $r)
    {
        $data = $r->validate([
            'company_name' => 'required|string|max:150',
            'business_type' => 'required|in:Sulphur manufacturing,Pesticide manufacturing,Both',
            'main_products' => 'nullable|string|max:255',
            'address' => 'required|string|max:500',
            'city' => 'nullable|string|max:80',
            'state' => 'nullable|string|max:80',
            'pincode' => 'nullable|digits:6',
            'gst_no' => 'nullable|string|size:15',
            'licence_no' => 'nullable|string|max:50',
        ]);
        $company = $r->user()->company()->updateOrCreate(['user_id' => $r->user()->id], $data);
        $r->user()->update(['company_name' => $data['company_name'], 'address' => $data['address']]);
        return $company;
    }
}
