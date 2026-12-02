<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class ProductController extends Controller
{
    public function index(Request $r)
    {
        $staff = $r->user()->isStaff();
        $list = Product::when(! $staff, fn ($q) => $q->where('is_active', true))
            ->when($r->q, fn ($q, $s) => $q->where(fn ($w) => $w->where('name', 'like', "%$s%")->orWhere('sku', 'like', "%$s%")))
            ->when($r->category, fn ($q, $c) => $q->where('category', $c))
            ->orderBy('name')->get();

        // Customers see price and availability only, never exact stock
        return $staff ? $list : $list->map(fn ($p) => $p->only(['id', 'name', 'category', 'unit', 'price', 'gst_percent']) + ['in_stock' => $p->stock_qty > 0]);
    }

    // Public website: no login, no prices
    public function publicList()
    {
        return Product::where('is_active', true)->orderBy('category')->orderBy('name')->get(['id', 'name', 'category', 'unit']);
    }

    public function store(Request $r)
    {
        $data = $r->validate($this->rules());
        $stock = $data['stock_qty'] ?? 0;
        $p = Product::create($data);
        if ($stock > 0) $p->movements()->create(['user_id' => $r->user()->id, 'type' => 'in', 'quantity' => $stock, 'note' => 'Opening stock']);
        return response()->json($p, 201);
    }

    public function update(Request $r, Product $product)
    {
        $data = $r->validate($this->rules($product->id));
        unset($data['stock_qty']); // stock changes only through /stock so history stays correct
        $product->update($data);
        return $product;
    }

    public function destroy(Product $product)
    {
        $product->delete();
        return response()->noContent();
    }

    public function stock(Request $r, Product $product)
    {
        $d = $r->validate(['type' => 'required|in:in,out', 'quantity' => 'required|numeric|min:0.01', 'note' => 'nullable|string|max:150']);
        DB::transaction(function () use ($d, $product, $r) {
            $p = Product::lockForUpdate()->find($product->id);
            abort_if($d['type'] === 'out' && $p->stock_qty < $d['quantity'], 422, "Only {$p->stock_qty} {$p->unit} in stock.");
            $d['type'] === 'in' ? $p->increment('stock_qty', $d['quantity']) : $p->decrement('stock_qty', $d['quantity']);
            $p->movements()->create($d + ['user_id' => $r->user()->id]);
        });
        return $product->fresh();
    }

    public function movements(Product $product)
    {
        return $product->movements()->with('user')->take(15)->get();
    }

    private function rules($id = null): array
    {
        return [
            'name' => 'required|string|max:150',
            'sku' => ['nullable', 'string', 'max:50', Rule::unique('products')->ignore($id)],
            'category' => 'required|in:Sulphur,Pesticide,Other',
            'hsn_code' => 'nullable|string|max:10',
            'unit' => 'required|in:kg,ton,litre,bag,box',
            'price' => 'required|numeric|min:0',
            'gst_percent' => 'required|numeric|min:0|max:28',
            'stock_qty' => 'nullable|numeric|min:0',
            'min_stock' => 'nullable|numeric|min:0',
            'is_active' => 'boolean',
        ];
    }
}
