<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    protected $fillable = ['name', 'sku', 'category', 'hsn_code', 'unit', 'price', 'gst_percent', 'stock_qty', 'min_stock', 'is_active'];
    protected $casts = ['is_active' => 'boolean'];

    public function movements() { return $this->hasMany(StockMovement::class)->latest(); }
}
