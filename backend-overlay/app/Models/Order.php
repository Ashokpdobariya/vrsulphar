<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class Order extends Model
{
    protected $fillable = ['user_id', 'product_id', 'order_no', 'product', 'quantity', 'unit', 'rate', 'gst_percent', 'amount', 'status', 'notes'];
    protected $casts = ['stock_deducted' => 'boolean'];

    public function user() { return $this->belongsTo(User::class); }
    public function product() { return $this->belongsTo(Product::class); }
}
