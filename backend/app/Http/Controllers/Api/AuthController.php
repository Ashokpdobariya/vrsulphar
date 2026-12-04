<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\User;
use Illuminate\Auth\Events\Registered;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Mail;

class AuthController extends Controller
{
    public function register(Request $r)
    {
        $r->merge(['gst_no' => strtoupper(str_replace(' ', '', (string) $r->gst_no))]);
        $data = $r->validate([
            'name' => 'required|string|max:120',
            'email' => 'required|email|unique:users',
            'mobile' => 'required|digits:10',
            'company_name' => 'required|string|max:150',
            'address' => 'required|string|max:500',
            'password' => 'required|min:8|confirmed',
            'gst_no' => ['nullable', 'regex:/^[0-9]{2}[A-Z]{5}[0-9]{4}[A-Z][1-9A-Z]Z[0-9A-Z]$/'],
            
        ], [
            'gst_no.regex' => 'The GST number is not valid. It must be 15 characters, like 24ABCDE1234F1Z5.',
        ]);
        $gst = $data['gst_no'] ?: null;
        unset($data['gst_no']);
        $user = User::create($data + ['role' => 'user']);
        $user->company()->create([
            'company_name' => $data['company_name'],
            'address' => $data['address'],
            'gst_no' => $gst,
        ]);
        event(new Registered($user)); // sends the email-verification link

        return response()->json(['message' => 'Account created. Check your email and click the verification link.'], 201);
    }

    public function login(Request $r)
    {
        $r->validate(['email' => 'required|email', 'password' => 'required']);
        $user = User::where('email', $r->email)->first();

        if (! $user || ! Hash::check($r->password, $user->password)) {
            return response()->json(['message' => 'Email or password is incorrect.'], 422);
        }
        if (! $user->hasVerifiedEmail()) {
            return response()->json(['message' => 'Verify your email first.', 'needs_verification' => true], 403);
        }

        // Customers log in directly. Only admin / subadmin need the email code.
        if (! $user->isStaff()) {
            return response()->json(['token' => $user->createToken('web')->plainTextToken, 'user' => $user]);
        }

        // 2FA step (staff only): email a 6-digit code valid for 10 minutes
        $code = (string) random_int(100000, 999999);
        $user->forceFill(['two_factor_code' => hash('sha256', $code), 'two_factor_expires_at' => now()->addMinutes(10)])->save();
        Mail::raw("Your login code is $code. It expires in 10 minutes.", fn ($m) => $m->to($user->email)->subject('Your login code'));

        return response()->json(['two_factor' => true, 'message' => 'We emailed you a 6-digit code.']);
    }

    public function verifyTwoFactor(Request $r)
    {
        $r->validate(['email' => 'required|email', 'code' => 'required|digits:6']);
        $user = User::where('email', $r->email)->first();

        if (! $user || ! $user->two_factor_code || now()->gt($user->two_factor_expires_at)
            || ! hash_equals($user->two_factor_code, hash('sha256', $r->code))) {
            return response()->json(['message' => 'The code is wrong or has expired.'], 422);
        }
        $user->forceFill(['two_factor_code' => null, 'two_factor_expires_at' => null])->save();

        return response()->json(['token' => $user->createToken('web')->plainTextToken, 'user' => $user]);
    }

    public function resendVerification(Request $r)
    {
        $r->validate(['email' => 'required|email']);
        $user = User::where('email', $r->email)->first();
        if ($user && ! $user->hasVerifiedEmail()) $user->sendEmailVerificationNotification();

        return response()->json(['message' => 'If the account exists, a new link was sent.']);
    }

    public function me(Request $r) { return $r->user()->load('company'); }

    public function logout(Request $r)
    {
        $r->user()->currentAccessToken()->delete();
        return response()->json(['message' => 'Logged out']);
    }
}
