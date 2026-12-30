<!doctype html><html lang="id"><meta charset="utf-8">
<style>body{font-family:DejaVu Sans;font-size:12px}table{width:100%;border-collapse:collapse}td,th{text-align:left;padding:12px 4px;border-bottom:1px solid #ccc}</style>
<h1>BeanBack / {{ $order['code'] }}</h1>
<p>Data Simulasi · {{ $order['date'] }}</p>
<h2>{{ $order['name'] }}</h2>
<table><tr><th>Bahan</th><th>Jumlah</th><th>Harga satuan</th><th>Subtotal</th></tr>
@foreach($order['lines'] as $line)
<tr><td>{{ $items[$line['i']] }}</td><td>{{ $line['qty'] }} {{ $line['unit'] }}</td><td>Rp{{ number_format($line['price'],0,',','.') }}</td><td>Rp{{ number_format($line['price']*$line['qty'],0,',','.') }}</td></tr>
@endforeach
</table><p>Ongkir Rp{{ number_format($order['shipping'],0,',','.') }}</p>
<h2>Total Rp{{ number_format($order['total'],0,',','.') }}</h2></html>
