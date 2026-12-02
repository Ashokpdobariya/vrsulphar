<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Product extends Model
{
    protected $fillable = ['name', 'sku', 'category', 'hsn_code', 'unit', 'price', 'gst_percent', 'stock_qty', 'min_stock', 'is_active', 'image'];
    protected $casts = ['is_active' => 'boolean'];
    protected $appends = ['image_url'];

    // Full link to the photo, or null when no photo is uploaded
    public function getImageUrlAttribute(): ?string
    {
        return $this->image ? url('uploads/products/' . $this->image) : null;
    }

    public function movements() { return $this->hasMany(StockMovement::class)->latest(); }
}
