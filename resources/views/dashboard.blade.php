@extends('shell')
@section('title','Dashboard')
@section('body')
@php
$rp=fn($n)=>'Rp'.number_format($n,0,',','.');
$peak=max(1,max($trend));
$saving=$plan['status']==='pending' ? ($plan['comparison']['saving']??0):0;
@endphp
<div class="stack board">
<div class="row wrap">
<div><div class="label">Dashboard · {{ config('beanback.demo') ? 'Data Simulasi' : 'Akun toko' }} · {{ now('Asia/Jakarta')->format('d/m/Y') }} WIB</div>
<h1>{{ $store }}</h1></div>
<a href="/command-center" class="button yellow">Jalankan Misi Pengadaan →</a>
</div>
<div class="metrics">
@foreach([['Penjualan hari ini',$rp(last($trend)),'/pos'],['Stok menipis',count($low).' bahan','/inventory'],['Hampir basi',count($urgent).' batch','/inventory'],['PO aktif',$active->count(),'/orders'],['Total belanja · semua PO',$rp(array_sum(array_column($s['orders'],'total'))),'/orders'],['Potensi hemat susu',$saving?$rp($saving):'—','/command-center']] as [$label,$value,$href])
<a class="paper pad" href="{{ trim($href) }}"><span>{{ $label }}</span><strong>{{ $value }}</strong></a>
@endforeach
</div>
<div class="dashGrid">
<section class="paper pad stack">
<div class="row wrap"><h2>Tren penjualan</h2><div class="inline">@foreach([7,30] as $range)<a class="button {{ $range===$days?'dark':'' }}" href="?days={{ $range }}">{{ $range }} hari</a>@endforeach</div></div>
<strong>{{ $rp(array_sum($trend)) }}</strong>
<div class="bars">@foreach($trend as $date=>$amount)
<div tabindex="0" aria-label="{{ $date }} · {{ $rp($amount) }}" data-tip="{{ substr($date,5) }} · {{ $rp($amount) }}" style="height:{{ max(1,100*$amount/$peak) }}%"></div>
@endforeach</div>
<div class="row"><small>{{ array_key_first($trend) }}</small><small>Hari ini</small></div>
</section>
<section class="paper pad stack"><div class="label">Rekomendasi agen · Bogor</div>
<h2>{{ $plan['weather']['label']??'Cuaca belum tersedia' }}</h2>
@if(in_array($plan['status'],['pending','blocked']))
<p>Koreksi cuaca pada kebutuhan susu · {{ $plan['analysis'][0][1]??0 }} L selama {{ $plan['days'] }} hari.</p>
<p>{{ $plan['status']==='blocked'?'Periksa kekurangan bahan atau anggaran.':'Tinjau '.count($plan['groups']).' draf PO senilai '.$rp($plan['total']).'.' }}</p>
@else<p>Jalankan misi untuk menghitung kebutuhan terbaru.</p>@endif
@if($urgent)<a href="/inventory">Prioritaskan bahan hampir basi →</a>@endif
<a class="button dark" href="/command-center">Buka Command Center</a>
</section>
<section class="paper pad stack"><h2>Stok kritis</h2>
@foreach($low as $name)<p>{{ $name }} · Menipis</p>@endforeach
@foreach($urgent as $row)<p class="notice">{{ $row }}</p>@endforeach
@if(!$low&&!$urgent)<p>Stok aman.</p>@endif
<a href="/inventory">Lihat batch →</a></section>
<section class="paper pad stack"><h2>Terlaris · {{ $days }} hari</h2>
@forelse($best as $line)<div class="row ruled">{{ $line->name }}<code>{{ $line->qty }} porsi</code></div>@empty<p>Belum ada transaksi.</p>@endforelse</section>
</div>
<section class="paper pad stack"><h2>Aktivitas terbaru</h2>
@forelse(array_slice($s['log'],0,5) as [$date,$event,,,$actor])<div class="row ruled wrap"><span>{{ $event }}<br><small>{{ $actor }}</small></span><code>{{ $date }} WIB</code></div>@empty<p>Belum ada aktivitas.</p>@endforelse</section>
</div>
@endsection
