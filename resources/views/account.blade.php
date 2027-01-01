@extends('shell')
@php
$title=['login'=>'Masuk','forgot-password'=>'Lupa kata sandi','password.reset'=>'Atur ulang kata sandi','profile'=>'Profil saya','settings'=>'Kelola Pegawai','settings/store'=>'Kelola Toko','team/create'=>'Tambah anggota'][$page];
$back=match($page){'team/create','settings/store'=>'/settings','forgot-password','password.reset'=>'/login',default=>auth()->user()?->role==='Kasir'?'/pos':'/dashboard'};
@endphp
@section('title',$title)
@section('body')
<div @class(['access', 'store-settings' => in_array($page, ['settings', 'settings/store'])])>
<div class="stack access-context">
<a href="{{ $page === 'login' ? route('landing') : $back }}">← Kembali</a>
<div class="label">{{ auth()->user()?->role ?? 'BeanBack · Operasional kafe' }}</div>
</div>
<section class="stack access-intro">
@if(in_array($page,['settings','settings/store']))
<h1>Pengaturan toko</h1>
<div class="settings-links">
@foreach(['settings'=>'Kelola Pegawai','settings/store'=>'Kelola Toko'] as $url=>$label)
<a href="/{{ $url }}" @if($page===$url) aria-current="page" @endif>{{ $label }}</a>
@endforeach
</div>
@else
<h1>{{ $title }}</h1>
@endif
@guest
<p>Pantau stok, catat penjualan, dan tinjau rencana belanja kafe Anda.</p>
@if(config('beanback.demo'))
<a class="button yellow" href="/dashboard">Coba Demo Tanpa Login →</a>
<small>Demo memakai data simulasi terpisah. Perubahan demo tidak masuk ke akun Anda.</small>
@endif
@else
@if($page==='profile')
<div class="profile-preview">
    <span aria-hidden="true">{{ Str::of(auth()->user()->name)->squish()->explode(' ')->take(2)->map(fn($part) => mb_substr($part, 0, 1))->implode('') }}</span>
    <img alt="Pratinjau foto profil" @if(auth()->user()->avatar) src="/profile/photo" @else hidden @endif>
</div>
@endif
<p>{{ auth()->user()->email }}</p>
@endguest
</section>
<section class="paper pad stack">
@if(session('status'))<p role="status">{{ session('status') }}</p>@endif
@if($errors->any())<p role="alert" class="notice">{{ str_starts_with($errors->first(),'validation.')?'Periksa semua isian, email unik dan konfirmasi kata sandi.':$errors->first() }}</p>@endif
@if($page==='settings')
<div class="row wrap"><h2>Kelola Pegawai</h2><a class="button yellow" href="/team/create">Tambah anggota</a></div>
<p>{{ auth()->user()->store }} · {{ $members->count() }} pegawai</p>
@forelse($members as $member)
<div class="row ruled wrap employee"><div>{{ $member->name }} · {{ $member->role }}<br>{{ $member->email }}<br><small>{{ $member->enabled ? 'Aktif' : 'Nonaktif' }}</small></div>
<form method="post" action="/team/{{ $member->id }}/toggle">@csrf<button>{{ $member->enabled?'Nonaktifkan':'Aktifkan' }}</button></form></div>
@empty<p>Belum ada pegawai. Pilih Tambah anggota untuk membuat akun Manager atau Kasir.</p>@endforelse
@else
@if($page==='settings/store')<h2>Kelola Toko</h2>@endif
<form class="stack" @if($page==='profile') enctype="multipart/form-data" @endif method="post" action="/{{ match($page){'settings/store'=>'settings','team/create'=>'team','password.reset'=>'reset-password',default=>$page} }}">
@csrf
@if($page==='password.reset')<input type="hidden" name="token" value="{{ request()->route('token') }}">@endif
@if($page==='profile')
@if(auth()->user()->avatar)
<label class="inline"><input type="checkbox" name="remove_photo" value="1"> Hapus foto profil</label>
@endif
<label>Foto profil<input type="file" name="photo" accept="image/jpeg,image/png,image/webp"></label>
<small>JPG, PNG atau WebP hingga 2 MB dan 4096 × 4096 piksel. Bagian tengah foto akan digunakan.</small>
@endif
@if(in_array($page,['profile','team/create']))
<label>Nama<input required maxlength="80" name="name" value="{{ old('name',$page==='profile'?auth()->user()->name:'') }}"></label>
@endif
@if($page==='settings/store')
<label>Nama toko<input required maxlength="80" name="store" value="{{ old('store',auth()->user()->store) }}"></label>
@elseif($page!=='profile')
<label>Email<input required type="email" name="email" autocomplete="username" value="{{ old('email',request()->query('email','')) }}"></label>
@if($page==='team/create')<label>Peran<select name="role"><option>Kasir</option><option @selected(old('role')==='Manager')>Manager</option></select></label>@endif
@if($page!=='forgot-password')
<label>Kata sandi<input required name="password" type="password" autocomplete="{{ $page==='login'?'current-password':'new-password' }}"></label>
@if($page!=='login')
<small>Gunakan 10–72 karakter.</small>
<label>Konfirmasi kata sandi<input required type="password" name="password_confirmation" autocomplete="new-password"></label>
@endif
@endif
@endif
<button class="dark">{{ match($page){'login'=>'Masuk','forgot-password'=>'Kirim tautan',default=>'Simpan'} }}</button>
@if($page==='login')<a href="/forgot-password">Lupa kata sandi?</a>@else<a href="{{ $back }}">Batal</a>@endif
</form>
@endif
</section>
</div>
@endsection
