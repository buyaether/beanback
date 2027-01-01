<?php

namespace App\Http;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class StoreAccess
{
    public function handle(Request $request, \Closure $next)
    {
        $user = $request->user();
        if (! config('beanback.demo')) {
            if (! $user) {
                if ($request->expectsJson() || $request->is('api/*') || ! $request->isMethod('get')) {
                    return response()->json(['message' => 'Masuk untuk mengakses toko.'], 401);
                }

                return redirect('/login');
            }
            abort_if($request->is('api/demo/*'), 403);
        }
        if ($user && ! $user->enabled) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            abort(403, 'Akses dinonaktifkan. Hubungi pemilik toko.');
        }
        if ($user?->role === 'Kasir') {
            abort_unless($request->is('pos', 'profile', 'profile/photo', 'logout', 'demo', 'api/sales', 'api/sales/preview', 'api/menu', 'api/demo/session'), 403);
        }

        return $next($request);
    }
}
