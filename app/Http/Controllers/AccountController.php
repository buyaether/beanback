<?php

namespace App\Http\Controllers;

use App\Domain\Shop;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\Password;
use Illuminate\Support\Str;
use Symfony\Component\Mailer\Exception\TransportExceptionInterface;

class AccountController extends Controller
{
    private function owner(): User
    {
        abort_unless(auth()->user()?->role === 'Owner', 403);

        return auth()->user();
    }

    public function page(Request $r)
    {
        $page = $r->route()->getName();
        $members = [];
        if (in_array($page, ['settings', 'settings/store', 'team/create'])) {
            $owner = $this->owner();
            if ($page === 'settings') {
                $members = User::whereOwnerId($owner->id)->orderBy('name')->get();
            }
        }

        return response()->view('account', compact('page', 'members'))->header('Cache-Control', 'private, no-store');
    }

    private function create(Request $r, User $owner): User
    {
        $r->merge(['email' => Str::lower($r->string('email')->toString())]);
        $values = $r->validate([
            'name' => 'required|string|max:80',
            'email' => 'required|email|max:180|unique:users',
            'password' => 'required|string|confirmed|min:10|max:72',
        ]);
        $user = new User($values);
        $user->owner_id = $owner->id;
        $user->role = $r->validate(['role' => 'required|in:Manager,Kasir'])['role'];
        $user->save();

        return $user->refresh();
    }

    public function login(Request $r)
    {
        $r->validate(['email' => 'required|email', 'password' => 'required|string']);
        if (! Auth::attempt(['email' => Str::lower($r->email), 'password' => $r->password, 'enabled' => true])) {
            return back()->withErrors(['email' => 'Periksa email dan kata sandi atau hubungi pemilik toko.'])->onlyInput('email');
        }
        $r->session()->regenerate();
        Shop::active(true);

        return redirect(auth()->user()->role === 'Kasir' ? '/pos' : '/command-center');
    }

    public function logout(Request $r)
    {
        Auth::logout();
        $r->session()->invalidate();
        $r->session()->regenerateToken();

        return redirect('/login');
    }

    public function forgot(Request $r)
    {
        $r->validate(['email' => 'required|email']);
        if (! app()->runningUnitTests() && in_array(config('mail.default'), ['log', 'array'])) {
            return back()->withErrors(['email' => 'Pengiriman email belum aktif. Hubungi pengelola BeanBack.']);
        }
        try {
            Password::sendResetLink(['email' => Str::lower($r->email), 'enabled' => true]);
        } catch (TransportExceptionInterface) {
            return back()->withErrors(['email' => 'Email gagal dikirim. Coba lagi nanti.']);
        }

        return back()->with('status', 'Jika akun aktif, periksa kotak masuk untuk tautan pemulihan.');
    }

    public function reset(Request $r)
    {
        $values = $r->validate(['token' => 'required|string', 'email' => 'required|email', 'password' => 'required|string|confirmed|min:10|max:72']);
        $status = Password::reset($values + ['enabled' => true], function (User $user, string $password) {
            $user->password = $password;
            $user->setRememberToken(Str::random(60));
            $user->save();
        });

        return $status === Password::PASSWORD_RESET ? redirect('/login')->with('status', 'Kata sandi diperbarui. Silakan masuk.') : back()->withErrors(['email' => 'Tautan tidak valid. Minta tautan baru.']);
    }

    public function photo(Request $r)
    {
        $avatar = $r->user()->avatar;
        abort_unless($avatar, 404);

        return response(base64_decode($avatar), 200, [
            'Content-Type' => 'image/jpeg',
            'Cache-Control' => 'private, no-store',
        ]);
    }

