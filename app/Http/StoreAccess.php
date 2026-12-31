<?php

namespace App\Http;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

class StoreAccess
{
    public function handle(Request $request, \Closure $next)
    {
        $user = $request->user();
        if ($user && ! $user->enabled) {
            Auth::logout();
            $request->session()->invalidate();
            $request->session()->regenerateToken();
            abort(403, 'Akses dinonaktifkan. Hubungi pemilik toko.');
        }
        if ($user?->role === 'Kasir') {
            abort_unless($request->is('pos', 'profile', 'logout', 'demo', 'api/sales', 'api/sales/preview', 'api/menu', 'api/demo/session'), 403);
        }

        return $next($request);
    }
}
