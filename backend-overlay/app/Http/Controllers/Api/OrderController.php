<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class OrderController extends Controller
{
    public function index(Request $r)
    {
        $q = Order::with('user:id,name,company_name,mobile');
        if (! $r->user()->isStaff()) $q->where('user_id', $r->user()->id);

        return $q->when($r->status, fn ($q, $s) => $q->where('status', $s))
            ->when($r->q, fn ($q, $s) => $q->where(fn ($w) => $w->where('order_no', 'like', "%$s%")->orWhere('product', 'like', "%$s%")))
            ->latest()->paginate(15);
    }

    public function store(Request $r)
    {
        $d = $r->validate([
            'product_id' => 'required|exists:products,id',
            'quantity' => 'required|numeric|min:0.01',
            'notes' => 'nullable|string|max:500',
        ]);
        $p = Product::where('is_active', true)->findOrFail($d['product_id']);

        $order = Order::create([
            'user_id' => $r->user()->id,
            'product_id' => $p->id,
            'product' => $p->name,
            'quantity' => $d['quantity'],
            'unit' => $p->unit,
            'rate' => $p->price,                       // price is locked at order time
            'gst_percent' => $p->gst_percent,
            'amount' => round($d['quantity'] * $p->price, 2),
            'notes' => $d['notes'] ?? null,
            'order_no' => 'ORD-' . now()->format('ymd') . '-' . strtoupper(substr(uniqid(), -4)),
        ]);
        return response()->json($order, 201);
    }

    // admin / subadmin: change status, or negotiate the rate
    public function update(Request $r, Order $order)
    {
        $d = $r->validate([
            'status' => 'required|in:pending,confirmed,dispatched,delivered,cancelled',
            'rate' => 'nullable|numeric|min:0',
        ]);
        abort_if(isset($d['rate']) && $order->invoice_no && (float) $d['rate'] !== (float) $order->rate, 422, 'Invoice already issued; the rate cannot change.');

        DB::transaction(function () use ($order, $d, $r) {
            if (isset($d['rate'])) {
                $order->rate = $d['rate'];
                $order->amount = round($order->quantity * $d['rate'], 2);
            }
            $ships = in_array($d['status'], ['dispatched', 'delivered']);

            // Dispatch takes stock out of the godown
            if ($ships && ! $order->stock_deducted && $order->product_id) {
                $p = Product::lockForUpdate()->find($order->product_id);
                abort_if($p->stock_qty < $order->quantity, 422, "Not enough stock of {$p->name}: {$p->stock_qty} {$p->unit} available.");
                $p->decrement('stock_qty', $order->quantity);
                $p->movements()->create(['user_id' => $r->user()->id, 'type' => 'out', 'quantity' => $order->quantity, 'note' => "Order {$order->order_no}"]);
                $order->stock_deducted = true;
            }
            // Cancelling after dispatch puts it back
            if ($d['status'] === 'cancelled' && $order->stock_deducted) {
                $p = Product::lockForUpdate()->find($order->product_id);
                $p->increment('stock_qty', $order->quantity);
                $p->movements()->create(['user_id' => $r->user()->id, 'type' => 'in', 'quantity' => $order->quantity, 'note' => "Cancelled {$order->order_no}"]);
                $order->stock_deducted = false;
            }
            $order->status = $d['status'];
            $order->save();
        });
        return $order->fresh();
    }
}
