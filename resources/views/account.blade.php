@extends('shell')
@php
$title=['login'=>'Masuk','register'=>'Daftar toko','forgot-password'=>'Lupa kata sandi','password.reset'=>'Atur ulang kata sandi','profile'=>'Profil saya','settings'=>'Pengaturan toko','team/create'=>'Tambah anggota'][$page];
$back=match($page){'team/create'=>'/settings','register','forgot-password','password.reset'=>'/login',default=>auth()->user()?->role==='Kasir'?'/pos':'/dashboard'};
@endphp
@section('title',$title)
@section('body')
<div class="access">
<section class="stack">
<a href="{{ $back }}">← Kembali</a>
<div class="label">{{ auth()->user()?->role ?? 'BeanBack · Operasional kafe' }}</div>
<h1>{{ $title }}</h1>
@guest
<p>Pantau stok, catat penjualan, dan tinjau rencana belanja kafe Anda.</p>
<a class="button yellow" href="/dashboard">Coba Demo Tanpa Login →</a>
<small>Demo memakai data simulasi terpisah. Perubahan demo tidak masuk ke akun Anda.</small>
@else
<p>{{ auth()->user()->email }}</p>
@endguest
</section>
<section class="paper pad stack">
@if(session('status'))<p role="status">{{ session('status') }}</p>@endif
@if($errors->any())<p role="alert" class="notice">{{ str_starts_with($errors->first(),'validation.')?'Periksa semua isian, email unik dan konfirmasi kata sandi.':$errors->first() }}</p>@endif
<form class="stack" method="post" action="/{{ match($page){'team/create'=>'team','password.reset'=>'reset-password',default=>$page} }}">
@csrf
@if($page==='password.reset')<input type="hidden" name="token" value="{{ request()->route('token') }}">@endif
@if(in_array($page,['register','profile','team/create']))
<label>Nama<input required maxlength="80" name="name" value="{{ old('name',$page==='profile'?auth()->user()->name:'') }}"></label>
@endif
@if($page==='settings')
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
<button class="dark">{{ match($page){'login'=>'Masuk','register'=>'Daftar','forgot-password'=>'Kirim tautan',default=>'Simpan'} }}</button>
@if($page==='login')<a href="/forgot-password">Lupa kata sandi?</a><a href="/register">Belum punya akun? Daftar</a>@else<a href="{{ $back }}">Batal</a>@endif
</form>
@if($page==='settings')
<div class="row ruled wrap"><h2>Anggota tim</h2><a class="button yellow" href="/team/create">Tambah anggota</a></div>
@forelse($members as $member)
<div class="row wrap"><div>{{ $member->name }} · {{ $member->role }}<small>{{ $member->email }}</small></div>
<form method="post" action="/team/{{ $member->id }}/toggle">@csrf<button>{{ $member->enabled?'Nonaktifkan':'Aktifkan' }}</button></form></div>
@empty<p>Belum ada anggota.</p>@endforelse
@endif
</section>
</div>
@endsection