    public function profile(Request $r)
    {
        $values = $r->validate([
            'name' => 'required|string|max:80',
            'photo' => 'nullable|image|mimes:jpg,jpeg,png,webp|max:2048|dimensions:max_width=4096,max_height=4096',
        ], ['photo.*' => 'Pilih JPG, PNG atau WebP maksimal 2 MB dan 4096 × 4096 piksel.']);
        $user = $r->user();
        if ($file = $r->file('photo')) {
            $image = @imagecreatefromstring($file->get());
            if (! $image) {
                return back()->withInput()->withErrors(['photo' => 'Foto tidak terbaca. Pilih gambar lain.']);
            }
            $w = imagesx($image);
            $h = imagesy($image);
            $side = min($w, $h);
            $thumb = imagecreatetruecolor(192, 192);
            imagefill($thumb, 0, 0, 0xffffff);
            imagecopyresampled($thumb, $image, 0, 0, intdiv($w-$side, 2), intdiv($h-$side, 2), 192, 192, $side, $side);
            ob_start();
            imagejpeg($thumb, null, 88);
            $user->avatar = base64_encode(ob_get_clean());
        } elseif ($r->boolean('remove_photo')) {
            $user->avatar = null;
        }
        $user->name = $values['name'];
        $user->save();

        return redirect($r->user()->role === 'Kasir' ? '/pos' : '/dashboard');
    }

    public function settings(Request $r)
    {
        $owner = $this->owner();
        $owner->store = $r->validate(['store' => 'required|string|max:80'])['store'];
        $owner->save();

        return redirect('/settings')->with('status', 'Nama toko diperbarui.');
    }

    public function member(Request $r)
    {
        $this->create($r, $this->owner());

        return redirect('/settings')->with('status', 'Anggota ditambahkan.');
    }

    public function toggle(int $member)
    {
        $user = User::whereOwnerId($this->owner()->id)->findOrFail($member);
        $user->enabled = ! $user->enabled;
        $user->save();

        return back()->with('status', 'Akses anggota diperbarui.');
    }

    public function dashboard(Request $r)
    {
        $shop = Shop::active(true);
        $s = $shop->state();
        $user = $r->user();
        $store = $user ? User::findOrFail($user->owner_id ?? $user->id)->store : 'Kafe Demo';
        $days = $r->integer('days') === 30 ? 30 : 7;
        $today = Shop::day();
        $start = $today->copy()->subDays($days - 1);
        $trend = [];
        for ($i = 0; $i < $days; $i++) {
            $trend[$start->copy()->addDays($i)->toDateString()] = 0;
        }
        $sales = $shop->table('pos_sales')->where('sold_at', '>=', $start->copy()->utc())->where('sold_at', '<', $today->copy()->addDay()->utc());
        foreach ((clone $sales)->get(['sold_at', 'total']) as $sale) {
            $trend[Carbon::parse($sale->sold_at)->tz('Asia/Jakarta')->toDateString()] += $sale->total;
        }
        $best = $shop->table('sale_lines')->whereIn('sale_id', $sales->select('id'))->selectRaw('menu, sum(quantity) as qty')->groupBy('menu')->orderByDesc('qty')->limit(3)->get();
        $names = $shop->table('menu_items')->pluck('name', 'slot');
        foreach ($best as $line) {
            $line->name = $names[$line->menu];
        }
        $low = $urgent = [];
        foreach ($s['materials'] as $i => $m) {
            $qty = 0;
            foreach ($s['batches'] as [$item,$left,$code,$date]) {
                if ($item !== $i || ! $left || $date < $today->toDateString()) {
                    continue;
                }
                $qty += $left;
                if ($date <= $today->copy()->addDays($m['warning'])->toDateString()) {
                    $urgent[] = $m['name']." #$code · $date";
                }
            }
            if ($qty <= $m['minimum']) {
                $low[] = $m['name'];
            }
        }
        $active = collect($s['orders'])->where('status', '!=', 'RECEIVED');
        $plan = $s['plan'];

        return response()->view('dashboard', compact('s', 'days', 'trend', 'best', 'low', 'urgent', 'active', 'plan', 'store'))->header('Cache-Control','private, no-store');
    }
}
