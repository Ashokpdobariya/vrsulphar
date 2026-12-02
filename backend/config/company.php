<?php

// Seller details printed on every invoice. Set the COMPANY_* values in .env.
return [
    'name' => env('COMPANY_NAME', 'Your Company Pvt. Ltd.'),
    'address' => env('COMPANY_ADDRESS', 'Plot No. 1, GIDC, Ahmedabad, Gujarat 380001'),
    'state' => env('COMPANY_STATE', 'Gujarat'),
    'gst' => env('COMPANY_GST', '24XXXXXXXXXXXZ5'),
    'licence' => env('COMPANY_LICENCE', ''),
    'phone' => env('COMPANY_PHONE', ''),
    'email' => env('COMPANY_EMAIL', ''),
    'bank' => env('COMPANY_BANK', 'Bank name, A/c no., IFSC'),
    'frontend_url' => env('FRONTEND_URL', 'http://localhost:5173'),
];
