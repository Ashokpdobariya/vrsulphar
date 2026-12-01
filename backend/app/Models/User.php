<?php

namespace App\Models;

use Illuminate\Contracts\Auth\MustVerifyEmail;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;

class User extends Authenticatable implements MustVerifyEmail
{
    use HasApiTokens, HasFactory, Notifiable;

    protected $fillable = ['name', 'email', 'mobile', 'company_name', 'address', 'role', 'password'];
    protected $hidden = ['password', 'remember_token', 'two_factor_code', 'two_factor_expires_at'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'two_factor_expires_at' => 'datetime',
            'password' => 'hashed',
        ];
    }

    public function company() { return $this->hasOne(Company::class); }
    public function orders() { return $this->hasMany(Order::class); }
    public function isStaff(): bool { return in_array($this->role, ['admin', 'subadmin']); }
}
