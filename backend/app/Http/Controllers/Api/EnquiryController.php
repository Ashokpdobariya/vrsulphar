<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Enquiry;
use Illuminate\Http\Request;

class EnquiryController extends Controller
{
    // Public contact form
    public function store(Request $r)
    {
        if ($r->filled('website')) return response()->json(['message' => 'Thank you.'], 201); // spam trap field

        $d = $r->validate([
            'name' => 'required|string|max:120',
            'mobile' => 'required|digits:10',
            'email' => 'nullable|email|max:150',
            'company_name' => 'nullable|string|max:150',
            'message' => 'required|string|max:1000',
        ]);
        Enquiry::create($d);
        return response()->json(['message' => 'Thank you. We will call you soon.'], 201);
    }

    // admin / subadmin
    public function index(Request $r)
    {
        return Enquiry::when($r->status, fn ($q, $s) => $q->where('status', $s))->latest()->paginate(15);
    }

    public function update(Request $r, Enquiry $enquiry)
    {
        $enquiry->update($r->validate(['status' => 'required|in:new,done']));
        return $enquiry;
    }
}
