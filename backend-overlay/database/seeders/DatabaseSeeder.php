<?php

namespace Database\Seeders;

use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        foreach ([
            ['Admin', 'admin@example.com', 'admin'],
            ['Sub Admin', 'subadmin@example.com', 'subadmin'],
        ] as [$name, $email, $role]) {
            $u = User::firstOrCreate(['email' => $email], [
                'name' => $name, 'role' => $role, 'password' => 'Admin@12345',
                'mobile' => '9999999999', 'company_name' => 'Head Office',
            ]);
            $u->forceFill(['email_verified_at' => now()])->save();
        }

        // Sample products. Check price, GST % and HSN with your accountant before use.
        foreach ([
            ['Sulphur 80% WDG', 'SUL-80-WDG', 'Sulphur', '2503', 'kg', 95, 5, 5000, 500],
            ['Wettable Sulphur 80% WP', 'SUL-80-WP', 'Sulphur', '2503', 'kg', 88, 5, 3000, 500],
            ['Micronized Sulphur', 'SUL-MICRO', 'Sulphur', '2503', 'kg', 80, 5, 8000, 1000],
            ['Bentonite Sulphur 90%', 'SUL-BEN-90', 'Sulphur', '2503', 'kg', 62, 5, 10000, 1500],
            ['Fungicide (powder)', 'PES-FUN', 'Pesticide', '3808', 'kg', 420, 18, 400, 100],
            ['Insecticide (liquid)', 'PES-INS', 'Pesticide', '3808', 'litre', 650, 18, 250, 80],
        ] as [$name, $sku, $cat, $hsn, $unit, $price, $gst, $stock, $min]) {
            Product::firstOrCreate(['sku' => $sku], [
                'name' => $name, 'category' => $cat, 'hsn_code' => $hsn, 'unit' => $unit,
                'price' => $price, 'gst_percent' => $gst, 'stock_qty' => $stock, 'min_stock' => $min,
            ]);
        }
    }
}
