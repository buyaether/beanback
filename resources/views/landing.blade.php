<!doctype html>
<html lang="id">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>BeanBack · Pengadaan bahan untuk kafe dan bakery</title>
<link rel="icon" href="/beanback.svg">
@vite('resources/css/landing.css')
</head>
<body>
@php($home = auth()->user()?->role === 'Kasir' ? '/pos' : '/dashboard')
<header>
<nav>
<a class="brand" href="#awal"><img src="/beanback.svg" width="38" height="38" alt="">BeanBack</a>
<a class="steps" href="#alur">Cara kerja</a>
@guest
<a class="pill" href="/login">Masuk</a>
@else
<a class="pill" href="{{ $home }}">Buka aplikasi</a>
@endguest
</nav>
</header>
<main id="awal">
<section class="hero">
<div class="intro">
<small>Untuk kafe dan bakery</small>
<h1>Belanja bahan<br>tanpa <em>menebak.</em></h1>
<p>BeanBack menghitung kebutuhan dari penjualan dan stok, lalu membandingkan harga pemasok. Anda yang menyetujui pesanan.</p>
<a class="pill demo" href="{{ config('beanback.demo') ? $home : '/login' }}">{{ config('beanback.demo') ? 'Coba Demo Tanpa Login' : 'Masuk ke toko' }} <span aria-hidden="true">→</span></a>
@if(config('beanback.demo'))<div class="note">Data Simulasi · Tanpa pembelian nyata</div>@endif
</div>
<div class="stage">
<figure>
<img src="/menu/paket-pagi-hujan.webp" alt="Paket Pagi Hujan dari menu BeanBack" fetchpriority="high">
<figcaption>Paket Pagi Hujan</figcaption>
</figure>
<aside>
<small>Data Simulasi</small>
<h2>Order Slip</h2>
<div>Periode <b>4 hari</b></div>
<div>Susu <b>14 L</b></div>
<div>Pemasok <b>3</b></div>
<strong>Rp2.006.000</strong>
<mark>Menunggu tinjauan</mark>
</aside>
</div>
</section>
<section id="alur">
<h2>Dari kasir ke pemasok.</h2>
<div class="grid">
@foreach([
['caffe-latte','Catat penjualan','Setiap latte yang terjual mengurangi stok sesuai resep, mulai dari batch layak yang datang lebih dulu.'],
['butter-croissant','Hitung kebutuhan','Tentukan periode dan anggaran. BeanBack memperhitungkan stok tersisa dan bahan yang sedang dikirim.'],
['cappuccino','Tinjau pesanan','Periksa jumlah, harga dan ongkir di Order Slip. Minta revisi atau setujui untuk menerbitkan PO.']
] as [$photo,$title,$description])
<article>
<img src="/menu/{{ $photo }}.webp" alt="" loading="lazy">
<div><small>0{{ $loop->iteration }}</small>
<h3>{{ $title }}</h3>
<p>{{ $description }}</p></div>
</article>
@endforeach
</div>
<footer><b>BeanBack</b><a href="#awal">Kembali ke atas ↑</a></footer>
</section>
</main>
</body>
</html>
