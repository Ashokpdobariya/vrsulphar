<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Enquiry;
use App\Models\Order;
use App\Models\Product;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminController extends Controller
{
    public function stats()
    {
        return [
            'users' => User::where('role', 'user')->count(),
            'staff' => User::whereIn('role', ['admin', 'subadmin'])->count(),
            'orders' => Order::count(),
            'pending' => Order::where('status', 'pending')->count(),
            'revenue' => (float) Order::whereIn('status', ['confirmed', 'dispatched', 'delivered'])->sum('amount'),
            'low_stock' => Product::where('is_active', true)->whereColumn('stock_qty', '<=', 'min_stock')->count(),
            'enquiries' => Enquiry::where('status', 'new')->count(),
            'recent' => Order::with('user:id,name,company_name')->latest()->take(5)->get(),
        ];
    }

    public function users(Request $r)
    {
        return User::with('company')
            ->when($r->q, fn ($q, $s) => $q->where(fn ($w) => $w->where('name', 'like', "%$s%")
                ->orWhere('email', 'like', "%$s%")->orWhere('company_name', 'like', "%$s%")->orWhere('mobile', 'like', "%$s%")))
            ->when($r->role, fn ($q, $role) => $q->where('role', $role))
            ->latest()->paginate(15);
    }

    public function store(Request $r)
    {
        $data = $r->validate($this->rules() + ['password' => 'required|min:8']);
        $user = User::create($data);
        $user->forceFill(['email_verified_at' => now()])->save(); // created by admin = trusted
        return response()->json($user, 201);
    }

    public function update(Request $r, User $user)
    {
        $data = $r->validate($this->rules($user->id) + ['password' => 'nullable|min:8']);
        if (empty($data['password'])) unset($data['password']);
        $user->update($data);
        return $user;
    }

    public function destroy(Request $r, User $user)
    {
        abort_if($user->id === $r->user()->id, 422, 'You cannot delete your own account.');
        $user->delete();
        return response()->noContent();
    }

    private function rules($id = null): array
    {
        return [
            'name' => 'required|string|max:120',
            'email' => ['required', 'email', Rule::unique('users')->ignore($id)],
            'mobile' => 'required|digits:10',
            'company_name' => 'nullable|string|max:150',
            'address' => 'nullable|string|max:500',
            'role' => 'required|in:admin,subadmin,user',
        ];
    }
}
