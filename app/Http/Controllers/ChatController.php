<?php

namespace App\Http\Controllers;

use App\Domain\Shop;
use App\Integrations\AgentTools;
use Illuminate\Http\Request;

final class ChatController extends Controller
{
    public function __invoke(Request $request)
    {
        $input = $request->validate([
            'question' => 'required|string|max:1000',
            'history' => 'sometimes|array|list|max:4',
            'history.*' => 'array:question,answer',
            'history.*.question' => 'required|string|max:1000',
            'history.*.answer' => 'required|string|max:4000',
        ]);
        $shop = Shop::active();
        $remaining = $shop->table('inventory_batches')->where('expiry', '>=', Shop::day()->toDateString())
            ->groupBy('item')->selectRaw('item, sum(remaining) as qty')->pluck('qty', 'item');
        $stock = [];
        foreach ($shop->table('ingredients')->orderBy('slot')->get() as $item) {
            $unit = match ($item->unit) { 'L' => 'mL', 'kg' => 'g', default => $item->unit };
            $stock[] = $item->name.' '.($remaining[$item->slot] ?? 0).' '.$unit.' (minimum '.$item->minimum.' '.$unit.')';
        }
        $plan = $shop->plan();
        $money = fn ($value) => 'Rp'.number_format($value, 0, ',', '.');
        $summary = 'Misi '.$plan['status'].' · Anggaran '.$money($plan['budget']).' · Total '.$money($plan['total'] ?? 0);
        $suppliers = array_map(fn ($g) => $g['name'].' '.$money($g['total']), $plan['groups'] ?? []);
        $context = ['stok layak' => $stock, 'misi' => $summary, 'pemasok dalam rencana' => array_values($suppliers)];
        if (! config('beanback.gemini.key')) {
            $answer = match (true) {
                (bool) preg_match('/stok|bahan|susu|kopi/iu', $input['question']) => "Stok layak hari ini\n".implode("\n", $stock),
                (bool) preg_match('/pemasok|supplier/iu', $input['question']) => $suppliers ? implode("\n", $suppliers) : 'Belum ada pemasok dalam rencana.',
                (bool) preg_match('/misi|anggaran|total|biaya/iu', $input['question']) => $summary,
                default => 'Simulasi lokal hanya bisa menampilkan stok, anggaran misi dan pemasok dalam rencana. Pilih salah satu topik tersebut.',
            };
            $source = 'Simulasi lokal';
        } else {
            try {
                $answer = AgentTools::chat($context, $input);
                $source = 'Gemini';
            } catch (\RuntimeException|\Illuminate\Http\Client\ConnectionException $e) {
                return response()->json(['message' => 'Gemini belum bisa menjawab. Coba lagi sebentar.'], 503);
            }
        }

        return response()->json(compact('answer', 'source'))->header('Cache-Control', 'private, no-store');
    }
}
